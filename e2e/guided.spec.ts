import { test, expect, type Page } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { launch, SHOTS, clickFiles } from './helpers'

async function playLesson(page: Page, prefix: string) {
  await page.waitForSelector('[data-testid="lesson-next"]', { timeout: 120000 })
  const shot = new Set<string>()
  const snap = async (kind: string) => {
    if (shot.has(kind)) return
    shot.add(kind)
    await page.waitForTimeout(1300)
    await page.screenshot({ path: path.join(SHOTS, `${prefix}-${kind}.png`) })
  }
  for (let guard = 0; guard < 120; guard++) {
    const st = await page.evaluate(() => (window as any).__lessonStep?.())
    if (!st) { await page.waitForTimeout(200); continue }
    if (st.kind === 'summary') break
    if (st.kind === 'check') {
      if (st.type === 'find') {
        // the lesson's side, which the camera frames (the other side can sit at the edge of the view)
        const files = await page.evaluate(() => (window as any).__lessonTargetFiles())
        await snap('check-find')
        for (let attempt = 0; attempt < 4; attempt++) {
          await page.waitForTimeout(900) // let the camera finish gliding
          await clickFiles(page, files)
          if (await page.locator('.lesson-card .feedback').count()) break
        }
      } else if (st.type === 'name') {
        const name = await page.evaluate((id) => (window as any).__fmaNameOf(id), st.id)
        await page.getByPlaceholder('Type the name…').fill(name)
        await snap('check-name')
        await page.getByRole('button', { name: 'Check' }).click()
      } else {
        const label = await page.evaluate(() => (window as any).__mcAnswer())
        await snap('check-' + st.type)
        // Pick the exact answer: one option can contain another (e.g. "Lower subscapular nerve" inside "Upper and lower subscapular nerves").
        const options = page.locator('.lesson-card button.mc')
        const texts = (await options.allTextContents()).map((t) => t.trim())
        let pick = texts.indexOf(label.trim())
        if (pick < 0) pick = texts.findIndex((t) => t.startsWith(label.slice(0, 40)))
        if (pick < 0) pick = texts.findIndex((t) => t.includes(label.slice(0, 40)))
        await options.nth(Math.max(0, pick)).click()
      }
    } else if (st.kind === 'dissect') {
      if (!st.target) { await page.waitForTimeout(300); continue }
      const name = await page.evaluate((id) => (window as any).__fmaNameOf(id), st.target)
      await snap('dissect')
      await page.getByPlaceholder('Type the name…').fill(name)
      await page.getByRole('button', { name: 'Check' }).click()
    } else {
      await snap(st.kind)
    }
    const fb = page.locator('.lesson-card .feedback.bad')
    if (await fb.count()) {
      console.log('WRONG', st.kind, st.type ?? '', st.id ?? st.target, '→', await fb.textContent())
      await page.screenshot({ path: path.join(SHOTS, `${prefix}-WRONG-${st.id ?? st.target}.png`) })
    }
    const next = page.getByTestId('lesson-next')
    await expect(next, `stuck on ${JSON.stringify(st)}`).toBeEnabled({ timeout: 15000 })
    await next.click()
    await page.waitForTimeout(st.kind === 'dissect' ? 900 : 250)
  }
  await page.waitForTimeout(800)
  await page.screenshot({ path: path.join(SHOTS, `${prefix}-summary.png`) })
  return (await page.locator('.lesson-card h2').textContent()) ?? ''
}

test('guided muscle lesson: build-up, checks, contrast, dissection → completed', async () => {
  test.setTimeout(600000) // 10 muscles since the pectoral and shoulder lessons were combined (v1.3.0)
  const { app, page, userData, errors } = await launch()
  await page.getByTestId('nav-lessons').click()
  await page.getByTestId('category-muscles').locator('summary').click()
  await page.locator('.card', { hasText: 'Pectoral region, deltoid & rotator cuff' }).getByRole('button', { name: 'Start' }).click()
  const result = await playLesson(page, '40-shoulder')
  console.log('Shoulder lesson:', result)
  expect(result).toContain('100%')
  await page.waitForTimeout(1500)
  await app.close()
  const saved = JSON.parse(fs.readFileSync(path.join(userData, 'progress.json'), 'utf8'))
  expect(saved.lessons['ul.pectoral_shoulder']).toBeTruthy()
  expect(errors.filter((e) => !/DevTools|Autofill/.test(e))).toEqual([])
})

test('guided bone lesson: carpals with spatial narration', async () => {
  test.setTimeout(300000)
  const { app, page } = await launch()
  await page.getByTestId('nav-lessons').click()
  await page.getByTestId('category-bones').locator('summary').click()
  await page.locator('.card', { hasText: 'Carpal bones' }).getByRole('button', { name: 'Start' }).click()
  const result = await playLesson(page, '50-carpals')
  console.log('Carpals lesson:', result)
  expect(result).toContain('100%')
  await app.close()
})

test('guided nerve lesson (Z-Anatomy): terminal branches of the brachial plexus', async () => {
  test.setTimeout(300000)
  const { app, page, errors } = await launch()
  await page.getByTestId('nav-lessons').click()
  await page.getByTestId('category-nerves').locator('summary').click()
  await page.locator('.card', { hasText: 'Terminal branches of the brachial plexus' }).getByRole('button', { name: 'Start' }).click()
  const result = await playLesson(page, '60-brachial-terminal')
  console.log('Brachial plexus lesson:', result)
  expect(result).toContain('100%')
  await app.close()
  expect(errors.filter((e) => !/DevTools|Autofill/.test(e))).toEqual([])
})
