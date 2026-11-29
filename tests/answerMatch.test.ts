import { describe, expect, it } from 'vitest'
import { AnswerMatcher, editDistance } from '../src/shared/answerMatch'

const catalog = [
  { id: 'teres_major', name: 'Teres major' },
  { id: 'teres_minor', name: 'Teres minor' },
  { id: 'pec_major', name: 'Pectoralis major' },
  { id: 'pec_minor', name: 'Pectoralis minor' },
  { id: 'fds', name: 'Flexor digitorum superficialis' },
  { id: 'fdp', name: 'Flexor digitorum profundus' },
  { id: 'ecrl', name: 'Extensor carpi radialis longus' },
  { id: 'ecrb', name: 'Extensor carpi radialis brevis' },
  { id: 'gmax', name: 'Gluteus maximus' },
  { id: 'gmed', name: 'Gluteus medius' },
  { id: 'gmin', name: 'Gluteus minimus' },
  { id: 'add_longus', name: 'Adductor longus' },
  { id: 'add_brevis', name: 'Adductor brevis' },
  { id: 'add_magnus', name: 'Adductor magnus' },
  { id: 'vm', name: 'Vastus medialis' },
  { id: 'vl', name: 'Vastus lateralis' },
  { id: 'vi', name: 'Vastus intermedius' },
  { id: 'rh_major', name: 'Rhomboid major' },
  { id: 'rh_minor', name: 'Rhomboid minor' },
  { id: 'sc_ant', name: 'Scalenus anterior', synonyms: ['Anterior scalene'] },
  { id: 'sc_med', name: 'Scalenus medius', synonyms: ['Middle scalene'] },
  { id: 'gem_sup', name: 'Gemellus superior' },
  { id: 'gem_inf', name: 'Gemellus inferior' },
  { id: 'fib_long', name: 'Fibularis longus', synonyms: ['Peroneus longus'] },
  { id: 'fib_brev', name: 'Fibularis brevis', synonyms: ['Peroneus brevis'] },
  { id: 'biceps_brachii', name: 'Biceps brachii' },
  { id: 'biceps_femoris', name: 'Biceps femoris' },
  { id: 'scm', name: 'Sternocleidomastoid', synonyms: ['SCM'] },
  { id: 'atlas', name: 'Atlas', synonyms: ['C1'] },
  { id: 'axis', name: 'Axis', synonyms: ['C2'] }
]
const m = new AnswerMatcher(catalog)

describe('answerMatch', () => {
  it('accepts exact names, any case, with "muscle" and side words', () => {
    expect(m.check('Teres major', 'teres_major').correct).toBe(true)
    expect(m.check('teres major muscle', 'teres_major').correct).toBe(true)
    expect(m.check('Right teres major', 'teres_major').correct).toBe(true)
  })

  it('rejects confusable neighbours', () => {
    const pairs: [string, string][] = [
      ['teres minor', 'teres_major'],
      ['teres major', 'teres_minor'],
      ['pectoralis minor', 'pec_major'],
      ['flexor digitorum profundus', 'fds'],
      ['extensor carpi radialis brevis', 'ecrl'],
      ['gluteus medius', 'gmax'],
      ['gluteus minimus', 'gmed'],
      ['adductor magnus', 'add_longus'],
      ['vastus lateralis', 'vm'],
      ['rhomboid minor', 'rh_major'],
      ['scalenus medius', 'sc_ant'],
      ['gemellus inferior', 'gem_sup'],
      ['fibularis brevis', 'fib_long'],
      ['biceps femoris', 'biceps_brachii'],
      ['axis', 'atlas']
    ]
    for (const [ans, target] of pairs) {
      const r = m.check(ans, target)
      expect(r.correct, `${ans} should NOT be accepted for ${target}`).toBe(false)
      expect(r.matchedOtherId).toBeDefined()
    }
  })

  it('rejects incomplete names', () => {
    expect(m.check('biceps', 'biceps_brachii').correct).toBe(false)
    expect(m.check('teres', 'teres_major').correct).toBe(false)
    expect(m.check('gluteus', 'gmax').correct).toBe(false)
  })

  it('tolerates small spelling slips and flags them', () => {
    const r = m.check('sternocleidomastiod', 'scm')
    expect(r.correct).toBe(true)
    expect(r.spellingCorrected).toBe(true)
    expect(m.check('flexor digitorum superficalis', 'fds').correct).toBe(true)
    expect(m.check('gluteus maximis', 'gmax').correct).toBe(true)
  })

  it('does not let a typo flip a distinguishing word', () => {
    // "minar" is 1 edit from "minor" and 2 from "major" -> becomes minor -> wrong for major
    expect(m.check('teres minar', 'teres_major').correct).toBe(false)
    // "mediu" is ambiguous between medius / medial-ish words -> must not be accepted for maximus
    expect(m.check('gluteus mediu', 'gmax').correct).toBe(false)
  })

  it('accepts synonyms and ignores word order', () => {
    expect(m.check('peroneus longus', 'fib_long').correct).toBe(true)
    expect(m.check('anterior scalene', 'sc_ant').correct).toBe(true)
    expect(m.check('superior gemellus', 'gem_sup').correct).toBe(true)
    expect(m.check('C1', 'atlas').correct).toBe(true)
    expect(m.check('scm', 'scm').correct).toBe(true)
  })

  it('edit distance counts transpositions as one edit', () => {
    expect(editDistance('ab', 'ba')).toBe(1)
    expect(editDistance('major', 'minor')).toBe(2)
  })
})

describe('side words', () => {
  const sm = new AnswerMatcher([
    { id: 'biceps', name: 'Biceps brachii' },
    { id: 'rul', name: 'Upper lobe of right lung' },
    { id: 'lul', name: 'Upper lobe of left lung' },
    { id: 'rml', name: 'Middle lobe of lung', synonyms: ['right middle lobe'] }
  ])
  it('are ignored for paired structures', () => {
    expect(sm.check('left biceps brachii', 'biceps').correct).toBe(true)
    expect(sm.check('biceps brachii', 'biceps').correct).toBe(true)
  })
  it('must match when the name itself carries a side', () => {
    expect(sm.check('upper lobe of right lung', 'rul').correct).toBe(true)
    expect(sm.check('upper lobe of left lung', 'rul').correct).toBe(false)
    expect(sm.check('upper lobe of lung', 'rul').correct).toBe(false)
    expect(sm.check('right middle lobe', 'rml').correct).toBe(true)
    expect(sm.check('left', 'rul').correct).toBe(false)
  })
})
