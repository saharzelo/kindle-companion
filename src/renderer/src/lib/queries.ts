import { queryOptions } from '@tanstack/react-query'
import type { WordFilter } from '../../../shared/ipc-contract'
import { invoke } from './ipc'

// Query keys are [channel, ...args], so every key of a library starts with its channel and
// includes the library id: switching library refetches on its own.

export const librariesQuery = queryOptions({
  queryKey: ['libraries:list'],
  queryFn: () => invoke('libraries:list'),
})

export const activeLibraryQuery = queryOptions({
  queryKey: ['libraries:active'],
  queryFn: () => invoke('libraries:active'),
})

export const statsQuery = (libraryId: number) =>
  queryOptions({
    queryKey: ['library:stats', libraryId],
    queryFn: () => invoke('library:stats', libraryId),
  })

export const booksQuery = (libraryId: number) =>
  queryOptions({
    queryKey: ['books:list', libraryId],
    queryFn: () => invoke('books:list', libraryId),
  })

export const bookQuery = (libraryId: number, bookId: number) =>
  queryOptions({
    queryKey: ['books:get', libraryId, bookId],
    queryFn: () => invoke('books:get', libraryId, bookId),
  })

export const bookLookupsQuery = (libraryId: number, bookId: number) =>
  queryOptions({
    queryKey: ['lookups:byBook', libraryId, bookId],
    queryFn: () => invoke('lookups:byBook', libraryId, bookId),
  })

export const lookupsInRangeQuery = (libraryId: number, from: number, to: number) =>
  queryOptions({
    queryKey: ['lookups:range', libraryId, from, to],
    queryFn: () => invoke('lookups:range', libraryId, from, to),
  })

export const wordUsageQuery = (libraryId: number, word: string) =>
  queryOptions({
    queryKey: ['words:usage', libraryId, word],
    queryFn: () => invoke('words:usage', libraryId, word),
  })

export const wordsQuery = (libraryId: number, filter: WordFilter) =>
  queryOptions({
    queryKey: ['words:list', libraryId, filter],
    queryFn: () => invoke('words:list', libraryId, filter),
  })

export const themeQuery = queryOptions({
  queryKey: ['app:theme'],
  queryFn: () => invoke('app:theme'),
})

/** Saved and detected Kindles. Polled while the window is visible, to notice plugging in. */
export const devicesQuery = queryOptions({
  queryKey: ['devices:list'],
  queryFn: () => invoke('devices:list'),
  refetchInterval: 4000,
})
