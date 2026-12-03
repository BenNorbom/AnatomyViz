// Import nerves (and the spinal cord) from Z-Anatomy (CC BY-SA 4.0), which BodyParts3D does not model.
//
// Source: the Z-Anatomy FBX models (github.com/LluisV/Z-Anatomy, branch PC-Version, Resources/Models/FBX),
// exported by pipeline/zanatomy/export.py (headless Blender) into pipeline/.cache/zanatomy/<system>/ as
// one OBJ per object + index.tsv (file, name, parent chain, vertex count).
//
// Z-Anatomy is a different body from BodyParts3D 4.0 (metres, same axes and handedness, but re-meshed and
// re-posed: matched bones are 12-29 mm apart after a global scale + translation fit), so meshes cannot be
// dropped in. Method (measured, not assumed; same approach as v3fill.ts):
//   * Reference pairs: bones with the same name (and side) in both bodies (muscles are defined differently). Their centroid
//     offsets sample the displacement field; elongated bones also contribute cross-section centres at
//     6-94% of their length, so long limbs are sampled along their length
//     (nerves run the whole limb).
//   * Global fit: uniform scale + translation (least squares). Then each vertex moves by an inverse-
//     distance-weighted blend of the K nearest reference residuals (a smooth local warp).
//   * Leave-one-out validation; inconsistent references (mesh-definition mismatches) are rejected; the
//     build FAILS if the warp is not accurate enough.
//   * Each imported nerve's local error is checked ALONG ITS LENGTH (the worst stretch), not only at its
//     centroid; a nerve whose worst stretch exceeds MAX_LOCAL_P90_ERR_MM is skipped and logged.
//   * Only whitelisted groups are imported; names already modelled by BodyParts3D are never replaced.
import fs from 'node:fs'
import path from 'node:path'
import { CACHE } from './bp3d'
import type { RawMesh, System } from './catalog'

const Z = path.join(__dirname, '.cache', 'zanatomy')
const V4_OBJ = path.join(CACHE, 'obj', 'isa_BP3D_4.0_obj_99')
const K = 8
const MAX_MEDIAN_ERR_MM = 6
const MAX_LOCAL_P90_ERR_MM = 12
const OUTLIER_MM = 15

type P = [number, number, number]

interface Row { file: string; name: string; parents: string; nv: number; dir: string }

function readIndex(sub: string): Row[] {
  const dir = path.join(Z, sub)
  const f = path.join(dir, 'index.tsv')
  if (!fs.existsSync(f)) return []
  return fs
    .readFileSync(f, 'utf8')
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((l) => l.split('\t'))
    .map(([file, name, parents, nv]) => ({ file, name, parents, nv: +nv, dir }))
    .filter((r) => r.nv > 8) // 8-vertex objects are label anchors, not anatomy
}

/** "Median nerve.r" -> { side: 'right', base: 'median nerve' } */
function parseName(name: string): { side: 'right' | 'left' | null; base: string } {
  const m = name.match(/^(.*)\.(r|l)$/)
  const raw = (m ? m[1] : name).replace(/\s+/g, ' ').trim()
  return { side: m ? (m[2] === 'r' ? 'right' : 'left') : null, base: raw.toLowerCase() }
}

function readVerts(file: string): P[] {
  const out: P[] = []
  for (const l of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!l.startsWith('v ')) continue
    const p = l.split(/\s+/)
    out.push([+p[1], +p[2], +p[3]])
  }
  return out
}

/** Surface (triangle-area weighted) centroid: independent of how densely a mesh is tessellated.
 *  Z-Anatomy re-meshed its bones, so plain vertex means slide along a shaft without the bone moving. */
function areaCentroid(file: string): P {
  const v: P[] = []
  const c: P = [0, 0, 0]
  let total = 0
  for (const l of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (l.startsWith('v ')) {
      const p = l.split(/\s+/)
      v.push([+p[1], +p[2], +p[3]])
    } else if (l.startsWith('f ')) {
      const ids = l.trim().split(/\s+/).slice(1).map((x) => parseInt(x.split('/')[0], 10) - 1)
      for (let i = 1; i + 1 < ids.length; i++) {
        const a = v[ids[0]], b = v[ids[i]], d = v[ids[i + 1]]
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
        const w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]
        const area = 0.5 * Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0])
        total += area
        for (let k = 0; k < 3; k++) c[k] += (area * (a[k] + b[k] + d[k])) / 3
      }
    }
  }
  return [c[0] / total, c[1] / total, c[2] / total]
}

const mean = (vs: P[]): P => {
  const c: P = [0, 0, 0]
  for (const v of vs) { c[0] += v[0]; c[1] += v[1]; c[2] += v[2] }
  return [c[0] / vs.length, c[1] / vs.length, c[2] / vs.length]
}

/** principal axis by power iteration on the covariance */
function principal(vs: P[], c: P): { axis: P; ratio: number; len: number } {
  const C = [0, 0, 0, 0, 0, 0, 0, 0, 0]
  for (const v of vs) {
    const d = [v[0] - c[0], v[1] - c[1], v[2] - c[2]]
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i * 3 + j] += d[i] * d[j]
  }
  let a: P = [0.3, 0.5, 0.8]
  for (let it = 0; it < 50; it++) {
    const b: P = [C[0] * a[0] + C[1] * a[1] + C[2] * a[2], C[3] * a[0] + C[4] * a[1] + C[5] * a[2], C[6] * a[0] + C[7] * a[1] + C[8] * a[2]]
    const n = Math.hypot(...b)
    a = [b[0] / n, b[1] / n, b[2] / n]
  }
  const proj = vs.map((v) => (v[0] - c[0]) * a[0] + (v[1] - c[1]) * a[1] + (v[2] - c[2]) * a[2])
  const sorted = proj.slice().sort((x, y) => x - y)
  const len = sorted[Math.floor(0.98 * (sorted.length - 1))] - sorted[Math.floor(0.02 * (sorted.length - 1))]
  // spread perpendicular to the axis
  let perp = 0
  vs.forEach((v, i) => {
    const d = [v[0] - c[0] - proj[i] * a[0], v[1] - c[1] - proj[i] * a[1], v[2] - c[2] - proj[i] * a[2]]
    perp = Math.max(perp, Math.hypot(...d))
  })
  return { axis: a, ratio: len / Math.max(1e-9, 2 * perp), len }
}

/** centre of the cross-section at fraction f (0..1) of the bone's length along `axis` (slab of ±2.5%) */
function slab(vs: P[], c: P, axis: P, f: number): P | null {
  const proj = vs.map((v) => (v[0] - c[0]) * axis[0] + (v[1] - c[1]) * axis[1] + (v[2] - c[2]) * axis[2])
  const s = proj.slice().sort((x, y) => x - y)
  const lo = s[Math.floor(0.02 * (s.length - 1))]
  const hi = s[Math.floor(0.98 * (s.length - 1))]
  const at = lo + f * (hi - lo)
  const w = 0.025 * (hi - lo)
  const sel = vs.filter((_, i) => Math.abs(proj[i] - at) <= w)
  return sel.length >= 12 ? mean(sel) : null
}

interface Ref { name: string; at: P; d: P }

function predict(refs: Ref[], p: P, skip?: Ref): P {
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

/** Which Z-Anatomy objects are imported, and as what. Returns null to skip. */
function select(r: Row): { system: System; name: string } | null {
  const { side, base } = parseName(r.name)
  const p = r.parents
  if (/^\(|\*/.test(base)) return null // editorial/communicating fragments, uncertain names
  // Z-Anatomy draws these two on top of each other (2 mm apart on average): neither label can be trusted
  // for the mesh, and keeping one would make the other a false synonym. Not imported.
  if (/^posterior division of (superior|middle) trunk of brachial plexus$/.test(base)) return null
  const sided = (n: string) => (side ? `${side === 'right' ? 'Right' : 'Left'} ${n}` : n.charAt(0).toUpperCase() + n.slice(1))
  const clean = base.replace(/\s*\((?:[ivx]+)\)$/, '') // "facial nerve (vii)" -> "facial nerve"
  if (/^Peripheral nervous system\.g > (Spinal nerves|Cranial nerves)\.g/.test(p)) return { system: 'nerve', name: sided(clean) }
  if (/^Peripheral nervous system\.g > Roots of nerves\.g/.test(p) && base === 'cauda equina') return { system: 'nerve', name: sided(clean) }
  if (/Thoracolumbar part of autonomic division/.test(p) && /^(sympathetic trunk|ganglia of sympathetic trunk)$/.test(base)) return { system: 'nerve', name: sided(clean) }
  // The outer white-matter surface is the spinal cord as seen in dissection and on a practical.
  if (/^Central nervous system\.g > Spinal cord\.g/.test(p) && base === 'white matter of spinal cord') return { system: 'cns', name: sided('spinal cord') }
  return null
}

export function loadZFill(existing: Set<string>): { meshes: (RawMesh & { system: System })[]; report: string[] } {
  const report: string[] = []
  const nervous = readIndex('nervous')
  if (!nervous.length) {
    report.push('Z-Anatomy export not present: nerve import skipped.')
    return { meshes: [], report }
  }

  // ---- 1. reference pairs (bones present in both bodies) ----
  const v4 = new Map<string, string>()
  for (const l of fs.readFileSync(path.join(CACHE, 'headers.tsv'), 'utf8').trim().split(/\r?\n/)) {
    const [fj, , name] = l.split('\t')
    if (fj && name) v4.set(name.toLowerCase().replace(/\s+/g, ' ').trim(), path.join(V4_OBJ, `${fj}.obj`))
  }
  interface Pair { name: string; za: P[]; bp: P[]; ca: P; cb: P }
  const pairs: Pair[] = []
  const seen = new Set<string>()
  // Bones only: muscles are defined differently in the two datasets (Z-Anatomy muscles often include their
  // tendons: extensor digitorum longus disagrees by 105 mm), which polluted the field and made genuine
  // limb-bone offsets look like outliers. Bones have the same definition in both.
  for (const r of readIndex('skeletal')) {
    const { side, base } = parseName(r.name)
    const key = side ? `${side} ${base}` : base
    const f = v4.get(key)
    if (!f || !fs.existsSync(f) || seen.has(key)) continue
    seen.add(key)
    const zf = path.join(r.dir, r.file)
    pairs.push({ name: key, za: readVerts(zf), bp: readVerts(f), ca: areaCentroid(zf), cb: areaCentroid(f) })
  }
  if (pairs.length < 60) throw new Error(`Too few Z-Anatomy/BP3D reference pairs (${pairs.length}): refusing to warp.`)

  // ---- 2. global uniform scale + translation (Z-Anatomy is in metres) ----
  const ca = pairs.map((p) => p.ca)
  const cb = pairs.map((p) => p.cb)
  const ma = mean(ca)
  const mb = mean(cb)
  let num = 0, den = 0
  ca.forEach((a, i) => { for (let k = 0; k < 3; k++) { num += (a[k] - ma[k]) * (cb[i][k] - mb[k]); den += (a[k] - ma[k]) ** 2 } })
  const s = num / den
  const t: P = [mb[0] - s * ma[0], mb[1] - s * ma[1], mb[2] - s * ma[2]]
  const glob = (p: P): P => [s * p[0] + t[0], s * p[1] + t[1], s * p[2] + t[2]]
  report.push(`Z-Anatomy → BP3D 4.0 global fit: scale ${s.toFixed(1)}, translation (${t.map((x) => x.toFixed(1)).join(', ')}) mm, from ${pairs.length} matched bones.`)

  // ---- 3. reference residuals: centroids + end points of elongated bones ----
  const refs: Ref[] = []
  pairs.forEach((p, i) => {
    const a = glob(ca[i])
    refs.push({ name: p.name, at: a, d: [cb[i][0] - a[0], cb[i][1] - a[1], cb[i][2] - a[2]] })
    const za = p.za.map(glob)
    const pa = principal(za, a)
    const pb = principal(p.bp, cb[i])
    // only clearly elongated structures of similar length in both bodies (same definition)
    if (pa.ratio < 3 || pb.ratio < 3 || Math.abs(pa.len - pb.len) > 0.15 * pb.len) return
    const axisB: P = pa.axis[0] * pb.axis[0] + pa.axis[1] * pb.axis[1] + pa.axis[2] * pb.axis[2] < 0 ? [-pb.axis[0], -pb.axis[1], -pb.axis[2]] : pb.axis
    // cross-section centres along the shaft: the two bodies' limbs differ in length (Z-Anatomy tibia ~5%
    // shorter, humerus ~4% longer), so sample at the same FRACTION of each bone's length. (Extreme end
    // points were tried and dropped: they average the articular surfaces, whose shapes differ, giving
    // the largest leave-one-out errors at the knee.)
    for (const f of [0.06, 0.2, 0.35, 0.5, 0.65, 0.8, 0.94]) {
      const sa = slab(za, a, pa.axis, f)
      const sb = slab(p.bp, cb[i], axisB, f)
      if (sa && sb) refs.push({ name: `${p.name} (${Math.round(f * 100)}%)`, at: sa, d: [sb[0] - sa[0], sb[1] - sa[1], sb[2] - sa[2]] })
    }
  })

  // ---- 4. leave-one-out validation with outlier rejection ----
  const loo = () => refs.map((r) => { const q = predict(refs, r.at, r); return { r, e: Math.hypot(q[0] - r.d[0], q[1] - r.d[1], q[2] - r.d[2]) } })
  for (let it = 0; it < 5; it++) {
    const bad = loo().filter((x) => x.e > OUTLIER_MM)
    if (!bad.length) break
    report.push(`  Z-Anatomy warp: rejected ${bad.length} inconsistent reference(s): ${bad.map((x) => `${x.r.name} (${x.e.toFixed(0)} mm)`).join(', ')}`)
    for (const b of bad) refs.splice(refs.indexOf(b.r), 1)
  }
  const errs = loo()
  const sorted = errs.map((x) => x.e).sort((a, b) => a - b)
  const q = (f: number) => sorted[Math.min(sorted.length - 1, Math.floor(f * sorted.length))]
  report.push(`Z-Anatomy → BP3D 4.0 warp: ${refs.length} references; leave-one-out error median ${q(0.5).toFixed(1)} mm, p90 ${q(0.9).toFixed(1)} mm, max ${q(1).toFixed(1)} mm`)
  report.push(`  worst references: ${errs.slice().sort((x, y) => y.e - x.e).slice(0, 8).map((x) => `${x.r.name} ${x.e.toFixed(1)} mm`).join(', ')}`)
  if (q(0.5) > MAX_MEDIAN_ERR_MM) throw new Error(`Z-Anatomy warp median error ${q(0.5).toFixed(1)} mm exceeds ${MAX_MEDIAN_ERR_MM} mm: refusing to import.`)
  const localErr = (p: P) => {
    const near = errs
      .map((x) => ({ e: x.e, dist: Math.hypot(x.r.at[0] - p[0], x.r.at[1] - p[1], x.r.at[2] - p[2]) }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, K)
      .map((x) => x.e)
      .sort((a, b) => a - b)
    return near[Math.floor(0.9 * (near.length - 1))]
  }
  const warp = (p: P): P => {
    const g = glob(p)
    const d = predict(refs, g)
    return [g[0] + d[0], g[1] + d[1], g[2] + d[2]]
  }

  // ---- 5. select and check each nerve along its length ----
  const out: (RawMesh & { system: System })[] = []
  const skipped: string[] = []
  for (const r of nervous) {
    const sel = select(r)
    if (!sel) continue
    const whole = sel.name.replace(/^(Right|Left) /, '').toLowerCase()
    if (existing.has(whole)) { skipped.push(`${sel.name}: already modelled by BodyParts3D`); continue }
    const file = path.join(r.dir, r.file)
    const vs = readVerts(file).map(glob)
    const step = Math.max(1, Math.floor(vs.length / 40))
    let worst = 0
    for (let i = 0; i < vs.length; i += step) worst = Math.max(worst, localErr(vs[i]))
    if (worst > MAX_LOCAL_P90_ERR_MM) { skipped.push(`${sel.name}: local warp error up to ${worst.toFixed(1)} mm along its length`); continue }
    out.push({ fileId: `ZA_${r.dir.split(/[\\/]/).pop()}_${r.file.replace('.obj', '')}`, concept: `ZA:${sel.name}`, name: sel.name, path: file, source: 'z-anatomy', system: sel.system, warp })
  }
  report.push(`Z-Anatomy import: ${out.length} meshes (${new Set(out.map((m) => m.name.replace(/^(Right|Left) /, ''))).size} structures); skipped ${skipped.length}:`, ...skipped.map((x) => '  ' + x))
  return { meshes: out, report }
}
