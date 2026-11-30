import os from 'node:os'
import { app } from 'electron'
import { DIST_CHANNEL } from '../channel'
import { getConfig } from '../config'
import { mountRoots } from './kindle'
import { DeviceAccessError, type SyncDeps } from './sync'

/**
 * Runs `fn` inside a security-scoped bookmark's access window (mas builds). Electron resolves the
 * bookmark itself and throws when it can't (the volume is unplugged) or when it is stale.
 */
async function withAccess<T>(bookmark: string | null, fn: () => Promise<T>): Promise<T> {
  if (DIST_CHANNEL !== 'mas' || !bookmark) {
    return fn()
  }
  let stop: () => void
  try {
    stop = app.startAccessingSecurityScopedResource(bookmark) as () => void
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    throw new DeviceAccessError(/stale/i.test(message) ? 'stale' : 'unavailable', message)
  }
  try {
    return await fn()
  } finally {
    stop()
  }
}

/** The app's sync dependencies. Only the direct build scans drives; mas and store-win don't. */
export function syncDeps(): SyncDeps {
  const config = getConfig()
  return {
    tmpDir: config.tmpDir,
    coversDir: config.coversDir,
    withAccess,
    scanRoots:
      DIST_CHANNEL === 'direct'
        ? () => mountRoots({ platform: process.platform, username: os.userInfo().username })
        : null,
  }
}
