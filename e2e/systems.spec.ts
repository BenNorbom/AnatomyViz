import { test, expect, type Page } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { launch, waitFor3D, SHOTS } from './helpers'
import { SYSTEMS } from '../src/shared/systems'

const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/renderer/src/data/manifest.json'), 'utf8'))
const files = (id: string) => {
  const m = manifest.structures[id].meshes
  return [...m.left, ...m.right, ...m.mid]
}

/** world-space centre of a structure's loaded meshes (throws if not loaded) */
async function centre(page: Page, id: string): Promise<[number, number, number]> {
  return page.evaluate((fs: string[]) => {
    const av = (window as any).__av
    const box = new av.THREE.Box3()
    for (const f of fs) {
      const o = av.registry.get(f)
      if (!o) throw new Error('not loaded: ' + f)
      o.updateWorldMatrix(true, false)
      box.expandByObject(o)
    }
    const c = box.getCenter(new av.THREE.Vector3())
    return [c.x, c.y, c.z] as [number, number, number]
  }, files(id))
}

const chip = (page: Page, label: string) => page.getByRole('button', { name: label, exact: true })

test('every body system loads on demand, renders in the right place, without errors', async () => {
  const { app, page, errors } = await launch()
  await page.getByTestId('nav-explore').click()
  await waitFor3D(page)
  // turn on every lazy system
  for (const { label } of SYSTEMS.filter((x) => !x.eager)) {
    const b = chip(page, label)
    if (!/active/.test((await b.getAttribute('class')) ?? '')) await b.click()
  }
  await waitFor3D(page)
  // muscles off so viscera and vessels are visible
  await chip(page, 'Muscles').click()
  await page.getByRole('button', { name: 'Reset view' }).click()
  await page.waitForTimeout(1500)
  await page.screenshot({ path: path.join(SHOTS, '20-systems-anterior.png') })

  // patient's right is -x in model space (checked by the pipeline); re-check in the running app
  const liver = await centre(page, 'organ.liver')
  const spleen = await centre(page, 'organ.spleen')
  const aorta = await centre(page, 'artery.abdominal_aorta')
  const ivc = await centre(page, 'vein.inferior_vena_cava')
  const heart = await centre(page, 'organ.ventricle')
  const cerebellum = await centre(page, 'cns.cerebellum')
  expect(liver[0]).toBeLessThan(spleen[0])
  expect(ivc[0]).toBeLessThan(aorta[0])
  expect(heart[0]).toBeGreaterThan(liver[0])
  expect(cerebellum[1]).toBeGreaterThan(heart[1])

  // and on screen, in anterior view, the patient's right (liver) is on the viewer's left
  const sx = await page.evaluate((ps: number[][]) => {
    const av = (window as any).__av
    return ps.map((p) => new av.THREE.Vector3(...p).project(av.camera).x)
  }, [liver, spleen])
  expect(sx[0]).toBeLessThan(sx[1])

  // search and focus a few new structures for visual review
  for (const [q, shot] of [
    ['liver', '21-liver'],
    ['arch of aorta', '22-aortic-arch'],
    ['cerebellum', '23-cerebellum'],
    ['upper lobe of right lung', '24-right-upper-lobe'],
    // nerves from Z-Anatomy (v1.3)
    ['median nerve', '25-median-nerve'],
    ['sciatic nerve', '26-sciatic-nerve'],
    ['superior trunk of brachial plexus', '27-brachial-plexus']
  ]) {
    await page.getByPlaceholder('Search structures…').fill(q)
    await page.getByRole('button', { name: new RegExp(q, 'i') }).first().click()
    await page.waitForTimeout(1500)
    await page.screenshot({ path: path.join(SHOTS, shot + '.png') })
    // the cerebellum is inside the skull: no view shows it, so everything else goes see-through
    if (q === 'cerebellum') await expect(page.getByText('is enclosed by other structures')).toBeVisible()
  }
  expect(errors.filter((e) => !/DevTools|Autofill/.test(e))).toEqual([])
  await app.close()
})
