import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createContentHandler } from './content.mjs';
import { validateContent } from '../shared/content-schema.mjs';

const seed = JSON.parse(await readFile(new URL('../public/content/default.json', import.meta.url), 'utf8'));
async function fixture(t, options = {}) {
  const directory = await mkdtemp(join(tmpdir(), 'gazette-content-'));
  const file = join(directory, 'content.json');
  const defaults = join(directory, 'defaults.json');
  await writeFile(defaults, JSON.stringify(seed));
  const handler = createContentHandler({ file, defaults, password: 'test-password', ...options });
  const server = createServer((req, res) => { void handler(req, res, () => { res.writeHead(404); res.end(); }); });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${server.address().port}/api/content`;
  t.after(async () => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    assert.ok(directory.startsWith(join(tmpdir(), 'gazette-content-')));
    await rm(directory, { recursive: true, force: true });
  });
  const sessionUrl = url.replace('/api/content', '/api/admin/session');
  const privateUrl = url.replace('/api/content', '/api/admin/content');
  const login = password => fetch(sessionUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
  const session = await login('test-password');
  const cookie = session.headers.get('set-cookie')?.split(';')[0] || '';
  const get = async () => (await fetch(privateUrl, { headers: { Cookie: cookie } })).json();
  const put = (document, revision, headers = {}) => fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json', Cookie: cookie, 'If-Match': revision, ...headers }, body: typeof document === 'string' ? document : JSON.stringify(document) });
  return { file, defaults, get, put, url, login, session, privateUrl, cookie };
}

test('publishes JSON to disk, retains a backup, and survives a new handler', async t => {
  const { file, defaults, get, put } = await fixture(t);
  const initial = await get();
  assert.equal(initial.document.activeProfileId, 'web-developer');
  assert.equal(initial.document.profiles.length, 1);
  const edited = structuredClone(seed);
  edited.profiles.push({ ...structuredClone(seed.profiles[0]), id: 'alternate', name: 'Alternate edition' });
  edited.activeProfileId = 'alternate';
  edited.profiles[1].identity.name = 'Edited author';
  const response = await put(edited, initial.revision);
  assert.equal(response.status, 200);
  assert.deepEqual(JSON.parse(await readFile(file, 'utf8')), edited);
  assert.deepEqual(JSON.parse(await readFile(`${file}.bak`, 'utf8')), seed);
  const reread = await get();
  assert.equal(reread.document.activeProfileId, 'alternate');
  assert.notEqual(reread.revision, initial.revision);
  const handler = createContentHandler({ file, defaults });
  let payload;
  await handler({ url: '/api/content', method: 'GET' }, { writeHead() {}, end(body) { payload = JSON.parse(body); } });
  const active = edited.profiles[1];
  assert.deepEqual(payload.document.profiles, [{ ...active, sections: active.sections.filter(section => section.enabled) }]);
});

test('requires authentication and rejects cross-origin writes', async t => {
  const { get, put } = await fixture(t);
  const { revision } = await get();
  assert.equal((await put(seed, revision, { Cookie: '' })).status, 401);
  assert.equal((await put(seed, revision, { Cookie: 'gazette-local=wrong' })).status, 401);
  assert.equal((await put(seed, revision, { Origin: 'https://other.example' })).status, 403);
  assert.equal((await put(seed, revision, { 'Sec-Fetch-Site': 'cross-site' })).status, 403);
});

test('no password locks editor and writes, including loopback', async t => {
  const locked = await fixture(t, { password: '' });
  assert.equal(locked.session.status, 403);
  assert.equal((await fetch(locked.privateUrl)).status, 403);
  assert.equal((await locked.put(seed, 'unused')).status, 403);
  assert.equal((await fetch(locked.url)).status, 200);
});

test('only the active visible edition is public, and expired sessions cannot read or save', async t => {
  let time = Date.now();
  const { get, put, url, privateUrl, session, cookie } = await fixture(t, { now: () => time });
  assert.match(session.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
  const initial = await get();
  initial.document.profiles.push({ ...structuredClone(seed.profiles[0]), id: 'draft' });
  initial.document.profiles[0].sections.find(s => s.id === 'projects').enabled = false;
  assert.equal((await put(initial.document, initial.revision)).status, 200);
  const published = await (await fetch(url)).json();
  assert.equal(published.document.profiles.length, 1);
  assert.deepEqual(published.document.courses, seed.courses);
  assert.ok(!published.document.profiles[0].sections.some(s => s.id === 'projects'));
  assert.equal((await get()).document.profiles.length, 2);
  time += 8 * 60 * 60 * 1000;
  assert.equal((await fetch(privateUrl, { headers: { Cookie: cookie } })).status, 401);
  assert.equal((await put(seed, initial.revision)).status, 401);
});

test('failed sign-ins are throttled for a minute', async t => {
  let time = Date.now();
  const { login } = await fixture(t, { now: () => time });
  for (let i = 0; i < 5; i++) assert.equal((await login('incorrect')).status, 401);
  assert.equal((await login('incorrect')).status, 429);
  time += 60_001;
  assert.equal((await login('test-password')).status, 200);
});

test('rejects malformed, unsafe, oversized and stale content without overwriting', async t => {
  const { get, put } = await fixture(t);
  const { revision } = await get();
  assert.equal((await put('{ broken', revision)).status, 400);
  const invalid = structuredClone(seed); invalid.activeProfileId = 'missing';
  assert.equal((await put(invalid, revision)).status, 400);
  const unsafe = structuredClone(seed); unsafe.profiles[0].sections.find(s => s.id === 'projects').items[0].demoUrl = 'javascript:alert(1)';
  assert.equal((await put(unsafe, revision)).status, 400);
  assert.equal((await put(' '.repeat(2_000_001), revision)).status, 413);
  assert.equal((await put(seed, 'outdated')).status, 409);
  assert.equal((await get()).revision, revision);
});

test('serializes concurrent saves and only accepts one revision', async t => {
  const { get, put } = await fixture(t);
  const { revision } = await get();
  const a = structuredClone(seed); a.profiles[0].name = 'First edit';
  const b = structuredClone(seed); b.profiles[0].name = 'Second edit';
  const results = await Promise.all([put(a, revision), put(b, revision)]);
  assert.deepEqual(results.map(result => result.status).sort(), [200, 409]);
  validateContent((await get()).document);
});

test('reports corrupted stored JSON instead of silently replacing it', async t => {
  const { file, url } = await fixture(t);
  await writeFile(file, '{ corrupt');
  assert.equal((await fetch(url)).status, 500);
  assert.equal(await readFile(file, 'utf8'), '{ corrupt');
});

test('courses are optional and require valid issue months and safe links', () => {
  const { courses, ...olderDocument } = seed;
  assert.doesNotThrow(() => validateContent(olderDocument));
  for (const field of ['url', 'issuerUrl', 'logo']) {
    const course = { ...courses[0], [field]: 'javascript:alert(1)' };
    assert.throws(() => validateContent({ ...seed, courses: [course] }), /URL/);
  }
  assert.throws(() => validateContent({ ...seed, courses: [{ ...courses[0], issued: '2026-13' }] }), /YYYY-MM/);
});

test('accepts older résumé sections and validates the new links and skills', () => {
  const doc = structuredClone(seed);
  const experience = doc.profiles[0].sections.find(section => section.type === 'experience');
  for (const key of ['resumeName', 'resumeTitle', 'resumePhone', 'website', 'skills', 'training']) delete experience[key];
  assert.doesNotThrow(() => validateContent(doc));
  experience.website = 'javascript:alert(1)';
  assert.throws(() => validateContent(doc), /website/);
  experience.website = 'https://example.com';
  experience.skills = [false];
  assert.throws(() => validateContent(doc), /skills/);
});

test('validates future section structures and stable IDs', () => {
  const copy = structuredClone(seed);
  copy.profiles[0].sections.push({ id: 'work-sample', type: 'text', enabled: true, title: 'Experience', subtitle: '', paragraphs: ['Example'] });
  assert.equal(validateContent(copy), copy);
  copy.profiles[0].sections.push(structuredClone(copy.profiles[0].sections[0]));
  assert.throws(() => validateContent(copy), /IDs must be unique/);
  const unknown = structuredClone(seed); unknown.profiles[0].sections[0].type = 'unknown';
  assert.throws(() => validateContent(unknown), /unknown section type/);
});
