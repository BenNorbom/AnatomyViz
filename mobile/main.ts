// Entry point for the iPhone build. Order matters: the bridge must exist before the app loads progress.
import './anatomy-web'
import '../src/renderer/src/main.tsx'
import './mobile.css'
import { flushProgress } from '../src/renderer/src/state/store'

// iOS rarely fires beforeunload: save as soon as the app is backgrounded or closed.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flushProgress()
})
window.addEventListener('pagehide', () => flushProgress())

// Explore on a phone: when a structure is tapped, scroll the panel up to its details card (mobile.css puts it first).
new MutationObserver((records) => {
  for (const r of records) {
    for (const n of r.addedNodes) {
      if (n instanceof HTMLElement && n.matches('.side > .card.col')) n.parentElement?.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }
}).observe(document.getElementById('root')!, { childList: true, subtree: true })

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => undefined)
}
