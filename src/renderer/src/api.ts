// Renderer-side adapter from the library API to the shapes the legacy pages expect.
// Queries return data (or undefined on error); actions return { ok, error?: string }.
// A "profile" here is a library, addressed by name. The rebuilt renderer will use the
// IPC channels directly and drop this file.
import type {
  BookSummary,
  Channel,
  ChannelArgs,
  ChannelData,
  LibrarySummary,
  LookupItem,
} from '../../shared/ipc-contract'
import type {
  BookDetails,
  BookLookupRow,
  BookRow,
  BookWordCount,
  DateLookupRow,
  WordUsageRow,
} from './types'

export interface ActionResult {
  ok: boolean
  error?: string
}

class ApiError extends Error {}

async function call<C extends Channel>(channel: C, ...args: ChannelArgs<C>): Promise<ChannelData<C>> {
  const result = await window.api.invoke(channel, ...args)
  if (!result.ok) {
    throw new ApiError(result.error.message)
  }
  return result.data
}

async function query<T>(label: string, fn: () => Promise<T>): Promise<T | undefined> {
  try {
    return await fn()
  } catch (err) {
    console.error(`${label} failed:`, err)
    return undefined
  }
}

async function action(label: string, fn: () => Promise<unknown>): Promise<ActionResult> {
  try {
    await fn()
    return { ok: true }
  } catch (err) {
    if (!(err instanceof ApiError)) {
      console.error(`${label} failed:`, err)
    }
    return { ok: false, error: (err as Error).message }
  }
}

// --- active library ---------------------------------------------------------------------------

let libraries: LibrarySummary[] = []

async function refreshLibraries(): Promise<LibrarySummary[]> {
  libraries = await call('libraries:list')
  return libraries
}

async function activeLibraryId(): Promise<number> {
  const id = await call('libraries:active')
  if (id === null) {
    throw new ApiError('No library is selected.')
  }
  return id
}

async function libraryByName(name: string): Promise<LibrarySummary> {
  const found =
    libraries.find((l) => l.name === name) ?? (await refreshLibraries()).find((l) => l.name === name)
  if (!found) {
    throw new ApiError("That library doesn't exist.")
  }
  return found
}

async function books(): Promise<BookSummary[]> {
  return call('books:list', await activeLibraryId())
}

async function bookByAsin(asin: string): Promise<BookSummary | undefined> {
  return (await books()).find((b) => b.asin === asin)
}

// --- formatting -------------------------------------------------------------------------------

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })
const dateTimeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

const formatDate = (ms: number | null) => (ms === null ? null : dateFormat.format(ms))
const formatDateTime = (ms: number) => dateTimeFormat.format(ms)

/** Start and end (exclusive) of the local calendar day holding `ms`. */
function localDay(ms: number): [number, number] {
  const start = new Date(ms)
  start.setHours(0, 0, 0, 0)
  const end = new Date(start)
  end.setDate(end.getDate() + 1)
  return [start.getTime(), end.getTime()]
}

/** "Latest date" is the local day of the newest lookup, as a `from-to` key for the date queries. */
function dayKey(ms: number): string {
  return localDay(ms).join('-')
}

function parseDayKey(key: string): [number, number] {
  const [from, to] = key.split('-').map(Number)
  return [from ?? 0, to ?? 0]
}

function toBookLookupRow(l: LookupItem): BookLookupRow {
  return { word: l.word, usage: l.usage ?? '', timestamp_formatted: formatDateTime(l.lookedUpAt), stem: l.stem ?? '' }
}

async function lookupsOnDay(key: string): Promise<LookupItem[]> {
  const [from, to] = parseDayKey(key)
  return call('lookups:range', await activeLibraryId(), from, to)
}

// --- legacy API -------------------------------------------------------------------------------

export const bookRepo = {
  getAllBooks: () =>
    query('books:all', async (): Promise<BookRow[]> =>
      (await books()).flatMap((b) => (b.asin ? [{ title: b.title ?? '', asin: b.asin }] : [])),
    ),
  getBookByAsin: (asin: string) =>
    query('books:byAsin', async (): Promise<BookDetails | null> => {
      const b = await bookByAsin(asin)
      return b
        ? {
            title: b.title ?? '',
            author: b.authors ?? '',
            minTime: formatDate(b.firstLookupAt),
            maxTime: formatDate(b.lastLookupAt),
            wordCount: b.wordCount,
          }
        : null
    }),
  getBooksByDate: (key: string) =>
    query('books:byDate', async (): Promise<BookRow[]> => {
      const seen = new Map<string, BookRow>()
      for (const l of await lookupsOnDay(key)) {
        if (l.asin && !seen.has(l.asin)) {
          seen.set(l.asin, { title: l.bookTitle ?? '', asin: l.asin })
        }
      }
      return [...seen.values()]
    }),
  getBookCount: () =>
    query('books:count', async () => ({
      bookCount: (await call('library:stats', await activeLibraryId())).bookCount,
    })),
  getWordCountByAsin: () =>
    query('books:wordCountByAsin', async (): Promise<BookWordCount[]> =>
      (await books()).flatMap((b) => (b.asin ? [{ asin: b.asin, wordCount: b.wordCount }] : [])),
    ),
}

export const lookupRepo = {
  getLookupsByAsin: (asin: string) =>
    query('lookups:byAsin', async (): Promise<BookLookupRow[]> => {
      const b = await bookByAsin(asin)
      return b ? (await call('lookups:byBook', await activeLibraryId(), b.id)).map(toBookLookupRow) : []
    }),
  getLookupsByDate: (key: string) =>
    query('lookups:byDate', async (): Promise<DateLookupRow[]> => {
      // One row per word, from its newest lookup (rows come newest first).
      const seen = new Map<string, DateLookupRow>()
      for (const l of await lookupsOnDay(key)) {
        if (!seen.has(l.word)) {
          seen.set(l.word, { ...toBookLookupRow(l), title: l.bookTitle, asin: l.asin, ts: l.lookedUpAt })
        }
      }
      return [...seen.values()]
    }),
  GetLatestLookupDate: () =>
    query('lookups:latestDate', async () => {
      const { lastLookupAt } = await call('library:stats', await activeLibraryId())
      return { latest_date: lastLookupAt === null ? null : dayKey(lastLookupAt) }
    }),
  getLookupCount: () =>
    query('lookups:count', async () => ({
      lookupCount: (await call('library:stats', await activeLibraryId())).lookupCount,
    })),
  getWordCount: () =>
    query('lookups:wordCount', async () => ({
      wordCount: (await call('library:stats', await activeLibraryId())).wordCount,
    })),
}

export const wordRepo = {
  getWordUsageByWord: (word: string) =>
    query('words:usage', async (): Promise<WordUsageRow[]> =>
      (await call('words:usage', await activeLibraryId(), word)).map((l) => ({
        title: l.bookTitle,
        usage: l.usage ?? '',
        date: formatDateTime(l.lookedUpAt),
      })),
    ),
}

/** ASIN → `cover://` URL, or null when there's no cover. */
export const getThumbnailsByAsin = (asins: string[]) =>
  query('covers', async () => {
    const byAsin = new Map((await books()).map((b) => [b.asin, b]))
    return Object.fromEntries(
      asins.map((asin) => [
        asin,
        byAsin.get(asin)?.hasCover ? `cover://book/${encodeURIComponent(asin)}` : null,
      ]),
    ) as Record<string, string | null>
  })

/** Library names; the demo library comes last. */
export const getProfiles = () =>
  query('libraries:list', async () => (await refreshLibraries()).map((l) => l.name))

/** Whether a library is the read-only demo. */
export const isDemoProfile = (name: string) => libraries.some((l) => l.name === name && l.isDemo)

/** Imports from a device into the active library (or "My Kindle"), and returns its name. */
export async function extractKindleContent(): Promise<ActionResult & { name?: string }> {
  let name: string | undefined
  const result = await action('library:import', async () => {
    name = (await call('library:import')).libraryName
  })
  return { ...result, name }
}

export const loadProfile = (name: string) =>
  action('libraries:select', async () => call('libraries:select', (await libraryByName(name)).id))

export const renameProfile = (oldName: string, newName: string) =>
  action('libraries:rename', async () => {
    await call('libraries:rename', (await libraryByName(oldName)).id, newName)
    await refreshLibraries()
  })

export const deleteProfile = (name: string) =>
  action('libraries:delete', async () => {
    await call('libraries:delete', (await libraryByName(name)).id)
    await refreshLibraries()
  })
