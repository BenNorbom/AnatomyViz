// Turns raw BodyParts3D meshes into a learner-facing catalog of structures.
// Every rule here is derived from FMA names/ancestry, so labels stay tied to the ontology.

import type { System } from '../src/shared/systems'
export type { System }
export type Side = 'left' | 'right' | 'mid'

export interface RawMesh {
  fileId: string // e.g. FJ1447 (v4) or v3 id
  concept: string // FMA id
  name: string // FMA English name, as in the OBJ header
  path: string
  source: 'bp3d-4.0' | 'bp3d-3.0' | 'z-anatomy'
  /** optional vertex warp into raw BP3D 4.0 mm coordinates (3.0 -> 4.0, or Z-Anatomy -> 4.0 alignment) */
  warp?: (p: [number, number, number]) => [number, number, number]
}

// ---------- Exclusions (user request: no genital/sexual organs, no skin) ----------
// FMA subtree roots are resolved BY NAME at build time; this keyword list is a second safety net.
export const EXCLUDED_ROOT_NAMES = [
  'skin',
  'integument',
  'perineal muscle',
  'male genital organ',
  'female genital organ',
  'genital organ',
  'external genitalia',
  'mammary gland',
  'breast',
  // FMA's IS-A tree files these under organ types, not under 'male genital organ' -> list them explicitly
  'testis',
  'epididymis',
  'deferent duct',
  'seminal vesicle',
  'prostate',
  'urethra',
  'hair',
  'eyebrow'
]
/** Roots that must resolve, or the build refuses to run (protects the exclusion list from silent drift). */
export const REQUIRED_EXCLUSION_ROOTS = ['skin', 'perineal muscle', 'testis', 'prostate', 'hair', 'eyebrow']
export const EXCLUDED_KEYWORDS =
  /penis|penile|testi(s|cle|cular)|scrot|prostat|seminal|ductus deferens|vas deferens|epididym|spermatic|cremaster|uter(us|ine)|ovar|fallopian|vagin|vulv|clitor|labium (majus|minus)|mammary|breast|nipple|areola|bulbospongiosus|ischiocavernosus|perine|\bskin\b|integument|genital|deferent|urethr|\bhairs?\b|eyebrow|eyelash|glans|corpus (cavernosum|spongiosum)/i

// ---------- Name parsing ----------
const SIDE_RE = /\b(right|left)\b/i

export function sideOf(name: string): Side {
  const m = name.match(SIDE_RE)
  if (!m) return 'mid'
  return m[1].toLowerCase() as Side
}

/** Remove the side word, normalise spacing/case. "Clavicular part of right deltoid" -> "clavicular part of deltoid" */
export function stripSide(name: string): string {
  return name.replace(SIDE_RE, ' ').replace(/\s+/g, ' ').trim().toLowerCase()
}

/**
 * For muscles, FMA splits some muscles into parts/heads ("Long head of right biceps brachii").
 * Learners label the WHOLE muscle, so we group parts under the muscle they are "of".
 * Returns { whole, part } where part is e.g. "long head" (or null).
 */
export function wholeMuscle(nameNoSide: string): { whole: string; part: string | null } {
  let n = nameNoSide.replace(/^set of /, '')
  const m = n.match(/^(.+? (?:part|head|belly|portion))s? of (.+)$/)
  if (m) return { whole: tidy(m[2]), part: m[1] }
  return { whole: tidy(n), part: null }
}

function tidy(n: string): string {
  return n.replace(/ muscle$/, '').replace(/\s+/g, ' ').trim()
}

export function slug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
}

export function displayName(n: string): string {
  const s = n.charAt(0).toUpperCase() + n.slice(1)
  return DISPLAY_OVERRIDES[n] ?? s
}

/** Formatting-only overrides (never change identity). */
export const DISPLAY_OVERRIDES: Record<string, string> = {
  ethmoid: 'Ethmoid bone',
  vomer: 'Vomer',
  atlas: 'Atlas (C1)',
  axis: 'Axis (C2)',
  // BP3D 3.0 names it without a side; the middle lobe exists only in the right lung
  'middle lobe of lung': 'Middle lobe of right lung',
  // one BP3D mesh 'Wall of ventricle' encloses the papillary muscles of BOTH ventricles (checked geometrically)
  ventricle: 'Ventricles of the heart (wall)',
  'intervertebral disks': 'Intervertebral discs',
  'upper teeth': 'Teeth (upper)',
  'lower teeth': 'Teeth (lower)'
}
