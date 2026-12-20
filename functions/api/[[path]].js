import { authorize } from '../../cloudflare/admin.mjs';
import { publish, readEdition } from '../../cloudflare/content.mjs';
import { json, RequestError } from '../../cloudflare/http.mjs';
import { dailyJoke } from '../../cloudflare/joke.mjs';

export async function onRequest({ request, env }) {
  const path = new URL(request.url).pathname;
  const { method } = request;
  try {
    if (path === '/api/dad-joke' && method === 'GET') return json(200, { joke: await dailyJoke(env) });
    if (path === '/api/content' && method === 'GET') return await readEdition(env.DB, false);
    if (!['/api/admin/session', '/api/admin/content', '/api/content', '/api/dad-joke'].includes(path)) {
      return json(404, { error: 'Not found' });
    }
    const session = path === '/api/admin/session';
    const editing = path === '/api/admin/content' && method === 'GET';
    const saving = path === '/api/content' && method === 'PUT';
    if (!session && !editing && !saving) return json(405, { error: 'Method not allowed' });
    const response = await authorize(request, env, session);
    if (response) return response;
    return editing ? await readEdition(env.DB, true) : await publish(request, env.DB);
  } catch (error) {
    if (error instanceof RequestError) return json(error.status, { error: error.message });
    console.error('Gazette API unavailable', method, path, error.name);
    return json(503, { error: 'The server is temporarily unavailable.' });
  }
}
