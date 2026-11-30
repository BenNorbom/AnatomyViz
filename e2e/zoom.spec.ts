import { test, expect } from '@playwright/test'
import { launch, waitFor3D } from './helpers'

test('touchpad pinch and small scroll deltas zoom noticeably; mouse notch unchanged', async () => {
  const { app, page } = await launch()
  await page.getByTestId('nav-explore').click()
  await waitFor3D(page)
  const box = (await page.locator('canvas').first().boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  const dist = () => page.evaluate(() => (window as any).__av.controls._sphericalEnd.radius as number)
  const fire = (init: { deltaY: number; ctrlKey?: boolean }) =>
    page.evaluate((i: any) => document.querySelector('canvas')!.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, ...i })), init)
  const d0 = await dist()
  // a touchpad pinch-in: 10 small ctrlKey events (deltaY -5 each)
  for (let i = 0; i < 10; i++) await fire({ deltaY: -5, ctrlKey: true })
  const d1 = await dist()
  expect(d1 / d0).toBeLessThan(0.5)
  // two-finger scroll out: small deltas
  for (let i = 0; i < 10; i++) await fire({ deltaY: 8 })
  const d2 = await dist()
  expect(d2 / d1).toBeGreaterThan(1.8)
  // mouse notch: ~2.8x as before (zoom in first so we are not at the max-distance clamp)
  await fire({ deltaY: -200 })
  const d2b = await dist()
  await fire({ deltaY: 100 })
  const d3 = await dist()
  expect(d3 / d2b).toBeGreaterThan(2.5)
  expect(d3 / d2b).toBeLessThan(3.1)
  await app.close()
})
