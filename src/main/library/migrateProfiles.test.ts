import fs from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { importVocab } from './importer'
import { createLibrary, findLibraryByName, listLibraries } from './libraries'
import { migrateProfiles } from './migrateProfiles'
import { count, DEMO_DB, DEMO_DIR, makeEnv, type TestEnv } from './testUtils'

let env: TestEnv
beforeEach(() => (env = makeEnv()))
afterEach(() => env.cleanup())

/** A 1.0.x profile folder: vocab.db plus thumbnails/<asin>.jpg. */
function writeV1Profile(name: string): string {
  const dir = path.join(env.profileDir, name)
  fs.mkdirSync(path.join(dir, 'thumbnails'), { recursive: true })
  fs.copyFileSync(DEMO_DB, path.join(dir, 'vocab.db'))
  for (const file of fs.readdirSync(path.join(DEMO_DIR, 'thumbnails')).slice(0, 2)) {
    fs.copyFileSync(path.join(DEMO_DIR, 'thumbnails', file), path.join(dir, 'thumbnails', file))
  }
  fs.writeFileSync(path.join(dir, 'thumbnails', 'notes.txt'), 'ignored')
  return dir
}

describe('migrateProfiles', () => {
  it('turns a v1 profile folder into a library with the same data and covers', async () => {
    const folder = writeV1Profile('reading')
    expect(await migrateProfiles(env.lib, env)).toEqual(['reading'])

    const library = findLibraryByName(env.lib, 'reading')!
    const direct = createLibrary(env.lib, 'direct')
    await importVocab(env.lib, {
      libraryId: direct.id,
      vocabPath: DEMO_DB,
      tmpDir: env.tmpDir,
      source: 'kindle',
    })
    for (const table of ['books', 'words', 'lookups']) {
      expect(count(env.lib, table, library.id)).toBe(count(env.lib, table, direct.id))
    }
    expect(fs.readdirSync(env.coversDir).sort()).toEqual(
      fs
        .readdirSync(path.join(folder, 'thumbnails'))
        .filter((f) => f.endsWith('.jpg'))
        .sort(),
    )
    const run = env.lib
      .prepare('SELECT source, status FROM sync_runs WHERE library_id = ?')
      .get(library.id)
    expect(run).toEqual({ source: 'migration', status: 'ok' })
    // The old folder stays as a backup.
    expect(fs.existsSync(path.join(folder, 'vocab.db'))).toBe(true)
  })

  it('runs once', async () => {
    writeV1Profile('reading')
    await migrateProfiles(env.lib, env)
    writeV1Profile('later')
    expect(await migrateProfiles(env.lib, env)).toEqual([])
    expect(listLibraries(env.lib).map((l) => l.name)).toEqual(['reading'])
  })

  it('skips the old demo folder, stray files and folders without a vocab.db', async () => {
    writeV1Profile('demo_profile')
    fs.mkdirSync(path.join(env.profileDir, 'empty'))
    fs.writeFileSync(path.join(env.profileDir, 'file.txt'), '')
    expect(await migrateProfiles(env.lib, env)).toEqual([])
  })

  it('renames when a library already has the name, and skips broken profiles', async () => {
    createLibrary(env.lib, 'Reading')
    writeV1Profile('reading')
    const broken = path.join(env.profileDir, 'broken')
    fs.mkdirSync(broken)
    fs.writeFileSync(path.join(broken, 'vocab.db'), 'not a database')
    expect(await migrateProfiles(env.lib, env)).toEqual(['reading (2)'])
    expect(findLibraryByName(env.lib, 'broken')).toBeNull()
  })

  it('does nothing without a profiles folder', async () => {
    expect(await migrateProfiles(env.lib, env)).toEqual([])
  })
})
