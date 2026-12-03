import { create } from 'zustand'
import { emptyProgress, type ProgressData, type Skill } from '@shared/progress'
import { applyAnswer } from '../learning/scheduler'

export type Mode = 'home' | 'explore' | 'lessons' | 'practice' | 'settings'

interface AppState {
  loaded: boolean
  progress: ProgressData
  readOnly: boolean
  warning?: string
  mode: Mode
  setMode(m: Mode): void
  load(): Promise<void>
  answer(structureId: string, skill: Skill, correct: boolean, ms: number, spelling?: boolean): void
  completeLesson(lessonId: string, score: number): void
  setNote(structureId: string, note: string): void
  update(fn: (p: ProgressData) => ProgressData): void
  /** Replace progress with a merged copy from sync (saved locally, does not count as a local change). */
  applySynced(p: ProgressData): void
}

let saveTimer: ReturnType<typeof setTimeout> | null = null
function scheduleSave(get: () => AppState) {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    saveTimer = null
    const s = get()
    if (!s.readOnly) window.anatomy?.saveProgress(s.progress)
  }, 800)
}

export const useApp = create<AppState>((set, get) => ({
  loaded: false,
  progress: emptyProgress(),
  readOnly: false,
  mode: 'home',
  setMode: (mode) => set({ mode }),
  async load() {
    if (!window.anatomy) {
      set({ loaded: true, warning: 'Running outside the desktop app: progress will not be saved.' })
      return
    }
    const r = await window.anatomy.loadProgress()
    set({ loaded: true, progress: r.data, readOnly: r.readOnly, warning: r.warning })
  },
  answer(structureId, skill, correct, ms, spelling) {
    set((s) => ({ progress: applyAnswer(s.progress, structureId, skill, correct, ms, spelling) }))
    scheduleSave(get)
  },
  completeLesson(lessonId, score) {
    set((s) => {
      const prev = s.progress.lessons[lessonId]
      return {
        progress: {
          ...s.progress,
          lessons: {
            ...s.progress.lessons,
            [lessonId]: {
              completedAt: new Date().toISOString(),
              bestScore: Math.max(prev?.bestScore ?? 0, score),
              attempts: (prev?.attempts ?? 0) + 1
            }
          }
        }
      }
    })
    scheduleSave(get)
  },
  setNote(structureId, note) {
    set((s) => ({ progress: { ...s.progress, notes: { ...s.progress.notes, [structureId]: note } } }))
    scheduleSave(get)
  },
  update(fn) {
    set((s) => ({ progress: fn(s.progress) }))
    scheduleSave(get)
  },
  applySynced(p) {
    if (get().readOnly) return
    set({ progress: p })
    scheduleSave(get)
  }
}))

/** Synchronously write any pending progress to disk (used before installing an update). */
export function flushProgress() {
  const s = useApp.getState()
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = null
  if (!s.readOnly && window.anatomy) window.anatomy.saveProgressSync(s.progress)
}

// Flush synchronously when the window closes so no answer is lost.
window.addEventListener('beforeunload', () => {
  const s = useApp.getState()
  if (saveTimer && !s.readOnly && window.anatomy) {
    clearTimeout(saveTimer)
    window.anatomy.saveProgressSync(s.progress)
  }
})
