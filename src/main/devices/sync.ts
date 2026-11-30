import path from 'node:path'
import type {
  DeviceInfo,
  DeviceOverview,
  DeviceState,
  ImportSummary,
} from '../../shared/ipc-contract'
import { copyKindleCovers } from '../covers'
import { IpcError } from '../errors'
import type { LibraryDb } from '../library/db'
import {
  listDevices,
  markDeviceSeen,
  requireDevice,
  saveDevice,
  type DeviceRow,
} from '../library/devices'
import { importVocab } from '../library/importer'
import { ensureImportTarget, findLibrary, setActiveLibrary } from '../library/libraries'
import { deviceLabel, findKindles, inspectKindleRoot, rootKey, VOCAB_FILE } from './kindle'

// Device sync without Electron: the bookmark access and the drive scan are passed in.

/** Thrown by `withAccess` when a saved bookmark can't be used. */
export class DeviceAccessError extends Error {
  constructor(
    /** `stale`: the bookmark must be recreated by picking the folder again. */
    readonly kind: 'stale' | 'unavailable',
    message: string,
  ) {
    super(message)
  }
}

export interface SyncDeps {
  tmpDir: string
  coversDir: string
  /** Runs `fn` with access to a bookmarked folder; outside the sandbox it just runs `fn`. */
  withAccess: <T>(bookmark: string | null, fn: () => Promise<T>) => Promise<T>
  /** Folders to look for unsaved Kindles in, or null when this build may not scan (mas). */
  scanRoots: (() => Promise<string[]>) | null
  now?: () => number
}

const NOT_A_KINDLE =
  "This folder isn't a Kindle: system/vocabulary/vocab.db was not found. Pick the Kindle's root folder. " +
  "The Kindle reading app and Kindles that connect over MTP (Kindle Scribe and the 2024 models) aren't supported."

let syncing = false

/** One sync at a time, shared by imports and device syncs. */
async function exclusive<T>(fn: () => Promise<T>): Promise<T> {
  if (syncing) {
    throw new IpcError('CONFLICT', 'A sync is already running.')
  }
  syncing = true
  try {
    return await fn()
  } finally {
    syncing = false
  }
}

async function deviceState(device: DeviceRow, deps: SyncDeps): Promise<DeviceState> {
  try {
    const contents = await deps.withAccess(device.bookmark, () => inspectKindleRoot(device.path))
    return contents ? 'connected' : 'disconnected'
  } catch (err) {
    if (err instanceof DeviceAccessError) {
      return err.kind === 'stale' ? 'reselect' : 'disconnected'
    }
    throw err
  }
}

/** Saved devices with whether each is plugged in, plus unsaved Kindles found by the drive scan. */
export async function getDeviceOverview(lib: LibraryDb, deps: SyncDeps): Promise<DeviceOverview> {
  const now = deps.now ?? Date.now
  const rows = listDevices(lib)
  const devices: DeviceInfo[] = await Promise.all(
    rows.map(async (row) => {
      const state = await deviceState(row, deps)
      // Throttled, since the renderer polls this.
      if (state === 'connected' && now() - (row.lastSeenAt ?? 0) > 60_000) {
        row.lastSeenAt = now()
        markDeviceSeen(lib, row.id, row.lastSeenAt)
      }
      return {
        id: row.id,
        libraryId: row.libraryId,
        libraryName: row.libraryName,
        label: row.label,
        state,
        lastSeenAt: row.lastSeenAt,
        lastSyncAt: row.lastSyncAt,
      }
    }),
  )

  const saved = new Set(rows.map((r) => path.resolve(r.path)))
  const found = deps.scanRoots ? await findKindles(await deps.scanRoots()) : []
  const detected = found
    .filter((k) => k.hasVocab && !saved.has(path.resolve(k.root)))
    .map((k) => ({ key: rootKey(k.root), label: deviceLabel(k.root) }))
  return { devices, detected }
}

async function syncRoot(
  lib: LibraryDb,
  target: { libraryId: number; deviceId: number; root: string },
  deps: SyncDeps,
): Promise<ImportSummary> {
  const library = findLibrary(lib, target.libraryId)
  if (!library) {
    throw new IpcError('NOT_FOUND', "That library doesn't exist.")
  }
  const contents = await inspectKindleRoot(target.root)
  if (!contents) {
    throw new IpcError('NOT_FOUND', 'The Kindle isn’t connected. Plug it in and try again.')
  }
  if (!contents.hasVocab) {
    throw new IpcError(
      'NOT_FOUND',
      'This Kindle has no Vocabulary Builder data yet. Look up a word on it first.',
    )
  }
  const counts = await importVocab(lib, {
    libraryId: library.id,
    deviceId: target.deviceId,
    vocabPath: path.join(target.root, VOCAB_FILE),
    tmpDir: deps.tmpDir,
    source: 'kindle',
    copyCovers: () => copyKindleCovers(target.root, deps.coversDir),
    now: deps.now,
  }).catch((err: unknown) => {
    console.error('Sync failed:', err)
    throw new IpcError('INTERNAL', "Couldn't read the vocabulary database from the Kindle.")
  })
  setActiveLibrary(lib, library.id)
  return { libraryId: library.id, libraryName: library.name, ...counts }
}

/**
 * Imports a folder the user just picked into the import target, and remembers it as a device of
 * that library (with its bookmark in mas builds) so it can be synced again with one click.
 */
export function importPickedFolder(
  lib: LibraryDb,
  picked: { root: string; bookmark: string | null },
  deps: SyncDeps,
): Promise<ImportSummary> {
  return exclusive(async () => {
    if (!(await inspectKindleRoot(picked.root))?.hasVocab) {
      throw new IpcError('INVALID_INPUT', NOT_A_KINDLE)
    }
    const target = ensureImportTarget(lib)
    const deviceId = saveDevice(lib, {
      libraryId: target.id,
      path: picked.root,
      label: deviceLabel(picked.root),
      bookmark: picked.bookmark,
      now: (deps.now ?? Date.now)(),
    })
    return syncRoot(lib, { libraryId: target.id, deviceId, root: picked.root }, deps)
  })
}

/** Syncs a saved device into its library. */
export function syncDevice(
  lib: LibraryDb,
  deviceId: number,
  deps: SyncDeps,
): Promise<ImportSummary> {
  return exclusive(async () => {
    const device = requireDevice(lib, deviceId)
    try {
      return await deps.withAccess(device.bookmark, () =>
        syncRoot(lib, { libraryId: device.libraryId, deviceId, root: device.path }, deps),
      )
    } catch (err) {
      if (err instanceof DeviceAccessError) {
        throw err.kind === 'stale'
          ? new IpcError(
              'CONFLICT',
              'Lookback lost access to this Kindle. Import it again to reconnect.',
            )
          : new IpcError('NOT_FOUND', 'The Kindle isn’t connected. Plug it in and try again.')
      }
      throw err
    }
  })
}

/** Saves a Kindle the drive scan found (direct build only) into the import target and syncs it. */
export function syncDetected(lib: LibraryDb, key: string, deps: SyncDeps): Promise<ImportSummary> {
  return exclusive(async () => {
    const roots = deps.scanRoots ? await deps.scanRoots() : []
    const root = roots.find((r) => rootKey(r) === key)
    if (!root || !(await inspectKindleRoot(root))?.hasVocab) {
      throw new IpcError('NOT_FOUND', 'The Kindle isn’t connected any more.')
    }
    const target = ensureImportTarget(lib)
    const deviceId = saveDevice(lib, {
      libraryId: target.id,
      path: root,
      label: deviceLabel(root),
      bookmark: null,
      now: (deps.now ?? Date.now)(),
    })
    return syncRoot(lib, { libraryId: target.id, deviceId, root }, deps)
  })
}
