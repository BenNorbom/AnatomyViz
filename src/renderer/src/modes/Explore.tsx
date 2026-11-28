import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CURRICULUM } from '@shared/curriculum'
import { Viewer, type StyleFn, type ViewerHandle } from '../viewer/Viewer'
import { MESHES, STRUCTURES, STRUCTURE_LIST, meshesOf, sourceNote } from '../data/catalog'
import { useApp } from '../state/store'
import { FactsCard } from '../ui/FactsCard'

export function Explore() {
  const viewer = useRef<ViewerHandle>(null)
  const [showBones, setShowBones] = useState(true)
  const [showMuscles, setShowMuscles] = useState(true)
  const [xray, setXray] = useState(false)
  const [hidden, setHidden] = useState<Set<string>>(new Set())
  const [isolated, setIsolated] = useState<Set<string> | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [unit, setUnit] = useState<string>('all')
  const notes = useApp((s) => s.progress.notes)
  const setNote = useApp((s) => s.setNote)

  const unitIds = useMemo(() => {
    if (unit === 'all') return null
    const u = CURRICULUM.find((x) => x.id === unit)!
    return new Set(u.lessons.flatMap((l) => l.structures))
  }, [unit])

  const styleFn: StyleFn = useCallback(
    (file, info) => {
      const sid = info.structureId
      if (hidden.has(sid)) return 'hidden'
      if (isolated && !isolated.has(sid)) return 'hidden'
      if (info.system === 'bone' && !showBones) return 'hidden'
      if (info.system === 'muscle' && !showMuscles) return 'hidden'
      if (sid === selected) return 'select'
      if (unitIds && !unitIds.has(sid)) return info.system === 'bone' ? 'dim' : 'ghost'
      if (xray && info.system === 'muscle') return 'ghost'
      return 'normal'
    },
    [hidden, isolated, showBones, showMuscles, selected, unitIds, xray]
  )
  const styleKey = [hidden.size, isolated?.size ?? -1, showBones, showMuscles, selected, unit, xray].join('|')

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = unitIds ? STRUCTURE_LIST.filter((s) => unitIds.has(s.id)) : STRUCTURE_LIST
    return q ? list.filter((s) => s.name.toLowerCase().includes(q) || s.synonyms.some((x) => x.toLowerCase().includes(q))) : list
  }, [query, unitIds])

  const select = (id: string | null, fly = false) => {
    setSelected(id)
    if (id && fly) viewer.current?.focus(meshesOf(id, 'right').length ? meshesOf(id, 'right') : meshesOf(id), 'anterior', true, 2.4)
  }
  const s = selected ? STRUCTURES[selected] : null

  return (
    <div className="workspace">
      <div className="side">
        <h2>Explore</h2>
        <div className="row">
          <button className={showBones ? 'active' : ''} onClick={() => setShowBones(!showBones)}>
            Bones
          </button>
          <button className={showMuscles ? 'active' : ''} onClick={() => setShowMuscles(!showMuscles)}>
            Muscles
          </button>
          <button className={xray ? 'active' : ''} onClick={() => setXray(!xray)} title="See-through muscles">
            X-ray
          </button>
        </div>
        <select value={unit} onChange={(e) => setUnit(e.target.value)}>
          <option value="all">All regions</option>
          {CURRICULUM.map((u) => (
            <option key={u.id} value={u.id}>
              {u.title}
            </option>
          ))}
        </select>
        <input placeholder="Search structures…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <StructureList results={results} selected={selected} onSelect={(id) => select(id, true)} />
        {s && (
          <div className="card col">
            <h3 style={{ margin: 0 }}>{s.name}</h3>
            <div className="muted small">
              {s.system === 'bone' ? 'Bone' : 'Muscle'} · FMA {s.concepts.join(', ')}
            </div>
            {s.parts.length > 0 && <div className="small">Parts in this model: {s.parts.join(', ')}</div>}
            {s.synonyms.length > 0 && <div className="small muted">Also called: {s.synonyms.join(', ')}</div>}
            {sourceNote(s) && <div className="small muted">{sourceNote(s)}</div>}
            <FactsCard id={s.id} />
            <div className="row">
              <button onClick={() => setHidden(new Set([...hidden, s.id]))}>Hide</button>
              <button onClick={() => setIsolated(new Set([s.id, ...STRUCTURE_LIST.filter((x) => x.system === 'bone').map((x) => x.id)]))}>Isolate</button>
              <button onClick={() => select(s.id, true)}>Focus</button>
            </div>
            <textarea rows={3} placeholder="My notes…" value={notes[s.id] ?? ''} onChange={(e) => setNote(s.id, e.target.value)} />
            <button
              className="ghost small"
              onClick={() =>
                window.anatomy?.reportError(
                  `Accuracy: ${s.name}`,
                  `Structure: ${s.name} (${s.id})\nFMA: ${s.concepts.join(', ')}\n\nWhat looks wrong:\n`
                )
              }
            >
              ⚑ Report an error
            </button>
          </div>
        )}
      </div>
      <div className="stage">
        <Viewer ref={viewer} styleFn={styleFn} styleKey={styleKey} onPick={(f) => select(f ? MESHES[f].structureId : null)} onHover={emitHover} />
        <div className="toolbar">
          <button onClick={() => viewer.current?.reset()}>Reset view</button>
          <button
            disabled={!hidden.size && !isolated}
            onClick={() => {
              setHidden(new Set())
              setIsolated(null)
            }}
          >
            Show all {hidden.size ? `(${hidden.size} hidden)` : ''}
          </button>
          <span className="tag">Click a structure to identify it · click "Hide" to peel layers</span>
        </div>
        <HoverLabel />
      </div>
    </div>
  )
}

// --- hover label lives in its own tiny component so hovering never re-renders the page ---
let hoverListener: ((f: string | null) => void) | null = null
const emitHover = (f: string | null) => hoverListener?.(f)
function HoverLabel() {
  const [file, setFile] = useState<string | null>(null)
  useEffect(() => {
    hoverListener = setFile
    return () => {
      hoverListener = null
    }
  }, [])
  const name = file ? STRUCTURES[MESHES[file]?.structureId]?.name : null
  return name ? <div className="hoverlabel">{name}</div> : null
}

const StructureList = memo(function StructureList({
  results,
  selected,
  onSelect
}: {
  results: { id: string; name: string; system: string }[]
  selected: string | null
  onSelect(id: string): void
}) {
  return (
    <div className="list" style={{ flex: 1, overflowY: 'auto', minHeight: 120 }}>
      {results.map((r) => (
        <button key={r.id} className={selected === r.id ? 'sel' : ''} onClick={() => onSelect(r.id)}>
          {r.name} <span className="muted small">{r.system}</span>
        </button>
      ))}
    </div>
  )
})
