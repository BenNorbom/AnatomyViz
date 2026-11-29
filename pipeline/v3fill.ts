// Fill gaps in BodyParts3D 4.0 using BodyParts3D 3.0 meshes.
//
// BP3D 4.0 lacks several core muscles (latissimus dorsi, rectus abdominis, internal oblique,
// transversus abdominis, quadratus lumborum, masseter, temporalis, pterygoids, facial muscles…).
// BP3D 3.0 (same licensor) has them, but 4.0 is a REVISED body: shared structures differ by
// 1–9 cm between versions (non-uniformly), so meshes cannot simply be dropped in.
//
// Method (measured, not assumed):
//   * ~170 structures exist in both versions. Their centroid offsets (4.0 − 3.0) sample a
//     displacement field between the two bodies.
//   * Each vertex of an imported 3.0 mesh is moved by an inverse-distance-weighted blend of
//     the K nearest reference offsets (a smooth local warp).
//   * Leave-one-out validation: every reference is predicted from the others; we report the
//     error distribution and FAIL the build if the warp is not accurate enough.
//   * Only explicitly whitelisted whole structures that are absent from 4.0 are imported,
//     and they are flagged in the app as "aligned from BodyParts3D 3.0".
import fs from 'node:fs'
import path from 'node:path'
import { CACHE, type Ontology } from './bp3d'
import { stripSide, wholeMuscle, type RawMesh, type System } from './catalog'

const V3 = path.join(CACHE, 'v3')
const V3_OBJ = path.join(V3, 'obj', 'BodyParts3D_3.0_obj_99')
const V4_OBJ = path.join(CACHE, 'obj', 'isa_BP3D_4.0_obj_99')
const K = 8
const MAX_MEDIAN_ERR_MM = 6
const MAX_LOCAL_P90_ERR_MM = 12
const OUTLIER_MM = 15

/** whole-structure name (no side) -> system. Curated core structures missing from 4.0. */
export const V3_WHITELIST: Record<string, System> = {
  'latissimus dorsi': 'muscle',
  'rectus abdominis': 'muscle',
  'internal oblique': 'muscle',
  'transversus abdominis': 'muscle',
  'quadratus lumborum': 'muscle',
  pyramidalis: 'muscle',
  multifidus: 'muscle',
  masseter: 'muscle',
  temporalis: 'muscle',
  'lateral pterygoid': 'muscle',
  'medial pterygoid': 'muscle',
  'orbicularis oculi': 'muscle',
  'orbicularis oris': 'muscle',
  'zygomaticus major': 'muscle',
  'zygomaticus minor': 'muscle',
  buccinator: 'muscle',
  risorius: 'muscle',
  mentalis: 'muscle',
  procerus: 'muscle',
  nasalis: 'muscle',
  'corrugator supercilii': 'muscle',
  'depressor anguli oris': 'muscle',
  'depressor labii inferioris': 'muscle',
  'levator anguli oris': 'muscle',
  'levator labii superioris': 'muscle',
  'levator labii superioris alaeque nasi': 'muscle',
  occipitofrontalis: 'muscle',
  coccyx: 'bone',
  // BP3D 4.0 models the airways but not the lungs themselves
  'upper lobe of lung': 'organ',
  'middle lobe of lung': 'organ',
  'lower lobe of lung': 'organ'
}

type P = [number, number, number]

function readV3Names(): Map<string, string> {
  const m = new Map<string, string>()
  for (const l of fs.readFileSync(path.join(V3, 'parts_list_e.txt'), 'utf8').split(/\r?\n/).slice(1)) {
    const [id, en] = l.split('\t')
    if (id && en) m.set(id.replace(/"/g, ''), en.trim())
  }
  return m
}

function centroidOf(file: string): P {
  let x = 0, y = 0, z = 0, n = 0
  for (const l of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (l.startsWith('v ')) {
      const p = l.split(/\s+/)
      x += +p[1]; y += +p[2]; z += +p[3]; n++
    }
  }
  return [x / n, y / n, z / n]
}

interface Ref { name: string; at: P; d: P }

function predict(refs: Ref[], p: P, skip?: Ref): P {
  // K nearest references by distance from p (in 3.0 space)
  const near: { r: Ref; dist: number }[] = []
  for (const r of refs) {
    if (r === skip) continue
    const dist = Math.hypot(r.at[0] - p[0], r.at[1] - p[1], r.at[2] - p[2])
    if (near.length < K) { near.push({ r, dist }); near.sort((a, b) => a.dist - b.dist) }
    else if (dist < near[K - 1].dist) { near[K - 1] = { r, dist }; near.sort((a, b) => a.dist - b.dist) }
  }
  let w = 0
  const out: P = [0, 0, 0]
  for (const { r, dist } of near) {
    const wi = 1 / (dist * dist + 25) // +25 mm² softening
    w += wi
    out[0] += wi * r.d[0]; out[1] += wi * r.d[1]; out[2] += wi * r.d[2]
  }
  return [out[0] / w, out[1] / w, out[2] / w]
}

export function loadV3Fill(v4Wholes: Set<string>, _o: Ontology): { meshes: (RawMesh & { system: System })[]; report: string[] } {
  const report: string[] = []
  if (!fs.existsSync(V3_OBJ)) {
    report.push('BP3D 3.0 not present: gap fill skipped.')
    return { meshes: [], report }
  }
  const names = readV3Names()

  // 1. Reference pairs: same FMA concept present as a mesh in both versions.
  //    Musculoskeletal imports keep the original bone+muscle warp (unchanged since v0.1, so existing geometry
  //    never moves). Organ imports use the same references after rejecting outliers: a pair whose offset
  //    disagrees with its neighbours by > OUTLIER_MM is a mesh-definition mismatch between versions (e.g.
  //    'Innermost intercostal muscle' is bilateral in one version, one-sided in the other), not body motion.
  //    (Viscera were tried as references and rejected: 4.0's organs moved inconsistently, LOO max 115 mm.)
  const headers = fs.readFileSync(path.join(CACHE, 'headers.tsv'), 'utf8').trim().split(/\r?\n/).map((l) => l.split('\t'))
  const MSK_REF = /vertebra|rib|bone|femur|humerus|tibia|fibula|scapula|clavicle|radius|ulna|sacrum|patella|mandible|maxilla|sphenoid|ethmoid|hyoid|talus|calcaneus|carp|metacarp|metatars|phalanx|scaphoid|lunate|capitate|hamate|cuneiform|cuboid|navicular|trapez|pisiform|triquetral|vomer|muscle|part of|head of|deltoid|biceps|pectoralis|trapezius|gluteus|sternocleidomastoid|teres|rhomboid|serratus|scalenus|oblique|splenius|levator|supraspinatus|infraspinatus|subscapularis|brachialis|coracobrachialis|sartorius|gracilis|adductor|vastus|rectus|semitendinosus|semimembranosus|soleus|platysma|hyoid|digastric|mylohyoid|iliacus|psoas|piriformis|obturator|gemellus|tensor|iliocostalis|longissimus|semispinalis/i
  function warpFrom(label: string, include: (name: string) => boolean, rejectOutliers = false) {
    const refs: Ref[] = []
    const seen = new Set<string>()
    for (const [fj, concept, name] of headers) {
      if (!concept || !name || seen.has(concept)) continue
      if (!include(name)) continue
      const f3 = path.join(V3_OBJ, `${concept}.obj`)
      if (!fs.existsSync(f3)) continue
      seen.add(concept)
      const a = centroidOf(f3)
      const b = centroidOf(path.join(V4_OBJ, `${fj}.obj`))
      refs.push({ name, at: a, d: [b[0] - a[0], b[1] - a[1], b[2] - a[2]] })
    }
    if (refs.length < 80) throw new Error(`Too few 3.0/4.0 reference pairs (${refs.length}) — refusing to warp.`)
    // 2. Leave-one-out validation of the warp (optionally rejecting inconsistent references first)
    const loo = () =>
      refs.map((r) => {
        const p = predict(refs, r.at, r)
        return { r, e: Math.hypot(p[0] - r.d[0], p[1] - r.d[1], p[2] - r.d[2]) }
      })
    for (let it = 0; rejectOutliers && it < 5; it++) {
      const bad = loo().filter((x) => x.e > OUTLIER_MM)
      if (!bad.length) break
      report.push(`  ${label}: rejected ${bad.length} inconsistent reference(s): ${bad.map((x) => `${x.r.name} (${x.e.toFixed(0)} mm)`).join(', ')}`)
      for (const b of bad) refs.splice(refs.indexOf(b.r), 1)
    }
    const errs = refs.map((r) => {
      const p = predict(refs, r.at, r)
      return { r, e: Math.hypot(p[0] - r.d[0], p[1] - r.d[1], p[2] - r.d[2]) }
    })
    const sorted = errs.map((x) => x.e).sort((a, b) => a - b)
    const q = (f: number) => sorted[Math.min(sorted.length - 1, Math.floor(f * sorted.length))]
    report.push(`3.0→4.0 warp (${label}): ${refs.length} reference pairs; leave-one-out error median ${q(0.5).toFixed(1)} mm, p90 ${q(0.9).toFixed(1)} mm, max ${q(1).toFixed(1)} mm`)
    if (q(0.5) > MAX_MEDIAN_ERR_MM) throw new Error(`Warp median error ${q(0.5).toFixed(1)} mm exceeds ${MAX_MEDIAN_ERR_MM} mm — refusing to import 3.0 meshes.`)
    return { refs, errs }
  }
  const mskWarp = warpFrom('musculoskeletal', (n) => MSK_REF.test(n))
  const organWarp = warpFrom('organs', (n) => MSK_REF.test(n), true)

  // 3. Select whitelisted structures absent from 4.0
  const out: (RawMesh & { system: System })[] = []
  const candidates: string[] = []
  for (const f of fs.readdirSync(V3_OBJ).filter((f) => /^FMA\d+\.obj$/.test(f))) {
    const id = f.replace('.obj', '')
    const name = names.get(id)
    if (!name) continue
    const whole = wholeMuscle(stripSide(name)).whole
    if (v4Wholes.has(whole)) continue
    candidates.push(`${id}\t${name}\t-> ${whole}`)
    const system = V3_WHITELIST[whole]
    if (!system) continue
    const file = path.join(V3_OBJ, f)
    const c = centroidOf(file)
    const { refs, errs } = system === 'bone' || system === 'muscle' ? mskWarp : organWarp
    // Local accuracy estimate: LOO error of the references nearest to this structure
    const local = errs
      .map((x) => ({ ...x, dist: Math.hypot(x.r.at[0] - c[0], x.r.at[1] - c[1], x.r.at[2] - c[2]) }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, K)
      .map((x) => x.e)
      .sort((a, b) => a - b)
    const localP90 = local[Math.floor(0.9 * (local.length - 1))]
    report.push(`  import ${name}: local warp error ≈ ${localP90.toFixed(1)} mm (p90 of ${K} nearest refs)`)
    if (localP90 > MAX_LOCAL_P90_ERR_MM) {
      report.push(`    -> SKIPPED: local warp error too high for an accurate placement`)
      continue
    }
    out.push({
      fileId: id,
      concept: id,
      name: name.charAt(0).toUpperCase() + name.slice(1),
      path: file,
      source: 'bp3d-3.0',
      system,
      warp: (p: P) => {
        const d = predict(refs, p)
        return [p[0] + d[0], p[1] + d[1], p[2] + d[2]]
      }
    })
  }
  fs.mkdirSync(path.join(__dirname, 'out'), { recursive: true })
  fs.writeFileSync(path.join(__dirname, 'out', 'v3-candidates.txt'), candidates.sort((a, b) => a.split('\t')[1].localeCompare(b.split('\t')[1])).join('\n') + '\n')
  report.push(`BP3D 3.0 gap fill: imported ${out.length} meshes (${new Set(out.map((m) => wholeMuscle(stripSide(m.name)).whole)).size} structures).`)
  return { meshes: out, report }
}
