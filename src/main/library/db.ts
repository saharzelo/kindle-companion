import Database from 'better-sqlite3'
import { migrate } from './schema'

export type LibraryDb = Database.Database

/** Opens (or creates) a library database and brings its schema up to date. */
export function openLibraryDb(file: string): LibraryDb {
  const db = new Database(file)
  try {
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')
    migrate(db)
  } catch (err) {
    db.close()
    throw err
  }
  return db
}
