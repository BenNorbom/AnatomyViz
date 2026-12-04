import { Fragment } from 'react'
import { originsOf } from '@shared/wordOrigins'

/** *word* → italic (the original Latin or Greek form). */
function italics(text: string) {
  return text.split('*').map((part, i) => (i % 2 ? <i key={i}>{part}</i> : <Fragment key={i}>{part}</Fragment>))
}

/** Where the words of a structure's name come from ("interosseous": Latin inter- "between" + os "bone"). */
export function WordOrigins({ name }: { name: string }) {
  const list = originsOf(name)
  if (!list.length) return null
  return (
    <div className="origins" data-testid="word-origins">
      <div className="origins-title">Where the name comes from</div>
      {list.map(({ word, origin }) => (
        <div key={word} className="origin">
          <b>{word.charAt(0).toUpperCase() + word.slice(1)}</b>: {italics(origin.parts)}, so <span className="origin-meaning">{origin.meaning}</span>.
        </div>
      ))}
    </div>
  )
}
