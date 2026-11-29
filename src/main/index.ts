import { app } from 'electron'
import { handleCoverProtocol, registerCoverScheme } from './coverProtocol'
import { initializeFileSystem } from './fileSystem'
import { applyStoredTheme, registerAppHandlers } from './ipc/app'
import { registerImportHandlers } from './ipc/import'
import { registerLibraryHandlers } from './ipc/library'
import { registerLibrariesHandlers } from './ipc/libraries'
import { applySecurityRestrictions } from './security'
import { startUpdater } from './updater'
import { restoreOrCreateWindow } from './window'

if (!app.requestSingleInstanceLock()) {
  app.quit()
  process.exit(0)
}

applySecurityRestrictions()
registerCoverScheme()

app.on('second-instance', () => void restoreOrCreateWindow())
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
app.on('activate', () => void restoreOrCreateWindow())

app
  .whenReady()
  .then(async () => {
    await initializeFileSystem()
    applyStoredTheme()
    handleCoverProtocol()
    registerLibrariesHandlers()
    registerImportHandlers()
    registerLibraryHandlers()
    registerAppHandlers()
    return restoreOrCreateWindow()
  })
  .then(() => startUpdater())
  .catch((e: unknown) => console.error('Failed to create window:', e))
