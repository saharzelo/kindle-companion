import type Database from 'better-sqlite3'
import type { BookLookupRow, DateLookupRow } from '../../shared/ipc-contract'

export function getLookupsByAsin(db: Database.Database, asin: string): BookLookupRow[] {
  const query = `
    SELECT w.word, l.usage, strftime('%m/%d/%Y %H:%M:%S', datetime(l.timestamp / 1000, 'unixepoch')) as timestamp_formatted, w.stem
    FROM BOOK_INFO b
    JOIN LOOKUPS l ON b.id = l.book_key
    JOIN WORDS w ON l.word_key = w.id
    WHERE b.asin = ?
    ORDER BY l.timestamp DESC
  `
  return db.prepare(query).all(asin) as BookLookupRow[]
}

export function getLookupsByDate(db: Database.Database, date: string): DateLookupRow[] {
  // One row per word: SQLite returns the bare columns from the row holding MAX(l.timestamp).
  const query = `
    SELECT w.word, b.title, l.usage, strftime('%m/%d/%Y %H:%M:%S', datetime(l.timestamp / 1000, 'unixepoch')) as timestamp_formatted, w.stem, b.asin, MAX(l.timestamp) AS ts
    FROM LOOKUPS l
    JOIN WORDS w ON l.word_key = w.id
    LEFT JOIN BOOK_INFO b ON b.id = l.book_key
    WHERE date(l.timestamp / 1000, 'unixepoch') = ?
    GROUP BY w.word
    ORDER BY ts DESC
  `
  return db.prepare(query).all(date) as DateLookupRow[]
}

export function getLatestLookupDate(db: Database.Database): { latest_date: string | null } {
  const query = `SELECT date(MAX(timestamp) / 1000, 'unixepoch') AS latest_date FROM LOOKUPS`
  return db.prepare(query).get() as { latest_date: string | null }
}

export function getLookupCount(db: Database.Database): { lookupCount: number } {
  return db.prepare('SELECT COUNT(*) as lookupCount FROM LOOKUPS').get() as { lookupCount: number }
}

export function getWordCount(db: Database.Database): { wordCount: number } {
  return db.prepare('SELECT COUNT(DISTINCT word_key) as wordCount FROM LOOKUPS').get() as {
    wordCount: number
  }
}
