import { ipcMain } from 'electron'
import { z } from 'zod'
import type { AppError, Channel, ChannelArgs, ChannelData, Result } from '../../shared/ipc-contract'

/** Thrown by handlers to return a specific error code to the renderer. */
export class IpcError extends Error {
  constructor(
    readonly code: AppError['code'],
    message: string,
  ) {
    super(message)
  }
}

/**
 * Registers a handler whose arguments are validated with `schema` (a zod tuple).
 * Whatever the handler throws comes back to the renderer as `{ ok: false, error }`.
 */
export function handle<C extends Channel>(
  channel: C,
  schema: z.ZodType<ChannelArgs<C>>,
  fn: (...args: ChannelArgs<C>) => ChannelData<C> | Promise<ChannelData<C>>,
): void {
  ipcMain.handle(channel, async (_event, ...raw: unknown[]): Promise<Result<ChannelData<C>>> => {
    const parsed = schema.safeParse(raw)
    if (!parsed.success) {
      return { ok: false, error: { code: 'INVALID_INPUT', message: 'Invalid request.' } }
    }
    try {
      return { ok: true, data: await fn(...parsed.data) }
    } catch (err) {
      if (err instanceof IpcError) {
        return { ok: false, error: { code: err.code, message: err.message } }
      }
      console.error(`[ipc] ${channel} failed:`, err)
      const message = err instanceof Error ? err.message : String(err)
      return { ok: false, error: { code: 'INTERNAL', message } }
    }
  })
}

export const noArgs = z.tuple([])
export const oneString = z.tuple([z.string()])
