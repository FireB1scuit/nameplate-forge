import { defineConfig } from '@playwright/test';

/**
 * Browser tests. They use the system Chrome (no browser download) against the
 * production preview. Run: npm run build && npm run e2e
 */
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  fullyParallel: true,
  workers: 4,
  use: {
    baseURL: 'http://localhost:4318/',
    channel: 'chrome',
    // draws with the graphics card where there is one, and in software where there is not
    launchOptions: { args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: 'npx vite preview --port 4318 --strictPort',
    url: 'http://localhost:4318/',
    reuseExistingServer: true,
  },
});
