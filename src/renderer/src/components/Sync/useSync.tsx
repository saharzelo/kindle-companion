import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import type { ImportSummary } from '../../../../shared/ipc-contract'
import { useLibrary } from '../../library/LibraryContext'
import { plural } from '../../lib/format'
import { errorMessage, isCancelled } from '../../lib/ipc'
import styles from './Sync.module.css'

interface Notice {
  error: boolean
  text: string
}

/**
 * A sync or import mutation plus the notice it shows. Main makes the synced library active, so
 * everything is refetched, and pages of another library go back to Home.
 */
export function useSync<A>(fn: (arg: A) => Promise<ImportSummary>) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { library } = useLibrary()
  const [notice, setNotice] = useState<Notice>()

  const mutation = useMutation({
    mutationFn: fn,
    onMutate: () => setNotice(undefined),
    onSuccess: async (summary) => {
      await queryClient.invalidateQueries()
      if (summary.libraryId !== library.id) {
        void navigate('/')
      }
      const added = summary.lookupsAdded
      setNotice({
        error: false,
        text: added
          ? `Added ${plural(added, 'new lookup', 'new lookups')} to ${summary.libraryName}.`
          : `${summary.libraryName} is up to date.`,
      })
    },
    onError: (error) => {
      if (!isCancelled(error)) {
        setNotice({ error: true, text: errorMessage(error) })
      }
    },
  })

  useEffect(() => {
    if (!notice) {
      return
    }
    const timer = setTimeout(() => setNotice(undefined), notice.error ? 12000 : 6000)
    return () => clearTimeout(timer)
  }, [notice])

  return { mutation, notice }
}

export function SyncNotice({ notice }: { notice: Notice | undefined }) {
  if (!notice) {
    return null
  }
  return (
    <p
      className={notice.error ? styles.error : styles.notice}
      role={notice.error ? 'alert' : 'status'}
    >
      {notice.text}
    </p>
  )
}
