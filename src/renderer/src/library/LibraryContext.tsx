import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react'
import type { LibrarySummary } from '../../../shared/ipc-contract'
import { ErrorState, LoadingState } from '../components/QueryState/QueryState'
import { invoke } from '../lib/ipc'
import { activeLibraryQuery, librariesQuery } from '../lib/queries'

interface LibraryContextValue {
  /** The library every page shows. Main keeps it in settings, so it survives restarts. */
  library: LibrarySummary
  libraries: LibrarySummary[]
  /** Whether the user has any library of their own (anything but the demo). */
  hasOwnLibrary: boolean
  select: (id: number) => Promise<void>
}

const LibraryContext = createContext<LibraryContextValue | null>(null)

export function LibraryProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const active = useQuery(activeLibraryQuery)
  const list = useQuery(librariesQuery)

  const select = useCallback(
    async (id: number) => {
      await invoke('libraries:select', id)
      queryClient.setQueryData(activeLibraryQuery.queryKey, id)
    },
    [queryClient],
  )

  const value = useMemo((): LibraryContextValue | null => {
    const libraries = list.data
    const library = libraries?.find((l) => l.id === active.data) ?? libraries?.[0]
    if (!libraries || !library) {
      return null
    }
    return { library, libraries, hasOwnLibrary: libraries.some((l) => !l.isDemo), select }
  }, [list.data, active.data, select])

  const error = active.error ?? list.error
  if (error) {
    return (
      <ErrorState
        error={error}
        onRetry={() => {
          void active.refetch()
          void list.refetch()
        }}
      />
    )
  }
  if (active.isPending || list.isPending) {
    return <LoadingState />
  }
  if (!value) {
    return <ErrorState error={new Error('No library is available.')} />
  }
  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>
}

export function useLibrary(): LibraryContextValue {
  const value = useContext(LibraryContext)
  if (!value) {
    throw new Error('useLibrary must be used inside LibraryProvider')
  }
  return value
}
