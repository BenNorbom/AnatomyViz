// Map reviewed origin/insertion text (src/shared/facts.ts) to bone structures in the 3D model,
// so lessons can light up "where it comes from" and "where it goes".
// Bones only (cartilage, ligaments, fascia, skin are not bones in the model and are not mapped).
// Covered by tests/attachmentBones.test.ts, including traps like "scaphoid fossa" (sphenoid) and
// "coronoid process" (ulna vs mandible).

const ORD: Record<string, number> = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12 }
const ORD_NAME = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth']
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
const num = (s: string) => (/^\d+$/.test(s) ? +s : ORD[s.replace(/(st|nd|rd|th)$/, '')] ?? +s.replace(/\D/g, ''))

const VERT_COUNT = { C: 7, T: 12, L: 5 }
function vertebra(region: 'C' | 'T' | 'L', n: number): string | null {
  if (n < 1 || n > VERT_COUNT[region]) return null
  if (region === 'C' && n === 1) return 'bone.atlas'
  if (region === 'C' && n === 2) return 'bone.axis'
  const word = { C: 'cervical', T: 'thoracic', L: 'lumbar' }[region]
  return `bone.${ORD_NAME[n]}_${word}_vertebra`
}
const LEVELS: ['C' | 'T' | 'L', number][] = [...range(1, 7).map((n) => ['C', n] as ['C', number]), ...range(1, 12).map((n) => ['T', n] as ['T', number]), ...range(1, 5).map((n) => ['L', n] as ['L', number])]
const levelIndex = (r: string, n: number) => LEVELS.findIndex(([a, b]) => a === r && b === n)

function vertebraeIn(raw: string): string[] {
  const t = raw.replace(/\b(Inferior|Superior|Lower|Upper)\b/g, (w) => w.toLowerCase())
  const out: string[] = []
  // ranges like C7–T12, T2–T5, C1–C4, T11–L2 (en dash or hyphen)
  for (const m of t.matchAll(/\b([CTL])(\d{1,2})\s*[–-]\s*([CTL])?(\d{1,2})\b/g)) {
    const a = levelIndex(m[1], +m[2])
    const b = levelIndex(m[3] ?? m[1], +m[4])
    if (a >= 0 && b >= a) for (const [r, n] of LEVELS.slice(a, b + 1)) out.push(vertebra(r, n)!)
  }
  // single levels like "C7 and T1", "spinous process of C2"
  for (const m of t.matchAll(/\b([CTL])(\d{1,2})\b(?!\s*[–-]\s*[CTL]?\d)/g)) {
    // skip root-level mentions like (C5, C6) — these never appear in attachment text, but guard anyway
    const v = vertebra(m[1] as 'C' | 'T' | 'L', +m[2])
    if (v) out.push(v)
  }
  // explicit levels/ranges for a region suppress vaguer phrases for that region
  const explicit = new Set(out.map((v) => (/cervical|atlas|axis/.test(v) ? 'C' : /thoracic/.test(v) ? 'T' : 'L')))
  for (const m of t.matchAll(/(inferior|superior|lower|upper) (six|five|four|three) thoracic vertebrae/g)) {
    const k = { six: 6, five: 5, four: 4, three: 3 }[m[2] as 'six']
    const ns = m[1] === 'inferior' || m[1] === 'lower' ? range(13 - k, 12) : range(1, k)
    for (const n of ns) out.push(vertebra('T', n)!)
    explicit.add('T')
  }
  if (/\batlas\b/.test(t)) out.push('bone.atlas')
  if (/\baxis\b/.test(t)) out.push('bone.axis')
  const regionAll = (re: RegExp, r: 'C' | 'T' | 'L', sub?: 'upper' | 'lower') => {
    if (explicit.has(r) || !re.test(t)) return
    let ns = range(1, VERT_COUNT[r])
    if (sub === 'upper') ns = ns.slice(0, Math.ceil(ns.length / 2))
    if (sub === 'lower') ns = ns.slice(Math.floor(ns.length / 2))
    for (const n of ns) out.push(vertebra(r, n)!)
  }
  regionAll(/upper thoracic/, 'T', 'upper')
  regionAll(/lower thoracic/, 'T', 'lower')
  regionAll(/(?<!upper |lower )thoracic vertebrae/, 'T')
  regionAll(/upper lumbar/, 'L', 'upper')
  regionAll(/inferior lumbar|lower lumbar/, 'L', 'lower')
  regionAll(/(?<!upper |inferior |lower )lumbar (vertebrae|transverse|spinous)/, 'L')
  regionAll(/lower cervical/, 'C', 'lower')
  regionAll(/(?<!lower )cervical vertebrae/, 'C')
  return out
}

function ribsIn(t: string): string[] {
  const out: number[] = []
  for (const m of t.matchAll(/ribs? (\d{1,2})\s*[–-]\s*(\d{1,2})/g)) out.push(...range(+m[1], +m[2]))
  for (const m of t.matchAll(/\brib (\d{1,2})\b(?!\s*[–-])/g)) out.push(+m[1])
  for (const m of t.matchAll(/(inferior|superior) (\d)[–-](\d) ribs/g)) out.push(...(m[1] === 'inferior' ? range(13 - +m[3], 12) : range(1, +m[3])))
  for (const m of t.matchAll(/(inferior|superior|lower|upper) (six|three|four) (thoracic vertebrae|costal cartilages|ribs)/g)) {
    const k = { six: 6, three: 3, four: 4 }[m[2] as 'six' | 'three' | 'four']
    if (m[3] === 'thoracic vertebrae') continue
    out.push(...(m[1] === 'inferior' || m[1] === 'lower' ? range(13 - k, 12) : range(1, k)))
  }
  if (/angles of the lower ribs/.test(t)) out.push(...range(7, 12))
  if (/angles of the upper ribs/.test(t)) out.push(...range(1, 6))
  if (/costal cartilages (\d)[–-](\d+)/.test(t)) {
    const m = t.match(/costal cartilages (\d)[–-](\d+)/)!
    out.push(...range(+m[1], +m[2]))
  }
  return [...new Set(out)].filter((n) => n >= 1 && n <= 12).map((n) => `bone.${ORD_NAME[n]}_rib`)
}

const FINGERS = ['thumb', 'index_finger', 'middle_finger', 'ring_finger', 'little_finger']
const TOES = ['big_toe', 'second_toe', 'third_toe', 'fourth_toe', 'little_toe']

function digitsIn(t: string, foot: boolean): number[] {
  const out: number[] = []
  if (/medial four digits/.test(t)) out.push(2, 3, 4, 5)
  if (/lateral four (toes|digits)/.test(t)) out.push(2, 3, 4, 5)
  if (/\bthumb\b|1st digit|great toe/.test(t)) out.push(1)
  for (const m of t.matchAll(/digits (\d)(?:–|-| and )(\d)/g)) out.push(...range(+m[1], +m[2]))
  for (const m of t.matchAll(/digits (\d), (\d) and (\d)/g)) out.push(+m[1], +m[2], +m[3])
  for (const m of t.matchAll(/(\d)(?:st|nd|rd|th) (digit|toe)/g)) out.push(+m[1])
  if (/index/.test(t) && !foot) out.push(2)
  return [...new Set(out)]
}

function phalangesIn(t: string, foot: boolean): string[] {
  const out: string[] = []
  const names = foot ? TOES : FINGERS
  for (const kind of ['proximal', 'middle', 'distal'] as const) {
    const both = kind !== 'proximal' && /middle and distal phalan/.test(t)
    if (!both && !new RegExp(`${kind} phalan`).test(t)) continue
    // digits mentioned in the same clause as the phalanx type
    const clause = t.split(/;|\. /).find((c) => c.includes(`${kind} phalan`) || (both && c.includes('middle and distal phalan'))) ?? t
    for (const d of digitsIn(clause, foot)) {
      if (kind === 'middle' && d === 1) continue // thumb / great toe have no middle phalanx
      out.push(`bone.${kind}_phalanx_of_${names[d - 1]}`)
    }
  }
  return out
}

function numberedIn(t: string, word: 'metacarpal' | 'metatarsal'): string[] {
  const out: number[] = []
  const re1 = new RegExp(`(\\d)(?:st|nd|rd|th),? (?:and (\\d)(?:st|nd|rd|th) )?${word}s?`, 'g')
  for (const m of t.matchAll(re1)) {
    out.push(+m[1])
    if (m[2]) out.push(+m[2])
  }
  for (const m of t.matchAll(new RegExp(`(\\d)(?:st|nd|rd|th), (\\d)(?:st|nd|rd|th) and (\\d)(?:st|nd|rd|th) ${word}s`, 'g'))) out.push(+m[1], +m[2], +m[3])
  for (const m of t.matchAll(new RegExp(`${word}s (\\d)[–-](\\d)`, 'g'))) out.push(...range(+m[1], +m[2]))
  for (const m of t.matchAll(new RegExp(`${word} (\\d)\\b`, 'g'))) out.push(+m[1])
  if (!out.length && new RegExp(`${word}`).test(t) && /two ${word}s|adjacent/.test(t)) out.push(1, 2, 3, 4, 5)
  return [...new Set(out)].filter((n) => n >= 1 && n <= 5).map((n) => `bone.${ORD_NAME[n]}_${word}_bone`)
}

export function bonesInText(rawText: string, region?: string): string[] {
  // a tendon that merely hooks around / passes through a bony pulley does not attach there
  const text = rawText.replace(/\([^)]*(hooks around|passing through)[^)]*\)/gi, '')
  const t = text.toLowerCase()
  const foot = region === 'lower_limb'
  const out: string[] = []
  const add = (re: RegExp, ...ids: string[]) => {
    if (re.test(t)) out.push(...ids)
  }
  add(/\bclavic/, 'bone.clavicle') // not "infra-/supraclavicular" (platysma attaches to skin, not clavicle)
  add(/scapul|acromion|coracoid|glenoid|supraspinous|infraspinous|subscapular fossa|supraglenoid|infraglenoid/, 'bone.scapula')
  add(/humer|intertubercular|deltoid tuberosity|epicondyle(?! of femur)|supra-epicondylar|greater tubercle|lesser tubercle/, 'bone.humerus')
  add(/radius|radial tuberosity|pronator tuberosity/, 'bone.radius')
  add(/\bulna|olecranon|supinator (fossa|crest)/, 'bone.ulna')
  add(/scaphoid(?! fossa)/, 'bone.scaphoid')
  add(/trapezium/, 'bone.trapezium')
  add(/capitate/, 'bone.capitate')
  add(/hamate/, 'bone.hamate')
  add(/pisiform/, 'bone.pisiform')
  add(/adjacent carpals/, 'bone.trapezoid', 'bone.capitate')
  out.push(...numberedIn(t, 'metacarpal'))
  out.push(...numberedIn(t, 'metatarsal'))
  out.push(...phalangesIn(t, foot))
  add(/manubri|anterior sternum/, 'bone.manubrium')
  add(/body of sternum|anterior sternum|inferior sternum/, 'bone.body_of_sternum')
  add(/xiphoid/, 'bone.xiphoid_process')
  out.push(...ribsIn(t))
  out.push(...vertebraeIn(text))
  add(/sacrum|sacral|ala of sacrum/, 'bone.sacrum')
  add(/\bilium\b|iliac(?!us)|pubis|pubic|ischi|acetabul|obturator foramen|sciatic notch|gluteal lines?\b|pecten pubis|superior ramus of pubis|inferior ramus of pubis|ramus of ischium/, 'bone.hip_bone')
  add(/femur|femoral|trochanter|linea aspera|gluteal tuberosity|intertrochanteric|adductor tubercle|pectineal line|supracondylar line|quadrate tubercle|trochanteric fossa|popliteal surface|condyle of femur/, 'bone.femur')
  add(/patell/, 'bone.patella')
  add(/tibia|pes anserinus|soleal line|iliotibial tract/, 'bone.tibia')
  add(/fibula/, 'bone.fibula')
  add(/calcane/, 'bone.calcaneus')
  add(/navicular/, 'bone.navicular_bone_of_foot')
  add(/cuboid/, 'bone.cuboid_bone')
  add(/medial cuneiform/, 'bone.medial_cuneiform_bone')
  add(/(?<!lateral )\bcuneiforms\b/, 'bone.medial_cuneiform_bone', 'bone.intermediate_cuneiform_bone', 'bone.lateral_cuneiform_bone')
  add(/lateral cuneiforms/, 'bone.intermediate_cuneiform_bone', 'bone.lateral_cuneiform_bone')
  add(/sesamoid/, 'bone.sesamoid_bone_of_foot')
  // skull & hyoid
  add(/occipital|nuchal line|external occipital protuberance|pharyngeal tubercle|basilar part|jugular process|base of cranium, anterior to the occipital condyle/, 'bone.occipital_bone')
  add(/mastoid|temporal bone|petrous|zygomatic arch|temporal fossa/, 'bone.temporal_bone')
  add(/temporal fossa/, 'bone.parietal_bone', 'bone.frontal_bone', 'bone.sphenoid_bone')
  add(/sphenoid|pterygoid plate|pterygoid hamulus|greater wing|lesser wing|scaphoid fossa/, 'bone.sphenoid_bone')
  add(/mandib|mental spine|digastric fossa|mylohyoid line|incisive fossa|ramus of mandible|coronoid process(?=[^.;]*mandible)|coronoid process; anterior border of ramus/, 'bone.mandible')
  add(/maxill|canine fossa|infra-orbital margin|hard palate|alveolar process/, 'bone.maxilla')
  add(/zygomatic bone|zygomatic arch/, 'bone.zygomatic_bone')
  add(/superciliary|frontal bone/, 'bone.frontal_bone')
  add(/nasal bone/, 'bone.nasal_bone')
  add(/lacrimal bone/, 'bone.lacrimal_bone')
  add(/palatine bone|hard palate|posterior nasal spine/, 'bone.palatine_bone')
  add(/\bhyoid/, 'bone.hyoid_bone') // not "mylohyoid line" (mandible)
  return [...new Set(out)]
}
