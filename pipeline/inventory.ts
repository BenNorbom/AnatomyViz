// Inventory of BodyParts3D content beyond bones/muscles (planning + coverage audit).
//   npx tsx pipeline/inventory.ts
// Writes pipeline/out/inventory.md. Read-only with respect to the app: it never changes the build.
import fs from 'node:fs'
import path from 'node:path'
import { Ontology, CACHE } from './bp3d'
import { EXCLUDED_KEYWORDS, EXCLUDED_ROOT_NAMES } from './catalog'

const o = new Ontology('isa')
const headers = fs
  .readFileSync(path.join(CACHE, 'headers.tsv'), 'utf8')
  .trim()
  .split(/\r?\n/)
  .map((l) => l.split('\t'))
  .filter((r) => r[1] && r[2])

/** Candidate top-level groupings, checked in order. Names are FMA concept names (resolved by name). */
const PROBES: [label: string, roots: string[]][] = [
  ['excluded', EXCLUDED_ROOT_NAMES],
  ['bone', ['bone organ', 'zone of bone organ']],
  ['muscle', ['muscle organ', 'zone of muscle organ', 'head of muscle organ']],
  ['artery', ['artery']],
  ['vein', ['vein']],
  ['nerve', ['nerve', 'cranial nerve']],
  ['connective', ['intervertebral disk', 'cartilage organ', 'ligament organ']],
  ['tooth', ['tooth']],
  ['organ', ['organ', 'cardinal organ part', 'organ component']]
]

const resolved = PROBES.map(([label, roots]) => ({
  label,
  roots: roots.map((n) => ({ n, id: o.byName.get(n) })).filter((r) => r.id) as { n: string; id: string }[]
}))

const byLabel = new Map<string, { fj: string; concept: string; name: string; kw: boolean }[]>()
for (const [fj, concept, name] of headers) {
  let label = 'unmatched'
  if (o.name.has(concept)) {
    for (const p of resolved) {
      if (p.roots.some((r) => o.isUnder(concept, r.id))) {
        label = p.label
        break
      }
    }
  }
  if (!byLabel.has(label)) byLabel.set(label, [])
  byLabel.get(label)!.push({ fj, concept, name, kw: EXCLUDED_KEYWORDS.test(name) })
}

// For non-bone/muscle groups, a histogram by the nearest "interesting" ancestor helps pick group roots.
function parentName(c: string): string {
  const ps = o.parents.get(c) ?? []
  return ps.map((p) => o.name.get(p) ?? p).join(' | ')
}

const out: string[] = ['# BodyParts3D 4.0 inventory', '', `Generated ${new Date().toISOString()}`, '']
out.push('| group | meshes | keyword-excluded |', '|---|---|---|')
for (const [label, rows] of byLabel) out.push(`| ${label} | ${rows.length} | ${rows.filter((r) => r.kw).length} |`)
for (const [label, rows] of byLabel) {
  if (label === 'bone' || label === 'muscle') continue
  out.push('', `## ${label} (${rows.length})`, '')
  const names = new Map<string, number>()
  for (const r of rows) {
    const key = `${r.name}  ←  ${parentName(r.concept)}${r.kw ? '  [KEYWORD-EXCLUDED]' : ''}`
    names.set(key, (names.get(key) ?? 0) + 1)
  }
  for (const [k, n] of [...names].sort((a, b) => a[0].localeCompare(b[0]))) out.push(`- ${k}${n > 1 ? ` ×${n}` : ''}`)
}

// BP3D 3.0: names of whole structures available (not just gap-fill whitelist)
const v3Names = fs
  .readFileSync(path.join(CACHE, 'v3', 'parts_list_e.txt'), 'utf8')
  .split(/\r?\n/)
  .slice(1)
  .map((l) => l.split('\t'))
  .filter((r) => r[0] && r[1])
const v3Dir = path.join(CACHE, 'v3', 'obj', 'BodyParts3D_3.0_obj_99')
const v3Have = new Set(fs.existsSync(v3Dir) ? fs.readdirSync(v3Dir).map((f) => f.replace('.obj', '')) : [])
out.push('', '## BP3D 3.0 meshes (FMA-id files)', '')
for (const [id, en] of v3Names) if (v3Have.has(id.replace(/"/g, ''))) out.push(`- ${id.replace(/"/g, '')} ${en}`)

fs.mkdirSync(path.join(__dirname, 'out'), { recursive: true })
fs.writeFileSync(path.join(__dirname, 'out', 'inventory.md'), out.join('\n') + '\n')
console.log(out.slice(0, 20).join('\n'))
