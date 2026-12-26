import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { IconBadge } from './Surface'
import { ChevronRightIcon } from './icons'
import { Named } from './Named'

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
 *
 * An open card folds from its top, where it was opened (the Owner: "I
 * should be able to expand and collapse just by pressing the icon instead
 * of scrolling all way down"): its own icon, wrapped in `FoldHandle`,
 * becomes the button. A card with no icon of its own gets a slim bar with
 * its title above it instead. Show less stays at the foot as well.
 */
const Folding = createContext(false)

/** An open card's way to fold itself, for its icon. */
const Open = createContext<{ title: string; fold: () => void; claim: () => () => void } | null>(null)

/**
 * A card's own header icon. Inside an open card on the Dashboard it is the
 * button that folds the card, with a small chevron to say so; anywhere
 * else it is the icon and nothing more.
 */
export function FoldHandle({ children }: { children: ReactNode }) {
  const open = useContext(Open)
  // Said before the first paint, so the card does not draw a bar of its own and then take it away.
  useLayoutEffect(() => open?.claim(), [open])
  if (!open) return <>{children}</>
  return (
    <button
      type="button"
      aria-expanded={true}
      aria-label={`Show less of ${open.title}`}
      onClick={open.fold}
      className="tap relative inline-flex shrink-0 rounded-[11px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary"
    >
      {children}
      <span
        aria-hidden="true"
        className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-surface-lowest text-on-surface-variant shadow-[var(--shadow-ambient)] hairline"
      >
        <ChevronRightIcon width={10} height={10} className="-rotate-90" />
      </span>
    </button>
  )
}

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
  // How many icons inside have taken the job of folding it: none, and the card gets a bar.
  const [handles, setHandles] = useState(0)
  const claim = useCallback(() => {
    setHandles((n) => n + 1)
    return () => setHandles((n) => n - 1)
  }, [])
  const fold = useCallback(() => {
    moved.current = true
    setChosen(false)
  }, [])
  // One value for the card's life: a new one each time would have its icon claim the job again, and again.
  const handle = useMemo(() => ({ title, fold, claim }), [title, fold, claim])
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
            <Named text={summary} />
          </span>
        </span>
      </button>
    )
  }

  return (
    // After the tiles, so they stay together in a row above whatever is open.
    <div ref={cardRef} tabIndex={-1} className="order-1 col-span-full min-w-0 outline-none">
      {handles === 0 && (
        <button
          type="button"
          aria-expanded={true}
          aria-label={`Show less of ${title}`}
          onClick={fold}
          className="tap mb-2 flex w-full items-center gap-2 rounded-[var(--radius-row)] px-1 py-1 text-left text-label-md font-semibold text-on-surface hover:bg-raised"
        >
          <IconBadge icon={icon} tone="blue" size="sm" />
          <span className="min-w-0 flex-1">{title}</span>
          <span className="inline-flex items-center gap-1 font-medium text-on-surface-variant">
            <ChevronRightIcon aria-hidden="true" width={14} height={14} className="-rotate-90" />
            Show less
          </span>
        </button>
      )}
      <Open.Provider value={handle}>{children}</Open.Provider>
      <button
        type="button"
        aria-expanded={true}
        onClick={fold}
        className="tap mt-1.5 inline-flex items-center gap-1 px-1 text-label-md font-medium text-on-surface-variant hover:text-on-surface"
      >
        <ChevronRightIcon aria-hidden="true" width={14} height={14} className="-rotate-90" />
        Show less
      </button>
    </div>
  )
}
