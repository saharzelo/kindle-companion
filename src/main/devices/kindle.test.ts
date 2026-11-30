import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { fakeMount } from '../library/testUtils'
import {
  deviceLabel,
  findKindles,
  inspectKindleRoot,
  mountRoots,
  rootKey,
  VOCAB_FILE,
} from './kindle'

let base: string
beforeEach(() => (base = fs.mkdtempSync(path.join(os.tmpdir(), 'lookback-mounts-'))))
afterEach(() => fs.rmSync(base, { recursive: true, force: true }))

describe('inspectKindleRoot', () => {
  it('needs vocab.db or My Clippings.txt', async () => {
    const empty = fakeMount(path.join(base, 'USB'))
    const vocab = fakeMount(path.join(base, 'Kindle'), { vocab: true })
    const clips = fakeMount(path.join(base, 'Old'), { clippings: true })
    expect(await inspectKindleRoot(empty)).toBeNull()
    expect(await inspectKindleRoot(path.join(base, 'missing'))).toBeNull()
    expect(await inspectKindleRoot(vocab)).toEqual({ hasVocab: true, hasClippings: false })
    expect(await inspectKindleRoot(clips)).toEqual({ hasVocab: false, hasClippings: true })
  })

  it("doesn't take a folder named vocab.db for the database", async () => {
    const root = path.join(base, 'Fake')
    fs.mkdirSync(path.join(root, VOCAB_FILE), { recursive: true })
    expect(await inspectKindleRoot(root)).toBeNull()
  })
})

describe('mountRoots + findKindles', () => {
  it('finds Kindles under /Volumes on macOS', async () => {
    fakeMount(path.join(base, 'Volumes', 'Kindle'), { vocab: true })
    fakeMount(path.join(base, 'Volumes', 'Kindle 1'), { vocab: true, clippings: true })
    fakeMount(path.join(base, 'Volumes', 'Macintosh HD'))
    const roots = await mountRoots({ platform: 'darwin', username: 'me', base })
    expect(roots).toHaveLength(3)
    const found = await findKindles(roots)
    expect(found.map((k) => path.basename(k.root)).sort()).toEqual(['Kindle', 'Kindle 1'])
  })

  it('looks in the udisks folders on Linux', async () => {
    fakeMount(path.join(base, 'media', 'me', 'Kindle'), { vocab: true })
    fakeMount(path.join(base, 'run', 'media', 'me', 'KINDLE'), { vocab: true })
    fakeMount(path.join(base, 'media', 'other', 'Kindle'), { vocab: true })
    const found = await findKindles(await mountRoots({ platform: 'linux', username: 'me', base }))
    expect(found.map((k) => path.relative(base, k.root)).sort()).toEqual([
      path.join('media', 'me', 'Kindle'),
      path.join('run', 'media', 'me', 'KINDLE'),
    ])
  })

  it('checks drive letters D–Z on Windows', async () => {
    fakeMount(path.join(base, 'E'), { vocab: true })
    const roots = await mountRoots({ platform: 'win32', username: 'me', base })
    expect(roots).toHaveLength(23)
    expect(roots[0]).toBe(path.join(base, 'D'))
    const found = await findKindles(roots)
    expect(found.map((k) => k.root)).toEqual([path.join(base, 'E')])
  })

  it('returns nothing when the mount folders are missing', async () => {
    expect(await mountRoots({ platform: 'darwin', username: 'me', base })).toEqual([])
    expect(await mountRoots({ platform: 'linux', username: 'me', base })).toEqual([])
  })
})

describe('deviceLabel / rootKey', () => {
  it('names volumes and drive letters', () => {
    expect(deviceLabel('/Volumes/Kindle')).toBe('Kindle')
    expect(deviceLabel('/Volumes/Kindle/')).toBe('Kindle')
    expect(deviceLabel('E:\\')).toBe('Kindle (E:)')
    expect(deviceLabel('f:')).toBe('Kindle (F:)')
  })

  it('gives a stable opaque key per folder', () => {
    expect(rootKey('/Volumes/Kindle')).toMatch(/^[0-9a-f]{16}$/)
    expect(rootKey('/Volumes/Kindle')).toBe(rootKey('/Volumes/Kindle/'))
    expect(rootKey('/Volumes/Kindle')).not.toBe(rootKey('/Volumes/Kindle 1'))
  })
})
