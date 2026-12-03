// Review log for src/shared/facts.ts.
// Every muscle's innervation and attachments were compared with an independent source
// (Wikipedia "Infobox muscle", fetched by pipeline/fact-crosscheck.ts; results in pipeline/out/).
// Anything that did not agree automatically is resolved here by hand, with the reason.
// tests/facts.test.ts fails if a fact exists that neither agreed nor has an entry below.

export const MANUAL_REVIEW: Record<string, string> = {
  // innervation: equivalent wording
  'muscle.iliocostalis_lumborum': 'Source says "posterior branch of spinal nerve" = posterior rami (same). Source infobox covers the whole iliocostalis group; component attachments per Gray\'s.',
  'muscle.iliocostalis_thoracis': 'Source says "posterior branch of spinal nerve" = posterior rami (same). Source attachments describe the whole iliocostalis group; ours describe the thoracic component.',
  'muscle.iliocostalis_cervicis': 'Source says "posterior branch of spinal nerve" = posterior rami (same). Source attachments describe the whole iliocostalis group; ours describe the cervical component.',
  'muscle.longissimus_thoracis': 'Source says "posterior branch of spinal nerve" = posterior rami (same).',
  'muscle.longissimus_cervicis': 'Source says "posterior branch of spinal nerve" = posterior rami (same).',
  'muscle.longissimus_capitis': 'Source says "posterior branch of spinal nerve" = posterior rami (same). Source infobox is group-level; mastoid insertion of longissimus capitis is standard.',
  'muscle.spinalis_thoracis': 'Source says "posterior branch of spinal nerve" = posterior rami (same).',
  'muscle.semispinalis_thoracis': 'Source lists the greater occipital nerve (the posterior ramus of C2, relevant to semispinalis capitis); thoracis is supplied by thoracic posterior rami.',
  'muscle.semispinalis_cervicis': 'Source lists the greater occipital nerve (posterior ramus of C2); consistent with "posterior rami".',
  'muscle.semispinalis_capitis': 'Source lists the greater occipital nerve, which is the posterior ramus of C2; consistent with "posterior rami".',
  'muscle.zygomaticus_minor': 'Source says "buccal branch" — a branch of the facial nerve (same).',
  // innervation: no independent infobox value — reviewed against standard teaching
  'muscle.gemellus_superior': 'No infobox nerve value found; nerve to obturator internus is the standard teaching (Moore\'s).',
  'muscle.gemellus_inferior': 'No infobox nerve value found; nerve to quadratus femoris is the standard teaching (Moore\'s).',
  'muscle.scalenus_medius': 'No infobox nerve value found; anterior rami of cervical spinal nerves is the standard teaching (Moore\'s).',
  'muscle.uvular': 'No infobox nerve value found; vagus via the pharyngeal plexus is the standard teaching (Moore\'s).',
  // attachments flagged by landmark overlap — reviewed
  'muscle.rectus_capitis_posterior_minor': 'Attachments: "posterior tubercle of posterior arch of C1" = "tubercle on the posterior arch of the atlas" (same).',
  'muscle.obliquus_capitis_superior': 'Attachments: transverse process of C1 is part of the lateral mass of the atlas (same).',
  'muscle.obliquus_capitis_inferior': 'Attachments: transverse process of C1 is part of the lateral mass of the atlas (same).',
  'muscle.extensor_carpi_radialis_longus': 'Attachments: lateral supra-epicondylar ridge = lateral supracondylar ridge (same).',
  'muscle.supinator': 'Attachments: proximal third of radius = proximal radial shaft (same).',
  'muscle.extensor_indicis': 'Attachments: extensor expansion of 2nd digit = extensor hood of index finger (same).',
  'muscle.quadratus_lumborum': 'CORRECTED after cross-check: origin/insertion were listed in superior→inferior order; now conventional (origin iliac crest/iliolumbar ligament, insertion rib 12 and L1–L4 transverse processes).',
  'muscle.pubococcygeus': 'Source infobox is levator ani as a whole; part-specific attachments per Moore\'s.',
  'muscle.puborectalis': 'Source infobox is levator ani as a whole; part-specific attachments per Moore\'s.',
  'muscle.iliococcygeus': 'Source infobox is levator ani as a whole; part-specific attachments per Moore\'s.',
  'muscle.vastus_medialis': 'Attachments: insertion via quadriceps tendon/patella/patellar ligament (same).',
  'muscle.vastus_intermedius': 'Attachments: insertion via quadriceps tendon/patella/patellar ligament (same).',
  'muscle.adductor_minimus': 'Attachments: inferior pubic ramus (same).',
  'muscle.buccinator': 'Attachments: insertion into orbicularis oris at the angle of the mouth (same).',
  'muscle.mentalis': 'Attachments: skin of chin (same).',
  'muscle.longus_colli': 'Attachments: anterior tubercle of C1 lies on the anterior arch of the atlas (same).',
  'muscle.superior_rectus': 'Attachments: sclera near the limbus (same).',
  'muscle.inferior_rectus': 'Attachments: sclera near the limbus (same).',
  'muscle.medial_rectus': 'Attachments: sclera near the limbus (same).',
  'muscle.lateral_rectus': 'Attachments: sclera near the limbus (same).',
  'muscle.superior_oblique': 'Attachments: sclera of the posterosuperior quadrant, deep to superior rectus (same).',
  'muscle.inferior_oblique': 'Attachments: sclera deep to lateral rectus (same).',
  'muscle.salpingopharyngeus': 'Attachments: cartilage of the auditory tube (same).',
  'muscle.palatopharyngeus': 'Attachments: insertion expanded to include posterior border of thyroid cartilage after cross-check.'
}

export function reviewNote(id: string): string {
  return MANUAL_REVIEW[id] ?? 'Innervation and attachments agree with an independent source (automated cross-check).'
}

// ---------------- organs, vessels, nerves, brain, cartilage (src/shared/structureFacts.ts) ----------------
// Cross-checked by pipeline/structure-crosscheck.ts against Wikipedia infoboxes (results in pipeline/out/).
// Anything that did not agree automatically is resolved here by hand, with the reason.
const MOORE = "No comparable infobox value; reviewed by hand against standard teaching (Moore's)"
const group = (ids: string[], note: string) => Object.fromEntries(ids.map((id) => [id, note]))

export const STRUCTURE_REVIEW: Record<string, string> = {
  // ---- automated MISMATCH, resolved (wording only) ----
  'artery.left_pulmonary_artery': 'Source infobox describes the pulmonary artery system as a whole (from the right ventricle); the left pulmonary artery itself arises from the pulmonary trunk (same anatomy).',
  'artery.right_pulmonary_artery': 'Source infobox describes the pulmonary artery system as a whole (from the right ventricle); the right pulmonary artery itself arises from the pulmonary trunk (same anatomy).',
  'nerve.ciliary_ganglion': 'Source lists the ganglion’s roots; its parasympathetic root is from the oculomotor nerve (CN III), as stated.',
  'cns.cerebellum': 'Source lists "SCA, AICA, PICA" = superior cerebellar, anterior inferior and posterior inferior cerebellar arteries (same).',
  // ---- no comparable infobox value: reviewed by hand ----
  ...group(
    ['organ.right_atrium', 'organ.left_atrium', 'organ.ventricle', 'organ.papillary_muscles_of_right_ventricle', 'organ.papillary_muscles_of_left_ventricle'],
    `${MOORE}: chamber surfaces and borders, venous inflow, coronary supply and papillary muscle numbers.`
  ),
  ...group(
    ['organ.tricuspid_valve', 'organ.pulmonary_valve', 'organ.mitral_valve', 'organ.aortic_valve'],
    `${MOORE}: cusp numbers and auscultation sites (aortic R2, pulmonary L2, tricuspid left lower sternal border, mitral apex).`
  ),
  'artery.right_coronary_artery': `${MOORE}: origin from the right aortic sinus; SA node ~60%, AV node ~80%.`,
  ...group(['artery.anterior_communicating_artery', 'artery.posterior_communicating_artery'], `${MOORE}: position in the arterial circle and aneurysm relations.`),
  ...group(['organ.right_main_bronchus', 'organ.left_main_bronchus'], `${MOORE}: the right is wider, shorter and more vertical; relations of the left to the aortic arch and esophagus.`),
  'organ.thymus': `${MOORE}: superior/anterior mediastinum; internal thoracic and inferior thyroid supply.`,
  ...group(
    ['organ.mesentery_of_small_intestine', 'organ.taeniae_coli', 'organ.appendix'],
    `${MOORE}: root of the mesentery and what it crosses; taeniae converge on the appendix base; McBurney point; appendicular artery from the ileocolic.`
  ),
  ...group(['organ.cystic_duct', 'organ.common_hepatic_duct', 'organ.pancreatic_duct'], `${MOORE}: formation of the bile duct and hepatopancreatic ampulla at the major duodenal papilla.`),
  ...group(
    ['organ.cornea', 'organ.sclera', 'organ.corona_ciliaris', 'organ.iris', 'organ.lens', 'organ.vitreous_body', 'organ.lacrimal_gland', 'organ.nasolacrimal_duct'],
    `${MOORE}: layers of the eyeball, autonomic supply of the iris and ciliary muscle, lacrimal secretomotor pathway, drainage into the inferior meatus.`
  ),
  ...group(['organ.epiglottis', 'organ.sublingual_gland', 'organ.external_ear', 'organ.pineal_body'], `${MOORE}.`),
  ...group(
    ['connective.flexor_retinaculum_of_wrist', 'connective.long_plantar_ligament', 'connective.thyrohyoid_membrane', 'connective.median_cricothyroid_ligament', 'connective.linea_alba', 'connective.interosseous_membrane_of_forearm', 'connective.iliotibial_tract', 'connective.calcaneal_tendon', 'connective.interosseous_membrane_of_leg', 'connective.thyroid_cartilage', 'connective.cricoid_cartilage', 'connective.arytenoid_cartilage', 'connective.intervertebral_disks', 'connective.costal_cartilages'],
    `${MOORE}: attachments, vertebral levels and the structures passing through or attached.`
  ),
  ...group(['nerve.optic_nerve', 'nerve.trochlear_nerve'], `${MOORE}: optic canal; trochlear nerve emerges dorsally and passes outside the common tendinous ring.`),
  ...group(
    ['cns.precentral_gyrus', 'cns.superior_parietal_lobule', 'cns.supramarginal_gyrus', 'cns.angular_gyrus'],
    `${MOORE}: cortical position and function; supply by anterior/middle cerebral arteries.`
  ),
  ...group(
    ['cns.hypothalamus', 'cns.caudate_nucleus', 'cns.putamen', 'cns.globus_pallidus', 'cns.internal_capsule', 'cns.hippocampus', 'cns.amygdala', 'cns.corpus_callosum', 'cns.mammillary_body'],
    `${MOORE}: position relative to the ventricles and internal capsule; striate (lenticulostriate) and choroidal supply.`
  ),
  ...group(
    ['cns.lateral_ventricle', 'cns.interventricular_foramen', 'cns.third_ventricle', 'cns.cerebral_aqueduct', 'cns.fourth_ventricle', 'cns.choroid_plexus_of_cerebral_hemisphere', 'cns.central_canal_of_spinal_cord'],
    `${MOORE}: CSF pathway from the lateral ventricles to the subarachnoid space.`
  ),
  ...group(['cns.midbrain', 'cns.medulla_oblongata', 'cns.superior_colliculus', 'cns.inferior_colliculus'], `${MOORE}: brainstem levels, cranial nerve nuclei and arterial supply.`),

  // ================= Nerves from Z-Anatomy (v1.3) =================
  // ---- automated MISMATCH, resolved (same anatomy, different level of description) ----
  'nerve.superior_trunk_of_brachial_plexus': 'Source: "ventral rami of C5 and C6". The roots of the brachial plexus are those anterior (ventral) rami, so this is the same origin.',
  'nerve.dorsal_scapular_nerve': 'Source: "C5 of brachial plexus" = the C5 root (same).',
  'nerve.long_thoracic_nerve': 'Source: "brachial plexus (C5–C7)" = the C5–C7 roots (same).',
  ...group(
    ['nerve.ilio_inguinal_nerve', 'nerve.genitofemoral_nerve', 'nerve.lateral_femoral_cutaneous_nerve'],
    'Source names the lumbar plexus; ours gives the anterior rami that form this branch of it (ilio-inguinal L1, genitofemoral L1–L2, lateral femoral cutaneous L2–L3, per Moore). Same origin, stated more specifically.'
  ),
  'nerve.femoral_nerve': 'Source infobox lists only "L2" (the first of its segments); ours: lumbar plexus, L2–L4 (Moore). Same.',
  'nerve.sural_nerve': 'Source: union of the medial sural cutaneous nerve (a branch of the tibial nerve) and the sural communicating branch (of the common fibular nerve). Ours names the two parent nerves: same anatomy.',
  ...group(
    ['nerve.oculomotor_nerve', 'nerve.abducens_nerve', 'nerve.facial_nerve'],
    'Source names the brainstem nucleus; ours names where the nerve leaves the brainstem (oculomotor: midbrain, interpeduncular fossa; abducens and facial: pontomedullary junction), as cranial nerve exits are taught. Consistent: the nuclei lie in those parts of the brainstem.'
  ),
  ...group(
    ['nerve.anterior_division_of_mandibular_nerve', 'nerve.posterior_division_of_mandibular_nerve'],
    'Source describes the mandibular nerve itself (a division of the trigeminal nerve). Its anterior and posterior divisions arise from the mandibular nerve in the infratemporal fossa (Moore).'
  ),
  // ---- no comparable infobox value or page: reviewed by hand ----
  ...group(
    [
      'nerve.roots_of_brachial_plexus',
      'nerve.middle_trunk_of_brachial_plexus',
      'nerve.inferior_trunk_of_brachial_plexus',
      'nerve.anterior_division_of_superior_trunk_of_brachial_plexus',
      'nerve.anterior_division_of_middle_trunk_of_brachial_plexus',
      'nerve.anterior_division_of_inferior_trunk_of_brachial_plexus',
      'nerve.posterior_division_of_inferior_trunk_of_brachial_plexus'
    ],
    `${MOORE}: roots = anterior rami of C5–T1; trunks superior C5–C6, middle C7, inferior C8–T1 (on the first rib behind the subclavian artery); anterior divisions of the superior and middle trunks form the lateral cord, the anterior division of the inferior trunk the medial cord, and all posterior divisions the posterior cord.`
  ),
  ...group(
    ['nerve.trigeminal_nerve', 'nerve.vestibulocochlear_nerve', 'nerve.glossopharyngeal_nerve', 'nerve.right_vagus_nerve', 'nerve.left_vagus_nerve', 'nerve.accessory_nerve', 'nerve.hypoglossal_nerve'],
    `${MOORE}: where each cranial nerve leaves the brainstem or spinal cord, its foramen, and its targets; the right recurrent laryngeal nerve hooks under the right subclavian artery and the left under the aortic arch.`
  ),
  ...group(
    ['nerve.cauda_equina', 'nerve.anterior_root_of_spinal_nerve', 'nerve.posterior_root_of_spinal_nerve', 'nerve.sympathetic_trunk'],
    `${MOORE}: conus medullaris at about L1–L2; anterior roots motor (plus preganglionic sympathetic at T1–L2), posterior roots sensory with the spinal ganglion; sympathetic outflow T1–L2 with grey rami to every spinal nerve.`
  )
}

export function structureReviewNote(id: string): string {
  return STRUCTURE_REVIEW[id] ?? 'Key facts agree with an independent source (automated cross-check).'
}
