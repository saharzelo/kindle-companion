import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'

const ASIN = /^[A-Za-z0-9_-]{1,128}$/
const KINDLE_THUMBNAIL = /^thumbnail_([A-Za-z0-9_-]+)_(?:EBOK|PDOC)_portrait\.jpg$/

export function isValidAsin(asin: string): boolean {
  return ASIN.test(asin)
}

/** The cover file for an ASIN inside `coversDir`, or null when the ASIN isn't safe to use as a name. */
export function coverPath(coversDir: string, asin: string): string | null {
  if (!isValidAsin(asin)) {
    return null
  }
  const dir = path.resolve(coversDir)
  const file = path.resolve(dir, `${asin}.jpg`)
  return path.dirname(file) === dir ? file : null
}

export function hasCover(coversDir: string, asin: string | null): boolean {
  const file = asin ? coverPath(coversDir, asin) : null
  return file !== null && fs.existsSync(file)
}

/** The ASIN in a Kindle thumbnail file name (`thumbnail_<ASIN>_EBOK|PDOC_portrait.jpg`). */
export function asinFromThumbnail(fileName: string): string | null {
  return KINDLE_THUMBNAIL.exec(fileName)?.[1] ?? null
}

/** Copies `<asin>.jpg` files, or Kindle-named thumbnails, into `coversDir`. Best-effort. */
async function copyCovers(
  sourceDir: string,
  coversDir: string,
  asinOf: (fileName: string) => string | null,
): Promise<number> {
  let names: string[]
  try {
    names = await fsp.readdir(sourceDir)
  } catch {
    return 0
  }
  await fsp.mkdir(coversDir, { recursive: true })
  let copied = 0
  for (const name of names) {
    const asin = asinOf(name)
    const target = asin ? coverPath(coversDir, asin) : null
    if (!target) {
      continue
    }
    try {
      await fsp.copyFile(path.join(sourceDir, name), target, fs.constants.COPYFILE_EXCL)
      copied++
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'EEXIST') {
        console.error(`Couldn't copy the cover ${name}:`, err)
      }
    }
  }
  return copied
}

/** Copies a device's covers (`<root>/system/thumbnails`). Existing covers are kept. */
export function copyKindleCovers(kindleRoot: string, coversDir: string): Promise<number> {
  return copyCovers(path.join(kindleRoot, 'system', 'thumbnails'), coversDir, asinFromThumbnail)
}

/** Copies a 1.0.x profile's (or the bundled demo's) `thumbnails/<asin>.jpg` files. */
export function copyProfileCovers(thumbnailsDir: string, coversDir: string): Promise<number> {
  return copyCovers(thumbnailsDir, coversDir, (name) =>
    name.endsWith('.jpg') ? name.slice(0, -'.jpg'.length) : null,
  )
}
