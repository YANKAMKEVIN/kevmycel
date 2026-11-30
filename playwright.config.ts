import { defineConfig, devices } from '@playwright/test';

/** Port du serveur de prévisualisation : surchargeable (PORT=5555 npm run e2e) pour ne pas gêner d’autres serveurs. */
const PORT = Number(process.env['PORT'] ?? 4173);

export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/serveur.ts',
  timeout: 180_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'off',
    actionTimeout: 8_000,
    // Rendu du texte identique d’une machine Linux à l’autre (captures de référence) :
    // sans lissage par « hinting », que la configuration des polices du système impose sinon.
    launchOptions: { args: ['--font-render-hinting=none'] },
  },
  projects: [
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    { name: 'ordinateur', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: `npx vite preview --port ${PORT} --strictPort`,
    port: PORT,
    // Jamais de réutilisation : sur une machine partagée, un autre serveur pourrait occuper le port.
    reuseExistingServer: false,
  },
});
