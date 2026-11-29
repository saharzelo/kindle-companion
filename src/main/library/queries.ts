import type { LibraryStats, LookupItem, WordFilter, WordListItem } from '../../shared/ipc-contract'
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
      `SELECT COUNT(DISTINCT w.stem_norm) AS wordCount, COUNT(*) AS lookupCount,
              MIN(l.looked_up_at) AS firstLookupAt, MAX(l.looked_up_at) AS lastLookupAt
       FROM lookups l JOIN words w ON w.id = l.word_id WHERE l.library_id = ?`,
    )
    .get(libraryId) as Omit<LibraryStats, 'bookCount' | 'langs'>
  const bookCount = db
    .prepare('SELECT COUNT(*) FROM books WHERE library_id = ?')
    .pluck()
    .get(libraryId) as number
  const langs = db
    .prepare(
      'SELECT DISTINCT lang FROM words WHERE library_id = ? AND lang IS NOT NULL ORDER BY lang',
    )
    .pluck()
    .all(libraryId) as string[]
  return { bookCount, ...totals, langs }
}

const BOOK_SQL = `
  SELECT
    b.id, b.asin, b.title, b.authors, b.lang,
    COUNT(DISTINCT w.stem_norm) AS wordCount,
    COUNT(l.id) AS lookupCount,
    MIN(l.looked_up_at) AS firstLookupAt,
    MAX(l.looked_up_at) AS lastLookupAt
  FROM books b
  LEFT JOIN lookups l ON l.book_id = b.id
  LEFT JOIN words w ON w.id = l.word_id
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

/** Looked-up words matching `filter`, one row per stem, most recently looked up first. */
export function listWords(db: LibraryDb, libraryId: number, filter: WordFilter): WordListItem[] {
  const fts = filter.query === undefined ? null : toFtsQuery(filter.query)
  if (filter.query !== undefined && filter.query.trim() !== '' && !fts) {
    // Only punctuation: nothing can match.
    return []
  }
  return db
    .prepare(
      `WITH filtered AS (
         SELECT w.stem_norm, w.word, w.lang, l.id AS lookup_id, l.book_id, l.looked_up_at
         FROM lookups l JOIN words w ON w.id = l.word_id
         WHERE l.library_id = @lib
           AND (@bookId IS NULL OR l.book_id = @bookId)
           AND (@lang IS NULL OR w.lang = @lang)
           AND (@from IS NULL OR l.looked_up_at >= @from)
           AND (@to IS NULL OR l.looked_up_at < @to)
           AND (@fts IS NULL OR w.stem_norm IN (
             SELECT w2.stem_norm FROM words_fts f JOIN words w2 ON w2.id = f.rowid
             WHERE words_fts MATCH @fts AND w2.library_id = @lib
           ))
       ),
       ranked AS (
         SELECT *, ROW_NUMBER() OVER (
           PARTITION BY stem_norm ORDER BY looked_up_at DESC, lookup_id DESC
         ) AS rn
         FROM filtered
       )
       SELECT
         stem_norm AS stemNorm,
         MAX(CASE WHEN rn = 1 THEN word END) AS word,
         MAX(lang) AS lang,
         COUNT(*) AS lookupCount,
         COUNT(DISTINCT book_id) AS bookCount,
         MIN(looked_up_at) AS firstLookupAt,
         MAX(looked_up_at) AS lastLookupAt
       FROM ranked
       GROUP BY stem_norm
       ORDER BY lastLookupAt DESC, stem_norm`,
    )
    .all({
      lib: libraryId,
      bookId: filter.bookId ?? null,
      lang: filter.lang ?? null,
      from: filter.from ?? null,
      to: filter.to ?? null,
      fts,
    }) as WordListItem[]
}
