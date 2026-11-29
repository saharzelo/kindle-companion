import { app, BrowserWindow } from 'electron'
import path from 'node:path'

async function createWindow(): Promise<BrowserWindow> {
  const browserWindow = new BrowserWindow({
    minWidth: 940,
    minHeight: 600,
    show: false, // shown on 'ready-to-show' to avoid flicker
    icon: path.join(app.getAppPath(), 'buildResources', 'icon.png'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webviewTag: false,
      preload: path.join(__dirname, '../preload/index.js'),
    },
  })

  browserWindow.on('ready-to-show', () => {
    browserWindow.show()
    if (!app.isPackaged) {
      browserWindow.webContents.openDevTools({ mode: 'undocked' })
    }
  })

  browserWindow.setMenu(null)

  const devUrl = process.env['ELECTRON_RENDERER_URL']
  if (!app.isPackaged && devUrl) {
    await browserWindow.loadURL(devUrl)
  } else {
    await browserWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }
  return browserWindow
}

/** Restore an existing BrowserWindow or create a new one. */
export async function restoreOrCreateWindow(): Promise<void> {
  let window = BrowserWindow.getAllWindows().find((w) => !w.isDestroyed())
  window ??= await createWindow()
  if (window.isMinimized()) {
    window.restore()
  }
  window.focus()
}
