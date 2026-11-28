import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { CURRICULUM, ALL_LESSONS } from '../src/shared/curriculum'
import { AnswerMatcher } from '../src/shared/answerMatch'
import { EXCLUDED_KEYWORDS } from '../pipeline/catalog'

const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/renderer/src/data/manifest.json'), 'utf8'))

describe('curriculum ↔ manifest', () => {
  it('every lesson structure exists in the 3D manifest', () => {
    const missing: string[] = []
    for (const l of ALL_LESSONS) for (const s of l.structures) if (!manifest.structures[s]) missing.push(`${l.id}: ${s}`)
    expect(missing).toEqual([])
  })

  it('lesson ids are unique and no lesson repeats a structure', () => {
    const ids = ALL_LESSONS.map((l) => l.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const l of ALL_LESSONS) expect(new Set(l.structures).size, l.id).toBe(l.structures.length)
  })

  it('has units in course order', () => {
    expect(CURRICULUM.map((u) => u.id)).toEqual(['back', 'upper_limb', 'thorax', 'abdomen', 'pelvis', 'lower_limb', 'head_neck'])
  })
})

describe('exclusions (no genital/sexual organs, no skin)', () => {
  it('no excluded term appears in any structure or mesh name', () => {
    const bad: string[] = []
    for (const s of Object.values<any>(manifest.structures)) if (EXCLUDED_KEYWORDS.test(s.name) || EXCLUDED_KEYWORDS.test(s.fmaName)) bad.push(s.name)
    for (const m of Object.values<any>(manifest.meshes)) if (EXCLUDED_KEYWORDS.test(m.fmaName)) bad.push(m.fmaName)
    expect(bad).toEqual([])
  })

  it('GLB node names are all manifest meshes (nothing extra shipped)', () => {
    for (const bundle of ['bones', 'muscles']) {
      const buf = fs.readFileSync(path.join(__dirname, `../src/renderer/public/models/${bundle}.glb`))
      const jsonLen = buf.readUInt32LE(12)
      const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'))
      for (const n of gltf.nodes) expect(manifest.meshes[n.name], `${bundle}: ${n.name}`).toBeDefined()
    }
  })

  it('only bones and muscles are shipped', () => {
    const systems = new Set(Object.values<any>(manifest.structures).map((s) => s.system))
    expect([...systems].sort()).toEqual(['bone', 'muscle'])
  })
})

describe('answer matching over the real catalog', () => {
  const structs = Object.values<any>(manifest.structures)
  const m = new AnswerMatcher(structs.map((s) => ({ id: s.id, name: s.fmaName, synonyms: s.synonyms })))
  it('every structure is answerable by its own name', () => {
    const fails = structs.filter((s) => !m.check(s.fmaName, s.id).correct).map((s) => s.id)
    expect(fails).toEqual([])
  })
  it('real confusable pairs are rejected', () => {
    const pairs: [string, string][] = [
      ['teres minor', 'muscle.teres_major'],
      ['rhomboid minor', 'muscle.rhomboid_major'],
      ['flexor digitorum profundus', 'muscle.flexor_digitorum_superficialis'],
      ['extensor carpi radialis brevis', 'muscle.extensor_carpi_radialis_longus'],
      ['gluteus minimus', 'muscle.gluteus_medius'],
      ['adductor brevis', 'muscle.adductor_longus'],
      ['vastus medialis', 'muscle.vastus_lateralis'],
      ['scalenus medius', 'muscle.scalenus_anterior'],
      ['superior oblique', 'muscle.inferior_oblique'],
      ['internal oblique', 'muscle.external_oblique'],
      ['fibularis brevis', 'muscle.fibularis_longus'],
      ['fifth thoracic vertebra', 'bone.sixth_thoracic_vertebra'],
      ['axis', 'bone.atlas'],
      ['trapezoid', 'bone.trapezium']
    ]
    for (const [ans, target] of pairs) expect(m.check(ans, target).correct, `${ans} vs ${target}`).toBe(false)
  })
  it('accepts common synonyms', () => {
    expect(m.check('peroneus longus', 'muscle.fibularis_longus').correct).toBe(true)
    expect(m.check('quadratus plantae', 'muscle.flexor_accessorius').correct).toBe(true)
    expect(m.check('C1', 'bone.atlas').correct).toBe(true)
    expect(m.check('T6', 'bone.sixth_thoracic_vertebra').correct).toBe(true)
    expect(m.check('os coxae', 'bone.hip_bone').correct).toBe(true)
    expect(m.check('triquetrum', 'bone.triquetral').correct).toBe(true)
  })
})
