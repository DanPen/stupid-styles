import { defineConfig } from '@playwright/test'
import { executablePath } from './tools/launch.mjs'

const PORT = 5198

/** End-to-end tests: the examples, in a real browser, checked against their grids. */
export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    launchOptions: { executablePath },
  },
  webServer: {
    // The built app, not the dev server: Vite allows one dev server per project, and one may be running.
    command: `npx vite build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
  },
})
