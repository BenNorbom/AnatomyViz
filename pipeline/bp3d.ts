// BodyParts3D 4.0 ontology index (IS-A tree).
// Source: https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/  (CC BY 4.0)
import fs from 'node:fs'
import path from 'node:path'

export const CACHE = path.join(__dirname, '.cache', 'bp3d')

function rows(file: string): string[][] {
  return fs
    .readFileSync(path.join(CACHE, file), 'utf8')
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((l) => l.split('\t'))
}

export class Ontology {
  name = new Map<string, string>() // FMA id -> English name
  byName = new Map<string, string>() // lowercase name -> FMA id
  elements = new Map<string, Set<string>>() // FMA id -> element file ids (FJ…)
  children = new Map<string, string[]>()
  parents = new Map<string, string[]>()
  /** element file id -> the atomic concept(s) whose ONLY element is that file */
  atomicOf = new Map<string, string[]>()
  private ancMemo = new Map<string, Set<string>>()

  constructor(tree: 'isa' | 'partof' = 'isa') {
    for (const [c, , en] of rows(`${tree}_parts_list_e.txt`)) {
      this.name.set(c, en)
      this.byName.set(en.toLowerCase(), c)
    }
    for (const [c, en, fj] of rows(`${tree}_element_parts.txt`)) {
      if (!this.name.has(c)) {
        this.name.set(c, en)
        this.byName.set(en.toLowerCase(), c)
      }
      if (!this.elements.has(c)) this.elements.set(c, new Set())
      this.elements.get(c)!.add(fj)
    }
    for (const [p, , c] of rows(`${tree}_inclusion_relation_list.txt`)) {
      if (!this.children.has(p)) this.children.set(p, [])
      this.children.get(p)!.push(c)
      if (!this.parents.has(c)) this.parents.set(c, [])
      this.parents.get(c)!.push(p)
    }
    for (const [c, s] of this.elements) {
      if (s.size !== 1) continue
      const fj = [...s][0]
      if (!this.atomicOf.has(fj)) this.atomicOf.set(fj, [])
      this.atomicOf.get(fj)!.push(c)
    }
  }

  id(name: string): string {
    const id = this.byName.get(name.toLowerCase())
    if (!id) throw new Error(`FMA concept not found by name: "${name}"`)
    return id
  }

  ancestors(c: string): Set<string> {
    const m = this.ancMemo.get(c)
    if (m) return m
    const out = new Set<string>()
    for (const p of this.parents.get(c) ?? []) {
      out.add(p)
      for (const a of this.ancestors(p)) out.add(a)
    }
    this.ancMemo.set(c, out)
    return out
  }

  /** All concepts in the subtree rooted at c (inclusive). */
  descendants(c: string): Set<string> {
    const out = new Set<string>([c])
    const stack = [c]
    while (stack.length) {
      const x = stack.pop()!
      for (const ch of this.children.get(x) ?? []) {
        if (!out.has(ch)) {
          out.add(ch)
          stack.push(ch)
        }
      }
    }
    return out
  }

  isUnder(c: string, root: string): boolean {
    return c === root || this.ancestors(c).has(root)
  }
}
