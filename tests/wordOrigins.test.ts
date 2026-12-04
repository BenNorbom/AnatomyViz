import { describe, it, expect } from 'vitest'
import { WORD_ORIGINS, originsOf } from '../src/shared/wordOrigins'
import { ALL_LESSONS } from '../src/shared/curriculum'
import manifest from '../src/renderer/src/data/manifest.json'

describe('word origins', () => {
  it('every entry has source words and a meaning, with balanced italics markers', () => {
    const bad = Object.entries(WORD_ORIGINS).filter(([, o]) => !o.parts.trim() || !o.meaning.trim() || o.parts.split('*').length % 2 === 0)
    expect(bad.map(([w]) => w)).toEqual([])
  })
  it('explains the words of a name, in order, each once', () => {
    expect(originsOf('Interosseous membrane of forearm').map((x) => x.word)).toEqual(['Interosseous', 'membrane'])
    expect(originsOf('Extensor carpi radialis longus').map((x) => x.word)).toEqual(['Extensor', 'carpi', 'radialis', 'longus'])
    expect(originsOf('Left hand')).toEqual([])
  })
  it('most taught structures get at least one word explained', () => {
    const S = (manifest as any).structures
    const ids = [...new Set(ALL_LESSONS.flatMap((l) => l.structures))].filter((id) => S[id])
    const without = ids.filter((id) => !originsOf(S[id].name).length)
    // plain-English names (e.g. "Left lung", "Spinal cord") need nothing; keep this from silently growing
    expect(without.length / ids.length).toBeLessThan(0.12)
  })
})
