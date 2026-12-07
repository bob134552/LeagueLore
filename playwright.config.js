import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  retries: process.env.CI ? 2 : 0,
  use: { baseURL: 'http://localhost:4173/LeagueLore/', trace: 'on-first-retry' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4173/LeagueLore/', reuseExistingServer: !process.env.CI },
});
