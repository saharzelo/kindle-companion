import { resolve } from 'node:path'
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'
import svgr from 'vite-plugin-svgr'
import type { DistChannel } from './src/shared/channel'

const CHANNELS: readonly DistChannel[] = ['mas', 'direct', 'store-win']

// `electron-vite build --mode mas` selects the channel; any other mode builds `direct`.
function channelFor(mode: string): DistChannel {
  return CHANNELS.find((c) => c === mode) ?? 'direct'
}

export default defineConfig(({ mode }) => ({
  main: {
    define: { __DIST_CHANNEL__: JSON.stringify(channelFor(mode)) },
    build: {
      rollupOptions: { input: resolve(__dirname, 'src/main/index.ts') },
    },
  },
  preload: {
    build: {
      // Sandboxed preloads must be a single CommonJS file.
      rollupOptions: {
        input: resolve(__dirname, 'src/preload/index.ts'),
        output: { format: 'cjs', entryFileNames: '[name].js' },
      },
    },
  },
  renderer: {
    root: resolve(__dirname, 'src/renderer'),
    build: {
      rollupOptions: { input: resolve(__dirname, 'src/renderer/index.html') },
    },
    plugins: [react(), svgr()],
  },
}))
