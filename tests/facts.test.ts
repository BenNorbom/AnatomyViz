import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { FACTS } from '../src/shared/facts'
import { MANUAL_REVIEW } from '../src/shared/factReview'
import { ALL_LESSONS } from '../src/shared/curriculum'
import { STRUCTURE_FACTS } from '../src/shared/structureFacts'
import { STRUCTURE_REVIEW } from '../src/shared/factReview'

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

describe('organ / vessel / nerve / brain facts review gate', () => {
  const cross = JSON.parse(fs.readFileSync(path.join(__dirname, '../pipeline/out/structure-crosscheck.json'), 'utf8'))
  const taught = [...new Set(ALL_LESSONS.flatMap((l) => l.structures))].filter((id) => !/^(bone|muscle)\./.test(id))
  it('every taught non-musculoskeletal structure has facts, and every fact is for a real structure', () => {
    expect(taught.filter((id) => !STRUCTURE_FACTS[id])).toEqual([])
    expect(Object.keys(STRUCTURE_FACTS).filter((id) => !manifest.structures[id])).toEqual([])
  })
  it('every fact was cross-checked', () => {
    expect(Object.keys(STRUCTURE_FACTS).filter((id) => !cross[id])).toEqual([])
  })
  it('everything that did not agree automatically has a manual review entry', () => {
    const unresolved = Object.entries<any>(cross)
      .filter(([, r]) => r.status !== 'AGREE')
      .map(([id]) => id)
      .filter((id) => !STRUCTURE_REVIEW[id])
    expect(unresolved).toEqual([])
  })
  it('vessels and nerves have a short quiz answer; fields fit their system', () => {
    for (const [id, f] of Object.entries(STRUCTURE_FACTS)) {
      const sys = manifest.structures[id].system
      if (sys === 'artery' || sys === 'vein' || sys === 'nerve') {
        expect(f.from, id).toBeTruthy()
        expect(f.from!.length, id).toBeLessThan(60)
      } else expect(f.from, id).toBeUndefined()
    }
  })
  it('known high-yield facts are stated correctly', () => {
    expect(STRUCTURE_FACTS['artery.celiac_trunk'].where).toMatch(/T12/)
    expect(STRUCTURE_FACTS['artery.superior_mesenteric_artery'].where).toMatch(/L1/)
    expect(STRUCTURE_FACTS['artery.inferior_mesenteric_artery'].where).toMatch(/L3/)
    expect(STRUCTURE_FACTS['artery.abdominal_aorta'].where).toMatch(/L4/)
    expect(STRUCTURE_FACTS['vein.inferior_vena_cava'].where).toMatch(/T8/)
    expect(STRUCTURE_FACTS['organ.esophagus'].where).toMatch(/T10/)
    expect(STRUCTURE_FACTS['vein.great_saphenous_vein'].from).toBe('Femoral vein')
    expect(STRUCTURE_FACTS['vein.small_saphenous_vein'].from).toBe('Popliteal vein')
    expect(STRUCTURE_FACTS['vein.left_renal_vein'].where).toMatch(/anterior to the aorta/)
    expect(STRUCTURE_FACTS['vein.hepatic_portal_vein'].where).toMatch(/superior mesenteric and splenic/)
    expect(STRUCTURE_FACTS['artery.brachiocephalic_artery'].from).toBe('Arch of aorta')
    expect(STRUCTURE_FACTS['artery.vertebral_artery'].from).toBe('Subclavian artery')
    expect(STRUCTURE_FACTS['nerve.trochlear_nerve'].to).toMatch(/Superior oblique/)
    expect(STRUCTURE_FACTS['organ.right_main_bronchus'].relations).toMatch(/shorter and more vertical/)
    expect(STRUCTURE_FACTS['organ.mitral_valve'].relations).toMatch(/Two cusps/)
  })
  it('high-yield nerve facts (v1.3) are stated correctly', () => {
    const F = STRUCTURE_FACTS
    expect(F['nerve.musculocutaneous_nerve'].from).toBe('Lateral cord')
    expect(F['nerve.median_nerve'].from).toBe('Lateral and medial cords')
    expect(F['nerve.ulnar_nerve'].from).toBe('Medial cord')
    expect(F['nerve.axillary_nerve'].from).toBe('Posterior cord')
    expect(F['nerve.radial_nerve'].from).toBe('Posterior cord')
    expect(F['nerve.axillary_nerve'].where).toMatch(/quadrangular space/)
    expect(F['nerve.axillary_nerve'].to).toMatch(/Deltoid and teres minor/)
    expect(F['nerve.radial_nerve'].where).toMatch(/radial \(spiral\) groove/)
    expect(F['nerve.ulnar_nerve'].where).toMatch(/posterior to the medial epicondyle/)
    expect(F['nerve.median_nerve'].where).toMatch(/carpal tunnel/)
    expect(F['nerve.long_thoracic_nerve'].to).toMatch(/Serratus anterior.*winged scapula/)
    expect(F['nerve.superior_trunk_of_brachial_plexus'].from).toBe('C5 and C6 roots')
    expect(F['nerve.inferior_trunk_of_brachial_plexus'].from).toBe('C8 and T1 roots')
    expect(F['nerve.superior_gluteal_nerve'].to).toMatch(/Trendelenburg/)
    expect(F['nerve.sciatic_nerve'].where).toMatch(/below piriformis/)
    expect(F['nerve.common_fibular_nerve'].where).toMatch(/neck of the fibula.*foot drop/)
    expect(F['nerve.deep_fibular_nerve'].to).toMatch(/first web space/)
    expect(F['nerve.femoral_nerve'].where).toMatch(/lateral to the femoral artery/)
    expect(F['nerve.obturator_nerve'].where).toMatch(/obturator canal/)
    expect(F['nerve.left_vagus_nerve'].where).toMatch(/hooks under the arch/)
    expect(F['nerve.right_vagus_nerve'].where).toMatch(/right subclavian artery/)
    expect(F['nerve.abducens_nerve'].to).toMatch(/Lateral rectus/)
    expect(F['nerve.hypoglossal_nerve'].to).toMatch(/except palatoglossus/)
    expect(F['nerve.maxillary_nerve'].where).toMatch(/foramen rotundum/)
    expect(F['cns.spinal_cord'].where).toMatch(/L1–L2/)
  })
})
