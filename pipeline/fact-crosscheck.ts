// Cross-check authored innervations against Wikipedia's "Infobox muscle" (independent source).
//   npx tsx pipeline/fact-crosscheck.ts
// Writes pipeline/out/fact-crosscheck.md (every muscle: ours vs Wikipedia, AGREE / MISMATCH / NO SOURCE).
// Mismatches are reviewed by hand and the outcome recorded in src/shared/factReview.ts.
import fs from 'node:fs'
import path from 'node:path'
import { FACTS } from '../src/shared/facts'

const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/renderer/src/data/manifest.json'), 'utf8'))
const UA = 'AnatomyViz-factcheck/0.2 (educational, non-commercial)'

// nerve "families" so equivalent descriptions match (e.g. posterior interosseous ⊂ radial)
const FAMILIES: [string, RegExp][] = [
  ['radial', /radial|posterior interosseous/],
  ['median', /median|anterior interosseous|recurrent branch of (the )?median|thenar/],
  ['ulnar', /ulnar/],
  ['axillary', /axillary/],
  ['suprascapular', /suprascapular/],
  ['subscapular', /subscapular/],
  ['musculocutaneous', /musculocutaneous/],
  ['thoracodorsal', /thoracodorsal/],
  ['dorsal scapular', /dorsal scapular/],
  ['long thoracic', /long thoracic/],
  ['pectoral', /pectoral/],
  ['subclavius', /subclavi/],
  ['accessory', /accessory|cn ?xi\b|cranial nerve xi\b/],
  ['phrenic', /phrenic/],
  ['intercostal', /intercostal/],
  ['thoracoabdominal', /thoraco-?abdominal|intercostal|subcostal|t7|t11|t12/],
  ['lumbar plexus/rami', /lumbar|l1|l2|l3|l4|iliohypogastric|ilioinguinal/],
  ['femoral', /femoral/],
  ['obturator', /obturator/],
  ['sciatic/tibial', /sciatic|tibial/],
  ['fibular', /fibular|peroneal/],
  ['superior gluteal', /superior gluteal/],
  ['inferior gluteal', /inferior gluteal/],
  ['plantar', /plantar/],
  ['sacral', /sacral|s1|s2|s3|s4|s5|levator ani|pudendal|coccygeal/],
  ['quadratus femoris n.', /quadratus femoris/],
  ['obturator internus n.', /obturator internus/],
  ['posterior rami', /posterior rami|dorsal rami|posterior ramus|dorsal ramus|suboccipital/],
  ['anterior rami', /anterior rami|ventral rami|anterior ramus|ventral ramus|cervical (spinal )?nerves?|cervical plexus|c1|c2|c3|c4|c5|c6|c7|c8/],
  ['facial', /facial|cn ?vii\b|cranial nerve vii\b|seventh cranial/],
  ['trigeminal V3', /mandibular|trigeminal|v3|masseteric|deep temporal|pterygoid|mylohyoid/],
  ['hypoglossal', /hypoglossal|cn ?xii\b/],
  ['ansa cervicalis', /ansa cervicalis|cervical plexus|c1|c2|c3/],
  ['vagus', /vagus|vagal|pharyngeal plexus|pharyngeal branch|laryngeal|cn ?x\b/],
  ['glossopharyngeal', /glossopharyngeal|cn ?ix\b/],
  ['oculomotor', /oculomotor|cn ?iii\b/],
  ['trochlear', /trochlear|cn ?iv\b/],
  ['abducent', /abducen|cn ?vi\b/]
]
const families = (s: string) => new Set(FAMILIES.filter(([, re]) => re.test(s.toLowerCase())).map(([f]) => f))

export function clean(wt: string): string {
  return wt
    .replace(/<ref[^>]*\/>/g, '')
    .replace(/<ref[\s\S]*?<\/ref>/g, '')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g, '$2')
    .replace(/\[\[([^\]]*)\]\]/g, '$1')
    .replace(/<br\s*\/?>/g, '; ')
    .replace(/'''?/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}
export function field(wt: string, name: string): string | null {
  const m = wt.match(new RegExp(`\\n\\s*\\|\\s*${name}\\s*=([\\s\\S]*?)(?=\\n\\s*\\||\\n\\}\\})`, 'i'))
  return m ? clean(m[1]) : null
}

// Wikipedia page titles that differ from our display names
const TITLE: Record<string, string> = {
  'muscle.lumbricals_of_hand': 'Lumbricals of the hand',
  'muscle.dorsal_interossei_of_hand': 'Dorsal interossei of the hand',
  'muscle.palmar_interossei_of_hand': 'Palmar interossei',
  'muscle.abductor_digiti_minimi_of_hand': 'Abductor digiti minimi muscle of hand',
  'muscle.flexor_digiti_minimi_brevis_of_hand': 'Flexor digiti minimi brevis muscle of hand',
  'muscle.opponens_digiti_minimi_of_hand': 'Opponens digiti minimi muscle',
  'muscle.abductor_digiti_minimi_of_foot': 'Abductor digiti minimi muscle of foot',
  'muscle.flexor_digiti_minimi_brevis_of_foot': 'Flexor digiti minimi brevis muscle of foot',
  'muscle.first_lumbrical_of_foot': 'Lumbricals of the foot',
  'muscle.second_lumbrical_of_foot': 'Lumbricals of the foot',
  'muscle.third_lumbrical_of_foot': 'Lumbricals of the foot',
  'muscle.fourth_lumbrical_of_foot': 'Lumbricals of the foot',
  'muscle.first_plantar_interosseous_of_foot': 'Plantar interossei muscles',
  'muscle.second_plantar_interosseous_of_foot': 'Plantar interossei muscles',
  'muscle.third_plantar_interosseous_of_foot': 'Plantar interossei muscles',
  'muscle.flexor_accessorius': 'Quadratus plantae muscle',
  'muscle.external_intercostal': 'External intercostal muscles',
  'muscle.internal_intercostal': 'Internal intercostal muscles',
  'muscle.innermost_intercostal': 'Innermost intercostal muscle',
  'muscle.iliocostalis_lumborum': 'Iliocostalis',
  'muscle.iliocostalis_thoracis': 'Iliocostalis',
  'muscle.iliocostalis_cervicis': 'Iliocostalis',
  'muscle.longissimus_thoracis': 'Longissimus',
  'muscle.longissimus_cervicis': 'Longissimus',
  'muscle.longissimus_capitis': 'Longissimus',
  'muscle.spinalis_thoracis': 'Spinalis',
  'muscle.cervical_rotator': 'Rotatores muscles',
  'muscle.thoracic_rotator': 'Rotatores muscles',
  'muscle.lumbar_rotator': 'Rotatores muscles',
  'muscle.interspinalis_thoracis': 'Interspinales muscles',
  'muscle.lateral_lumbar_intertransversarius': 'Intertransversarii',
  'muscle.medial_lumbar_intertransversarius': 'Intertransversarii',
  'muscle.uvular': 'Musculus uvulae',
  'muscle.pubococcygeus': 'Pubococcygeus muscle',
  'muscle.puborectalis': 'Puborectalis muscle',
  'muscle.iliococcygeus': 'Iliococcygeus muscle',
  'muscle.adductor_minimus': 'Adductor minimus muscle',
  'muscle.scalenus_anterior': 'Anterior scalene muscle',
  'muscle.scalenus_medius': 'Middle scalene muscle',
  'muscle.scalenus_posterior': 'Posterior scalene muscle',
  'muscle.thyro_arytenoid': 'Thyroarytenoid muscle',
  'muscle.posterior_crico_arytenoid': 'Posterior cricoarytenoid muscle',
  'muscle.lateral_crico_arytenoid': 'Lateral cricoarytenoid muscle',
  'muscle.transverse_arytenoid': 'Arytenoid muscle',
  'muscle.oblique_arytenoid': 'Arytenoid muscle',
  'muscle.vocalis': 'Vocalis muscle',
  'muscle.diaphragm': 'Thoracic diaphragm',
  'muscle.platysma': 'Platysma muscle',
  'muscle.orbicularis_oris': 'Orbicularis oris muscle'
}

// landmark families for origin/insertion overlap checks
const PLACES: [string, RegExp][] = [
  ['humerus', /humer|tubercle of (the )?humerus|intertubercular|bicipital groove|deltoid tuberosity|epicondyl|supra-?epicondylar|greater tubercle|lesser tubercle/],
  ['radius', /radi(us|al tuberosity|al styloid)|radius/], ['ulna', /ulna|olecranon|coronoid process of (the )?ulna/],
  ['scapula', /scapul|coracoid|acromion|glenoid|supraspinous|infraspinous|subscapular fossa|spine of (the )?scapula/],
  ['clavicle', /clavic/], ['rib', /rib|costal/], ['sternum', /stern|xiphoid|manubri/],
  ['vertebra', /vertebr|spinous|transverse process|lamina|nuchal ligament|ligamentum nuchae|thoracolumbar|mammillary|accessory process|c[1-7]|t[1-9]|l[1-5]/],
  ['skull', /occipit|nuchal line|mastoid|temporal|sphenoid|pterygoid|zygomat|maxill|mandib|palat|frontal|nasal|orbit|lacrimal|cranium|basilar|jugular process|styloid process of (the )?temporal|mental spine|alveolar|incisive|canine fossa|superciliary/],
  ['hyoid', /hyoid/], ['larynx', /thyroid cartilage|cricoid|arytenoid|vocal|epiglott/],
  ['hand', /metacarp|phalan|carp|pisiform|hamate|trapezi|scaphoid|capitate|flexor retinaculum|extensor expansion|digit|thumb|pollicis/],
  ['pelvis', /ilium|iliac|pubi|pubic|ischi|sacr|coccy|obturator|acetabul|sciatic notch|sacrotuberous|anococcygeal|perineal body|ischial spine|tendinous arch/],
  ['femur', /femur|femoral|trochanter|linea aspera|gluteal tuberosity|intertrochanteric|condyle of (the )?femur|adductor tubercle|pectineal line|supracondylar|quadrate tubercle|trochanteric fossa/],
  ['tibia/fibula/patella', /tibia|fibula|patell|pes anserinus|soleal line|iliotibial|interosseous membrane/],
  ['foot', /calcane|talus|navicular|cuboid|cuneiform|metatars|phalan|toe|hallu|plantar|sesamoid|extensor expansion/],
  ['eye', /sclera|tendinous ring|annulus|tarsal|eyelid|trochlea/],
  ['face soft tissue', /skin|modiolus|angle of (the )?mouth|lip|cheek|mucosa|aponeurosis|fascia|raphe|tendon|uvula|tongue|pharyn/]
]
const places = (s: string) => new Set(PLACES.filter(([, re]) => re.test(s.toLowerCase())).map(([f]) => f))
const overlap = (a: string, b: string | null) => (b ? [...places(a)].some((x) => places(b).has(x)) : null)

export async function fetchPages(titles: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>()
  for (let i = 0; i < titles.length; i += 40) {
    const batch = titles.slice(i, i + 40)
    const url =
      'https://en.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&format=json&redirects=1&titles=' +
      encodeURIComponent(batch.join('|'))
    let j: any = null
    for (let attempt = 0; attempt < 6 && !j; attempt++) {
      if (attempt) await new Promise((r) => setTimeout(r, 4000 * attempt)) // polite backoff on rate limit
      const r = await fetch(url, { headers: { 'User-Agent': UA } })
      const text = await r.text()
      try {
        j = JSON.parse(text)
      } catch {
        j = null
      }
    }
    if (!j) throw new Error('Wikipedia API unavailable (rate limited)')
    await new Promise((r) => setTimeout(r, 1500))
    const norm = new Map<string, string>()
    for (const n of j.query.normalized ?? []) norm.set(n.from, n.to)
    for (const rd of j.query.redirects ?? []) norm.set(rd.from, rd.to)
    const byTitle = new Map<string, string>()
    for (const p of Object.values<any>(j.query.pages)) {
      const wt = p.revisions?.[0]?.slots?.main?.['*']
      if (wt) byTitle.set(p.title, wt)
    }
    for (const t of batch) {
      let tt = t
      for (let k = 0; k < 3 && norm.has(tt); k++) tt = norm.get(tt)!
      const wt = byTitle.get(tt)
      if (wt) out.set(t, wt)
    }
  }
  return out
}

async function main() {
  const ids = Object.keys(FACTS)
  const candidates = new Map<string, string[]>()
  for (const id of ids) {
    const name: string = manifest.structures[id]?.name ?? id
    candidates.set(id, TITLE[id] ? [TITLE[id]] : [`${name} muscle`, name])
  }
  const pages = await fetchPages([...new Set([...candidates.values()].flat())])
  const rows: string[] = ['| Structure | Result | Ours (innervation) | Wikipedia (nerve) |', '|---|---|---|---|']
  const summary = { agree: 0, mismatch: 0, nosource: 0 }
  const attach: string[] = ['| Structure | Flag | Ours | Wikipedia |', '|---|---|---|---|']
  const attachStats = { checked: 0 }
  const result: Record<string, { status: string; ours: string; wiki: string | null }> = {}
  for (const id of ids) {
    const wt = candidates.get(id)!.map((t) => pages.get(t)).find((w) => w && /\{\{\s*Infobox muscle/i.test(w))
    const wiki = wt ? field(wt, 'nerve') : null
    const ours = FACTS[id].n
    let status = 'NO SOURCE'
    if (wiki) {
      const a = families(ours)
      const b = families(wiki)
      status = [...a].some((f) => b.has(f)) ? 'AGREE' : 'MISMATCH'
    }
    summary[status === 'AGREE' ? 'agree' : status === 'MISMATCH' ? 'mismatch' : 'nosource']++
    const wo = wt ? field(wt, 'origin') : null
    const wi = wt ? field(wt, 'insertion') : null
    const oOk = overlap(FACTS[id].o, wo)
    const iOk = overlap(FACTS[id].i, wi)
    if (oOk === false || iOk === false)
      attach.push(
        `| ${manifest.structures[id]?.name ?? id} | ${oOk === false ? 'ORIGIN?' : ''} ${iOk === false ? 'INSERTION?' : ''} | O: ${FACTS[id].o}<br>I: ${FACTS[id].i} | O: ${wo}<br>I: ${wi} |`
      )
    attachStats.checked += wt ? 1 : 0
    result[id] = { status, ours, wiki }
    rows.push(`| ${manifest.structures[id]?.name ?? id} | ${status} | ${ours} | ${wiki ?? '—'} |`)
  }
  fs.writeFileSync(path.join(__dirname, 'out', 'fact-crosscheck.md'), `# Innervation cross-check vs Wikipedia\n\nAgree: ${summary.agree} · Mismatch: ${summary.mismatch} · No source: ${summary.nosource}\n\n${rows.join('\n')}\n`)
  fs.writeFileSync(path.join(__dirname, 'out', 'fact-crosscheck.json'), JSON.stringify(result, null, 1))
  fs.writeFileSync(
    path.join(__dirname, 'out', 'attachment-crosscheck.md'),
    `# Origin/insertion landmark overlap vs Wikipedia\n\nChecked: ${attachStats.checked} · flagged: ${attach.length - 2}\n\n${attach.join('\n')}\n`
  )
  console.log(summary, 'attachments checked', attachStats.checked, 'flagged', attach.length - 2)
}

if (require.main === module) main().catch((e) => {
  console.error(e)
  process.exit(1)
})
