import fs from 'node:fs'
import fsp from 'node:fs/promises'
import fsExtra from 'fs-extra'
import { getConfig, setConfig } from '../config'
import { resolveProfilePath } from '../profilePaths'
import { handle, IpcError, noArgs, oneString } from './register'

function profilePath(name: string): string {
  try {
    return resolveProfilePath(name)
  } catch (err) {
    throw new IpcError('INVALID_INPUT', (err as Error).message)
  }
}

export function registerProfileHandlers(): void {
  handle('profiles:list', noArgs, async () => {
    try {
      const entries = await fsp.readdir(getConfig().profileDir, { withFileTypes: true })
      return entries.filter((e) => e.isDirectory()).map((e) => e.name)
    } catch (err) {
      console.error(err)
      return []
    }
  })

  handle('profiles:load', oneString, (name) => {
    if (name === 'guest') {
      setConfig({ currDir: getConfig().tmpDir })
      return null
    }
    const target = profilePath(name)
    if (!fs.existsSync(target)) {
      throw new IpcError('NOT_FOUND', "That profile doesn't exist.")
    }
    setConfig({ currDir: target })
    return null
  })

  handle('profiles:save', oneString, async (name) => {
    const target = profilePath(name)
    if (fs.existsSync(target)) {
      throw new IpcError('CONFLICT', 'A profile with that name already exists.')
    }
    fs.mkdirSync(target)
    await fsExtra.copy(getConfig().currDir, target)
    return null
  })

  handle('profiles:delete', oneString, async (name) => {
    const target = profilePath(name)
    if (!fs.existsSync(target)) {
      throw new IpcError('NOT_FOUND', "That profile doesn't exist.")
    }
    await fsExtra.remove(target)
    return null
  })
}
