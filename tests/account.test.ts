// Accounts: simulated devices signing in to a fake Supabase (Auth + the `progress` table with the same
// one-row-per-user rule as supabase/schema.sql's Row Level Security).
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyProgress, type ProgressData } from '../src/shared/progress'

const SUPA = 'https://proj.supabase.test'

interface User {
  id: string
  email: string
  password: string
  confirmed: boolean
}
let users: User[]
let access: Map<string, { userId: string; exp: number }>
let refresh: Map<string, string>
let rows: Map<string, { data: ProgressData; rev: number }>
let requireConfirm: boolean
let expiresIn: number
let resets: string[]
let refreshes: number
let offline: boolean
/** Runs once just before the next progress PATCH is applied (to simulate another device saving at that moment). */
let beforeNextPatch: (() => void) | null
let n: number

function issue(u: User) {
  const a = `at${++n}`
  const r = `rt${n}`
  access.set(a, { userId: u.id, exp: Date.now() / 1000 + expiresIn })
  refresh.set(r, u.id)
  return { access_token: a, refresh_token: r, expires_in: expiresIn, expires_at: Math.floor(Date.now() / 1000 + expiresIn), user: { id: u.id, email: u.email } }
}

function fakeSupabase(url: string, init: RequestInit = {}): Promise<Response> {
  if (offline) return Promise.reject(new TypeError('Failed to fetch'))
  const u = new URL(url)
  const method = init.method ?? 'GET'
  const h = init.headers as Record<string, string>
  const body = init.body ? JSON.parse(String(init.body)) : null
  const reply = (status: number, b?: unknown) => Promise.resolve(new Response(b === undefined ? null : JSON.stringify(b), { status }))
  expect(u.origin).toBe(SUPA)
  expect(h.apikey).toBe('anon-key')
  const bearer = h.Authorization?.replace('Bearer ', '')
  const tok = bearer ? access.get(bearer) : undefined
  const me = tok && tok.exp > Date.now() / 1000 ? users.find((x) => x.id === tok.userId) : undefined

  switch (`${method} ${u.pathname}`) {
    case 'POST /auth/v1/signup': {
      if (users.some((x) => x.email === body.email)) return reply(422, { error_code: 'user_already_exists', msg: 'User already registered' })
      const nu = { id: `u${users.length + 1}`, email: body.email, password: body.password, confirmed: !requireConfirm }
      users.push(nu)
      return reply(200, requireConfirm ? { id: nu.id, email: nu.email } : issue(nu))
    }
    case 'POST /auth/v1/token': {
      if (u.searchParams.get('grant_type') === 'refresh_token') {
        refreshes++
        const id = refresh.get(body.refresh_token)
        if (!id) return reply(400, { error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' })
        refresh.delete(body.refresh_token)
        return reply(200, issue(users.find((x) => x.id === id)!))
      }
      const user = users.find((x) => x.email === body.email && x.password === body.password)
      if (!user) return reply(400, { error_code: 'invalid_credentials', msg: 'Invalid login credentials' })
      if (!user.confirmed) return reply(400, { error_code: 'email_not_confirmed', msg: 'Email not confirmed' })
      return reply(200, issue(user))
    }
    case 'POST /auth/v1/logout':
      if (bearer) access.delete(bearer)
      return reply(204)
    case 'POST /auth/v1/recover':
      resets.push(body.email)
      return reply(200, {})
    case 'PUT /auth/v1/user':
      if (!me) return reply(401, { msg: 'invalid JWT' })
      me.password = body.password
      return reply(200, { id: me.id, email: me.email })
    case 'GET /auth/v1/user':
      return me ? reply(200, { id: me.id, email: me.email }) : reply(401, { msg: 'invalid JWT' })
    case 'POST /rest/v1/rpc/delete_account':
      if (!me) return reply(401, { message: 'JWT expired' })
      users = users.filter((x) => x !== me)
      rows.delete(me.id)
      return reply(204)
  }
  if (u.pathname === '/rest/v1/progress') {
    if (!me) return reply(401, { message: 'JWT expired' })
    const forUser = u.searchParams.get('user_id')?.replace('eq.', '')
    if (method === 'GET') {
      const row = forUser === me.id ? rows.get(me.id) : undefined // RLS: only your own row
      return reply(200, row ? [structuredClone(row)] : [])
    }
    if (method === 'POST') {
      if (body.user_id !== me.id) return reply(403, { message: 'new row violates row-level security policy' })
      if (rows.has(me.id)) return reply(409, { message: 'duplicate key' })
      rows.set(me.id, { data: body.data, rev: body.rev })
      return reply(201)
    }
    if (method === 'PATCH') {
      if (beforeNextPatch) {
        const f = beforeNextPatch
        beforeNextPatch = null
        f()
      }
      const row = rows.get(me.id)
      const rev = Number(u.searchParams.get('rev')?.replace('eq.', ''))
      if (forUser !== me.id || !row || row.rev !== rev) return reply(200, [])
      rows.set(me.id, { data: body.data, rev: body.rev })
      return reply(200, [structuredClone(rows.get(me.id))])
    }
  }
  return reply(404, { message: `no route ${method} ${u.pathname}` })
}

/** A fresh copy of the app (store + sync + account modules) with its own local storage and saved progress. */
async function device(initial: ProgressData) {
  vi.resetModules()
  const storage = new Map<string, string>()
  let saved = initial
  const ls = {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => void storage.set(k, v),
    removeItem: (k: string) => void storage.delete(k)
  }
  const doc = { addEventListener() {}, visibilityState: 'visible' }
  const win = {
    addEventListener() {},
    anatomy: {
      loadProgress: async () => ({ data: structuredClone(saved), readOnly: false, path: '' }),
      saveProgress: async (d: ProgressData) => ((saved = structuredClone(d)), { ok: true }),
      saveProgressSync: (d: ProgressData) => ((saved = structuredClone(d)), { ok: true })
    }
  }
  const use = () => {
    vi.stubGlobal('localStorage', ls)
    vi.stubGlobal('document', doc)
    vi.stubGlobal('window', win)
  }
  use()
  const { useApp } = await import('../src/renderer/src/state/store')
  const sync = await import('../src/renderer/src/state/sync')
  await useApp.getState().load()
  const lessons = () => Object.keys(useApp.getState().progress.lessons).sort()
  return { useApp, sync, use, storage, saved: () => saved, lessons }
}

const withLessons = (...ids: string[]) => {
  const p = emptyProgress(new Date('2026-11-01T00:00:00Z'))
  ids.forEach((id, i) => (p.lessons[id] = { completedAt: `2026-11-2${i}T00:00:00Z`, bestScore: 1, attempts: 1 }))
  return p
}
const rowLessons = (email: string) => Object.keys(rows.get(users.find((u) => u.email === email)!.id)?.data.lessons ?? {}).sort()
const never = async () => {
  throw new Error('should not ask')
}

beforeEach(() => {
  users = []
  access = new Map()
  refresh = new Map()
  rows = new Map()
  requireConfirm = false
  expiresIn = 3600
  resets = []
  refreshes = 0
  offline = false
  beforeNextPatch = null
  n = 0
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval'] })
  vi.stubGlobal('fetch', vi.fn(fakeSupabase))
  vi.stubEnv('VITE_SUPABASE_URL', SUPA + '/')
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-key')
})

describe('accounts', () => {
  it('follows one user across devices, combining study from both', async () => {
    const pc = await device(withLessons('back.cervical'))
    expect(pc.sync.accountsAvailable).toBe(true)
    expect(await pc.sync.createAccount('Ana@Example.com ', 'longpassword1', never)).toBe('signed-in')
    expect(rowLessons('ana@example.com')).toEqual(['back.cervical'])

    const phone = await device(withLessons('back.thoracic'))
    const ask = vi.fn(async () => 'merge' as const)
    await phone.sync.signIn('ana@example.com', 'longpassword1', ask)
    expect(ask).toHaveBeenCalledWith('ana@example.com') // phone had its own study and the account had some too
    expect(phone.lessons()).toEqual(['back.cervical', 'back.thoracic'])
    expect(rowLessons('ana@example.com')).toEqual(['back.cervical', 'back.thoracic'])

    pc.use()
    await pc.sync.syncNow()
    expect(pc.lessons()).toEqual(['back.cervical', 'back.thoracic'])
  })

  it('keeps two people apart on a shared device', async () => {
    const pc = await device(emptyProgress())
    await pc.sync.createAccount('ana@example.com', 'password-ana', never)
    pc.useApp.getState().completeLesson('back.cervical', 1)
    await pc.sync.signOut()
    expect(rowLessons('ana@example.com')).toEqual(['back.cervical']) // uploaded before signing out
    expect(pc.lessons()).toEqual([]) // and the device was cleared
    expect(pc.saved().lessons).toEqual({})
    expect(pc.sync.deviceOwner()).toBeNull()

    await pc.sync.createAccount('ben@example.com', 'password-ben', never)
    expect(pc.lessons()).toEqual([])
    pc.useApp.getState().completeLesson('limb.upper', 1)
    await pc.sync.syncNow()
    expect(rowLessons('ben@example.com')).toEqual(['limb.upper'])
    expect(rowLessons('ana@example.com')).toEqual(['back.cervical'])

    await pc.sync.signOut()
    await pc.sync.signIn('ana@example.com', 'password-ana', never)
    expect(pc.lessons()).toEqual(['back.cervical'])
  })

  it("can leave this device's study out of the account, or cancel", async () => {
    const pc = await device(withLessons('back.cervical'))
    await pc.sync.createAccount('ana@example.com', 'password-ana', never)

    const other = await device(withLessons('thorax.heart'))
    await expect(other.sync.signIn('ana@example.com', 'password-ana', async () => null)).rejects.toThrow(/cancelled/)
    expect(other.lessons()).toEqual(['thorax.heart'])
    expect(other.sync.deviceOwner()).toBeNull()
    expect(rowLessons('ana@example.com')).toEqual(['back.cervical'])

    await other.sync.signIn('ana@example.com', 'password-ana', async () => 'discard')
    expect(other.lessons()).toEqual(['back.cervical'])
    expect(rowLessons('ana@example.com')).toEqual(['back.cervical'])
  })

  it('explains sign-in problems', async () => {
    requireConfirm = true
    const pc = await device(emptyProgress())
    await expect(pc.sync.createAccount('ana@example.com', 'short', never)).rejects.toThrow(/at least 8/)
    expect(await pc.sync.createAccount('ana@example.com', 'password-ana', never)).toBe('confirm-email')
    await expect(pc.sync.signIn('ana@example.com', 'password-ana', never)).rejects.toThrow(/Confirm your email/)
    users[0].confirmed = true
    await expect(pc.sync.signIn('ana@example.com', 'wrong-password', never)).rejects.toThrow('Wrong email or password.')
    await expect(pc.sync.createAccount('ana@example.com', 'password-ana', never)).rejects.toThrow(/already exists/)
    await pc.sync.requestPasswordReset(' Ana@example.com')
    expect(resets).toEqual(['ana@example.com'])
    expect(pc.storage.get('anatomyviz.account')).toBeUndefined()
    // the password itself is never written to the device
    await pc.sync.signIn('ana@example.com', 'password-ana', never)
    expect([...pc.storage.values()].join()).not.toContain('password-ana')
  })

  it('merges instead of overwriting when another device saves at the same moment', async () => {
    const pc = await device(withLessons('back.cervical'))
    await pc.sync.createAccount('ana@example.com', 'password-ana', never)
    pc.useApp.getState().completeLesson('limb.upper', 1)
    beforeNextPatch = () => {
      const row = rows.get('u1')!
      row.data = { ...row.data, lessons: { ...row.data.lessons, 'thorax.heart': { completedAt: '2026-11-30T00:00:00Z', bestScore: 1, attempts: 1 } } }
      row.rev++
    }
    await pc.sync.syncNow()
    expect(rowLessons('ana@example.com')).toEqual(['back.cervical', 'limb.upper', 'thorax.heart'])
    expect(pc.lessons()).toEqual(['back.cervical', 'limb.upper', 'thorax.heart'])
  })

  it('refreshes the session, and asks to sign in again when it can no longer be refreshed', async () => {
    expiresIn = 30 // inside the refresh margin, so every sync refreshes first
    const pc = await device(emptyProgress())
    await pc.sync.createAccount('ana@example.com', 'password-ana', never)
    const before = refreshes
    await pc.sync.syncNow()
    expect(refreshes).toBeGreaterThan(before)
    expect(pc.sync.useSyncStatus).toBeTypeOf('function')

    refresh.clear() // e.g. signed out everywhere
    pc.useApp.getState().completeLesson('back.cervical', 1)
    await pc.sync.syncNow()
    expect(pc.storage.get('anatomyviz.account')).toBeUndefined()
    expect(pc.sync.deviceOwner()?.email).toBe('ana@example.com') // study here still belongs to Ana
    expect(pc.lessons()).toEqual(['back.cervical'])

    // Ana signs in again: her unsynced study is kept and uploaded
    expiresIn = 3600
    await pc.sync.signIn('ana@example.com', 'password-ana', never)
    expect(rowLessons('ana@example.com')).toEqual(['back.cervical'])
  })

  it("never copies one account's study into another's after an expired sign-in", async () => {
    const pc = await device(emptyProgress())
    await pc.sync.createAccount('ana@example.com', 'password-ana', never)
    await pc.sync.signOut()
    await pc.sync.createAccount('ben@example.com', 'password-ben', never)
    pc.useApp.getState().completeLesson('ben.lesson', 1)
    await pc.sync.syncNow()
    access.clear()
    refresh.clear()
    pc.useApp.getState().completeLesson('ben.unsynced', 1)
    await pc.sync.syncNow() // expired

    await pc.sync.signIn('ana@example.com', 'password-ana', never)
    expect(pc.lessons()).toEqual([])
    expect(rowLessons('ana@example.com')).toEqual([])
  })

  it('will not sign out silently while study is unsaved', async () => {
    const pc = await device(emptyProgress())
    await pc.sync.createAccount('ana@example.com', 'password-ana', never)
    pc.useApp.getState().completeLesson('back.cervical', 1)
    offline = true
    await expect(pc.sync.signOut()).rejects.toBeInstanceOf(pc.sync.UnsyncedStudyError)
    expect(pc.lessons()).toEqual(['back.cervical'])
    await pc.sync.signOut(true)
    expect(pc.lessons()).toEqual([])
    expect(pc.storage.get('anatomyviz.account')).toBeUndefined()
  })

  it('changes the password and deletes the account', async () => {
    const pc = await device(withLessons('back.cervical'))
    await pc.sync.createAccount('ana@example.com', 'password-ana', never)
    await pc.sync.changePassword('another-password')
    await pc.sync.signOut()
    await expect(pc.sync.signIn('ana@example.com', 'password-ana', never)).rejects.toThrow('Wrong email or password.')
    await pc.sync.signIn('ana@example.com', 'another-password', never)
    expect(pc.lessons()).toEqual(['back.cervical'])

    await pc.sync.deleteAccount()
    expect(users).toHaveLength(0)
    expect(rows.size).toBe(0)
    expect(pc.lessons()).toEqual(['back.cervical']) // kept on the device
    expect(pc.sync.deviceOwner()).toBeNull()
  })

  it('replaces GitHub token sync on the device', async () => {
    const pc = await device(emptyProgress())
    pc.storage.set('anatomyviz.sync', JSON.stringify({ token: 't', gistId: 'g' }))
    await pc.sync.createAccount('ana@example.com', 'password-ana', never)
    expect(pc.storage.get('anatomyviz.sync')).toBeUndefined()
    await expect(pc.sync.connectSync('ghp_x')).rejects.toThrow(/Sign out first/)
  })
})
