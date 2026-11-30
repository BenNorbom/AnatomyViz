import { useMemo, useState } from 'react'
import { CURRICULUM, type View } from '@shared/curriculum'
import type { ProgressData } from '@shared/progress'
import { STRUCTURES, sidesOf } from '../data/catalog'
import { useApp } from '../state/store'
import { Drill, buildQuestions, type DrillResult, type Question } from './Drill'
import { mastery } from '../learning/scheduler'

/** Due items first (most overdue first), then weakest structures from completed lessons. */
export function dueQuestions(p: ProgressData, max = 20, now = new Date()): Question[] {
  const due = Object.entries(p.items)
    .filter(([, it]) => new Date(it.card.due) <= now)
    .sort((a, b) => +new Date(a[1].card.due) - +new Date(b[1].card.due))
  const qs: Question[] = []
  for (const [key] of due) {
    if (qs.length >= max) break
    const [id, skill] = key.split(':')
    if (!STRUCTURES[id]) continue
    const sides = sidesOf(id)
    const side = sides[Math.floor(Math.random() * sides.length)]
    qs.push(skill === 'locate' ? { type: 'find', id } : skill === 'facts' ? { type: 'nerve', id, side } : { type: 'name', id, side })
  }
  return qs
}

interface Stage {
  title: string
  pool: string[]
  view: View
  questions: Question[]
}

/** Every structure the learner has met: those in completed lessons plus anything they have answered questions on. */
export function learnedIds(p: ProgressData): string[] {
  const ids = new Set<string>()
  for (const l of CURRICULUM.flatMap((u) => u.lessons)) if (p.lessons[l.id]) l.structures.forEach((id) => ids.add(id))
  for (const key of Object.keys(p.items)) ids.add(key.split(':')[0])
  return [...ids].filter((id) => STRUCTURES[id])
}

/**
 * Comprehensive review: one stage per region (unit), regions in random order, questions within a region in random
 * order — never the order the material was taught. `weakest` limits it to the N least-mastered structures.
 */
export function comprehensiveStages(p: ProgressData, weakest?: number): Stage[] {
  let ids = learnedIds(p)
  if (weakest && ids.length > weakest) ids = ids.slice().sort((a, b) => mastery(p, a) - mastery(p, b)).slice(0, weakest)
  const left = new Set(ids)
  const stages: Stage[] = []
  for (const u of CURRICULUM) {
    const pool = [...new Set(u.lessons.flatMap((l) => l.structures))].filter((id) => left.has(id))
    pool.forEach((id) => left.delete(id))
    if (!pool.length) continue
    // a lesson that mixes systems (e.g. vessels) keeps its own camera view; use the first lesson that contributed
    const view = (u.lessons.find((l) => l.structures.some((id) => pool.includes(id))) ?? u.lessons[0]).view
    stages.push({ title: u.title, pool, view, questions: buildQuestions(pool, { count: pool.length }) })
  }
  // learned structures that belong to no curriculum unit (should not happen) go in a last stage
  if (left.size) {
    const pool = [...left]
    stages.push({ title: 'Other structures', pool, view: 'anterior', questions: buildQuestions(pool, { count: pool.length }) })
  }
  for (let i = stages.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[stages[i], stages[j]] = [stages[j], stages[i]]
  }
  return stages
}

export function countDue(p: ProgressData, now = new Date()) {
  return Object.values(p.items).filter((it) => new Date(it.card.due) <= now).length
}

export function Practice() {
  const progress = useApp((s) => s.progress)
  const [session, setSession] = useState<{ title: string; pool: string[]; view: View; questions: Question[] } | null>(null)
  const [result, setResult] = useState<DrillResult | null>(null)
  const [multi, setMulti] = useState<{ stages: Stage[]; idx: number; acc: DrillResult } | null>(null)
  const due = countDue(progress)
  const completedLessons = CURRICULUM.flatMap((u) => u.lessons).filter((l) => progress.lessons[l.id])

  const startDaily = () => {
    const qs = dueQuestions(progress, 20)
    // top up with weakest structures from completed lessons
    if (qs.length < 12) {
      const pool = [...new Set(completedLessons.flatMap((l) => l.structures))].filter((id) => STRUCTURES[id])
      const weakest = pool.sort((a, b) => mastery(progress, a) - mastery(progress, b)).slice(0, 12 - qs.length)
      qs.push(...buildQuestions(weakest, { count: weakest.length, pins: false }))
    }
    const pool = [...new Set(qs.flatMap((q) => (q.type === 'pins' ? q.items.map((i) => i.id) : [q.id])))]
    setSession({ title: 'Daily review', pool, view: 'anterior', questions: qs })
  }

  const units = useMemo(() => CURRICULUM, [])
  const learnedCount = learnedIds(progress).length
  if (multi) {
    const st = multi.stages[multi.idx]
    return (
      <Drill
        key={multi.idx}
        title={`Comprehensive review · ${st.title} (${multi.idx + 1}/${multi.stages.length})`}
        pool={st.pool}
        view={st.view}
        questions={st.questions}
        onExit={() => setMulti(null)}
        onDone={(r) => {
          const acc = { correct: multi.acc.correct + r.correct, total: multi.acc.total + r.total }
          if (multi.idx + 1 < multi.stages.length) setMulti({ ...multi, idx: multi.idx + 1, acc })
          else {
            setResult(acc)
            setMulti(null)
          }
        }}
      />
    )
  }
  if (session)
    return (
      <Drill
        title={session.title}
        pool={session.pool}
        view={session.view}
        questions={session.questions}
        onExit={() => setSession(null)}
        onDone={(r) => {
          setResult(r)
          setSession(null)
        }}
      />
    )

  return (
    <div className="page">
      <h1>Practice</h1>
      {result && (
        <div className="card" style={{ maxWidth: 520, marginBottom: 16 }}>
          Last session: <b>{result.correct}</b> / {result.total} correct ({Math.round((100 * result.correct) / Math.max(1, result.total))}%)
        </div>
      )}
      <div className="card col" style={{ maxWidth: 640 }}>
        <h2>Daily review</h2>
        <p className="muted">
          Spaced repetition picks what you are about to forget. {due} item{due === 1 ? '' : 's'} due now
          {completedLessons.length === 0 ? ' — complete a lesson first to fill your review queue.' : '.'}
        </p>
        <div>
          <button className="primary" disabled={completedLessons.length === 0 && due === 0} onClick={startDaily}>
            Start daily review
          </button>
        </div>
      </div>
      <div className="card col" style={{ maxWidth: 640, marginTop: 12 }}>
        <h2>Comprehensive review</h2>
        <p className="muted">
          Everything you have learned so far ({learnedCount} structure{learnedCount === 1 ? '' : 's'}), region by region. Regions and questions come in a random order, not the order you learned them.
        </p>
        <div className="row">
          <button className="primary" disabled={learnedCount === 0} onClick={() => setMulti({ stages: comprehensiveStages(progress), idx: 0, acc: { correct: 0, total: 0 } })}>
            Review everything
          </button>
          <button disabled={learnedCount === 0} onClick={() => setMulti({ stages: comprehensiveStages(progress, 40), idx: 0, acc: { correct: 0, total: 0 } })}>
            Weakest 40
          </button>
        </div>
      </div>
      <h2 style={{ marginTop: 24 }}>Drill a region</h2>
      <p className="muted">Mixed find-it / name-it / pin-labeling over a whole lesson or unit.</p>
      {units.map((u) => (
        <div key={u.id} className="card col" style={{ marginBottom: 12 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h3 style={{ margin: 0 }}>{u.title}</h3>
            <button
              onClick={() => {
                const pool = [...new Set(u.lessons.flatMap((l) => l.structures))].filter((id) => STRUCTURES[id])
                setSession({ title: u.title, pool, view: u.lessons[0].view, questions: buildQuestions(pool, { count: 20 }) })
              }}
            >
              Whole unit (20 questions)
            </button>
          </div>
          <div className="row">
            {u.lessons.map((l) => (
              <button
                key={l.id}
                className="small"
                onClick={() => {
                  const pool = l.structures.filter((id) => STRUCTURES[id])
                  setSession({ title: l.title, pool, view: l.view, questions: buildQuestions(pool, { count: Math.min(16, pool.length * 2) }) })
                }}
              >
                {l.title}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
