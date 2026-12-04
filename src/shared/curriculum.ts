// Curriculum: ordered like a typical first-year gross anatomy course (cf. Moore's Clinically
// Oriented Anatomy). Every id must exist in the generated manifest (enforced by tests).
// Pelvic/perineal genital structures are intentionally absent (user preference).
// NEVER rename or reorder existing lesson ids (they key user progress). To combine or reshape lessons, give the new
// lesson a new id that `replaces` the old ones, and move the old lessons, unchanged, to RETIRED_LESSONS.

export type View = 'anterior' | 'posterior' | 'left' | 'right' | 'superior' | 'inferior'

export interface Lesson {
  id: string
  title: string
  view: View
  /** structures taught in this lesson (ids without system prefix are resolved by kind) */
  structures: string[]
  note?: string
  /**
   * Earlier lessons whose structures this lesson now teaches (combined in v1.3.0, split by kind in v1.4.0). The lesson
   * counts as complete once every one of its structures was taught by one of them that was completed (following those
   * lessons back to the lessons they replaced), so nobody loses a completed lesson.
   */
  replaces?: string[]
}

export interface Unit {
  id: string
  title: string
  lessons: Lesson[]
}

import type { LessonProgress } from './progress'

const b = (...ids: string[]) => ids.map((i) => `bone.${i}`)
const m = (...ids: string[]) => ids.map((i) => `muscle.${i}`)
const o = (...ids: string[]) => ids.map((i) => `organ.${i}`)
const a = (...ids: string[]) => ids.map((i) => `artery.${i}`)
const v = (...ids: string[]) => ids.map((i) => `vein.${i}`)
const n = (...ids: string[]) => ids.map((i) => `nerve.${i}`)
const c = (...ids: string[]) => ids.map((i) => `connective.${i}`)
const cns = (...ids: string[]) => ids.map((i) => `cns.${i}`)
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
      { id: 'back.lumbar_sacrum', title: 'Lumbar vertebrae & sacrum', view: 'posterior', replaces: ['back.lumbosacral_discs'], structures: b(...ord.slice(0, 5).map((o) => `${o}_lumbar_vertebra`), 'sacrum') },
      { id: 'back.superficial_intermediate', title: 'Superficial & intermediate back muscles', view: 'posterior', replaces: ['back.superficial', 'back.intermediate'], structures: m('trapezius', 'latissimus_dorsi', 'levator_scapulae', 'rhomboid_major', 'rhomboid_minor', 'serratus_posterior_superior', 'serratus_posterior_inferior', 'splenius_capitis', 'splenius_cervicis') },
      { id: 'back.erector', title: 'Erector spinae', view: 'posterior', structures: m('iliocostalis_lumborum', 'iliocostalis_thoracis', 'iliocostalis_cervicis', 'longissimus_thoracis', 'longissimus_cervicis', 'longissimus_capitis', 'spinalis_thoracis'), note: 'Lateral → medial: Iliocostalis, Longissimus, Spinalis ("I Love Spaghetti").' },
      { id: 'back.deep_suboccipital', title: 'Transversospinalis, deep back & suboccipital muscles', view: 'posterior', replaces: ['back.deep', 'back.suboccipital'], structures: m('semispinalis_thoracis', 'semispinalis_cervicis', 'semispinalis_capitis', 'cervical_rotator', 'thoracic_rotator', 'lumbar_rotator', 'interspinalis_thoracis', 'lateral_lumbar_intertransversarius', 'medial_lumbar_intertransversarius', 'rectus_capitis_posterior_major', 'rectus_capitis_posterior_minor', 'obliquus_capitis_superior', 'obliquus_capitis_inferior'), note: 'Three of the suboccipital muscles bound the suboccipital triangle (not rectus capitis posterior minor).' },
    ]
  },
  {
    id: 'upper_limb',
    title: 'Upper limb',
    lessons: [
      { id: 'ul.arm_forearm_bones', title: 'Pectoral girdle, humerus, radius & ulna', view: 'anterior', replaces: ['ul.limb_bones'], structures: b('clavicle', 'scapula', 'humerus', 'radius', 'ulna') },
      { id: 'ul.carpals', title: 'Carpal bones', view: 'anterior', structures: b('scaphoid', 'lunate', 'triquetral', 'pisiform', 'trapezium', 'trapezoid', 'capitate', 'hamate'), note: 'Proximal row lateral → medial: scaphoid, lunate, triquetrum, pisiform; distal row: trapezium, trapezoid, capitate, hamate.' },
      { id: 'ul.metacarpals', title: 'Metacarpals', view: 'anterior', structures: b(...ord.slice(0, 5).map((o) => `${o}_metacarpal_bone`)), note: 'Numbered from the thumb (1) to the little finger (5).' },
      { id: 'ul.phalanges', title: 'Phalanges of the hand', view: 'anterior', structures: b(...fingers.map((f) => `proximal_phalanx_of_${f}`), ...fingers.filter((f) => f !== 'thumb').map((f) => `middle_phalanx_of_${f}`), ...fingers.map((f) => `distal_phalanx_of_${f}`)), note: 'The thumb has only proximal and distal phalanges.' },
      { id: 'ul.pectoral_shoulder', title: 'Pectoral region, deltoid & rotator cuff', view: 'anterior', replaces: ['ul.pectoral', 'ul.shoulder'], structures: m('pectoralis_major', 'pectoralis_minor', 'subclavius', 'serratus_anterior', 'deltoid', 'supraspinatus', 'infraspinatus', 'teres_minor', 'subscapularis', 'teres_major'), note: 'Rotator cuff = SITS: Supraspinatus, Infraspinatus, Teres minor, Subscapularis. Teres major is NOT part of it.' },
      { id: 'ul.arm', title: 'Muscles of the arm', view: 'anterior', structures: m('biceps_brachii', 'brachialis', 'coracobrachialis', 'triceps_brachii', 'anconeus') },
      { id: 'ul.forearm_anterior', title: 'Anterior forearm', view: 'anterior', structures: m('pronator_teres', 'flexor_carpi_radialis', 'palmaris_longus', 'flexor_carpi_ulnaris', 'flexor_digitorum_superficialis', 'flexor_digitorum_profundus', 'flexor_pollicis_longus', 'pronator_quadratus') },
      { id: 'ul.forearm_posterior', title: 'Posterior forearm', view: 'posterior', structures: m('brachioradialis', 'extensor_carpi_radialis_longus', 'extensor_carpi_radialis_brevis', 'extensor_digitorum', 'extensor_digiti_minimi', 'extensor_carpi_ulnaris', 'supinator', 'abductor_pollicis_longus', 'extensor_pollicis_brevis', 'extensor_pollicis_longus', 'extensor_indicis') },
      { id: 'ul.hand_muscles', title: 'Intrinsic muscles of the hand', view: 'anterior', replaces: ['ul.hand_retinaculum'], structures: m('abductor_pollicis_brevis', 'flexor_pollicis_brevis', 'opponens_pollicis', 'adductor_pollicis', 'abductor_digiti_minimi_of_hand', 'flexor_digiti_minimi_brevis_of_hand', 'opponens_digiti_minimi_of_hand', 'lumbricals_of_hand', 'dorsal_interossei_of_hand', 'palmar_interossei_of_hand'), note: 'Interossei: PAD (palmar adduct) and DAB (dorsal abduct).' },
      { id: 'ul.connective_tissue', title: 'Flexor retinaculum & interosseous membrane', view: 'anterior', replaces: ['ul.limb_bones', 'ul.hand_retinaculum'], structures: c('flexor_retinaculum_of_wrist', 'interosseous_membrane_of_forearm') },
      { id: 'ul.arteries', title: 'Arteries of the upper limb', view: 'anterior', structures: a('axillary_artery', 'brachial_artery', 'deep_brachial_artery', 'radial_artery', 'ulnar_artery', 'superficial_palmar_arterial_arch', 'deep_palmar_arch'), note: 'Subclavian → axillary at the lateral border of the 1st rib → brachial at the inferior border of teres major → radial + ulnar in the cubital fossa.' },
      { id: 'ul.veins', title: 'Veins of the upper limb', view: 'anterior', structures: v('cephalic_vein', 'basilic_vein', 'median_cubital_vein', 'axillary_vein', 'subclavian_vein'), note: 'Cephalic = lateral (deltopectoral groove); basilic = medial; the median cubital vein links them across the elbow.' },
      { id: 'ul.plexus', title: 'Brachial plexus: roots, trunks & divisions', view: 'anterior', structures: n('roots_of_brachial_plexus', 'superior_trunk_of_brachial_plexus', 'middle_trunk_of_brachial_plexus', 'inferior_trunk_of_brachial_plexus', 'anterior_division_of_superior_trunk_of_brachial_plexus', 'anterior_division_of_middle_trunk_of_brachial_plexus', 'anterior_division_of_inferior_trunk_of_brachial_plexus', 'posterior_division_of_inferior_trunk_of_brachial_plexus', 'posterior_cord_of_brachial_plexus'), note: 'Roots (C5–T1) → 3 trunks → 6 divisions → 3 cords → branches. Superior trunk C5–C6, middle C7, inferior C8–T1. Cords are named by their relation to the axillary artery. Z-Anatomy does not model the lateral and medial cords separately, and draws the posterior divisions of the superior and middle trunks on top of each other, so those are left out.' },
      { id: 'ul.plexus_terminal', title: 'Terminal branches of the brachial plexus', view: 'anterior', structures: n('musculocutaneous_nerve', 'axillary_nerve', 'radial_nerve', 'median_nerve', 'ulnar_nerve'), note: 'Lateral cord → musculocutaneous; lateral + medial cords → median; medial cord → ulnar; posterior cord → axillary and radial.' },
      { id: 'ul.plexus_collateral', title: 'Other branches of the brachial plexus', view: 'anterior', structures: n('dorsal_scapular_nerve', 'long_thoracic_nerve', 'suprascapular_nerve', 'subclavian_nerve', 'lateral_pectoral_nerve', 'medial_pectoral_nerve', 'superior_subscapular_nerve', 'thoracodorsal_nerve', 'inferior_subscapular_nerve', 'medial_brachial_cutaneous_nerve', 'medial_antebrachial_cutaneous_nerve'), note: 'From the roots: dorsal scapular and long thoracic. From the superior trunk: suprascapular and the nerve to subclavius. Posterior cord: upper subscapular, thoracodorsal, lower subscapular ("ULTRA": Upper, Lower, Thoracodorsal, Radial, Axillary).' }
    ]
  },
  {
    id: 'thorax',
    title: 'Thorax',
    lessons: [
      { id: 'th.sternum_rib_bones', title: 'Sternum & ribs', view: 'anterior', replaces: ['th.sternum_ribs'], structures: b('manubrium', 'body_of_sternum', 'xiphoid_process', ...ord.map((o) => `${o}_rib`)), note: 'Ribs 1–7 are true (vertebrosternal); 8–10 are false (vertebrochondral); 11–12 are floating (free anterior ends — a subtype of false ribs).' },
      { id: 'th.trunk_connective', title: 'Intervertebral discs, costal cartilages & linea alba', view: 'left', replaces: ['back.lumbosacral_discs', 'th.sternum_ribs', 'ab.walls'], structures: c('intervertebral_disks', 'costal_cartilages', 'linea_alba') },
      { id: 'th.wall', title: 'Thoracic wall & diaphragm', view: 'anterior', structures: m('external_intercostal', 'internal_intercostal', 'innermost_intercostal', 'transversus_thoracis', 'diaphragm') },
      { id: 'th.heart', title: 'Heart: chambers & valves', view: 'anterior', structures: o('right_atrium', 'left_atrium', 'ventricle', 'tricuspid_valve', 'pulmonary_valve', 'mitral_valve', 'aortic_valve', 'papillary_muscles_of_right_ventricle', 'papillary_muscles_of_left_ventricle'), note: 'Blood path: RA → tricuspid → RV → pulmonary valve → lungs → LA → mitral → LV → aortic valve. BodyParts3D models both ventricles as one wall mesh.' },
      { id: 'th.coronary', title: 'Coronary arteries & cardiac veins', view: 'anterior', structures: [...a('right_coronary_artery', 'left_coronary_artery', 'left_anterior_interventricular_branch_of_coronary_artery', 'left_circumflex_branch_of_coronary_artery', 'right_marginal_branch_of_coronary_artery', 'right_posterior_interventricular_branch_of_coronary_artery'), ...v('coronary_sinus', 'great_cardiac_vein', 'middle_cardiac_vein', 'small_cardiac_vein')], note: 'The great cardiac vein runs with the anterior interventricular artery, the middle cardiac vein with the posterior one; both end in the coronary sinus.' },
      { id: 'th.great_vessels', title: 'Great vessels', view: 'anterior', structures: [...a('ascending_aorta', 'arch_of_aorta', 'brachiocephalic_artery', 'common_carotid_artery', 'subclavian_artery', 'descending_thoracic_aorta', 'pulmonary_trunk', 'left_pulmonary_artery', 'right_pulmonary_artery'), ...v('superior_vena_cava', 'inferior_vena_cava', 'left_brachiocephalic_vein', 'right_brachiocephalic_vein', 'right_superior_pulmonary_vein', 'right_inferior_pulmonary_vein', 'left_superior_pulmonary_vein', 'left_inferior_pulmonary_vein')], note: 'Arch branches, right to left: brachiocephalic trunk, left common carotid, left subclavian.' },
      { id: 'th.lungs', title: 'Airways & lungs', view: 'anterior', structures: o('trachea', 'right_main_bronchus', 'left_main_bronchus', 'upper_lobe_of_right_lung', 'middle_lobe_of_lung', 'lower_lobe_of_right_lung', 'upper_lobe_of_left_lung', 'lower_lobe_of_left_lung'), note: 'Right lung: 3 lobes (horizontal + oblique fissures); left lung: 2 lobes (oblique fissure) with the lingula. The lobes come from BodyParts3D 3.0, aligned into the 4.0 body (≈4–8 mm).' },
      { id: 'th.esophagus_thymus', title: 'Esophagus & thymus', view: 'left', replaces: ['th.mediastinum'], structures: o('esophagus', 'thymus') },
      { id: 'th.azygos_internal_thoracic', title: 'Azygos system & internal thoracic artery', view: 'posterior', replaces: ['th.mediastinum'], structures: [...v('azygos_vein', 'hemiazygos_vein', 'accessory_hemiazygos_vein'), ...a('internal_thoracic_artery')] },
    ]
  },
  {
    id: 'abdomen',
    title: 'Abdomen',
    lessons: [
      { id: 'ab.wall_muscles', title: 'Anterolateral & posterior abdominal wall muscles', view: 'anterior', replaces: ['ab.walls'], structures: m('external_oblique', 'internal_oblique', 'transversus_abdominis', 'rectus_abdominis', 'psoas_major', 'iliacus', 'quadratus_lumborum') },
      { id: 'ab.stomach_small_bowel', title: 'Stomach & small intestine', view: 'anterior', structures: o('stomach', 'duodenum', 'jejunum', 'ileum', 'mesentery_of_small_intestine') },
      { id: 'ab.large_bowel', title: 'Large intestine', view: 'anterior', structures: o('ileocecal_junction', 'appendix', 'ascending_colon', 'transverse_colon', 'descending_colon', 'taeniae_coli'), note: 'BodyParts3D has no separate cecum or sigmoid colon mesh.' },
      { id: 'ab.liver_pancreas_spleen', title: 'Liver, biliary tree, pancreas & spleen', view: 'anterior', structures: o('liver', 'gallbladder', 'cystic_duct', 'common_hepatic_duct', 'pancreas', 'pancreatic_duct', 'spleen'), note: 'Cystic duct + common hepatic duct = bile duct (not separately modelled).' },
      { id: 'ab.kidneys_ureters', title: 'Kidneys, suprarenal glands & ureters', view: 'anterior', replaces: ['ab.kidneys'], structures: o('kidney', 'adrenal_gland', 'ureter') },
      { id: 'ab.renal_vessels', title: 'Renal arteries & veins', view: 'anterior', replaces: ['ab.kidneys'], structures: [...a('renal_artery'), ...v('left_renal_vein', 'right_renal_vein')], note: 'Renal hilum, anterior → posterior: vein, artery, pelvis. The left renal vein crosses in front of the aorta, just below the superior mesenteric artery.' },
      { id: 'ab.aorta', title: 'Abdominal aorta & its branches', view: 'anterior', structures: a('abdominal_aorta', 'celiac_trunk', 'left_gastric_artery', 'splenic_artery', 'common_hepatic_artery', 'superior_mesenteric_artery', 'inferior_mesenteric_artery', 'common_iliac_artery'), note: 'Levels: celiac trunk T12, SMA L1, renal arteries L1–L2, IMA L3, bifurcation L4.' },
      { id: 'ab.portal', title: 'Portal & hepatic veins', view: 'anterior', structures: v('hepatic_portal_vein', 'splenic_vein', 'superior_mesenteric_vein', 'inferior_mesenteric_vein', 'right_hepatic_vein', 'middle_hepatic_vein', 'left_hepatic_vein', 'inferior_vena_cava'), note: 'Portal vein = superior mesenteric + splenic veins, behind the neck of the pancreas. The hepatic veins drain into the IVC.' },
    ]
  },
  {
    id: 'pelvis',
    title: 'Pelvis (walls & viscera)',
    lessons: [
      { id: 'pv.floor', title: 'Pelvic walls & floor', view: 'superior', structures: m('obturator_internus', 'piriformis', 'coccygeus', 'iliococcygeus', 'pubococcygeus', 'puborectalis'), note: 'Levator ani = pubococcygeus + puborectalis + iliococcygeus.' },
      { id: 'pv.bladder_rectum', title: 'Bladder & rectum', view: 'anterior', replaces: ['pv.viscera_vessels'], structures: o('urinary_bladder', 'rectum') },
      { id: 'pv.iliac_vessels', title: 'Iliac arteries & veins', view: 'anterior', replaces: ['pv.viscera_vessels'], structures: [...a('common_iliac_artery', 'internal_iliac_artery', 'external_iliac_artery'), ...v('right_common_iliac_vein', 'left_common_iliac_vein')] },
    ]
  },
  {
    id: 'lower_limb',
    title: 'Lower limb',
    lessons: [
      { id: 'll.pelvis_leg_bones', title: 'Bony pelvis, femur, patella, tibia & fibula', view: 'anterior', replaces: ['ll.limb_bones'], structures: b('hip_bone', 'sacrum', 'femur', 'patella', 'tibia', 'fibula') },
      { id: 'll.tarsals', title: 'Tarsal bones', view: 'superior', structures: b('talus', 'calcaneus', 'navicular_bone_of_foot', 'cuboid_bone', 'medial_cuneiform_bone', 'intermediate_cuneiform_bone', 'lateral_cuneiform_bone') },
      { id: 'll.metatarsals', title: 'Metatarsals & phalanges of the foot', view: 'superior', structures: b(...ord.slice(0, 5).map((o) => `${o}_metatarsal_bone`), ...toes.map((t) => `proximal_phalanx_of_${t}`), ...toes.filter((t) => t !== 'big_toe').map((t) => `middle_phalanx_of_${t}`), ...toes.map((t) => `distal_phalanx_of_${t}`)) },
      { id: 'll.gluteal_hamstring_muscles', title: 'Gluteal region & hamstrings', view: 'posterior', replaces: ['ll.gluteal_hamstrings'], structures: m('gluteus_maximus', 'gluteus_medius', 'gluteus_minimus', 'tensor_fasciae_latae', 'piriformis', 'gemellus_superior', 'obturator_internus', 'gemellus_inferior', 'quadratus_femoris', 'biceps_femoris', 'semitendinosus', 'semimembranosus') },
      { id: 'll.thigh_anterior', title: 'Anterior thigh', view: 'anterior', structures: m('sartorius', 'rectus_femoris', 'vastus_lateralis', 'vastus_medialis', 'vastus_intermedius', 'iliacus', 'psoas_major') },
      { id: 'll.thigh_medial', title: 'Medial thigh', view: 'anterior', structures: m('pectineus', 'adductor_longus', 'adductor_brevis', 'adductor_magnus', 'adductor_minimus', 'gracilis', 'obturator_externus') },
      { id: 'll.leg_anterolateral', title: 'Anterior & lateral leg', view: 'anterior', structures: m('tibialis_anterior', 'extensor_hallucis_longus', 'extensor_digitorum_longus', 'fibularis_tertius', 'fibularis_longus', 'fibularis_brevis') },
      { id: 'll.posterior_leg_muscles', title: 'Posterior leg', view: 'posterior', replaces: ['ll.posterior_leg'], structures: m('gastrocnemius', 'soleus', 'plantaris', 'popliteus', 'flexor_hallucis_longus', 'flexor_digitorum_longus', 'tibialis_posterior') },
      { id: 'll.foot_muscles', title: 'Muscles of the foot', view: 'inferior', replaces: ['ll.sole'], structures: m('extensor_hallucis_brevis', 'abductor_hallucis', 'flexor_digitorum_brevis', 'abductor_digiti_minimi_of_foot', 'flexor_accessorius', 'first_lumbrical_of_foot', 'second_lumbrical_of_foot', 'third_lumbrical_of_foot', 'fourth_lumbrical_of_foot', 'flexor_hallucis_brevis', 'adductor_hallucis', 'flexor_digiti_minimi_brevis_of_foot', 'first_plantar_interosseous_of_foot', 'second_plantar_interosseous_of_foot', 'third_plantar_interosseous_of_foot'), note: 'Sole layers: 1) abductor hallucis, FDB, abductor digiti minimi; 2) quadratus plantae + lumbricals; 3) FHB, adductor hallucis, FDMB; 4) interossei.' },
      { id: 'll.connective_tissue', title: 'Iliotibial tract, calcaneal tendon & ligaments', view: 'posterior', replaces: ['ll.limb_bones', 'll.gluteal_hamstrings', 'll.posterior_leg', 'll.sole'], structures: c('iliotibial_tract', 'calcaneal_tendon', 'interosseous_membrane_of_leg', 'long_plantar_ligament') },
      { id: 'll.arteries', title: 'Arteries of the lower limb', view: 'anterior', structures: a('femoral_artery', 'lateral_circumflex_femoral_artery', 'popliteal_artery', 'anterior_tibial_artery', 'posterior_tibial_artery', 'dorsalis_pedis_artery'), note: 'Pulses: femoral (mid-inguinal point), popliteal (deep in the fossa), posterior tibial (behind the medial malleolus), dorsalis pedis (lateral to the EHL tendon).' },
      { id: 'll.veins', title: 'Veins of the lower limb', view: 'anterior', structures: v('great_saphenous_vein', 'small_saphenous_vein', 'femoral_vein', 'popliteal_vein', 'deep_femoral_vein') },
      { id: 'll.lumbar_plexus', title: 'Lumbar plexus', view: 'anterior', structures: n('ilio_inguinal_nerve', 'genitofemoral_nerve', 'lateral_femoral_cutaneous_nerve', 'femoral_nerve', 'obturator_nerve', 'saphenous_nerve'), note: 'Femoral nerve: lateral to psoas, lateral to the femoral artery under the inguinal ligament. Obturator nerve: medial to psoas, through the obturator canal. Genitofemoral: on the front of psoas.' },
      { id: 'll.sacral_plexus', title: 'Sacral plexus & the sciatic nerve', view: 'posterior', structures: n('superior_gluteal_nerve', 'sciatic_nerve', 'posterior_femoral_cutaneous_nerve', 'pudendal_nerve', 'nerve_to_piriformis_muscle', 'nerve_to_quadratus_femoris_muscle'), note: 'Only the superior gluteal nerve and vessels leave the greater sciatic foramen ABOVE piriformis; the sciatic, posterior femoral cutaneous and pudendal nerves leave below it.' },
      { id: 'll.leg_nerves', title: 'Nerves of the leg & foot', view: 'posterior', structures: n('tibial_nerve', 'common_fibular_nerve', 'deep_fibular_nerve', 'superficial_fibular_nerve', 'sural_nerve', 'medial_plantar_nerve', 'lateral_plantar_nerve'), note: 'Deep fibular → anterior compartment (dorsiflexion); superficial fibular → lateral compartment (eversion); tibial → posterior compartment (plantarflexion) and the sole.' }
    ]
  },
  {
    id: 'head_neck',
    title: 'Head & neck',
    lessons: [
      { id: 'hn.cranium', title: 'Bones of the cranium', view: 'left', structures: b('frontal_bone', 'parietal_bone', 'occipital_bone', 'temporal_bone', 'sphenoid_bone', 'ethmoid') },
      { id: 'hn.face_bones', title: 'Facial bones & hyoid', view: 'anterior', structures: b('nasal_bone', 'lacrimal_bone', 'zygomatic_bone', 'maxilla', 'palatine_bone', 'inferior_nasal_concha', 'vomer', 'mandible', 'hyoid_bone') },
      { id: 'hn.facial', title: 'Muscles of facial expression', view: 'anterior', structures: m('orbicularis_oculi', 'corrugator_supercilii', 'procerus', 'nasalis', 'levator_labii_superioris_alaeque_nasi', 'levator_labii_superioris', 'zygomaticus_major', 'zygomaticus_minor', 'levator_anguli_oris', 'risorius', 'buccinator', 'orbicularis_oris', 'depressor_anguli_oris', 'depressor_labii_inferioris', 'mentalis', 'platysma'), note: 'All supplied by the facial nerve (CN VII).' },
      { id: 'hn.neck_muscles', title: 'SCM, scalenes & prevertebral muscles', view: 'anterior', replaces: ['hn.neck_vessels'], structures: m('sternocleidomastoid', 'scalenus_anterior', 'scalenus_medius', 'scalenus_posterior', 'longus_colli', 'longus_capitis', 'rectus_capitis_anterior', 'rectus_capitis_lateralis') },
      { id: 'hn.carotid_jugular', title: 'Carotid, vertebral & jugular vessels', view: 'anterior', replaces: ['hn.neck_vessels'], structures: [...a('common_carotid_artery', 'internal_carotid_artery', 'vertebral_artery', 'inferior_thyroid_artery'), ...v('internal_jugular_vein', 'subclavian_vein')], note: 'The external carotid artery is not modelled in BodyParts3D.' },
      { id: 'hn.jaw_hyoid', title: 'Muscles of mastication, suprahyoid & infrahyoid', view: 'left', replaces: ['hn.mastication', 'hn.hyoid'], structures: m('masseter', 'temporalis', 'medial_pterygoid', 'lateral_pterygoid', 'digastric', 'stylohyoid', 'mylohyoid', 'geniohyoid', 'sternohyoid', 'omohyoid', 'sternothyroid', 'thyrohyoid'), note: 'The four muscles of mastication are all supplied by the mandibular division of the trigeminal nerve (CN V3).' },
      { id: 'hn.orbit', title: 'Extra-ocular muscles', view: 'anterior', structures: m('levator_palpebrae_superioris', 'superior_rectus', 'inferior_rectus', 'medial_rectus', 'lateral_rectus', 'superior_oblique', 'inferior_oblique'), note: 'LR6 SO4, all others CN III.' },
      { id: 'hn.pharynx', title: 'Pharynx, palate & tongue', view: 'posterior', structures: m('superior_pharyngeal_constrictor', 'middle_pharyngeal_constrictor', 'inferior_pharyngeal_constrictor', 'stylopharyngeus', 'salpingopharyngeus', 'palatopharyngeus', 'levator_veli_palatini', 'tensor_veli_palatini', 'uvular', 'genioglossus', 'hyoglossus') },
      { id: 'hn.larynx', title: 'Intrinsic laryngeal muscles', view: 'posterior', structures: m('cricothyroid', 'posterior_crico_arytenoid', 'lateral_crico_arytenoid', 'transverse_arytenoid', 'oblique_arytenoid', 'thyro_arytenoid', 'vocalis', 'aryepiglotticus'), note: 'Posterior crico-arytenoid is the only abductor of the vocal folds.' },
      { id: 'hn.eye_ear_mouth', title: 'Eye, ear, tongue & salivary glands', view: 'anterior', replaces: ['hn.eye', 'hn.mouth_ear'], structures: o('cornea', 'sclera', 'choroid', 'corona_ciliaris', 'iris', 'lens', 'retina', 'vitreous_body', 'lacrimal_gland', 'nasolacrimal_duct', 'tongue', 'submandibular_gland', 'sublingual_gland', 'external_ear') },
      { id: 'hn.orbit_nerves', title: 'Nerves of the orbit', view: 'superior', structures: n('optic_nerve', 'ophthalmic_nerve', 'frontal_nerve', 'supra_orbital_nerve', 'supratrochlear_nerve', 'lacrimal_nerve', 'nasociliary_nerve', 'trochlear_nerve', 'superior_branch_of_oculomotor_nerve', 'inferior_branch_of_oculomotor_nerve', 'ciliary_ganglion'), note: 'Through the superior orbital fissure OUTSIDE the common tendinous ring: lacrimal, frontal, trochlear ("LFT"). The rest of the nerves come from Z-Anatomy.' },
      { id: 'hn.larynx_skeleton', title: 'Laryngeal cartilages & membranes', view: 'anterior', structures: [...c('thyroid_cartilage', 'cricoid_cartilage', 'arytenoid_cartilage', 'thyrohyoid_membrane', 'median_cricothyroid_ligament'), ...o('epiglottis')] },
      { id: 'hn.cranial_nerves', title: 'Cranial nerves', view: 'inferior', structures: n('optic_nerve', 'oculomotor_nerve', 'trochlear_nerve', 'trigeminal_nerve', 'abducens_nerve', 'facial_nerve', 'vestibulocochlear_nerve', 'glossopharyngeal_nerve', 'right_vagus_nerve', 'left_vagus_nerve', 'accessory_nerve', 'hypoglossal_nerve'), note: 'Midbrain: III, IV. Pons: V. Pontomedullary junction: VI, VII, VIII. Medulla: IX, X, XII. Jugular foramen: IX, X, XI. The left recurrent laryngeal nerve hooks under the aortic arch, the right under the right subclavian artery.' },
      { id: 'hn.trigeminal', title: 'Branches of the trigeminal nerve', view: 'left', structures: n('ophthalmic_nerve', 'maxillary_nerve', 'anterior_division_of_mandibular_nerve', 'posterior_division_of_mandibular_nerve', 'buccal_nerve', 'lingual_nerve', 'inferior_alveolar_nerve', 'mental_nerve', 'nerve_to_mylohyoid_muscle', 'chorda_tympani'), note: 'V1 superior orbital fissure, V2 foramen rotundum, V3 foramen ovale ("Standing Room Only"). The chorda tympani (from CN VII) joins the lingual nerve.' }
    ]
  },
  {
    id: 'neuro',
    title: 'Brain & CNS',
    lessons: [
      { id: 'neuro.cortex', title: 'Gyri & lobes of the cerebrum', view: 'left', structures: cns('precentral_gyrus', 'postcentral_gyrus', 'superior_frontal_gyrus', 'middle_frontal_gyrus', 'inferior_frontal_gyrus', 'superior_temporal_gyrus', 'middle_temporal_gyrus', 'inferior_temporal_gyrus', 'superior_parietal_lobule', 'supramarginal_gyrus', 'angular_gyrus', 'occipital_lobe', 'insula', 'cingulate_gyrus'), note: 'The central sulcus separates the precentral (motor) from the postcentral (sensory) gyrus.' },
      { id: 'neuro.deep', title: 'Thalamus, basal nuclei & limbic structures', view: 'left', structures: cns('thalamus', 'hypothalamus', 'caudate_nucleus', 'putamen', 'globus_pallidus', 'internal_capsule', 'hippocampus', 'amygdala', 'corpus_callosum', 'fornix_of_forebrain'), note: 'Lentiform nucleus = putamen + globus pallidus; striatum = caudate + putamen.' },
      { id: 'neuro.ventricles', title: 'Ventricular system', view: 'left', structures: cns('lateral_ventricle', 'interventricular_foramen', 'third_ventricle', 'cerebral_aqueduct', 'fourth_ventricle', 'choroid_plexus_of_cerebral_hemisphere', 'central_canal_of_spinal_cord'), note: 'CSF: lateral ventricles → interventricular foramina → third ventricle → aqueduct → fourth ventricle → subarachnoid space.' },
      { id: 'neuro.brainstem_cord', title: 'Brainstem, cerebellum, spinal cord & pituitary', view: 'left', replaces: ['neuro.brainstem', 'neuro.spinal'], structures: [...cns('midbrain', 'pons', 'medulla_oblongata', 'cerebellum', 'superior_colliculus', 'inferior_colliculus', 'mammillary_body', 'spinal_cord'), ...o('pituitary_gland', 'pineal_body')], note: 'The adult cord ends at about L1–L2 (conus medullaris); below it the roots form the cauda equina, which is why lumbar punctures are done at L3–L4 or L4–L5.' },
      { id: 'neuro.arteries', title: 'Arteries of the brain (circle of Willis)', view: 'inferior', structures: a('internal_carotid_artery', 'vertebral_artery', 'basilar_artery', 'anterior_cerebral_artery', 'middle_cerebral_artery', 'posterior_cerebral_artery', 'anterior_communicating_artery', 'posterior_communicating_artery') },
      { id: 'neuro.spinal_nerves', title: 'Spinal nerve roots, cauda equina & sympathetic trunk', view: 'posterior', replaces: ['neuro.spinal'], structures: n('cauda_equina', 'anterior_root_of_spinal_nerve', 'posterior_root_of_spinal_nerve', 'sympathetic_trunk', 'intercostal_nerves'), note: 'Anterior roots carry motor fibres out of the cord; posterior roots carry sensory fibres in, through the dorsal root ganglia.' },
    ]
  }
]

export const ALL_LESSONS: Lesson[] = CURRICULUM.flatMap((u) => u.lessons)

/**
 * Lessons no longer offered, exactly as they shipped (v1.2.0 and earlier). Kept because completed-lesson records in
 * saved progress use these ids: their structures still count as learned, and a current lesson that `replaces` them
 * is complete once all of its earlier parts are. Never edit or remove an entry.
 * Combined in v1.3.0 so that every lesson teaches at least 5 structures not taught in an earlier lesson.
 */
export const RETIRED_LESSONS: Lesson[] = [
  { id: 'back.lumbosacral', title: 'Lumbar vertebrae & sacrum', view: 'posterior', structures: b(...ord.slice(0, 5).map((o) => `${o}_lumbar_vertebra`), 'sacrum') },
  { id: 'back.superficial', title: 'Superficial (extrinsic) back muscles', view: 'posterior', structures: m('trapezius', 'latissimus_dorsi', 'levator_scapulae', 'rhomboid_major', 'rhomboid_minor') },
  { id: 'back.intermediate', title: 'Serratus posterior & splenius', view: 'posterior', structures: m('serratus_posterior_superior', 'serratus_posterior_inferior', 'splenius_capitis', 'splenius_cervicis') },
  { id: 'back.deep', title: 'Transversospinalis & deep back', view: 'posterior', structures: m('semispinalis_thoracis', 'semispinalis_cervicis', 'semispinalis_capitis', 'cervical_rotator', 'thoracic_rotator', 'lumbar_rotator', 'interspinalis_thoracis', 'lateral_lumbar_intertransversarius', 'medial_lumbar_intertransversarius') },
  { id: 'back.suboccipital', title: 'Suboccipital muscles', view: 'posterior', structures: m('rectus_capitis_posterior_major', 'rectus_capitis_posterior_minor', 'obliquus_capitis_superior', 'obliquus_capitis_inferior'), note: 'Three of these bound the suboccipital triangle (not rectus capitis posterior minor).' },
  { id: 'back.discs', title: 'Intervertebral discs & costal cartilages', view: 'left', structures: c('intervertebral_disks', 'costal_cartilages') },
  { id: 'ul.girdle_arm_bones', title: 'Pectoral girdle & humerus', view: 'anterior', structures: b('clavicle', 'scapula', 'humerus') },
  { id: 'ul.forearm_bones', title: 'Radius & ulna', view: 'anterior', structures: b('radius', 'ulna') },
  { id: 'ul.pectoral', title: 'Pectoral region', view: 'anterior', structures: m('pectoralis_major', 'pectoralis_minor', 'subclavius', 'serratus_anterior') },
  { id: 'ul.shoulder', title: 'Deltoid & rotator cuff', view: 'posterior', structures: m('deltoid', 'supraspinatus', 'infraspinatus', 'teres_minor', 'subscapularis', 'teres_major'), note: 'Rotator cuff = SITS: Supraspinatus, Infraspinatus, Teres minor, Subscapularis. Teres major is NOT part of it.' },
  { id: 'ul.hand', title: 'Intrinsic muscles of the hand', view: 'anterior', structures: m('abductor_pollicis_brevis', 'flexor_pollicis_brevis', 'opponens_pollicis', 'adductor_pollicis', 'abductor_digiti_minimi_of_hand', 'flexor_digiti_minimi_brevis_of_hand', 'opponens_digiti_minimi_of_hand', 'lumbricals_of_hand', 'dorsal_interossei_of_hand', 'palmar_interossei_of_hand'), note: 'Interossei: PAD (palmar adduct) and DAB (dorsal abduct).' },
  { id: 'ul.connective', title: 'Flexor retinaculum & interosseous membrane', view: 'anterior', structures: c('flexor_retinaculum_of_wrist', 'interosseous_membrane_of_forearm') },
  { id: 'th.sternum', title: 'Sternum', view: 'anterior', structures: b('manubrium', 'body_of_sternum', 'xiphoid_process') },
  { id: 'th.ribs', title: 'Ribs', view: 'anterior', structures: b(...ord.map((o) => `${o}_rib`)), note: 'Ribs 1–7 are true (vertebrosternal); 8–10 are false (vertebrochondral); 11–12 are floating (free anterior ends — a subtype of false ribs).' },
  { id: 'ab.anterolateral', title: 'Anterolateral abdominal wall', view: 'anterior', structures: m('external_oblique', 'internal_oblique', 'transversus_abdominis', 'rectus_abdominis') },
  { id: 'ab.posterior', title: 'Posterior abdominal wall', view: 'anterior', structures: m('psoas_major', 'iliacus', 'quadratus_lumborum') },
  { id: 'ab.linea_alba', title: 'Linea alba', view: 'anterior', structures: c('linea_alba') },
  { id: 'pv.bones', title: 'Bony pelvis', view: 'anterior', structures: b('hip_bone', 'sacrum') },
  { id: 'll.bones', title: 'Femur, patella, tibia & fibula', view: 'anterior', structures: b('femur', 'patella', 'tibia', 'fibula') },
  { id: 'll.gluteal', title: 'Gluteal region', view: 'posterior', structures: m('gluteus_maximus', 'gluteus_medius', 'gluteus_minimus', 'tensor_fasciae_latae', 'piriformis', 'gemellus_superior', 'obturator_internus', 'gemellus_inferior', 'quadratus_femoris') },
  { id: 'll.thigh_posterior', title: 'Posterior thigh (hamstrings)', view: 'posterior', structures: m('biceps_femoris', 'semitendinosus', 'semimembranosus') },
  { id: 'll.leg_posterior', title: 'Posterior leg', view: 'posterior', structures: m('gastrocnemius', 'soleus', 'plantaris', 'popliteus', 'flexor_hallucis_longus', 'flexor_digitorum_longus', 'tibialis_posterior') },
  { id: 'll.foot', title: 'Muscles of the foot', view: 'inferior', structures: m('extensor_hallucis_brevis', 'abductor_hallucis', 'flexor_digitorum_brevis', 'abductor_digiti_minimi_of_foot', 'flexor_accessorius', 'first_lumbrical_of_foot', 'second_lumbrical_of_foot', 'third_lumbrical_of_foot', 'fourth_lumbrical_of_foot', 'flexor_hallucis_brevis', 'adductor_hallucis', 'flexor_digiti_minimi_brevis_of_foot', 'first_plantar_interosseous_of_foot', 'second_plantar_interosseous_of_foot', 'third_plantar_interosseous_of_foot'), note: 'Sole layers: 1) abductor hallucis, FDB, abductor digiti minimi; 2) quadratus plantae + lumbricals; 3) FHB, adductor hallucis, FDMB; 4) interossei.' },
  { id: 'll.connective', title: 'Iliotibial tract, calcaneal tendon & ligaments', view: 'posterior', structures: c('iliotibial_tract', 'calcaneal_tendon', 'interosseous_membrane_of_leg', 'long_plantar_ligament') },
  { id: 'hn.mastication', title: 'Muscles of mastication', view: 'left', structures: m('masseter', 'temporalis', 'medial_pterygoid', 'lateral_pterygoid'), note: 'All supplied by the mandibular division of the trigeminal nerve (CN V3).' },
  { id: 'hn.neck', title: 'SCM, scalenes & prevertebral', view: 'anterior', structures: m('sternocleidomastoid', 'scalenus_anterior', 'scalenus_medius', 'scalenus_posterior', 'longus_colli', 'longus_capitis', 'rectus_capitis_anterior', 'rectus_capitis_lateralis') },
  { id: 'hn.hyoid', title: 'Suprahyoid & infrahyoid', view: 'anterior', structures: m('digastric', 'stylohyoid', 'mylohyoid', 'geniohyoid', 'sternohyoid', 'omohyoid', 'sternothyroid', 'thyrohyoid') },
  { id: 'hn.vessels', title: 'Carotid, vertebral & jugular vessels', view: 'anterior', structures: [...a('common_carotid_artery', 'internal_carotid_artery', 'vertebral_artery', 'inferior_thyroid_artery'), ...v('internal_jugular_vein', 'subclavian_vein')], note: 'The external carotid artery is not modelled in BodyParts3D.' },
  { id: 'hn.eye', title: 'The eyeball & lacrimal apparatus', view: 'anterior', structures: o('cornea', 'sclera', 'choroid', 'corona_ciliaris', 'iris', 'lens', 'retina', 'vitreous_body', 'lacrimal_gland', 'nasolacrimal_duct') },
  { id: 'hn.mouth_ear', title: 'Tongue, salivary glands & external ear', view: 'left', structures: o('tongue', 'submandibular_gland', 'sublingual_gland', 'external_ear') },
  // v1.4.0: lessons that mixed kinds of structure (bones with ligaments, muscles with tendons, organs with vessels)
  // were split so that each lesson teaches one kind; these are the mixed lessons as they shipped in v1.3.x
  { id: 'back.lumbosacral_discs', title: 'Lumbar vertebrae, sacrum & intervertebral discs', view: 'posterior', replaces: ['back.lumbosacral', 'back.discs'], structures: [...b(...ord.slice(0, 5).map((o) => `${o}_lumbar_vertebra`), 'sacrum'), ...c('intervertebral_disks')] },
  { id: 'ul.limb_bones', title: 'Pectoral girdle, humerus, radius & ulna', view: 'anterior', replaces: ['ul.girdle_arm_bones', 'ul.forearm_bones', 'ul.connective'], structures: [...b('clavicle', 'scapula', 'humerus', 'radius', 'ulna'), ...c('interosseous_membrane_of_forearm')] },
  { id: 'ul.hand_retinaculum', title: 'Intrinsic muscles of the hand & flexor retinaculum', view: 'anterior', replaces: ['ul.hand', 'ul.connective'], structures: [...m('abductor_pollicis_brevis', 'flexor_pollicis_brevis', 'opponens_pollicis', 'adductor_pollicis', 'abductor_digiti_minimi_of_hand', 'flexor_digiti_minimi_brevis_of_hand', 'opponens_digiti_minimi_of_hand', 'lumbricals_of_hand', 'dorsal_interossei_of_hand', 'palmar_interossei_of_hand'), ...c('flexor_retinaculum_of_wrist')], note: 'Interossei: PAD (palmar adduct) and DAB (dorsal abduct).' },
  { id: 'th.sternum_ribs', title: 'Sternum, ribs & costal cartilages', view: 'anterior', replaces: ['th.sternum', 'th.ribs', 'back.discs'], structures: [...b('manubrium', 'body_of_sternum', 'xiphoid_process', ...ord.map((o) => `${o}_rib`)), ...c('costal_cartilages')], note: 'Ribs 1–7 are true (vertebrosternal); 8–10 are false (vertebrochondral); 11–12 are floating (free anterior ends — a subtype of false ribs).' },
  { id: 'th.mediastinum', title: 'Esophagus, azygos system & thymus', view: 'posterior', structures: [...o('esophagus', 'thymus'), ...v('azygos_vein', 'hemiazygos_vein', 'accessory_hemiazygos_vein'), ...a('internal_thoracic_artery')] },
  { id: 'ab.walls', title: 'Anterolateral & posterior abdominal walls', view: 'anterior', replaces: ['ab.anterolateral', 'ab.posterior', 'ab.linea_alba'], structures: [...m('external_oblique', 'internal_oblique', 'transversus_abdominis', 'rectus_abdominis', 'psoas_major', 'iliacus', 'quadratus_lumborum'), ...c('linea_alba')] },
  { id: 'ab.kidneys', title: 'Kidneys, suprarenal glands & ureters', view: 'anterior', structures: [...o('kidney', 'adrenal_gland', 'ureter'), ...a('renal_artery'), ...v('left_renal_vein', 'right_renal_vein')], note: 'Renal hilum, anterior → posterior: vein, artery, pelvis.' },
  { id: 'pv.viscera_vessels', title: 'Bladder, rectum & iliac vessels', view: 'anterior', structures: [...o('urinary_bladder', 'rectum'), ...a('common_iliac_artery', 'internal_iliac_artery', 'external_iliac_artery'), ...v('right_common_iliac_vein', 'left_common_iliac_vein')] },
  { id: 'll.limb_bones', title: 'Bony pelvis, femur, patella, tibia & fibula', view: 'anterior', replaces: ['pv.bones', 'll.bones', 'll.connective'], structures: [...b('hip_bone', 'sacrum', 'femur', 'patella', 'tibia', 'fibula'), ...c('interosseous_membrane_of_leg')] },
  { id: 'll.gluteal_hamstrings', title: 'Gluteal region, hamstrings & iliotibial tract', view: 'posterior', replaces: ['ll.gluteal', 'll.thigh_posterior', 'll.connective'], structures: [...m('gluteus_maximus', 'gluteus_medius', 'gluteus_minimus', 'tensor_fasciae_latae', 'piriformis', 'gemellus_superior', 'obturator_internus', 'gemellus_inferior', 'quadratus_femoris', 'biceps_femoris', 'semitendinosus', 'semimembranosus'), ...c('iliotibial_tract')] },
  { id: 'll.posterior_leg', title: 'Posterior leg & calcaneal tendon', view: 'posterior', replaces: ['ll.leg_posterior', 'll.connective'], structures: [...m('gastrocnemius', 'soleus', 'plantaris', 'popliteus', 'flexor_hallucis_longus', 'flexor_digitorum_longus', 'tibialis_posterior'), ...c('calcaneal_tendon')] },
  { id: 'll.sole', title: 'Muscles of the foot & long plantar ligament', view: 'inferior', replaces: ['ll.foot', 'll.connective'], structures: [...m('extensor_hallucis_brevis', 'abductor_hallucis', 'flexor_digitorum_brevis', 'abductor_digiti_minimi_of_foot', 'flexor_accessorius', 'first_lumbrical_of_foot', 'second_lumbrical_of_foot', 'third_lumbrical_of_foot', 'fourth_lumbrical_of_foot', 'flexor_hallucis_brevis', 'adductor_hallucis', 'flexor_digiti_minimi_brevis_of_foot', 'first_plantar_interosseous_of_foot', 'second_plantar_interosseous_of_foot', 'third_plantar_interosseous_of_foot'), ...c('long_plantar_ligament')], note: 'Sole layers: 1) abductor hallucis, FDB, abductor digiti minimi; 2) quadratus plantae + lumbricals; 3) FHB, adductor hallucis, FDMB; 4) interossei.' },
  { id: 'hn.neck_vessels', title: 'SCM, scalenes, prevertebral muscles & neck vessels', view: 'anterior', replaces: ['hn.neck', 'hn.vessels'], structures: [...m('sternocleidomastoid', 'scalenus_anterior', 'scalenus_medius', 'scalenus_posterior', 'longus_colli', 'longus_capitis', 'rectus_capitis_anterior', 'rectus_capitis_lateralis'), ...a('common_carotid_artery', 'internal_carotid_artery', 'vertebral_artery', 'inferior_thyroid_artery'), ...v('internal_jugular_vein', 'subclavian_vein')], note: 'The external carotid artery is not modelled in BodyParts3D.' },
  { id: 'neuro.brainstem', title: 'Brainstem, cerebellum & pituitary', view: 'left', structures: [...cns('midbrain', 'pons', 'medulla_oblongata', 'cerebellum', 'superior_colliculus', 'inferior_colliculus', 'mammillary_body'), ...o('pituitary_gland', 'pineal_body')] },
  { id: 'neuro.spinal', title: 'Spinal cord, nerve roots & sympathetic trunk', view: 'posterior', structures: [...cns('spinal_cord'), ...n('cauda_equina', 'anterior_root_of_spinal_nerve', 'posterior_root_of_spinal_nerve', 'sympathetic_trunk', 'intercostal_nerves')], note: 'The adult cord ends at about L1–L2 (conus medullaris); below it the roots form the cauda equina, which is why lumbar punctures are done at L3–L4 or L4–L5.' },
]

const LESSON_BY_ID = new Map<string, Lesson>()
const lessonById = (id: string): Lesson | undefined => {
  if (!LESSON_BY_ID.size) for (const l of [...ALL_LESSONS, ...RETIRED_LESSONS]) LESSON_BY_ID.set(l.id, l)
  return LESSON_BY_ID.get(id)
}

/** The completed record through which `structure` was learned in `lesson`: the lesson's own, or (recursively) one of the lessons it replaced. */
function structureRecord(done: Record<string, LessonProgress>, lesson: Lesson, structure: string): LessonProgress | undefined {
  if (!lesson.structures.includes(structure)) return undefined
  if (done[lesson.id]) return done[lesson.id]
  for (const id of lesson.replaces ?? []) {
    const earlier = lessonById(id)
    const r = earlier && structureRecord(done, earlier, structure)
    if (r) return r
  }
  return undefined
}

/**
 * The completion record for a lesson: its own, or one made from the earlier lessons it replaces, when every one of
 * its structures was taught by a completed earlier lesson (combined lessons: all parts done; split lessons: the
 * lesson they came from done, or its own parts).
 */
export function lessonRecord(done: Record<string, LessonProgress>, lesson: Lesson): LessonProgress | undefined {
  const own = done[lesson.id]
  if (!lesson.replaces?.length) return own
  const parts: LessonProgress[] = []
  for (const s of lesson.structures) {
    let r: LessonProgress | undefined
    for (const id of lesson.replaces) {
      const earlier = lessonById(id)
      r = earlier && structureRecord(done, earlier, s)
      if (r) break
    }
    if (!r) return own
    if (!parts.includes(r)) parts.push(r)
  }
  const fromParts: LessonProgress = {
    completedAt: parts.map((p) => p!.completedAt).sort().at(-1)!,
    bestScore: Math.min(...parts.map((p) => p!.bestScore)),
    attempts: Math.max(...parts.map((p) => p!.attempts))
  }
  if (!own) return fromParts
  return { ...own, bestScore: Math.max(own.bestScore, fromParts.bestScore), attempts: own.attempts + fromParts.attempts }
}

/** Every structure taught by a completed lesson, including lessons completed before they were retired. */
export function completedLessonStructures(done: Record<string, LessonProgress>): Set<string> {
  const ids = new Set<string>()
  for (const l of ALL_LESSONS) if (lessonRecord(done, l)) l.structures.forEach((id) => ids.add(id))
  for (const l of RETIRED_LESSONS) if (lessonRecord(done, l)) l.structures.forEach((id) => ids.add(id))
  return ids
}
export const unitOfLesson = (lessonId: string) => CURRICULUM.find((u) => u.lessons.some((l) => l.id === lessonId))!

// ---- Lesson categories (how the Lessons screen is grouped: category first, then body region) ----
// A lesson's category is the kind of structure most of it teaches. Arteries and veins count together as
// blood vessels; a tie goes to the earlier category in this list. CATEGORY_OVERRIDES fixes mixed lessons
// where the count gives the wrong answer.
export const CATEGORIES = [
  { id: 'bones', title: 'Bones' },
  { id: 'muscles', title: 'Muscles' },
  { id: 'organs', title: 'Organs' },
  { id: 'vessels', title: 'Blood vessels' },
  { id: 'nerves', title: 'Nerves' },
  { id: 'cns', title: 'Brain & spinal cord' },
  { id: 'connective', title: 'Cartilage & connective tissue' }
] as const
export type CategoryId = (typeof CATEGORIES)[number]['id']

const CATEGORY_OF_SYSTEM: Record<string, CategoryId> = {
  bone: 'bones',
  muscle: 'muscles',
  organ: 'organs',
  artery: 'vessels',
  vein: 'vessels',
  nerve: 'nerves',
  cns: 'cns',
  connective: 'connective'
}

const CATEGORY_OVERRIDES: Record<string, CategoryId> = {}

export function lessonCategory(lesson: Lesson): CategoryId {
  const forced = CATEGORY_OVERRIDES[lesson.id]
  if (forced) return forced
  const counts = new Map<CategoryId, number>()
  for (const s of lesson.structures) {
    const c = CATEGORY_OF_SYSTEM[s.split('.')[0]]
    if (c) counts.set(c, (counts.get(c) ?? 0) + 1)
  }
  let best: CategoryId = 'organs'
  let bestN = -1
  for (const { id } of CATEGORIES) {
    const n = counts.get(id) ?? 0
    if (n > bestN) [best, bestN] = [id, n]
  }
  return best
}

/** Region name for grouping inside a category ("Pelvis (bones & walls)" → "Pelvis"). */
export const regionTitle = (unit: Unit) => unit.title.replace(/\s*\(.*\)\s*$/, '')

/** Lessons grouped by category, then by region in curriculum order. Empty groups are left out. */
export function lessonsByCategory() {
  return CATEGORIES.map((c) => ({
    ...c,
    regions: CURRICULUM.map((u) => ({ id: u.id, title: regionTitle(u), lessons: u.lessons.filter((l) => lessonCategory(l) === c.id) })).filter(
      (r) => r.lessons.length
    )
  })).filter((c) => c.regions.length)
}
