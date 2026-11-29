import { defineConfig } from 'vitest/config'

export default defineConfig({
  define: { __DIST_CHANNEL__: JSON.stringify('direct') },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
