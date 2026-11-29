import path from 'node:path'
import Database from 'better-sqlite3'
import { afterAll, describe, expect, it } from 'vitest'
import * as books from './books'
import * as lookups from './lookups'
import * as words from './words'

const DEMO_DB = path.resolve(__dirname, '../../../buildResources/demo_profile/vocab.db')
const db = new Database(DEMO_DB, { readonly: true, fileMustExist: true })
afterAll(() => db.close())

function scalar(sql: string): number {
  return (db.prepare(sql).pluck().get() as number) ?? 0
}

describe('vocab.db queries on the demo profile', () => {
  it('counts books, lookups and distinct looked-up words', () => {
    expect(books.getBookCount(db).bookCount).toBe(scalar('SELECT COUNT(*) FROM BOOK_INFO'))
    expect(lookups.getLookupCount(db).lookupCount).toBe(scalar('SELECT COUNT(*) FROM LOOKUPS'))
    expect(lookups.getWordCount(db).wordCount).toBe(
      scalar('SELECT COUNT(DISTINCT word_key) FROM LOOKUPS'),
    )
  })

  it('returns every book with a per-book word count', () => {
    const all = books.getAllBooks(db)
    const counts = books.getWordCountByAsin(db)
    expect(all.length).toBeGreaterThan(0)
    expect(counts.map((c) => c.asin).sort()).toEqual(all.map((b) => b.asin).sort())
  })

  it('returns the latest day of lookups, newest first', () => {
    const { latest_date } = lookups.getLatestLookupDate(db)
    expect(latest_date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    const rows = lookups.getLookupsByDate(db, latest_date!)
    expect(rows.length).toBeGreaterThan(0)
    const ts = rows.map((r) => r.ts)
    expect(ts).toEqual([...ts].sort((a, b) => b - a))
    expect(books.getBooksByDate(db, latest_date!).length).toBeGreaterThan(0)
  })

  it('returns book details and its lookups', () => {
    const book = books
      .getAllBooks(db)
      .find((b) => (books.getBookByAsin(db, b.asin)?.wordCount ?? 0) > 0)!
    const details = books.getBookByAsin(db, book.asin)!
    const rows = lookups.getLookupsByAsin(db, book.asin)
    expect(details.title).toBe(book.title)
    expect(new Set(rows.map((r) => r.word)).size).toBeLessThanOrEqual(rows.length)
    expect(rows.length).toBeGreaterThanOrEqual(details.wordCount)
    expect(books.getBookByAsin(db, 'no-such-asin')).toBeNull()
  })

  it('returns every usage of a word, newest first', () => {
    const word = lookups.getLookupsByDate(db, lookups.getLatestLookupDate(db).latest_date!)[0]!.word
    const usage = words.getWordUsageByWord(db, word)
    expect(usage.length).toBeGreaterThan(0)
    expect(usage[0]).toHaveProperty('usage')
  })
})
