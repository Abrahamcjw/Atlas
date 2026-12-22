import { defineConfig } from '@playwright/test';

const origin = 'http://127.0.0.1:5179';

export default defineConfig({
  testDir: './tests/smoke',
  outputDir: '.local-data/playwright-results',
  reporter: 'list',
  forbidOnly: true,
  workers: 1,
  expect: { timeout: 15_000 },
  use: {
    baseURL: origin,
    browserName: 'chromium',
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: 'npm run dev:app -- --host 127.0.0.1 --port 5179 --strictPort',
    url: origin,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
