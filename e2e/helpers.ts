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
  // wait for the camera to come to rest (a fixed sleep is not enough when the machine is busy)
  await page.waitForFunction(
    async () => {
      const cam = (window as any).__av?.camera
      if (!cam) return false
      const a = cam.position.toArray().join()
      await new Promise((r) => setTimeout(r, 200))
      return cam.position.toArray().join() === a
    },
    null,
    { timeout: 10000 }
  ).catch(() => {})
  const pt = await page.evaluate(async (files: string[]) => {
    const w = window as any
    const big = files.slice().sort((a, b) => w.__av.registry.get(b).geometry.getAttribute('position').count - w.__av.registry.get(a).geometry.getAttribute('position').count)
    for (const f of big.slice(0, 3)) {
      const a = w.__avView.anchors([f])[f]
      if (!a.visible) continue
      const c = new w.__av.THREE.Vector3(...a.pos).project(w.__av.camera)
      const r = (document.querySelector('canvas') as HTMLCanvasElement).getBoundingClientRect()
      return { x: r.left + ((c.x + 1) / 2) * r.width, y: r.top + ((1 - c.y) / 2) * r.height }
    }
    // not visible from here: try the standard views
    for (const v of ['anterior', 'posterior', 'left', 'right', 'superior', 'inferior']) {
      await w.__avView.focus([big[0]], v, false, 2.2)
      w.__avView.controls.current.update(0)
      w.__av.camera.updateMatrixWorld()
      const a = w.__avView.anchors([big[0]])[big[0]]
      if (!a.visible) continue
      const c = new w.__av.THREE.Vector3(...a.pos).project(w.__av.camera)
      const r = (document.querySelector('canvas') as HTMLCanvasElement).getBoundingClientRect()
      return { x: r.left + ((c.x + 1) / 2) * r.width, y: r.top + ((1 - c.y) / 2) * r.height }
    }
    return null
  }, files)
  if (pt) {
    await page.waitForTimeout(150)
    await page.mouse.click(pt.x, pt.y)
  }
  return pt
}
