import { describe, expect, it } from 'vitest'
import { relation, relationSentence } from '../src/renderer/src/learning/relations'

// Textbook relationships in anatomical position. The narration must reproduce them from geometry,
// or stay silent when the model is ambiguous — it must NEVER state a wrong direction.
const OPPOSITE: Record<string, string> = {
  lateral: 'medial', medial: 'lateral', superior: 'inferior', inferior: 'superior',
  anterior: 'posterior', posterior: 'anterior', proximal: 'distal', distal: 'proximal', dorsal: 'plantar', plantar: 'dorsal'
}
const clearly = (a: string, b: string, dir: string) => expect(relation(`bone.${a}`, `bone.${b}`)).toBe(dir)
const neverWrong = (a: string, b: string, dir: string) => {
  const r = relation(`bone.${a}`, `bone.${b}`)
  expect([dir, null], `${a} vs ${b} gave ${r}`).toContain(r)
  expect(r).not.toBe(OPPOSITE[dir])
}

describe('geometry-derived relations', () => {
  it('carpals (anatomical position, palms forward)', () => {
    clearly('scaphoid', 'lunate', 'lateral')
    clearly('hamate', 'capitate', 'medial')
    clearly('pisiform', 'triquetral', 'anterior')
    neverWrong('lunate', 'triquetral', 'lateral') // model's carpus is tilted: ambiguous → silent
    neverWrong('trapezium', 'trapezoid', 'lateral')
  })
  it('limbs', () => {
    clearly('radius', 'ulna', 'lateral')
    clearly('humerus', 'radius', 'proximal')
    clearly('fibula', 'tibia', 'lateral')
    neverWrong('patella', 'femur', 'anterior')
  })
  it('axial skeleton', () => {
    clearly('atlas', 'axis', 'superior')
    clearly('fifth_lumbar_vertebra', 'fourth_lumbar_vertebra', 'inferior')
    clearly('manubrium', 'body_of_sternum', 'superior')
  })
  it('foot uses proximal/distal along its length', () => {
    clearly('calcaneus', 'cuboid_bone', 'proximal')
    clearly('first_metatarsal_bone', 'medial_cuneiform_bone', 'distal')
  })
  it('builds a readable sentence without wrong claims', () => {
    const s = relationSentence('bone.lunate', ['bone.scaphoid', 'bone.triquetral'])!
    expect(s).toContain('lunate lies')
    expect(s).toMatch(/medial to the scaphoid/)
    expect(s).not.toMatch(/(lateral to the scaphoid|medial to the triquetral|proximal|distal)/)
  })
})
