import { describe, expect, it, beforeEach } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { ProgressStore } from '../src/main/progressStore'
import { CURRENT_SCHEMA_VERSION, emptyProgress } from '../src/shared/progress'

let dir: string
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'anatomyviz-test-'))
})

describe('ProgressStore', () => {
  it('starts empty when no file exists', () => {
    const r = new ProgressStore(dir).load()
    expect(r.readOnly).toBe(false)
    expect(r.data.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(Object.keys(r.data.items)).toHaveLength(0)
  })

  it('round-trips data across store instances (simulates app restart/update)', () => {
    const s1 = new ProgressStore(dir)
    const d = s1.load().data
    d.lessons['ul.rotator_cuff'] = { completedAt: '2026-11-28T00:00:00Z', bestScore: 0.9, attempts: 1 }
    d.notes['muscle.supraspinatus'] = 'initiates abduction'
    expect(s1.save(d).ok).toBe(true)
    const r = new ProgressStore(dir).load()
    expect(r.data.lessons['ul.rotator_cuff'].bestScore).toBe(0.9)
    expect(r.data.notes['muscle.supraspinatus']).toBe('initiates abduction')
  })

  it('writes atomically (no tmp file left behind) and makes a daily backup', () => {
    const s = new ProgressStore(dir)
    s.save(s.load().data)
    expect(fs.existsSync(path.join(dir, 'progress.json.tmp'))).toBe(false)
    const backups = fs.readdirSync(path.join(dir, 'backups'))
    expect(backups.some((f) => f.startsWith('progress-daily-'))).toBe(true)
  })

  it('migrates a v0 file and keeps a pre-migration backup', () => {
    fs.writeFileSync(
      path.join(dir, 'progress.json'),
      JSON.stringify({ items: { 'bone.humerus:identify': { seen: 3 } }, lessons: {} })
    )
    const r = new ProgressStore(dir).load()
    expect(r.data.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect((r.data.items['bone.humerus:identify'] as any).seen).toBe(3)
    expect(r.data.settings.medSchoolStart).toBe('') // default settings filled in (no goal date)
    const backups = fs.readdirSync(path.join(dir, 'backups'))
    expect(backups.some((f) => f.includes('pre-migration-v0'))).toBe(true)
  })

  it('opens a newer-schema file read-only and refuses to overwrite it', () => {
    const future = { ...emptyProgress(), schemaVersion: CURRENT_SCHEMA_VERSION + 1, futureField: 1 }
    fs.writeFileSync(path.join(dir, 'progress.json'), JSON.stringify(future))
    const s = new ProgressStore(dir)
    const r = s.load()
    expect(r.readOnly).toBe(true)
    expect(r.warning).toBeTruthy()
    expect(s.save(emptyProgress()).ok).toBe(false)
    const onDisk = JSON.parse(fs.readFileSync(path.join(dir, 'progress.json'), 'utf8'))
    expect(onDisk.futureField).toBe(1)
  })

  it('recovers from a corrupt file using the newest backup', () => {
    const s = new ProgressStore(dir)
    const d = s.load().data
    d.notes['x'] = 'keep me'
    s.save(d)
    fs.writeFileSync(path.join(dir, 'progress.json'), '{ not json')
    const r = new ProgressStore(dir).load()
    expect(r.data.notes['x']).toBe('keep me')
  })

  it('exports and imports', () => {
    const s = new ProgressStore(dir)
    const d = s.load().data
    d.notes['a'] = 'b'
    s.save(d)
    const out = path.join(dir, 'export.json')
    s.exportTo(out)
    const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'anatomyviz-test2-'))
    const s2 = new ProgressStore(dir2)
    s2.load()
    const r = s2.importFrom(out)
    expect(r.data.notes['a']).toBe('b')
  })
})
