import { defineConfig, devices } from '@playwright/test';

const URL = 'http://localhost:4173/Tidelands/';

// Testa a versão de produção: o service worker só existe depois do build.
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // No GitHub, cada falha vira uma anotação visível sem abrir o log.
  reporter: process.env.CI ? [['github'], ['line']] : 'list',
  // Sem placa de vídeo, animar o mapa em vários navegadores ao mesmo tempo esgota o processador.
  workers: 4,
  use: { baseURL: URL, trace: 'retain-on-failure', contextOptions: { reducedMotion: 'reduce' } },
  projects: [
    { name: 'android', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: URL,
    reuseExistingServer: false,
  },
});
