import { z } from 'zod'
import type { BookSummary } from '../../shared/ipc-contract'
import { getConfig } from '../config'
import { hasCover } from '../covers'
import { getLibraryDb } from '../library/instance'
import { requireLibrary } from '../library/libraries'
import * as q from '../library/queries'
import { handle } from './register'
import { id, term, timestamp, wordFilter } from './schemas'

function withCover(book: q.BookRow): BookSummary {
  return { ...book, hasCover: hasCover(getConfig().coversDir, book.asin) }
}

/** The library database, after checking that the library exists (NOT_FOUND otherwise). */
function libraryDb(libraryId: number) {
  const db = getLibraryDb()
  requireLibrary(db, libraryId)
  return db
}

export function registerLibraryHandlers(): void {
  handle('library:stats', z.tuple([id]), (libId) => q.getStats(libraryDb(libId), libId))
  handle('books:list', z.tuple([id]), (libId) =>
    q.listBooks(libraryDb(libId), libId).map(withCover),
  )
  handle('books:get', z.tuple([id, id]), (libId, bookId) => {
    const book = q.getBook(libraryDb(libId), libId, bookId)
    return book ? withCover(book) : null
  })
  handle('lookups:byBook', z.tuple([id, id]), (libId, bookId) =>
    q.lookupsByBook(libraryDb(libId), libId, bookId),
  )
  handle('lookups:range', z.tuple([id, timestamp, timestamp]), (libId, from, to) =>
    q.lookupsInRange(libraryDb(libId), libId, from, to),
  )
  handle('words:usage', z.tuple([id, term]), (libId, word) =>
    q.lookupsByWord(libraryDb(libId), libId, word),
  )
  handle('words:list', z.tuple([id, wordFilter]), (libId, filter) =>
    q.listWords(libraryDb(libId), libId, filter),
  )
}
