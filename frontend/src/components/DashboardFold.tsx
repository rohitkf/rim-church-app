import { createContext, useContext, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { IconBadge } from './Surface'
import { ChevronRightIcon } from './icons'

/**
 * The Dashboard's top cards, folded into small tiles that open on a tap.
 *
 * The Owner, 13 December 2026: "There seems to be a lot of information in
 * the dashboard before we reach the service information ... Maybe small
 * cards or something which expand on clicking instead of everything kept
 * expanded". So inside a `FoldGrid` each card is a tile (its icon, its
 * title and one line of what it says), two to a row on a phone and four on
 * a computer, and opens across the whole width when tapped.
 *
 * A card that needs you now (Clock in is open and you are not in yet,
 * somebody is waiting for you to clock them in) opens by itself, and can
 * still be folded. Every visit starts folded again: a card opened to look
 * once does not take the space back for good. Outside a `FoldGrid` (a card
 * reused on another page) nothing changes: the card is drawn as it was.
 */
const Folding = createContext(false)

export function FoldGrid({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <Folding.Provider value={true}>
      <div className={`grid grid-cols-2 gap-3 lg:grid-cols-4 ${className}`}>{children}</div>
    </Folding.Provider>
  )
}

type Icon = ComponentType<{ className?: string; width?: number; height?: number }>

export function DashboardFold({
  title,
  summary,
  icon,
  attention = false,
  tour,
  children,
}: {
  title: string
  /** What the card says, in a line: "Worship, Sunday", "1 of 4 in so far". */
  summary: string
  icon: Icon
  /** It needs you now: open from the start. */
  attention?: boolean
  /** The tour's mark for the folded tile; open, the card carries its own. */
  tour?: string
  children: ReactNode
}) {
  const folding = useContext(Folding)
  // null: not touched this visit, so open only if it needs you.
  const [chosen, setChosen] = useState<boolean | null>(null)
  // The tile tapped goes, so where you are goes with it: to the card opened, and back to the tile on Show less.
  const tileRef = useRef<HTMLButtonElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const moved = useRef(false)
  useEffect(() => {
    if (!moved.current) return
    moved.current = false
    if (chosen) cardRef.current?.focus()
    else tileRef.current?.focus()
  }, [chosen])
  const choose = (next: boolean) => {
    moved.current = true
    setChosen(next)
  }
  if (!folding) return <>{children}</>
  const open = chosen ?? attention

  if (!open) {
    return (
      <button
        type="button"
        data-tour={tour}
        ref={tileRef}
        aria-expanded={false}
        onClick={() => choose(true)}
        className={`tap flex h-full min-w-0 flex-col items-start gap-2 rounded-[var(--radius-tile)] p-3.5 text-left transition-shadow duration-200 hover:shadow-[var(--shadow-lifted)] sm:p-4 ${
          attention ? 'bg-[color-mix(in_oklab,var(--color-accent-blue)_12%,var(--color-surface-lowest))] hairline-strong' : 'bg-surface-lowest hairline'
        }`}
      >
        <span className="flex w-full items-center gap-2">
          <IconBadge icon={icon} tone="blue" size="sm" />
          <ChevronRightIcon aria-hidden="true" width={16} height={16} className="ml-auto shrink-0 text-on-surface-faint" />
        </span>
        <span className="block w-full">
          <span className="block text-label-md font-semibold text-on-surface">{title}</span>
          <span className={`mt-0.5 line-clamp-2 block break-words text-label-md ${attention ? 'text-accent-blue-soft' : 'text-on-surface-variant'}`}>
            {summary}
          </span>
        </span>
      </button>
    )
  }

  return (
    // After the tiles, so they stay together in a row above whatever is open.
    <div ref={cardRef} tabIndex={-1} className="order-1 col-span-full min-w-0 outline-none">
      {children}
      <button
        type="button"
        aria-expanded={true}
        aria-label={`Show less of ${title}`}
        onClick={() => choose(false)}
        className="tap mt-1.5 inline-flex items-center gap-1 px-1 text-label-md font-medium text-on-surface-variant hover:text-on-surface"
      >
        <ChevronRightIcon aria-hidden="true" width={14} height={14} className="-rotate-90" />
        Show less
      </button>
    </div>
  )
}
