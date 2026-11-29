import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { errorMessage, invoke, isCancelled } from '../../lib/ipc'
import { plural } from '../../lib/format'
import styles from './ImportButton.module.css'

/**
 * Asks main to pick a Kindle folder and import it. The import goes into the library being
 * viewed (or "My Kindle" when that's the demo), which main then makes active.
 */
export function ImportButton({ primary = false }: { primary?: boolean }) {
  const queryClient = useQueryClient()
  const [notice, setNotice] = useState<{ error: boolean; text: string }>()

  const mutation = useMutation({
    mutationFn: () => invoke('library:import'),
    onMutate: () => setNotice(undefined),
    onSuccess: async (summary) => {
      // Counts, books, words and the active library can all change.
      await queryClient.invalidateQueries()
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
    if (!notice || notice.error) {
      return
    }
    const timer = setTimeout(() => setNotice(undefined), 6000)
    return () => clearTimeout(timer)
  }, [notice])

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className={`button ${primary ? 'button-primary' : ''}`}
        onClick={() => mutation.mutate()}
        disabled={mutation.isPending}
      >
        {mutation.isPending ? 'Importing…' : 'Import from Kindle'}
      </button>
      {notice && (
        <p
          className={notice.error ? styles.error : styles.notice}
          role={notice.error ? 'alert' : 'status'}
        >
          {notice.text}
        </p>
      )}
    </div>
  )
}
