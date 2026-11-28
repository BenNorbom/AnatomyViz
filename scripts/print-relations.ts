import manifest from '../src/renderer/src/data/manifest.json'
const MESHES: any = (manifest as any).meshes, STRUCTURES: any = (manifest as any).structures
const inst = (id: string) => {
  const s = STRUCTURES[id]; const paired = s.meshes.right.length > 0 && s.meshes.left.length > 0
  const files = paired ? s.meshes.right : s.meshes.mid.length ? s.meshes.mid : [...s.meshes.left, ...s.meshes.right]
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]
  for (const f of files) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], MESHES[f].min[k]); max[k] = Math.max(max[k], MESHES[f].max[k]) }
  return { c: [0, 1, 2].map((k) => (min[k] + max[k]) / 2), size: [0, 1, 2].map((k) => max[k] - min[k]), paired }
}
const pairs = [['scaphoid', 'lunate'], ['lunate', 'triquetral'], ['trapezium', 'trapezoid'], ['hamate', 'capitate'], ['pisiform', 'triquetral'], ['radius', 'ulna'], ['humerus', 'radius'], ['fibula', 'tibia'], ['atlas', 'axis'], ['fifth_lumbar_vertebra', 'fourth_lumbar_vertebra'], ['manubrium', 'body_of_sternum'], ['calcaneus', 'cuboid_bone'], ['first_metatarsal_bone', 'medial_cuneiform_bone'], ['patella', 'femur']]
for (const [a, b] of pairs) {
  const A = inst('bone.' + a), B = inst('bone.' + b)
  const ext = (k: number) => (A.size[k] + B.size[k]) / 2
  const lat = (Math.abs(A.c[0]) - Math.abs(B.c[0])), sup = A.c[1] - B.c[1], ant = A.c[2] - B.c[2]
  console.log(a.padEnd(22), b.padEnd(22), 'raw mm lat', (lat * 1000).toFixed(1).padStart(6), 'sup', (sup * 1000).toFixed(1).padStart(6), 'ant', (ant * 1000).toFixed(1).padStart(6), '| norm', (lat / ext(0)).toFixed(2), (sup / ext(1)).toFixed(2), (ant / ext(2)).toFixed(2))
}
