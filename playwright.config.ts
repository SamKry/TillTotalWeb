import { defineConfig } from '@playwright/test';
const path = process.env.BASE_HREF ?? '/';
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 25000,
  use: {
    baseURL: 'http://127.0.0.1:4173' + path,
    locale: 'de-CH',
    launchOptions: { executablePath: process.env.BROWSER_PATH },
  },
  webServer: {
    command: 'node scripts/serve.mjs dist/tilltotal/browser ' + path,
    url: 'http://127.0.0.1:4173' + path,
    reuseExistingServer: false,
  },
});
