import { _electron as electron, type ElectronApplication, type Page } from '@playwright/test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const SHOTS = path.join(__dirname, 'screenshots')
fs.mkdirSync(SHOTS, { recursive: true })

export async function launch(userData?: string): Promise<{ app: ElectronApplication; page: Page; userData: string; errors: string[] }> {
  const dir = userData ?? fs.mkdtempSync(path.join(os.tmpdir(), 'anatomyviz-e2e-'))
  const app = await electron.launch({ args: [path.join(__dirname, '..')], env: { ...process.env, ANATOMYVIZ_USER_DATA: dir } })
  const page = await app.firstWindow()
  const errors: string[] = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.setViewportSize({ width: 1400, height: 880 }).catch(() => {})
  return { app, page, userData: dir, errors }
}

export async function waitFor3D(page: Page) {
  await page.waitForSelector('canvas', { timeout: 60000 })
  await page.waitForFunction(() => !document.querySelector('.loading'), null, { timeout: 120000 })
  await page.waitForTimeout(1500)
}
