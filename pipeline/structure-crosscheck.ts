// Cross-check organ / vessel / nerve / brain facts against Wikipedia infoboxes (independent source).
//   npx tsx pipeline/structure-crosscheck.ts
// Writes pipeline/out/structure-crosscheck.{json,md}. Each structure gets one status per comparable field:
//   artery: our "arises from" vs infobox branchfrom      vein: "drains into" vs drainsto
//   nerve:  our "arises from" vs infobox from            organ/CNS: "blood supply" vs infobox artery
// AGREE = a shared key term. Everything else (MISMATCH, NO SOURCE, NO FIELD) must be resolved by hand in
// STRUCTURE_REVIEW (src/shared/factReview.ts); tests/facts.test.ts enforces this.
import fs from 'node:fs'
import path from 'node:path'
import { STRUCTURE_FACTS } from '../src/shared/structureFacts'
import { clean, fetchPages } from './fact-crosscheck'

const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/renderer/src/data/manifest.json'), 'utf8'))

/** Wikipedia titles that differ from our display names. */
const TITLE: Record<string, string> = {
  'organ.ventricle': 'Ventricle (heart)',
  'organ.right_atrium': 'Atrium (heart)',
  'organ.left_atrium': 'Atrium (heart)',
  'organ.papillary_muscles_of_right_ventricle': 'Papillary muscle',
  'organ.papillary_muscles_of_left_ventricle': 'Papillary muscle',
  'organ.right_main_bronchus': 'Bronchus',
  'organ.left_main_bronchus': 'Bronchus',
  'organ.upper_lobe_of_right_lung': 'Lung',
  'organ.middle_lobe_of_lung': 'Lung',
  'organ.lower_lobe_of_right_lung': 'Lung',
  'organ.upper_lobe_of_left_lung': 'Lung',
  'organ.lower_lobe_of_left_lung': 'Lung',
  'organ.kidney': 'Kidney',
  'organ.adrenal_gland': 'Adrenal gland',
  'organ.corona_ciliaris': 'Ciliary body',
  'organ.taeniae_coli': 'Taeniae coli',
  'organ.mesentery_of_small_intestine': 'Mesentery',
  'organ.ileocecal_junction': 'Ileocecal valve',
  'organ.common_hepatic_duct': 'Common hepatic duct',
  'artery.left_anterior_interventricular_branch_of_coronary_artery': 'Left anterior descending artery',
  'artery.left_circumflex_branch_of_coronary_artery': 'Circumflex branch of left coronary artery',
  'artery.right_marginal_branch_of_coronary_artery': 'Right marginal branch of right coronary artery',
  'artery.right_posterior_interventricular_branch_of_coronary_artery': 'Posterior interventricular artery',
  'artery.brachiocephalic_artery': 'Brachiocephalic artery',
  'artery.descending_thoracic_aorta': 'Descending thoracic aorta',
  'artery.left_pulmonary_artery': 'Pulmonary artery',
  'artery.right_pulmonary_artery': 'Pulmonary artery',
  'artery.superficial_palmar_arterial_arch': 'Superficial palmar arch',
  'artery.deep_palmar_arch': 'Deep palmar arch',
  'artery.celiac_trunk': 'Celiac artery',
  'vein.hepatic_portal_vein': 'Portal vein',
  'vein.left_brachiocephalic_vein': 'Brachiocephalic vein',
  'vein.right_brachiocephalic_vein': 'Brachiocephalic vein',
  'vein.left_renal_vein': 'Renal vein',
  'vein.right_renal_vein': 'Renal vein',
  'vein.right_superior_pulmonary_vein': 'Pulmonary vein',
  'vein.right_inferior_pulmonary_vein': 'Pulmonary vein',
  'vein.left_superior_pulmonary_vein': 'Pulmonary vein',
  'vein.left_inferior_pulmonary_vein': 'Pulmonary vein',
  'vein.right_hepatic_vein': 'Hepatic veins',
  'vein.middle_hepatic_vein': 'Hepatic veins',
  'vein.left_hepatic_vein': 'Hepatic veins',
  'vein.right_common_iliac_vein': 'Common iliac vein',
  'vein.left_common_iliac_vein': 'Common iliac vein',
  'nerve.superior_branch_of_oculomotor_nerve': 'Oculomotor nerve',
  'nerve.inferior_branch_of_oculomotor_nerve': 'Oculomotor nerve',
  'nerve.supra_orbital_nerve': 'Supraorbital nerve',
  'cns.choroid_plexus_of_cerebral_hemisphere': 'Choroid plexus',
  'cns.fornix_of_forebrain': 'Fornix (neuroanatomy)',
  'cns.internal_capsule': 'Internal capsule',
  'cns.lateral_ventricle': 'Lateral ventricles',
  'cns.central_canal_of_spinal_cord': 'Central canal',
  'cns.mammillary_body': 'Mammillary body',
  'cns.occipital_lobe': 'Occipital lobe',
  'cns.insula': 'Insular cortex',
  'cns.precentral_gyrus': 'Precentral gyrus',
  'cns.interventricular_foramen': 'Interventricular foramina (neuroanatomy)',
  'organ.pineal_body': 'Pineal gland',
  // Z-Anatomy nerves (v1.3)
  'nerve.roots_of_brachial_plexus': 'Brachial plexus',
  'nerve.superior_trunk_of_brachial_plexus': 'Upper trunk',
  'nerve.middle_trunk_of_brachial_plexus': 'Middle trunk',
  'nerve.inferior_trunk_of_brachial_plexus': 'Lower trunk',
  'nerve.anterior_division_of_superior_trunk_of_brachial_plexus': 'Brachial plexus',
  'nerve.anterior_division_of_middle_trunk_of_brachial_plexus': 'Brachial plexus',
  'nerve.anterior_division_of_inferior_trunk_of_brachial_plexus': 'Brachial plexus',
  'nerve.posterior_division_of_inferior_trunk_of_brachial_plexus': 'Brachial plexus',
  'nerve.posterior_cord_of_brachial_plexus': 'Posterior cord',
  'nerve.subclavian_nerve': 'Nerve to the subclavius',
  'nerve.superior_subscapular_nerve': 'Upper subscapular nerve',
  'nerve.inferior_subscapular_nerve': 'Lower subscapular nerve',
  'nerve.medial_brachial_cutaneous_nerve': 'Medial cutaneous nerve of arm',
  'nerve.medial_antebrachial_cutaneous_nerve': 'Medial cutaneous nerve of forearm',
  'nerve.ilio_inguinal_nerve': 'Ilioinguinal nerve',
  'nerve.lateral_femoral_cutaneous_nerve': 'Lateral cutaneous nerve of thigh',
  'nerve.posterior_femoral_cutaneous_nerve': 'Posterior cutaneous nerve of thigh',
  'nerve.nerve_to_piriformis_muscle': 'Nerve to piriformis',
  'nerve.nerve_to_quadratus_femoris_muscle': 'Nerve to quadratus femoris',
  'nerve.right_vagus_nerve': 'Vagus nerve',
  'nerve.left_vagus_nerve': 'Vagus nerve',
  'nerve.anterior_division_of_mandibular_nerve': 'Mandibular nerve',
  'nerve.posterior_division_of_mandibular_nerve': 'Mandibular nerve',
  'nerve.nerve_to_mylohyoid_muscle': 'Nerve to the mylohyoid',
  'nerve.anterior_root_of_spinal_nerve': 'Ventral root of spinal nerve',
  'nerve.posterior_root_of_spinal_nerve': 'Dorsal root of spinal nerve',
  'cns.spinal_cord': 'Spinal cord'
}

const STOP = new Set(['the', 'of', 'and', 'or', 'a', 'an', 'to', 'its', 'via', 'in', 'from', 'artery', 'arteries', 'vein', 'veins', 'nerve', 'nerves', 'branch', 'branches', 'right', 'left', 'part', 'mainly', 'usually', 'sometimes', 'both'])
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/oe/g, 'e')
    .replace(/ae/g, 'e')
    .replace(/brachiocephalic artery/g, 'brachiocephalic trunk')
    .replace(/cn v\b|trigeminal/g, 'trigeminal')
    .replace(/cn iii\b|oculomotor/g, 'oculomotor')
const tokens = (s: string) => new Set(norm(s).split(/[^a-z0-9]+/).filter((t) => t.length > 2 && !STOP.has(t)))
const share = (a: string, b: string) => [...tokens(a)].some((t) => tokens(b).has(t))

/** The first {{Infobox ...}} block, with [[link|label]] pipes removed so '|' only separates fields. */
function infobox(wt: string): string | null {
  const i = wt.search(/\{\{\s*Infobox (artery|vein|nerve|anatomy|brain)/i)
  if (i < 0) return null
  let depth = 0
  let j = i
  for (; j < wt.length - 1; j++) {
    if (wt[j] === '{' && wt[j + 1] === '{') {
      depth++
      j++
    } else if (wt[j] === '}' && wt[j + 1] === '}') {
      depth--
      j++
      if (depth === 0) break
    }
  }
  return wt
    .slice(i, j + 1)
    .replace(/<ref[\s\S]*?(<\/ref>|\/>)/g, '')
    .replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g, '[[$2]]')
}

/** Field value (case-insensitive name); works for one-line and multi-line infoboxes. */
function boxField(box: string, name: string): string | null {
  const m = box.match(new RegExp(`\\|\\s*${name}\\s*=([^|]*?)(?=\\||\\}\\}$)`, 'i'))
  const v = m ? clean(m[1]) : ''
  return v || null
}

/** infobox field(s) to compare, per system */
function compare(system: string, box: string): { ours: keyof (typeof STRUCTURE_FACTS)[string]; fields: string[] } | null {
  if (system === 'artery') return { ours: 'from', fields: ['branchfrom', 'source'] }
  if (system === 'vein') return { ours: 'from', fields: ['drainsto'] }
  if (system === 'nerve') return { ours: 'from', fields: ['branchfrom', 'from'] }
  if (boxField(box, 'artery')) return { ours: 'supply', fields: ['artery'] }
  return null
}

async function main() {
  const ids = Object.keys(STRUCTURE_FACTS)
  const titleOf = (id: string) => TITLE[id] ?? manifest.structures[id]?.name ?? id
  const pages = await fetchPages([...new Set(ids.map(titleOf))])
  const result: Record<string, { status: string; field?: string; ours?: string; wiki?: string | null }> = {}
  const rows = ['| Structure | Result | Ours | Wikipedia |', '|---|---|---|---|']
  const summary: Record<string, number> = {}
  for (const id of ids) {
    const s = manifest.structures[id]
    const wt = pages.get(titleOf(id))
    const box = wt ? infobox(wt) : null
    let r: (typeof result)[string]
    if (!box) r = { status: 'NO SOURCE' }
    else {
      const c = compare(s.system, box)
      const ours = c ? STRUCTURE_FACTS[id][c.ours] : undefined
      const wiki = c ? c.fields.map((f) => boxField(box, f)).find((x) => x) ?? null : null
      if (!c || !ours) r = { status: 'NO FIELD' }
      else if (!wiki) r = { status: 'NO FIELD', field: String(c.ours), ours }
      else r = { status: share(ours, wiki) ? 'AGREE' : 'MISMATCH', field: String(c.ours), ours, wiki }
    }
    result[id] = r
    summary[r.status] = (summary[r.status] ?? 0) + 1
    rows.push(`| ${s?.name ?? id} | ${r.status} | ${r.ours ?? '—'} | ${r.wiki ?? '—'} |`)
  }
  fs.mkdirSync(path.join(__dirname, 'out'), { recursive: true })
  fs.writeFileSync(path.join(__dirname, 'out', 'structure-crosscheck.json'), JSON.stringify(result, null, 1))
  fs.writeFileSync(
    path.join(__dirname, 'out', 'structure-crosscheck.md'),
    `# Organ / vessel / nerve facts vs Wikipedia infoboxes\n\n${Object.entries(summary).map(([k, v]) => `${k}: ${v}`).join(' · ')}\n\n${rows.join('\n')}\n`
  )
  console.log(summary)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
