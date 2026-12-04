// Keeps progress in step across devices, through one of two places:
//  - a Prosect account (email + password, see ./account.ts): each user's progress is one row on the server;
//  - or, without an account, a secret GitHub Gist reached with a personal token (the original way to sync).
// Each sync: download the remote copy, merge it with this device's (src/shared/progressMerge.ts), save the result
// locally, and upload it if the remote copy was missing anything. Runs on launch, a short while after studying,
// when the app is hidden or shown again, and every few minutes while open.
//
// Accounts and shared devices: this device remembers which account its progress belongs to ("owner").
// Signing out uploads the latest study and then clears this device, so the next person starts clean; signing in
// to a different account never mixes the two. Study done before any sign-in is added to an account only if the
// user says so.
import { useSyncExternalStore } from 'react'
import { CURRENT_SCHEMA_VERSION, emptyProgress, type ProgressData } from '@shared/progress'
import { canonicalJson, mergeProgress, sameProgress } from '@shared/progressMerge'
import { useApp, flushProgress } from './store'
import * as account from './account'

const CFG_KEY = 'anatomyviz.sync'
const OWNER_KEY = 'anatomyviz.owner'
const FILE = 'anatomyviz-progress.json' // old name kept: existing synced gists are found by this file name
const DESCRIPTION = 'Prosect progress sync (managed by the app; do not edit)'
const API = 'https://api.github.com'
const AFTER_CHANGE_MS = 20_000
const INTERVAL_MS = 5 * 60_000
const WRITE_ATTEMPTS = 4

export const TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=Prosect%20sync'
export { accountsAvailable, MIN_PASSWORD } from './account'

interface SyncConfig {
  token: string
  gistId: string
  lastSync?: string
}

export interface SyncStatus {
  /** Syncing somewhere: `via` says where. */
  connected: boolean
  via?: 'account' | 'gist'
  /** The signed-in account's email. */
  email?: string
  state: 'off' | 'idle' | 'syncing' | 'error'
  lastSync?: string
  message?: string
  /** Opened from a password reset email: the user can set a new password for this address. */
  recoveryEmail?: string
  /** One-off notice for the account card (e.g. after an email link). */
  notice?: string
}

// ---- local config ----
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

/** The account whose progress is on this device (kept after the sign-in expires, cleared on sign-out). */
export function deviceOwner(): account.AccountUser | null {
  try {
    const o = JSON.parse(localStorage.getItem(OWNER_KEY) ?? 'null')
    return o?.id ? o : null
  } catch {
    return null
  }
}

function writeOwner(o: account.AccountUser | null) {
  try {
    if (o) localStorage.setItem(OWNER_KEY, JSON.stringify(o))
    else localStorage.removeItem(OWNER_KEY)
  } catch { /* ignore */ }
}

const syncing = () => !!account.storedSession() || !!readConfig()

// ---- status store (for the Settings screen) ----
function initialStatus(): SyncStatus {
  const s = account.storedSession()
  if (s) return { connected: true, via: 'account', email: s.user.email, state: 'idle', lastSync: s.lastSync }
  const c = readConfig()
  if (c) return { connected: true, via: 'gist', state: 'idle', lastSync: c.lastSync }
  return { connected: false, state: 'off' }
}
let status: SyncStatus = initialStatus()
const listeners = new Set<() => void>()
function setStatus(s: Partial<SyncStatus>, replace = false) {
  status = replace ? (s as SyncStatus) : { ...status, ...s }
  listeners.forEach((l) => l())
}
export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => status
  )
}
export function clearNotice() {
  if (status.notice) setStatus({ notice: undefined })
}

// ---- GitHub Gist API ----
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
  if (!d || typeof d !== 'object' || !d.items) throw new Error('The synced progress file is not valid Prosect progress.')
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

// ---- where progress syncs to ----
interface Remote {
  read(): Promise<{ data: ProgressData | null; rev: number | null }>
  /** false: someone else saved since `read` (account only); read and merge again. */
  write(data: ProgressData, rev: number | null): Promise<boolean>
  saved(lastSync: string): void
}

function accountRemote(): Remote {
  return {
    read: async () => account.readProgress(await account.activeSession()),
    write: async (data, rev) => account.writeProgress(await account.activeSession(), data, rev),
    saved: (lastSync) => {
      const s = account.storedSession()
      if (s) account.storeSession({ ...s, lastSync })
    }
  }
}

function gistRemote(cfg: SyncConfig): Remote {
  return {
    read: async () => ({ data: await readGist(cfg.token, cfg.gistId), rev: null }),
    write: async (data) => (await writeGist(cfg.token, cfg.gistId, data), true),
    saved: (lastSync) => writeConfig({ ...cfg, lastSync })
  }
}

function currentRemote(): Remote | null {
  const s = account.storedSession()
  if (s) return deviceOwner()?.id === s.user.id ? accountRemote() : null
  const cfg = readConfig()
  return cfg ? gistRemote(cfg) : null
}

// ---- sync loop ----
let running: Promise<void> | null = null
let again = false
let changeTimer: ReturnType<typeof setTimeout> | null = null
let applying = false

function applyLocal(p: ProgressData) {
  applying = true
  try {
    useApp.getState().applySynced(p)
  } finally {
    applying = false
  }
}

async function runOnce(): Promise<void> {
  const remote = currentRemote()
  const app = useApp.getState()
  if (!remote || !app.loaded) return
  if (app.readOnly) {
    setStatus({ state: 'error', message: 'This app is out of date for your saved progress. Update it before syncing.' })
    return
  }
  setStatus({ state: 'syncing', message: undefined })
  try {
    for (let attempt = 1; ; attempt++) {
      const { data: theirs, rev } = await remote.read()
      if (theirs && theirs.schemaVersion > CURRENT_SCHEMA_VERSION) {
        throw new Error('Your other device has a newer version of Prosect. Update this app to keep syncing.')
      }
      const local = useApp.getState().progress // read after the download so answers given meanwhile are kept
      const merged = theirs ? mergeProgress(local, theirs) : local
      if (!sameProgress(merged, local)) applyLocal(merged)
      if (!theirs || !sameProgress(merged, theirs)) {
        if (!(await remote.write(merged, rev))) {
          if (attempt >= WRITE_ATTEMPTS) throw new Error('Another device kept saving at the same moment. Will try again shortly.')
          continue
        }
      }
      break
    }
    const lastSync = new Date().toISOString()
    remote.saved(lastSync)
    setStatus({ state: 'idle', lastSync, message: undefined })
  } catch (e) {
    if (e instanceof account.SessionExpiredError) {
      setStatus({ connected: false, via: undefined, state: 'error', message: e.message })
      return
    }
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

// ---- GitHub Gist connect / disconnect ----
export async function connectSync(token: string): Promise<void> {
  token = token.trim()
  if (!token) throw new Error('Paste a token first.')
  if (account.storedSession()) throw new Error('This device syncs through your Prosect account. Sign out first to use a GitHub token instead.')
  const user = await gh(token, '/user')
  const gistId = await findOrCreateGist(token, useApp.getState().progress)
  writeConfig({ token, gistId })
  setStatus({ connected: true, via: 'gist', state: 'idle', lastSync: undefined, message: `Connected as ${user?.login ?? 'GitHub user'}.` })
  await syncNow()
}

export function disconnectSync() {
  writeConfig(null)
  setStatus({ connected: false, state: 'off' }, true)
}

// ---- accounts ----
/** What to do with study on this device that belongs to no account, when signing in to an account that already has progress. */
export type GuestChoice = 'merge' | 'discard'
export type AskGuestChoice = (email: string) => Promise<GuestChoice | null>

const hasStudy = (p: ProgressData | null | undefined) =>
  !!p &&
  (Object.keys(p.items ?? {}).length > 0 ||
    Object.keys(p.lessons ?? {}).length > 0 ||
    Object.values(p.notes ?? {}).some((n) => n?.trim()) ||
    Object.keys(p.activity ?? {}).length > 0 ||
    !!p.settingsUpdatedAt)

/** Cancelled by the user while choosing what to do with this device's progress. */
export class SignInCancelled extends Error {
  constructor() {
    super('Sign-in cancelled. Nothing was changed.')
  }
}

async function attach(s: account.Session, askGuest: AskGuestChoice): Promise<void> {
  if (useApp.getState().readOnly) throw new Error('This app is out of date for the progress on this device. Update it before signing in.')
  const owner = deviceOwner()
  const local = useApp.getState().progress
  if (owner?.id !== s.user.id) {
    // Progress here belongs to nobody (owner null) or, if a sign-out never finished, to another account.
    const remote = await account.readProgress(s)
    let choice: GuestChoice = 'merge'
    if (owner) choice = 'discard' // never copy another account's study into this one
    else if (hasStudy(local) && hasStudy(remote.data)) {
      const c = await askGuest(s.user.email)
      if (!c) {
        await account.serverSignOut(s.accessToken)
        throw new SignInCancelled()
      }
      choice = c
    }
    if (choice === 'discard') {
      applyLocal(remote.data ?? emptyProgress())
      flushProgress()
    }
  }
  writeConfig(null) // the account replaces GitHub token sync on this device
  account.storeSession(s)
  writeOwner(s.user)
  setStatus({ connected: true, via: 'account', email: s.user.email, state: 'idle', lastSync: undefined, message: undefined, recoveryEmail: undefined, notice: undefined }, true)
  await syncNow()
}

export async function signIn(email: string, password: string, askGuest: AskGuestChoice): Promise<void> {
  if (!email.trim() || !password) throw new Error('Enter your email and password.')
  await attach(await account.signInWithPassword(email, password), askGuest)
}

/** Creates an account. Returns 'confirm-email' if the user must open the link in their email before signing in. */
export async function createAccount(email: string, password: string, askGuest: AskGuestChoice): Promise<'signed-in' | 'confirm-email'> {
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) throw new Error('Enter a valid email address.')
  if (password.length < account.MIN_PASSWORD) throw new Error(`Use at least ${account.MIN_PASSWORD} characters for the password.`)
  const s = await account.signUp(email, password)
  if (!s) return 'confirm-email'
  await attach(s, askGuest)
  return 'signed-in'
}

export const requestPasswordReset = account.requestPasswordReset

/** Shown in the account card before signing out: uploading failed, so study since the last sync would be lost. */
export class UnsyncedStudyError extends Error {}

/**
 * Upload the latest study, end the session and clear this device's progress (it stays in the account).
 * Refuses with UnsyncedStudyError if the upload fails, unless `force`.
 */
export async function signOut(force = false): Promise<void> {
  const s = account.storedSession()
  if (s && !force) {
    flushProgress()
    await syncNow()
    if (status.state === 'error') {
      throw new UnsyncedStudyError(`Your latest study could not be saved to your account (${status.message ?? 'sync failed'}).`)
    }
  }
  if (s) await account.serverSignOut(s.accessToken)
  account.storeSession(null)
  writeOwner(null)
  if (!useApp.getState().readOnly) {
    applyLocal(emptyProgress())
    flushProgress()
  }
  setStatus({ connected: false, state: 'off' }, true)
}

export async function changePassword(password: string): Promise<void> {
  if (password.length < account.MIN_PASSWORD) throw new Error(`Use at least ${account.MIN_PASSWORD} characters for the password.`)
  await account.changePassword((await account.activeSession()).accessToken, password)
}

/** Finish a password reset opened from the email link, then sign in with the new password. */
export async function completePasswordReset(password: string, askGuest: AskGuestChoice): Promise<void> {
  if (!recovery) throw new Error('The password reset link has expired. Ask for a new one.')
  if (password.length < account.MIN_PASSWORD) throw new Error(`Use at least ${account.MIN_PASSWORD} characters for the password.`)
  await account.changePassword(recovery.accessToken, password)
  const email = recovery.user.email
  await account.serverSignOut(recovery.accessToken)
  recovery = null
  setStatus({ recoveryEmail: undefined })
  await signIn(email, password, askGuest)
}

export function cancelPasswordReset() {
  if (recovery) account.serverSignOut(recovery.accessToken)
  recovery = null
  setStatus({ recoveryEmail: undefined })
}

/** Deletes the account and its synced progress. This device keeps its progress, no longer tied to an account. */
export async function deleteAccount(): Promise<void> {
  const s = await account.activeSession()
  await account.deleteAccount(s.accessToken)
  account.storeSession(null)
  writeOwner(null)
  setStatus({ connected: false, state: 'off', notice: 'Your account was deleted. The progress on this device was kept.' }, true)
}

// ---- email links (web app) ----
let recovery: account.Session | null = null

async function handleEmailLink() {
  const link = await account.takeEmailLink()
  if (!link) return
  if (link.type === 'recovery' && link.session) {
    recovery = link.session
    setStatus({ recoveryEmail: link.session.user.email })
  } else {
    setStatus({ notice: link.message })
  }
  useApp.getState().setMode('settings')
}

// ---- triggers ----
let started = false
export function startSync() {
  if (started) return
  started = true
  handleEmailLink().catch(() => undefined)
  useApp.subscribe((s, prev) => {
    if (s.loaded && !prev.loaded) syncNow()
    else if (s.progress !== prev.progress && !applying && syncing()) {
      if (changeTimer) clearTimeout(changeTimer)
      changeTimer = setTimeout(() => syncNow(), AFTER_CHANGE_MS)
    }
  })
  document.addEventListener('visibilitychange', () => {
    if (syncing()) syncNow()
  })
  window.addEventListener('online', () => syncing() && syncNow())
  setInterval(() => syncing() && document.visibilityState === 'visible' && syncNow(), INTERVAL_MS)
  if (useApp.getState().loaded) syncNow()
}
