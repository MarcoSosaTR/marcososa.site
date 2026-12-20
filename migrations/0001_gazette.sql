CREATE TABLE editions (
  id INTEGER PRIMARY KEY,
  revision TEXT NOT NULL UNIQUE,
  document TEXT NOT NULL CHECK (json_valid(document)),
  published_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Keep the previous edition in a separate row so each document has its own size budget.
CREATE TRIGGER prune_editions AFTER INSERT ON editions
BEGIN
  DELETE FROM editions WHERE id < NEW.id - 1;
END;

CREATE TABLE sessions (
  digest TEXT PRIMARY KEY,
  expires INTEGER NOT NULL
);
CREATE INDEX sessions_expiry ON sessions(expires);

CREATE TABLE login_attempts (
  client TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX attempts_expiry ON login_attempts(expires);

CREATE TABLE daily_joke (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  day TEXT NOT NULL,
  joke TEXT,
  retry_at INTEGER NOT NULL
);
