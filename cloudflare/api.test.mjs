import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { Miniflare } from 'miniflare';
import { unstable_splitSqlQuery as splitSql } from 'wrangler';
import { randomCrossword } from '../tests/fixtures/crossword.mjs';
import { spanishJoke } from '../tests/fixtures/joke.mjs';

const origin = 'https://www.marcososa.site';
const password = 'pages-test-only';
const migrations = (await readdir('migrations')).filter(file => file.endsWith('.sql')).sort();
const contents = await readFile('.wrangler/test/index.js', 'utf8');

async function applyMigration(db, file) {
  const sql = await readFile('migrations/' + file, 'utf8');
  await db.batch(splitSql(sql).map(statement => db.prepare(statement)));
}

async function setup(t, { database = true, secret = password, outboundService, beforeMigration, englishKey = 'test-key' } = {}) {
  const env = {};
  if (database) env.DB = { type: 'd1', id: 'DB' };
  if (secret) env.ADMIN_PASSWORD = { type: 'text', value: secret };
  if (outboundService && englishKey) env.API_NINJAS_KEY = { type: 'text', value: englishKey };
  if (outboundService) env.APIVERVE_API_KEY = { type: 'text', value: 'crossword-test-key' };
  const worker = new Miniflare({
    workers: [{
      config: {
        name: 'gazette-test',
        compatibilityDate: '2026-12-01',
        manifest: { mainModule: 'index.js', modules: { 'index.js': { type: 'esm', contents } } },
        env,
      },
      dev: outboundService ? { outboundService: { type: 'fetcher', handler: outboundService } } : {},
    }],
  });
  t.after(() => worker.dispose());
  let db;
  if (database) {
    db = await worker.getD1Database('DB');
    for (const file of migrations) {
      if (file === beforeMigration) break;
      await applyMigration(db, file);
    }
  }
  const request = (path, method = 'GET', body, headers) => worker.dispatchFetch(origin + '/api/' + path, {
    method, body: JSON.stringify(body), headers: { origin, 'content-type': 'application/json', ...headers },
  });
  async function login() {
    const response = await request('admin/session', 'POST', { password });
    assert.equal(response.status, 200, await response.text());
    const cookie = response.headers.get('set-cookie');
    assert.match(cookie, /^__Host-gazette=.+; Path=\/; HttpOnly; SameSite=Strict; Max-Age=28800; Secure$/);
    return { cookie: cookie.split(';')[0] };
  }
  return { db, request, login };
}

test('an unbound preview serves the public seed and cannot accept edits', async t => {
  const { request } = await setup(t, { database: false });
  assert.equal((await (await request('content')).json()).document.activeProfileId, 'web-developer');
  assert.equal((await request('admin/session', 'POST', { password })).status, 403);
  assert.equal((await request('content', 'PUT', {})).status, 403);
  assert.deepEqual(await (await request('dad-joke')).json(), { joke: null });
  assert.deepEqual(await (await request('dad-joke?lang=es')).json(), { joke: null });
  assert.deepEqual(await (await request('crossword')).json(), { puzzle: null });
});

test('the random crossword replaces a date-only cache entry and is shared between readers', async t => {
  let calls = 0;
  const { db, request } = await setup(t, {
    outboundService(req) {
      calls++;
      assert.equal(req.headers.get('x-api-key'), 'crossword-test-key');
      assert.equal(new URL(req.url).searchParams.get('theme'), 'random');
      return Response.json(randomCrossword());
    },
  });
  await db.prepare('INSERT INTO daily_crossword (id, day, puzzle, retry_at) VALUES (1, ?, ?, 0)')
    .bind(new Date().toISOString().slice(0, 10), JSON.stringify({ entries: [{ clue: 'Old theme' }] })).run();
  const body = await (await request('crossword?theme=sports')).json();
  assert.equal(body.puzzle.entries[0].clue, 'A guide to the roads');
  assert.ok(!JSON.stringify(body).includes('crossword-test-key'));
  assert.deepEqual(await (await request('crossword')).json(), body);
  assert.equal((await request('crossword', 'POST')).status, 405);
  assert.equal(calls, 1);
});

test('D1 guards sessions, logout, expiry, same-origin access and failed sign-ins', async t => {
  const { db, request, login } = await setup(t);
  const read = headers => request('admin/content', 'GET', undefined, headers);
  assert.equal((await read()).status, 401);
  assert.equal((await request('admin/session', 'POST', { password }, { origin: 'https://example.org' })).status, 403);
  const session = await login();
  assert.equal((await read(session)).status, 200);
  assert.equal((await request('admin/session', 'DELETE', undefined, session)).status, 200);
  assert.equal((await read(session)).status, 401);
  const next = await login();
  await db.prepare('UPDATE sessions SET expires = 0').run();
  assert.equal((await read(next)).status, 401);
  for (let i = 0; i < 5; i++) {
    assert.equal((await request('admin/session', 'POST', { password: 'bad' })).status, 401);
  }
  assert.equal((await request('admin/session', 'POST', { password })).status, 429);
});

test('concurrent publishes are conditional, private sections stay private and one backup survives', async t => {
  const { db, request, login } = await setup(t);
  const session = await login();
  const read = async () => (await request('admin/content', 'GET', undefined, session)).json();
  const { document, revision } = await read();
  const save = (version, data = document) => request('content', 'PUT', data, { ...session, 'if-match': version });
  assert.equal((await save(revision, {})).status, 400);
  assert.equal((await save(revision, 'x'.repeat(2_000_000))).status, 413);
  assert.equal((await request('content', 'PUT', document, { ...session, origin: 'https://example.org' })).status, 403);
  document.profiles.push({ ...structuredClone(document.profiles[0]), id: 'private' });
  const hidden = document.profiles[0].sections[0];
  hidden.enabled = false;
  hidden.title = 'Private draft';
  const race = await Promise.all([save(revision), save(revision)]);
  assert.deepEqual(race.map(response => response.status).sort(), [200, 409]);
  const published = await request('content');
  assert.equal(published.headers.get('cache-control'), 'no-store');
  const visible = (await published.json()).document;
  assert.equal(visible.profiles.length, 1);
  assert.ok(!visible.profiles[0].sections.some(section => section.id === hidden.id));
  assert.deepEqual((await read()).document, document);
  for (const name of ['Previous', 'Current']) {
    document.profiles[0].identity.name = name;
    assert.equal((await save((await read()).revision)).status, 200);
  }
  const rows = await db.prepare('SELECT document FROM editions ORDER BY id').all();
  assert.deepEqual(rows.results.map(row => JSON.parse(row.document).profiles[0].identity.name), ['Previous', 'Current']);
});

test('the multilingual migration preserves the English cache and restricts language keys', async t => {
  const file = '0003_multilingual_jokes.sql';
  const { db } = await setup(t, { beforeMigration: file });
  await db.prepare('INSERT INTO daily_joke (id, day, joke, retry_at) VALUES (1, ?, ?, ?)')
    .bind('2026-12-20', 'Previous joke', 123456).run();
  await applyMigration(db, file);
  assert.deepEqual(await db.prepare('SELECT * FROM daily_joke').first(), {
    language: 'en', day: '2026-12-20', joke: 'Previous joke', retry_at: 123456,
  });
  const insert = language => db.prepare("INSERT INTO daily_joke (language, day, retry_at) VALUES (?, '2026-12-20', 0)")
    .bind(language).run();
  await insert('es');
  await assert.rejects(insert('en'), /UNIQUE constraint/);
  await assert.rejects(insert('fr'), /CHECK constraint/);
  await assert.rejects(insert(null), /NOT NULL constraint/);
});

test('D1 caches each language independently and only API Ninjas receives a key', async t => {
  const calls = [];
  const { db, request } = await setup(t, {
    secret: '',
    outboundService(req) {
      const host = new URL(req.url).hostname;
      calls.push([host, req.headers.get('X-Api-Key')]);
      if (host === 'v2.jokeapi.dev') return Response.json(spanishJoke());
      return Response.json([{ joke: 'Daily joke' }]);
    },
  });
  assert.equal((await request('dad-joke?lang=fr')).status, 400);
  assert.equal((await request('dad-joke?lang=es', 'POST')).status, 405);
  for (const query of ['', '?lang=en']) {
    assert.deepEqual(await (await request('dad-joke' + query)).json(), { joke: 'Daily joke' });
    assert.deepEqual(await (await request('dad-joke?lang=es')).json(), { joke: 'Chiste del día' });
  }
  assert.deepEqual(calls, [['api.api-ninjas.com', 'test-key'], ['v2.jokeapi.dev', null]]);
  const rows = await db.prepare('SELECT language, joke FROM daily_joke ORDER BY language').all();
  assert.deepEqual(rows.results, [
    { language: 'en', joke: 'Daily joke' },
    { language: 'es', joke: 'Chiste del día' },
  ]);
  assert.equal((await request('admin/content')).status, 403);
});

test('Spanish works without the English key and D1 backs off after a rejected joke', async t => {
  let calls = 0;
  const { db, request } = await setup(t, {
    englishKey: '',
    outboundService() {
      calls++;
      return Response.json(spanishJoke({ safe: calls > 1 }));
    },
  });
  assert.deepEqual(await (await request('dad-joke')).json(), { joke: null });
  const readSpanish = async () => (await request('dad-joke?lang=es')).json();
  assert.deepEqual(await readSpanish(), { joke: null });
  assert.deepEqual(await readSpanish(), { joke: null });
  assert.equal(calls, 1);
  await db.prepare("UPDATE daily_joke SET retry_at = 0 WHERE language = 'es'").run();
  assert.deepEqual(await readSpanish(), { joke: 'Chiste del día' });
  assert.equal(calls, 2);
});
