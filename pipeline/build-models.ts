// Build 3D assets + manifest from BodyParts3D (CC BY 4.0).
//   npm run build:models
// Outputs:
//   src/renderer/public/models/<bundle>.glb   (one per body system, see src/shared/systems.ts)
//   src/renderer/src/data/manifest.json
//   pipeline/out/excluded.txt, pipeline/out/report.txt
import { execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { Document, NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions'
import { meshopt, simplify, weld, getSceneVertexCount, VertexCountMethod } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { Ontology, CACHE } from './bp3d'
import {
  EXCLUDED_KEYWORDS,
  EXCLUDED_ROOT_NAMES,
  REQUIRED_EXCLUSION_ROOTS,
  displayName,
  sideOf,
  slug,
  stripSide,
  wholeMuscle,
  type RawMesh,
  type Side,
  type System
} from './catalog'
import { DUPLICATE_PREFERENCE, FORCE_SPLIT, SIDE_NAMES_PART, SKIP_MESH, groupOf, splitName } from './organGroups'
import { SYNONYMS } from './synonyms'
import { loadV3Fill } from './v3fill'
import { loadZFill } from './zanatomy'
import { SYSTEMS, SYSTEM_BY_ID } from '../src/shared/systems'

const MSK = new Set<System>(['bone', 'muscle'])

const ROOT = path.join(__dirname, '..')
const OUT_MODELS = path.join(ROOT, 'src/renderer/public/models')
const OUT_DATA = path.join(ROOT, 'src/renderer/src/data')
const OUT_PIPE = path.join(__dirname, 'out')
const SIMPLIFY_ERROR = 0.002
// Long thin tubes (vessels, nerves) have a large radius relative to their diameter: use a tighter bound.
const SIMPLIFY_ERROR_TUBE = 0.0005
const TUBE = new Set<System>(['artery', 'vein', 'nerve'])
const V4_DIR = path.join(CACHE, 'obj', 'isa_BP3D_4.0_obj_99')

type V3 = [number, number, number]

// ---------------- OBJ parsing ----------------
function readHeader(file: string): { fileId: string; concept: string; name: string } | null {
  const fd = fs.openSync(file, 'r')
  const buf = Buffer.alloc(2048)
  fs.readSync(fd, buf, 0, 2048, 0)
  fs.closeSync(fd)
  const txt = buf.toString('utf8')
  const fileId = txt.match(/# File ID : (\S+)/)?.[1]
  const concept = txt.match(/# Concept ID : (FMA\d+)/)?.[1]
  const name = txt.match(/# English name : (.+)/)?.[1]?.trim() // JS . never matches CR/LF
  if (!fileId || !concept || !name) return null
  return { fileId, concept, name }
}

interface Geo {
  pos: Float32Array<ArrayBuffer>
  nrm: Float32Array<ArrayBuffer>
  idx: Uint32Array<ArrayBuffer>
}

/** Parse OBJ; convert BP3D mm Z-up (X: patient right = -X, Y: anterior = -Y) to meters Y-up (anterior = +Z). */
function parseObj(file: string, warp?: RawMesh['warp']): Geo {
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/)
  const v: number[] = []
  const vn: number[] = []
  const f: number[] = []
  for (const l of lines) {
    if (l.startsWith('v ')) {
      const [, sx, sy, sz] = l.split(/\s+/)
      // The warp works in raw BP3D mm coordinates, so apply it before the axis/unit conversion.
      // (Until v1.2 it was accepted here but never applied: 3.0 imports shipped 8–20 mm off.)
      const [x, y, z] = warp ? warp([+sx, +sy, +sz]) : [+sx, +sy, +sz]
      v.push(x / 1000, z / 1000, -y / 1000)
    } else if (l.startsWith('vn ')) {
      if (warp) continue // source normals no longer match warped positions: recomputed below
      const [, x, y, z] = l.split(/\s+/)
      vn.push(+x, +z, -+y)
    } else if (l.startsWith('f ')) {
      const parts = l.trim().split(/\s+/).slice(1)
      const ids = parts.map((p) => parseInt(p.split('/')[0], 10) - 1)
      for (let i = 1; i + 1 < ids.length; i++) f.push(ids[0], ids[i], ids[i + 1])
    }
  }
  const pos = new Float32Array(v)
  let nrm = new Float32Array(vn)
  if (nrm.length !== pos.length) nrm = computeNormals(pos, f)
  return { pos, nrm, idx: new Uint32Array(f) }
}

/**
 * Regression guard: an imported mesh must end up where its warp says (to within the warp's own
 * non-linearity). Until v1.2 the warp was silently dropped and 3.0 imports shipped 8–20 mm off.
 * `centroid` is the built mesh centroid in metres, Y-up, before recentring.
 */
function assertWarped(r: RawMesh, centroid: V3) {
  if (!r.warp) return
  // expected centroid = mean of the warped source vertices (exact, unlike warping the centroid)
  const w: V3 = [0, 0, 0]
  let n = 0
  for (const l of fs.readFileSync(r.path, 'utf8').split(/\r?\n/)) {
    if (!l.startsWith('v ')) continue
    const p = l.split(/\s+/)
    const q = r.warp([+p[1], +p[2], +p[3]])
    w[0] += q[0]; w[1] += q[1]; w[2] += q[2]; n++
  }
  const expect: V3 = [w[0] / n / 1000, w[2] / n / 1000, -w[1] / n / 1000]
  const off = Math.hypot(...expect.map((e, k) => (e - centroid[k]) * 1000))
  if (off > 0.5) throw new Error(`Warp not applied to ${r.name}: built centroid is ${off.toFixed(1)} mm from the warped position.`)
}

function computeNormals(pos: Float32Array, f: number[]): Float32Array<ArrayBuffer> {
  const n = new Float32Array(pos.length)
  for (let i = 0; i < f.length; i += 3) {
    const [a, b, c] = [f[i] * 3, f[i + 1] * 3, f[i + 2] * 3]
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2]
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2]
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
    for (const k of [a, b, c]) { n[k] += nx; n[k + 1] += ny; n[k + 2] += nz }
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1
    n[i] /= l; n[i + 1] /= l; n[i + 2] /= l
  }
  return n
}

function stats(g: Geo) {
  const min: V3 = [Infinity, Infinity, Infinity]
  const max: V3 = [-Infinity, -Infinity, -Infinity]
  const c: V3 = [0, 0, 0]
  const nv = g.pos.length / 3
  for (let i = 0; i < g.pos.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const x = g.pos[i + k]
      if (x < min[k]) min[k] = x
      if (x > max[k]) max[k] = x
      c[k] += x
    }
  }
  c[0] /= nv; c[1] /= nv; c[2] /= nv
  return { min, max, centroid: c, nv }
}

// ---------------- classification ----------------
function classify(o: Ontology, concept: string, name: string): System | null {
  const n = name.toLowerCase()
  const has = (rootName: string) => {
    const id = o.byName.get(rootName)
    return !!id && o.isUnder(concept, id)
  }
  if (o.name.has(concept)) {
    if (has('bone organ') || has('zone of bone organ')) return 'bone'
    if (has('muscle organ') || has('zone of muscle organ') || has('head of muscle organ')) return 'muscle'
  }
  if (/^(body of sternum|xiphoid process|manubrium)$/.test(n)) return 'bone'
  if (/^set of (dorsal interossei|palmar interossei|lumbricals) of (right|left) hand$/.test(n)) return 'muscle'
  if (/^set of ((right|left) )?(interspinales (cervicis|lumborum)|(anterior|posterior) cervical intertransversarii|levatores costarum (breves|longi))( of (right|left) side)?$/.test(n)) return 'muscle'
  // ---- non-musculoskeletal systems: FMA ancestry first, then unambiguous name forms ----
  if (o.name.has(concept)) {
    if (has('segment of arterial tree organ') || has('artery') || has('set of arteries')) return 'artery'
    if (has('segment of venous tree organ') || has('vein') || has('set of veins')) return 'vein'
    if (has('segment of neural tree organ') || has('nerve') || has('ganglion')) return 'nerve'
    if (has('segment of neuraxis') || has('cell part cluster of neuraxis') || has('white matter of neuraxis') || has('gray matter of neuraxis') || has('gyrus of neuraxis')) return 'cns'
    if (has('intervertebral disk') || has('cartilage organ') || has('ligament organ') || has('articular disk of symphysis') || has('membrane organ')) return 'connective'
  }
  if (/\b(arter(y|ies)|aorta|arterial arch|celiac trunk|(thyrocervical|costocervical) trunk|plantar arch|deep palmar arch)\b/.test(n)) return 'artery'
  if (/\b(veins?|venous|vena cava|coronary sinus)\b/.test(n)) return 'vein'
  if (/\b(nerves?|ganglion)\b/.test(n)) return 'nerve'
  if (/\b(thalamus|hypothalamus|hippocampus|optic (chiasm|tract)|commissure|corpus callosum|pons|amygdala|nucleus|globus pallidus|putamen|capsule|fornix|geniculate body|stria (terminalis|medullaris)|habenula|mammillary body|tuber cinereum|lamina terminalis|peduncle of midbrain|colliculus|septum of telencephalon|white matter of cerebral hemisphere|ventricle|cerebral aqueduct|interventricular foramen|central canal of spinal cord|choroid plexus)\b/.test(n) && !/of heart|papillary|wall of|cavity of/.test(n)) return 'cns'
  if (/\b(ligament|tendon|retinaculum|raphe|membrane|linea alba|iliotibial tract|tendinous (arch|ring)|cartilage|trochlea of superior oblique|tentorium cerebelli)\b/.test(n)) return 'connective'
  return null
}

/** Second pass for meshes no other rule claimed: solid organs and organ parts (after exclusions). */
function isOrgan(o: Ontology, concept: string): boolean {
  if (!o.name.has(concept)) return false
  const immaterial = o.byName.get('immaterial anatomical entity')
  if (immaterial && o.isUnder(concept, immaterial)) return false
  return ['organ', 'cardinal organ part', 'organ component', 'anatomical cluster', 'set of organs', 'tooth', 'material anatomical entity'].some((n) => {
    const id = o.byName.get(n)
    return !!id && o.isUnder(concept, id)
  })
}

function excludedRoots(o: Ontology): Set<string> {
  const roots = new Set<string>()
  for (const n of EXCLUDED_ROOT_NAMES) {
    const id = o.byName.get(n)
    if (id) roots.add(id)
  }
  for (const n of REQUIRED_EXCLUSION_ROOTS) {
    const id = o.byName.get(n)
    if (!id || !roots.has(id)) throw new Error(`Exclusion root "${n}" not found — refusing to build.`)
  }
  return roots
}

// ---------------- main ----------------
async function main() {
  fs.mkdirSync(OUT_MODELS, { recursive: true })
  fs.mkdirSync(OUT_DATA, { recursive: true })
  fs.mkdirSync(OUT_PIPE, { recursive: true })
  // Progress is keyed by structure id: every id that shipped before must still exist.
  //    Baseline = the manifest committed in git HEAD (i.e. what last shipped), not the last local build.
  let prevIds: string[] = []
  try {
    const committed = execSync('git show HEAD:src/renderer/src/data/manifest.json', { cwd: ROOT, maxBuffer: 1 << 28 }).toString()
    prevIds = Object.keys(JSON.parse(committed).structures)
  } catch {
    console.warn('No committed manifest found: structure-id preservation check skipped.')
  }
  const o = new Ontology('isa')
  const exRoots = excludedRoots(o)
  const excluded: string[] = []
  const report: string[] = []
  const unnamed: string[] = []
  const unclassified: { fileId: string; concept: string; name: string; path: string }[] = []

  // 1. Collect raw meshes from BP3D 4.0 (OBJ headers are the authority for concept/name)
  const raws: (RawMesh & { system: System })[] = []
  for (const f of fs.readdirSync(V4_DIR).filter((f) => f.endsWith('.obj'))) {
    const h = readHeader(path.join(V4_DIR, f))
    if (!h) {
      unnamed.push(f) // no concept id/name in the file -> cannot be labelled accurately; skip
      continue
    }
    // Exclusion is checked FIRST, for every mesh, before any classification.
    const exByTree = [...exRoots].some((r) => o.isUnder(h.concept, r))
    if (exByTree || EXCLUDED_KEYWORDS.test(h.name)) {
      excluded.push(`${h.fileId}\t${h.concept}\t${h.name}\t${exByTree ? 'FMA-subtree' : 'keyword'}`)
      continue
    }
    if (SKIP_MESH.test(stripSide(h.name))) {
      report.push(`Skipped cavity/space mesh (duplicates a wall mesh): ${h.fileId} ${h.name}`)
      continue
    }
    const system = classify(o, h.concept, h.name)
    if (!system) {
      unclassified.push({ ...h, path: path.join(V4_DIR, f) })
      continue
    }
    raws.push({ ...h, path: path.join(V4_DIR, f), source: 'bp3d-4.0', system })
  }

  // 1b. FMA sometimes files a muscle part under the generic 'organ zone' (e.g. ascending/descending
  //     parts of trapezius). If a mesh is named 'X part/head of Y' and Y is already a recognised
  //     muscle, it belongs to Y.
  const muscleWholes = new Set(raws.filter((r) => r.system === 'muscle').map((r) => wholeMuscle(stripSide(r.name)).whole))
  for (const u of unclassified) {
    const w = wholeMuscle(stripSide(u.name))
    if (w.part && muscleWholes.has(w.whole) && !EXCLUDED_KEYWORDS.test(u.name)) {
      raws.push({ ...u, source: 'bp3d-4.0', system: 'muscle' })
      report.push(`Added by part-of-muscle name rule: ${u.fileId} ${u.name}`)
    } else if (isOrgan(o, u.concept)) {
      raws.push({ ...u, source: 'bp3d-4.0', system: 'organ' })
    } else {
      report.push(`Dropped (no system): ${u.fileId} ${u.concept} ${u.name}`)
    }
  }

  // 2. Group into learner-facing structures
  interface MeshRec {
    file: string
    concept: string
    fmaName: string
    structureId: string
    side: Side
    part: string | null
    system: System
    source: string
    bundle: string
    centroid: V3
    min: V3
    max: V3
    anchor: V3
    normal: V3
    nv: number
  }
  interface StructRec {
    id: string
    name: string
    fmaName: string
    system: System
    synonyms: string[]
    concepts: string[]
    parts: string[]
    meshes: { left: string[]; right: string[]; mid: string[] }
    source: string[]
  }
  const meshes: Record<string, MeshRec> = {}
  const structures: Record<string, StructRec> = {}
  const geos = new Map<string, Geo>()

  function addMesh(r: RawMesh & { system: System }) {
    const side = sideOf(r.name)
    const noSide = stripSide(r.name)
    const { whole, part } = groupOf(r.system, noSide)
    const id = `${r.system}.${slug(whole)}`
    if (!structures[id]) {
      structures[id] = {
        id,
        name: displayName(whole),
        fmaName: whole,
        system: r.system,
        synonyms: SYNONYMS[whole] ?? [],
        concepts: [],
        parts: [],
        meshes: { left: [], right: [], mid: [] },
        source: []
      }
    }
    const s = structures[id]
    if (!s.concepts.includes(r.concept)) s.concepts.push(r.concept)
    if (part && !s.parts.includes(part)) s.parts.push(part)
    if (!s.source.includes(r.source)) s.source.push(r.source)
    const geo = parseObj(r.path, r.warp)
    geos.set(r.fileId, geo)
    const st = stats(geo)
    // anchor = vertex nearest the centroid (always lies on this structure's own surface)
    let best = 0
    let bestD = Infinity
    for (let i = 0; i < geo.pos.length; i += 3) {
      const d = (geo.pos[i] - st.centroid[0]) ** 2 + (geo.pos[i + 1] - st.centroid[1]) ** 2 + (geo.pos[i + 2] - st.centroid[2]) ** 2
      if (d < bestD) { bestD = d; best = i }
    }
    s.meshes[side].push(r.fileId)
    meshes[r.fileId] = {
      file: r.fileId,
      concept: r.concept,
      fmaName: r.name,
      structureId: id,
      side,
      part,
      system: r.system,
      source: r.source,
      bundle: SYSTEM_BY_ID[r.system].bundle,
      centroid: st.centroid,
      min: st.min,
      max: st.max,
      anchor: [geo.pos[best], geo.pos[best + 1], geo.pos[best + 2]],
      normal: [geo.nrm[best], geo.nrm[best + 1], geo.nrm[best + 2]],
      nv: st.nv
    }
  }
  raws.forEach(addMesh)

  // 3. Fill gaps from BP3D 3.0 (only structures entirely absent from 4.0)
  const fill = loadV3Fill(new Set(Object.values(structures).map((s) => s.fmaName)), o)
  for (const r of fill.meshes) {
    if (EXCLUDED_KEYWORDS.test(r.name)) {
      excluded.push(`${r.fileId}\t${r.concept}\t${r.name}\tkeyword(v3)`)
      continue
    }
    addMesh(r)
    assertWarped(r, meshes[r.fileId].centroid)
  }
  report.push(...fill.report)

  // 3a. Nerves and spinal cord from Z-Anatomy (absent from both BodyParts3D releases)
  const zfill = loadZFill(new Set(Object.values(structures).map((s) => s.fmaName)))
  for (const r of zfill.meshes) {
    if (EXCLUDED_KEYWORDS.test(r.name)) {
      excluded.push(`${r.fileId}	${r.concept}	${r.name}	keyword(z-anatomy)`)
      continue
    }
    addMesh(r)
    assertWarped(r, meshes[r.fileId].centroid)
  }
  report.push(...zfill.report)

  // 3b. Non-musculoskeletal duplicate geometry (same mesh under two FMA names, e.g. 'Celiac artery' ==
  //     'Celiac trunk'): overlapping copies flicker and make picking ambiguous. Keep one, by name preference.
  //     (Bones/muscles are left exactly as shipped since v0.1.)
  const dupes: string[] = []
  const nonMsk = Object.values(meshes).filter((m) => !MSK.has(m.system))
  const gone = new Set<string>()
  for (let i = 0; i < nonMsk.length; i++) {
    const a = nonMsk[i]
    if (gone.has(a.file)) continue
    for (let j = i + 1; j < nonMsk.length; j++) {
      const b = nonMsk[j]
      if (gone.has(b.file) || a.system !== b.system) continue
      const d = Math.hypot(a.centroid[0] - b.centroid[0], a.centroid[1] - b.centroid[1], a.centroid[2] - b.centroid[2])
      if (d >= 0.003 || Math.abs(a.nv - b.nv) / Math.max(a.nv, b.nv) >= 0.05) continue
      const sa = structures[a.structureId].fmaName
      const sb = structures[b.structureId].fmaName
      const pa = DUPLICATE_PREFERENCE.indexOf(sa)
      const pb = DUPLICATE_PREFERENCE.indexOf(sb)
      const dropB = pb === -1 || (pa !== -1 && pa < pb)
      const [keep, drop] = dropB ? [a, b] : [b, a]
      gone.add(drop.file)
      const ds = structures[drop.structureId]
      for (const side of ['left', 'right', 'mid'] as const) ds.meshes[side] = ds.meshes[side].filter((f) => f !== drop.file)
      delete meshes[drop.file]
      geos.delete(drop.file)
      const ks = structures[keep.structureId]
      if (![...ds.meshes.left, ...ds.meshes.right, ...ds.meshes.mid].length) {
        delete structures[ds.id]
        if (ds.fmaName !== ks.fmaName && !ks.synonyms.includes(ds.fmaName)) ks.synonyms = [...ks.synonyms, ds.fmaName]
      }
      dupes.push(`${drop.file} "${drop.fmaName}" duplicates ${keep.file} "${keep.fmaName}" -> dropped`)
      if (drop === a) break
    }
  }
  report.push(`Duplicate meshes removed: ${dupes.length}`, ...dupes.map((x) => '  ' + x))
  report.push(`Skipped ${unnamed.length} unnamed 4.0 meshes (no FMA id in file): ${unnamed.join(', ')}`)

  // 4. Recentre: x so the midline is 0 (pure translation keeps laterality), feet at y = 0, z centred.
  //    The frame is defined by the musculoskeletal meshes only, so adding asymmetric viscera (heart, liver)
  //    never moves existing bones/muscles.
  const mskMeshes = Object.values(meshes).filter((m) => MSK.has(m.system))
  const midX = mean(mskMeshes.filter((m) => m.side === 'mid').map((m) => m.centroid[0]))
  const mskMin: V3 = [Infinity, Infinity, Infinity]
  const mskMax: V3 = [-Infinity, -Infinity, -Infinity]
  for (const m of mskMeshes) for (let k = 0; k < 3; k++) { mskMin[k] = Math.min(mskMin[k], m.min[k]); mskMax[k] = Math.max(mskMax[k], m.max[k]) }
  const allMin: V3 = [Infinity, Infinity, Infinity]
  const allMax: V3 = [-Infinity, -Infinity, -Infinity]
  for (const m of Object.values(meshes)) for (let k = 0; k < 3; k++) { allMin[k] = Math.min(allMin[k], m.min[k]); allMax[k] = Math.max(allMax[k], m.max[k]) }
  const shift: V3 = [-midX, -mskMin[1], -(mskMin[2] + mskMax[2]) / 2]
  for (const [fid, g] of geos) {
    for (let i = 0; i < g.pos.length; i += 3) { g.pos[i] += shift[0]; g.pos[i + 1] += shift[1]; g.pos[i + 2] += shift[2] }
    const m = meshes[fid]
    for (const key of ['centroid', 'min', 'max', 'anchor'] as const) m[key] = m[key].map((x, k) => round(x + shift[k])) as V3
    m.normal = m.normal.map((x) => round(x, 4)) as V3
  }

  // 5a. Global convention check from asymmetric organs in the raw 4.0 data:
  //     spleen is on the patient's LEFT, right kidney on the RIGHT -> patient left must be +X.
  const rawBoundsX = (name: string) => {
    const f = fs.readdirSync(V4_DIR).find((f) => readHeader(path.join(V4_DIR, f))?.name.toLowerCase() === name)
    if (!f) throw new Error(`convention check needs "${name}"`)
    const b = fs.readFileSync(path.join(V4_DIR, f), 'utf8').match(/Bounds\(mm\): \(([-\d.]+),[^)]*\)-\(([-\d.]+),/)!
    return (+b[1] + +b[2]) / 2
  }
  const spleenX = rawBoundsX('spleen')
  const rKidneyX = rawBoundsX('right kidney')
  if (!(spleenX > 0 && rKidneyX < 0)) throw new Error('Global left/right convention check failed (spleen/right kidney).')
  report.push(`Convention: spleen x=${spleenX.toFixed(0)} mm (+ = patient left), right kidney x=${rKidneyX.toFixed(0)} mm.`)

  // 4b. Non-musculoskeletal left/right: only a true mirror-image pair (kidneys, eyes, carotids) keeps
  //     left/right meshes. Anything else (right vs left atrium, right vs left gastric artery, single-sided
  //     vessels) becomes separately named structures that keep FMA's side label and are never side-corrected.
  const splits: string[] = []
  const cx = (ids: string[], k: number) => mean(ids.map((i) => meshes[i].centroid[k]))
  for (const s of Object.values(structures)) {
    if (MSK.has(s.system)) continue
    const { left, right } = s.meshes
    if (!left.length && !right.length) continue
    // mirror pair: left lies to patient-left of right, symmetric about a centre near the midline
    // (BP3D's head sits ~8 mm off the body midline, so the pair's own centre is used), same height/depth.
    const mirrored =
      left.length > 0 &&
      right.length > 0 &&
      cx(left, 0) > cx(right, 0) + 0.008 &&
      Math.abs((cx(left, 0) + cx(right, 0)) / 2) < 0.015 &&
      Math.abs(cx(left, 1) - cx(right, 1)) < 0.03 &&
      Math.abs(cx(left, 2) - cx(right, 2)) < 0.03
    const force = FORCE_SPLIT.test(s.fmaName) && s.system !== 'cns'
    if (mirrored && !force) continue
    if (/\b(right|left)\b/.test(s.fmaName) || SIDE_NAMES_PART.test(s.fmaName)) {
      // name already states its side (FMA had two side words), or the side word named a part
      // (left cusp of aortic valve): keep it as a single mid structure
      for (const side of ['left', 'right'] as const) for (const f of s.meshes[side]) meshes[f].side = 'mid'
      s.meshes = { left: [], right: [], mid: [...s.meshes.mid, ...s.meshes.left, ...s.meshes.right] }
      continue
    }
    for (const side of ['left', 'right'] as const) {
      if (!s.meshes[side].length) continue
      const whole = splitName(side, s.fmaName)
      const id = `${s.system}.${slug(whole)}`
      const existing = structures[id]
      if (existing) {
        // e.g. lingular bronchi (named left by anatomical fact) + the left side of 'segmental bronchi'
        if (existing.system !== s.system) throw new Error(`split collision across systems: ${id}`)
        for (const f of s.meshes[side]) {
          meshes[f].structureId = id
          meshes[f].side = 'mid'
          existing.meshes.mid.push(f)
          if (meshes[f].part && !existing.parts.includes(meshes[f].part!)) existing.parts.push(meshes[f].part!)
        }
        splits.push(`${s.id} [${side}] -> merged into ${id}`)
        continue
      }
      structures[id] = {
        ...s,
        id,
        name: displayName(whole),
        fmaName: whole,
        synonyms: SYNONYMS[whole] ?? [],
        parts: [...new Set(s.meshes[side].map((f) => meshes[f].part).filter((p): p is string => !!p))],
        meshes: { left: [], right: [], mid: [...s.meshes[side]] },
        source: [...new Set(s.meshes[side].map((f) => meshes[f].source))]
      }
      for (const f of s.meshes[side]) {
        meshes[f].structureId = id
        meshes[f].side = 'mid'
      }
      splits.push(`${s.id} [${side}] -> ${id}${mirrored ? ' (forced)' : ''}`)
    }
    if (s.meshes.mid.length) {
      s.meshes.left = []
      s.meshes.right = []
    } else delete structures[s.id]
  }
  report.push(`Non-mirrored left/right splits: ${splits.length}`, ...splits.map((x) => '  ' + x))

  // 5b. Correct source side-label errors from geometry (logged). Identity (which muscle) is unchanged.
  //     Only mirrored pairs reach here with left/right meshes, so the correction is valid for them.
  const corrections: string[] = []
  const setSide = (m: MeshRec, side: Side) => {
    const s = structures[m.structureId]
    s.meshes[m.side] = s.meshes[m.side].filter((x) => x !== m.file)
    s.meshes[side].push(m.file)
    corrections.push(`${m.file} "${m.fmaName}" at x=${(m.centroid[0] * 1000).toFixed(0)} mm -> side corrected to ${side}`)
    m.side = side
  }
  for (const m of Object.values(meshes)) {
    if (m.side === 'mid') continue
    const x = m.centroid[0]
    if (Math.abs(x) >= 0.025) {
      const geoSide: Side = x > 0 ? 'left' : 'right'
      if (geoSide !== m.side) setSide(m, geoSide)
    }
  }
  // near-midline pairs: compare partners with the same structure + part
  for (const s of Object.values(structures)) {
    for (const l of [...s.meshes.left]) {
      const ml = meshes[l]
      if (Math.abs(ml.centroid[0]) >= 0.025) continue
      const partner = s.meshes.right.map((r) => meshes[r]).find((mr) => mr.part === ml.part && Math.abs(mr.centroid[0]) < 0.025)
      if (partner && ml.centroid[0] < partner.centroid[0] - 0.002) {
        setSide(ml, 'right')
        setSide(partner, 'left')
      }
    }
  }
  report.push(`Side-label corrections from geometry: ${corrections.length}`, ...corrections.map((c) => '  ' + c))

  // 5c. Orientation & laterality assertions (fail the build if anything is off)
  const errors: string[] = []
  const c = (sid: string, side: Side = 'mid') => {
    const s = structures[sid]
    if (!s) throw new Error(`check needs structure ${sid}`)
    const ids = s.meshes[side].length ? s.meshes[side] : [...s.meshes.left, ...s.meshes.right, ...s.meshes.mid]
    return [0, 1, 2].map((k) => mean(ids.map((i) => meshes[i].centroid[k]))) as V3
  }
  if (!(c('bone.frontal_bone')[1] > c('bone.calcaneus', 'right')[1] + 1.2)) errors.push('Skull is not superior to the feet')
  if (!(c('bone.body_of_sternum')[2] > c('bone.sixth_thoracic_vertebra')[2] + 0.05)) errors.push('Sternum is not anterior to the vertebral column')
  if (!(c('bone.patella', 'right')[2] > c('bone.femur', 'right')[2])) errors.push('Patella is not anterior to the femur')
  if (!(c('bone.calcaneus', 'right')[2] < c('bone.first_metatarsal_bone', 'right')[2])) errors.push('Heel is not posterior to the forefoot')
  // Viscera, vessels and brain (textbook relations that hold in every normal body)
  if (!(c('organ.liver')[0] < -0.02)) errors.push('Liver is not on the patient right')
  if (!(c('organ.spleen')[0] > 0.04)) errors.push('Spleen is not on the patient left')
  if (!(c('organ.stomach')[0] > 0)) errors.push('Stomach is not left of the midline')
  if (!(c('organ.ventricle')[0] > 0)) errors.push('Ventricles (apex side) are not left of the midline')
  if (!(c('organ.right_atrium')[0] < c('organ.left_atrium')[0])) errors.push('Right atrium is not right of the left atrium')
  if (!(c('organ.right_atrium')[2] > c('organ.left_atrium')[2])) errors.push('Left atrium is not the most posterior chamber')
  if (!(c('artery.arch_of_aorta')[1] > c('organ.ventricle')[1])) errors.push('Aortic arch is not superior to the ventricles')
  if (!(c('vein.inferior_vena_cava')[0] < c('artery.abdominal_aorta')[0])) errors.push('IVC is not right of the abdominal aorta')
  if (!(c('organ.trachea')[2] > c('organ.esophagus')[2])) errors.push('Trachea is not anterior to the esophagus')
  if (!(c('organ.upper_lobe_of_right_lung')[0] < 0 && c('organ.upper_lobe_of_left_lung')[0] > 0)) errors.push('Lung sides are wrong')
  if (!(c('organ.middle_lobe_of_lung')[0] < 0)) errors.push('Middle lobe is not in the right lung')
  if (!(c('organ.urinary_bladder')[1] < c('organ.kidney', 'right')[1])) errors.push('Bladder is not inferior to the kidneys')
  if (!(c('cns.cerebellum')[2] < c('cns.superior_frontal_gyrus')[2] && c('cns.cerebellum')[1] < c('cns.corpus_callosum')[1])) errors.push('Cerebellum is not posterior-inferior')
  // Nerves (Z-Anatomy, warped): textbook relations at specific levels, on both sides. These test the
  // warp where it matters (limbs, joints) independently of its own leave-one-out statistics.
  if (structures['nerve.median_nerve']) {
    /** mean of a structure's vertices within ±hw metres of height y (null if none there) */
    const at = (sid: string, side: Side, y: number, hw = 0.02): V3 | null => {
      const s = structures[sid]
      if (!s) throw new Error(`nerve check needs structure ${sid}`)
      const acc: V3 = [0, 0, 0]
      let n = 0
      for (const id of s.meshes[side].length ? s.meshes[side] : s.meshes.mid) {
        const g = geos.get(id)
        if (!g) continue
        for (let i = 0; i < g.pos.length; i += 3) {
          if (Math.abs(g.pos[i + 1] - y) > hw) continue
          acc[0] += g.pos[i]; acc[1] += g.pos[i + 1]; acc[2] += g.pos[i + 2]; n++
        }
      }
      return n ? [acc[0] / n, acc[1] / n, acc[2] / n] : null
    }
    const need = (label: string, ...ps: (V3 | null)[]) => {
      if (ps.some((p) => !p)) { errors.push(`Nerve check "${label}": structure absent at that level`); return false }
      return true
    }
    let nerveChecks = 0
    for (const side of ['right', 'left'] as const) {
      const S = side === 'right' ? 'Right' : 'Left'
      const yOf = (sid: string) => c(sid, side)[1]
      const humerus = structures['bone.humerus'].meshes[side].map((i) => meshes[i])
      const humLo = Math.min(...humerus.map((m) => m.min[1]))
      // forearm (mid-radius): ulnar nerve medial (closer to the body) to the median nerve
      const yF = yOf('bone.radius')
      const mF = at('nerve.median_nerve', side, yF), uF = at('nerve.ulnar_nerve', side, yF)
      if (need(`${S} forearm`, mF, uF) && !(Math.abs(uF![0]) < Math.abs(mF![0]))) errors.push(`${S} forearm: ulnar nerve is not medial to the median nerve`)
      // mid-arm: radial nerve posterior (spiral groove) to the median nerve
      const yA = yOf('bone.humerus')
      const mA = at('nerve.median_nerve', side, yA), rA = at('nerve.radial_nerve', side, yA)
      if (need(`${S} arm`, mA, rA) && !(rA![2] < mA![2])) errors.push(`${S} arm: radial nerve is not posterior to the median nerve`)
      // distal arm: ulnar nerve behind the humerus (medial epicondyle), median nerve in front of it
      const yE = humLo + 0.04
      const hE = at('bone.humerus', side, yE), uE = at('nerve.ulnar_nerve', side, yE), mE = at('nerve.median_nerve', side, yE)
      if (need(`${S} elbow`, hE, uE, mE)) {
        if (!(uE![2] < hE![2])) errors.push(`${S} elbow: ulnar nerve is not posterior to the distal humerus`)
        if (!(mE![2] > hE![2])) errors.push(`${S} elbow: median nerve is not anterior to the distal humerus`)
      }
      // mid-thigh: sciatic nerve posterior to the femur
      const yT = yOf('bone.femur')
      const fT = at('bone.femur', side, yT), sT = at('nerve.sciatic_nerve', side, yT)
      if (need(`${S} thigh`, fT, sT) && !(sT![2] < fT![2])) errors.push(`${S} thigh: sciatic nerve is not posterior to the femur`)
      // femoral nerve (front of the thigh) anterior to the sciatic nerve
      if (!(c('nerve.femoral_nerve', side)[2] > c('nerve.sciatic_nerve', side)[2])) errors.push(`${S}: femoral nerve is not anterior to the sciatic nerve`)
      // mid-leg: tibial nerve posterior to the tibia; deep fibular nerve (anterior compartment) anterior to it
      const yL = yOf('bone.tibia')
      const tL = at('bone.tibia', side, yL), tn = at('nerve.tibial_nerve', side, yL), dfn = at('nerve.deep_fibular_nerve', side, yL)
      if (need(`${S} leg`, tL, tn, dfn)) {
        if (!(tn![2] < tL![2])) errors.push(`${S} leg: tibial nerve is not posterior to the tibia`)
        if (!(dfn![2] > tn![2])) errors.push(`${S} leg: deep fibular nerve is not anterior to the tibial nerve`)
      }
      nerveChecks += 8
    }
    // spinal cord at T6: inside the vertebra's outline, at the midline
    const t6 = structures['bone.sixth_thoracic_vertebra'].meshes.mid.map((i) => meshes[i])
    const yT6 = mean(t6.map((m) => m.centroid[1]))
    const cord = at('cns.spinal_cord', 'mid', yT6, 0.01)
    if (need('spinal cord at T6', cord)) {
      const inside = t6.some((m) => cord![2] > m.min[2] && cord![2] < m.max[2])
      if (!(Math.abs(cord![0]) < 0.01 && inside)) errors.push('Spinal cord at T6 is not within the vertebra at the midline')
    }
    report.push(`Nerve position checks: ${nerveChecks + 1} passed or reported above.`)
  }
  let latChecked = 0
  for (const s of Object.values(structures)) {
    if (s.meshes.left.length && s.meshes.right.length) {
      const lx = mean(s.meshes.left.map((i) => meshes[i].centroid[0]))
      const rx = mean(s.meshes.right.map((i) => meshes[i].centroid[0]))
      latChecked++
      // Patient's LEFT must be +X (viewer's right in the default anterior view)
      if (!(lx > rx)) errors.push(`Laterality wrong for ${s.name}: left x=${lx.toFixed(3)}, right x=${rx.toFixed(3)}`)
    }
    for (const side of ['left', 'right'] as const) {
      for (const id of s.meshes[side]) {
        const x = meshes[id].centroid[0]
        if (Math.abs(x) >= 0.025 && (x > 0) !== (side === 'left')) errors.push(`Mesh ${id} (${s.name}) side ${side} but x=${x.toFixed(3)}`)
      }
    }
  }
  report.push(`Laterality checked on ${latChecked} paired structures.`)
  if (errors.length) {
    console.error('ORIENTATION/LATERALITY CHECKS FAILED:\n' + errors.join('\n'))
    process.exit(1)
  }

  // 6. Write GLBs (one node per mesh, node name = file id)
  await MeshoptEncoder.ready
  await MeshoptSimplifier.ready
  const io = new NodeIO()
    .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
  for (const sys of SYSTEMS) {
    const bundle = sys.bundle
    const err = TUBE.has(sys.id) ? SIMPLIFY_ERROR_TUBE : SIMPLIFY_ERROR
    if (!Object.values(meshes).some((m) => m.bundle === bundle)) throw new Error(`no meshes for bundle ${bundle}`)
    const doc = new Document()
    const buf = doc.createBuffer()
    const scene = doc.createScene(bundle)
    for (const m of Object.values(meshes).filter((m) => m.bundle === bundle)) {
      const g = geos.get(m.file)!
      const prim = doc
        .createPrimitive()
        .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(g.pos).setBuffer(buf))
        .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(g.nrm).setBuffer(buf))
        .setIndices(doc.createAccessor().setType('SCALAR').setArray(g.idx).setBuffer(buf))
      const mesh = doc.createMesh(m.file).addPrimitive(prim)
      scene.addChild(doc.createNode(m.file).setMesh(mesh).setExtras({ structureId: m.structureId }))
    }
    // Simplify with a strict per-mesh error bound: 0.2% of each mesh's radius (< 0.5 mm for the largest
    // muscles, proportionally finer for small ones), so shape and landmarks are preserved.
    const before = getSceneVertexCount(doc.getRoot().listScenes()[0], VertexCountMethod.RENDER)
    await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0, error: err }))
    const after = getSceneVertexCount(doc.getRoot().listScenes()[0], VertexCountMethod.RENDER)
    report.push(`${bundle}: simplified ${before} -> ${after} vertices (error bound ${err * 100}% of each mesh radius)`)
    await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
    const file = path.join(OUT_MODELS, `${bundle}.glb`)
    await io.write(file, doc)
    report.push(`${bundle}.glb: ${(fs.statSync(file).size / 1e6).toFixed(1)} MB`)
  }

  const lost = prevIds.filter((id) => !structures[id])
  if (lost.length) {
    console.error('STRUCTURE IDS FROM THE PREVIOUS BUILD WOULD DISAPPEAR (user progress would be orphaned):\n' + lost.join('\n'))
    process.exit(1)
  }

  // 7. Manifest
  const manifest = {
    generatedAt: new Date().toISOString(),
    attribution: 'BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International',
    coordinateSystem: 'meters; +Y superior, +Z anterior, +X patient LEFT; feet at y=0, midline x=0',
    bounds: { min: allMin.map((x, k) => round(x + shift[k])), max: allMax.map((x, k) => round(x + shift[k])) },
    structures,
    meshes
  }
  fs.writeFileSync(path.join(OUT_DATA, 'manifest.json'), JSON.stringify(manifest))
  fs.writeFileSync(path.join(OUT_PIPE, 'excluded.txt'), excluded.join('\n') + '\n')
  const bySys = (sys: System) => Object.values(structures).filter((s) => s.system === sys).length
  report.unshift(
    `Meshes: ${Object.keys(meshes).length} | structures: ${SYSTEMS.map((x) => `${x.label} ${bySys(x.id)}`).join(', ')} | excluded meshes: ${excluded.length}`
  )
  report.push('', 'STRUCTURES:', ...Object.values(structures).map((s) => `${s.id}\t${s.name}\tL${s.meshes.left.length} R${s.meshes.right.length} M${s.meshes.mid.length}\t${s.parts.join(', ')}\t${s.source.join(',')}`))
  fs.writeFileSync(path.join(OUT_PIPE, 'report.txt'), report.join('\n') + '\n')
  console.log(report.slice(0, 12).join('\n'))
}

function mean(a: number[]) {
  return a.reduce((x, y) => x + y, 0) / (a.length || 1)
}
function round(x: number, d = 5) {
  const p = 10 ** d
  return Math.round(x * p) / p
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
