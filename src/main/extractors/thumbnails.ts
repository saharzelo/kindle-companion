import path from 'node:path'
import fs from 'node:fs/promises'
import { getConfig } from '../config'

const THUMBNAIL = /^thumbnail_(.+)_EBOK_portrait\.jpg$/

/** Copies cover thumbnails into tmpDir/thumbnails as <ASIN>.jpg. Best-effort. */
export async function extractThumbnails(kindlePath: string): Promise<void> {
  try {
    const thumbnailsDir = path.join(kindlePath, 'system', 'thumbnails')
    const destDir = path.join(getConfig().tmpDir, 'thumbnails')

    const files = await fs.readdir(thumbnailsDir)
    await Promise.all(
      files.map(async (file) => {
        const match = THUMBNAIL.exec(file)
        if (match) {
          await fs.copyFile(path.join(thumbnailsDir, file), path.join(destDir, `${match[1]}.jpg`))
        }
      }),
    )
  } catch (error) {
    console.error(error)
  }
}
