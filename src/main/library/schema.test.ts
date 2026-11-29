import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openLibraryDb } from './db'
import { SCHEMA_VERSION } from './schema'
import { makeEnv, type TestEnv } from './testUtils'

let env: TestEnv
beforeEach(() => (env = makeEnv()))
afterEach(() => env.cleanup())

describe('library.db schema', () => {
  it('creates a fresh database at the latest version', () => {
    expect(env.lib.pragma('user_version', { simple: true })).toBe(SCHEMA_VERSION)
    expect(env.lib.pragma('foreign_keys', { simple: true })).toBe(1)
    const tables = env.lib
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .pluck()
      .all() as string[]
    for (const t of [
      'libraries',
      'devices',
      'sync_runs',
      'books',
      'words',
      'lookups',
      'clippings',
      'definitions',
      'blocked_words',
      'settings',
      'license_state',
      'words_fts',
    ]) {
      expect(tables).toContain(t)
    }
  })

  it('reopens without re-running migrations', () => {
    env.lib.prepare("INSERT INTO libraries (name, created_at) VALUES ('kept', 1)").run()
    env.lib.close()
    env.lib = openLibraryDb(path.join(env.root, 'library.db'))
    expect(env.lib.prepare('SELECT name FROM libraries').pluck().all()).toEqual(['kept'])
  })

  it('refuses a database from a newer app', () => {
    env.lib.pragma(`user_version = ${SCHEMA_VERSION + 1}`)
    env.lib.close()
    expect(() => openLibraryDb(path.join(env.root, 'library.db'))).toThrow(/newer version/)
    env.lib = openLibraryDb(path.join(env.root, 'other.db'))
  })

  it('keeps the word index in sync on insert, update and delete', () => {
    const { lib } = env
    lib.prepare("INSERT INTO libraries (id, name, created_at) VALUES (1, 'a', 1)").run()
    const insert = lib.prepare(
      'INSERT INTO words (library_id, kindle_id, word, stem, word_norm, stem_norm) VALUES (1, ?, ?, ?, ?, ?)',
    )
    const wordId = insert.run('en:Running', 'Running', 'run', 'running', 'run').lastInsertRowid
    const match = (q: string) =>
      lib.prepare('SELECT rowid FROM words_fts WHERE words_fts MATCH ?').pluck().all(q)
    expect(match('running')).toEqual([wordId])
    expect(match('run')).toEqual([wordId])
    lib.prepare("UPDATE words SET word = 'Ran' WHERE id = ?").run(wordId)
    expect(match('running')).toEqual([])
    expect(match('ran')).toEqual([wordId])
    lib.prepare('DELETE FROM words WHERE id = ?').run(wordId)
    expect(match('ran')).toEqual([])
  })
})
