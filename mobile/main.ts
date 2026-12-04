// Entry point for the iPhone build. On iPhone and iPad it only runs as a Home Screen app (install.ts); in the
// browser it shows how to add it. Order matters: the bridge must exist before the app loads progress, and the
// phone styles must come after the app's styles.
import './install.css'
import { isStandalone, shouldRunApp, showInstallScreen } from './install'

if (shouldRunApp()) void startApp()
else showInstallScreen()

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => undefined)
}

async function startApp(): Promise<void> {
  await import('./anatomy-web')
  await import('../src/renderer/src/main.tsx')
  await import('./mobile.css') // after the app's own styles, which it overrides
  const { flushProgress } = await import('../src/renderer/src/state/store')

  // iOS rarely fires beforeunload: save as soon as the app is backgrounded or closed.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushProgress()
  })
  window.addEventListener('pagehide', () => flushProgress())

  // Home Screen app: iOS makes 100dvh (and innerHeight) shorter than the screen by the status bar height,
  // so the tab bar floats above the bottom edge. There is no browser chrome in standalone mode, so the
  // screen's own height for the current orientation is the true app height.
  if (isStandalone()) {
    const fitHeight = (): void => {
      const portrait = window.innerHeight >= window.innerWidth
      const screenH = portrait ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height)
      document.documentElement.style.setProperty('--app-h', `${Math.max(screenH, window.innerHeight)}px`)
    }
    fitHeight()
    window.addEventListener('resize', fitHeight)
    window.addEventListener('orientationchange', () => setTimeout(fitHeight, 300))
  }

  // Explore on a phone: when a structure is tapped, scroll the panel up to its details card (mobile.css puts it first).
  new MutationObserver((records) => {
    for (const r of records) {
      for (const n of r.addedNodes) {
        if (n instanceof HTMLElement && n.matches('.side > .card.col')) n.parentElement?.scrollTo({ top: 0, behavior: 'smooth' })
      }
    }
  }).observe(document.getElementById('root')!, { childList: true, subtree: true })
}
