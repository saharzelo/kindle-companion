// The single source of truth for IPC between the renderer and main.
// Every channel lists its argument tuple and the data it returns inside a Result.

export type ErrorCode = 'INVALID_INPUT' | 'NOT_FOUND' | 'CONFLICT' | 'CANCELLED' | 'INTERNAL'

export interface AppError {
  code: ErrorCode
  message: string
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: AppError }

// Rows returned by the Kindle vocab.db queries.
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

/** ASIN → data URL of the cover, or null when there is no cover. */
export type ThumbnailMap = Record<string, string | null>

export interface Channels {
  'profiles:list': { args: []; data: string[] }
  'profiles:load': { args: [name: string]; data: null }
  'profiles:save': { args: [name: string]; data: null }
  'profiles:delete': { args: [name: string]; data: null }
  'kindle:import': { args: []; data: null }
  'books:thumbnails': { args: [asins: string[]]; data: ThumbnailMap }
  'books:all': { args: []; data: BookRow[] }
  'books:byAsin': { args: [asin: string]; data: BookDetails | null }
  'books:byDate': { args: [date: string]; data: BookRow[] }
  'books:count': { args: []; data: { bookCount: number } }
  'books:wordCountByAsin': { args: []; data: BookWordCount[] }
  'lookups:byAsin': { args: [asin: string]; data: BookLookupRow[] }
  'lookups:byDate': { args: [date: string]; data: DateLookupRow[] }
  'lookups:latestDate': { args: []; data: { latest_date: string | null } }
  'lookups:count': { args: []; data: { lookupCount: number } }
  'lookups:wordCount': { args: []; data: { wordCount: number } }
  'words:usage': { args: [word: string]; data: WordUsageRow[] }
}

export type Channel = keyof Channels
export type ChannelArgs<C extends Channel> = Channels[C]['args']
export type ChannelData<C extends Channel> = Channels[C]['data']

export const CHANNELS = [
  'profiles:list',
  'profiles:load',
  'profiles:save',
  'profiles:delete',
  'kindle:import',
  'books:thumbnails',
  'books:all',
  'books:byAsin',
  'books:byDate',
  'books:count',
  'books:wordCountByAsin',
  'lookups:byAsin',
  'lookups:byDate',
  'lookups:latestDate',
  'lookups:count',
  'lookups:wordCount',
  'words:usage',
] as const satisfies readonly Channel[]

/** What preload exposes as `window.api`. */
export interface Api {
  invoke<C extends Channel>(channel: C, ...args: ChannelArgs<C>): Promise<Result<ChannelData<C>>>
}
