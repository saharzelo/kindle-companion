import path from 'node:path'
import fs from 'node:fs'
import { dialog } from 'electron'
import { getConfig } from '../config'
import { copyKindleCovers } from '../covers'
import { getLibraryDb } from '../library/instance'
import { importVocab } from '../library/importer'
import { ensureImportTarget, setActiveLibrary } from '../library/libraries'
import { handle, IpcError, noArgs } from './register'

let importing = false

export function registerImportHandlers(): void {
  handle('library:import', noArgs, async () => {
    if (importing) {
      throw new IpcError('CONFLICT', 'An import is already running.')
    }
    const result = await dialog.showOpenDialog({
      title: 'Select your Kindle',
      properties: ['openDirectory'],
    })
    const kindlePath = result.filePaths[0]
    if (result.canceled || !kindlePath) {
      throw new IpcError('CANCELLED', 'No folder selected.')
    }

    const config = getConfig()
    const vocabPath = path.join(kindlePath, config.vocabFilePath)
    if (!fs.existsSync(vocabPath)) {
      throw new IpcError(
        'INVALID_INPUT',
        "This folder isn't a Kindle: system/vocabulary/vocab.db was not found. Pick the Kindle's root folder.",
      )
    }

    importing = true
    try {
      const lib = getLibraryDb()
      const target = ensureImportTarget(lib)
      const counts = await importVocab(lib, {
        libraryId: target.id,
        vocabPath,
        tmpDir: config.tmpDir,
        source: 'kindle',
        copyCovers: () => copyKindleCovers(kindlePath, config.coversDir),
      }).catch((err: unknown) => {
        console.error('Import failed:', err)
        throw new IpcError('INTERNAL', "Couldn't read the vocabulary database from the Kindle.")
      })
      setActiveLibrary(lib, target.id)
      return { libraryId: target.id, libraryName: target.name, ...counts }
    } finally {
      importing = false
    }
  })
}
