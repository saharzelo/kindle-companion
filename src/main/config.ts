import { app } from 'electron'
import path from 'node:path'

const APPNAME = 'lookback'

export interface Config {
  /** Scratch space; emptied on quit. */
  tmpDir: string
  /** The app's data root: library.db, covers/ and the 1.0.x profiles/ kept as a backup. */
  appDir: string
  profileDir: string
  coversDir: string
  vocabFilePath: string
}

let config: Config | undefined

function defaults(): Config {
  const appDir = path.join(app.getPath('userData'), APPNAME)
  return {
    tmpDir: path.join(app.getPath('temp'), APPNAME),
    appDir,
    profileDir: path.join(appDir, 'profiles'),
    coversDir: path.join(appDir, 'covers'),
    vocabFilePath: path.join('system', 'vocabulary', 'vocab.db'),
  }
}

export function getConfig(): Config {
  config ??= defaults()
  return config
}
