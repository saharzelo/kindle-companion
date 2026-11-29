// Shapes the legacy pages expect. api.ts builds them from the IPC contract's types.
// The Table component renders columns in key order, so keep the field order.

export interface BookRow {
  title: string
  asin: string
}

export interface BookDetails {
  title: string
  author: string
  minTime: string | null
  maxTime: string | null
  wordCount: number
}

export interface BookWordCount {
  asin: string
  wordCount: number
}

export interface BookLookupRow {
  word: string
  usage: string
  timestamp_formatted: string
  stem: string
}

export interface DateLookupRow extends BookLookupRow {
  title: string | null
  asin: string | null
  ts: number
}

export interface WordUsageRow {
  title: string | null
  usage: string
  date: string
}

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
