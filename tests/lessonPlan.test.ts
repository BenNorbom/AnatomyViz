import { describe, expect, it } from 'vitest'
import { confusable, planLesson } from '../src/shared/lessonPlan'

const names: Record<string, string> = {
  a: 'Deltoid',
  b: 'Supraspinatus',
  c: 'Infraspinatus',
  d: 'Teres minor',
  e: 'Subscapularis',
  f: 'Teres major'
}
const seq = (vals: number[]) => {
  let i = 0
  return () => vals[i++ % vals.length]
}

describe('lesson planner', () => {
  it('detects look-alikes', () => {
    expect(confusable('Teres major', 'Teres minor')).toBe(true)
    expect(confusable('Extensor carpi radialis longus', 'Extensor carpi radialis brevis')).toBe(true)
    expect(confusable('Flexor digitorum superficialis', 'Flexor digitorum profundus')).toBe(true)
    expect(confusable('Supraspinatus', 'Infraspinatus')).toBe(true)
    expect(confusable('Deltoid', 'Teres major')).toBe(false)
    expect(confusable('Biceps brachii', 'Triceps brachii')).toBe(true)
  })

  it('interleaves introductions and checks, contrasts look-alikes, ends with dissection', () => {
    const steps = planLesson(['e', 'f', 'd', 'c', 'b', 'a'], { nameOf: (id) => names[id], hasFacts: () => true, random: seq([0.1, 0.9, 0.5]) })
    const kinds = steps.map((s) => s.kind)
    expect(kinds[0]).toBe('overview')
    expect(kinds.slice(-2)).toEqual(['dissect', 'summary'])
    // never more than 2 introductions in a row without a check or contrast
    let run = 0
    for (const k of kinds) {
      run = k === 'introduce' ? run + 1 : 0
      expect(run).toBeLessThanOrEqual(2)
    }
    // teres minor introduced after teres major → contrast step pairs them
    const contrast = steps.find((s) => s.kind === 'contrast') as any
    expect([contrast.a, contrast.b].sort()).toEqual(['d', 'f'])
    // supraspinatus/infraspinatus also contrasted
    expect(steps.filter((s) => s.kind === 'contrast')).toHaveLength(2)
    // every structure is introduced exactly once and in order
    expect(steps.filter((s) => s.kind === 'introduce').map((s: any) => s.id)).toEqual(['e', 'f', 'd', 'c', 'b', 'a'])
    // checks only ask about already-introduced structures
    const seen = new Set<string>()
    for (const s of steps) {
      if (s.kind === 'introduce') seen.add(s.id)
      if (s.kind === 'check') expect(seen.has(s.id)).toBe(true)
    }
  })

  it('bone lessons (no facts) only use find/name checks', () => {
    const steps = planLesson(['a', 'b', 'c', 'd'], { nameOf: (id) => names[id], hasFacts: () => false })
    for (const s of steps) if (s.kind === 'check') expect(['find', 'name']).toContain(s.type)
  })
})
