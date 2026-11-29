import type { LibraryDb } from './db'

export function getSetting<T>(db: LibraryDb, key: string): T | undefined {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').pluck().get(key) as
    string | undefined
  return row === undefined ? undefined : (JSON.parse(row) as T)
}

export function setSetting(db: LibraryDb, key: string, value: unknown): void {
  db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
  ).run(key, JSON.stringify(value))
}
