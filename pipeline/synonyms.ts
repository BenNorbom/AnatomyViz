// Curated, commonly-used alternative names (accepted as typed answers).
// Keys are FMA whole-structure names without side, lower case.
// Only well-established textbook synonyms belong here (Moore's / Gray's / TA usage).
export const SYNONYMS: Record<string, string[]> = {
  atlas: ['C1', 'first cervical vertebra'],
  axis: ['C2', 'second cervical vertebra'],
  'third cervical vertebra': ['C3'],
  'fourth cervical vertebra': ['C4'],
  'fifth cervical vertebra': ['C5'],
  'sixth cervical vertebra': ['C6'],
  'seventh cervical vertebra': ['C7', 'vertebra prominens'],
  ...Object.fromEntries(
    ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'].flatMap(
      (o, i) => [
        [`${o} thoracic vertebra`, [`T${i + 1}`]],
        [`${o} rib`, [`rib ${i + 1}`]]
      ]
    )
  ),
  ...Object.fromEntries(
    ['first', 'second', 'third', 'fourth', 'fifth'].map((o, i) => [`${o} lumbar vertebra`, [`L${i + 1}`]])
  ),
  ...Object.fromEntries(
    ['first', 'second', 'third', 'fourth', 'fifth'].flatMap((o, i) => [
      [`${o} metacarpal bone`, [`${o} metacarpal`, `metacarpal ${i + 1}`]],
      [`${o} metatarsal bone`, [`${o} metatarsal`, `metatarsal ${i + 1}`]]
    ])
  ),
  'hip bone': ['os coxae', 'coxal bone', 'innominate bone', 'pelvic bone'],
  ethmoid: ['ethmoid bone'],
  sacrum: ['sacral bone'],
  'navicular bone of foot': ['navicular'],
  'cuboid bone': ['cuboid'],
  'medial cuneiform bone': ['medial cuneiform'],
  'intermediate cuneiform bone': ['intermediate cuneiform', 'middle cuneiform'],
  'lateral cuneiform bone': ['lateral cuneiform'],
  triquetral: ['triquetrum'],
  'trapezium': ['greater multangular'],
  'trapezoid': ['lesser multangular'],
  'scalenus anterior': ['anterior scalene'],
  'scalenus medius': ['middle scalene'],
  'scalenus posterior': ['posterior scalene'],
  'fibularis longus': ['peroneus longus'],
  'fibularis brevis': ['peroneus brevis'],
  'fibularis tertius': ['peroneus tertius'],
  'flexor accessorius': ['quadratus plantae'],
  sternocleidomastoid: ['SCM'],
  'tensor fasciae latae': ['TFL', 'tensor fascia lata', 'tensor fasciae lata'],
  'extensor digitorum': ['extensor digitorum communis'],
  'gemellus superior': ['superior gemellus'],
  'gemellus inferior': ['inferior gemellus'],
  'obliquus capitis superior': ['superior oblique of head'],
  'obliquus capitis inferior': ['inferior oblique of head'],
  'uvular muscle': ['musculus uvulae', 'uvula'],
  'transversus thoracis': ['transverse thoracic'],
  'abductor digiti minimi of hand': ['abductor digiti minimi'],
  'flexor digiti minimi brevis of hand': ['flexor digiti minimi brevis', 'flexor digiti minimi'],
  'opponens digiti minimi of hand': ['opponens digiti minimi'],
  'lumbricals of hand': ['lumbricals', 'lumbricals of the hand'],
  'dorsal interossei of hand': ['dorsal interossei'],
  'palmar interossei of hand': ['palmar interossei'],
  'external oblique': ['external abdominal oblique'],
  'internal oblique': ['internal abdominal oblique'],
  'latissimus dorsi': ['lats'],
  'erector spinae': ['sacrospinalis']
}
