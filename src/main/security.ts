import { app, shell } from 'electron'

/** Origins the app may navigate to: only the dev server in development. */
function allowedOrigins(): Set<string> {
  const devUrl = process.env['ELECTRON_RENDERER_URL']
  return new Set(!app.isPackaged && devUrl ? [new URL(devUrl).origin] : [])
}

/** Origins that links may open in the user's browser. */
const ALLOWED_EXTERNAL_ORIGINS = new Set(['https://github.com'])

function originOf(url: string): string | null {
  try {
    return new URL(url).origin
  } catch {
    return null
  }
}

export function applySecurityRestrictions(): void {
  const allowed = allowedOrigins()

  app.on('web-contents-created', (_, contents) => {
    // Block navigation away from the app.
    contents.on('will-navigate', (event, url) => {
      const origin = originOf(url)
      if (origin && allowed.has(origin)) {
        return
      }
      event.preventDefault()
      if (!app.isPackaged) {
        console.warn(`Blocked navigating to disallowed origin: ${origin}`)
      }
    })

    // Deny every permission request.
    contents.session.setPermissionRequestHandler((_wc, permission, callback) => {
      callback(false)
      if (!app.isPackaged) {
        console.warn(`Rejected permission request for '${permission}'.`)
      }
    })

    // Never open new windows; allowed external links go to the browser.
    contents.setWindowOpenHandler(({ url }) => {
      const origin = originOf(url)
      if (origin && ALLOWED_EXTERNAL_ORIGINS.has(origin)) {
        shell.openExternal(url).catch(console.error)
      } else if (!app.isPackaged) {
        console.warn(`Blocked the opening of a disallowed origin: ${origin}`)
      }
      return { action: 'deny' }
    })

    contents.on('will-attach-webview', (event) => {
      event.preventDefault()
    })
  })
}
