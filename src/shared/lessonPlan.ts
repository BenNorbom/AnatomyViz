// Turns a lesson into an interleaved teach → check sequence (pure, unit-tested).
//   introduce 2 → quick check (sometimes reaching back to an earlier structure: spacing)
//   look-alike pairs → side-by-side contrast once both are known, then a discrimination check
//   finish with a dissection (peel outermost → deepest, naming each) and a summary.
import { tokens } from './answerMatch'

/** 'from': artery arises from / vein drains into / nerve arises from (non-muscle structures) */
export type CheckType = 'find' | 'name' | 'nerve' | 'origin' | 'insertion' | 'from'
export type Step =
  | { kind: 'overview' }
  | { kind: 'introduce'; id: string; n: number }
  | { kind: 'contrast'; a: string; b: string }
  | { kind: 'check'; type: CheckType; id: string }
  | { kind: 'dissect' }
  | { kind: 'summary' }

/** Pairs that are classic mix-ups but differ in more than one word. */
const EXTRA_PAIRS: [string, string][] = [
  ['semitendinosus', 'semimembranosus'],
  ['supraspinatus', 'infraspinatus'],
  ['brachialis', 'brachioradialis'],
  ['trapezium', 'trapezoid'],
  ['atlas', 'axis'],
  ['radius', 'ulna'],
  ['tibia', 'fibula'],
  ['scaphoid', 'lunate'],
  ['zygomaticus major', 'zygomaticus minor'],
  ['levator labii superioris', 'levator labii superioris alaeque nasi'],
  ['gemellus superior', 'gemellus inferior']
]

export function confusable(a: string, b: string): boolean {
  const la = a.toLowerCase()
  const lb = b.toLowerCase()
  if (EXTRA_PAIRS.some(([x, y]) => (la === x && lb === y) || (la === y && lb === x))) return true
  const ta = tokens(a)
  const tb = tokens(b)
  if (ta.length < 2 || ta.length !== tb.length) return false
  const onlyA = ta.filter((t) => !tb.includes(t))
  const onlyB = tb.filter((t) => !ta.includes(t))
  return onlyA.length === 1 && onlyB.length === 1
}

export interface PlanOptions {
  nameOf(id: string): string
  hasFacts(id: string): boolean
  /** structure has a short 'from' fact (vessels, nerves) */
  hasFrom?(id: string): boolean
  random?: () => number
  maxContrasts?: number
}

export function planLesson(order: string[], o: PlanOptions): Step[] {
  const rnd = o.random ?? Math.random
  const steps: Step[] = [{ kind: 'overview' }]
  const introduced: string[] = []
  const contrasted = new Set<string>()
  let contrasts = 0
  let typeCursor = 0
  const lastType = new Map<string, CheckType>()

  const pickType = (id: string): CheckType => {
    const facts = o.hasFacts(id)
    const cycle: CheckType[] = facts
      ? ['find', 'nerve', 'name', 'insertion', 'find', 'origin']
      : o.hasFrom?.(id)
        ? ['find', 'from', 'name', 'find']
        : ['find', 'name']
    for (let k = 0; k < cycle.length; k++) {
      const t = cycle[(typeCursor + k) % cycle.length]
      if (t !== lastType.get(id)) {
        typeCursor = (typeCursor + k + 1) % cycle.length
        lastType.set(id, t)
        return t
      }
    }
    return 'find'
  }

  order.forEach((id, i) => {
    introduced.push(id)
    steps.push({ kind: 'introduce', id, n: i + 1 })
    // contrast with an already-introduced look-alike
    const twin = introduced.slice(0, -1).find((x) => confusable(o.nameOf(x), o.nameOf(id)))
    if (twin && !contrasted.has(twin) && contrasts < (o.maxContrasts ?? 3)) {
      contrasted.add(twin).add(id)
      contrasts++
      steps.push({ kind: 'contrast', a: twin, b: id })
      steps.push({ kind: 'check', type: 'find', id: rnd() < 0.5 ? twin : id })
    }
    const last = i === order.length - 1
    if ((i + 1) % 2 === 0 || last) {
      const recent = introduced.slice(-2)
      let target = recent[Math.floor(rnd() * recent.length)]
      if (introduced.length >= 4 && rnd() < 0.35) target = introduced[Math.floor(rnd() * (introduced.length - 2))] // spaced retrieval
      steps.push({ kind: 'check', type: pickType(target), id: target })
    }
  })
  steps.push({ kind: 'dissect' }, { kind: 'summary' })
  return steps
}
