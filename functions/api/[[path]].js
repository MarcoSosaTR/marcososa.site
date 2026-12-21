import { authorize } from '../../cloudflare/admin.mjs';
import { publish, readEdition } from '../../cloudflare/content.mjs';
import { json, RequestError } from '../../cloudflare/http.mjs';
import { dailyJoke } from '../../cloudflare/joke.mjs';
import { dailyCrossword } from '../../cloudflare/crossword.mjs';
import { jokeLanguage } from '../../shared/joke.ts';

export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  const path = url.pathname;
  const { method } = request;
  try {
    if (path === '/api/crossword') {
      if (method !== 'GET') return json(405, { error: 'Method not allowed' }, { Allow: 'GET' });
      return json(200, { puzzle: await dailyCrossword(env) });
    }
    if (path === '/api/dad-joke' && method === 'GET') {
      const language = jokeLanguage(url.searchParams);
      if (!language) return json(400, { error: 'Expected lang=en or lang=es' });
      return json(200, { joke: await dailyJoke(env, language) });
    }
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
