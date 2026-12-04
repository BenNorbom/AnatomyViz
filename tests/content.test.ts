import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { CURRICULUM, ALL_LESSONS, RETIRED_LESSONS, completedLessonStructures, lessonRecord } from '../src/shared/curriculum'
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
  it('every v0.4.0 lesson still exists, in the same order, or was retired into a lesson that replaces it', () => {
    const now = ALL_LESSONS.map((l) => l.id)
    const kept = v040.lessons.filter((id: string) => now.includes(id))
    expect(now.filter((id) => v040.lessons.includes(id))).toEqual(kept)
    const retired = new Set(RETIRED_LESSONS.map((l) => l.id))
    expect(v040.lessons.filter((id: string) => !now.includes(id) && !retired.has(id))).toEqual([])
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

describe('combined lessons (v1.3.0)', () => {
  const v120: string[] = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/v1.2.0-lesson-ids.json'), 'utf8')).lessons
  const current = new Map(ALL_LESSONS.map((l) => [l.id, l]))
  const retired = new Map(RETIRED_LESSONS.map((l) => [l.id, l]))

  it('every lesson id ever shipped is either current or retired, never both', () => {
    expect(v120.filter((id) => !current.has(id) && !retired.has(id))).toEqual([])
    expect([...retired.keys()].filter((id) => current.has(id))).toEqual([])
    expect(new Set(RETIRED_LESSONS.map((l) => l.id)).size).toBe(RETIRED_LESSONS.length)
  })

  it('every retired lesson is replaced, and its structures are all still taught by the lessons that replace it', () => {
    const problems: string[] = []
    // a current lesson replaces a retired one directly, or through retired lessons that replaced it in turn
    const replacesChain = (l: { replaces?: string[] }, id: string): boolean =>
      !!l.replaces?.some((p) => p === id || (retired.has(p) && replacesChain(retired.get(p)!, id)))
    for (const r of RETIRED_LESSONS) {
      const by = ALL_LESSONS.filter((l) => replacesChain(l, r.id))
      if (!by.length) problems.push(`${r.id}: replaced by no lesson`)
      for (const s of r.structures) if (!by.some((l) => l.structures.includes(s))) problems.push(`${r.id}: ${s} not taught by its replacements`)
    }
    expect(problems).toEqual([])
  })

  it('a combined lesson teaches only what its earlier parts taught (so completing the parts honestly completes it)', () => {
    const problems: string[] = []
    for (const l of ALL_LESSONS) {
      if (!l.replaces) continue
      for (const id of l.replaces) if (!retired.has(id)) problems.push(`${l.id}: replaces unknown lesson ${id}`)
      const before = new Set(l.replaces.flatMap((id) => retired.get(id)?.structures ?? []))
      for (const s of l.structures) if (!before.has(s)) problems.push(`${l.id}: ${s} is new`)
    }
    expect(problems).toEqual([])
  })

  it('lessons aim for at least 5 new structures; the smaller ones are known (one kind per lesson comes first)', () => {
    // A goal, not a rule: keeping each lesson to one kind of structure (v1.4.0) leaves some regions with only
    // a few structures of a kind. This list makes any new small lesson a deliberate choice.
    const KNOWN_SMALL = ['ul.connective_tissue', 'th.trunk_connective', 'th.esophagus_thymus', 'th.azygos_internal_thoracic', 'ab.kidneys_ureters', 'ab.renal_vessels', 'pv.bladder_rectum', 'pv.iliac_vessels', 'll.connective_tissue', 'hn.carotid_jugular']
    const seen = new Set<string>()
    const small: string[] = []
    for (const l of ALL_LESSONS) {
      const fresh = l.structures.filter((s) => !seen.has(s))
      l.structures.forEach((s) => seen.add(s))
      if (fresh.length < 5) small.push(l.id)
    }
    expect(small.sort()).toEqual(KNOWN_SMALL.sort())
  })

  it('every lesson teaches one kind of structure (bones, muscles, organs, blood vessels, nerves, brain, connective tissue)', () => {
    const kind = (id: string) => ({ artery: 'vessel', vein: 'vessel' })[id.split('.')[0]] ?? id.split('.')[0]
    // Anatomical groupings where the model's system label differs: the pituitary and pineal glands are taught with
    // the brain they hang from; the epiglottis is a laryngeal cartilage (BodyParts3D files it under organs).
    const ALLOWED: Record<string, string[]> = { 'neuro.brainstem_cord': ['organ.pituitary_gland', 'organ.pineal_body'], 'hn.larynx_skeleton': ['organ.epiglottis'] }
    const mixed: string[] = []
    for (const l of ALL_LESSONS) {
      const kinds = new Set(l.structures.filter((s) => !ALLOWED[l.id]?.includes(s)).map(kind))
      if (kinds.size > 1) mixed.push(`${l.id}: ${[...kinds].join(', ')}`)
    }
    expect(mixed).toEqual([])
  })

  it('a lesson split by kind (v1.4.0) is complete for anyone who completed the lesson it came from, or that lesson’s own parts', () => {
    const rec = (score: number, at: string) => ({ completedAt: at, bestScore: score, attempts: 1 })
    const bones = current.get('ul.arm_forearm_bones')!
    const tissue = current.get('ul.connective_tissue')!
    // v1.3.x: completed the mixed bones + interosseous membrane lesson
    const v13 = { 'ul.limb_bones': rec(0.9, '2026-11-01T00:00:00Z') }
    expect(lessonRecord(v13, bones)?.bestScore).toBe(0.9)
    expect(lessonRecord(v13, tissue)).toBeUndefined() // the flexor retinaculum was in the hand lesson, not done
    expect(lessonRecord({ ...v13, 'ul.hand_retinaculum': rec(1, '2026-11-02T00:00:00Z') }, tissue)?.completedAt).toBe('2026-11-02T00:00:00Z')
    // v1.2.0 and earlier: the separate bone lessons, without the old connective-tissue lesson
    const v12 = { 'ul.girdle_arm_bones': rec(1, '2026-10-01T00:00:00Z'), 'ul.forearm_bones': rec(0.85, '2026-10-05T00:00:00Z') }
    expect(lessonRecord(v12, bones)).toEqual({ completedAt: '2026-10-05T00:00:00Z', bestScore: 0.85, attempts: 1 })
    expect(lessonRecord({ 'ul.connective': rec(1, '2026-10-03T00:00:00Z') }, tissue)?.bestScore).toBe(1)
    // the spinal cord moved into the brainstem lesson: the old brainstem lesson alone doesn't complete it
    expect(lessonRecord({ 'neuro.brainstem': rec(1, '2026-11-01T00:00:00Z') }, current.get('neuro.brainstem_cord')!)).toBeUndefined()
    expect(lessonRecord({ 'neuro.brainstem': rec(1, '2026-11-01T00:00:00Z'), 'neuro.spinal': rec(0.9, '2026-11-03T00:00:00Z') }, current.get('neuro.brainstem_cord')!)?.bestScore).toBe(0.9)
  })

  it('counts a combined lesson complete only when every earlier part was completed', () => {
    const limbBones = retired.get('ul.limb_bones')!
    const rec = (score: number, at: string) => ({ completedAt: at, bestScore: score, attempts: 1 })
    const some = { 'ul.girdle_arm_bones': rec(1, '2026-10-01T00:00:00Z'), 'ul.forearm_bones': rec(0.85, '2026-10-05T00:00:00Z') }
    expect(lessonRecord(some, limbBones)).toBeUndefined() // ul.connective (interosseous membrane) not done
    const all = { ...some, 'ul.connective': rec(0.9, '2026-10-03T00:00:00Z') }
    expect(lessonRecord(all, limbBones)).toEqual({ completedAt: '2026-10-05T00:00:00Z', bestScore: 0.85, attempts: 1 })
    expect(lessonRecord({ ...some, 'ul.limb_bones': rec(0.95, '2026-12-01T00:00:00Z') }, limbBones)?.bestScore).toBe(0.95)
    expect(lessonRecord({ 'back.cervical': rec(1, '2026-10-01T00:00:00Z') }, current.get('back.cervical')!)?.bestScore).toBe(1)
  })

  it('structures from lessons completed before they were retired still count as learned', () => {
    const learned = completedLessonStructures({ 'ul.forearm_bones': { completedAt: '2026-10-01T00:00:00Z', bestScore: 1, attempts: 1 } })
    expect([...learned].sort()).toEqual(['bone.radius', 'bone.ulna'])
  })
})
