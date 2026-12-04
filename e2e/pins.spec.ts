import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { launch, waitFor3D, SHOTS } from './helpers'

/**
 * Every lesson's pin-labelling round: each pin must mark its structure unmistakably. Checked from the
 * outside, independently of the layout code: rays through a ring of screen points around each marked
 * point must all land on that structure (badge-on-structure pins: the whole badge plus a margin; leader-line
 * pins: the end dot plus a margin), badges must not overlap each other, other pins' marks or the interface.
 */
/**
 * Lessons whose structures are all too thin to mark unmistakably from any one view (fine nerve branches in a
 * dense bundle): their pin round says so and is skipped rather than showing ambiguous pins.
 */
const NO_PIN_ROUND = new Set<string>(['ul.plexus_collateral', 'll.lumbar_plexus', 'll.sacral_plexus', 'll.leg_nerves', 'neuro.spinal_nerves'])

test('every lesson: pins sit unmistakably on their structures', async () => {
  test.setTimeout(1_800_000)
  const { app, page, errors } = await launch()
  await page.getByTestId('nav-lessons').click()
  const ids: string[] = await page.evaluate(() => (window as any).__lessonIds())
  const only = process.env.PIN_LESSONS?.split(',')
  const dir = path.join(SHOTS, 'pins')
  fs.mkdirSync(dir, { recursive: true })
  const problems: string[] = []
  const report: string[] = []
  for (const id of ids.filter((x) => !only || only.includes(x))) {
    // lessons of fewer than 3 structures offer no pin round (GuidedLesson)
    if ((await page.evaluate((x) => (window as any).__lessonSize(x), id)) < 3) continue
    await page.evaluate(() => ((window as any).__pinLayout = null))
    await page.evaluate((x) => (window as any).__openPins(x), id)
    await waitFor3D(page)
    const laid = await page
      .waitForFunction(() => !!(window as any).__pinLayout, null, { timeout: 30000, polling: 250 })
      .then(() => true, () => false)
    if (!laid) {
      problems.push(`${id}: the pin round never laid out its pins`)
      await page.screenshot({ path: path.join(dir, `${id}-NO-LAYOUT.png`) })
      await page.getByRole('button', { name: '← Exit' }).click().catch(() => {})
      continue
    }
    await page.waitForTimeout(600)
    const r = await page.evaluate(() => {
      const w = window as any
      const { spots, view, avoid } = w.__pinLayout
      const THREE = w.__av.THREE
      const cam = w.__av.camera
      const canvas = document.querySelector('canvas') as HTMLCanvasElement
      const box = canvas.getBoundingClientRect()
      let root = [...w.__av.registry.values()][0]
      while (root.parent) root = root.parent
      const blockers: any[] = []
      root.traverse((o: any) => { if (o.isMesh && o.visible && o.userData.pickable) blockers.push(o) })
      const ray = new THREE.Raycaster()
      const hitFile = (x: number, y: number) => {
        ray.setFromCamera(new THREE.Vector2((x / box.width) * 2 - 1, -(y / box.height) * 2 + 1), cam)
        return ray.intersectObjects(blockers, false)[0]?.object.userData.file as string | undefined
      }
      const out: string[] = []
      const shown = (spots as any[]).map((s) => {
        const c = new THREE.Vector3(...s.pos).project(cam)
        const x = ((c.x + 1) / 2) * box.width
        const y = ((1 - c.y) / 2) * box.height
        return { ...s, x, y, bx: x + s.badge[0], by: y + s.badge[1], files: new Set(w.__filesOfId(s.id)) }
      })
      for (const s of shown) {
        const onTarget = s.badge[0] === 0 && s.badge[1] === 0
        const ring = onTarget ? 17 : 7 // leader dots: 3 px of the structure shows all round the 4 px dot
        let miss = 0
        for (let k = 0; k < 24; k++) for (const rr of [ring / 2, ring]) {
          const f = hitFile(s.x + rr * Math.cos((k * Math.PI) / 12), s.y + rr * Math.sin((k * Math.PI) / 12))
          if (!f || !s.files.has(f)) miss++
        }
        if (!s.files.has(hitFile(s.x, s.y))) miss++
        if (miss) out.push(`${s.id}: ${miss} of 49 points around the mark are not on it`)
        for (const rect of avoid as any[])
          if (s.bx > rect.x - 13 && s.bx < rect.x + rect.w + 13 && s.by > rect.y - 13 && s.by < rect.y + rect.h + 13) out.push(`${s.id}: badge under the interface`)
        if (s.bx < 13 || s.by < 13 || s.bx > box.width - 13 || s.by > box.height - 13) out.push(`${s.id}: badge off screen`)
      }
      for (let i = 0; i < shown.length; i++)
        for (let j = 0; j < shown.length; j++) {
          if (i === j) continue
          const a = shown[i]
          const b = shown[j]
          if (j > i && Math.hypot(a.bx - b.bx, a.by - b.by) < 30) out.push(`${a.id} / ${b.id}: badges overlap`)
          if (Math.hypot(a.bx - b.x, a.by - b.y) < 20) out.push(`${a.id}: badge covers ${b.id}'s mark`)
        }
      const words = [...document.querySelectorAll('.wordbank .word')].length
      const domPins = document.querySelectorAll('.pin .dot').length
      return { view, n: shown.length, leaders: shown.filter((s) => s.badge[0] || s.badge[1]).length, out, words, domPins, clear: shown.map((s) => s.clearance) }
    })
    report.push(`${id}: ${r.n} pins (${r.leaders} with leader line), view ${r.view}, clearance ${r.clear.join('/')}`)
    for (const p of r.out) problems.push(`${id}: ${p}`)
    if (r.n < 2 && !NO_PIN_ROUND.has(id)) problems.push(`${id}: only ${r.n} structure(s) could be pinned, so the lesson has no pin round`)
    if (r.n >= 2 && NO_PIN_ROUND.has(id)) problems.push(`${id}: now has a pin round: remove it from NO_PIN_ROUND`)
    else if (r.n >= 2 && (r.words !== r.n || r.domPins !== r.n)) problems.push(`${id}: ${r.n} pins but ${r.domPins} shown and ${r.words} names`)
    await page.screenshot({ path: path.join(dir, `${id}.png`) })
    await page.getByRole('button', { name: '← Exit' }).click()
  }
  fs.writeFileSync(path.join(dir, 'report.txt'), report.join('\n') + '\n\nPROBLEMS\n' + problems.join('\n') + '\n')
  console.log(report.join('\n'))
  console.log(problems.length ? 'PROBLEMS:\n' + problems.join('\n') : 'no problems')
  expect(problems).toEqual([])
  expect(errors.filter((e) => !/DevTools|Autofill/.test(e))).toEqual([])
  await app.close()
})
