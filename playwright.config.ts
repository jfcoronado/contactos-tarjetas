import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  // WebKit es el motor de Safari: lo más parecido a iOS que corre en la computadora.
  projects: [{ name: 'webkit', use: { ...devices['iPhone 14'] } }],
  webServer: {
    command: 'npm run dev -- --port 5173 --strictPort',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
  use: { baseURL: 'http://localhost:5173' },
});
