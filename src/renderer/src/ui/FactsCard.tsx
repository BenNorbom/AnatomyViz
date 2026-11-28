import { FACTS } from '@shared/facts'
import { reviewNote } from '@shared/factReview'

export function FactsCard({ id, compact = false }: { id: string; compact?: boolean }) {
  const f = FACTS[id]
  if (!f) return null
  const row = (label: string, text: string) => (
    <div className="small" style={{ marginTop: 4 }}>
      <span className="muted">{label}: </span>
      {text}
    </div>
  )
  return (
    <div className="col" style={{ gap: 2 }}>
      {row('Origin', f.o)}
      {row('Insertion', f.i)}
      {row('Action', f.a)}
      {row('Innervation', f.n)}
      {!compact && (
        <div className="small muted" style={{ marginTop: 6 }} title={reviewNote(id)}>
          ✓ Reviewed — {reviewNote(id)} Root levels follow Moore's; textbooks vary slightly.
        </div>
      )}
    </div>
  )
}

/** Short nerve label for multiple-choice options (root levels removed). */
export function nerveLabel(id: string): string {
  return FACTS[id]?.n.replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim() ?? ''
}
