// Playwright config — drives the real static landing (index.html) in a browser.
// The webServer block serves the folder with Python, so no build step is needed.
const { defineConfig, devices } = require('@playwright/test');

const PORT = 4321;

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'on-first-retry',
    // The Copiar button uses navigator.clipboard — grant it up front.
    permissions: ['clipboard-read', 'clipboard-write'],
    locale: 'es-BO',
    timezoneId: 'America/La_Paz',
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    // Uncomment to also cover mobile widths / other engines:
    // { name: 'mobile', use: { ...devices['iPhone 13'] } },
    // { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  ],

  webServer: {
    command: `python3 -m http.server ${PORT}`,
    url: `http://127.0.0.1:${PORT}/index.html`,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
