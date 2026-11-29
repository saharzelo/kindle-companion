import { app } from 'electron'
import path from 'node:path'
import fs from 'node:fs'
import fsExtra from 'fs-extra'
import { getConfig } from './config'

/** Creates the app folders, copies the demo profile, and wipes tmpDir on quit. */
export function initializeFileSystem(): void {
  const config = getConfig()
  const dirs = [
    config.tmpDir,
    config.appDir,
    config.profileDir,
    path.join(config.profileDir, 'demo_profile'),
    path.join(config.tmpDir, 'thumbnails'),
  ]
  for (const dir of dirs) {
    fs.mkdirSync(dir, { recursive: true })
  }

  createDemoProfile()

  app.on('before-quit', () => {
    fsExtra.emptyDirSync(config.tmpDir)
  })
}

function createDemoProfile(): void {
  const appPath = app.isPackaged ? path.join(process.resourcesPath, '..') : app.getAppPath()
  const source = path.join(appPath, 'buildResources', 'demo_profile')
  const destination = path.join(getConfig().profileDir, 'demo_profile')
  try {
    fsExtra.copySync(source, destination, { overwrite: false })
  } catch (err) {
    console.error('Error copying the demo profile:', err)
  }
}
