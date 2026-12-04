// On iPhone and iPad, Prosect is a Home Screen app: opened in Safari (or another browser) it shows how to add it
// to the Home Screen instead of running in the browser. Exceptions that must work in the browser:
//  - password-reset links from email (they open in Safari, where the new password is chosen);
//  - "open here once": study saved only in this browser's storage, which a Home Screen app can't read (iOS keeps
//    their storage separate), can be synced to the account first.

const ONCE_KEY = 'prosect.browserOnce'
const PROGRESS_KEY = 'anatomyviz.progress' // the phone build's saved progress (see anatomy-web.ts)

export const isIOS = (): boolean => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

export const isStandalone = (): boolean =>
  (navigator as Navigator & { standalone?: boolean }).standalone === true || window.matchMedia('(display-mode: standalone)').matches

function emailLink(): 'recovery' | 'confirmed' | 'error' | null {
  const p = new URLSearchParams(location.hash.slice(1))
  if (p.get('error') || p.get('error_code')) return 'error'
  if (!p.get('access_token')) return null
  return p.get('type') === 'recovery' ? 'recovery' : 'confirmed'
}

/** Study saved in this browser (lessons done or structures reviewed). */
function browserHasStudy(): boolean {
  try {
    const p = JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? 'null')
    return !!p && (Object.keys(p.lessons ?? {}).length > 0 || Object.keys(p.items ?? {}).length > 0)
  } catch {
    return false
  }
}

/** True when the app should run here; false when this page should show how to install it. */
export function shouldRunApp(): boolean {
  if (!isIOS() || isStandalone()) return true
  const link = emailLink()
  if (link === 'recovery' || link === 'error') return true
  try {
    if (sessionStorage.getItem(ONCE_KEY)) return true
  } catch {
    /* storage blocked */
  }
  return false
}

const SHARE_ICON = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-label="Share"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>`
const ADD_ICON = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-label="Add"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>`

export function showInstallScreen(): void {
  const root = document.getElementById('root')!
  const safari = !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(navigator.userAgent)
  const ipad = /iPad/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent)
  const where = safari ? (ipad ? 'at the top right of Safari' : 'at the bottom of Safari') : 'in the address bar'
  const confirmed = emailLink() === 'confirmed'
  const study = browserHasStudy()
  root.innerHTML = `
    <main class="install" data-testid="install-screen">
      <img class="install-icon" src="./icon-180.png" alt="" width="88" height="88" />
      <h1>Add Prosect to your Home&nbsp;Screen</h1>
      <p class="install-lead">Prosect runs as an app from your Home Screen: full screen, with its own icon, and it works offline.</p>
      ${confirmed ? '<p class="install-note good">Your email address is confirmed. Add Prosect to your Home Screen, open it there and sign in.</p>' : ''}
      <ol class="install-steps">
        <li><span class="install-n">1</span><span>Tap the Share button <span class="install-glyph">${SHARE_ICON}</span> ${where}.</span></li>
        <li><span class="install-n">2</span><span>Scroll down and tap <b>Add to Home Screen</b> <span class="install-glyph">${ADD_ICON}</span>.</span></li>
        <li><span class="install-n">3</span><span>If you see <b>Open as Web App</b>, leave it on. Tap <b>Add</b>.</span></li>
        <li><span class="install-n">4</span><span>Open <b>Prosect</b> from your Home Screen and sign in, or create a free account.</span></li>
      </ol>
      ${
        study
          ? `<div class="install-note">
               <p>This browser has study saved on it, which the Home Screen app can’t see. Open Prosect here once and sign in to save it to your account first.</p>
               <button type="button" id="install-once">Open here once</button>
             </div>`
          : ''
      }
    </main>`
  root.querySelector('#install-once')?.addEventListener('click', () => {
    try {
      sessionStorage.setItem(ONCE_KEY, '1')
    } catch {
      /* storage blocked */
    }
    location.reload()
  })
}
