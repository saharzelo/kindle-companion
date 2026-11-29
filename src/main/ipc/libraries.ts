import { z } from 'zod'
import { getLibraryDb } from '../library/instance'
import {
  createLibrary,
  deleteLibrary,
  getActiveLibraryId,
  listLibraries,
  renameLibrary,
  setActiveLibrary,
} from '../library/libraries'
import { handle, noArgs } from './register'
import { id, name } from './schemas'

export function registerLibrariesHandlers(): void {
  const db = getLibraryDb

  handle('libraries:list', noArgs, () => listLibraries(db()))
  handle('libraries:active', noArgs, () => getActiveLibraryId(db()))
  handle('libraries:select', z.tuple([id]), (libraryId) => {
    setActiveLibrary(db(), libraryId)
    return null
  })
  handle('libraries:create', z.tuple([name]), (libraryName) => createLibrary(db(), libraryName))
  handle('libraries:rename', z.tuple([id, name]), (libraryId, libraryName) => {
    renameLibrary(db(), libraryId, libraryName)
    return null
  })
  handle('libraries:delete', z.tuple([id]), (libraryId) => {
    deleteLibrary(db(), libraryId)
    return null
  })
}
