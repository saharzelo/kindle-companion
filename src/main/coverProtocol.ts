import { net, protocol } from 'electron'
import { pathToFileURL } from 'node:url'
import { getConfig } from './config'
import { coverPath } from './covers'

const SCHEME = 'cover'

/** Must run before `app.whenReady()`. */
export function registerCoverScheme(): void {
  protocol.registerSchemesAsPrivileged([
    { scheme: SCHEME, privileges: { standard: true, secure: true } },
  ])
}

/**
 * Serves `cover://book/<asin>` from the covers folder, or 404.
 * The ASIN is in the path because standard schemes lowercase the host.
 */
export function handleCoverProtocol(): void {
  protocol.handle(SCHEME, async (request) => {
    const url = new URL(request.url)
    // No decoding: valid ASINs never need escaping, so anything escaped is rejected.
    const asin = url.hostname === 'book' ? url.pathname.slice(1) : ''
    const file = coverPath(getConfig().coversDir, asin)
    if (file && request.method === 'GET') {
      try {
        const response = await net.fetch(pathToFileURL(file).toString())
        if (response.ok) {
          return response
        }
      } catch {
        // fall through to 404
      }
    }
    return new Response('Not found', { status: 404 })
  })
}
