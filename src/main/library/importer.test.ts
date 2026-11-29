import fs from 'node:fs'
import path from 'node:path'
import Database from 'better-sqlite3'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { importVocab } from './importer'
import { createLibrary } from './libraries'
import { count, DEMO_DB, makeEnv, type TestEnv } from './testUtils'

let env: TestEnv
beforeEach(() => (env = makeEnv()))
afterEach(() => env.cleanup())

const demo = new Database(DEMO_DB, { readonly: true })
const DEMO = {
  books: demo.prepare('SELECT COUNT(*) FROM BOOK_INFO').pluck().get() as number,
  // Plus words that only appear as a lookup's word_key.
  words: demo
    .prepare(
      `SELECT COUNT(*) FROM (SELECT id FROM WORDS UNION SELECT word_key FROM LOOKUPS WHERE word_key IS NOT NULL)`,
    )
    .pluck()
    .get() as number,
  lookups: demo.prepare('SELECT COUNT(*) FROM LOOKUPS').pluck().get() as number,
}
demo.close()

function run(libraryId: number, vocabPath = DEMO_DB) {
  return importVocab(env.lib, { libraryId, vocabPath, tmpDir: env.tmpDir, source: 'kindle' })
}

function counts(libraryId: number) {
  return {
    books: count(env.lib, 'books', libraryId),
    words: count(env.lib, 'words', libraryId),
    lookups: count(env.lib, 'lookups', libraryId),
  }
}

describe('importVocab', () => {
  it('imports the demo database, and a second import adds nothing', async () => {
    const { id } = createLibrary(env.lib, 'mine')
    expect(await run(id)).toEqual({
      booksAdded: DEMO.books,
      wordsAdded: DEMO.words,
      lookupsAdded: DEMO.lookups,
    })
    expect(counts(id)).toEqual(DEMO)
    expect(await run(id)).toEqual({ booksAdded: 0, wordsAdded: 0, lookupsAdded: 0 })
    expect(counts(id)).toEqual(DEMO)
    // The snapshot is cleaned up.
    expect(fs.readdirSync(env.tmpDir)).toEqual([])
  })

  it('adds only the difference from an extended copy, including rows still in the WAL', async () => {
    const { id } = createLibrary(env.lib, 'mine')
    await run(id)

    const copy = path.join(env.root, 'extended.db')
    fs.copyFileSync(DEMO_DB, copy)
    const writer = new Database(copy)
    writer.pragma('journal_mode = WAL')
    writer.pragma('wal_autocheckpoint = 0')
    writer.exec(`
      INSERT INTO BOOK_INFO (id, asin, guid, lang, title, authors)
        VALUES ('New_Book:1', 'NEWASIN1', 'New_Book:1', 'en', 'A New Book', 'Someone');
      INSERT INTO WORDS (id, word, stem, lang, timestamp) VALUES ('en:zephyr', 'zephyr', 'zephyr', 'en', 1700000000000);
      INSERT INTO LOOKUPS (id, word_key, book_key, dict_key, pos, usage, timestamp)
        VALUES ('New_Book:1:1:1', 'en:zephyr', 'New_Book:1', '', '1', 'A zephyr blew.', 1700000000001);
      INSERT INTO LOOKUPS (id, word_key, book_key, dict_key, pos, usage, timestamp)
        VALUES ('New_Book:1:2:1', 'en:probably', 'New_Book:1', '', '2', 'Probably.', 1700000000002);
    `)
    // The new rows exist only in the -wal file while `writer` is open.
    expect(fs.statSync(`${copy}-wal`).size).toBeGreaterThan(0)

    expect(await run(id, copy)).toEqual({ booksAdded: 1, wordsAdded: 1, lookupsAdded: 2 })
    writer.close()
    expect(counts(id)).toEqual({
      books: DEMO.books + 1,
      words: DEMO.words + 1,
      lookups: DEMO.lookups + 2,
    })
    const added = env.lib
      .prepare(
        `SELECT b.title FROM lookups l JOIN books b ON b.id = l.book_id
         WHERE l.kindle_id = 'New_Book:1:2:1'`,
      )
      .pluck()
      .get()
    expect(added).toBe('A New Book')
  })

  it('keeps history the device no longer has', async () => {
    const { id } = createLibrary(env.lib, 'mine')
    await run(id)
    const reset = path.join(env.root, 'reset.db')
    fs.copyFileSync(DEMO_DB, reset)
    const db = new Database(reset)
    db.exec('DELETE FROM LOOKUPS; DELETE FROM WORDS; DELETE FROM BOOK_INFO;')
    db.close()
    expect(await run(id, reset)).toEqual({ booksAdded: 0, wordsAdded: 0, lookupsAdded: 0 })
    expect(counts(id)).toEqual(DEMO)
  })

  it('keeps libraries apart', async () => {
    const a = createLibrary(env.lib, 'a')
    const b = createLibrary(env.lib, 'b')
    await run(a.id)
    expect(counts(b.id)).toEqual({ books: 0, words: 0, lookups: 0 })
    await run(b.id)
    expect(counts(a.id)).toEqual(DEMO)
    expect(counts(b.id)).toEqual(DEMO)
  })

  it('logs every run in sync_runs', async () => {
    const { id } = createLibrary(env.lib, 'mine')
    await run(id)
    const corrupt = path.join(env.root, 'corrupt.db')
    fs.writeFileSync(corrupt, 'this is not a database')
    await expect(run(id, corrupt)).rejects.toThrow()

    const runs = env.lib
      .prepare(
        'SELECT source, status, lookups_added AS lookupsAdded, error FROM sync_runs WHERE library_id = ? ORDER BY id',
      )
      .all(id) as { source: string; status: string; lookupsAdded: number; error: string | null }[]
    expect(runs).toHaveLength(2)
    expect(runs[0]).toMatchObject({
      source: 'kindle',
      status: 'ok',
      lookupsAdded: DEMO.lookups,
      error: null,
    })
    expect(runs[1]!.status).toBe('error')
    expect(runs[1]!.error).toBeTruthy()
  })

  it('normalizes stems for case-insensitive grouping', async () => {
    const copy = path.join(env.root, 'cased.db')
    fs.copyFileSync(DEMO_DB, copy)
    const db = new Database(copy)
    db.exec(`
      INSERT INTO WORDS (id, word, stem, lang) VALUES ('en:Shake', 'Shake', 'Shake', 'en');
      INSERT INTO WORDS (id, word, stem, lang) VALUES ('de:Über', 'Über', '', 'de');
    `)
    db.close()
    const { id } = createLibrary(env.lib, 'mine')
    await run(id, copy)
    const norm = (kindleId: string) =>
      env.lib.prepare('SELECT stem_norm FROM words WHERE kindle_id = ?').pluck().get(kindleId)
    expect(norm('en:Shake')).toBe(norm('en:shakes'))
    expect(norm('de:Über')).toBe('über')
  })
})
