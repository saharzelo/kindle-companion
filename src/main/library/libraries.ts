import { IpcError } from '../errors'
import type { LibrarySummary } from '../../shared/ipc-contract'
import type { LibraryDb } from './db'
import { getSetting, setSetting } from './settings'

export const DEFAULT_LIBRARY_NAME = 'My Kindle'
export const MAX_NAME_LENGTH = 64
const ACTIVE_KEY = 'activeLibraryId'

/** Trims a library name and rejects empty, overlong or control-character names. */
export function validateLibraryName(raw: string): string {
  const name = raw.normalize('NFC').trim()
  if (!name) {
    throw new IpcError('INVALID_INPUT', 'Please enter a library name.')
  }
  if (name.length > MAX_NAME_LENGTH) {
    throw new IpcError(
      'INVALID_INPUT',
      `Library names can be at most ${MAX_NAME_LENGTH} characters.`,
    )
  }
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(name)) {
    throw new IpcError('INVALID_INPUT', "Library names can't contain control characters.")
  }
  return name
}

interface LibraryRow {
  id: number
  name: string
  isDemo: number
  createdAt: number
  lastSyncAt: number | null
  bookCount: number
  wordCount: number
}

const SUMMARY_SQL = `
  SELECT
    l.id, l.name, l.is_demo AS isDemo, l.created_at AS createdAt,
    (SELECT MAX(finished_at) FROM sync_runs s WHERE s.library_id = l.id AND s.status = 'ok') AS lastSyncAt,
    (SELECT COUNT(*) FROM books b WHERE b.library_id = l.id) AS bookCount,
    (SELECT COUNT(DISTINCT w.stem_norm) FROM lookups k JOIN words w ON w.id = k.word_id
     WHERE k.library_id = l.id) AS wordCount
  FROM libraries l
`

function toSummary(row: LibraryRow): LibrarySummary {
  return { ...row, isDemo: row.isDemo === 1 }
}

export function listLibraries(db: LibraryDb): LibrarySummary[] {
  const rows = db
    .prepare(`${SUMMARY_SQL} ORDER BY l.is_demo, l.created_at, l.id`)
    .all() as LibraryRow[]
  return rows.map(toSummary)
}

export function findLibrary(db: LibraryDb, id: number): LibrarySummary | null {
  const row = db.prepare(`${SUMMARY_SQL} WHERE l.id = ?`).get(id) as LibraryRow | undefined
  return row ? toSummary(row) : null
}

export function findLibraryByName(db: LibraryDb, name: string): LibrarySummary | null {
  const row = db.prepare(`${SUMMARY_SQL} WHERE l.name = ?`).get(name) as LibraryRow | undefined
  return row ? toSummary(row) : null
}

/** The library, or a NOT_FOUND error. */
export function requireLibrary(db: LibraryDb, id: number): LibrarySummary {
  const library = findLibrary(db, id)
  if (!library) {
    throw new IpcError('NOT_FOUND', "That library doesn't exist.")
  }
  return library
}

export function createLibrary(
  db: LibraryDb,
  rawName: string,
  options: { isDemo?: boolean; now?: number } = {},
): LibrarySummary {
  const name = validateLibraryName(rawName)
  if (findLibraryByName(db, name)) {
    throw new IpcError('CONFLICT', 'A library with that name already exists.')
  }
  const info = db
    .prepare('INSERT INTO libraries (name, is_demo, created_at) VALUES (?, ?, ?)')
    .run(name, options.isDemo ? 1 : 0, options.now ?? Date.now())
  return requireLibrary(db, Number(info.lastInsertRowid))
}

/** `name`, or `name (2)`, `name (3)`… whichever is free. */
export function uniqueLibraryName(db: LibraryDb, rawName: string): string {
  const base = validateLibraryName(rawName.slice(0, MAX_NAME_LENGTH - 5))
  let name = base
  for (let n = 2; findLibraryByName(db, name); n++) {
    name = `${base} (${n})`
  }
  return name
}

function requireEditable(db: LibraryDb, id: number): LibrarySummary {
  const library = requireLibrary(db, id)
  if (library.isDemo) {
    throw new IpcError('INVALID_INPUT', "The demo library can't be changed.")
  }
  return library
}

export function renameLibrary(db: LibraryDb, id: number, rawName: string): void {
  requireEditable(db, id)
  const name = validateLibraryName(rawName)
  const existing = findLibraryByName(db, name)
  if (existing && existing.id !== id) {
    throw new IpcError('CONFLICT', 'A library with that name already exists.')
  }
  db.prepare('UPDATE libraries SET name = ? WHERE id = ?').run(name, id)
}

/** Deletes a library and everything in it. The demo library can't be deleted. */
export function deleteLibrary(db: LibraryDb, id: number): void {
  requireEditable(db, id)
  db.prepare('DELETE FROM libraries WHERE id = ?').run(id)
  if (getActiveLibraryId(db) === id) {
    setSetting(db, ACTIVE_KEY, null)
  }
}

/** The active library, or null when none is set or it no longer exists. */
export function getActiveLibraryId(db: LibraryDb): number | null {
  const id = getSetting<number | null>(db, ACTIVE_KEY)
  return typeof id === 'number' && findLibrary(db, id) ? id : null
}

export function setActiveLibrary(db: LibraryDb, id: number): void {
  requireLibrary(db, id)
  setSetting(db, ACTIVE_KEY, id)
}

/** Where an import from a device goes: the active library unless it's the demo, else "My Kindle". */
export function ensureImportTarget(db: LibraryDb): LibrarySummary {
  const activeId = getActiveLibraryId(db)
  const active = activeId === null ? null : findLibrary(db, activeId)
  if (active && !active.isDemo) {
    return active
  }
  return findLibraryByName(db, DEFAULT_LIBRARY_NAME) ?? createLibrary(db, DEFAULT_LIBRARY_NAME)
}
