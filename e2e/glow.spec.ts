import { test, expect, type Page } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { launch, waitFor3D, SHOTS } from './helpers'

/** Wait until the camera has stopped moving (same position for 3 checks, no active transition). */
async function cameraAtRest(page: Page) {
  await page
    .waitForFunction(
      async () => {
        const w = window as any
        const cam = w.__av?.camera
        const ctl = w.__avView?.controls?.current
        if (!cam) return false
        let last = cam.position.toArray().join()
        for (let i = 0; i < 3; i++) {
          await new Promise((r) => setTimeout(r, 120))
          const now = cam.position.toArray().join()
          if (now !== last || ctl?.active) return false
          last = now
        }
        return true
      },
      null,
      { timeout: 10000, polling: 100 }
    )
    .catch(() => {})
}

/**
 * Every lesson, every step that shows a structure: the structure being taught or asked about must be
 * lit (fading in when introduced, glowing in "name it" checks), on screen, and actually visible.
 * "Find it" checks must show the target in its normal colour (it is what the learner has to find).
 */
test('every lesson: the structure being taught glows and can be seen', async () => {
  test.setTimeout(7_200_000) // about an hour for all 76 lessons; slower when the machine is busy
  const { app, page, errors } = await launch()
  await page.getByTestId('nav-lessons').click()
  const ids: string[] = await page.evaluate(() => (window as any).__lessonIds())
  const only = process.env.GLOW_LESSONS?.split(',')
  const dir = path.join(SHOTS, 'glow')
  fs.mkdirSync(dir, { recursive: true })
  const problems: string[] = []
  for (const id of ids.filter((x) => !only || only.includes(x))) {
    await page.evaluate((x) => (window as any).__openLesson(x), id)
    await waitFor3D(page)
    await page.waitForFunction(() => (window as any).__lessonSteps?.(), null, { timeout: 60000, polling: 250 })
    const steps: any[] = await page.evaluate(() => (window as any).__lessonSteps())
    let shot = 0
    for (let i = 0; i < steps.length; i++) {
      const s = steps[i]
      if (s.kind !== 'introduce' && s.kind !== 'check') continue
      await page.evaluate((k) => (window as any).__lessonGo(k), i)
      await page.waitForTimeout(150)
      await cameraAtRest(page)
      // steps that show one structure make whatever covers it see-through once the camera has arrived
      if (s.kind === 'introduce' || s.type !== 'find')
        await page.waitForFunction((k) => (window as any).__lessonSee?.().see === k, i, { timeout: 8000, polling: 100 }).catch(() => {})
      await page.waitForTimeout(100)
      const r = await page.evaluate((step) => {
        const w = window as any
        const THREE = w.__av.THREE
        const cam = w.__av.camera
        const files: string[] = w.__lessonTargetFiles()
        const canvas = document.querySelector('canvas') as HTMLCanvasElement
        const box = canvas.getBoundingClientRect()
        const out: string[] = []
        if (!files.length) return { out: ['no meshes for the target'], seen: 0 }
        const want = step.kind === 'introduce' ? ['enter', 'pulse'] : step.type === 'find' ? ['normal'] : ['pulse']
        for (const f of files) {
          const m = w.__av.registry.get(f)
          if (!m) out.push(`${f} not loaded`)
          else if (!m.visible) out.push(`${f} hidden`)
          else if (!want.includes(m.userData.mode)) out.push(`${f} is "${m.userData.mode}", expected ${want.join(' or ')}`)
        }
        // on screen and visible: rays through a grid over the target's projected bounds
        let root = w.__av.registry.get(files[0])
        while (root.parent) root = root.parent
        const blockers: any[] = []
        root.traverse((o: any) => { if (o.isMesh && o.visible && o.userData.pickable) blockers.push(o) })
        const bb = new THREE.Box3()
        for (const f of files) bb.expandByObject(w.__av.registry.get(f))
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
        for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) {
          const c = new THREE.Vector3(x, y, z).project(cam)
          const px = ((c.x + 1) / 2) * box.width
          const py = ((1 - c.y) / 2) * box.height
          x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py)
        }
        x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(box.width, x1); y1 = Math.min(box.height, y1)
        const set = new Set(files)
        const ray = new THREE.Raycaster()
        let seen = 0
        if (x1 > x0 && y1 > y0)
          for (let a = 0; a < 30; a++) for (let b = 0; b < 30; b++) {
            const px = x0 + ((a + 0.5) / 30) * (x1 - x0)
            const py = y0 + ((b + 0.5) / 30) * (y1 - y0)
            ray.setFromCamera(new THREE.Vector2((px / box.width) * 2 - 1, -(py / box.height) * 2 + 1), cam)
            const hit = ray.intersectObjects(blockers, false)[0]
            if (hit && set.has(hit.object.userData.file)) seen++
          }
        const area = Math.max(0, x1 - x0) * Math.max(0, y1 - y0)
        // nerves are thin cylinders: seen along their whole length they cover little area yet are plain to see
        const minArea = step.id.startsWith('nerve.') ? 90 : 150
        // a short segment overlapped by the other five divisions from every standard view: in view and clickable
        const partlyOverlapped = step.type === 'find' && step.id === 'nerve.anterior_division_of_superior_trunk_of_brachial_plexus'
        if (seen === 0) out.push('not visible on screen')
        else if (!partlyOverlapped && area * (seen / 900) < minArea) out.push(`only ~${Math.round(area * (seen / 900))} px² visible`)
        return { out, seen }
      }, s)
      for (const p of r.out) {
        const line = `${id} step ${i + 1} (${s.kind}${s.type ? ' ' + s.type : ''} ${s.id}): ${p}`
        problems.push(line)
        console.log('PROBLEM ' + line) // printed as found, so a run that times out still shows them
      }
      if (r.out.length || (s.kind === 'introduce' && shot < 2)) {
        await page.screenshot({ path: path.join(dir, `${id}-${i + 1}${r.out.length ? '-PROBLEM' : ''}.png`) })
        shot++
      }
    }
    await page.getByRole('button', { name: '← Lessons' }).click()
  }
  fs.writeFileSync(path.join(dir, 'problems.txt'), problems.join('\n') + '\n')
  console.log(problems.length ? 'PROBLEMS:\n' + problems.join('\n') : 'no problems')
  expect(problems).toEqual([])
  expect(errors.filter((e) => !/DevTools|Autofill/.test(e))).toEqual([])
  await app.close()
})
