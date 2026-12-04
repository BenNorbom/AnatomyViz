import { test, expect, type Page } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { launch, SHOTS, clickFiles } from './helpers'

/** Meshes currently coloured as a right (green) or wrong (red) answer. */
const answerColours = (page: Page) =>
  page.evaluate(() => {
    const w = window as any
    const out = { good: [] as string[], bad: [] as string[] }
    for (const [file, mesh] of w.__av.registry as Map<string, any>) {
      if (!mesh.visible) continue
      const hex = mesh.material.color.getHexString()
      if (hex === '3ecf8e') out.good.push(file)
      if (hex === 'ff6b6b') out.bad.push(file)
    }
    return out
  })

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
        // the answer is coloured on THIS question's structure (a stale style function once coloured the
        // previous question's answer instead)
        if (await page.locator('.lesson-card .feedback.good').count()) {
          await page.waitForTimeout(300)
          const target = await page.evaluate((id) => (window as any).__filesOfId(id), st.id)
          const { good } = await answerColours(page)
          expect(good.length, `find ${st.id}: nothing green`).toBeGreaterThan(0)
          expect(good.every((f: string) => target.includes(f)), `find ${st.id}: green on ${good.join(', ')}`).toBe(true)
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

test('find checks: a right answer turns green; a wrong click turns red with the right structure green', async () => {
  test.setTimeout(300000)
  const { app, page } = await launch()
  await page.getByTestId('nav-lessons').click()
  await page.evaluate(() => (window as any).__openLesson('ul.arm_forearm_bones'))
  await page.waitForFunction(() => (window as any).__lessonSteps?.(), null, { timeout: 120000, polling: 250 })
  const steps: any[] = await page.evaluate(() => (window as any).__lessonSteps())
  const finds = steps.map((s, i) => ({ ...s, i })).filter((s) => s.kind === 'check' && s.type === 'find')
  expect(finds.length).toBeGreaterThan(1)
  const [first, second] = finds
  // a structure introduced before the first find check that is not its answer: click it on purpose
  const wrong = steps.slice(0, first.i).find((s) => s.kind === 'introduce' && s.id !== first.id)!.id
  await page.evaluate((i) => (window as any).__lessonGo(i), first.i)
  await page.waitForTimeout(2500)
  const wrongFiles = await page.evaluate((id) => (window as any).__filesOfId(id), wrong)
  for (let a = 0; a < 4 && !(await page.locator('.lesson-card .feedback').count()); a++) {
    await page.waitForTimeout(900)
    await clickFiles(page, wrongFiles)
  }
  await expect(page.locator('.lesson-card .feedback.bad')).toBeVisible()
  await page.waitForTimeout(300)
  const target1 = await page.evaluate((id) => (window as any).__filesOfId(id), first.id)
  let c = await answerColours(page)
  expect(c.bad.length, 'the wrongly clicked structure is red').toBeGreaterThan(0)
  expect(c.bad.every((f: string) => wrongFiles.includes(f))).toBe(true)
  expect(c.good.length, 'the right structure is green').toBeGreaterThan(0)
  expect(c.good.every((f: string) => target1.includes(f))).toBe(true)

  // the next find check, answered right: only its own structure is green, nothing left over from before
  await page.evaluate((i) => (window as any).__lessonGo(i), second.i)
  await page.waitForTimeout(2500)
  c = await answerColours(page)
  expect(c.good.concat(c.bad), 'no colours carried over to the next question').toEqual([])
  const files2 = await page.evaluate(() => (window as any).__lessonTargetFiles())
  for (let a = 0; a < 4 && !(await page.locator('.lesson-card .feedback').count()); a++) {
    await page.waitForTimeout(900)
    await clickFiles(page, files2)
  }
  await expect(page.locator('.lesson-card .feedback.good')).toBeVisible()
  await page.waitForTimeout(300)
  const target2 = await page.evaluate((id) => (window as any).__filesOfId(id), second.id)
  c = await answerColours(page)
  expect(c.bad).toEqual([])
  expect(c.good.length).toBeGreaterThan(0)
  expect(c.good.every((f: string) => target2.includes(f))).toBe(true)
  await app.close()
})

test('dissection: the target glows; a wrong name shows the answer green and the named structure red; nothing carries over', async () => {
  test.setTimeout(300000)
  const { app, page } = await launch()
  await page.getByTestId('nav-lessons').click()
  await page.evaluate(() => (window as any).__openLesson('ul.arm_forearm_bones'))
  await page.waitForFunction(() => (window as any).__lessonSteps?.(), null, { timeout: 120000, polling: 250 })
  const steps: any[] = await page.evaluate(() => (window as any).__lessonSteps())
  const d = steps.findIndex((s) => s.kind === 'dissect')
  expect(d).toBeGreaterThan(0)
  await page.evaluate((i) => (window as any).__lessonGo(i), d)
  const modes = (files: string[]) =>
    page.evaluate((files) => files.map((f) => (window as any).__av.registry.get(f)?.userData.mode), files)
  const targetNow = async () => {
    await page.waitForFunction(() => (window as any).__lessonStep?.()?.target, null, { timeout: 15000 })
    await page.waitForTimeout(600)
    return (await page.evaluate(() => (window as any).__lessonStep().target)) as string
  }
  const t1 = await targetNow()
  const lessonIds: string[] = [...new Set(steps.filter((s) => s.kind === 'introduce').map((s) => s.id as string))]
  const filesOf = (id: string) => page.evaluate((id) => (window as any).__filesOfId(id) as string[], id)
  const glowing = (await modes(await filesOf(t1))).filter((m) => m === 'pulse').length
  expect(glowing, `dissection target ${t1} glows`).toBeGreaterThan(0)

  // name another structure of the lesson that is still in place
  const other = lessonIds.find((id) => id !== t1)!
  const otherName = await page.evaluate((id) => (window as any).__fmaNameOf(id), other)
  await page.getByPlaceholder('Type the name…').fill(otherName)
  await page.getByRole('button', { name: 'Check' }).click()
  await expect(page.locator('.lesson-card .feedback.bad')).toBeVisible()
  await page.waitForTimeout(300)
  const c = await answerColours(page)
  const t1All = await filesOf(t1)
  const otherAll = await filesOf(other)
  expect(c.good.length, 'the answer is green').toBeGreaterThan(0)
  expect(c.good.every((f: string) => t1All.includes(f))).toBe(true)
  expect(c.bad.every((f: string) => otherAll.includes(f))).toBe(true)

  // the next target: glowing, with no green or red left from the previous answer
  await page.getByTestId('lesson-next').click()
  const t2 = await targetNow()
  const left = await answerColours(page)
  expect(left.good.concat(left.bad), 'no colours carried over').toEqual([])
  const glowing2 = (await modes(await filesOf(t2))).filter((m) => m === 'pulse').length
  expect(glowing2, `next dissection target ${t2} glows`).toBeGreaterThan(0)
  await app.close()
})
