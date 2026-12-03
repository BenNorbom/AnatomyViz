import { describe, expect, it } from 'vitest'
import { emptyProgress, type ItemProgress, type ProgressData } from '../src/shared/progress'
import { mergeProgress, sameProgress } from '../src/shared/progressMerge'

const item = (lastSeen: string, seen: number, reps = seen): ItemProgress => ({
  card: { due: lastSeen, stability: reps, difficulty: 5, elapsed_days: 0, scheduled_days: 1, learning_steps: 0, reps, lapses: 0, state: 2, last_review: lastSeen },
  seen,
  correct: seen,
  lastResult: true,
  lastSeen
})

function doc(updatedAt: string, f: (p: ProgressData) => void = () => {}): ProgressData {
  const p = emptyProgress(new Date('2026-11-01T00:00:00Z'))
  p.updatedAt = updatedAt
  f(p)
  return p
}

describe('mergeProgress', () => {
  it('keeps study from both devices and the most recent review of each item', () => {
    const phone = doc('2026-12-02T10:00:00Z', (p) => {
      p.items['bone.atlas:identify'] = item('2026-12-02T09:00:00Z', 3)
      p.items['bone.axis:identify'] = item('2026-12-01T09:00:00Z', 9)
    })
    const pc = doc('2026-12-01T20:00:00Z', (p) => {
      p.items['bone.axis:identify'] = item('2026-12-01T19:00:00Z', 4)
      p.items['muscle.deltoid:locate'] = item('2026-11-30T09:00:00Z', 2)
    })
    const m = mergeProgress(phone, pc)
    expect(Object.keys(m.items).sort()).toEqual(['bone.atlas:identify', 'bone.axis:identify', 'muscle.deltoid:locate'])
    expect(m.items['bone.axis:identify'].seen).toBe(4) // PC reviewed it later
    expect(m.updatedAt).toBe('2026-12-02T10:00:00Z')
  })

  it('is symmetric for items, lessons and activity', () => {
    const a = doc('2026-12-02T10:00:00Z', (p) => {
      p.items['x:identify'] = item('2026-12-02T09:00:00Z', 1)
      p.lessons['back.cervical'] = { completedAt: '2026-12-01T00:00:00Z', bestScore: 0.8, attempts: 1 }
      p.activity['2026-12-02'] = 5
    })
    const b = doc('2026-12-01T10:00:00Z', (p) => {
      p.items['x:identify'] = item('2026-12-01T09:00:00Z', 7)
      p.lessons['back.cervical'] = { completedAt: '2026-11-30T00:00:00Z', bestScore: 1, attempts: 3 }
      p.activity['2026-12-02'] = 2
      p.activity['2026-12-01'] = 4
    })
    const ab = mergeProgress(a, b)
    const ba = mergeProgress(b, a)
    expect(ab.items).toEqual(ba.items)
    expect(ab.lessons).toEqual(ba.lessons)
    expect(ab.activity).toEqual(ba.activity)
    expect(ab.lessons['back.cervical']).toEqual({ completedAt: '2026-12-01T00:00:00Z', bestScore: 1, attempts: 3 })
    expect(ab.activity).toEqual({ '2026-12-02': 5, '2026-12-01': 4 })
  })

  it('takes settings from whichever device changed them last', () => {
    const a = doc('2026-12-02T10:00:00Z', (p) => {
      p.settings.newPerDay = 30
      p.settingsUpdatedAt = '2026-11-20T00:00:00Z'
    })
    const b = doc('2026-12-01T10:00:00Z', (p) => {
      p.settings.nameItMode = 'choice'
      p.settingsUpdatedAt = '2026-11-25T00:00:00Z'
    })
    const m = mergeProgress(a, b)
    expect(m.settings.nameItMode).toBe('choice')
    expect(m.settings.newPerDay).toBe(15)
    expect(m.settingsUpdatedAt).toBe('2026-11-25T00:00:00Z')
  })

  it('keeps local settings when neither side has changed them', () => {
    const a = doc('2026-12-01T10:00:00Z', (p) => (p.settings.newPerDay = 20))
    const b = doc('2026-12-02T10:00:00Z')
    expect(mergeProgress(a, b).settings.newPerDay).toBe(20)
    expect('settingsUpdatedAt' in mergeProgress(a, b)).toBe(false)
  })

  it('unions notes, newer copy wins a conflict', () => {
    const a = doc('2026-12-02T10:00:00Z', (p) => (p.notes = { s1: 'phone', s2: 'only phone' }))
    const b = doc('2026-12-01T10:00:00Z', (p) => (p.notes = { s1: 'pc', s3: 'only pc' }))
    expect(mergeProgress(a, b).notes).toEqual({ s1: 'phone', s2: 'only phone', s3: 'only pc' })
    expect(mergeProgress(b, a).notes).toEqual({ s1: 'phone', s2: 'only phone', s3: 'only pc' })
  })

  it('merging a copy with itself changes nothing', () => {
    const a = doc('2026-12-02T10:00:00Z', (p) => {
      p.items['x:identify'] = item('2026-12-02T09:00:00Z', 1)
      p.notes.s = 'n'
    })
    expect(sameProgress(mergeProgress(a, structuredClone(a)), a)).toBe(true)
  })

  it('keeps the earliest createdAt', () => {
    const a = doc('2026-12-02T10:00:00Z', (p) => (p.createdAt = '2026-11-10T00:00:00Z'))
    const b = doc('2026-12-01T10:00:00Z', (p) => (p.createdAt = '2026-11-05T00:00:00Z'))
    expect(mergeProgress(a, b).createdAt).toBe('2026-11-05T00:00:00Z')
    expect(mergeProgress(b, a).createdAt).toBe('2026-11-05T00:00:00Z')
  })
})

describe('sameProgress', () => {
  it('ignores key order and the save timestamp', () => {
    const a = doc('2026-12-02T10:00:00Z', (p) => (p.notes = { a: '1', b: '2' }))
    const b = doc('2026-12-03T10:00:00Z', (p) => (p.notes = { b: '2', a: '1' }))
    expect(sameProgress(a, b)).toBe(true)
    b.notes.c = '3'
    expect(sameProgress(a, b)).toBe(false)
  })
})
