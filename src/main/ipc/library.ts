import { z } from 'zod'
import fs from 'node:fs/promises'
import path from 'node:path'
import { getConfig } from '../config'
import { getConnection } from '../db/connection'
import * as books from '../db/books'
import * as lookups from '../db/lookups'
import * as words from '../db/words'
import type { ThumbnailMap } from '../../shared/ipc-contract'
import { handle, noArgs, oneString } from './register'

const ASIN = /^[A-Za-z0-9_-]+$/

async function readThumbnails(asins: string[]): Promise<ThumbnailMap> {
  const dir = path.join(getConfig().currDir, 'thumbnails')
  const map: ThumbnailMap = {}
  await Promise.all(
    asins.map(async (asin) => {
      if (!ASIN.test(asin)) {
        map[asin] = null
        return
      }
      try {
        const data = await fs.readFile(path.join(dir, `${asin}.jpg`))
        map[asin] = `data:image/jpg;base64,${data.toString('base64')}`
      } catch {
        map[asin] = null
      }
    }),
  )
  return map
}

export function registerLibraryHandlers(): void {
  const db = getConnection

  handle('books:thumbnails', z.tuple([z.array(z.string())]), readThumbnails)
  handle('books:all', noArgs, () => books.getAllBooks(db()))
  handle('books:byAsin', oneString, (asin) => books.getBookByAsin(db(), asin))
  handle('books:byDate', oneString, (date) => books.getBooksByDate(db(), date))
  handle('books:count', noArgs, () => books.getBookCount(db()))
  handle('books:wordCountByAsin', noArgs, () => books.getWordCountByAsin(db()))
  handle('lookups:byAsin', oneString, (asin) => lookups.getLookupsByAsin(db(), asin))
  handle('lookups:byDate', oneString, (date) => lookups.getLookupsByDate(db(), date))
  handle('lookups:latestDate', noArgs, () => lookups.getLatestLookupDate(db()))
  handle('lookups:count', noArgs, () => lookups.getLookupCount(db()))
  handle('lookups:wordCount', noArgs, () => lookups.getWordCount(db()))
  handle('words:usage', oneString, (word) => words.getWordUsageByWord(db(), word))
}
