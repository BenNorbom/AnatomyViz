import { test, expect, _electron as electron } from '@playwright/test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { SHOTS } from './helpers'

// Run manually after publishing a release: an older packaged build must discover, download and offer it.
const OLD = path.join(__dirname, '..', 'dist-old', 'win-unpacked', 'AnatomyViz.exe')
test.skip(!fs.existsSync(OLD) || !process.env.UPDATE_TEST, 'set UPDATE_TEST=1 with dist-old built')

test('older build finds, downloads and offers the latest GitHub release', async () => {
  test.setTimeout(600000)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'anatomyviz-upd-'))
  const app = await electron.launch({ executablePath: OLD, env: { ...process.env, ANATOMYVIZ_USER_DATA: dir } })
  const page = await app.firstWindow()
  expect(await app.evaluate(({ app }) => app.getVersion())).toBe('0.2.9')
  await page.getByTestId('nav-settings').click()
  const status = page.getByTestId('update-status')
  const seen = new Set<string>()
  const t0 = Date.now()
  while (Date.now() - t0 < 540000) {
    const s = (await status.textContent()) ?? ''
    if (!seen.has(s)) { seen.add(s); console.log('status:', s) }
    if (/ready to install/.test(s) || /Could not/.test(s)) break
    await page.waitForTimeout(1000)
  }
  await page.screenshot({ path: path.join(SHOTS, '30-update-ready.png') })
  await expect(status).toContainText('0.4.0 is downloaded and ready to install')
  await expect(page.getByTestId('update-banner')).toBeVisible()
  await app.close()
})
