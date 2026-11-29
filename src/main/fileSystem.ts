import { app } from 'electron'
import path from 'node:path'
import fs from 'node:fs'
import fsExtra from 'fs-extra'
import { DIST_CHANNEL } from './channel'
import { getConfig } from './config'
import { copyLegacyProfiles } from './legacyData'

// Where 1.0.x (named Kindle-Companion) kept its profiles.
const LEGACY_PROFILE_DIR = ['Kindle-Companion', 'kindle-companion', 'profiles']

/** Creates the app folders, copies the demo profile, and wipes tmpDir on quit. */
export function initializeFileSystem(): void {
  const config = getConfig()
  const dirs = [
    config.tmpDir,
    config.appDir,
    config.profileDir,
    path.join(config.tmpDir, 'thumbnails'),
  ]
  for (const dir of dirs) {
    fs.mkdirSync(dir, { recursive: true })
  }

  importLegacyProfiles()
  createDemoProfile()

  app.on('before-quit', () => {
    fsExtra.emptyDirSync(config.tmpDir)
  })
}

function importLegacyProfiles(): void {
  // The sandboxed build can't reach the old folder, and never had one.
  if (DIST_CHANNEL === 'mas') {
    return
  }
  const { profileDir, appDir } = getConfig()
  try {
    const legacy = path.join(app.getPath('appData'), ...LEGACY_PROFILE_DIR)
    copyLegacyProfiles(legacy, profileDir, appDir)
  } catch (err) {
    console.error('Error copying profiles from the previous version:', err)
  }
}

function createDemoProfile(): void {
  const source = app.isPackaged
    ? path.join(process.resourcesPath, 'demo_profile')
    : path.join(app.getAppPath(), 'buildResources', 'demo_profile')
  const destination = path.join(getConfig().profileDir, 'demo_profile')
  try {
    fsExtra.copySync(source, destination, { overwrite: false })
  } catch (err) {
    console.error('Error copying the demo profile:', err)
  }
}
