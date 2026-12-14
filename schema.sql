-- SQLite schema for one user's map. Foreign keys are enabled by database.js.
CREATE TABLE IF NOT EXISTS modules (
  id TEXT PRIMARY KEY NOT NULL CHECK (length(id) BETWEEN 1 AND 200),
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 255),
  position INTEGER NOT NULL CHECK (position >= 0)
) STRICT;

CREATE TABLE IF NOT EXISTS courses (
  id TEXT PRIMARY KEY NOT NULL CHECK (length(id) BETWEEN 1 AND 200),
  module_id TEXT NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 255),
  status TEXT NOT NULL DEFAULT 'untouched'
    CHECK (status IN ('untouched', 'in-progress', 'done')),
  position INTEGER NOT NULL CHECK (position >= 0)
) STRICT;

CREATE INDEX IF NOT EXISTS courses_module_position ON courses(module_id, position);
