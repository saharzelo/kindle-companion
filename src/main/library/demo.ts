import path from 'node:path'
import { copyProfileCovers } from '../covers'
import type { LibraryDb } from './db'
import { importVocab } from './importer'
import { createLibrary } from './libraries'

export const DEMO_LIBRARY_NAME = 'Demo'

export interface DemoPaths {
  /** Folder holding the bundled `vocab.db` and `thumbnails/`. */
  demoDir: string
  coversDir: string
  tmpDir: string
}

/** Creates the read-only demo library from the bundled data, if it doesn't exist yet. */
export async function seedDemoLibrary(lib: LibraryDb, paths: DemoPaths): Promise<number> {
  const existing = lib.prepare('SELECT id FROM libraries WHERE is_demo = 1').pluck().get() as
    number | undefined
  if (existing !== undefined) {
    return existing
  }
  const library = createLibrary(lib, DEMO_LIBRARY_NAME, { isDemo: true })
  try {
    await importVocab(lib, {
      libraryId: library.id,
      vocabPath: path.join(paths.demoDir, 'vocab.db'),
      tmpDir: paths.tmpDir,
      source: 'demo',
      copyCovers: () => copyProfileCovers(path.join(paths.demoDir, 'thumbnails'), paths.coversDir),
    })
  } catch (err) {
    // Try again on the next launch.
    lib.prepare('DELETE FROM libraries WHERE id = ?').run(library.id)
    throw err
  }
  return library.id
}
