// Keeps progress in step between the Windows app and the iPhone app through a secret GitHub Gist.
// Each device: download the gist's copy, merge it with its own (src/shared/progressMerge.ts), save the result
// locally, and upload it if the gist was missing anything. Runs on launch, a short while after studying,
// when the app is hidden or shown again, and every few minutes while open.
// The token (classic, "gist" scope only) and gist id live in this device's local storage, never in the gist.
import { useSyncExternalStore } from 'react'
import { CURRENT_SCHEMA_VERSION, type ProgressData } from '@shared/progress'
import { canonicalJson, mergeProgress, sameProgress } from '@shared/progressMerge'
import { useApp } from './store'

const CFG_KEY = 'anatomyviz.sync'
const FILE = 'anatomyviz-progress.json'
const DESCRIPTION = 'AnatomyViz progress sync (managed by the app; do not edit)'
const API = 'https://api.github.com'
const AFTER_CHANGE_MS = 20_000
const INTERVAL_MS = 5 * 60_000

export const TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=AnatomyViz%20sync'

interface SyncConfig {
  token: string
  gistId: string
  lastSync?: string
}

export interface SyncStatus {
  connected: boolean
  state: 'off' | 'idle' | 'syncing' | 'error'
  lastSync?: string
  message?: string
}

function readConfig(): SyncConfig | null {
  try {
    const raw = localStorage.getItem(CFG_KEY)
    const c = raw ? JSON.parse(raw) : null
    return c?.token && c?.gistId ? c : null
  } catch {
    return null
  }
}

function writeConfig(c: SyncConfig | null) {
  try {
    if (c) localStorage.setItem(CFG_KEY, JSON.stringify(c))
    else localStorage.removeItem(CFG_KEY)
  } catch { /* storage unavailable: sync just stays off */ }
}

// ---- status store (for the Settings screen) ----
let status: SyncStatus = (() => {
  const c = readConfig()
  return c ? { connected: true, state: 'idle', lastSync: c.lastSync } : { connected: false, state: 'off' }
})()
const listeners = new Set<() => void>()
function setStatus(s: Partial<SyncStatus>) {
  status = { ...status, ...s }
  listeners.forEach((l) => l())
}
export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => status
  )
}

// ---- GitHub API ----
async function gh(token: string, path: string, init: RequestInit = {}): Promise<any> {
  const res = await fetch(API + path, {
    ...init,
    cache: 'no-store',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.body ? { 'Content-Type': 'application/json' } : {})
    }
  })
  if (res.status === 401) throw new Error('GitHub rejected the token. It may have expired or been revoked: connect again with a new one.')
  if (res.status === 403 || res.status === 404) {
    const body = await res.json().catch(() => ({}))
    throw new Error(
      res.status === 404 && path.startsWith('/gists/')
        ? 'The sync gist was not found (deleted?). Disconnect and connect again.'
        : `GitHub refused the request${body?.message ? `: ${body.message}` : ''}. Check the token has the "gist" scope.`
    )
  }
  if (!res.ok) throw new Error(`GitHub error ${res.status}`)
  return res.status === 204 ? null : res.json()
}

async function readGist(token: string, gistId: string): Promise<ProgressData | null> {
  const g = await gh(token, `/gists/${gistId}`)
  const f = g?.files?.[FILE]
  if (!f) return null
  let text: string = f.content ?? ''
  if (f.truncated && f.raw_url) {
    const r = await fetch(f.raw_url, { cache: 'no-store' })
    if (!r.ok) throw new Error(`Could not download the synced progress (${r.status}).`)
    text = await r.text()
  }
  if (!text.trim()) return null
  const d = JSON.parse(text)
  if (!d || typeof d !== 'object' || !d.items) throw new Error('The synced progress file is not valid AnatomyViz progress.')
  return d as ProgressData
}

async function writeGist(token: string, gistId: string, data: ProgressData) {
  await gh(token, `/gists/${gistId}`, { method: 'PATCH', body: JSON.stringify({ files: { [FILE]: { content: canonicalJson(data) } } }) })
}

/** Find this account's sync gist, or create it. */
async function findOrCreateGist(token: string, initial: ProgressData): Promise<string> {
  for (let page = 1; page <= 10; page++) {
    const list: any[] = await gh(token, `/gists?per_page=100&page=${page}`)
    const hit = list.find((g) => g?.files?.[FILE])
    if (hit) return hit.id
    if (list.length < 100) break
  }
  const g = await gh(token, '/gists', {
    method: 'POST',
    body: JSON.stringify({ description: DESCRIPTION, public: false, files: { [FILE]: { content: canonicalJson(initial) } } })
  })
  return g.id
}

// ---- sync loop ----
let running: Promise<void> | null = null
let again = false
let changeTimer: ReturnType<typeof setTimeout> | null = null
let applying = false

async function runOnce(): Promise<void> {
  const cfg = readConfig()
  const app = useApp.getState()
  if (!cfg || !app.loaded) return
  if (app.readOnly) {
    setStatus({ state: 'error', message: 'This app is out of date for your saved progress. Update it before syncing.' })
    return
  }
  setStatus({ state: 'syncing', message: undefined })
  try {
    const remote = await readGist(cfg.token, cfg.gistId)
    if (remote && remote.schemaVersion > CURRENT_SCHEMA_VERSION) {
      throw new Error('Your other device has a newer version of AnatomyViz. Update this app to keep syncing.')
    }
    const local = useApp.getState().progress // read after the download so answers given meanwhile are kept
    const merged = remote ? mergeProgress(local, remote) : local
    if (!sameProgress(merged, local)) {
      applying = true
      try {
        useApp.getState().applySynced(merged)
      } finally {
        applying = false
      }
    }
    if (!remote || !sameProgress(merged, remote)) await writeGist(cfg.token, cfg.gistId, merged)
    const lastSync = new Date().toISOString()
    writeConfig({ ...cfg, lastSync })
    setStatus({ state: 'idle', lastSync, message: undefined })
  } catch (e) {
    const offline = e instanceof TypeError // fetch network failure
    setStatus({ state: 'error', message: offline ? 'Offline: will sync when connected.' : (e as Error).message })
  }
}

/** Sync now (coalesces overlapping requests). */
export function syncNow(): Promise<void> {
  if (running) {
    again = true
    return running
  }
  running = (async () => {
    do {
      again = false
      await runOnce()
    } while (again)
  })().finally(() => (running = null))
  return running
}

export async function connectSync(token: string): Promise<void> {
  token = token.trim()
  if (!token) throw new Error('Paste a token first.')
  const user = await gh(token, '/user')
  const gistId = await findOrCreateGist(token, useApp.getState().progress)
  writeConfig({ token, gistId })
  setStatus({ connected: true, state: 'idle', lastSync: undefined, message: `Connected as ${user?.login ?? 'GitHub user'}.` })
  await syncNow()
}

export function disconnectSync() {
  writeConfig(null)
  setStatus({ connected: false, state: 'off', lastSync: undefined, message: undefined })
}

// ---- triggers ----
let started = false
export function startSync() {
  if (started) return
  started = true
  useApp.subscribe((s, prev) => {
    if (s.loaded && !prev.loaded) syncNow()
    else if (s.progress !== prev.progress && !applying && readConfig()) {
      if (changeTimer) clearTimeout(changeTimer)
      changeTimer = setTimeout(() => syncNow(), AFTER_CHANGE_MS)
    }
  })
  document.addEventListener('visibilitychange', () => {
    if (readConfig()) syncNow()
  })
  window.addEventListener('online', () => readConfig() && syncNow())
  setInterval(() => readConfig() && document.visibilityState === 'visible' && syncNow(), INTERVAL_MS)
  if (useApp.getState().loaded) syncNow()
}
