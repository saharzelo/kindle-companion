import path from 'node:path'
import { IpcError } from '../errors'
import type { LibraryDb } from './db'

export interface DeviceRow {
  id: number
  libraryId: number
  libraryName: string
  label: string
  /** A base64 security-scoped bookmark (mas builds only). */
  bookmark: string | null
  /** Where the device was last picked or found. Never sent to the renderer. */
  path: string
  lastSeenAt: number | null
  lastSyncAt: number | null
}

const DEVICE_SQL = `
  SELECT
    d.id, d.library_id AS libraryId, l.name AS libraryName, COALESCE(d.label, 'Kindle') AS label,
    d.bookmark, d.last_path AS path, d.last_seen_at AS lastSeenAt,
    (SELECT MAX(finished_at) FROM sync_runs s WHERE s.device_id = d.id AND s.status = 'ok') AS lastSyncAt
  FROM devices d JOIN libraries l ON l.id = d.library_id
  WHERE d.last_path IS NOT NULL
`

export function listDevices(db: LibraryDb): DeviceRow[] {
  return db.prepare(`${DEVICE_SQL} ORDER BY l.created_at, l.id, d.id`).all() as DeviceRow[]
}

export function findDevice(db: LibraryDb, id: number): DeviceRow | null {
  return (db.prepare(`${DEVICE_SQL} AND d.id = ?`).get(id) as DeviceRow | undefined) ?? null
}

export function requireDevice(db: LibraryDb, id: number): DeviceRow {
  const device = findDevice(db, id)
  if (!device) {
    throw new IpcError('NOT_FOUND', "That device isn't saved any more.")
  }
  return device
}

export interface SaveDevice {
  libraryId: number
  path: string
  label: string
  /** Replaces the stored bookmark when given; null keeps the old one. */
  bookmark: string | null
  now: number
}

/** Remembers a device for a library, keyed on its folder. Saving it again refreshes it. */
export function saveDevice(db: LibraryDb, device: SaveDevice): number {
  const root = path.resolve(device.path)
  db.prepare(
    `INSERT INTO devices (library_id, label, bookmark, last_path, last_seen_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (library_id, last_path) DO UPDATE SET
       label = excluded.label,
       bookmark = COALESCE(excluded.bookmark, devices.bookmark),
       last_seen_at = excluded.last_seen_at`,
  ).run(device.libraryId, device.label, device.bookmark, root, device.now)
  return db
    .prepare('SELECT id FROM devices WHERE library_id = ? AND last_path = ?')
    .pluck()
    .get(device.libraryId, root) as number
}

export function markDeviceSeen(db: LibraryDb, id: number, now: number): void {
  db.prepare('UPDATE devices SET last_seen_at = ? WHERE id = ?').run(now, id)
}

/** Forgets a device. Its lookups stay in the library. */
export function forgetDevice(db: LibraryDb, id: number): void {
  requireDevice(db, id)
  db.prepare('DELETE FROM devices WHERE id = ?').run(id)
}
