// Build 3D assets + manifest from BodyParts3D (CC BY 4.0).
//   npm run build:models
// Outputs:
//   src/renderer/public/models/{bones,muscles}.glb
//   src/renderer/src/data/manifest.json
//   pipeline/out/excluded.txt, pipeline/out/report.txt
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
  displayName,
  sideOf,
  slug,
  stripSide,
  wholeMuscle,
  type RawMesh,
  type Side,
  type System
} from './catalog'
import { SYNONYMS } from './synonyms'
import { loadV3Fill } from './v3fill'

const ROOT = path.join(__dirname, '..')
const OUT_MODELS = path.join(ROOT, 'src/renderer/public/models')
const OUT_DATA = path.join(ROOT, 'src/renderer/src/data')
const OUT_PIPE = path.join(__dirname, 'out')
const SIMPLIFY_ERROR = 0.002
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
      const [, x, y, z] = l.split(/\s+/)
      v.push(+x / 1000, +z / 1000, -+y / 1000)
    } else if (l.startsWith('vn ')) {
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
  return null
}

function excludedRoots(o: Ontology): Set<string> {
  const roots = new Set<string>()
  for (const n of EXCLUDED_ROOT_NAMES) {
    const id = o.byName.get(n)
    if (id) roots.add(id)
  }
  if (!roots.has(o.byName.get('skin')!) || !roots.has(o.byName.get('perineal muscle')!)) {
    throw new Error('Exclusion roots "skin" / "perineal muscle" not found — refusing to build.')
  }
  return roots
}

// ---------------- main ----------------
async function main() {
  fs.mkdirSync(OUT_MODELS, { recursive: true })
  fs.mkdirSync(OUT_DATA, { recursive: true })
  fs.mkdirSync(OUT_PIPE, { recursive: true })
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
    const system = classify(o, h.concept, h.name)
    if (!system) {
      unclassified.push({ ...h, path: path.join(V4_DIR, f) })
      continue
    }
    const exByTree = [...exRoots].some((r) => o.isUnder(h.concept, r))
    if (exByTree || EXCLUDED_KEYWORDS.test(h.name)) {
      excluded.push(`${h.fileId}\t${h.concept}\t${h.name}\t${exByTree ? 'FMA-subtree' : 'keyword'}`)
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
    const { whole, part } = r.system === 'muscle' ? wholeMuscle(noSide) : { whole: noSide.replace(/ muscle$/, ''), part: null }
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
      bundle: r.system === 'bone' ? 'bones' : 'muscles',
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
  }
  report.push(...fill.report)
  report.push(`Skipped ${unnamed.length} unnamed 4.0 meshes (no FMA id in file): ${unnamed.join(', ')}`)

  // 4. Recentre: x so the midline is 0 (pure translation keeps laterality), feet at y = 0, z centred.
  const midX = mean(Object.values(meshes).filter((m) => m.side === 'mid').map((m) => m.centroid[0]))
  const allMin: V3 = [Infinity, Infinity, Infinity]
  const allMax: V3 = [-Infinity, -Infinity, -Infinity]
  for (const m of Object.values(meshes)) for (let k = 0; k < 3; k++) { allMin[k] = Math.min(allMin[k], m.min[k]); allMax[k] = Math.max(allMax[k], m.max[k]) }
  const shift: V3 = [-midX, -allMin[1], -(allMin[2] + allMax[2]) / 2]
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

  // 5b. Correct source side-label errors from geometry (logged). Identity (which muscle) is unchanged.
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
  for (const bundle of ['bones', 'muscles']) {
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
    await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0, error: SIMPLIFY_ERROR }))
    const after = getSceneVertexCount(doc.getRoot().listScenes()[0], VertexCountMethod.RENDER)
    report.push(`${bundle}: simplified ${before} -> ${after} vertices (error bound ${SIMPLIFY_ERROR * 100}% of each mesh radius)`)
    await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
    const file = path.join(OUT_MODELS, `${bundle}.glb`)
    await io.write(file, doc)
    report.push(`${bundle}.glb: ${(fs.statSync(file).size / 1e6).toFixed(1)} MB`)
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
    `Meshes: ${Object.keys(meshes).length} | structures: bones ${bySys('bone')}, muscles ${bySys('muscle')} | excluded meshes: ${excluded.length}`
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
