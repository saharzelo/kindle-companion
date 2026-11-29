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
    // Words are counted per stem, so the 66 Kindle word keys become fewer words.
    expect(stats.wordCount).toBe(q.listWords(env.lib, id, {}).length)
    expect(stats.wordCount).toBeLessThan(scalar('SELECT COUNT(DISTINCT word_key) FROM LOOKUPS'))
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
          `SELECT COUNT(l.id) AS lookups
           FROM BOOK_INFO b LEFT JOIN LOOKUPS l ON l.book_key = b.id WHERE b.asin = ?`,
        )
        .get(book.asin) as { lookups: number }
      expect(book.lookupCount).toBe(kindle.lookups)
      expect(book.wordCount).toBe(q.listWords(env.lib, id, { bookId: book.id }).length)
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

  it('lists every looked-up word once per stem', () => {
    const all = q.listWords(env.lib, id, {})
    expect(all.length).toBeGreaterThan(0)
    expect(new Set(all.map((w) => w.stemNorm)).size).toBe(all.length)
    expect(all.reduce((n, w) => n + w.lookupCount, 0)).toBe(scalar('SELECT COUNT(*) FROM LOOKUPS'))
    const times = all.map((w) => w.lastLookupAt)
    expect([...times].sort((a, b) => b - a)).toEqual(times)
    expect(q.listWords(env.lib, id, { query: '' })).toEqual(all)
  })

  it('searches words regardless of case', () => {
    const lower = q.listWords(env.lib, id, { query: 'prob' })
    expect(lower.map((w) => w.stemNorm)).toContain('probably')
    expect(q.listWords(env.lib, id, { query: 'PROB' })).toEqual(lower)
    expect(q.listWords(env.lib, id, { query: 'Word' })).toEqual(
      q.listWords(env.lib, id, { query: 'word' }),
    )
    expect(q.listWords(env.lib, id, { query: 'Probably' })).toEqual(
      q.listWords(env.lib, id, { query: 'probably' }),
    )
    expect(q.listWords(env.lib, id, { query: '  "*  ' })).toEqual([])
    const shake = q.listWords(env.lib, id, { query: 'shake' })
    expect(shake.filter((w) => w.stemNorm === 'shake')).toHaveLength(1)
  })

  it('filters words by book, language and date, counting only matching lookups', () => {
    const [book] = q.listBooks(env.lib, id)
    const inBook = q.listWords(env.lib, id, { bookId: book!.id })
    expect(inBook.length).toBe(book!.wordCount)
    expect(inBook.reduce((n, w) => n + w.lookupCount, 0)).toBe(book!.lookupCount)
    expect(inBook.every((w) => w.bookCount === 1)).toBe(true)

    const { langs } = q.getStats(env.lib, id)
    expect(langs.length).toBeGreaterThan(0)
    expect(q.listWords(env.lib, id, { lang: langs[0] }).every((w) => w.lang === langs[0])).toBe(
      true,
    )
    expect(q.listWords(env.lib, id, { lang: 'xx' })).toEqual([])

    const last = q.getStats(env.lib, id).lastLookupAt!
    const day = 24 * 60 * 60 * 1000
    const recent = q.listWords(env.lib, id, { from: last - day, to: last + 1 })
    const lookups = q.lookupsInRange(env.lib, id, last - day, last + 1)
    expect(recent.reduce((n, w) => n + w.lookupCount, 0)).toBe(lookups.length)
    expect(recent.every((w) => w.firstLookupAt >= last - day)).toBe(true)
  })

  it('builds safe FTS queries from user input', () => {
    expect(q.toFtsQuery('Hello world')).toBe('"Hello"* "world"*')
    expect(q.toFtsQuery('a"b OR c*')).toBe('"a"* "b"* "OR"* "c"*')
    expect(q.toFtsQuery('  ')).toBeNull()
  })
})
