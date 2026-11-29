import { contextBridge, ipcRenderer } from 'electron'
import { CHANNELS, type Api, type Channel } from '../shared/ipc-contract'

const allowed = new Set<string>(CHANNELS)

const api: Api = {
  invoke(channel, ...args) {
    if (!allowed.has(channel)) {
      return Promise.resolve({
        ok: false,
        error: { code: 'INVALID_INPUT', message: `Unknown channel: ${String(channel)}` },
      })
    }
    return ipcRenderer.invoke(channel satisfies Channel, ...args)
  },
}

contextBridge.exposeInMainWorld('api', api)
