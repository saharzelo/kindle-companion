// The single source of truth for IPC between the renderer and main.
// Every channel lists its argument tuple and the data it returns inside a Result.
// All timestamps are integer milliseconds since the epoch; the renderer formats them.

export type ErrorCode = 'INVALID_INPUT' | 'NOT_FOUND' | 'CONFLICT' | 'CANCELLED' | 'INTERNAL'

export interface AppError {
  code: ErrorCode
  message: string
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: AppError }

export interface LibrarySummary {
  id: number
  name: string
  isDemo: boolean
  createdAt: number
  lastSyncAt: number | null
  bookCount: number
  wordCount: number
}

export interface LibraryStats {
  bookCount: number
  /** Distinct words that were looked up at least once. */
  wordCount: number
  lookupCount: number
  firstLookupAt: number | null
  lastLookupAt: number | null
}

export interface BookSummary {
  id: number
  asin: string | null
  title: string | null
  authors: string | null
  lang: string | null
  /** Whether `cover://book/<asin>` has an image. */
  hasCover: boolean
  wordCount: number
  lookupCount: number
  firstLookupAt: number | null
  lastLookupAt: number | null
}

export interface LookupItem {
  id: number
  word: string
  stem: string | null
  stemNorm: string
  usage: string | null
  lookedUpAt: number
  bookId: number | null
  bookTitle: string | null
  asin: string | null
}

export interface WordMatch {
  stemNorm: string
  /** The most recently looked-up form. */
  word: string
  lang: string | null
  lookupCount: number
  lastLookupAt: number | null
}

export interface ImportSummary {
  libraryId: number
  libraryName: string
  booksAdded: number
  wordsAdded: number
  lookupsAdded: number
}

export interface Channels {
  'libraries:list': { args: []; data: LibrarySummary[] }
  'libraries:active': { args: []; data: number | null }
  'libraries:select': { args: [id: number]; data: null }
  'libraries:create': { args: [name: string]; data: LibrarySummary }
  'libraries:rename': { args: [id: number, name: string]; data: null }
  'libraries:delete': { args: [id: number]; data: null }
  'library:import': { args: []; data: ImportSummary }
  'library:stats': { args: [libraryId: number]; data: LibraryStats }
  'books:list': { args: [libraryId: number]; data: BookSummary[] }
  'books:get': { args: [libraryId: number, bookId: number]; data: BookSummary | null }
  'lookups:byBook': { args: [libraryId: number, bookId: number]; data: LookupItem[] }
  'lookups:range': { args: [libraryId: number, from: number, to: number]; data: LookupItem[] }
  /** Every lookup of the word's stem, newest first. */
  'words:usage': { args: [libraryId: number, word: string]; data: LookupItem[] }
  'words:search': { args: [libraryId: number, query: string]; data: WordMatch[] }
}

export type Channel = keyof Channels
export type ChannelArgs<C extends Channel> = Channels[C]['args']
export type ChannelData<C extends Channel> = Channels[C]['data']

export const CHANNELS = [
  'libraries:list',
  'libraries:active',
  'libraries:select',
  'libraries:create',
  'libraries:rename',
  'libraries:delete',
  'library:import',
  'library:stats',
  'books:list',
  'books:get',
  'lookups:byBook',
  'lookups:range',
  'words:usage',
  'words:search',
] as const satisfies readonly Channel[]

/** What preload exposes as `window.api`. */
export interface Api {
  invoke<C extends Channel>(channel: C, ...args: ChannelArgs<C>): Promise<Result<ChannelData<C>>>
}
