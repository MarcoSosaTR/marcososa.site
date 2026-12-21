import { fetchJoke } from '../server/joke-provider.ts';

export async function dailyJoke({ DB, API_NINJAS_KEY }, language) {
  if (!DB || (language === 'en' && !API_NINJAS_KEY)) return null;
  const now = Date.now();
  const day = new Date(now).toISOString().slice(0, 10);
  const cached = await DB.prepare('SELECT * FROM daily_joke WHERE language = ?').bind(language).first();
  if (cached?.day === day && (cached.joke || cached.retry_at > now)) return cached.joke;

  // Only the request that claims this minute may call the provider.
  const claim = await DB.prepare(`INSERT INTO daily_joke (language, day, retry_at) VALUES (?, ?, ?)
    ON CONFLICT(language) DO UPDATE SET day = excluded.day, joke = NULL, retry_at = excluded.retry_at
    WHERE day < excluded.day OR (day = excluded.day AND joke IS NULL AND retry_at <= ?)`)
    .bind(language, day, now + 60_000, now).run();
  if (!claim.meta.changes) return null;
  const joke = await fetchJoke(language, API_NINJAS_KEY);
  if (joke) await DB.prepare('UPDATE daily_joke SET joke = ? WHERE language = ? AND day = ?')
    .bind(joke, language, day).run();
  return joke;
}
