import Database from 'better-sqlite3'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { importVocab } from './importer'
import { createLibrary } from './libraries'
import * as q from './queries'
import { DEMO_DB, makeEnv, type TestEnv } from './testUtils'

let env: TestEnv
let id: number
const demo = new Database(DEMO_DB, { readonly: true })
const scalar = (sql: string) => demo.prepare(sql).pluck().get() as number

beforeAll(async () => {
  env = makeEnv()
  id = createLibrary(env.lib, 'mine').id
  await importVocab(env.lib, {
    libraryId: id,
    vocabPath: DEMO_DB,
    tmpDir: env.tmpDir,
    source: 'kindle',
  })
})
afterAll(() => {
  env.cleanup()
  demo.close()
})

describe('library queries on the demo data', () => {
  it('counts books, looked-up words and lookups like the raw Kindle data', () => {
    const stats = q.getStats(env.lib, id)
    expect(stats.bookCount).toBe(scalar('SELECT COUNT(*) FROM BOOK_INFO'))
    expect(stats.wordCount).toBe(scalar('SELECT COUNT(DISTINCT word_key) FROM LOOKUPS'))
    expect(stats.lookupCount).toBe(scalar('SELECT COUNT(*) FROM LOOKUPS'))
    expect(stats.lastLookupAt).toBe(scalar('SELECT MAX(timestamp) FROM LOOKUPS'))
    expect(stats.firstLookupAt).toBe(scalar('SELECT MIN(timestamp) FROM LOOKUPS'))
  })

  it('lists books with per-book counts that match', () => {
    const books = q.listBooks(env.lib, id)
    expect(books).toHaveLength(scalar('SELECT COUNT(*) FROM BOOK_INFO'))
    for (const book of books) {
      const kindle = demo
        .prepare(
          `SELECT COUNT(DISTINCT l.word_key) AS words, COUNT(l.id) AS lookups
           FROM BOOK_INFO b LEFT JOIN LOOKUPS l ON l.book_key = b.id WHERE b.asin = ?`,
        )
        .get(book.asin) as { words: number; lookups: number }
      expect([book.wordCount, book.lookupCount]).toEqual([kindle.words, kindle.lookups])
      expect(q.getBook(env.lib, id, book.id)).toEqual(book)
      const lookups = q.lookupsByBook(env.lib, id, book.id)
      expect(lookups).toHaveLength(book.lookupCount)
      expect(lookups.map((l) => l.lookedUpAt)).toEqual(
        lookups.map((l) => l.lookedUpAt).sort((a, b) => b - a),
      )
    }
    expect(q.getBook(env.lib, id, 999999)).toBeNull()
  })

  it('returns lookups in a time range, newest first', () => {
    const last = q.getStats(env.lib, id).lastLookupAt!
    const day = 24 * 60 * 60 * 1000
    const rows = q.lookupsInRange(env.lib, id, last - day, last + 1)
    expect(rows.length).toBeGreaterThan(0)
    expect(rows[0]!.lookedUpAt).toBe(last)
    expect(rows.every((r) => r.lookedUpAt >= last - day)).toBe(true)
    expect(q.lookupsInRange(env.lib, id, last + 1, last + 2)).toEqual([])
  })

  it('finds every lookup of a word through its stem', () => {
    // "shakes" has the stem "shake".
    const usage = q.lookupsByWord(env.lib, id, 'Shakes')
    expect(usage.length).toBeGreaterThan(0)
    expect(usage.every((u) => u.stemNorm === 'shake')).toBe(true)
    expect(q.lookupsByWord(env.lib, id, 'shake')).toEqual(usage)
    expect(q.lookupsByWord(env.lib, id, 'no-such-word')).toEqual([])
  })

  it('searches words regardless of case', () => {
    const lower = q.searchWords(env.lib, id, 'prob')
    expect(lower.map((w) => w.stemNorm)).toContain('probably')
    expect(q.searchWords(env.lib, id, 'PROB')).toEqual(lower)
    expect(q.searchWords(env.lib, id, 'Probably')).toEqual(q.searchWords(env.lib, id, 'probably'))
    expect(q.searchWords(env.lib, id, '  "*  ')).toEqual([])
    const shake = q.searchWords(env.lib, id, 'shake')
    expect(shake.filter((w) => w.stemNorm === 'shake')).toHaveLength(1)
  })

  it('builds safe FTS queries from user input', () => {
    expect(q.toFtsQuery('Hello world')).toBe('"Hello"* "world"*')
    expect(q.toFtsQuery('a"b OR c*')).toBe('"a"* "b"* "OR"* "c"*')
    expect(q.toFtsQuery('  ')).toBeNull()
  })
})
