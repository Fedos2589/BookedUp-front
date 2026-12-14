import { defineConfig } from '@playwright/test'

// The usability walkthrough: shoots real screens against a running back.
// Not part of CI (the default config only runs `e2e/`); see walkthrough/shoot.ts.
const phone = {
  locale: 'ru-RU',
  isMobile: true,
  hasTouch: true,
  viewport: { width: 390, height: 844 },
}

export default defineConfig({
  testDir: 'walkthrough',
  workers: 1,
  reporter: 'list',
  use: { baseURL: 'http://localhost:5190', locale: 'ru-RU' },
  projects: [
    { name: 'phone', use: phone },
    { name: 'desk', use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: 'npm run dev -- --port 5190 --strictPort',
    url: 'http://localhost:5190',
    reuseExistingServer: true,
  },
})
