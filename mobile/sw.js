// Offline support for the Prosect Home Screen app.
// The cache names keep the old name (anatomyviz-) so this worker also deletes the caches of the app's old address.
// Pages: network first, so a new version arrives on the next launch with a connection; cached copy offline.
// Scripts, styles, icons and 3D models: cached on first use (models are large, so they download once).
// Only this app's own scope is handled; the wallpaper app under ./wallpaper/ has its own worker.
// __CACHE_REV__ is replaced at build time (mobile/vite.config.ts) with the app version + a hash of the
// model files, so a new release gets a fresh cache and the old models are deleted on activate.
const CACHE = 'anatomyviz-app-__CACHE_REV__'
const SCOPE = new URL('./', self.location).pathname

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './manifest.webmanifest', './icon-180.png'])).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('anatomyviz-app-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== location.origin) return
  if (url.pathname.startsWith(SCOPE + 'wallpaper/')) return

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put('./', copy))
          return res
        })
        .catch(() => caches.match('./'))
    )
    return
  }

  e.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone()
            caches.open(CACHE).then((c) => c.put(req, copy))
          }
          return res
        })
    )
  )
})
