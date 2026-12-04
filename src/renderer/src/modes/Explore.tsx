import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CURRICULUM } from '@shared/curriculum'
import { Viewer, type StyleFn, type ViewerHandle } from '../viewer/Viewer'
import { MESHES, STRUCTURES, STRUCTURE_LIST, fmaIds, meshesOf, sourceNote } from '../data/catalog'
import { useApp } from '../state/store'
import { NOT_MODELLED, SYSTEMS, SYSTEM_BY_ID, type System } from '@shared/systems'
import { FactsCard } from '../ui/FactsCard'
import { WordOrigins } from '../ui/WordOrigins'

export function Explore() {
  const viewer = useRef<ViewerHandle>(null)
  const [shown, setShown] = useState<Set<System>>(() => new Set(SYSTEMS.filter((x) => x.defaultVisible).map((x) => x.id)))
  const toggle = (sys: System, on = !shown.has(sys)) => {
    const n = new Set(shown)
    if (on) n.add(sys)
    else n.delete(sys)
    setShown(n)
  }
  const [xray, setXray] = useState(false)
  const [hidden, setHidden] = useState<Set<string>>(new Set())
  const [isolated, setIsolated] = useState<Set<string> | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [seeThrough, setSeeThrough] = useState(false) // selected structure hidden from every view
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
      if (!shown.has(info.system) && sid !== selected) return 'hidden'
      if (sid === selected) return 'select'
      if (seeThrough) return 'ghost'
      if (unitIds && !unitIds.has(sid)) return info.system === 'bone' ? 'dim' : 'ghost'
      if (xray && SYSTEM_BY_ID[info.system].xrayGhost) return 'ghost'
      return 'normal'
    },
    [hidden, isolated, shown, selected, unitIds, xray, seeThrough]
  )
  const shownKey = [...shown].sort().join(',')
  const styleKey = [hidden.size, isolated?.size ?? -1, shownKey, selected, unit, xray, seeThrough].join('|')
  // load every system that has been shown (or holds the selected structure)
  const systems = useMemo(() => [...new Set([...shown, ...(selected ? [STRUCTURES[selected].system] : [])])], [shownKey, selected]) // eslint-disable-line react-hooks/exhaustive-deps
  const deepShown = [...shown].some((x) => x !== 'bone' && x !== 'muscle')

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = unitIds ? STRUCTURE_LIST.filter((s) => unitIds.has(s.id)) : STRUCTURE_LIST
    return q ? list.filter((s) => s.name.toLowerCase().includes(q) || s.synonyms.some((x) => x.toLowerCase().includes(q))) : list
  }, [query, unitIds])

  const flight = useRef(0)
  const select = (id: string | null, fly = false) => {
    setSelected(id)
    setSeeThrough(false)
    if (!id || !fly) return
    if (!shown.has(STRUCTURES[id].system)) toggle(STRUCTURES[id].system, true)
    const files = meshesOf(id, 'right').length ? meshesOf(id, 'right') : meshesOf(id)
    const token = ++flight.current
    const run = async () => {
      const v = viewer.current
      if (!v) return
      // wait for its bundle and the new styling, then fly to a view where it is actually visible;
      // a structure no standard view can see (e.g. cerebellum inside the skull) gets everything else see-through
      await v.whenReady()
      await new Promise((r) => setTimeout(r, 60))
      if (token !== flight.current) return
      const best = v.mostExposedView(files, 2.4)
      const enclosed = best.exposed < 0.15
      if (enclosed) setSeeThrough(true)
      await v.focus(files, enclosed ? 'anterior' : best.view, true, 2.4)
    }
    run()
  }
  const s = selected ? STRUCTURES[selected] : null

  return (
    <div className="workspace">
      <div className="side">
        <h2>Explore</h2>
        <div className="row" style={{ flexWrap: 'wrap', gap: 4 }}>
          {SYSTEMS.map((x) => (
            <button key={x.id} className={'small ' + (shown.has(x.id) ? 'active' : '')} onClick={() => toggle(x.id)} title={'Show/hide ' + x.label.toLowerCase()}>
              <span className="swatch" style={{ background: x.color }} /> {x.label}
            </button>
          ))}
          <button className={'small ' + (xray ? 'active' : '')} onClick={() => setXray(!xray)} title="See-through muscles">
            X-ray
          </button>
        </div>
        {deepShown && shown.has('muscle') && !xray && <div className="small muted">Tip: turn on X-ray (or hide muscles) to see the deeper systems.</div>}
        {seeThrough && s && <div className="small muted">{s.name} is enclosed by other structures, so everything else is shown see-through.</div>}
        {NOT_MODELLED.filter((n) => shown.has(n.system)).map((n) => (
          <div key={n.system} className="small muted" title={n.names.join(', ')}>
            Not yet modelled: {n.names.slice(0, 6).join(', ')}{n.names.length > 6 ? '…' : ''}. {n.note}
          </div>
        ))}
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
              {SYSTEM_BY_ID[s.system].singular}
              {fmaIds(s).length > 0 && ` · FMA ${fmaIds(s).join(', ')}`}
            </div>
            {s.parts.length > 0 && <div className="small">Parts in this model: {s.parts.join(', ')}</div>}
            {s.synonyms.length > 0 && <div className="small muted">Also called: {s.synonyms.join(', ')}</div>}
            {sourceNote(s) && <div className="small muted">{sourceNote(s)}</div>}
            <FactsCard id={s.id} />
            <WordOrigins name={s.name} />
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
                  `Structure: ${s.name} (${s.id})\nSource: ${s.source.join(', ')}\nFMA: ${fmaIds(s).join(', ') || 'none'}\n\nWhat looks wrong:\n`
                )
              }
            >
              ⚑ Report an error
            </button>
          </div>
        )}
      </div>
      <div className="stage">
        <Viewer ref={viewer} systems={systems} styleFn={styleFn} styleKey={styleKey} onPick={(f) => select(f ? MESHES[f].structureId : null)} onHover={emitHover} />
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
    // a short result list takes only its own height (a fixed minimum left an empty band above the card)
    <div className="list" style={results.length > 4 ? { flex: 1, overflowY: 'auto', minHeight: 120 } : { flex: 'none' }}>
      {results.map((r) => (
        <button key={r.id} className={selected === r.id ? 'sel' : ''} onClick={() => onSelect(r.id)}>
          {r.name} <span className="muted small">{SYSTEM_BY_ID[r.system as System]?.singular.toLowerCase() ?? r.system}</span>
        </button>
      ))}
    </div>
  )
})
