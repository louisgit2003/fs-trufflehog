
import { defineConfig, devices } from '@playwright/test'
import { loadEnv } from 'vite'

const env = loadEnv('e2e', process.cwd(), ['E2E_', 'VITE_'])
const baseURL = 'http://127.0.0.1:4174'
const configuredUrl = env.VITE_SUPABASE_URL || ''
const backend = URL.canParse(configuredUrl) ? new URL(configuredUrl) : null
if (configuredUrl && (backend?.protocol !== 'http:' || backend.hostname !== '127.0.0.1')) {
  throw new Error('Playwright benötigt eine lokale Supabase-URL (http://127.0.0.1:PORT). Siehe docs/installation.md.')
}

process.env.E2E_ADMIN_EMAIL = env.E2E_ADMIN_EMAIL || ''
process.env.E2E_ADMIN_PASSWORD = env.E2E_ADMIN_PASSWORD || ''

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 120_000,
  expect: { timeout: 12_000 },
  workers: 1,
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [{
    name: 'chromium',
    use: { ...devices['Desktop Chrome'], channel: env.E2E_BROWSER_CHANNEL || undefined },
  }],
  webServer: {
    command: (process.platform === 'win32' ? 'npm.cmd' : 'npm') + ' run dev -- --mode e2e --port 4174 --strictPort',
    url: baseURL,
    reuseExistingServer: false,
  },
})

