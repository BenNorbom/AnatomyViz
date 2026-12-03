// Combines two copies of the user's progress (e.g. the phone's and the PC's) without losing study done on either.
//  - items: per structure/skill, keep the copy reviewed most recently (its FSRS card already reflects every
//    earlier review on that device); ties go to the copy with more answers.
//  - lessons: a lesson completed on either device stays completed, with the best score and most attempts.
//  - activity (streak days): per day, the larger count. Only used to tell whether a day had study.
//  - notes: union; if both have a different note for a structure, the copy saved more recently wins.
//  - settings: whichever copy changed its settings last.
import type { ItemProgress, LessonProgress, ProgressData } from './progress'

const t = (iso?: string) => (iso ? Date.parse(iso) || 0 : 0)

function newerItem(a: ItemProgress, b: ItemProgress): ItemProgress {
  const ta = t(a.lastSeen)
  const tb = t(b.lastSeen)
  if (ta !== tb) return ta > tb ? a : b
  return b.seen > a.seen ? b : a
}

function mergeLesson(a: LessonProgress, b: LessonProgress): LessonProgress {
  return {
    completedAt: t(a.completedAt) >= t(b.completedAt) ? a.completedAt : b.completedAt,
    bestScore: Math.max(a.bestScore, b.bestScore),
    attempts: Math.max(a.attempts, b.attempts)
  }
}

function mergeRecords<T>(a: Record<string, T>, b: Record<string, T>, pick: (x: T, y: T) => T): Record<string, T> {
  const out: Record<string, T> = { ...a }
  for (const [k, v] of Object.entries(b)) out[k] = k in out ? pick(out[k], v) : v
  return out
}

/** Merge `local` with `remote`. Both must already be the same schema version. */
export function mergeProgress(local: ProgressData, remote: ProgressData): ProgressData {
  const localNewer = t(local.updatedAt) >= t(remote.updatedAt)
  const settingsFromLocal = t(local.settingsUpdatedAt) >= t(remote.settingsUpdatedAt)
  const settingsSrc = settingsFromLocal ? local : remote
  const out: ProgressData = {
    ...remote,
    ...local,
    schemaVersion: Math.max(local.schemaVersion, remote.schemaVersion),
    createdAt: !t(remote.createdAt) || (t(local.createdAt) && t(local.createdAt) <= t(remote.createdAt)) ? local.createdAt : remote.createdAt,
    updatedAt: localNewer ? local.updatedAt : remote.updatedAt,
    settings: { ...(settingsFromLocal ? remote : local).settings, ...settingsSrc.settings },
    items: mergeRecords(local.items ?? {}, remote.items ?? {}, newerItem),
    lessons: mergeRecords(local.lessons ?? {}, remote.lessons ?? {}, mergeLesson),
    notes: localNewer ? { ...remote.notes, ...local.notes } : { ...local.notes, ...remote.notes },
    activity: mergeRecords(local.activity ?? {}, remote.activity ?? {}, Math.max)
  }
  const sua = settingsSrc.settingsUpdatedAt
  if (sua) out.settingsUpdatedAt = sua
  else delete out.settingsUpdatedAt
  return out
}

/** Stable JSON (sorted keys) so two copies with the same content compare equal. */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_k, v) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v
  )
}

/** True when two copies hold the same progress (ignores the save timestamp, which changes on every save). */
export function sameProgress(a: ProgressData, b: ProgressData): boolean {
  return canonicalJson({ ...a, updatedAt: '' }) === canonicalJson({ ...b, updatedAt: '' })
}
