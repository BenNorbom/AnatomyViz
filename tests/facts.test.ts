import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { FACTS } from '../src/shared/facts'
import { MANUAL_REVIEW } from '../src/shared/factReview'
import { ALL_LESSONS } from '../src/shared/curriculum'

const cross = JSON.parse(fs.readFileSync(path.join(__dirname, '../pipeline/out/fact-crosscheck.json'), 'utf8'))
const attach = fs.readFileSync(path.join(__dirname, '../pipeline/out/attachment-crosscheck.md'), 'utf8')
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/renderer/src/data/manifest.json'), 'utf8'))

describe('muscle facts review gate (unreviewed facts never ship)', () => {
  it('every fact was cross-checked', () => {
    const missing = Object.keys(FACTS).filter((id) => !cross[id])
    expect(missing).toEqual([])
  })
  it('every innervation that did not agree automatically has a manual review entry', () => {
    const unresolved = Object.entries<any>(cross)
      .filter(([, r]) => r.status !== 'AGREE')
      .map(([id]) => id)
      .filter((id) => !MANUAL_REVIEW[id])
    expect(unresolved).toEqual([])
  })
  it('every flagged attachment has a manual review entry', () => {
    const flagged = [...attach.matchAll(/^\| ([^|]+) \| (?:ORIGIN\?|\s*INSERTION\?)/gm)].map((m) => m[1].trim())
    const byName = new Map(Object.values<any>(manifest.structures).map((s) => [s.name, s.id]))
    const unresolved = flagged.filter((n) => !MANUAL_REVIEW[byName.get(n)])
    expect(unresolved).toEqual([])
  })
  it('every taught muscle has facts and every fact refers to a real structure', () => {
    const taughtMuscles = [...new Set(ALL_LESSONS.flatMap((l) => l.structures))].filter((id) => id.startsWith('muscle.'))
    expect(taughtMuscles.filter((id) => !FACTS[id])).toEqual([])
    expect(Object.keys(FACTS).filter((id) => !manifest.structures[id])).toEqual([])
  })
  it('known high-yield facts are stated correctly', () => {
    expect(FACTS['muscle.deltoid'].n).toMatch(/Axillary/)
    expect(FACTS['muscle.lateral_rectus'].n).toMatch(/Abducent.*CN VI/)
    expect(FACTS['muscle.superior_oblique'].n).toMatch(/Trochlear.*CN IV/)
    expect(FACTS['muscle.buccinator'].n).toMatch(/^Facial nerve/)
    expect(FACTS['muscle.tensor_veli_palatini'].n).toMatch(/CN V3/)
    expect(FACTS['muscle.stylopharyngeus'].n).toMatch(/Glossopharyngeal/)
    expect(FACTS['muscle.posterior_crico_arytenoid'].a).toMatch(/only abductor/)
    expect(FACTS['muscle.cricothyroid'].n).toMatch(/External laryngeal/)
    expect(FACTS['muscle.latissimus_dorsi'].n).toMatch(/Thoracodorsal/)
    expect(FACTS['muscle.serratus_anterior'].n).toMatch(/Long thoracic/)
    expect(FACTS['muscle.flexor_digitorum_profundus'].n).toMatch(/ulnar[\s\S]*anterior interosseous/)
    expect(FACTS['muscle.gluteus_maximus'].n).toMatch(/Inferior gluteal/)
    expect(FACTS['muscle.biceps_femoris'].n).toMatch(/common fibular/)
  })
})
