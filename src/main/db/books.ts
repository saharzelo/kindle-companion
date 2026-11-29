import type Database from 'better-sqlite3'
import type { BookDetails, BookRow, BookWordCount } from '../../shared/ipc-contract'

// Kindle schema note: LOOKUPS.book_key references BOOK_INFO.id (not guid),
// and the time of a lookup is LOOKUPS.timestamp (WORDS.timestamp is the first lookup only).

export function getAllBooks(db: Database.Database): BookRow[] {
  return db.prepare('SELECT title, asin FROM BOOK_INFO').all() as BookRow[]
}

export function getBookByAsin(db: Database.Database, asin: string): BookDetails | null {
  const query = `
    SELECT
      b.title AS title,
      b.authors AS author,
      strftime('%m/%d/%Y', datetime(MIN(l.timestamp) / 1000, 'unixepoch')) AS minTime,
      strftime('%m/%d/%Y', datetime(MAX(l.timestamp) / 1000, 'unixepoch')) AS maxTime,
      COUNT(DISTINCT l.word_key) AS wordCount
    FROM
      BOOK_INFO b
      LEFT JOIN LOOKUPS l ON l.book_key = b.id
    WHERE
      b.asin = ?
    GROUP BY
      b.asin;
  `
  return (db.prepare(query).get(asin) as BookDetails | undefined) ?? null
}

export function getBooksByDate(db: Database.Database, date: string): BookRow[] {
  const query = `
    SELECT DISTINCT b.title, b.asin
    FROM LOOKUPS l
    JOIN BOOK_INFO b ON b.id = l.book_key
    WHERE date(l.timestamp / 1000, 'unixepoch') = ?
  `
  return db.prepare(query).all(date) as BookRow[]
}

export function getBookCount(db: Database.Database): { bookCount: number } {
  return db.prepare('SELECT COUNT(*) as bookCount FROM BOOK_INFO').get() as { bookCount: number }
}

export function getWordCountByAsin(db: Database.Database): BookWordCount[] {
  const query = `
    SELECT
      b.asin,
      COUNT(DISTINCT l.word_key) AS wordCount
    FROM
      BOOK_INFO b
    LEFT JOIN LOOKUPS l ON b.id = l.book_key
    GROUP BY b.asin;
  `
  return db.prepare(query).all() as BookWordCount[]
}
