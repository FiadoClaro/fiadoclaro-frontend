/**
 * Pruebas end-to-end con Playwright (carpeta e2e/).
 *
 * Necesitan el BACKEND corriendo en http://localhost:8000 contra una base LOCAL con los datos demo
 * (ver README, "Pruebas end-to-end"): cada corrida crea un producto, un cliente, una compra y un pago.
 * El frontend lo levanta Playwright solo (npm run dev) si no está ya corriendo.
 */
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: 'http://localhost:5173',
    locale: 'es-PE',
    timezoneId: 'America/Lima',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 60_000,
  },
})
