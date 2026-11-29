import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { IpcError } from '../errors'
import { seedDemoLibrary } from './demo'
import { importVocab } from './importer'
import {
  createLibrary,
  deleteLibrary,
  ensureImportTarget,
  getActiveLibraryId,
  listLibraries,
  renameLibrary,
  setActiveLibrary,
  validateLibraryName,
} from './libraries'
import { DEMO_DB, DEMO_DIR, makeEnv, type TestEnv } from './testUtils'

let env: TestEnv
beforeEach(() => (env = makeEnv()))
afterEach(() => env.cleanup())

function code(fn: () => unknown): string | undefined {
  try {
    fn()
  } catch (err) {
    return err instanceof IpcError ? err.code : 'OTHER'
  }
  return undefined
}

const seed = () =>
  seedDemoLibrary(env.lib, { demoDir: DEMO_DIR, coversDir: env.coversDir, tmpDir: env.tmpDir })

describe('library names', () => {
  it('trims and accepts ordinary names', () => {
    expect(validateLibraryName('  My books ')).toBe('My books')
    expect(validateLibraryName('ספרים')).toBe('ספרים')
    expect(validateLibraryName('../etc')).toBe('../etc') // names are never paths
  })

  it.each(['', '   ', 'a\nb', 'a\0b', 'x'.repeat(65)])('rejects %j', (name) => {
    expect(code(() => validateLibraryName(name))).toBe('INVALID_INPUT')
  })

  it('rejects duplicates regardless of case', () => {
    createLibrary(env.lib, 'Books')
    expect(code(() => createLibrary(env.lib, 'books'))).toBe('CONFLICT')
    const other = createLibrary(env.lib, 'Other')
    expect(code(() => renameLibrary(env.lib, other.id, 'BOOKS'))).toBe('CONFLICT')
    renameLibrary(env.lib, other.id, 'other') // its own name in another case is fine
  })
})

describe('libraries', () => {
  it('seeds a protected demo library once, with covers', async () => {
    const demoId = await seed()
    expect(await seed()).toBe(demoId)
    const [demo] = listLibraries(env.lib)
    expect(demo).toMatchObject({
      id: demoId,
      name: 'Demo',
      isDemo: true,
      bookCount: 7,
      wordCount: 66,
    })
    expect(demo!.lastSyncAt).not.toBeNull()
    expect(code(() => renameLibrary(env.lib, demoId, 'x'))).toBe('INVALID_INPUT')
    expect(code(() => deleteLibrary(env.lib, demoId))).toBe('INVALID_INPUT')
    expect(code(() => deleteLibrary(env.lib, 12345))).toBe('NOT_FOUND')
  })

  it('imports into the active library, or "My Kindle" when the demo is active', async () => {
    const demoId = await seed()
    setActiveLibrary(env.lib, demoId)
    const target = ensureImportTarget(env.lib)
    expect(target.name).toBe('My Kindle')
    expect(ensureImportTarget(env.lib).id).toBe(target.id)
    const mine = createLibrary(env.lib, 'Mine')
    setActiveLibrary(env.lib, mine.id)
    expect(ensureImportTarget(env.lib).id).toBe(mine.id)
  })

  it('deletes a library with all its rows and clears it as active', async () => {
    const mine = createLibrary(env.lib, 'Mine')
    await importVocab(env.lib, {
      libraryId: mine.id,
      vocabPath: DEMO_DB,
      tmpDir: env.tmpDir,
      source: 'kindle',
    })
    setActiveLibrary(env.lib, mine.id)
    deleteLibrary(env.lib, mine.id)
    expect(getActiveLibraryId(env.lib)).toBeNull()
    for (const table of ['books', 'words', 'lookups', 'sync_runs', 'words_fts']) {
      expect(env.lib.prepare(`SELECT COUNT(*) FROM ${table}`).pluck().get()).toBe(0)
    }
  })

  it('refuses to activate a library that does not exist', () => {
    expect(code(() => setActiveLibrary(env.lib, 42))).toBe('NOT_FOUND')
  })
})
