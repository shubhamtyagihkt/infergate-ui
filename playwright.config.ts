import { defineConfig, devices } from '@playwright/test'

export const MOCK = 'http://127.0.0.1:4599'
const APP = 'http://localhost:4598'

export default defineConfig({
  testDir: 'e2e',
  // The mock BFF is one shared store.
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: APP, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['iPhone 13'] } },
  ],
  webServer: [
    { command: 'node e2e/mock-bff.mjs', url: `${MOCK}/v1/models` },
    {
      command: 'npm run build && npx vite preview --port 4598 --strictPort',
      env: { BFF_URL: MOCK },
      url: APP,
    },
  ],
})
