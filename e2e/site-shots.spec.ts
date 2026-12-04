import { test, _electron as electron, type Page } from '@playwright/test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { waitFor3D, SHOTS } from './helpers'

/**
 * Screenshots for the website's Prosect page (run with SITE_SHOTS=1; SITE_SHOTS_ONLY=hero,pins to pick some).
 * The app is laid out in a 1000x625 window and rendered at 3x: the page shows the shots about 1150-1200 px
 * wide, so the app's own text appears a little larger than in the real app and stays sharp on dense screens.
 */
test.skip(!process.env.SITE_SHOTS, 'set SITE_SHOTS=1 to capture website screenshots')

const dir = path.join(SHOTS, 'site')
const W = 1000
const H = 625
const NAV = 68 // the app's left navigation rail: cropped off the feature shots
const only = (process.env.SITE_SHOTS_ONLY ?? '').split(',').filter(Boolean)
const want = (name: string) => !only.length || only.includes(name)

const rest = (page: Page, ms = 2200) => page.waitForTimeout(ms)

async function lessonStep(page: Page, lesson: string, structure: string) {
  await page.getByTestId('nav-lessons').click()
  await page.evaluate((id) => (window as any).__openLesson(id), lesson)
  await waitFor3D(page)
  await page.waitForFunction(() => (window as any).__lessonSteps?.(), null, { timeout: 60000, polling: 250 })
  const steps: any[] = await page.evaluate(() => (window as any).__lessonSteps())
  const k = steps.findIndex((s) => s.kind === 'introduce' && s.id === structure)
  await page.evaluate((i) => (window as any).__lessonGo(i), k < 0 ? steps.findIndex((s) => s.kind === 'introduce') : k)
  await rest(page, 3500)
}

test('website screenshots', async () => {
  test.setTimeout(900_000)
  fs.mkdirSync(dir, { recursive: true })
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'prosect-shots-'))
  const app = await electron.launch({ args: ['--force-device-scale-factor=3', path.join(__dirname, '..')], env: { ...process.env, ANATOMYVIZ_USER_DATA: userData } })
  const page = await app.firstWindow()
  // the pixel density comes from --force-device-scale-factor; Playwright's own viewport sizing would reset it to 1,
  // so the window size is set over CDP
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 3, mobile: false })
  await page.waitForTimeout(500)
  const full = (name: string) => page.screenshot({ path: path.join(dir, name + '.png') })
  const feature = (name: string) => page.screenshot({ path: path.join(dir, name + '.png'), clip: { x: NAV, y: 0, width: W - NAV, height: H } })

  // hero: a lesson in progress, the whole app window (navigation rail included)
  if (want('hero')) {
    await lessonStep(page, 'ul.arm', 'muscle.biceps_brachii')
    await full('hero')
    await page.getByRole('button', { name: '← Lessons' }).click()
  }

  // 01 guided lessons: teres major introduced, origin bone green, insertion bone purple
  if (want('lesson')) {
    await lessonStep(page, 'ul.pectoral_shoulder', 'muscle.teres_major')
    await feature('lesson')
    await page.getByRole('button', { name: '← Lessons' }).click()
  }

  // 02 the pin-labelling round on the same lesson
  if (want('pins')) {
    await page.getByTestId('nav-lessons').click()
    await page.evaluate(() => ((window as any).__pinLayout = null))
    await page.evaluate(() => (window as any).__openPins('ul.pectoral_shoulder'))
    await waitFor3D(page)
    await page.waitForFunction(() => !!(window as any).__pinLayout, null, { timeout: 60000, polling: 250 })
    await rest(page, 1200)
    await feature('pins')
    await page.getByRole('button', { name: '← Exit' }).click()
  }

  // 03 Explore: muscles hidden, arteries, veins and nerves shown, the clavicle selected (its word origin in the
  // panel), framed on the chest and shoulders (the frame of both axillary arteries)
  if (want('explore')) {
    await page.getByTestId('nav-explore').click()
    await waitFor3D(page)
    for (const name of ['Muscles', 'Arteries', 'Veins', 'Nerves']) await page.getByRole('button', { name, exact: true }).click()
    await rest(page, 2500)
    await page.getByPlaceholder('Search structures…').fill('clavicle')
    await page.getByRole('button', { name: new RegExp('^' + ('clavicle'), 'i') }).first().click()
    await rest(page, 1800)
    await page.evaluate(({ pad, id }) => {
      const w = window as any
      return w.__avView.focus(w.__filesOfId(id), 'anterior', false, pad)
    }, { pad: 1.7, id: 'artery.axillary_artery' })
    await rest(page, 1500)
    await feature('explore')
  }

  await app.close()
})
