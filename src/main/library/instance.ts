import path from 'node:path'
import { getConfig } from '../config'
import { openLibraryDb, type LibraryDb } from './db'

let instance: LibraryDb | undefined

/** The app's `library.db`, opened on first use. */
export function getLibraryDb(): LibraryDb {
  instance ??= openLibraryDb(path.join(getConfig().appDir, 'library.db'))
  return instance
}

export function closeLibraryDb(): void {
  instance?.close()
  instance = undefined
}
