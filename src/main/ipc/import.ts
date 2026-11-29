import path from 'node:path'
import fs from 'node:fs'
import { dialog } from 'electron'
import { getConfig } from '../config'
import { closeConnection } from '../db/connection'
import { extractThumbnails } from '../extractors/thumbnails'
import { extractVocabulary } from '../extractors/vocabulary'
import { handle, IpcError, noArgs } from './register'

export function registerImportHandlers(): void {
  handle('kindle:import', noArgs, async () => {
    const result = await dialog.showOpenDialog({
      title: 'Select your Kindle',
      properties: ['openDirectory'],
    })
    const kindlePath = result.filePaths[0]
    if (result.canceled || !kindlePath) {
      throw new IpcError('CANCELLED', 'No folder selected.')
    }

    const vocabPath = path.join(kindlePath, getConfig().vocabFilePath)
    if (!fs.existsSync(vocabPath)) {
      throw new IpcError(
        'INVALID_INPUT',
        "This folder isn't a Kindle: system/vocabulary/vocab.db was not found. Pick the Kindle's root folder.",
      )
    }

    // The import overwrites vocab.db in tmpDir; don't leave a connection open on it.
    closeConnection()
    if (!(await extractVocabulary(kindlePath))) {
      throw new IpcError('INTERNAL', "Couldn't copy the vocabulary database from the Kindle.")
    }
    await extractThumbnails(kindlePath) // covers are best-effort
    return null
  })
}
