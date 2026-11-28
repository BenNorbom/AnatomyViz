// Spatial relationships computed from the 3D model (anatomical position verified: palms forward,
// patient-left = +X, superior = +Y, anterior = +Z). Used to narrate "where it sits" in lessons.
import { MESHES, STRUCTURES, type V3 } from '../data/catalog'

type Axis = 'lateral' | 'superior' | 'anterior'

const FREE_UPPER = /humerus|radius|ulna|scaphoid|lunate|triquetral|pisiform|trapezi|trapezoid|capitate|hamate|metacarpal|phalanx_of_(thumb|index|middle_finger|ring_finger|little_finger)/
const FOOT = /talus|calcaneus|navicular|cuboid|cuneiform|metatarsal|phalanx_of_(big_toe|second_toe|third_toe|fourth_toe|little_toe)|sesamoid_bone_of_foot/
const LEG = /femur|patella|tibia|fibula/

function instance(id: string): { c: V3; size: V3; paired: boolean } {
  const s = STRUCTURES[id]
  const paired = s.meshes.right.length > 0 && s.meshes.left.length > 0
  const files = paired ? s.meshes.right : s.meshes.mid.length ? s.meshes.mid : [...s.meshes.left, ...s.meshes.right]
  const min: V3 = [Infinity, Infinity, Infinity]
  const max: V3 = [-Infinity, -Infinity, -Infinity]
  for (const f of files)
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], MESHES[f].min[k])
      max[k] = Math.max(max[k], MESHES[f].max[k])
    }
  const c: V3 = [0, 1, 2].map((k) => (min[k] + max[k]) / 2) as V3
  const size: V3 = [0, 1, 2].map((k) => max[k] - min[k]) as V3
  return { c, size, paired }
}

function word(id: string, axis: Axis, positive: boolean): string {
  const foot = FOOT.test(id)
  const limb = FREE_UPPER.test(id) || LEG.test(id)
  if (axis === 'lateral') return positive ? 'lateral' : 'medial'
  if (axis === 'superior') {
    if (foot) return positive ? 'dorsal' : 'plantar'
    if (limb) return positive ? 'proximal' : 'distal'
    return positive ? 'superior' : 'inferior'
  }
  if (foot) return positive ? 'distal' : 'proximal'
  return positive ? 'anterior' : 'posterior'
}

/** Direction of `a` relative to `b` in anatomical terms, or null if not clearly along one axis. */
export function relation(a: string, b: string): string | null {
  const A = instance(a)
  const B = instance(b)
  // Separation along each axis, normalised by the structures' own extent along that axis.
  // Side-by-side long bones (radius/ulna) therefore read as lateral/medial, stacked ones as proximal/distal.
  const ext = (k: number) => Math.max(0.004, (A.size[k] + B.size[k]) / 2)
  const sep: Record<Axis, number> = {
    // lateral = farther from the midline; meaningless between two midline structures
    lateral: A.paired || B.paired ? (Math.abs(A.c[0]) - Math.abs(B.c[0])) / ext(0) : 0,
    superior: (A.c[1] - B.c[1]) / ext(1),
    anterior: (A.c[2] - B.c[2]) / ext(2)
  }
  const ranked = (Object.entries(sep) as [Axis, number][]).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]))
  const [axis, v] = ranked[0]
  // require a clear separation (calibrated on textbook pairs) and a clear winner; otherwise stay silent
  if (Math.abs(v) < 0.45 || Math.abs(v) < 1.2 * Math.abs(ranked[1][1])) return null
  return word(a, axis, v > 0)
}

const dist = (a: string, b: string) => {
  const A = instance(a).c
  const B = instance(b).c
  return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2])
}

/** "The lunate lies lateral to the triquetrum and medial to the scaphoid." (nearest known neighbours) */
export function relationSentence(id: string, known: string[]): string | null {
  const parts: string[] = []
  for (const other of known
    .filter((k) => k !== id && STRUCTURES[k])
    .sort((x, y) => dist(id, x) - dist(id, y))
    .slice(0, 3)) {
    const r = relation(id, other)
    if (r && parts.length < 2) parts.push(`${r} to the ${STRUCTURES[other].name.toLowerCase()}`)
  }
  if (!parts.length) return null
  return `The ${STRUCTURES[id].name.toLowerCase()} lies ${parts.join(' and ')}.`
}
