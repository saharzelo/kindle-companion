import fs from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { IpcError } from '../errors'
import { findDevice, forgetDevice, listDevices } from '../library/devices'
import { createLibrary, getActiveLibraryId, setActiveLibrary } from '../library/libraries'
import { count, fakeMount, makeEnv, type TestEnv } from '../library/testUtils'
import { rootKey } from './kindle'
import {
  DeviceAccessError,
  getDeviceOverview,
  importPickedFolder,
  syncDetected,
  syncDevice,
  type SyncDeps,
} from './sync'

let env: TestEnv
let volumes: string
let deps: SyncDeps
/** Bookmarks the fake sandbox treats as stale. */
let staleBookmarks: Set<string>
let accessCalls: (string | null)[]

beforeEach(() => {
  env = makeEnv()
  volumes = path.join(env.root, 'Volumes')
  fs.mkdirSync(volumes)
  staleBookmarks = new Set()
  accessCalls = []
  deps = {
    tmpDir: env.tmpDir,
    coversDir: env.coversDir,
    withAccess: async (bookmark, fn) => {
      accessCalls.push(bookmark)
      if (bookmark && staleBookmarks.has(bookmark)) {
        throw new DeviceAccessError('stale', 'bookmarkDataIsStale - try recreating the bookmark')
      }
      return fn()
    },
    scanRoots: async () => fs.readdirSync(volumes).map((name) => path.join(volumes, name)),
    now: () => 1_700_000_000_000,
  }
})
afterEach(() => env.cleanup())

const kindle = (name = 'Kindle') => fakeMount(path.join(volumes, name), { vocab: true })
const unplug = (name = 'Kindle') =>
  fs.rmSync(path.join(volumes, name), { recursive: true, force: true })

async function rejects(promise: Promise<unknown>, code: string) {
  await expect(promise).rejects.toSatisfy((e) => e instanceof IpcError && e.code === code)
}

describe('importPickedFolder', () => {
  it('imports into My Kindle and remembers the device with its bookmark', async () => {
    const root = kindle()
    const summary = await importPickedFolder(env.lib, { root, bookmark: 'bm-1' }, deps)
    expect(summary.libraryName).toBe('My Kindle')
    expect(summary.lookupsAdded).toBeGreaterThan(0)
    expect(getActiveLibraryId(env.lib)).toBe(summary.libraryId)

    const [device] = listDevices(env.lib)
    expect(device).toMatchObject({
      libraryId: summary.libraryId,
      label: 'Kindle',
      bookmark: 'bm-1',
      path: path.resolve(root),
      lastSyncAt: deps.now!(),
    })
    const runs = env.lib.prepare('SELECT device_id FROM sync_runs').pluck().all()
    expect(runs).toEqual([device!.id])
  })

  it('picking the same folder again reuses the device and keeps the old bookmark', async () => {
    const root = kindle()
    await importPickedFolder(env.lib, { root, bookmark: 'bm-1' }, deps)
    const again = await importPickedFolder(env.lib, { root, bookmark: null }, deps)
    expect(again.lookupsAdded).toBe(0)
    expect(listDevices(env.lib)).toHaveLength(1)
    expect(listDevices(env.lib)[0]!.bookmark).toBe('bm-1')

    await importPickedFolder(env.lib, { root, bookmark: 'bm-2' }, deps)
    expect(listDevices(env.lib)[0]!.bookmark).toBe('bm-2')
  })

  it('goes into the library being viewed', async () => {
    const reading = createLibrary(env.lib, 'Reading')
    setActiveLibrary(env.lib, reading.id)
    await importPickedFolder(env.lib, { root: kindle(), bookmark: null }, deps)
    expect(listDevices(env.lib)[0]!.libraryId).toBe(reading.id)
  })

  it("rejects folders that aren't a Kindle with vocabulary data", async () => {
    const usb = fakeMount(path.join(volumes, 'USB'))
    const clipsOnly = fakeMount(path.join(volumes, 'Old'), { clippings: true })
    await rejects(importPickedFolder(env.lib, { root: usb, bookmark: null }, deps), 'INVALID_INPUT')
    await rejects(
      importPickedFolder(env.lib, { root: clipsOnly, bookmark: null }, deps),
      'INVALID_INPUT',
    )
    expect(listDevices(env.lib)).toEqual([])
  })

  it('runs one sync at a time', async () => {
    const root = kindle()
    const first = importPickedFolder(env.lib, { root, bookmark: null }, deps)
    await rejects(importPickedFolder(env.lib, { root, bookmark: null }, deps), 'CONFLICT')
    await first
  })
})

describe('getDeviceOverview', () => {
  it('follows a device through unplug and replug', async () => {
    await importPickedFolder(env.lib, { root: kindle(), bookmark: 'bm' }, deps)
    let overview = await getDeviceOverview(env.lib, deps)
    expect(overview.devices.map((d) => d.state)).toEqual(['connected'])
    expect(overview.detected).toEqual([])
    expect(accessCalls).toContain('bm')

    unplug()
    overview = await getDeviceOverview(env.lib, deps)
    expect(overview.devices.map((d) => d.state)).toEqual(['disconnected'])

    kindle()
    overview = await getDeviceOverview(env.lib, deps)
    expect(overview.devices.map((d) => d.state)).toEqual(['connected'])
  })

  it('asks for the folder again when the bookmark is stale', async () => {
    await importPickedFolder(env.lib, { root: kindle(), bookmark: 'bm' }, deps)
    staleBookmarks.add('bm')
    const overview = await getDeviceOverview(env.lib, deps)
    expect(overview.devices[0]!.state).toBe('reselect')
  })

  it('lists unsaved Kindles from the scan, but not saved ones or other drives', async () => {
    await importPickedFolder(env.lib, { root: kindle(), bookmark: null }, deps)
    const second = kindle('Kindle 1')
    fakeMount(path.join(volumes, 'Backup'))
    const overview = await getDeviceOverview(env.lib, deps)
    expect(overview.detected).toEqual([{ key: rootKey(second), label: 'Kindle 1' }])
  })

  it("doesn't scan when the build may not (mas)", async () => {
    kindle()
    const overview = await getDeviceOverview(env.lib, { ...deps, scanRoots: null })
    expect(overview).toEqual({ devices: [], detected: [] })
  })

  it('updates last seen at most once a minute', async () => {
    await importPickedFolder(env.lib, { root: kindle(), bookmark: null }, deps)
    const id = listDevices(env.lib)[0]!.id
    const later = deps.now!() + 30_000
    await getDeviceOverview(env.lib, { ...deps, now: () => later })
    expect(findDevice(env.lib, id)!.lastSeenAt).toBe(deps.now!())
    const muchLater = deps.now!() + 120_000
    const overview = await getDeviceOverview(env.lib, { ...deps, now: () => muchLater })
    expect(overview.devices[0]!.lastSeenAt).toBe(muchLater)
    expect(findDevice(env.lib, id)!.lastSeenAt).toBe(muchLater)
  })
})

describe('syncDevice', () => {
  it('syncs into the device library and makes it active', async () => {
    const summary = await importPickedFolder(env.lib, { root: kindle(), bookmark: 'bm' }, deps)
    const other = createLibrary(env.lib, 'Other')
    setActiveLibrary(env.lib, other.id)
    const id = listDevices(env.lib)[0]!.id

    const again = await syncDevice(env.lib, id, deps)
    expect(again).toMatchObject({ libraryId: summary.libraryId, lookupsAdded: 0 })
    expect(getActiveLibraryId(env.lib)).toBe(summary.libraryId)
    expect(count(env.lib, 'sync_runs', summary.libraryId)).toBe(2)
  })

  it('explains an unplugged device, a stale bookmark and a forgotten one', async () => {
    await importPickedFolder(env.lib, { root: kindle(), bookmark: 'bm' }, deps)
    const id = listDevices(env.lib)[0]!.id
    unplug()
    await rejects(syncDevice(env.lib, id, deps), 'NOT_FOUND')

    kindle()
    staleBookmarks.add('bm')
    await rejects(syncDevice(env.lib, id, deps), 'CONFLICT')

    forgetDevice(env.lib, id)
    await rejects(syncDevice(env.lib, id, deps), 'NOT_FOUND')
  })

  it('keeps the lookups when a device is forgotten', async () => {
    const summary = await importPickedFolder(env.lib, { root: kindle(), bookmark: null }, deps)
    forgetDevice(env.lib, listDevices(env.lib)[0]!.id)
    expect(count(env.lib, 'lookups', summary.libraryId)).toBe(summary.lookupsAdded)
  })
})

describe('syncDetected', () => {
  it('saves a scanned Kindle and syncs it', async () => {
    const root = kindle()
    const summary = await syncDetected(env.lib, rootKey(root), deps)
    expect(summary.libraryName).toBe('My Kindle')
    expect(summary.lookupsAdded).toBeGreaterThan(0)
    expect(listDevices(env.lib)).toMatchObject([{ path: path.resolve(root), bookmark: null }])
    expect((await getDeviceOverview(env.lib, deps)).detected).toEqual([])
  })

  it('fails for a key that is no longer mounted', async () => {
    const root = kindle()
    unplug()
    await rejects(syncDetected(env.lib, rootKey(root), deps), 'NOT_FOUND')
  })
})
