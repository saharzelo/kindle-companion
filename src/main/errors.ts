import type { AppError } from '../shared/ipc-contract'

/** Thrown to return a specific error code to the renderer. */
export class IpcError extends Error {
  constructor(
    readonly code: AppError['code'],
    message: string,
  ) {
    super(message)
  }
}
