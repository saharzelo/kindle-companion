import type Database from 'better-sqlite3'

// Each entry upgrades the schema by one version. Never edit a shipped entry: add a new one.
// All timestamps are integer milliseconds since the epoch.
const MIGRATIONS: readonly string[] = [
  `
  CREATE TABLE libraries (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE,
    is_demo INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE devices (
    id INTEGER PRIMARY KEY,
    library_id INTEGER NOT NULL REFERENCES libraries(id) ON DELETE CASCADE,
    label TEXT,
    bookmark TEXT,
    last_path TEXT,
    last_seen_at INTEGER
  );

  CREATE TABLE sync_runs (
    id INTEGER PRIMARY KEY,
    library_id INTEGER NOT NULL REFERENCES libraries(id) ON DELETE CASCADE,
    device_id INTEGER REFERENCES devices(id) ON DELETE SET NULL,
    source TEXT NOT NULL CHECK (source IN ('kindle', 'migration', 'demo')),
    started_at INTEGER NOT NULL,
    finished_at INTEGER,
    status TEXT NOT NULL CHECK (status IN ('running', 'ok', 'error')),
    books_added INTEGER NOT NULL DEFAULT 0,
    words_added INTEGER NOT NULL DEFAULT 0,
    lookups_added INTEGER NOT NULL DEFAULT 0,
    error TEXT
  );
  CREATE INDEX sync_runs_library ON sync_runs(library_id, started_at);

  CREATE TABLE books (
    id INTEGER PRIMARY KEY,
    library_id INTEGER NOT NULL REFERENCES libraries(id) ON DELETE CASCADE,
    kindle_id TEXT NOT NULL,
    asin TEXT,
    guid TEXT,
    lang TEXT,
    title TEXT,
    authors TEXT,
    UNIQUE (library_id, kindle_id)
  );

  CREATE TABLE words (
    id INTEGER PRIMARY KEY,
    library_id INTEGER NOT NULL REFERENCES libraries(id) ON DELETE CASCADE,
    kindle_id TEXT NOT NULL,
    word TEXT NOT NULL,
    stem TEXT,
    word_norm TEXT NOT NULL,
    stem_norm TEXT NOT NULL,
    lang TEXT,
    first_seen_at INTEGER,
    UNIQUE (library_id, kindle_id)
  );
  CREATE INDEX words_stem ON words(library_id, stem_norm);
  CREATE INDEX words_word ON words(library_id, word_norm);

  CREATE TABLE lookups (
    id INTEGER PRIMARY KEY,
    library_id INTEGER NOT NULL REFERENCES libraries(id) ON DELETE CASCADE,
    kindle_id TEXT NOT NULL,
    word_id INTEGER NOT NULL REFERENCES words(id) ON DELETE CASCADE,
    book_id INTEGER REFERENCES books(id) ON DELETE SET NULL,
    usage TEXT,
    pos TEXT,
    looked_up_at INTEGER NOT NULL,
    UNIQUE (library_id, kindle_id)
  );
  CREATE INDEX lookups_word ON lookups(word_id);
  CREATE INDEX lookups_book ON lookups(book_id);
  CREATE INDEX lookups_time ON lookups(library_id, looked_up_at);

  CREATE TABLE clippings (
    id INTEGER PRIMARY KEY,
    library_id INTEGER NOT NULL REFERENCES libraries(id) ON DELETE CASCADE,
    book_id INTEGER REFERENCES books(id) ON DELETE SET NULL,
    hash TEXT NOT NULL,
    kind TEXT NOT NULL,
    text TEXT,
    location TEXT,
    created_at INTEGER,
    UNIQUE (library_id, hash)
  );

  CREATE TABLE definitions (
    word_norm TEXT NOT NULL,
    lang TEXT NOT NULL,
    source TEXT NOT NULL,
    data TEXT NOT NULL,
    fetched_at INTEGER NOT NULL,
    PRIMARY KEY (word_norm, lang, source)
  );

  CREATE TABLE blocked_words (
    library_id INTEGER NOT NULL REFERENCES libraries(id) ON DELETE CASCADE,
    stem_norm TEXT NOT NULL,
    PRIMARY KEY (library_id, stem_norm)
  );

  CREATE TABLE settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE license_state (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    data TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE VIRTUAL TABLE words_fts USING fts5(
    word, stem,
    content = 'words', content_rowid = 'id',
    tokenize = 'unicode61 remove_diacritics 2'
  );
  CREATE TRIGGER words_fts_insert AFTER INSERT ON words BEGIN
    INSERT INTO words_fts(rowid, word, stem) VALUES (new.id, new.word, new.stem);
  END;
  CREATE TRIGGER words_fts_delete AFTER DELETE ON words BEGIN
    INSERT INTO words_fts(words_fts, rowid, word, stem) VALUES ('delete', old.id, old.word, old.stem);
  END;
  CREATE TRIGGER words_fts_update AFTER UPDATE ON words BEGIN
    INSERT INTO words_fts(words_fts, rowid, word, stem) VALUES ('delete', old.id, old.word, old.stem);
    INSERT INTO words_fts(rowid, word, stem) VALUES (new.id, new.word, new.stem);
  END;
  `,
  // A device is remembered once per library, by the folder it was picked at.
  `
  CREATE UNIQUE INDEX devices_library_path ON devices(library_id, last_path);
  `,
]

export const SCHEMA_VERSION = MIGRATIONS.length

/** Applies every migration above the database's `user_version`, each in its own transaction. */
export function migrate(db: Database.Database): void {
  const current = db.pragma('user_version', { simple: true }) as number
  if (current > SCHEMA_VERSION) {
    throw new Error(
      `library.db is from a newer version of the app (schema ${current}, this app knows ${SCHEMA_VERSION}).`,
    )
  }
  for (let version = current; version < SCHEMA_VERSION; version++) {
    db.transaction(() => {
      db.exec(MIGRATIONS[version]!)
      db.pragma(`user_version = ${version + 1}`)
    })()
  }
}
