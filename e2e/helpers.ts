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

/** Click a structure (by mesh files) on the 3D canvas at a point that is actually visible. */
export async function clickFiles(page: Page, files: string[]) {
  // Wait for the camera to come to rest: no active CameraControls transition and the same position for
  // 3 checks in a row. (A single 200 ms comparison could pass before a new glide had even started, so the
  // click point was computed for the old view; that made the carpals test flaky.)
  await page.waitForFunction(
    async () => {
      const w = window as any
      const cam = w.__av?.camera
      if (!cam) return false
      const ctl = w.__avView?.controls?.current
      let last = cam.position.toArray().join()
      for (let i = 0; i < 3; i++) {
        await new Promise((r) => setTimeout(r, 150))
        const now = cam.position.toArray().join()
        if (now !== last || ctl?.active) return false
        last = now
      }
      return true
    },
    null,
    { timeout: 10000, polling: 100 }
  ).catch(() => {})
  const pt = await page.evaluate(async (files: string[]) => {
    const w = window as any
    const THREE = w.__av.THREE
    const cam = w.__av.camera
    const big = files.slice().sort((a, b) => w.__av.registry.get(b).geometry.getAttribute('position').count - w.__av.registry.get(a).geometry.getAttribute('position').count)
    // Test against every pickable mesh in the scene, exactly like the app's click handler (a structure
    // can have more meshes than the debug registry lists).
    let root = [...w.__av.registry.values()][0]
    while (root.parent) root = root.parent
    const blockers: any[] = []
    root.traverse((o: any) => { if (o.isMesh && o.visible && o.userData.pickable) blockers.push(o) })
    const fileSet = new Set(files)
    const ray = new THREE.Raycaster()
    /** A point well inside the target's silhouette in the current view: the click pixel and 4 neighbours
     *  (±4 px, relaxed to ±2, ±1 and 0 for thin structures) must all raycast to a target mesh. An edge point can land on an overlapping neighbour
     *  (e.g. the pisiform in front of the triquetrum). */
    const inner = () => {
      cam.updateMatrixWorld()
      const r0 = (document.querySelector('canvas') as HTMLCanvasElement).getBoundingClientRect()
      const hits = (px: number, py: number) => {
        ray.setFromCamera(new THREE.Vector2(((px - r0.left) / r0.width) * 2 - 1, -((py - r0.top) / r0.height) * 2 + 1), cam)
        const h = ray.intersectObjects(blockers, false)[0]
        return !!h && fileSet.has(h.object.userData.file)
      }
      // thin structures (nerves are ~2 px wide) cannot satisfy a wide margin: relax it step by step
      // (whole pixels: the mouse event lands on one, and a sub-pixel point at a 2 px nerve's outline can round
      // off the nerve, where the app snaps to the nearest thin structure: a neighbouring nerve)
      for (const m of [4, 2, 1, 0]) {
        for (const f of big.slice(0, 3)) {
          const mesh = w.__av.registry.get(f)
          const pos = mesh.geometry.getAttribute('position')
          mesh.updateWorldMatrix(true, false)
          const step = Math.max(1, Math.floor(pos.count / 400))
          for (let i = 0; i < pos.count; i += step) {
            const c = new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(mesh.matrixWorld).project(cam)
            if (Math.abs(c.x) > 0.95 || Math.abs(c.y) > 0.95 || c.z > 1) continue
            const x = Math.round(r0.left + ((c.x + 1) / 2) * r0.width)
            const y = Math.round(r0.top + ((1 - c.y) / 2) * r0.height)
            if ([[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]].every(([dx, dy]) => hits(x + dx, y + dy))) return { x, y, cam: cam.position.toArray().join() }
          }
        }
      }
      return null
    }
    const here = inner()
    if (here) return here
    // too hidden from here (a learner would rotate): try the standard views
    for (const v of ['anterior', 'posterior', 'left', 'right', 'superior', 'inferior']) {
      await w.__avView.focus([big[0]], v, false, 2.2)
      w.__avView.controls.current.update(0)
      const p = inner()
      if (p) return p
    }
    return null
  }, files)
  if (pt) {
    await page.waitForTimeout(150)
    // the camera moved after the point was computed (a glide started late): let the caller retry
    if ((await page.evaluate(() => (window as any).__av?.camera.position.toArray().join())) !== pt.cam) return null
    await page.mouse.click(pt.x, pt.y)
  }
  return pt
}
