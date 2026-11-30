import { describe, expect, it } from 'vitest'
import { confusable, planLesson, planReview, quizOrder } from '../src/shared/lessonPlan'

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

  it('the final quiz covers every structure once, never in the order taught', () => {
    const order = ['e', 'f', 'd', 'c', 'b', 'a']
    for (let trial = 0; trial < 50; trial++) {
      const steps = planLesson(order, { nameOf: (id) => names[id], hasFacts: () => true })
      const finals = steps.filter((s) => s.kind === 'check' && s.final).map((s: any) => s.id)
      expect([...finals].sort()).toEqual([...order].sort())
      expect(finals).not.toEqual(order)
      // quiz comes after all teaching and before the dissection
      const lastIntro = steps.map((s) => s.kind).lastIndexOf('introduce')
      expect(steps.findIndex((s) => s.kind === 'check' && s.final)).toBeGreaterThan(lastIntro)
    }
  })

  it('quick checks are not just the two most recently introduced structures', () => {
    const order = ['a', 'b', 'c', 'd', 'e', 'f']
    const early = new Set<string>()
    for (let trial = 0; trial < 60; trial++) {
      const steps = planLesson(order, { nameOf: (id) => names[id], hasFacts: () => false })
      const seen: string[] = []
      for (const s of steps) {
        if (s.kind === 'introduce') seen.push(s.id)
        else if (s.kind === 'check' && !s.final && seen.length >= 4 && !seen.slice(-2).includes(s.id)) early.add(s.id)
      }
    }
    expect(early.size).toBeGreaterThan(0)
  })

  it('quizOrder always differs from the taught order, even for 2 items', () => {
    for (let trial = 0; trial < 100; trial++) {
      expect(quizOrder(['x', 'y'])).toEqual(['y', 'x'])
      expect(quizOrder(['a', 'b', 'c'])).not.toEqual(['a', 'b', 'c'])
    }
    expect(quizOrder(['solo'])).toEqual(['solo'])
  })

  it('review of a completed lesson has no teaching, only a shuffled quiz then dissection', () => {
    const order = ['a', 'b', 'c', 'd', 'e', 'f']
    const steps = planReview(order, { nameOf: (id) => names[id], hasFacts: () => true })
    expect(steps.map((s) => s.kind)).toEqual(['overview', ...order.map(() => 'check'), 'dissect', 'summary'])
    const ids = steps.filter((s) => s.kind === 'check').map((s: any) => s.id)
    expect([...ids].sort()).toEqual(order)
    expect(ids).not.toEqual(order)
  })

  it('never asks to click a structure that is too hidden to find', () => {
    const order = ['a', 'b', 'c', 'd', 'e', 'f']
    for (let trial = 0; trial < 50; trial++) {
      const steps = [
        ...planLesson(order, { nameOf: (id) => names[id], hasFacts: () => false, canFind: (id) => id !== 'c' }),
        ...planReview(order, { nameOf: (id) => names[id], hasFacts: () => true, canFind: (id) => id !== 'c' })
      ]
      for (const st of steps) if (st.kind === 'check' && st.id === 'c') expect(st.type).not.toBe('find')
    }
  })
})
