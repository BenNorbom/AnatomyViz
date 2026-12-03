// Grouping rules for non-musculoskeletal systems: FMA mesh name (side removed) -> learner-facing structure.
// Rules only MERGE FMA sub-parts into the whole that FMA itself names them "of"; they never invent anatomy.
import { wholeMuscle, type System } from './catalog'

/** Meshes that are cavities/spaces duplicating a solid wall mesh: they would z-fight with the wall. */
// 'Descending aorta' is FMA's whole (thoracic + abdominal parts); BP3D ships it as one more mesh that exactly
// overlaps the 'Descending thoracic aorta' + 'Abdominal aorta' meshes (vertex counts 2351 ≈ 1229 + 1226).
export const SKIP_MESH = /^(cavity of (atrium|ventricle)|lacrimal lake|interpeduncular fossa|descending aorta)$/i

/**
 * When BP3D ships the same geometry under two FMA names, which name to keep (TA / textbook term).
 * The dropped name becomes a synonym of the kept structure.
 */
// Z-Anatomy: its sympathetic trunk and 'ganglia of sympathetic trunk' meshes overlap almost entirely (5 mm apart
// on average); the trunk is the structure learners name.
export const DUPLICATE_PREFERENCE = ['celiac trunk', 'hepatic portal vein', 'marginal artery of colon', 'sympathetic trunk']

/**
 * Left/right meshes of these are DIFFERENT structures (right vs left atrium, right vs left gastric artery),
 * not a mirrored pair. They are split into separately named structures and never side-corrected.
 * (Any other non-musculoskeletal pair whose centroids are not mirror images is split too — see build.)
 */
export const FORCE_SPLIT =
  /atrium|ventricle|papillary|bronch|lung|coronary|gastric|gastro-?omental|colic|hepatic|cystic|brachiocephalic|pulmonary|renal vein|suprarenal vein|gonadal|marginal|phrenic vein|azygos|portal|umbilical|lobe of liver/i

/** Structures whose left/right words name a PART (left cusp of aortic valve), never the whole's side. */
export const SIDE_NAMES_PART = /valve$/

/** Name of one side of a split structure: "upper lobe of lung" + right -> "upper lobe of right lung". */
export function splitName(side: 'left' | 'right', whole: string): string {
  if (/\b(right|left)\b/.test(whole)) return whole // FMA name already carries its side (stripSide removes only one)
  const m = whole.match(/^(.+ of )(lung|ventricle|atrium|kidney)$/)
  return m ? `${m[1]}${side} ${m[2]}` : `${side} ${whole}`
}

export interface Grouped {
  whole: string
  part: string | null
}

const r = (whole: string, part: string | null = null): Grouped => ({ whole, part })

/** @param name  FMA name, lower-cased, side word removed */
export function groupOf(system: System, name: string): Grouped {
  let n = name.replace(/^set of /, '').replace(/\s+/g, ' ').trim()
  switch (system) {
    case 'muscle':
      return wholeMuscle(n)
    case 'bone':
      return r(n.replace(/ muscle$/, ''))
    case 'organ':
      return organ(n)
    case 'artery':
    case 'vein':
      return vessel(n)
    case 'nerve':
      return r(n)
    case 'cns':
      return cns(n)
    case 'connective':
      return connective(n)
  }
}

function organ(n: string): Grouped {
  let m: RegExpMatchArray | null
  // Heart: chamber walls are the chambers learners name
  if ((m = n.match(/^wall of (atrium|ventricle)$/))) return r(m[1])
  if ((m = n.match(/^(?:.+ )?(?:cusp|leaflet) of (aortic|pulmonary|mitral|tricuspid) valve$/))) return r(`${m[1]} valve`, n)
  if (/papillary muscle of ventricle$/.test(n)) return r('papillary muscles of ventricle', n)
  // Liver is modelled only as its (Couinaud) segments + caudate lobe
  if (/^hepatovenous segment [ivx]+$/.test(n) || n === 'caudate lobe of liver') return r('liver', n)
  if (/tributary of hepatic biliary tree$|^duct of caudate lobe of liver$|^hepatic duct$/.test(n)) return r('intrahepatic bile ducts', n)
  // Airways
  // The lingula exists only in the LEFT lung; the lateral and medial segments only in the RIGHT middle lobe.
  // FMA names these without a side word, so the side is assigned from that anatomical fact (geometry agrees).
  if (/lingular bronchial tree$/.test(n)) return r('left segmental bronchi', n)
  if (/^(lateral|medial) segmental bronchial tree$/.test(n)) return r('right segmental bronchi', n)
  if (/segmental bronchial tree$/.test(n)) return r('segmental bronchi', n)
  if (/^main bronchus( proper)?$/.test(n)) return r('main bronchus', n)
  // Gut
  if ((m = n.match(/^(?:proximal|middle|distal) part of (jejunum|ileum)$/))) return r(m[1], n)
  if (/^taenia (libera|mesocolica|omentalis)$/.test(n)) return r('taeniae coli', n)
  if (n === 'parenchyma of pancreas') return r('pancreas')
  if (n === 'pancreatic duct tree') return r('pancreatic duct')
  if (n === 'lobe of thymus') return r('thymus')
  if (n === 'optic part of retina') return r('retina')
  if ((m = n.match(/^(upper|lower) .*tooth$/))) return r(`${m[1]} teeth`, n)
  if ((m = n.match(/^gingiva of (upper|lower) jaw$/))) return r('gingiva', n)
  return r(n)
}

function vessel(n: string): Grouped {
  let m: RegExpMatchArray | null
  n = n.replace(/^trunk of /, '')
  // "Insular part of middle cerebral artery" -> middle cerebral artery (FMA part-of naming)
  if ((m = n.match(/^((?:pre|post)?(?:communicating|insular|sphenoid|cerebral|petrous|cervical|cavernous) part) of (.+ (?:artery|vein))$/)))
    return r(m[2], m[1])
  return r(n)
}

function cns(n: string): Grouped {
  let m: RegExpMatchArray | null
  if ((m = n.match(/^(?:anterior|posterior) part of (.+ gyrus)$/))) return r(m[1], n)
  return r(n)
}

function connective(n: string): Grouped {
  if (/^intervertebral disk( of .+)?$/.test(n)) return r('intervertebral disks', n)
  if (/^(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth) costal cartilage$/.test(n)) return r('costal cartilages', n)
  return r(n)
}
