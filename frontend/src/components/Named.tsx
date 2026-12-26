import { Fragment } from 'react'
import { namesIn, useOnline } from '../lib/online'

/**
 * A green sign for somebody using the app now, and a grey ring for somebody
 * who is not: a different shape as well as a different colour, and said in a
 * word to a screen reader. Nothing at all while this phone cannot know.
 */
export function OnlineSign({ id, word = false }: { id: string; word?: boolean }) {
  const { here } = useOnline()
  if (!here) return null
  const on = here.has(id)
  const said = on ? 'Online' : 'Offline'
  const sign = (
    <span
      {...(word ? { 'aria-hidden': true } : { role: 'img', 'aria-label': said, title: said })}
      className={`inline-block h-2 w-2 shrink-0 rounded-full align-middle ${on ? 'bg-accent-green' : 'ring-[1.5px] ring-inset ring-on-surface-faint'}`}
    />
  )
  if (!word) return sign
  return (
    <span className="inline-flex items-center gap-1.5 text-label-md text-on-surface-variant">
      {sign}
      {said}
    </span>
  )
}

/**
 * Words with somebody's name in them, and after each name whether they are
 * online (0435). It finds the names itself, so it takes a name, a list of
 * them, or "Approved by Grace Mathew". Give `id` where it is known and the
 * text is that one person's name: two people can share one.
 */
export function Named({ text, id }: { text: string; id?: string | null }) {
  const online = useOnline()
  const parts = online.here ? (id ? [{ text, id }] : namesIn(text, online)) : []
  if (!parts.some((p) => p.id)) return <>{text}</>
  return (
    <span>
      {parts.map((p, i) => (
        <Fragment key={i}>
          {p.text}
          {p.id && (
            <>
              {/* Held to the name, so the sign never starts a line by itself. */}
              {'\u00A0'}
              <OnlineSign id={p.id} />
            </>
          )}
        </Fragment>
      ))}
    </span>
  )
}
