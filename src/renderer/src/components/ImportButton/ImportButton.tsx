import { invoke } from '../../lib/ipc'
import styles from '../Sync/Sync.module.css'
import { SyncNotice, useSync } from '../Sync/useSync'

/**
 * Asks main to pick a Kindle folder and import it. The import goes into the library being
 * viewed (or "My Kindle" when that's the demo), which main then makes active, and the Kindle is
 * remembered so it can be synced with one click next time.
 */
export function ImportButton({ primary = false }: { primary?: boolean }) {
  const { mutation, notice } = useSync(() => invoke('library:import'))
  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className={`button ${primary ? 'button-primary' : ''}`}
        onClick={() => mutation.mutate(undefined)}
        disabled={mutation.isPending}
      >
        {mutation.isPending ? 'Importing…' : 'Import from Kindle'}
      </button>
      <SyncNotice notice={notice} />
    </div>
  )
}
