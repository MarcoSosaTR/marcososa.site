import { fetchCrossword } from '../server/crossword.mjs';
import { crosswordTheme } from '../shared/crossword.mjs';

export async function dailyCrossword({ DB, APIVERVE_API_KEY }) {
  if (!DB || !APIVERVE_API_KEY) return null;
  const now = Date.now();
  // Older rows used just the date, so a theme switch also refreshes today's puzzle.
  const dayKey = new Date(now).toISOString().slice(0, 10) + ':' + crosswordTheme;
  const cached = await DB.prepare('SELECT * FROM daily_crossword WHERE id = 1').first();
  if (cached?.day === dayKey) {
    if (cached.puzzle) return JSON.parse(cached.puzzle);
    if (cached.retry_at > now) return null;
  }
  // A conditional claim limits upstream calls across simultaneous Pages instances.
  const claim = await DB.prepare(`INSERT INTO daily_crossword (id, day, retry_at) VALUES (1, ?, ?)
    ON CONFLICT(id) DO UPDATE SET day = excluded.day, puzzle = NULL, retry_at = excluded.retry_at
    WHERE day <> excluded.day OR (puzzle IS NULL AND retry_at <= ?)`)
    .bind(dayKey, now + 3600_000, now).run();
  if (!claim.meta.changes) return null;
  const puzzle = await fetchCrossword(APIVERVE_API_KEY);
  if (puzzle) await DB.prepare('UPDATE daily_crossword SET puzzle = ? WHERE day = ?')
    .bind(JSON.stringify(puzzle), dayKey).run();
  return puzzle;
}
