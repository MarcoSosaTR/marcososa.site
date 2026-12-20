import { readFile, mkdir, writeFile, rename, unlink } from 'node:fs/promises';
import { dirname } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createAdminGuard } from './admin.mjs';
import { validateContent } from '../shared/content-schema.mjs';

const defaultFile = new URL('../public/content/default.json', import.meta.url);
const runtimeFile = new URL('../data/content.json', import.meta.url);
const revisionOf = text => createHash('sha256').update(text).digest('hex');

export function createContentHandler({ file = runtimeFile, defaults = defaultFile, password = '', now } = {}) {
  const authorize = createAdminGuard(password, now);
  let writes = Promise.resolve();
  async function read() {
    let text;
    try { text = await readFile(file, 'utf8'); }
    catch (error) { if (error.code !== 'ENOENT') throw error; text = await readFile(defaults, 'utf8'); }
    return { document: validateContent(JSON.parse(text)), revision: revisionOf(text), text };
  }
  return async function contentHandler(request, response, next) {
    const path = request.url?.split('?')[0];
    if (!['/api/content', '/api/admin/session', '/api/admin/content'].includes(path)) return next();
    const send = (status, body) => {
      response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      response.end(JSON.stringify(body));
    };
    try {
      if (path === '/api/content' && request.method === 'GET') {
        const { document } = await read();
        const profile = document.profiles.find(item => item.id === document.activeProfileId);
        const visible = { ...profile, sections: profile.sections.filter(item => item.enabled) };
        return send(200, { document: { version: 1, activeProfileId: profile.id, courses: document.courses, profiles: [visible] } });
      }
      if (!await authorize(request, response, path, send)) return;
      if (path === '/api/admin/content' && request.method === 'GET') {
        const { document, revision } = await read();
        return send(200, { document, revision });
      }
      if (path !== '/api/content' || request.method !== 'PUT') return send(405, { error: 'Method not allowed' });
      let size = 0;
      const chunks = [];
      for await (const chunk of request) {
        size += chunk.length;
        if (size > 2_000_000) return send(413, { error: 'Content must be smaller than 2 MB.' });
        chunks.push(chunk);
      }
      let document;
      try { document = validateContent(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch (error) { return send(400, { error: error.message }); }
      const operation = writes.then(async () => {
        const current = await read();
        if (request.headers['if-match'] !== current.revision) return send(409, { error: 'Content changed in another editor. Export your draft, then reload before saving.' });
        const text = JSON.stringify(document, null, 2) + '\n';
        const target = file instanceof URL ? fileURLToPath(file) : file;
        const temporary = `${target}.${randomUUID()}.tmp`;
        await mkdir(dirname(target), { recursive: true });
        try {
          await writeFile(`${target}.bak`, current.text, { mode: 0o600 });
          await writeFile(temporary, text, { mode: 0o600, flag: 'wx' });
          await rename(temporary, target);
        } finally { await unlink(temporary).catch(() => {}); }
        send(200, { revision: revisionOf(text) });
      });
      writes = operation.catch(() => {});
      await operation;
    } catch {
      if (!response.headersSent) send(500, { error: 'Could not read or save content. Check the JSON file and server directory permissions.' });
    }
  };
}
