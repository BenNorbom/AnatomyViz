import { CURRICULUM, lessonRecord } from '@shared/curriculum'
import { useApp } from '../state/store'
import { mastery, streak } from '../learning/scheduler'
import { countDue } from './Practice'
import { STRUCTURES } from '../data/catalog'

export function Home({ onStartLesson }: { onStartLesson(id: string): void }) {
  const progress = useApp((s) => s.progress)
  const setMode = useApp((s) => s.setMode)
  const lessons = CURRICULUM.flatMap((u) => u.lessons)
  const done = lessons.filter((l) => lessonRecord(progress.lessons, l)).length
  const next = lessons.find((l) => !lessonRecord(progress.lessons, l))
  // Optional goal date (an exam, a course start…) set in Settings: gives a weekly pace to finish by then.
  const goal = progress.settings.medSchoolStart ? new Date(progress.settings.medSchoolStart + 'T00:00:00') : null
  const days = goal && !isNaN(+goal) ? Math.max(0, Math.ceil((+goal - Date.now()) / 86400000)) : null
  const perWeek = days === null ? 0 : Math.ceil((lessons.length - done) / Math.max(1, Math.floor(days / 7)))
  const due = countDue(progress)

  return (
    <div className="page">
      <h1>Welcome back</h1>
      <div className="grid2" style={{ marginTop: 14 }}>
        <div className="card col">
          {days === null ? (
            <>
              <div className="muted small">Your goal</div>
              <h2 style={{ margin: 0 }}>{lessons.length - done} lessons left</h2>
              <div className="muted small">
                Studying for an exam or a course?{' '}
                <a href="#" onClick={(e) => (e.preventDefault(), setMode('settings'))}>
                  Set a goal date
                </a>{' '}
                and you'll see how many lessons a week finish the course in time.
              </div>
            </>
          ) : (
            <>
              <div className="muted small">Goal date</div>
              <h2 style={{ margin: 0 }}>{days} days</h2>
              <div className="muted small">
                {lessons.length - done} lessons left → about {perWeek} per week to finish the whole course in time.
              </div>
            </>
          )}
        </div>
        <div className="card col">
          <div className="muted small">Due for review</div>
          <h2 style={{ margin: 0 }}>{due}</h2>
          <div>
            <button className="primary" disabled={due === 0 && done === 0} onClick={() => setMode('practice')}>
              Review now
            </button>
          </div>
        </div>
        <div className="card col">
          <div className="muted small">Lessons complete</div>
          <h2 style={{ margin: 0 }}>
            {done} / {lessons.length}
          </h2>
          <div className="muted small">Study streak: {streak(progress)} day(s)</div>
        </div>
        <div className="card col">
          <div className="muted small">Up next</div>
          <h3 style={{ margin: 0 }}>{next ? next.title : 'All lessons complete 🎉'}</h3>
          {next && (
            <div>
              <button className="primary" onClick={() => onStartLesson(next.id)}>
                Start lesson
              </button>
            </div>
          )}
        </div>
      </div>
      <h2 style={{ marginTop: 26 }}>Mastery by region</h2>
      <div className="col" style={{ maxWidth: 640 }}>
        {CURRICULUM.map((u) => {
          const ids = [...new Set(u.lessons.flatMap((l) => l.structures))].filter((id) => STRUCTURES[id])
          const m = ids.reduce((a, id) => a + mastery(progress, id), 0) / Math.max(1, ids.length)
          return (
            <div key={u.id}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <span>{u.title}</span>
                <span className="muted small">
                  {Math.round(m * 100)}% · {ids.length} structures
                </span>
              </div>
              <div className="bar">
                <div style={{ width: `${Math.round(m * 100)}%` }} />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
