import { createEmptyCard, fsrs, Rating, type Card } from 'ts-fsrs'
import type { ItemProgress, ProgressData, Skill, StoredCard } from '@shared/progress'

const f = fsrs()

export const itemKey = (structureId: string, skill: Skill) => `${structureId}:${skill}`

function toCard(s?: StoredCard): Card {
  if (!s) return createEmptyCard(new Date())
  return {
    ...(s as any),
    due: new Date(s.due),
    last_review: s.last_review ? new Date(s.last_review) : undefined
  } as Card
}

function fromCard(c: Card): StoredCard {
  return {
    due: c.due.toISOString(),
    stability: c.stability,
    difficulty: c.difficulty,
    elapsed_days: (c as any).elapsed_days ?? 0,
    scheduled_days: c.scheduled_days,
    learning_steps: c.learning_steps,
    reps: c.reps,
    lapses: c.lapses,
    state: c.state as number,
    last_review: c.last_review ? c.last_review.toISOString() : undefined
  }
}

/** Automatic grading (no self-rating): wrong -> Again; right but slow/misspelt -> Hard; right -> Good; fast -> Easy */
export function gradeFor(correct: boolean, ms: number, spellingCorrected = false) {
  if (!correct) return Rating.Again
  if (spellingCorrected || ms > 20000) return Rating.Hard
  if (ms < 4000) return Rating.Easy
  return Rating.Good
}

export function applyAnswer(
  p: ProgressData,
  structureId: string,
  skill: Skill,
  correct: boolean,
  ms: number,
  spellingCorrected = false,
  now = new Date()
): ProgressData {
  const key = itemKey(structureId, skill)
  const prev: ItemProgress | undefined = p.items[key]
  const next = f.next(toCard(prev?.card), now, gradeFor(correct, ms, spellingCorrected) as any).card
  const day = now.toISOString().slice(0, 10)
  return {
    ...p,
    items: {
      ...p.items,
      [key]: {
        card: fromCard(next),
        seen: (prev?.seen ?? 0) + 1,
        correct: (prev?.correct ?? 0) + (correct ? 1 : 0),
        lastResult: correct,
        lastSeen: now.toISOString()
      }
    },
    activity: { ...p.activity, [day]: (p.activity[day] ?? 0) + 1 }
  }
}

export function isDue(p: ProgressData, key: string, now = new Date()) {
  const it = p.items[key]
  return !!it && new Date(it.card.due) <= now
}

/** 0..1 mastery estimate for a structure across skills. */
export function mastery(p: ProgressData, structureId: string): number {
  const ks: Skill[] = ['identify', 'locate']
  let total = 0
  for (const k of ks) {
    const it = p.items[itemKey(structureId, k)]
    if (!it) continue
    const acc = it.correct / Math.max(1, it.seen)
    const stab = Math.min(1, it.card.stability / 21) // ~3 weeks stability = mastered
    total += 0.5 * acc + 0.5 * stab
  }
  return total / ks.length
}

export function streak(p: ProgressData, now = new Date()): number {
  let n = 0
  const d = new Date(now)
  for (;;) {
    const key = d.toISOString().slice(0, 10)
    if (p.activity[key]) n++
    else if (n > 0 || key !== now.toISOString().slice(0, 10)) break
    d.setDate(d.getDate() - 1)
    if (n > 3650) break
  }
  return n
}
