import { useId, useState, type ReactNode } from 'react'
import { Chevron } from './Collapsible'
import { Tile, type StepItem, type TileTone } from './Surface'
import { Named } from './Named'

/**
 * A claim or a purchase request in a list, shut (the Owner, 26 December 2026): how much, who raised it, how far it has
 * got and what it waits for. The rest of it is a tap away.
 *
 * What is inside is not drawn until it is first opened, and is kept once it has been: a page of claims does not fetch
 * every receipt, and shutting one does not lose what was half written in it.
 */
export function RequestTile({
  name,
  amount,
  who,
  steps,
  status,
  alert,
  brief,
  tone = 'plain',
  defaultOpen = false,
  visit = null,
  children,
}: {
  /** Which one it is, for a screen reader: "Claim 14". */
  name: string
  amount: string
  who: string
  steps: StepItem[]
  /** One line: "Waiting for Team Head approval". */
  status: string
  /** The step it is on wants somebody (a question), or ended it (not approved). */
  alert?: 'question' | 'stopped'
  /** What it is about, while it is shut: opened, the card says it in full. */
  brief?: ReactNode
  tone?: TileTone
  /** Opened to start with: the one a link names. */
  defaultOpen?: boolean
  /** A link was followed (lib/useNamed): each new one opens the one it names and shuts the rest. */
  visit?: string | null
  children: ReactNode
}) {
  const id = useId()
  const [open, setOpen] = useState(defaultOpen)
  const [drawn, setDrawn] = useState(defaultOpen)
  const [visited, setVisited] = useState(visit)
  if (visited !== visit) {
    setVisited(visit)
    if (visit) {
      setOpen(defaultOpen)
      if (defaultOpen) setDrawn(true)
    }
  }
  const now = alert === 'stopped' ? 'bg-accent-red' : alert === 'question' ? 'bg-accent-orange' : 'bg-primary'
  return (
    <Tile as="article" tone={tone}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={drawn ? id : undefined}
        onClick={() => {
          setOpen(!open)
          setDrawn(true)
        }}
        className="tap -m-2 flex w-[calc(100%+1rem)] flex-col gap-2.5 rounded-[var(--radius-row)] p-2 text-left"
      >
        <span className="flex w-full items-baseline gap-3">
          <span className="sr-only">{name}, </span>
          <span className="shrink-0 font-mono text-headline-md tabular text-on-surface">{amount}</span>
          <span className="min-w-0 flex-1 text-right text-body-sm text-on-surface-variant [overflow-wrap:anywhere]"><Named text={who} /></span>
          <span className="text-body-lg">
            <Chevron open={open} />
          </span>
        </span>
        {!open && (
          <>
            {brief}
            {/* The steps as a bar; the line under it says the same in words. */}
            <span aria-hidden="true" className="flex w-full gap-1">
              {steps.map((s) => (
                <span key={s.key} className={`h-1.5 flex-1 rounded-full ${s.state === 'done' ? 'bg-accent-green' : s.state === 'current' ? now : 'bg-outline-variant'}`} />
              ))}
            </span>
            <span className="text-body-sm font-medium text-on-surface [overflow-wrap:anywhere]"><Named text={status} /></span>
          </>
        )}
      </button>
      {drawn && (
        <div id={id} hidden={!open} className={open ? 'mt-4 flex flex-col gap-4' : undefined}>
          {children}
        </div>
      )}
    </Tile>
  )
}
