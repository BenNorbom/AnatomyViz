// Single source of truth for body systems: used by the model pipeline (bundles) and the app (display).
// NEVER rename an id: it is the prefix of every structure id stored in user progress.

export type System = 'bone' | 'muscle' | 'organ' | 'artery' | 'vein' | 'nerve' | 'cns' | 'connective'

export interface SystemInfo {
  id: System
  /** plural label for toggles */
  label: string
  /** singular label for a structure's detail card */
  singular: string
  /** GLB file name in public/models (without .glb) */
  bundle: string
  color: string
  roughness: number
  /** shown when Explore opens */
  defaultVisible: boolean
  /** loaded at startup (others load the first time they are shown) */
  eager: boolean
  /** X-ray ghosts this layer so deeper layers show through */
  xrayGhost: boolean
}

export const SYSTEMS: SystemInfo[] = [
  { id: 'bone', label: 'Bones', singular: 'Bone', bundle: 'bones', color: '#e6dcc4', roughness: 0.75, defaultVisible: true, eager: true, xrayGhost: false },
  { id: 'muscle', label: 'Muscles', singular: 'Muscle', bundle: 'muscles', color: '#a9473d', roughness: 0.6, defaultVisible: true, eager: true, xrayGhost: true },
  { id: 'organ', label: 'Organs', singular: 'Organ', bundle: 'organs', color: '#c98a7a', roughness: 0.45, defaultVisible: false, eager: false, xrayGhost: false },
  { id: 'artery', label: 'Arteries', singular: 'Artery', bundle: 'arteries', color: '#d0312d', roughness: 0.4, defaultVisible: false, eager: false, xrayGhost: false },
  { id: 'vein', label: 'Veins', singular: 'Vein', bundle: 'veins', color: '#3a5fb0', roughness: 0.4, defaultVisible: false, eager: false, xrayGhost: false },
  { id: 'nerve', label: 'Nerves', singular: 'Nerve', bundle: 'nerves', color: '#f1ead0', roughness: 0.5, defaultVisible: false, eager: false, xrayGhost: false },
  { id: 'cns', label: 'Brain & CNS', singular: 'Brain / CNS', bundle: 'cns', color: '#e9c9b6', roughness: 0.6, defaultVisible: false, eager: false, xrayGhost: false },
  { id: 'connective', label: 'Cartilage & ligaments', singular: 'Cartilage / ligament', bundle: 'connective', color: '#a9c7c2', roughness: 0.55, defaultVisible: false, eager: false, xrayGhost: false }
]

/** Atlas-style tints so neighbouring organs are distinguishable (first match wins). Never yellow-amber: that is the highlight colour. */
const ORGAN_TINTS: [RegExp, string][] = [
  [/liver|caudate/, '#7a3328'],
  [/gallbladder|bile|hepatic duct|cystic duct/, '#5f8a3a'],
  [/lung/, '#e3a3a6'],
  [/trachea|bronch|epiglottis|conus elasticus/, '#d9c3b5'],
  [/atrium|ventricle|papillary/, '#9c2f2f'],
  [/valve/, '#e8d6c8'],
  [/kidney|adrenal/, '#8a3b2e'],
  [/ureter|bladder/, '#d9b48a'],
  [/spleen/, '#6b2a4a'],
  [/pancrea/, '#d8a47f'],
  [/stomach|esophagus|duodenum|jejunum|ileum|ileocecal|colon|cecum|appendix|rectum|taeniae/, '#d98c80'],
  [/mesentery|mesocolon|mesoappendix/, '#e6cfa8'],
  [/teeth/, '#f4f0e2'],
  [/gingiva|lip|tongue/, '#c96a6a'],
  [/sclera|cornea|lens|vitreous|anterior chamber/, '#eef0f2'],
  [/iris|choroid|corona ciliaris/, '#5a4636'],
  [/retina/, '#c0605a'],
  [/thymus|gland|pituitary|pineal/, '#c9a27a'],
  [/ear/, '#d6a58f']
]

/** Display colour for a structure (hex). */
export function colorOf(system: System, structureName: string): string {
  if (system === 'organ') {
    const n = structureName.toLowerCase()
    for (const [re, c] of ORGAN_TINTS) if (re.test(n)) return c
  }
  return SYSTEM_BY_ID[system].color
}

export const SYSTEM_IDS = SYSTEMS.map((s) => s.id)
export const SYSTEM_BY_ID: Record<System, SystemInfo> = Object.fromEntries(SYSTEMS.map((s) => [s.id, s])) as Record<System, SystemInfo>

/** Structures BodyParts3D does not model; shown honestly in the app instead of being faked. */
export const NOT_MODELLED: { system: System; names: string[]; note: string }[] = [
  {
    system: 'nerve',
    names: ['Spinal cord', 'Brachial plexus', 'Median nerve', 'Ulnar nerve', 'Radial nerve', 'Musculocutaneous nerve', 'Axillary nerve', 'Femoral nerve', 'Obturator nerve', 'Sciatic nerve', 'Tibial nerve', 'Common fibular nerve', 'Vagus nerve', 'Phrenic nerve', 'Facial nerve', 'Most cranial nerves (except optic and orbital branches)'],
    note: 'BodyParts3D only models the optic nerve and the small nerves of the orbit. Peripheral nerves and the spinal cord are not yet modelled; their names still appear in muscle innervation facts.'
  },
  { system: 'organ', names: ['Pleura', 'Pericardium', 'Peritoneum (except mesenteries)', 'Thyroid gland', 'Lymph nodes'], note: 'Not present in BodyParts3D.' }
]
