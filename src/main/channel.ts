import type { DistChannel } from '../shared/channel'

declare const __DIST_CHANNEL__: DistChannel

/** The build-time distribution channel. Channel-specific behavior depends only on this. */
export const DIST_CHANNEL: DistChannel = __DIST_CHANNEL__
