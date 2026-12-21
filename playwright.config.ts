import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  use: { baseURL: 'http://127.0.0.1:5180' },
  webServer: {
    command: 'node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5180 --strictPort --bypass-lock',
    env: { APIVERVE_API_KEY: '', API_NINJAS_KEY: '', DISABLE_JOKEAPI: '1' },
    url: 'http://127.0.0.1:5180',
    reuseExistingServer: !process.env.CI,
  },
})
