import { test } from '@playwright/test'
import { launch, waitFor3D } from './helpers'

// Measures frame rate while orbiting and the cost of a hover pick in Explore (everything visible).
test('perf probe', async () => {
  const { app, page } = await launch()
  await page.getByTestId('nav-explore').click()
  await waitFor3D(page)
  const r = await page.evaluate(async () => {
    const av = (window as any).__av
    const c = av.controls
    // orbit for 3 s, counting frames
    let frames = 0
    const times: number[] = []
    let last = performance.now()
    const t0 = last
    await new Promise<void>((res) => {
      const tick = () => {
        const now = performance.now()
        times.push(now - last)
        last = now
        frames++
        c.rotate(0.02, 0, false)
        if (now - t0 < 3000) requestAnimationFrame(tick)
        else res()
      }
      requestAnimationFrame(tick)
    })
    times.sort((a, b) => a - b)
    // hover-pick cost: raycast through the centre of the canvas against all meshes
    const T = av.THREE
    const ray = new T.Raycaster()
    const meshes = [...av.registry.values()]
    const p0 = performance.now()
    for (let i = 0; i < 20; i++) {
      ray.setFromCamera(new T.Vector2((i % 5) / 5 - 0.4, 0.1), av.camera)
      ray.intersectObjects(meshes, false)
    }
    const pick = (performance.now() - p0) / 20
    return { fps: Math.round(frames / 3), p95FrameMs: Math.round(times[Math.floor(times.length * 0.95)]), pickMs: +pick.toFixed(1), dpr: window.devicePixelRatio }
  })
  console.log('PERF', JSON.stringify(r))
  await app.close()
})
