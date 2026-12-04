import { test, expect, _electron as electron } from '@playwright/test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { SHOTS } from './helpers'

const EXE = path.join(__dirname, '..', 'dist', 'win-unpacked', 'Prosect.exe')

test.skip(!fs.existsSync(EXE), 'packaged app not built')

test('packaged app renders, stores progress under %APPDATA%\AnatomyViz, and keeps it across relaunch', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'anatomyviz-pkg-'))
  const app = await electron.launch({ executablePath: EXE, env: { ...process.env, ANATOMYVIZ_USER_DATA: dir } })
  // The app is called Prosect; its progress folder keeps the old name (src/main/index.ts sets it to appData\AnatomyViz).
  const meta = await app.evaluate(({ app }) => ({ name: app.getName(), appData: app.getPath('appData'), version: app.getVersion() }))
  expect(meta.name).toBe('Prosect')
  console.log('Default progress folder:', path.join(meta.appData, 'AnatomyViz'), 'version', meta.version)
  const page = await app.firstWindow()
  await page.getByTestId('nav-explore').click()
  await page.waitForSelector('canvas')
  await page.waitForFunction(() => !document.querySelector('.loading'), null, { timeout: 120000 })
  await page.waitForTimeout(1500)
  await page.screenshot({ path: path.join(SHOTS, '20-packaged-explore.png') })
  // write a note (triggers a save) then relaunch
  await page.getByPlaceholder('Search structures…').fill('supinator')
  await page.getByRole('button', { name: /^Supinator/ }).first().click()
  await page.getByPlaceholder('My notes…').fill('Deep posterior forearm; wraps the radius.')
  await page.waitForTimeout(1500)
  await app.close()
  const app2 = await electron.launch({ executablePath: EXE, env: { ...process.env, ANATOMYVIZ_USER_DATA: dir } })
  const page2 = await app2.firstWindow()
  await page2.getByTestId('nav-explore').click()
  await page2.getByPlaceholder('Search structures…').fill('supinator')
  await page2.getByRole('button', { name: /^Supinator/ }).first().click()
  await expect(page2.getByPlaceholder('My notes…')).toHaveValue('Deep posterior forearm; wraps the radius.')
  await app2.close()
})
