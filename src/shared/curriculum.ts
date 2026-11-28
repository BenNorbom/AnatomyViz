// Curriculum: ordered like a typical first-year gross anatomy course (cf. Moore's Clinically
// Oriented Anatomy). Every id must exist in the generated manifest (enforced by tests).
// Pelvic/perineal genital structures are intentionally absent (user preference).

export type View = 'anterior' | 'posterior' | 'left' | 'right' | 'superior' | 'inferior'

export interface Lesson {
  id: string
  title: string
  view: View
  /** structures taught in this lesson (ids without system prefix are resolved by kind) */
  structures: string[]
  note?: string
}

export interface Unit {
  id: string
  title: string
  lessons: Lesson[]
}

const b = (...ids: string[]) => ids.map((i) => `bone.${i}`)
const m = (...ids: string[]) => ids.map((i) => `muscle.${i}`)
const ord = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth']
const fingers = ['thumb', 'index_finger', 'middle_finger', 'ring_finger', 'little_finger']
const toes = ['big_toe', 'second_toe', 'third_toe', 'fourth_toe', 'little_toe']

export const CURRICULUM: Unit[] = [
  {
    id: 'back',
    title: 'Back',
    lessons: [
      { id: 'back.cervical', title: 'Cervical vertebrae', view: 'posterior', structures: b('atlas', 'axis', 'third_cervical_vertebra', 'fourth_cervical_vertebra', 'fifth_cervical_vertebra', 'sixth_cervical_vertebra', 'seventh_cervical_vertebra') },
      { id: 'back.thoracic', title: 'Thoracic vertebrae', view: 'posterior', structures: b(...ord.map((o) => `${o}_thoracic_vertebra`)) },
      { id: 'back.lumbosacral', title: 'Lumbar vertebrae & sacrum', view: 'posterior', structures: b(...ord.slice(0, 5).map((o) => `${o}_lumbar_vertebra`), 'sacrum') },
      { id: 'back.superficial', title: 'Superficial (extrinsic) back muscles', view: 'posterior', structures: m('trapezius', 'latissimus_dorsi', 'levator_scapulae', 'rhomboid_major', 'rhomboid_minor') },
      { id: 'back.intermediate', title: 'Serratus posterior & splenius', view: 'posterior', structures: m('serratus_posterior_superior', 'serratus_posterior_inferior', 'splenius_capitis', 'splenius_cervicis') },
      { id: 'back.erector', title: 'Erector spinae', view: 'posterior', structures: m('iliocostalis_lumborum', 'iliocostalis_thoracis', 'iliocostalis_cervicis', 'longissimus_thoracis', 'longissimus_cervicis', 'longissimus_capitis', 'spinalis_thoracis'), note: 'Lateral → medial: Iliocostalis, Longissimus, Spinalis ("I Love Spaghetti").' },
      { id: 'back.deep', title: 'Transversospinalis & deep back', view: 'posterior', structures: m('semispinalis_thoracis', 'semispinalis_cervicis', 'semispinalis_capitis', 'cervical_rotator', 'thoracic_rotator', 'lumbar_rotator', 'interspinalis_thoracis', 'lateral_lumbar_intertransversarius', 'medial_lumbar_intertransversarius') },
      { id: 'back.suboccipital', title: 'Suboccipital muscles', view: 'posterior', structures: m('rectus_capitis_posterior_major', 'rectus_capitis_posterior_minor', 'obliquus_capitis_superior', 'obliquus_capitis_inferior'), note: 'Three of these bound the suboccipital triangle (not rectus capitis posterior minor).' }
    ]
  },
  {
    id: 'upper_limb',
    title: 'Upper limb',
    lessons: [
      { id: 'ul.girdle_arm_bones', title: 'Pectoral girdle & humerus', view: 'anterior', structures: b('clavicle', 'scapula', 'humerus') },
      { id: 'ul.forearm_bones', title: 'Radius & ulna', view: 'anterior', structures: b('radius', 'ulna') },
      { id: 'ul.carpals', title: 'Carpal bones', view: 'anterior', structures: b('scaphoid', 'lunate', 'triquetral', 'pisiform', 'trapezium', 'trapezoid', 'capitate', 'hamate'), note: 'Proximal row lateral → medial: scaphoid, lunate, triquetrum, pisiform; distal row: trapezium, trapezoid, capitate, hamate.' },
      { id: 'ul.metacarpals', title: 'Metacarpals', view: 'anterior', structures: b(...ord.slice(0, 5).map((o) => `${o}_metacarpal_bone`)), note: 'Numbered from the thumb (1) to the little finger (5).' },
      { id: 'ul.phalanges', title: 'Phalanges of the hand', view: 'anterior', structures: b(...fingers.map((f) => `proximal_phalanx_of_${f}`), ...fingers.filter((f) => f !== 'thumb').map((f) => `middle_phalanx_of_${f}`), ...fingers.map((f) => `distal_phalanx_of_${f}`)), note: 'The thumb has only proximal and distal phalanges.' },
      { id: 'ul.pectoral', title: 'Pectoral region', view: 'anterior', structures: m('pectoralis_major', 'pectoralis_minor', 'subclavius', 'serratus_anterior') },
      { id: 'ul.shoulder', title: 'Deltoid & rotator cuff', view: 'posterior', structures: m('deltoid', 'supraspinatus', 'infraspinatus', 'teres_minor', 'subscapularis', 'teres_major'), note: 'Rotator cuff = SITS: Supraspinatus, Infraspinatus, Teres minor, Subscapularis. Teres major is NOT part of it.' },
      { id: 'ul.arm', title: 'Muscles of the arm', view: 'anterior', structures: m('biceps_brachii', 'brachialis', 'coracobrachialis', 'triceps_brachii', 'anconeus') },
      { id: 'ul.forearm_anterior', title: 'Anterior forearm', view: 'anterior', structures: m('pronator_teres', 'flexor_carpi_radialis', 'palmaris_longus', 'flexor_carpi_ulnaris', 'flexor_digitorum_superficialis', 'flexor_digitorum_profundus', 'flexor_pollicis_longus', 'pronator_quadratus') },
      { id: 'ul.forearm_posterior', title: 'Posterior forearm', view: 'posterior', structures: m('brachioradialis', 'extensor_carpi_radialis_longus', 'extensor_carpi_radialis_brevis', 'extensor_digitorum', 'extensor_digiti_minimi', 'extensor_carpi_ulnaris', 'supinator', 'abductor_pollicis_longus', 'extensor_pollicis_brevis', 'extensor_pollicis_longus', 'extensor_indicis') },
      { id: 'ul.hand', title: 'Intrinsic muscles of the hand', view: 'anterior', structures: m('abductor_pollicis_brevis', 'flexor_pollicis_brevis', 'opponens_pollicis', 'adductor_pollicis', 'abductor_digiti_minimi_of_hand', 'flexor_digiti_minimi_brevis_of_hand', 'opponens_digiti_minimi_of_hand', 'lumbricals_of_hand', 'dorsal_interossei_of_hand', 'palmar_interossei_of_hand'), note: 'Interossei: PAD (palmar adduct) and DAB (dorsal abduct).' }
    ]
  },
  {
    id: 'thorax',
    title: 'Thorax',
    lessons: [
      { id: 'th.sternum', title: 'Sternum', view: 'anterior', structures: b('manubrium', 'body_of_sternum', 'xiphoid_process') },
      { id: 'th.ribs', title: 'Ribs', view: 'anterior', structures: b(...ord.map((o) => `${o}_rib`)), note: 'Ribs 1–7 are true (vertebrosternal); 8–10 are false (vertebrochondral); 11–12 are floating (free anterior ends — a subtype of false ribs).' },
      { id: 'th.wall', title: 'Thoracic wall & diaphragm', view: 'anterior', structures: m('external_intercostal', 'internal_intercostal', 'innermost_intercostal', 'transversus_thoracis', 'diaphragm') }
    ]
  },
  {
    id: 'abdomen',
    title: 'Abdomen',
    lessons: [
      { id: 'ab.anterolateral', title: 'Anterolateral abdominal wall', view: 'anterior', structures: m('external_oblique', 'internal_oblique', 'transversus_abdominis', 'rectus_abdominis') },
      { id: 'ab.posterior', title: 'Posterior abdominal wall', view: 'anterior', structures: m('psoas_major', 'iliacus', 'quadratus_lumborum') }
    ]
  },
  {
    id: 'pelvis',
    title: 'Pelvis (bones & walls)',
    lessons: [
      { id: 'pv.bones', title: 'Bony pelvis', view: 'anterior', structures: b('hip_bone', 'sacrum') },
      { id: 'pv.floor', title: 'Pelvic walls & floor', view: 'superior', structures: m('obturator_internus', 'piriformis', 'coccygeus', 'iliococcygeus', 'pubococcygeus', 'puborectalis'), note: 'Levator ani = pubococcygeus + puborectalis + iliococcygeus.' }
    ]
  },
  {
    id: 'lower_limb',
    title: 'Lower limb',
    lessons: [
      { id: 'll.bones', title: 'Femur, patella, tibia & fibula', view: 'anterior', structures: b('femur', 'patella', 'tibia', 'fibula') },
      { id: 'll.tarsals', title: 'Tarsal bones', view: 'superior', structures: b('talus', 'calcaneus', 'navicular_bone_of_foot', 'cuboid_bone', 'medial_cuneiform_bone', 'intermediate_cuneiform_bone', 'lateral_cuneiform_bone') },
      { id: 'll.metatarsals', title: 'Metatarsals & phalanges of the foot', view: 'superior', structures: b(...ord.slice(0, 5).map((o) => `${o}_metatarsal_bone`), ...toes.map((t) => `proximal_phalanx_of_${t}`), ...toes.filter((t) => t !== 'big_toe').map((t) => `middle_phalanx_of_${t}`), ...toes.map((t) => `distal_phalanx_of_${t}`)) },
      { id: 'll.gluteal', title: 'Gluteal region', view: 'posterior', structures: m('gluteus_maximus', 'gluteus_medius', 'gluteus_minimus', 'tensor_fasciae_latae', 'piriformis', 'gemellus_superior', 'obturator_internus', 'gemellus_inferior', 'quadratus_femoris') },
      { id: 'll.thigh_anterior', title: 'Anterior thigh', view: 'anterior', structures: m('sartorius', 'rectus_femoris', 'vastus_lateralis', 'vastus_medialis', 'vastus_intermedius', 'iliacus', 'psoas_major') },
      { id: 'll.thigh_medial', title: 'Medial thigh', view: 'anterior', structures: m('pectineus', 'adductor_longus', 'adductor_brevis', 'adductor_magnus', 'adductor_minimus', 'gracilis', 'obturator_externus') },
      { id: 'll.thigh_posterior', title: 'Posterior thigh (hamstrings)', view: 'posterior', structures: m('biceps_femoris', 'semitendinosus', 'semimembranosus') },
      { id: 'll.leg_anterolateral', title: 'Anterior & lateral leg', view: 'anterior', structures: m('tibialis_anterior', 'extensor_hallucis_longus', 'extensor_digitorum_longus', 'fibularis_tertius', 'fibularis_longus', 'fibularis_brevis') },
      { id: 'll.leg_posterior', title: 'Posterior leg', view: 'posterior', structures: m('gastrocnemius', 'soleus', 'plantaris', 'popliteus', 'flexor_hallucis_longus', 'flexor_digitorum_longus', 'tibialis_posterior') },
      { id: 'll.foot', title: 'Muscles of the foot', view: 'inferior', structures: m('extensor_hallucis_brevis', 'abductor_hallucis', 'flexor_digitorum_brevis', 'abductor_digiti_minimi_of_foot', 'flexor_accessorius', 'first_lumbrical_of_foot', 'second_lumbrical_of_foot', 'third_lumbrical_of_foot', 'fourth_lumbrical_of_foot', 'flexor_hallucis_brevis', 'adductor_hallucis', 'flexor_digiti_minimi_brevis_of_foot', 'first_plantar_interosseous_of_foot', 'second_plantar_interosseous_of_foot', 'third_plantar_interosseous_of_foot'), note: 'Sole layers: 1) abductor hallucis, FDB, abductor digiti minimi; 2) quadratus plantae + lumbricals; 3) FHB, adductor hallucis, FDMB; 4) interossei.' }
    ]
  },
  {
    id: 'head_neck',
    title: 'Head & neck',
    lessons: [
      { id: 'hn.cranium', title: 'Bones of the cranium', view: 'left', structures: b('frontal_bone', 'parietal_bone', 'occipital_bone', 'temporal_bone', 'sphenoid_bone', 'ethmoid') },
      { id: 'hn.face_bones', title: 'Facial bones & hyoid', view: 'anterior', structures: b('nasal_bone', 'lacrimal_bone', 'zygomatic_bone', 'maxilla', 'palatine_bone', 'inferior_nasal_concha', 'vomer', 'mandible', 'hyoid_bone') },
      { id: 'hn.facial', title: 'Muscles of facial expression', view: 'anterior', structures: m('orbicularis_oculi', 'corrugator_supercilii', 'procerus', 'nasalis', 'levator_labii_superioris_alaeque_nasi', 'levator_labii_superioris', 'zygomaticus_major', 'zygomaticus_minor', 'levator_anguli_oris', 'risorius', 'buccinator', 'orbicularis_oris', 'depressor_anguli_oris', 'depressor_labii_inferioris', 'mentalis', 'platysma'), note: 'All supplied by the facial nerve (CN VII).' },
      { id: 'hn.mastication', title: 'Muscles of mastication', view: 'left', structures: m('masseter', 'temporalis', 'medial_pterygoid', 'lateral_pterygoid'), note: 'All supplied by the mandibular division of the trigeminal nerve (CN V3).' },
      { id: 'hn.neck', title: 'SCM, scalenes & prevertebral', view: 'anterior', structures: m('sternocleidomastoid', 'scalenus_anterior', 'scalenus_medius', 'scalenus_posterior', 'longus_colli', 'longus_capitis', 'rectus_capitis_anterior', 'rectus_capitis_lateralis') },
      { id: 'hn.hyoid', title: 'Suprahyoid & infrahyoid', view: 'anterior', structures: m('digastric', 'stylohyoid', 'mylohyoid', 'geniohyoid', 'sternohyoid', 'omohyoid', 'sternothyroid', 'thyrohyoid') },
      { id: 'hn.orbit', title: 'Extra-ocular muscles', view: 'anterior', structures: m('levator_palpebrae_superioris', 'superior_rectus', 'inferior_rectus', 'medial_rectus', 'lateral_rectus', 'superior_oblique', 'inferior_oblique'), note: 'LR6 SO4, all others CN III.' },
      { id: 'hn.pharynx', title: 'Pharynx, palate & tongue', view: 'posterior', structures: m('superior_pharyngeal_constrictor', 'middle_pharyngeal_constrictor', 'inferior_pharyngeal_constrictor', 'stylopharyngeus', 'salpingopharyngeus', 'palatopharyngeus', 'levator_veli_palatini', 'tensor_veli_palatini', 'uvular', 'genioglossus', 'hyoglossus') },
      { id: 'hn.larynx', title: 'Intrinsic laryngeal muscles', view: 'posterior', structures: m('cricothyroid', 'posterior_crico_arytenoid', 'lateral_crico_arytenoid', 'transverse_arytenoid', 'oblique_arytenoid', 'thyro_arytenoid', 'vocalis', 'aryepiglotticus'), note: 'Posterior crico-arytenoid is the only abductor of the vocal folds.' }
    ]
  }
]

export const ALL_LESSONS: Lesson[] = CURRICULUM.flatMap((u) => u.lessons)
export const unitOfLesson = (lessonId: string) => CURRICULUM.find((u) => u.lessons.some((l) => l.id === lessonId))!
