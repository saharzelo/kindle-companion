import { app } from 'electron'
import path from 'node:path'

const APPNAME = 'kindle-companion'

export interface Config {
  tmpDir: string
  appDir: string
  profileDir: string
  vocabFilePath: string
  currDir: string
}

let config: Config | undefined

function defaults(): Config {
  const tmpDir = path.join(app.getPath('temp'), APPNAME)
  const appDir = path.join(app.getPath('userData'), APPNAME)
  return {
    tmpDir,
    appDir,
    profileDir: path.join(appDir, 'profiles'),
    vocabFilePath: path.join('system', 'vocabulary', 'vocab.db'),
    currDir: tmpDir,
  }
}

export function getConfig(): Config {
  config ??= defaults()
  return config
}

export function setConfig(changes: Partial<Config>): void {
  config = { ...getConfig(), ...changes }
}
