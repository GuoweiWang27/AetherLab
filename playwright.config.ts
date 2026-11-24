import { defineConfig } from '@playwright/test'

const url = 'http://127.0.0.1:4173'

export default defineConfig({
  testDir: './tests/e2e',
  use: {
    baseURL: url,
    channel: process.env.AETHERLAB_BROWSER_CHANNEL || undefined,
  },
  webServer: {
    command: 'npm run preview',
    url,
  },
})
