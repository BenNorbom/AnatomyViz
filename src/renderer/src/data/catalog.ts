import manifestJson from './manifest.json'
import { AnswerMatcher } from '@shared/answerMatch'
import { ALL_LESSONS, CURRICULUM } from '@shared/curriculum'

export type Side = 'left' | 'right' | 'mid'
export type { System } from '@shared/systems'
import type { System } from '@shared/systems'
export type V3 = [number, number, number]

export interface MeshInfo {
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

export interface Structure {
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

interface Manifest {
  attribution: string
  bounds: { min: V3; max: V3 }
  structures: Record<string, Structure>
  meshes: Record<string, MeshInfo>
}

const manifest = manifestJson as unknown as Manifest
export const STRUCTURES = manifest.structures
export const MESHES = manifest.meshes
export const BOUNDS = manifest.bounds
export const ATTRIBUTION = manifest.attribution
export const STRUCTURE_LIST = Object.values(STRUCTURES).sort((a, b) => a.name.localeCompare(b.name))

export const matcher = new AnswerMatcher(
  STRUCTURE_LIST.map((s) => ({ id: s.id, name: s.fmaName, synonyms: s.synonyms }))
)

export function meshesOf(id: string, side?: Side | 'both'): string[] {
  const s = STRUCTURES[id]
  if (!s) return []
  if (!side || side === 'both') return [...s.meshes.left, ...s.meshes.right, ...s.meshes.mid]
  return s.meshes[side].length ? s.meshes[side] : s.meshes.mid
}

/** Sides that exist for a structure (mid structures have a single instance). */
export function sidesOf(id: string): Side[] {
  const s = STRUCTURES[id]
  const out: Side[] = []
  if (s.meshes.left.length) out.push('left')
  if (s.meshes.right.length) out.push('right')
  if (s.meshes.mid.length && !out.length) out.push('mid')
  return out
}

export function bboxOf(files: string[]): { min: V3; max: V3; center: V3; radius: number } {
  const min: V3 = [Infinity, Infinity, Infinity]
  const max: V3 = [-Infinity, -Infinity, -Infinity]
  for (const f of files) {
    const m = MESHES[f]
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], m.min[k])
      max[k] = Math.max(max[k], m.max[k])
    }
  }
  const center: V3 = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2]
  const radius = Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2
  return { min, max, center, radius }
}

/** Body systems needed to show these structures (bones always, for orientation). */
export function systemsOf(ids: string[]): System[] {
  return [...new Set<System>(['bone', ...ids.map((id) => STRUCTURES[id]?.system).filter((s): s is System => !!s)])]
}

/** Which curriculum unit a structure is taught in first (for region filters/stats). */
export const UNIT_OF_STRUCTURE: Record<string, string> = {}
for (const u of CURRICULUM) for (const l of u.lessons) for (const s of l.structures) UNIT_OF_STRUCTURE[s] ??= u.id

export const TAUGHT_IDS = [...new Set(ALL_LESSONS.flatMap((l) => l.structures))].filter((id) => STRUCTURES[id])

export function sourceNote(s: Structure): string | null {
  if (s.source.includes('bp3d-3.0'))
    return 'Model from BodyParts3D 3.0, warped into the 4.0 body (measured alignment error ≈ 3–10 mm).'
  if (s.source.includes('z-anatomy'))
    return 'Model from Z-Anatomy (CC BY-SA 4.0), warped into this body (measured alignment error typically 2–7 mm, under 12 mm along its whole length).'
  return null
}

/** Foundational Model of Anatomy ids of a structure (Z-Anatomy imports have none). */
export function fmaIds(s: Structure): string[] {
  return s.concepts.filter((c) => /^FMA\d+$/.test(c))
}

// e2e/debug hooks (read-only)
;(globalThis as any).__structOf = (file: string) => STRUCTURES[MESHES[file]?.structureId]?.name
;(globalThis as any).__filesOf = (name: string) => {
  const s = STRUCTURE_LIST.find((x) => x.name === name)
  return s ? meshesOf(s.id) : []
}
;(globalThis as any).__filesOfId = (id: string) => meshesOf(id)
;(globalThis as any).__fmaNameOf = (id: string) => STRUCTURES[id]?.fmaName
