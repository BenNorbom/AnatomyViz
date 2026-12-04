import { test, _electron as electron, type Page } from '@playwright/test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { waitFor3D, SHOTS } from './helpers'

/**
 * Screenshots for the website's Prosect page (run with SITE_SHOTS=1). Captured at 2x from small windows
 * so the app's text stays readable when the page shows them at roughly their real size.
 */
test.skip(!process.env.SITE_SHOTS, 'set SITE_SHOTS=1 to capture website screenshots')

const dir = path.join(SHOTS, 'site')

async function rest(page: Page, ms = 2200) {
  await page.waitForTimeout(ms)
}

test('website screenshots', async () => {
  test.setTimeout(600_000)
  fs.mkdirSync(dir, { recursive: true })
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'prosect-shots-'))
  const app = await electron.launch({
    args: ['--force-device-scale-factor=2', path.join(__dirname, '..')],
    env: { ...process.env, ANATOMYVIZ_USER_DATA: userData }
  })
  const page = await app.firstWindow()
  const NAV = 68 // the app's left navigation rail
  // Playwright's own viewport sizing resets the scale factor to 1: set the metrics over CDP instead
  const cdp = await page.context().newCDPSession(page)
  const size = async (width: number, height: number) => {
    await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: false })
    await page.waitForTimeout(500)
  }

  // 1. hero: the whole body in Explore, biceps selected (its card and word origins in the side panel)
  await size(1280, 800)
  await page.getByTestId('nav-explore').click()
  await waitFor3D(page)
  await page.getByPlaceholder('Search structures…').fill('biceps brachii')
  await page.getByRole('button', { name: /biceps brachii/i }).first().click()
  await rest(page, 1500)
  await page.getByRole('button', { name: 'Reset view' }).click()
  await rest(page)
  await page.screenshot({ path: path.join(dir, 'explore-body.png') })

  // the showcase shots: a smaller window, cropped to the right of the navigation rail
  await size(900, 700)
  const clip = { x: NAV, y: 0, width: 900 - NAV, height: 700 }

  // 2. Explore: the arch of the aorta in a see-through chest
  await page.getByPlaceholder('Search structures…').fill('arch of aorta')
  await page.getByRole('button', { name: /arch of aorta/i }).first().click()
  await rest(page)
  await page.screenshot({ path: path.join(dir, 'explore-aortic-arch.png'), clip })

  // 3. a lesson introducing teres major (origin bone green, insertion bone purple, word origins)
  await page.getByTestId('nav-lessons').click()
  await page.evaluate(() => (window as any).__openLesson('ul.pectoral_shoulder'))
  await waitFor3D(page)
  await page.waitForFunction(() => (window as any).__lessonSteps?.(), null, { timeout: 60000, polling: 250 })
  const steps: any[] = await page.evaluate(() => (window as any).__lessonSteps())
  const k = steps.findIndex((s) => s.kind === 'introduce' && s.id === 'muscle.teres_major')
  await page.evaluate((i) => (window as any).__lessonGo(i), k < 0 ? steps.findIndex((s) => s.kind === 'introduce') : k)
  await rest(page, 3000)
  await page.screenshot({ path: path.join(dir, 'lesson-build-up.png'), clip })
  await page.getByRole('button', { name: '← Lessons' }).click()

  // 4. the pin-labelling round on the same lesson
  await page.evaluate(() => ((window as any).__pinLayout = null))
  await page.evaluate(() => (window as any).__openPins('ul.pectoral_shoulder'))
  await waitFor3D(page)
  await page.waitForFunction(() => !!(window as any).__pinLayout, null, { timeout: 60000, polling: 250 })
  await rest(page, 1200)
  await page.screenshot({ path: path.join(dir, 'quiz-pins.png'), clip })

  await app.close()
})
