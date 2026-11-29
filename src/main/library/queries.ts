import type { LibraryStats, LookupItem, WordMatch } from '../../shared/ipc-contract'
import type { LibraryDb } from './db'
import { normalizeTerm } from './normalize'

export interface BookRow {
  id: number
  asin: string | null
  title: string | null
  authors: string | null
  lang: string | null
  wordCount: number
  lookupCount: number
  firstLookupAt: number | null
  lastLookupAt: number | null
}

export function getStats(db: LibraryDb, libraryId: number): LibraryStats {
  const totals = db
    .prepare(
      `SELECT COUNT(DISTINCT word_id) AS wordCount, COUNT(*) AS lookupCount,
              MIN(looked_up_at) AS firstLookupAt, MAX(looked_up_at) AS lastLookupAt
       FROM lookups WHERE library_id = ?`,
    )
    .get(libraryId) as Omit<LibraryStats, 'bookCount'>
  const bookCount = db
    .prepare('SELECT COUNT(*) FROM books WHERE library_id = ?')
    .pluck()
    .get(libraryId) as number
  return { bookCount, ...totals }
}

const BOOK_SQL = `
  SELECT
    b.id, b.asin, b.title, b.authors, b.lang,
    COUNT(DISTINCT l.word_id) AS wordCount,
    COUNT(l.id) AS lookupCount,
    MIN(l.looked_up_at) AS firstLookupAt,
    MAX(l.looked_up_at) AS lastLookupAt
  FROM books b
  LEFT JOIN lookups l ON l.book_id = b.id
`

export function listBooks(db: LibraryDb, libraryId: number): BookRow[] {
  return db
    .prepare(
      `${BOOK_SQL} WHERE b.library_id = ? GROUP BY b.id
       ORDER BY lastLookupAt IS NULL, lastLookupAt DESC, b.title COLLATE NOCASE`,
    )
    .all(libraryId) as BookRow[]
}

export function getBook(db: LibraryDb, libraryId: number, bookId: number): BookRow | null {
  const row = db
    .prepare(`${BOOK_SQL} WHERE b.library_id = ? AND b.id = ? GROUP BY b.id`)
    .get(libraryId, bookId) as BookRow | undefined
  return row ?? null
}

const LOOKUP_SQL = `
  SELECT
    l.id, w.word, w.stem, w.stem_norm AS stemNorm, l.usage, l.looked_up_at AS lookedUpAt,
    b.id AS bookId, b.title AS bookTitle, b.asin
  FROM lookups l
  JOIN words w ON w.id = l.word_id
  LEFT JOIN books b ON b.id = l.book_id
`

export function lookupsByBook(db: LibraryDb, libraryId: number, bookId: number): LookupItem[] {
  return db
    .prepare(`${LOOKUP_SQL} WHERE l.library_id = ? AND l.book_id = ? ORDER BY l.looked_up_at DESC`)
    .all(libraryId, bookId) as LookupItem[]
}

/** Lookups with `from <= looked_up_at < to`, newest first. */
export function lookupsInRange(
  db: LibraryDb,
  libraryId: number,
  from: number,
  to: number,
): LookupItem[] {
  return db
    .prepare(
      `${LOOKUP_SQL} WHERE l.library_id = ? AND l.looked_up_at >= ? AND l.looked_up_at < ?
       ORDER BY l.looked_up_at DESC`,
    )
    .all(libraryId, from, to) as LookupItem[]
}

/** Every lookup sharing the stem of `word` (matched as a word form or a stem), newest first. */
export function lookupsByWord(db: LibraryDb, libraryId: number, word: string): LookupItem[] {
  const norm = normalizeTerm(word)
  return db
    .prepare(
      `${LOOKUP_SQL}
       WHERE l.library_id = ? AND w.stem_norm IN (
         SELECT stem_norm FROM words WHERE library_id = ? AND (word_norm = ? OR stem_norm = ?)
       )
       ORDER BY l.looked_up_at DESC`,
    )
    .all(libraryId, libraryId, norm, norm) as LookupItem[]
}

/** Turns user input into an FTS5 prefix query: every token must match the start of a word. */
export function toFtsQuery(input: string): string | null {
  const tokens = input
    .normalize('NFC')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
  return tokens.length ? tokens.map((t) => `"${t}"*`).join(' ') : null
}

/** Words whose form or stem matches `query`, one row per stem, most looked-up first. */
export function searchWords(db: LibraryDb, libraryId: number, query: string): WordMatch[] {
  const fts = toFtsQuery(query)
  if (!fts) {
    return []
  }
  return db
    .prepare(
      `WITH hits AS (
         SELECT DISTINCT w.stem_norm FROM words_fts f JOIN words w ON w.id = f.rowid
         WHERE words_fts MATCH ? AND w.library_id = ?
       )
       SELECT
         w.stem_norm AS stemNorm,
         (SELECT w2.word FROM words w2 JOIN lookups l2 ON l2.word_id = w2.id
          WHERE w2.library_id = ? AND w2.stem_norm = w.stem_norm
          ORDER BY l2.looked_up_at DESC LIMIT 1) AS word,
         MAX(w.lang) AS lang,
         COUNT(l.id) AS lookupCount,
         MAX(l.looked_up_at) AS lastLookupAt
       FROM hits h
       JOIN words w ON w.library_id = ? AND w.stem_norm = h.stem_norm
       LEFT JOIN lookups l ON l.word_id = w.id
       GROUP BY w.stem_norm
       ORDER BY lookupCount DESC, w.stem_norm
       LIMIT 200`,
    )
    .all(fts, libraryId, libraryId, libraryId)
    .map((row) => {
      const r = row as WordMatch & { word: string | null }
      return { ...r, word: r.word ?? r.stemNorm }
    })
}
