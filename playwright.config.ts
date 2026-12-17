import { defineConfig } from '@playwright/test';

/**
 * Responsive smoke tests (e2e/responsive.spec.ts). They start `ng serve` and
 * mock every API call, so no backend is needed. Run: `npm run e2e`.
 * First time on a machine: `npx playwright install chromium`.
 */
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'e2e/.results',
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4200' },
  webServer: {
    command: 'npm start',
    url: 'http://localhost:4200',
    reuseExistingServer: true,
    timeout: 300_000,
  },
});
