import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests',
  timeout: 100_000,
  workers: 1,
  expect: { timeout: 15_000 },
  webServer: {
    command: 'npm run preview -- --port 4117 --bypass-lock --host 127.0.0.1',
    url: 'http://127.0.0.1:4117',
    reuseExistingServer: false,
  },
  use: {
    baseURL: 'http://127.0.0.1:4117',
    browserName: 'chromium',
    viewport: { width: 1180, height: 800 },
    reducedMotion: 'reduce',
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH,
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    },
  },
})
