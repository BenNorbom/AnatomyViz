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

export function countDue(p: ProgressData, now = new Date()) {
  return Object.values(p.items).filter((it) => new Date(it.card.due) <= now).length
}

export function Practice() {
  const progress = useApp((s) => s.progress)
  const [session, setSession] = useState<{ title: string; pool: string[]; view: View; questions: Question[] } | null>(null)
  const [result, setResult] = useState<DrillResult | null>(null)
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
