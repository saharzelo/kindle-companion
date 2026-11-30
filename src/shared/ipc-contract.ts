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
  /** Looked-up words, counted once per stem (so "Shakes" and "shake" are one word). */
  wordCount: number
  lookupCount: number
  firstLookupAt: number | null
  lastLookupAt: number | null
  /** Distinct word languages, sorted. */
  langs: string[]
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

/** One row per word stem. Counts and dates cover only the lookups that match the filter. */
export interface WordListItem {
  stemNorm: string
  /** The most recently looked-up form. */
  word: string
  lang: string | null
  lookupCount: number
  bookCount: number
  firstLookupAt: number
  lastLookupAt: number
}

export interface WordFilter {
  /** Prefix search over word forms and stems, case-insensitive. */
  query?: string
  bookId?: number
  lang?: string
  /** Lookups with `from <= looked_up_at < to`. */
  from?: number
  to?: number
}

export type Theme = 'system' | 'light' | 'dark'

export interface ImportSummary {
  libraryId: number
  libraryName: string
  booksAdded: number
  wordsAdded: number
  lookupsAdded: number
}

/**
 * `connected`: plugged in and readable. `reselect`: macOS no longer accepts the saved permission,
 * so the user has to pick the folder again (an import does that).
 */
export type DeviceState = 'connected' | 'disconnected' | 'reselect'

/** A Kindle saved to a library. Paths never reach the renderer. */
export interface DeviceInfo {
  id: number
  libraryId: number
  libraryName: string
  label: string
  state: DeviceState
  lastSeenAt: number | null
  lastSyncAt: number | null
}

/** An unsaved Kindle found by the drive scan (direct build only). */
export interface DetectedDevice {
  key: string
  label: string
}

export interface DeviceOverview {
  devices: DeviceInfo[]
  detected: DetectedDevice[]
}

export interface Channels {
  'libraries:list': { args: []; data: LibrarySummary[] }
  'libraries:active': { args: []; data: number | null }
  'libraries:select': { args: [id: number]; data: null }
  'libraries:create': { args: [name: string]; data: LibrarySummary }
  'libraries:rename': { args: [id: number, name: string]; data: null }
  'libraries:delete': { args: [id: number]; data: null }
  /** Picks a Kindle folder, imports it and saves it as a device of the import target. */
  'library:import': { args: []; data: ImportSummary }
  'devices:list': { args: []; data: DeviceOverview }
  /** Syncs a saved device into its library, which becomes active. */
  'devices:sync': { args: [deviceId: number]; data: ImportSummary }
  /** Saves a detected Kindle to the import target and syncs it. */
  'devices:syncDetected': { args: [key: string]; data: ImportSummary }
  'devices:forget': { args: [deviceId: number]; data: null }
  'library:stats': { args: [libraryId: number]; data: LibraryStats }
  'books:list': { args: [libraryId: number]; data: BookSummary[] }
  'books:get': { args: [libraryId: number, bookId: number]; data: BookSummary | null }
  'lookups:byBook': { args: [libraryId: number, bookId: number]; data: LookupItem[] }
  'lookups:range': { args: [libraryId: number, from: number, to: number]; data: LookupItem[] }
  /** Every lookup of the word's stem, newest first. */
  'words:usage': { args: [libraryId: number, word: string]; data: LookupItem[] }
  /** Every looked-up word matching the filter, grouped by stem, most recent first. */
  'words:list': { args: [libraryId: number, filter: WordFilter]; data: WordListItem[] }
  'app:theme': { args: []; data: Theme }
  'app:setTheme': { args: [theme: Theme]; data: null }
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
  'devices:list',
  'devices:sync',
  'devices:syncDetected',
  'devices:forget',
  'library:stats',
  'books:list',
  'books:get',
  'lookups:byBook',
  'lookups:range',
  'words:usage',
  'words:list',
  'app:theme',
  'app:setTheme',
] as const satisfies readonly Channel[]

/** What preload exposes as `window.api`. */
export interface Api {
  invoke<C extends Channel>(channel: C, ...args: ChannelArgs<C>): Promise<Result<ChannelData<C>>>
}
