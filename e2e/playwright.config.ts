import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end suite (architecture §4.13, §7.2): Playwright against the composed portal and console — every
 * shell and remote built independently, published under /mfe/<name>/<version>/, served with the production
 * security headers. Run `pnpm e2e` from the repository root (it builds and composes first).
 */
const PORT = 4300;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }],
  webServer: {
    command: `node ../tools/scripts/serve.mjs ../dist/composed ${PORT}`,
    url: `http://localhost:${PORT}/tenant/`,
    reuseExistingServer: !process.env.CI,
  },
});
