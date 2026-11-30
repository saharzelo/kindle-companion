import { useQuery } from '@tanstack/react-query'
import type { DeviceInfo, DeviceOverview } from '../../../../shared/ipc-contract'
import { formatDateTime } from '../../lib/format'
import { invoke } from '../../lib/ipc'
import { devicesQuery } from '../../lib/queries'
import styles from './Sync.module.css'
import { SyncNotice, useSync } from './useSync'

type Target = { kind: 'device'; id: number } | { kind: 'detected'; key: string }

function sync(target: Target) {
  return target.kind === 'device'
    ? invoke('devices:sync', target.id)
    : invoke('devices:syncDetected', target.key)
}

function targetKey(target: Target): string {
  return target.kind === 'device' ? `device:${target.id}` : `detected:${target.key}`
}

function syncTitle(device: DeviceInfo): string {
  const last = device.lastSyncAt
    ? `last synced ${formatDateTime(device.lastSyncAt)}`
    : 'never synced'
  return `Sync into ${device.libraryName} (${last})`
}

/**
 * The top bar's device status: a Sync button for each plugged-in Kindle, or a note about the
 * saved one that isn't plugged in. Shows nothing until a Kindle has been imported or detected.
 */
export function DeviceSync() {
  const devices = useQuery(devicesQuery)
  const { mutation, notice } = useSync(sync)
  const overview: DeviceOverview = devices.data ?? { devices: [], detected: [] }

  const connected = overview.devices.filter((d) => d.state === 'connected')
  const reselect = overview.devices.filter((d) => d.state === 'reselect')
  // The same Kindle can be saved to more than one library; name the library then.
  const showLibrary = connected.length + overview.detected.length > 1
  const busy = mutation.isPending
  const syncing = (key: string) =>
    busy && mutation.variables && targetKey(mutation.variables) === key

  let content
  if (connected.length || overview.detected.length) {
    content = (
      <>
        {connected.map((device) => (
          <button
            key={device.id}
            type="button"
            className="button"
            disabled={busy}
            title={syncTitle(device)}
            onClick={() => mutation.mutate({ kind: 'device', id: device.id })}
          >
            <span className={styles.dot} aria-hidden />
            {syncing(`device:${device.id}`)
              ? 'Syncing…'
              : `Sync ${device.label}${showLibrary ? ` · ${device.libraryName}` : ''}`}
          </button>
        ))}
        {overview.detected.map((found) => (
          <button
            key={found.key}
            type="button"
            className="button"
            disabled={busy}
            title="A Kindle is plugged in. Sync it into the library you’re viewing."
            onClick={() => mutation.mutate({ kind: 'detected', key: found.key })}
          >
            <span className={styles.dot} aria-hidden />
            {syncing(`detected:${found.key}`) ? 'Syncing…' : `Sync ${found.label}`}
          </button>
        ))}
      </>
    )
  } else if (reselect.length) {
    content = (
      <span
        className={styles.warning}
        title="macOS no longer lets Lookback open this Kindle. Use Import from Kindle and pick it again."
      >
        {reselect[0]!.label} needs to be picked again
      </span>
    )
  } else if (overview.devices.length) {
    const last = overview.devices[0]!
    content = (
      <span className={styles.status} title={syncTitle(last)}>
        {last.label} not connected
      </span>
    )
  } else {
    return null
  }

  return (
    <div className={`${styles.wrapper} ${styles.group}`}>
      {content}
      <SyncNotice notice={notice} />
    </div>
  )
}
