import { type FormEvent, useMemo, useState } from 'react'
import { ActionButton, Field, Overlay } from './Surface'
import { Select } from './Select'
import { followChoices, followFromValue, followValue, type Follow, type TeamLine, type TeamShape } from '../lib/sessionFollow'

/*
 * A session that takes whoever leads it from a team's rota (0376): the
 * rest of the team on its card, and the sheet a planner chooses a rota in.
 * What is read to draw them is lib/useSessionFollow.
 */

/**
 * The rest of the team on a session's card, as the team groups it: "Band",
 * then who and on what. Words and not pills: pills on this card are the
 * people taking the session, and these are the people with them.
 *
 * A panel of its own, set back from the card, so it is plainly not more
 * people taking the session. Each group is a small heading, and under it one
 * person to a line: their name, and the part they play beside it, quieter.
 * It was one run of names and parts joined by dots, and on a phone the two
 * wrapped into each other until nobody could tell whose part was whose (the
 * Owner, 12 December 2026: "it feels like that all colliding with each
 * other").
 *
 * It folds. A worship team is fourteen people, and on a phone the card is
 * a third of the screen wide: open, two worship sessions are most of the
 * running order. So it starts folded on a phone, saying how many, and open
 * where there is room.
 */
export function SessionTeam({ team, lines, sessionName }: { team: string; lines: TeamLine[]; sessionName: string }) {
  const [open, setOpen] = useState(() => (typeof window === 'undefined' || !window.matchMedia ? true : window.matchMedia('(min-width: 640px)').matches))
  if (lines.length === 0) return null
  const count = lines.reduce((n, l) => n + l.people.length, 0)
  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="group/team mt-3">
      <summary className="tap flex cursor-pointer list-none items-center gap-2 text-label-md font-medium text-on-surface-variant hover:text-on-surface [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="inline-block shrink-0 transition-transform duration-200 group-open/team:rotate-90">›</span>
        <span className="min-w-0">
          The rest of the {team} team <span className="tabular text-on-surface-faint">· {count}</span>
        </span>
      </summary>
      <dl
        aria-label={`The ${team} team on ${sessionName}`}
        className="mt-2 flex flex-col divide-y divide-outline-variant rounded-[var(--radius-chip)] bg-raised px-3"
      >
        {lines.map((line) => (
          <div key={line.group ?? 'others'} className="flex flex-col gap-1.5 py-2.5">
            <dt className="text-eyebrow text-on-surface-variant">{line.group ?? `Also on ${team}`}</dt>
            <dd className="flex flex-col gap-1">
              {line.people.map((p) => (
                // A long name breaks where it must: kept in one piece it ran off a phone.
                <span key={p.key} className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="min-w-0 text-body-sm font-medium text-on-surface [overflow-wrap:anywhere]">{p.name}</span>{' '}
                  <span className="min-w-0 text-label-md text-on-surface-variant [overflow-wrap:anywhere]">{p.role}</span>
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </details>
  )
}

/**
 * Choosing the rota a session takes its leaders from. Opens on what the
 * service's template says for a session of this name, or its name itself
 * (0378), when either says anything. Whoever is typed in now stays,
 * beside whoever the rota has (0380), and the sheet says so.
 */
export function SessionFollowDialog({
  sessionName,
  shape,
  suggested,
  typed,
  busy,
  onChoose,
  onClose,
}: {
  sessionName: string
  shape: TeamShape
  /** What the template says a session of this name follows, if anything. */
  suggested: Follow | null
  /** How many people are typed in as leading it now. */
  typed: number
  busy: boolean
  onChoose: (follow: Follow) => void
  onClose: () => void
}) {
  const teams = useMemo(() => followChoices(shape), [shape])
  const known = useMemo(() => new Set(teams.flatMap((t) => t.choices.map((c) => c.value))), [teams])
  const [picked, setPicked] = useState<string | null>(null)
  // The template's word once the teams are in; until somebody chooses otherwise.
  const value = picked ?? (known.has(followValue(suggested)) ? followValue(suggested) : '')
  const chosen = followFromValue(value)
  const title = `Who leads ${sessionName}?`

  return (
    <Overlay label={title} align="sheet" onDismiss={onClose}>
      <form
        className="flex w-full flex-col gap-4 rounded-t-[var(--radius-card)] bg-surface-lowest p-6 shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)] sm:max-w-md sm:rounded-[var(--radius-card)]"
        onSubmit={(e: FormEvent) => {
          e.preventDefault()
          if (chosen) onChoose(chosen)
        }}
      >
        <h2 className="text-headline-md">{title}</h2>
        <p className="text-body-sm text-on-surface-variant">
          Whoever a team puts on its rota in the role you choose leads this session, and it changes when the rota does. The card shows the rest of that team too.
        </p>
        {teams.length === 0 ? (
          <p className="text-body-sm text-on-surface-variant">No team has roles to follow yet. Roles are made on a team’s own page.</p>
        ) : (
          <Field label="Take who leads from">
            <Select
              value={value}
              onChange={setPicked}
              options={teams.map((t) => ({ label: t.team, options: t.choices }))}
              placeholder="Choose a team’s role"
              search
              aria-label="Take who leads from"
            />
          </Field>
        )}
        {typed > 0 && (
          <p className="rounded-[var(--radius-chip)] bg-[color-mix(in_oklab,var(--color-accent-orange)_12%,transparent)] px-3 py-2 text-body-sm text-on-surface">
            {typed === 1 ? 'The person typed in as leading it now stays' : `The ${typed} people typed in as leading it now stay`}, beside whoever the rota has. Take them off here if they should not.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton type="submit" disabled={busy || !chosen}>
            {busy ? 'Saving…' : 'Follow the rota'}
          </ActionButton>
          <ActionButton tone="quiet" onClick={onClose} disabled={busy}>
            Cancel
          </ActionButton>
        </div>
      </form>
    </Overlay>
  )
}
