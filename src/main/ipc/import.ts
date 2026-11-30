import { dialog } from 'electron'
import { z } from 'zod'
import { DIST_CHANNEL } from '../channel'
import { syncDeps } from '../devices/access'
import { getDeviceOverview, importPickedFolder, syncDetected, syncDevice } from '../devices/sync'
import { forgetDevice } from '../library/devices'
import { getLibraryDb } from '../library/instance'
import { handle, IpcError, noArgs } from './register'
import { id } from './schemas'

export function registerImportHandlers(): void {
  const db = getLibraryDb

  handle('library:import', noArgs, async () => {
    const result = await dialog.showOpenDialog({
      title: 'Select your Kindle',
      properties: ['openDirectory'],
      // A bookmark lets the sandboxed app open the folder again after a restart or replug.
      securityScopedBookmarks: DIST_CHANNEL === 'mas',
    })
    const root = result.filePaths[0]
    if (result.canceled || !root) {
      throw new IpcError('CANCELLED', 'No folder selected.')
    }
    return importPickedFolder(db(), { root, bookmark: result.bookmarks?.[0] || null }, syncDeps())
  })

  handle('devices:list', noArgs, () => getDeviceOverview(db(), syncDeps()))
  handle('devices:sync', z.tuple([id]), (deviceId) => syncDevice(db(), deviceId, syncDeps()))
  handle('devices:syncDetected', z.tuple([z.string().regex(/^[0-9a-f]{16}$/)]), (key) =>
    syncDetected(db(), key, syncDeps()),
  )
  handle('devices:forget', z.tuple([id]), (deviceId) => {
    forgetDevice(db(), deviceId)
    return null
  })
}
