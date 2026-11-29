import { resolve } from 'node:path'
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'
import svgr from 'vite-plugin-svgr'
import type { Plugin } from 'vite'
import type { DistChannel } from './src/shared/channel'

const CHANNELS: readonly DistChannel[] = ['mas', 'direct', 'store-win']

// `electron-vite build --mode mas` selects the channel; any other mode builds `direct`.
function channelFor(mode: string): DistChannel {
  return CHANNELS.find((c) => c === mode) ?? 'direct'
}

const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' cover: data:",
  "font-src 'self'",
  "connect-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
]

// Dev needs the React refresh preamble (inline script), Vite's injected <style> tags and HMR.
const DEV_CSP = CSP.map((d) =>
  d.startsWith('script-src') || d.startsWith('style-src')
    ? `${d} 'unsafe-inline'`
    : d.startsWith('connect-src')
      ? `${d} ws://localhost:*`
      : d,
)

function contentSecurityPolicy(): Plugin {
  return {
    name: 'lookback-csp',
    transformIndexHtml(_html, ctx) {
      const policy = (ctx.server ? DEV_CSP : CSP).join('; ')
      return [
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Content-Security-Policy', content: policy },
          injectTo: 'head-prepend',
        },
      ]
    },
  }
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
    plugins: [contentSecurityPolicy(), react(), svgr()],
  },
}))
