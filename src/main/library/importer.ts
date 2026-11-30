import fsp from 'node:fs/promises'
import path from 'node:path'
import Database from 'better-sqlite3'
import type { LibraryDb } from './db'
import { mergeKindleVocab, type MergeCounts } from './merge'

export type SyncSource = 'kindle' | 'migration' | 'demo'

export interface ImportOptions {
  libraryId: number
  /** A Kindle-schema vocab.db. It is only ever opened read-only. */
  vocabPath: string
  /** Where the snapshot is written while importing. */
  tmpDir: string
  source: SyncSource
  /** The saved device this run reads from, if any. */
  deviceId?: number
  /** Copies covers after the merge; failures don't fail the import. */
  copyCovers?: () => Promise<unknown>
  now?: () => number
}

/**
 * Snapshots a vocab.db with SQLite's backup API (which includes data still in its -wal file),
 * merges the snapshot into the library and logs the run in `sync_runs`.
 */
export async function importVocab(lib: LibraryDb, options: ImportOptions): Promise<MergeCounts> {
  const now = options.now ?? Date.now
  const run = lib
    .prepare(
      "INSERT INTO sync_runs (library_id, device_id, source, started_at, status) VALUES (?, ?, ?, ?, 'running')",
    )
    .run(options.libraryId, options.deviceId ?? null, options.source, now())
  const runId = run.lastInsertRowid

  await fsp.mkdir(options.tmpDir, { recursive: true })
  const snapshot = path.join(
    options.tmpDir,
    `vocab-snapshot-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.db`,
  )
  try {
    const source = new Database(options.vocabPath, { readonly: true, fileMustExist: true })
    try {
      await source.backup(snapshot)
    } finally {
      source.close()
    }

    const copy = new Database(snapshot, { readonly: true, fileMustExist: true })
    let counts: MergeCounts
    try {
      counts = mergeKindleVocab(lib, options.libraryId, copy)
    } finally {
      copy.close()
    }

    await options
      .copyCovers?.()
      .catch((err: unknown) => console.error("Couldn't copy covers:", err))

    lib
      .prepare(
        `UPDATE sync_runs SET status = 'ok', finished_at = ?, books_added = ?, words_added = ?, lookups_added = ?
         WHERE id = ?`,
      )
      .run(now(), counts.booksAdded, counts.wordsAdded, counts.lookupsAdded, runId)
    return counts
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    lib
      .prepare("UPDATE sync_runs SET status = 'error', finished_at = ?, error = ? WHERE id = ?")
      .run(now(), message, runId)
    throw err
  } finally {
    await fsp.rm(snapshot, { force: true })
  }
}
