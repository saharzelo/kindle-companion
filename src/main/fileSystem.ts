import { app } from 'electron'
import path from 'node:path'
import fs from 'node:fs'
import { DIST_CHANNEL } from './channel'
import { getConfig } from './config'
import { copyLegacyProfiles } from './legacyData'
import { closeLibraryDb, getLibraryDb } from './library/instance'
import { seedDemoLibrary } from './library/demo'
import { getActiveLibraryId, listLibraries, setActiveLibrary } from './library/libraries'
import { migrateProfiles } from './library/migrateProfiles'

// Where 1.0.x (named Kindle-Companion) kept its profiles.
const LEGACY_PROFILE_DIR = ['Kindle-Companion', 'kindle-companion', 'profiles']

/**
 * Creates the app folders, opens library.db, seeds the demo library and migrates 1.0.x profiles.
 * tmpDir is emptied and the database closed on quit.
 */
export async function initializeFileSystem(): Promise<void> {
  const config = getConfig()
  for (const dir of [config.tmpDir, config.appDir, config.coversDir]) {
    fs.mkdirSync(dir, { recursive: true })
  }

  app.on('before-quit', () => {
    closeLibraryDb()
    fs.rmSync(config.tmpDir, { recursive: true, force: true })
  })

  importLegacyProfiles()
  const lib = getLibraryDb()
  try {
    await seedDemoLibrary(lib, {
      demoDir: demoDir(),
      coversDir: config.coversDir,
      tmpDir: config.tmpDir,
    })
  } catch (err) {
    console.error("Couldn't create the demo library:", err)
  }
  try {
    await migrateProfiles(lib, config)
  } catch (err) {
    console.error("Couldn't migrate the old profiles:", err)
  }
  if (getActiveLibraryId(lib) === null) {
    // Prefer the user's own data over the demo.
    const first = listLibraries(lib).find((l) => !l.isDemo) ?? listLibraries(lib)[0]
    if (first) {
      setActiveLibrary(lib, first.id)
    }
  }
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

function demoDir(): string {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'demo_profile')
    : path.join(app.getAppPath(), 'buildResources', 'demo_profile')
}
