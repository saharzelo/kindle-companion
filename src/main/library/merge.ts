import type Database from 'better-sqlite3'
import type { LibraryDb } from './db'
import { normalizeTerm } from './normalize'

export interface MergeCounts {
  booksAdded: number
  wordsAdded: number
  lookupsAdded: number
}

interface KindleBook {
  id: string
  asin: string | null
  guid: string | null
  lang: string | null
  title: string | null
  authors: string | null
}

interface KindleWord {
  id: string
  word: string | null
  stem: string | null
  lang: string | null
  timestamp: number | null
}

interface KindleLookup {
  id: string
  word_key: string | null
  book_key: string | null
  pos: string | null
  usage: string | null
  timestamp: number | null
}

/**
 * Merges a Kindle vocab.db (`src`, Amazon's schema) into one library, keyed on Kindle's own IDs.
 * Rows that already exist are kept; only new books, words and lookups are added.
 * Book titles and authors are refreshed in case the device corrected them.
 */
export function mergeKindleVocab(
  lib: LibraryDb,
  libraryId: number,
  src: Database.Database,
): MergeCounts {
  const books = src
    .prepare('SELECT id, asin, guid, lang, title, authors FROM BOOK_INFO')
    .all() as KindleBook[]
  const words = src
    .prepare('SELECT id, word, stem, lang, timestamp FROM WORDS')
    .all() as KindleWord[]
  const lookups = src
    .prepare('SELECT id, word_key, book_key, pos, usage, timestamp FROM LOOKUPS')
    .all() as KindleLookup[]

  const insertBook = lib.prepare(`
    INSERT INTO books (library_id, kindle_id, asin, guid, lang, title, authors)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (library_id, kindle_id) DO NOTHING
  `)
  const refreshBook = lib.prepare(`
    UPDATE books SET title = ?, authors = ?
    WHERE library_id = ? AND kindle_id = ? AND (title IS NOT ? OR authors IS NOT ?)
  `)
  const insertWord = lib.prepare(`
    INSERT INTO words (library_id, kindle_id, word, stem, word_norm, stem_norm, lang, first_seen_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (library_id, kindle_id) DO NOTHING
  `)
  const insertLookup = lib.prepare(`
    INSERT INTO lookups (library_id, kindle_id, word_id, book_id, usage, pos, looked_up_at)
    SELECT ?, ?, w.id, (SELECT b.id FROM books b WHERE b.library_id = ? AND b.kindle_id = ?), ?, ?, ?
    FROM words w WHERE w.library_id = ? AND w.kindle_id = ?
    ON CONFLICT (library_id, kindle_id) DO NOTHING
  `)

  // Some devices log lookups whose WORDS row is missing. Kindle word IDs are `<lang>:<word>`,
  // so the word can be rebuilt from the key instead of dropping the lookup.
  const known = new Set(words.map((w) => w.id))
  for (const l of lookups) {
    if (l.word_key && !known.has(l.word_key)) {
      known.add(l.word_key)
      words.push(wordFromKey(l.word_key, l.timestamp))
    }
  }

  return lib.transaction((): MergeCounts => {
    const counts: MergeCounts = { booksAdded: 0, wordsAdded: 0, lookupsAdded: 0 }
    for (const b of books) {
      counts.booksAdded += insertBook.run(
        libraryId,
        b.id,
        b.asin,
        b.guid,
        b.lang,
        b.title,
        b.authors,
      ).changes
      refreshBook.run(b.title, b.authors, libraryId, b.id, b.title, b.authors)
    }
    for (const w of words) {
      if (!w.word) {
        continue
      }
      const stem = w.stem || null
      counts.wordsAdded += insertWord.run(
        libraryId,
        w.id,
        w.word,
        stem,
        normalizeTerm(w.word),
        normalizeTerm(stem ?? w.word),
        w.lang,
        w.timestamp || null,
      ).changes
    }
    for (const l of lookups) {
      if (!l.word_key) {
        continue
      }
      counts.lookupsAdded += insertLookup.run(
        libraryId,
        l.id,
        libraryId,
        l.book_key,
        l.usage,
        l.pos,
        l.timestamp ?? 0,
        libraryId,
        l.word_key,
      ).changes
    }
    return counts
  })()
}

function wordFromKey(key: string, timestamp: number | null): KindleWord {
  const sep = key.indexOf(':')
  const word = sep >= 0 ? key.slice(sep + 1) : key
  return { id: key, word, stem: null, lang: sep > 0 ? key.slice(0, sep) : null, timestamp }
}
