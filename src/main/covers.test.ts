import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { asinFromThumbnail, copyKindleCovers, coverPath, hasCover } from './covers'

let root: string
beforeEach(() => (root = fs.mkdtempSync(path.join(os.tmpdir(), 'covers-test-'))))
afterEach(() => fs.rmSync(root, { recursive: true, force: true }))

describe('coverPath', () => {
  it('maps a valid ASIN into the covers folder', () => {
    expect(coverPath(root, 'B00OLDL0BA')).toBe(path.join(root, 'B00OLDL0BA.jpg'))
    expect(coverPath(root, '6a11ee22-4983-4d7b-9bfa-168f8c8bc175')).not.toBeNull()
  })

  it.each(['', '..', '../x', 'a/b', 'a\\b', 'a\0b', 'a.jpg', '%2e%2e', 'x'.repeat(129)])(
    'rejects %j',
    (asin) => {
      expect(coverPath(root, asin)).toBeNull()
    },
  )

  it('reports whether a cover exists', () => {
    fs.writeFileSync(path.join(root, 'A1.jpg'), '')
    expect(hasCover(root, 'A1')).toBe(true)
    expect(hasCover(root, 'A2')).toBe(false)
    expect(hasCover(root, null)).toBe(false)
  })
})

describe('Kindle thumbnails', () => {
  it('reads the ASIN of EBOK and PDOC covers only', () => {
    expect(asinFromThumbnail('thumbnail_B00OLDL0BA_EBOK_portrait.jpg')).toBe('B00OLDL0BA')
    expect(asinFromThumbnail('thumbnail_ABC_123_PDOC_portrait.jpg')).toBe('ABC_123')
    expect(asinFromThumbnail('thumbnail_B00OLDL0BA_EBSP_portrait.jpg')).toBeNull()
    expect(asinFromThumbnail('thumbnail_B00OLDL0BA_EBOK_landscape.jpg')).toBeNull()
    expect(asinFromThumbnail('thumbnail_.._EBOK_portrait.jpg')).toBeNull()
  })

  it('copies covers from a device without overwriting', async () => {
    const thumbs = path.join(root, 'kindle', 'system', 'thumbnails')
    fs.mkdirSync(thumbs, { recursive: true })
    fs.writeFileSync(path.join(thumbs, 'thumbnail_A1_EBOK_portrait.jpg'), 'new')
    fs.writeFileSync(path.join(thumbs, 'thumbnail_A2_PDOC_portrait.jpg'), 'new')
    fs.writeFileSync(path.join(thumbs, 'other.jpg'), 'new')
    const covers = path.join(root, 'covers')
    fs.mkdirSync(covers)
    fs.writeFileSync(path.join(covers, 'A1.jpg'), 'old')

    expect(await copyKindleCovers(path.join(root, 'kindle'), covers)).toBe(1)
    expect(fs.readdirSync(covers).sort()).toEqual(['A1.jpg', 'A2.jpg'])
    expect(fs.readFileSync(path.join(covers, 'A1.jpg'), 'utf8')).toBe('old')
  })

  it('copes with a device that has no thumbnails folder', async () => {
    expect(await copyKindleCovers(path.join(root, 'nothing'), path.join(root, 'covers'))).toBe(0)
  })
})
