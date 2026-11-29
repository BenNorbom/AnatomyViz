// Strict-but-fair answer checking for typed anatomy names.
//
// Accuracy rules:
//  1. Each typed word is snapped to the nearest word in the catalog vocabulary, but only
//     within a small, length-scaled typo budget, and only if that nearest word is unique.
//  2. The resulting multiset of words must EXACTLY equal the target name (or a synonym).
//     So "teres minor" can never be accepted for "teres major": "minor" is itself a valid
//     vocabulary word, so it is not "corrected", and the word sets differ.
//  3. Word order is ignored ("superior gemellus" == "gemellus superior").
//  4. "right"/"left" are ignored for paired structures ("left biceps" is fine for biceps), but are
//     part of the identity when the target's own name carries a side (upper lobe of right lung,
//     left renal vein): then the typed side must match.

const SIDES = new Set(['right', 'left'])
const STOP = new Set(['muscle', 'muscles', 'm', 'mm', 'musculus', 'the', 'bone', 'os'])

/** Content words, side words removed (used for confusability). */
export function tokens(s: string): string[] {
  return sidedTokens(s).filter((t) => !SIDES.has(t))
}

/** Content words, side words kept. */
export function sidedTokens(s: string): string[] {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((t) => t && !STOP.has(t))
}

/** Optimal string alignment (Damerau-Levenshtein with adjacent transpositions). */
export function editDistance(a: string, b: string): number {
  const m = a.length
  const n = b.length
  const d: number[][] = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)])
  for (let j = 0; j <= n; j++) d[0][j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
      }
    }
  }
  return d[m][n]
}

function budget(len: number): number {
  if (len <= 4) return 0
  if (len <= 7) return 1
  return 2
}

export interface MatchTarget {
  id: string
  name: string
  synonyms?: string[]
}

export interface MatchResult {
  correct: boolean
  /** true when accepted only after correcting a spelling slip */
  spellingCorrected: boolean
  /** id of another catalog structure the answer exactly names, if any (useful feedback) */
  matchedOtherId?: string
}

export class AnswerMatcher {
  private vocab = new Set<string>()
  private keyToIds = new Map<string, Set<string>>()

  constructor(private catalog: MatchTarget[]) {
    for (const t of catalog) {
      for (const n of [t.name, ...(t.synonyms ?? [])]) {
        const tk = sidedTokens(n)
        tk.forEach((w) => this.vocab.add(w))
        // a side word is identity only when the name itself carries one
        const key = tk.slice().sort().join(' ')
        if (!this.keyToIds.has(key)) this.keyToIds.set(key, new Set())
        this.keyToIds.get(key)!.add(t.id)
      }
    }
  }

  private snap(word: string): { word: string; corrected: boolean } {
    if (this.vocab.has(word)) return { word, corrected: false }
    const b = budget(word.length)
    if (b === 0) return { word, corrected: false }
    let best: string | null = null
    let bestD = Infinity
    let tie = false
    for (const v of this.vocab) {
      if (Math.abs(v.length - word.length) > b) continue
      const dd = editDistance(word, v)
      if (dd < bestD) {
        bestD = dd
        best = v
        tie = false
      } else if (dd === bestD) tie = true
    }
    if (best && bestD <= b && !tie) return { word: best, corrected: true }
    return { word, corrected: false }
  }

  check(answer: string, targetId: string): MatchResult {
    const raw = sidedTokens(answer)
    if (raw.every((w) => SIDES.has(w))) return { correct: false, spellingCorrected: false }
    let corrected = false
    const snapped = raw.map((w) => {
      const s = this.snap(w)
      if (s.corrected) corrected = true
      return s.word
    })
    const key = snapped.slice().sort().join(' ')
    let ids = this.keyToIds.get(key)
    // a side word the catalog doesn't need for this name (paired structure): ignore it
    if (!ids && snapped.some((w) => SIDES.has(w))) ids = this.keyToIds.get(snapped.filter((w) => !SIDES.has(w)).sort().join(' '))
    if (ids?.has(targetId)) return { correct: true, spellingCorrected: corrected }
    const other = ids ? [...ids][0] : undefined
    return { correct: false, spellingCorrected: false, matchedOtherId: other }
  }
}
