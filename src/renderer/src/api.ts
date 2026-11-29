// Renderer-side wrappers around window.api. They keep the shapes the legacy
// controllers and pages expect: queries return data (or undefined on error),
// profile/import actions return { ok, error?: string }.
import type { Channel, ChannelArgs, ChannelData } from '../../shared/ipc-contract'

export interface ActionResult {
  ok: boolean
  error?: string
}

async function query<C extends Channel>(
  channel: C,
  ...args: ChannelArgs<C>
): Promise<ChannelData<C> | undefined> {
  const result = await window.api.invoke(channel, ...args)
  if (result.ok) {
    return result.data
  }
  console.error(`${channel} failed:`, result.error)
  return undefined
}

async function action<C extends Channel>(channel: C, ...args: ChannelArgs<C>): Promise<ActionResult> {
  try {
    const result = await window.api.invoke(channel, ...args)
    return result.ok ? { ok: true } : { ok: false, error: result.error.message }
  } catch (err) {
    console.error(`${channel} failed:`, err)
    return { ok: false, error: (err as Error).message }
  }
}

export const bookRepo = {
  getAllBooks: () => query('books:all'),
  getBookByAsin: (asin: string) => query('books:byAsin', asin),
  getBooksByDate: (date: string) => query('books:byDate', date),
  getBookCount: () => query('books:count'),
  getWordCountByAsin: () => query('books:wordCountByAsin'),
}

export const lookupRepo = {
  getLookupsByAsin: (asin: string) => query('lookups:byAsin', asin),
  getLookupsByDate: (date: string) => query('lookups:byDate', date),
  GetLatestLookupDate: () => query('lookups:latestDate'),
  getLookupCount: () => query('lookups:count'),
  getWordCount: () => query('lookups:wordCount'),
}

export const wordRepo = {
  getWordUsageByWord: (word: string) => query('words:usage', word),
}

export const getThumbnailsByAsin = (asins: string[]) => query('books:thumbnails', asins)
export const getProfiles = () => query('profiles:list')
export const extractKindleContent = () => action('kindle:import')
export const loadProfile = (name: string) => action('profiles:load', name)
export const saveProfile = (name: string) => action('profiles:save', name)
export const deleteProfile = (name: string) => action('profiles:delete', name)
