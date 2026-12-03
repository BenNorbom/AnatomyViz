// Two simulated devices syncing through a fake GitHub Gist API.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyProgress, type ProgressData } from '../src/shared/progress'

let gists: Record<string, { files: Record<string, { content: string }> }> = {}
let patches = 0

function fakeFetch(url: string, init: RequestInit = {}) {
  const u = new URL(url)
  const auth = (init.headers as Record<string, string>)?.Authorization
  const json = (status: number, body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status }))
  if (auth !== 'Bearer good') return json(401, { message: 'Bad credentials' })
  const method = init.method ?? 'GET'
  if (u.pathname === '/user') return json(200, { login: 'ben' })
  if (u.pathname === '/gists' && method === 'GET') return json(200, Object.entries(gists).map(([id, g]) => ({ id, files: g.files })))
  if (u.pathname === '/gists' && method === 'POST') {
    const id = `g${Object.keys(gists).length + 1}`
    gists[id] = { files: JSON.parse(String(init.body)).files }
    return json(201, { id })
  }
  const m = u.pathname.match(/^\/gists\/(\w+)$/)
  if (m && gists[m[1]]) {
    if (method === 'PATCH') {
      patches++
      Object.assign(gists[m[1]].files, JSON.parse(String(init.body)).files)
    }
    return json(200, { id: m[1], files: Object.fromEntries(Object.entries(gists[m[1]].files).map(([k, f]) => [k, { ...f, truncated: false }])) })
  }
  return json(404, { message: 'Not Found' })
}

/** Load a fresh copy of the app's store + sync module with its own storage and saved progress. */
async function device(initial: ProgressData) {
  vi.resetModules()
  const storage = new Map<string, string>()
  let saved = initial
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => void storage.set(k, v),
    removeItem: (k: string) => void storage.delete(k)
  })
  vi.stubGlobal('document', { addEventListener() {}, visibilityState: 'visible' })
  vi.stubGlobal('window', {
    addEventListener() {},
    anatomy: {
      loadProgress: async () => ({ data: structuredClone(saved), readOnly: false, path: '' }),
      saveProgress: async (d: ProgressData) => ((saved = structuredClone(d)), { ok: true }),
      saveProgressSync: (d: ProgressData) => ((saved = structuredClone(d)), { ok: true })
    }
  })
  const { useApp } = await import('../src/renderer/src/state/store')
  const sync = await import('../src/renderer/src/state/sync')
  await useApp.getState().load()
  const env = { storage, doc: globalThis.document, win: globalThis.window }
  // re-install this device's globals before each action (the other device may have replaced them)
  const use = () => {
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => env.storage.get(k) ?? null,
      setItem: (k: string, v: string) => void env.storage.set(k, v),
      removeItem: (k: string) => void env.storage.delete(k)
    })
    vi.stubGlobal('document', env.doc)
    vi.stubGlobal('window', env.win)
  }
  return { useApp, sync, use, saved: () => saved }
}

const progressWith = (f: (p: ProgressData) => void) => {
  const p = emptyProgress(new Date('2026-11-01T00:00:00Z'))
  f(p)
  return p
}

beforeEach(() => {
  gists = {}
  patches = 0
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval'] })
  vi.stubGlobal('fetch', vi.fn(fakeFetch))
})

describe('progress sync', () => {
  it('merges two devices that both have study, and both end up identical', async () => {
    const pc = await device(progressWith((p) => (p.lessons['back.cervical'] = { completedAt: '2026-11-20T00:00:00Z', bestScore: 1, attempts: 1 })))
    pc.use()
    await pc.sync.connectSync('good')
    expect(Object.keys(gists)).toHaveLength(1)

    const phone = await device(progressWith((p) => (p.lessons['back.thoracic'] = { completedAt: '2026-11-21T00:00:00Z', bestScore: 0.9, attempts: 2 })))
    phone.use()
    await phone.sync.connectSync('good')
    expect(Object.keys(gists)).toHaveLength(1) // found the existing gist instead of making a second
    expect(Object.keys(phone.useApp.getState().progress.lessons).sort()).toEqual(['back.cervical', 'back.thoracic'])

    pc.use()
    await pc.sync.syncNow()
    expect(Object.keys(pc.useApp.getState().progress.lessons).sort()).toEqual(['back.cervical', 'back.thoracic'])
    await vi.advanceTimersByTimeAsync(1000) // debounced local save
    expect(Object.keys(pc.saved().lessons).sort()).toEqual(['back.cervical', 'back.thoracic'])
  })

  it('does not upload again when nothing changed', async () => {
    const pc = await device(progressWith((p) => (p.notes.x = 'n')))
    pc.use()
    await pc.sync.connectSync('good')
    const before = patches
    await pc.sync.syncNow()
    await pc.sync.syncNow()
    expect(patches).toBe(before)
  })

  it('syncs automatically a short while after studying', async () => {
    const pc = await device(emptyProgress())
    pc.use()
    await pc.sync.connectSync('good')
    pc.sync.startSync()
    pc.useApp.getState().answer('bone.atlas', 'identify', true, 1200)
    await vi.advanceTimersByTimeAsync(25_000)
    const content = JSON.parse(Object.values(gists)[0].files['anatomyviz-progress.json'].content)
    expect(content.items['bone.atlas:identify']).toBeTruthy()
  })

  it('reports a bad token without connecting', async () => {
    const pc = await device(emptyProgress())
    pc.use()
    await expect(pc.sync.connectSync('nope')).rejects.toThrow(/token/)
    expect(localStorage.getItem('anatomyviz.sync')).toBeNull()
  })
})
