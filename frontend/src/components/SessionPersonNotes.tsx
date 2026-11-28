import { useEffect, useLayoutEffect, useRef } from 'react'
import { ActionButton } from './Surface'
import { PERSON_NOTE_MAX, tidyPersonNote } from '../lib/sessionPersonNotes'

export interface NotablePerson {
  /** The row that puts them on the session: what the description hangs on. */
  assigneeId: string
  name: string
  firstName: string
  /** Whether what the template says is theirs to read: whoever takes it or stands in, not a translator (0341). */
  readsTemplate?: boolean
}

/**
 * A box that holds several lines and grows with them. Enter adds a line,
 * as it does anywhere a paragraph is written; leaving the box saves, and
 * Escape puts back what was there.
 */
function DescriptionField({
  value,
  label,
  placeholder,
  autoFocus,
  onCommit,
}: {
  value: string
  label: string
  placeholder: string
  autoFocus: boolean
  onCommit: (next: string) => void
}) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const fit = () => {
    const el = ref.current
    if (!el) return
    // Back to nothing first, or it can only ever grow.
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }
  // What is kept, whenever that changes and nobody is typing in it.
  useEffect(() => {
    const el = ref.current
    if (el && document.activeElement !== el) el.value = value
  }, [value])
  useLayoutEffect(fit, [value])
  return (
    <textarea
      ref={ref}
      rows={2}
      defaultValue={value}
      aria-label={label}
      placeholder={placeholder}
      maxLength={PERSON_NOTE_MAX}
      autoFocus={autoFocus}
      onInput={fit}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.currentTarget.value = value
          e.currentTarget.blur()
        }
      }}
      onBlur={(e) => onCommit(e.currentTarget.value)}
      className="w-full min-w-0 resize-none rounded-[var(--radius-chip)] bg-surface-container px-3 py-2 text-body-sm text-on-surface hairline placeholder:text-on-surface-faint focus:outline-none focus:hairline-strong"
    />
  )
}

/**
 * The planner's description for each person on one session (0339, 0340):
 * "For Grace", and under it what she should do, in as many lines as it
 * takes. Under the session's own note.
 *
 * A person with a description always shows it, to be changed where it
 * stands. Opened from the session's menu, every person who can be written
 * to has a box, and Done puts away the ones left empty.
 *
 * Only people with an account are handed in: a description is read on a
 * Dashboard, and a guest has none yet.
 *
 * A service made from a template may already say what to do in this
 * session (0341). That is shown first, as it is read, so nobody writes it
 * again; a box filled in for one person is what that person reads instead.
 */
export function SessionPersonNotes({
  sessionName,
  people,
  notes,
  templateNote = null,
  open,
  busy = false,
  onSave,
  onClose,
}: {
  sessionName: string
  /** Whoever on this session this person may write to. */
  people: NotablePerson[]
  /** The descriptions kept, by the row that puts somebody on a session. */
  notes: ReadonlyMap<string, string>
  /** What the service's template says whoever takes this session should do. */
  templateNote?: string | null
  open: boolean
  busy?: boolean
  onSave: (assigneeId: string, note: string | null) => void
  onClose: () => void
}) {
  const shown = people.filter((p) => open || notes.has(p.assigneeId))
  if (shown.length === 0 && !templateNote) return null
  const firstEmpty = open ? shown.find((p) => !notes.has(p.assigneeId))?.assigneeId : undefined
  return (
    <div role="group" aria-label={`What each person on ${sessionName} should do`} className="flex min-w-0 flex-1 flex-col gap-2.5">
      {templateNote && (
        <div role="note" aria-label={`What the template says to do in ${sessionName}`} className="min-w-0">
          <p className="font-mono text-label-sm text-accent-blue-soft">
            From the template <span className="text-on-surface-faint">· whoever takes it reads this</span>
          </p>
          <p className="mt-1 whitespace-pre-line text-body-sm text-on-surface-variant [overflow-wrap:anywhere]">{templateNote}</p>
        </div>
      )}
      {shown.map((person) => {
        const note = notes.get(person.assigneeId) ?? null
        return (
          <div key={person.assigneeId} className="min-w-0">
            <p className="font-mono text-label-sm text-accent-blue-soft">
              For {person.firstName} <span className="text-on-surface-faint">· only they see it</span>
            </p>
            <div className="mt-1">
              <DescriptionField
                value={note ?? ''}
                label={`What ${person.name} should do in ${sessionName}`}
                autoFocus={person.assigneeId === firstEmpty}
                placeholder={
                  templateNote && person.readsTemplate
                    ? `Only if ${person.firstName} should do something different`
                    : `What ${person.firstName} should do in this session`
                }
                onCommit={(value) => {
                  const next = tidyPersonNote(value)
                  if (next !== note) onSave(person.assigneeId, next)
                }}
              />
            </div>
          </div>
        )
      })}
      {open && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <ActionButton size="sm" tone="quiet" onClick={onClose} disabled={busy}>
            Done
          </ActionButton>
          <p className="text-label-sm text-on-surface-variant">Saved when you leave the box. They are told, and read it on their Dashboard.</p>
        </div>
      )}
    </div>
  )
}
