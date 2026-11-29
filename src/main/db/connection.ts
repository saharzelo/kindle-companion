import path from 'node:path'
import Database from 'better-sqlite3'
import { getConfig } from '../config'

let connection: Database.Database | undefined

export function closeConnection(): void {
  if (connection) {
    connection.close()
    connection = undefined
  }
}

/** The read-only connection to `<currDir>/vocab.db`, reopened when currDir changes. */
export function getConnection(): Database.Database {
  const dbFilePath = path.join(getConfig().currDir, 'vocab.db')
  if (!connection || connection.name !== dbFilePath) {
    closeConnection()
    connection = new Database(dbFilePath, { readonly: true, fileMustExist: true })
  }
  return connection
}
