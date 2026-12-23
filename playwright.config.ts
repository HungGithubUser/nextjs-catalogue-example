import { defineConfig } from '@playwright/test'

process.loadEnvFile('.env') // ADMIN_DATABASE_URL, to put the seed data back before each test

const PORT = 3100

export default defineConfig({
  testDir: 'e2e',
  workers: 1, // one shared database, so the tests run one after the other
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}` },
  // Tests run against the production build (`npm run test:e2e` builds first).
  webServer: {
    command: `npm run start -- --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
  },
})
