import fs from 'node:fs'
import path from 'node:path'
import { copyProfileCovers } from '../covers'
import type { LibraryDb } from './db'
import { importVocab } from './importer'
import { createLibrary, uniqueLibraryName } from './libraries'
import { getSetting, setSetting } from './settings'

const DONE_KEY = 'profilesMigrated'
/** The old bundled demo; the demo library is seeded separately. */
const SKIPPED = new Set(['demo_profile'])

export interface MigrationPaths {
  profileDir: string
  coversDir: string
  tmpDir: string
}

/**
 * Turns each 1.0.x profile folder (`<name>/vocab.db` + `thumbnails/<asin>.jpg`) into a library, once.
 * The folders are left in place as a backup. Returns the names of the libraries created.
 */
export async function migrateProfiles(lib: LibraryDb, paths: MigrationPaths): Promise<string[]> {
  if (getSetting<boolean>(lib, DONE_KEY)) {
    return []
  }
  const created: string[] = []
  const entries = fs.existsSync(paths.profileDir)
    ? fs.readdirSync(paths.profileDir, { withFileTypes: true })
    : []
  for (const entry of entries) {
    const folder = path.join(paths.profileDir, entry.name)
    const vocabPath = path.join(folder, 'vocab.db')
    if (!entry.isDirectory() || SKIPPED.has(entry.name) || !fs.existsSync(vocabPath)) {
      continue
    }
    let libraryId: number | undefined
    try {
      const library = createLibrary(lib, uniqueLibraryName(lib, entry.name))
      libraryId = library.id
      await importVocab(lib, {
        libraryId,
        vocabPath,
        tmpDir: paths.tmpDir,
        source: 'migration',
        copyCovers: () => copyProfileCovers(path.join(folder, 'thumbnails'), paths.coversDir),
      })
      created.push(library.name)
    } catch (err) {
      // Keep going; the folder is still there, and a half-made library would only confuse.
      console.error(`Couldn't migrate the profile "${entry.name}":`, err)
      if (libraryId !== undefined) {
        lib.prepare('DELETE FROM libraries WHERE id = ?').run(libraryId)
      }
    }
  }
  setSetting(lib, DONE_KEY, true)
  return created
}
