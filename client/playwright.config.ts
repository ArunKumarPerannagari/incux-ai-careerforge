import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60000,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    headless: true,
  },
  ...(process.env.PW_USE_WEBSERVER === '1'
    ? {
        webServer: [
          {
            command: 'npx tsx src/index.ts',
            cwd: '../server',
            url: 'http://localhost:5000/api/health',
            reuseExistingServer: true,
            timeout: 60000,
          },
          {
            command: 'npm run dev',
            url: 'http://localhost:5173',
            reuseExistingServer: true,
            timeout: 60000,
          },
        ],
      }
    : {}),
});
