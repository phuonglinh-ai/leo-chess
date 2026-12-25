import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Máy chủ CI chậm hơn và Stockfish dùng nhiều CPU.
  retries: process.env.CI ? 1 : 0,
  timeout: process.env.CI ? 90_000 : 30_000,
  use: { baseURL: 'http://127.0.0.1:4173/leo-chess/', trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  // Cùng một bản dist/ được phục vụ ở thư mục con (GitHub Pages) và ở gốc (Vercel).
  webServer: [
    { command: 'node scripts/serve-pages.mjs 4173 /leo-chess/', url: 'http://127.0.0.1:4173/leo-chess/', reuseExistingServer: !process.env.CI },
    { command: 'node scripts/serve-pages.mjs 4174 /', url: 'http://127.0.0.1:4174/', reuseExistingServer: !process.env.CI },
  ],
});
