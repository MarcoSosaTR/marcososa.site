CREATE TABLE daily_crossword (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  day TEXT NOT NULL,
  puzzle TEXT,
  retry_at INTEGER NOT NULL
);
