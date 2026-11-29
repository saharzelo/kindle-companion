import { app } from 'electron'
import { DIST_CHANNEL } from './channel'

/** Checks GitHub releases for updates. Direct downloads only; stores and snap update themselves. */
export function startUpdater(): void {
  if (DIST_CHANNEL !== 'direct' || !app.isPackaged || process.env.SNAP) {
    return
  }
  // Loaded lazily so store builds never load the updater. It's CommonJS, and its
  // autoUpdater export is a getter, which Node only exposes on the default export.
  import('electron-updater')
    .then((updater) => updater.default.autoUpdater.checkForUpdatesAndNotify())
    .catch((err: unknown) => console.error('Update check failed:', err))
}
