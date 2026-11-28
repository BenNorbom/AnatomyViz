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
