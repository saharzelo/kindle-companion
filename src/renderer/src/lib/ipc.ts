import type { Channel, ChannelArgs, ChannelData, ErrorCode } from '../../../shared/ipc-contract'

/** A failed IPC call. `code` comes from main, so callers can treat e.g. CANCELLED specially. */
export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

/** Calls a main-process channel and unwraps its Result, throwing ApiError on failure. */
export async function invoke<C extends Channel>(
  channel: C,
  ...args: ChannelArgs<C>
): Promise<ChannelData<C>> {
  const result = await window.api.invoke(channel, ...args)
  if (!result.ok) {
    throw new ApiError(result.error.code, result.error.message)
  }
  return result.data
}

export function isCancelled(error: unknown): boolean {
  return error instanceof ApiError && error.code === 'CANCELLED'
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message
  }
  return 'Something went wrong.'
}
