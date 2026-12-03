// AnatomyViz accounts: email + password sign-in and per-user progress storage on Supabase.
// Talks to Supabase Auth (GoTrue) and the `progress` table (PostgREST, see supabase/schema.sql) with plain fetch.
// The project URL and its public "anon" key are baked in at build time (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY);
// without them the app runs exactly as before and the account card says accounts are not set up.
// The signed-in session (access + refresh token, never the password) is kept in this device's local storage.
import type { ProgressData } from '@shared/progress'

const BASE = String(import.meta.env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '')
const ANON_KEY = String(import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()
/** Where links in sign-up and password-reset emails land: the web app, which finishes the step in any browser. */
export const AUTH_REDIRECT_URL = String(import.meta.env.VITE_AUTH_REDIRECT_URL || 'https://bennorbom.github.io/AnatomyViz/')
export const accountsAvailable = !!(BASE && ANON_KEY)

export const MIN_PASSWORD = 8
const SESSION_KEY = 'anatomyviz.account'

export interface AccountUser {
  id: string
  email: string
}

export interface Session {
  accessToken: string
  refreshToken: string
  /** Unix seconds. */
  expiresAt: number
  user: AccountUser
  lastSync?: string
}

/** Thrown when the stored session can no longer be refreshed: the user has to sign in again. */
export class SessionExpiredError extends Error {
  constructor() {
    super('Your sign-in has expired. Sign in again to keep syncing.')
  }
}

// ---- HTTP ----
interface Reply {
  status: number
  body: any
}

async function call(path: string, init: RequestInit & { token?: string; prefer?: string } = {}): Promise<Reply> {
  if (!accountsAvailable) throw new Error('Accounts are not set up in this build of AnatomyViz.')
  const { token, prefer, ...rest } = init
  const res = await fetch(BASE + path, {
    ...rest,
    cache: 'no-store',
    headers: {
      apikey: ANON_KEY,
      Authorization: `Bearer ${token ?? ANON_KEY}`,
      ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
      ...(prefer ? { Prefer: prefer } : {})
    }
  })
  const text = await res.text()
  let body: any = null
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    body = { message: text }
  }
  return { status: res.status, body }
}

/** Turn an Auth/REST error reply into a message a student can act on. */
function authError(r: Reply): Error {
  const code: string = r.body?.error_code ?? r.body?.code ?? r.body?.error ?? ''
  const raw: string = r.body?.msg ?? r.body?.error_description ?? r.body?.message ?? ''
  const known: Record<string, string> = {
    invalid_credentials: 'Wrong email or password.',
    invalid_grant: 'Wrong email or password.',
    email_not_confirmed: 'Confirm your email first: open the link in the email we sent you, then sign in.',
    user_already_exists: 'An account with this email already exists. Sign in instead, or reset the password.',
    email_exists: 'An account with this email already exists. Sign in instead, or reset the password.',
    weak_password: `That password is too weak. Use at least ${MIN_PASSWORD} characters, mixing letters and numbers.`,
    same_password: 'The new password must be different from the old one.',
    over_email_send_rate_limit: 'Too many emails were sent. Wait a few minutes and try again.',
    over_request_rate_limit: 'Too many attempts. Wait a few minutes and try again.',
    signup_disabled: 'New accounts are switched off for this app.',
    email_address_invalid: 'That email address is not valid.',
    validation_failed: raw || 'Check the email address and password.'
  }
  if (known[code]) return new Error(known[code])
  if (/invalid login credentials/i.test(raw)) return new Error(known.invalid_credentials)
  if (/email not confirmed/i.test(raw)) return new Error(known.email_not_confirmed)
  if (/already registered/i.test(raw)) return new Error(known.user_already_exists)
  if (r.status === 429) return new Error(known.over_request_rate_limit)
  return new Error(raw ? `Account error: ${raw}` : `Account server error ${r.status}.`)
}

function toSession(body: any): Session {
  return {
    accessToken: body.access_token,
    refreshToken: body.refresh_token,
    expiresAt: body.expires_at ?? Math.floor(Date.now() / 1000) + (body.expires_in ?? 3600),
    user: { id: body.user?.id, email: body.user?.email ?? '' }
  }
}

const cleanEmail = (email: string) => email.trim().toLowerCase()
const redirect = () => `redirect_to=${encodeURIComponent(AUTH_REDIRECT_URL)}`

// ---- stored session ----
export function storedSession(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null')
    return s?.accessToken && s?.refreshToken && s?.user?.id ? s : null
  } catch {
    return null
  }
}

export function storeSession(s: Session | null) {
  try {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s))
    else localStorage.removeItem(SESSION_KEY)
  } catch { /* storage unavailable: the user stays signed in for this run only */ }
}

let refreshing: Promise<Session> | null = null

/** The stored session, refreshed first if it is about to expire. Throws SessionExpiredError if it cannot be. */
export async function activeSession(): Promise<Session> {
  const s = storedSession()
  if (!s) throw new SessionExpiredError()
  if (s.expiresAt - 60 > Date.now() / 1000) return s
  refreshing ??= (async () => {
    try {
      const r = await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.refreshToken }) })
      if (r.status === 400 || r.status === 401 || r.status === 403) {
        storeSession(null)
        throw new SessionExpiredError()
      }
      if (r.status >= 300) throw authError(r)
      const next = { ...toSession(r.body), lastSync: storedSession()?.lastSync }
      storeSession(next)
      return next
    } finally {
      refreshing = null
    }
  })()
  return refreshing
}

// ---- auth ----
export async function signInWithPassword(email: string, password: string): Promise<Session> {
  const r = await call('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email: cleanEmail(email), password }) })
  if (r.status >= 300) throw authError(r)
  return toSession(r.body)
}

/** Creates the account. Returns a session if the project lets people in straight away, or null if they must confirm their email first. */
export async function signUp(email: string, password: string): Promise<Session | null> {
  const r = await call(`/auth/v1/signup?${redirect()}`, { method: 'POST', body: JSON.stringify({ email: cleanEmail(email), password }) })
  if (r.status >= 300) throw authError(r)
  return r.body?.access_token ? toSession(r.body) : null
}

export async function requestPasswordReset(email: string): Promise<void> {
  const r = await call(`/auth/v1/recover?${redirect()}`, { method: 'POST', body: JSON.stringify({ email: cleanEmail(email) }) })
  if (r.status >= 300) throw authError(r)
}

export async function changePassword(token: string, password: string): Promise<void> {
  const r = await call('/auth/v1/user', { method: 'PUT', token, body: JSON.stringify({ password }) })
  if (r.status >= 300) throw authError(r)
}

/** Ends the session on the server too (best effort: signing out locally works offline). */
export async function serverSignOut(token: string): Promise<void> {
  await call('/auth/v1/logout', { method: 'POST', token }).catch(() => undefined)
}

export async function deleteAccount(token: string): Promise<void> {
  const r = await call('/rest/v1/rpc/delete_account', { method: 'POST', token, body: '{}' })
  if (r.status >= 300) throw authError(r)
}

// ---- progress row ----
export interface RemoteProgress {
  data: ProgressData | null
  /** null when the account has no row yet. */
  rev: number | null
}

export async function readProgress(s: Session): Promise<RemoteProgress> {
  const r = await call(`/rest/v1/progress?select=data,rev&user_id=eq.${encodeURIComponent(s.user.id)}`, { token: s.accessToken })
  if (r.status === 401) throw new SessionExpiredError()
  if (r.status >= 300) throw authError(r)
  const row = Array.isArray(r.body) ? r.body[0] : null
  if (!row) return { data: null, rev: null }
  const d = row.data
  if (!d || typeof d !== 'object' || !d.items) throw new Error('The progress saved in your account is not valid AnatomyViz progress.')
  return { data: d as ProgressData, rev: Number(row.rev) }
}

/** Save the account's progress if it is still at `rev` (null: no row yet). Returns false if another device saved first. */
export async function writeProgress(s: Session, data: ProgressData, rev: number | null): Promise<boolean> {
  if (rev === null) {
    const r = await call('/rest/v1/progress', { method: 'POST', token: s.accessToken, prefer: 'return=minimal', body: JSON.stringify({ user_id: s.user.id, data, rev: 1 }) })
    if (r.status === 409) return false
    if (r.status === 401) throw new SessionExpiredError()
    if (r.status >= 300) throw authError(r)
    return true
  }
  const r = await call(`/rest/v1/progress?user_id=eq.${encodeURIComponent(s.user.id)}&rev=eq.${rev}`, {
    method: 'PATCH',
    token: s.accessToken,
    prefer: 'return=representation',
    body: JSON.stringify({ data, rev: rev + 1 })
  })
  if (r.status === 401) throw new SessionExpiredError()
  if (r.status >= 300) throw authError(r)
  return Array.isArray(r.body) && r.body.length > 0
}

// ---- links from emails (web app only) ----
export interface EmailLink {
  /** 'recovery': set a new password with `session`. 'signup' etc.: the email address is confirmed. 'error': the link did not work. */
  type: 'recovery' | 'confirmed' | 'error'
  session?: Session
  message?: string
}

/** Reads (and removes from the address bar) the result of a sign-up or password-reset link, if the page was opened from one. */
export async function takeEmailLink(): Promise<EmailLink | null> {
  if (!accountsAvailable || typeof location === 'undefined' || !location.hash) return null
  const p = new URLSearchParams(location.hash.slice(1))
  if (!p.get('access_token') && !p.get('error') && !p.get('error_code')) return null
  history.replaceState(null, '', location.pathname + location.search)
  if (!p.get('access_token')) {
    const expired = p.get('error_code') === 'otp_expired'
    return { type: 'error', message: expired ? 'That email link has expired or was already used. Ask for a new one.' : p.get('error_description') ?? 'That email link did not work.' }
  }
  if (p.get('type') !== 'recovery') return { type: 'confirmed', message: 'Email confirmed. Sign in to start syncing.' }
  const accessToken = p.get('access_token')!
  const r = await call('/auth/v1/user', { token: accessToken }).catch(() => null)
  if (!r || r.status >= 300) return { type: 'error', message: 'That password reset link did not work. Ask for a new one.' }
  return {
    type: 'recovery',
    session: {
      accessToken,
      refreshToken: p.get('refresh_token') ?? '',
      expiresAt: Number(p.get('expires_at')) || Math.floor(Date.now() / 1000) + Number(p.get('expires_in') ?? 3600),
      user: { id: r.body.id, email: r.body.email ?? '' }
    }
  }
}
