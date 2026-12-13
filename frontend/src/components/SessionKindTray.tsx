import { Link } from 'react-router-dom'
import { KIND_DRAG_TYPE, type SessionKind } from '../lib/sessionKinds'
import { formatDuration } from '../lib/duration'

/**
 * The church's sessions, to put into a running order (0402): tap one to
 * add it at the end, or drag it to where it goes.
 *
 * Dragging is HTML5 drag-and-drop, which a mouse has and most phones do
 * not; a phone taps, and moves the new session with its grip like any
 * other. Both arrive at the same `onAdd`.
 */
export function SessionKindTray({
  kinds,
  onAdd,
  busy = false,
  manageHref,
  className = '',
}: {
  kinds: SessionKind[]
  onAdd: (kind: SessionKind) => void
  busy?: boolean
  /** Where the list is kept, for whoever may change it. */
  manageHref?: string
  className?: string
}) {
  if (kinds.length === 0 && !manageHref) return null
  return (
    <section aria-label="Sessions to add" className={className}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-label-md font-semibold text-on-surface-variant">Add a session</h2>
        {manageHref && (
          <Link to={manageHref} className="text-label-md font-medium text-primary hover:underline">
            Change the list
          </Link>
        )}
      </div>
      {kinds.length === 0 ? (
        <p className="mt-1.5 text-body-sm text-on-surface-variant">No sessions on the list yet.</p>
      ) : (
        <>
          <p className="mt-0.5 text-body-sm text-on-surface-variant">Tap one to add it at the end, or drag it into place.</p>
          <ul className="mt-2.5 flex flex-wrap gap-2">
            {kinds.map((kind) => (
              <li key={kind.id}>
                <button
                  type="button"
                  draggable={!busy}
                  disabled={busy}
                  onClick={() => onAdd(kind)}
                  onDragStart={(e) => {
                    e.dataTransfer.setData(KIND_DRAG_TYPE, kind.id)
                    e.dataTransfer.effectAllowed = 'copy'
                  }}
                  aria-label={`Add ${kind.name}, ${kind.minutes} ${kind.minutes === 1 ? 'minute' : 'minutes'}`}
                  className="inline-flex cursor-grab items-baseline gap-1.5 rounded-full bg-surface-container px-3 py-2 text-left text-body-sm font-medium text-on-surface hairline hover:hairline-strong active:cursor-grabbing disabled:cursor-default disabled:opacity-50"
                >
                  <span>{kind.name}</span>
                  <span className="font-mono text-label-sm text-on-surface-faint">{formatDuration(kind.minutes)}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

/** The marker where a dragged session will land. Inside a `relative` list. */
export function DropLine({ y }: { y: number | null }) {
  if (y === null) return null
  return (
    <li aria-hidden="true" className="pointer-events-none absolute inset-x-0 z-10 h-0.5 -translate-y-1/2 rounded-full bg-primary" style={{ top: y }} />
  )
}
