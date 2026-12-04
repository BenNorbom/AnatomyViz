import { useEffect, useState } from 'react'
import type { UpdateStatus } from '../../../preload/index.d'
import { flushProgress } from '../state/store'

export function useUpdateStatus(): UpdateStatus {
  const [s, setS] = useState<UpdateStatus>({ state: 'idle' })
  useEffect(() => {
    if (!window.anatomy?.onUpdateStatus) return
    window.anatomy.getUpdateStatus().then(setS)
    return window.anatomy.onUpdateStatus(setS)
  }, [])
  return s
}

export async function installUpdate() {
  flushProgress() // make sure every answer is on disk before the app restarts
  await window.anatomy.installUpdate()
}

/** Small, non-blocking banner: only appears when an update is downloaded and ready. */
export function UpdateBanner() {
  const s = useUpdateStatus()
  const [dismissed, setDismissed] = useState(false)
  if ((s.state !== 'ready' && s.state !== 'manual') || dismissed) return null
  if (s.state === 'manual')
    return (
      <div className="update-banner" data-testid="update-banner">
        <span>
          Prosect <b>{s.version}</b> is available. Download it and install it like the first time; your progress is kept.
        </span>
        <button className="primary" onClick={installUpdate}>
          Download
        </button>
        <button className="ghost" onClick={() => setDismissed(true)}>
          Later
        </button>
      </div>
    )
  return (
    <div className="update-banner" data-testid="update-banner">
      <span>
        Prosect <b>{s.version}</b> is ready. Your progress is saved and will carry over.
      </span>
      <button className="primary" onClick={installUpdate}>
        Restart to update
      </button>
      <button className="ghost" onClick={() => setDismissed(true)}>
        Later
      </button>
    </div>
  )
}

export function describeUpdate(s: UpdateStatus): string {
  switch (s.state) {
    case 'checking':
      return 'Checking for updates…'
    case 'none':
      return 'You have the latest version.'
    case 'available':
      return `Version ${s.version ?? ''} found — downloading…`
    case 'downloading':
      return `Downloading update… ${s.percent ?? 0}%`
    case 'ready':
      return `Version ${s.version} is downloaded and ready to install.`
    case 'manual':
      return `Version ${s.version} is available: download it from the Prosect page and install it over this one.`
    case 'error':
      return `Could not check for updates (${s.message.split('\n')[0].slice(0, 140)}).`
    case 'disabled':
      return 'Automatic updates are only active in the installed app.'
    default:
      return 'Updates are checked automatically when the app starts.'
  }
}
