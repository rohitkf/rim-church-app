import { GrowingField } from './GrowingField'
import { ActionButton } from './Surface'
import { PERSON_NOTE_MAX, tidyPersonNote } from '../lib/sessionPersonNotes'

export interface NotablePerson {
  /** The row that puts them on the session: what the note hangs on. */
  assigneeId: string
  name: string
  firstName: string
}

/**
 * The planner's notes for the people on one session (0339): a line each,
 * "For Grace", under the session's own note.
 *
 * A person with a note always shows it, to be changed where it stands.
 * Opened from the session's menu, every person who can be written to has
 * a line, and Done puts away the ones left empty.
 *
 * Only people with an account are handed in: a note is read on a
 * Dashboard, and a guest has none yet.
 */
export function SessionPersonNotes({
  sessionName,
  people,
  notes,
  open,
  busy = false,
  onSave,
  onClose,
}: {
  sessionName: string
  /** Whoever on this session this person may write to. */
  people: NotablePerson[]
  /** The notes kept, by the row that puts somebody on a session. */
  notes: ReadonlyMap<string, string>
  open: boolean
  busy?: boolean
  onSave: (assigneeId: string, note: string | null) => void
  onClose: () => void
}) {
  const shown = people.filter((p) => open || notes.has(p.assigneeId))
  if (shown.length === 0) return null
  const firstEmpty = open ? shown.find((p) => !notes.has(p.assigneeId))?.assigneeId : undefined
  return (
    <div role="group" aria-label={`Notes for the people on ${sessionName}`} className="flex min-w-0 flex-1 flex-col gap-1.5">
      {shown.map((person) => {
        const note = notes.get(person.assigneeId) ?? null
        return (
          <div key={person.assigneeId} className="flex min-w-0 flex-col gap-y-0.5 sm:flex-row sm:items-start sm:gap-x-3">
            <span className="shrink-0 font-mono text-label-sm text-accent-blue-soft sm:pt-1">For {person.firstName}</span>
            <GrowingField
              value={note ?? ''}
              label={`Note for ${person.name} about ${sessionName}`}
              allowEmpty
              autoFocus={person.assigneeId === firstEmpty}
              maxLength={PERSON_NOTE_MAX}
              placeholder={`Only ${person.firstName} sees this, on their Dashboard`}
              onCommit={(value) => {
                const next = tidyPersonNote(value)
                if (next !== note) onSave(person.assigneeId, next)
              }}
              className="min-w-0 rounded-[var(--radius-chip)] bg-transparent px-2 py-1 -ml-2 text-body-sm text-on-surface transition-shadow duration-200 ease-[var(--ease-glide)] hover:hairline focus:bg-surface-container focus:outline-none focus:hairline-strong sm:flex-1"
            />
          </div>
        )
      })}
      {open && (
        <div>
          <ActionButton size="sm" tone="ghost" onClick={onClose} disabled={busy}>
            Done
          </ActionButton>
        </div>
      )}
    </div>
  )
}
