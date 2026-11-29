import type { BookDetails, BookLookupRow } from '../../shared/ipc-contract'

/** A book as the catalogs show it. */
export interface BookItem {
  title: string
  asin: string
  thumbnail: string | null | undefined
  meta: { wordCount: number | undefined }
}

export interface BookData {
  meta: BookDetails | null | undefined
  lookups: BookLookupRow[] | undefined
}

export interface KindleMeta {
  bookCount?: number
  lookupCount?: number
  wordCount?: number
}
