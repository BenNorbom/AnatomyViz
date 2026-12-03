import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { CURRICULUM, ALL_LESSONS } from '../src/shared/curriculum'
import { AnswerMatcher } from '../src/shared/answerMatch'
import { EXCLUDED_KEYWORDS } from '../pipeline/catalog'
import { SYSTEMS, SYSTEM_IDS } from '../src/shared/systems'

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
    expect(CURRICULUM.map((u) => u.id)).toEqual(['back', 'upper_limb', 'thorax', 'abdomen', 'pelvis', 'lower_limb', 'head_neck', 'neuro'])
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
    for (const bundle of SYSTEMS.map((x) => x.bundle)) {
      const buf = fs.readFileSync(path.join(__dirname, `../src/renderer/public/models/${bundle}.glb`))
      const jsonLen = buf.readUInt32LE(12)
      const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'))
      for (const n of gltf.nodes) expect(manifest.meshes[n.name], `${bundle}: ${n.name}`).toBeDefined()
    }
  })

  it('ships exactly the registered body systems, each in its own bundle', () => {
    const systems = new Set(Object.values<any>(manifest.structures).map((s) => s.system))
    expect([...systems].sort()).toEqual([...SYSTEM_IDS].sort())
    for (const m of Object.values<any>(manifest.meshes)) expect(m.bundle, m.file).toBe(SYSTEMS.find((x) => x.id === m.system)!.bundle)
  })

  it('no genital organ, urethra, skin or hair mesh ships (organ import regression guard)', () => {
    const re = /\btestis|testicul|epididym|deferent|seminal|prostat|urethr|penis|penile|glans|cavernos|spongios|\buter(us|ine)\b|ovar|vagin|clitor|scrot|\bskin\b|\bhairs?\b|eyebrow|eyelash|breast|mammary/i
    const bad = Object.values<any>(manifest.meshes).filter((m) => re.test(m.fmaName)).map((m) => m.fmaName)
    expect(bad).toEqual([])
  })
})

describe('progress survives updates (ids are forever)', () => {
  const v040 = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/v0.4.0-ids.json'), 'utf8'))
  it('every structure id shipped in v0.4.0 still exists', () => {
    expect(v040.structures.filter((id: string) => !manifest.structures[id])).toEqual([])
  })
  it('every v0.4.0 lesson still exists, in the same order', () => {
    const now = ALL_LESSONS.map((l) => l.id)
    expect(now.filter((id) => v040.lessons.includes(id))).toEqual(v040.lessons)
  })
  it('structure ids are prefixed by their system', () => {
    for (const s of Object.values<any>(manifest.structures)) expect(s.id.startsWith(s.system + '.'), s.id).toBe(true)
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
      ['trapezoid', 'bone.trapezium'],
      ['inferior mesenteric artery', 'artery.superior_mesenteric_artery'],
      ['basilic vein', 'vein.cephalic_vein'],
      ['mitral valve', 'organ.tricuspid_valve'],
      ['upper lobe of left lung', 'organ.upper_lobe_of_right_lung'],
      ['posterior cerebral artery', 'artery.anterior_cerebral_artery'],
      ['small saphenous vein', 'vein.great_saphenous_vein']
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
    expect(m.check('portal vein', 'vein.hepatic_portal_vein').correct).toBe(true)
    expect(m.check('Achilles tendon', 'connective.calcaneal_tendon').correct).toBe(true)
    expect(m.check('aortic arch', 'artery.arch_of_aorta').correct).toBe(true)
    expect(m.check('right middle lobe', 'organ.middle_lobe_of_lung').correct).toBe(true)
    expect(m.check('coeliac trunk', 'artery.celiac_trunk').correct).toBe(true)
  })
})

describe('lesson categories', () => {
  it('puts every lesson in exactly one category and region', async () => {
    const { ALL_LESSONS, lessonsByCategory } = await import('../src/shared/curriculum')
    const grouped = lessonsByCategory().flatMap((c) => c.regions.flatMap((r) => r.lessons.map((l) => l.id)))
    expect(grouped.sort()).toEqual(ALL_LESSONS.map((l) => l.id).sort())
  })
})
