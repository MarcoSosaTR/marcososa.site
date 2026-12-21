import { buildPuzzle, crosswordTheme } from '../shared/crossword.mjs';

const endpoint = `https://api.apiverve.com/v1/crossword?size=medium&theme=${crosswordTheme}&difficulty=medium`;

export async function fetchCrossword(apiKey, fetchImpl = fetch) {
  if (!apiKey) return null;
  try {
    const response = await fetchImpl(endpoint, {
      headers: { 'x-api-key': apiKey, Accept: 'application/json' },
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const { status, data } = await response.json();
    if (status !== 'ok' || data.size !== 15 || data.grid.length !== data.size) return null;
    const rows = data.grid.map(row => row.map(letter => letter ?? '.').join(''));
    const clues = new Map([...data.across, ...data.down].map(({ answer, clue }) => [answer, clue]));
    return buildPuzzle(rows, clues);
  } catch {
    return null;
  }
}

export function createCrosswordHandler({ apiKey, fetchImpl, now = Date.now } = {}) {
  let cached;
  let pending;
  return async function crossword(request, response, next) {
    if (request.url?.split('?')[0] !== '/api/crossword') return next();
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.setHeader('Cache-Control', 'no-store');
    if (request.method !== 'GET') {
      response.statusCode = 405;
      response.setHeader('Allow', 'GET');
      return response.end(JSON.stringify({ error: 'Method not allowed' }));
    }
    const day = new Date(now()).toISOString().slice(0, 10);
    if (cached?.day !== day || (!cached.puzzle && now() >= cached.retryAt)) {
      pending ??= fetchCrossword(apiKey, fetchImpl)
        .then(puzzle => { cached = { day, puzzle, retryAt: now() + 3600_000 }; })
        .finally(() => { pending = null; });
      await pending;
    }
    response.end(JSON.stringify({ puzzle: cached.puzzle }));
  };
}
