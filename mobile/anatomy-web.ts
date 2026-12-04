// Phone/browser stand-in for the Electron preload bridge (src/preload/index.ts).
// The desktop app reaches Electron only through window.anatomy; this provides the same API with
// on-device storage, so the unchanged React app runs as an iPhone Home Screen web app.
//
// Progress mirrors the desktop ProgressStore rules:
//  - saved on the device (localStorage, synchronous, so the "save now" path still works)
//  - a rolling daily backup (last 7 days) and a backup before every migration or import
//  - data from a NEWER schema is opened read-only and never overwritten
// Export / import use the same JSON format as the desktop app, so progress moves between them.

import { CURRENT_SCHEMA_VERSION, DEFAULT_SETTINGS, emptyProgress, type LoadResult, type ProgressData } from '@shared/progress'
import type { UpdateStatus } from '../src/preload/index.d'

const KEY = 'anatomyviz.progress' // storage keys keep the app's old name so saved progress is found
const BACKUP_PREFIX = 'anatomyviz.backup.'
const MAX_DAILY_BACKUPS = 7
const REPO_URL = 'https://github.com/BenNorbom/Prosect'
const STORAGE_LABEL = 'this iPhone (browser storage)'

let readOnly = false

/** Same upgrade steps as src/main/progressStore.ts (migrations[n] upgrades schema n to n+1). */
const migrations: Record<number, (d: any) => any> = {
  0: (d) => ({
    ...emptyProgress(),
    ...d,
    settings: { ...DEFAULT_SETTINGS, ...(d.settings ?? {}) },
    activity: d.activity ?? {},
    notes: d.notes ?? {},
    lessons: d.lessons ?? {},
    items: d.items ?? {},
    schemaVersion: 1
  })
}

function backupKeys(): string[] {
  const keys: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (k?.startsWith(BACKUP_PREFIX)) keys.push(k)
  }
  return keys.sort()
}

function backup(tag: string) {
  const cur = localStorage.getItem(KEY)
  if (!cur) return
  try {
    localStorage.setItem(`${BACKUP_PREFIX}${tag}-${Date.now()}`, cur)
  } catch { /* storage full: skip the extra copy rather than fail the save */ }
}

function dailyBackup() {
  const day = new Date().toISOString().slice(0, 10)
  const key = `${BACKUP_PREFIX}daily-${day}`
  if (localStorage.getItem(key)) return
  try {
    localStorage.setItem(key, localStorage.getItem(KEY) ?? '')
  } catch { return }
  const dailies = backupKeys().filter((k) => k.startsWith(`${BACKUP_PREFIX}daily-`))
  while (dailies.length > MAX_DAILY_BACKUPS) localStorage.removeItem(dailies.shift()!)
}

function newestBackup(): any | null {
  for (const k of backupKeys().reverse()) {
    try {
      return JSON.parse(localStorage.getItem(k) ?? '')
    } catch { /* try the next one */ }
  }
  return null
}

function load(): LoadResult {
  const text = localStorage.getItem(KEY)
  if (!text) return { data: emptyProgress(), readOnly: false, path: STORAGE_LABEL }
  let raw: any
  try {
    raw = JSON.parse(text)
  } catch {
    localStorage.setItem(`${KEY}.corrupt-${Date.now()}`, text)
    raw = newestBackup()
    if (!raw) {
      return { data: emptyProgress(), readOnly: false, path: STORAGE_LABEL, warning: 'Saved progress was unreadable and was set aside. Starting fresh.' }
    }
  }
  const v = typeof raw?.schemaVersion === 'number' ? raw.schemaVersion : 0
  if (v > CURRENT_SCHEMA_VERSION) {
    readOnly = true
    return {
      data: raw as ProgressData,
      readOnly: true,
      path: STORAGE_LABEL,
      warning: 'This progress was saved by a newer version of Prosect. Reload the app to update before continuing.'
    }
  }
  if (v < CURRENT_SCHEMA_VERSION) {
    backup(`pre-migration-v${v}`)
    let d = raw
    for (let i = v; i < CURRENT_SCHEMA_VERSION; i++) d = migrations[i](d)
    write(d)
    return { data: d, readOnly: false, path: STORAGE_LABEL }
  }
  return { data: raw as ProgressData, readOnly: false, path: STORAGE_LABEL }
}

function write(data: ProgressData) {
  localStorage.setItem(KEY, JSON.stringify(data))
}

function save(data: ProgressData): { ok: boolean; error?: string } {
  if (readOnly) return { ok: false, error: 'read-only (newer schema saved)' }
  if (!data || data.schemaVersion !== CURRENT_SCHEMA_VERSION) return { ok: false, error: 'refusing to save unexpected schema version' }
  try {
    data.updatedAt = new Date().toISOString()
    write(data)
    dailyBackup()
    return { ok: true }
  } catch (err) {
    return { ok: false, error: String(err) }
  }
}

/** Hands a file to the iPhone share sheet (Save to Files, AirDrop, Mail…), or downloads it elsewhere. */
async function shareOrDownload(file: File): Promise<boolean> {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: file.name })
      return true
    } catch (err) {
      if ((err as Error).name === 'AbortError') return false
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return true
}

function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = accept
    input.style.display = 'none'
    input.addEventListener('change', () => {
      resolve(input.files?.[0] ?? null)
      input.remove()
    })
    input.addEventListener('cancel', () => {
      resolve(null)
      input.remove()
    })
    document.body.appendChild(input)
    input.click()
  })
}

const noUpdates: UpdateStatus = { state: 'disabled' }

window.anatomy = {
  loadProgress: async () => load(),
  saveProgress: async (d) => save(d),
  saveProgressSync: (d) => save(d),

  async exportProgress() {
    const text = localStorage.getItem(KEY) ?? JSON.stringify(emptyProgress(), null, 2)
    const name = `prosect-progress-${new Date().toISOString().slice(0, 10)}.json`
    const ok = await shareOrDownload(new File([text], name, { type: 'application/json' }))
    return ok ? { ok: true, path: name } : { ok: false }
  },

  async importProgress() {
    const file = await pickFile('application/json,.json')
    if (!file) return { ok: false }
    try {
      const raw = JSON.parse(await file.text())
      if (typeof raw !== 'object' || raw === null || typeof raw.items !== 'object') {
        throw new Error('That file does not look like a Prosect progress export.')
      }
      if ((raw.schemaVersion ?? 0) > CURRENT_SCHEMA_VERSION) {
        throw new Error('That export came from a newer version of Prosect. Reload the app to update first.')
      }
      backup('pre-import')
      readOnly = false
      localStorage.setItem(KEY, JSON.stringify(raw))
      return { ok: true, result: load() }
    } catch (err) {
      return { ok: false, error: (err as Error).message }
    }
  },

  appInfo: async () => ({ version: `${__APP_VERSION__} (iPhone web app)`, userData: STORAGE_LABEL }),

  async reportError(title, body) {
    const url = `${REPO_URL}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}&labels=accuracy`
    window.open(url, '_blank', 'noopener')
  },

  // Updates arrive through the service worker (see sw.js): a reload picks up the newest version.
  getUpdateStatus: async () => noUpdates,
  checkForUpdates: async () => {
    const reg = await navigator.serviceWorker?.getRegistration()
    await reg?.update().catch(() => undefined)
    return noUpdates
  },
  installUpdate: async () => location.reload(),
  onUpdateStatus: () => () => undefined
}

// Ask iOS not to evict saved progress under storage pressure (best effort; Home Screen apps usually get it).
navigator.storage?.persist?.().catch(() => undefined)

declare global {
  const __APP_VERSION__: string
}
