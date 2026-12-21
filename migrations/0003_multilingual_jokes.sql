-- Replace the singleton cache with one independently refreshed row per language.
CREATE TABLE daily_joke_new (
  language TEXT NOT NULL PRIMARY KEY CHECK (language IN ('en', 'es')),
  day TEXT NOT NULL,
  joke TEXT,
  retry_at INTEGER NOT NULL
);

-- The original cache held only English jokes, including pending retries.
INSERT INTO daily_joke_new (language, day, joke, retry_at)
SELECT 'en', day, joke, retry_at FROM daily_joke WHERE id = 1;

DROP TABLE daily_joke;
ALTER TABLE daily_joke_new RENAME TO daily_joke;
