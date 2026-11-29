import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { openLibraryDb, type LibraryDb } from './db'

export const DEMO_DIR = path.resolve(__dirname, '../../../buildResources/demo_profile')
export const DEMO_DB = path.join(DEMO_DIR, 'vocab.db')

export interface TestEnv {
  root: string
  lib: LibraryDb
  tmpDir: string
  coversDir: string
  profileDir: string
  cleanup: () => void
}

/** A fresh library.db plus scratch folders under the OS temp dir. */
export function makeEnv(): TestEnv {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lookback-test-'))
  const env: TestEnv = {
    root,
    lib: openLibraryDb(path.join(root, 'library.db')),
    tmpDir: path.join(root, 'tmp'),
    coversDir: path.join(root, 'covers'),
    profileDir: path.join(root, 'profiles'),
    cleanup: () => {
      // Tests may swap env.lib, so close whichever handle is current.
      env.lib.close()
      fs.rmSync(root, { recursive: true, force: true })
    },
  }
  return env
}

export function count(lib: LibraryDb, table: string, libraryId: number): number {
  return lib
    .prepare(`SELECT COUNT(*) FROM ${table} WHERE library_id = ?`)
    .pluck()
    .get(libraryId) as number
}
