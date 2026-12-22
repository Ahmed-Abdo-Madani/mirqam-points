import { defineConfig } from '@playwright/test'

// One worker by default: the whole environment (database, three servers, browser) shares this machine.
export default defineConfig({
  testDir: './journeys',
  testMatch: '**/*.spec.mjs',
  timeout: 180_000,
  expect: { timeout: 15_000 },
  workers: Number(process.env.E2E_WORKERS || 1),
  retries: 0, // a flaky step is a finding, not something to hide behind a retry
  outputDir: '.state/test-results',
  reporter: [['list'], ['json', { outputFile: '.state/results.json' }], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    channel: undefined,
    locale: 'ar-SA',
    timezoneId: 'Asia/Riyadh',
    viewport: { width: 1440, height: 900 },
    actionTimeout: 20_000,
    navigationTimeout: 60_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
})
