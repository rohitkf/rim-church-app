import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useVisibleBottom } from '../lib/useVisibleBottom'
import type { ComponentType, ReactNode, SVGProps } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { MoreIcon } from './icons'
import { Overlay } from './Surface'
import { dockHasMore, dockSlots, dockWindow } from '../lib/dockWindow'
import { groupItems } from '../lib/navGroups'
import { QuickNavButton } from './QuickNav'

export interface DockItem {
  to: string
  label: string
  icon: ComponentType<SVGProps<SVGSVGElement>>
  /** A small dot on the icon: something here wants attention. */
  badge?: boolean
  /**
   * The heading it sits under in the More sheet. Consecutive items with
   * the same group share one heading; an item with none (Dashboard) sits
   * above them all.
   */
  group?: string
  /**
   * Other pages this one stands for in the menu, because they are reached
   * from inside it (lib/navItems' `within`): it is lit on those too.
   */
  covers?: string[]
}


const onResize = (notify: () => void) => {
  window.addEventListener('resize', notify)
  return () => window.removeEventListener('resize', notify)
}

/** How many destinations this screen's bar has room for (lib/dockWindow). */
function useDockSlots(total: number, hasTrailing: boolean, longest: number): number {
  return useSyncExternalStore(onResize, () => dockSlots(window.innerWidth, total, hasTrailing, longest))
}

/** Whether this screen's bar needs More beside them. */
function useDockHasMore(total: number, hasTrailing: boolean, longest: number): boolean {
  return useSyncExternalStore(onResize, () => dockHasMore(window.innerWidth, total, hasTrailing, longest))
}

/**
 * The floating dock.
 *
 * Navigation is a single object hovering over the content rather than a
 * column beside it: it costs no horizontal space, it sits where a thumb
 * already is on a phone, and the destination you are on is the only one
 * wearing a label — which is what lets the others be icons alone without
 * the row becoming a puzzle.
 *
 * A phone cannot hold twelve of those at once. It used to try, in a strip
 * that scrolled sideways with its scrollbar hidden, which meant most
 * destinations existed only for whoever thought to swipe a bar that gave
 * no sign it could be swiped. So the bar carries as many as the screen
 * has room for (three on a phone) and More opens the rest as a sheet. A
 * screen wide enough for all of them has no More.
 *
 * The few it carries slide with you rather than being the first three:
 * see lib/dockWindow. Standing on the third destination used to show
 * nothing at all to the right of you, so the only way onwards was to open
 * a menu and read it — while the bar sat there with two thirds of the app
 * one step away and no way to take the step.
 *
 * ## The blue thing that moves
 *
 * The highlight behind the current destination is one element, not a
 * background on each link. It measures where it has to be and travels
 * there, stretching along the way — leading edge first, trailing edge
 * catching up — so it reads as one thing flowing into the next rather
 * than a colour being switched off here and on over there. The label
 * fades in a beat behind it, so the word does not appear to be dragging
 * the highlight along after it.
 *
 * It settles with a little overshoot. That is the whole trick: a pill
 * that eases to a stop looks like a slider, and one that spills a few
 * pixels past and comes back looks like liquid.
 */
export function DockNav({
  items,
  trailing,
  label = 'Main',
}: {
  items: DockItem[]
  /** The assistant, or anything else that is not a destination. */
  trailing?: ReactNode
  label?: string
}) {
  const [moreOpen, setMoreOpen] = useState(false)
  const { pathname } = useLocation()
  const barRef = useRef<HTMLDivElement>(null)
  /** Where the highlight is, in pixels along the bar. */
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null)
  const [travelling, setTravelling] = useState(false)
  /** The last place we measured, so a re-render is not a journey. */
  const measured = useRef<{ left: number; width: number } | null>(null)

  // A page and the pages further in (/registrations/abc), never another page that starts the same (/giving-records is not /giving).
  const onPath = (to: string) => (to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`))
  const isCurrent = (item: DockItem) => onPath(item.to) || (item.covers ?? []).some(onPath)
  const activeIndex = items.findIndex((item) => isCurrent(item))

  // The window that slides. Always the same number of slots at one width,
  // so the dock never grows or shrinks as you walk along it.
  const longest = Math.max(0, ...items.map((item) => item.label.length))
  const slots = useDockSlots(items.length, trailing != null, longest)
  const shown = new Set(dockWindow(items.length, activeIndex, slots))
  const onBar = (index: number) => shown.has(index)
  const hasMore = useDockHasMore(items.length, trailing != null, longest)

  /*
   * Measure, then move.
   *
   * The link's own box is the truth — it changes width when it takes the
   * label, and it moves when the window slides under it — so the pill
   * follows the layout rather than a copy of the rules that made it.
   * Layout effect, not effect: this runs before the browser paints, so
   * the pill is never seen a frame behind the thing it is meant to be on.
   */
  useLayoutEffect(() => {
    const bar = barRef.current
    const target = bar?.querySelector('[data-dock-active="true"]')
    if (!bar || !(target instanceof HTMLElement)) {
      setPill(null)
      return
    }
    const next = { left: target.offsetLeft, width: target.offsetWidth }
    const last = measured.current
    if (last && last.left === next.left && last.width === next.width) return

    // Only stretch when it is actually going somewhere: the first
    // measurement should place the pill, not launch it across the bar.
    // Held in a ref rather than read back out of state, so this decision
    // is made once — a setState inside another one's updater is a side
    // effect in a place React is allowed to run twice.
    if (last) setTravelling(true)
    measured.current = next
    setPill(next)
  }, [pathname, items.length, activeIndex, slots])

  useLayoutEffect(() => {
    if (!travelling) return
    const id = window.setTimeout(() => setTravelling(false), 420)
    return () => window.clearTimeout(id)
  }, [travelling, pill])

  const bottom = useVisibleBottom()

  return (
    <nav
      aria-label={label}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] max-[380px]:px-2 sm:pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
    >
      <div
        ref={barRef}
        data-tour="dock"
        // On the bottom of what can be seen, and out of the keyboard's way (lib/useVisibleBottom).
        style={{
          transform: bottom.lift ? `translateY(-${bottom.lift}px)` : undefined,
          opacity: bottom.keyboard ? 0 : undefined,
          visibility: bottom.keyboard ? 'hidden' : undefined,
        }}
        // Under 380px every pixel between the icons is given to the one
        // label: "Church Updates" and "Service Planner" lost their last
        // letters to an ellipsis on a 360px phone.
        className="dock-bar glass pointer-events-auto relative flex max-w-full items-center gap-1.5 rounded-full p-2.5 shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)] max-[380px]:gap-1 max-[380px]:p-2"
      >
        {/*
          The highlight, as one travelling object.
          
          `left` is animated rather than `transform` on purpose: the width
          changes at the same time (a pill wearing a label is wider than
          one that is not), and animating both as geometry keeps the two
          edges honest — a translate plus a scale would smear the round
          ends into ovals halfway across.
          
          The stretch is a scale applied only while it is in flight, from
          the edge it is leaving, so the shape reaches ahead of itself and
          gathers up behind. Cheap, and it is the whole illusion.

          It travels on the app's one curve (DESIGN.md §4). It used to
          overshoot and settle back — a spring — and to throw a blue glow
          under itself; neither is how anything else here moves or sits,
          and the stretch already says "this went somewhere".
        */}
        {pill && (
          <span
            aria-hidden="true"
            className="dock-pill pointer-events-none absolute top-2.5 h-11 rounded-full bg-primary max-[380px]:top-2"
            style={{
              left: pill.left,
              width: pill.width,
              transform: travelling ? 'scaleX(1.08)' : 'scaleX(1)',
              transition: 'left 420ms var(--ease-glide), width 420ms var(--ease-glide), transform 420ms var(--ease-glide)',
            }}
          />
        )}

        {items.map((item, index) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              title={item.label}
              // What the pill measures itself against.
              data-dock-active={isCurrent(item) ? 'true' : undefined}
              className={({ isActive: onIt }) => {
                const isActive = onIt || isCurrent(item)
                return [
                  'group/dock relative z-10 h-11 items-center justify-center gap-2 rounded-full transition-[color,background-color,width] duration-300 ease-[var(--ease-glide)]',
                  onBar(index) ? 'flex dock-slot' : 'hidden',
                  isActive
                    ? // No background of its own — the travelling pill is
                      // behind it, and two blues would fight.
                      'min-w-0 px-4 text-on-primary max-[380px]:px-3 max-[350px]:gap-1.5 max-[350px]:px-2.5'
                    : 'w-11 shrink-0 text-on-surface-variant hover:bg-raised-strong hover:text-on-surface',
                ].join(' ')
              }}
            >
              {({ isActive: onIt }) => {
                const isActive = onIt || isCurrent(item)
                return (
                <>
                  {/* The smallest phones have room for about 15 letters beside the icon: a longer name takes its place. */}
                  <Icon className={`shrink-0 ${isActive && item.label.length > 15 ? (item.label.length > 18 ? 'max-[400px]:hidden' : 'max-[350px]:hidden') : ''}`} width={19} height={19} />
                  {/* Only the current destination spells its name, so the
                      dock stays one line however much the app grows. */}
                  {isActive && (
                    // The one thing in the bar allowed to give, so a narrow
                    // phone loses a few letters of a label it can still read
                    // from the page rather than losing the More button off
                    // the edge entirely.
                    //
                    // It comes in just behind the pill's leading edge —
                    // long enough not to read as the highlight chasing
                    // the label, short enough that nobody is looking at
                    // an empty blue pill wondering where they are. It
                    // used to wait for the pill to land and then take
                    // another 300ms to fade, which is most of a second
                    // spent saying nothing; see .dock-label in index.css.
                    <span className="dock-label min-w-0 overflow-hidden text-ellipsis whitespace-nowrap text-label-md max-[350px]:text-[0.8125rem] max-[350px]:tracking-[-0.01em]">
                      {item.label}
                    </span>
                  )}
                  {item.badge && !isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-accent-orange"
                    />
                  )}
                </>
                )
              }}
            </NavLink>
          )
        })}

        {/* Everything the bar could not hold, plus whatever is trailing —
            the assistant has no room on a phone bar either. */}
        {/* Tap for the sheet; hold and slide for the quick menu. */}
        {hasMore && (
          <QuickNavButton
            items={items}
            onTap={() => setMoreOpen(true)}
            expanded={moreOpen}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors duration-200 ease-[var(--ease-glide)] hover:bg-raised-strong hover:text-on-surface"
          >
            <MoreIcon width={19} height={19} />
          </QuickNavButton>
        )}

        {trailing && (
          <>
            <span aria-hidden="true" className="mx-1 hidden h-7 w-px shrink-0 bg-outline-variant md:block" />
            {/*
              An ordinary flex item, not `display: contents`.

              Contents was the tidier way to hang the assistant off the end
              of the bar — the wrapper vanishes and the button becomes a
              child of the row directly. But a box that is not there is a
              box that cannot be hit: WebKit has never reliably hit-tested
              through one, so Ask took focus and answered the keyboard
              while ignoring every click, which is precisely how it was
              reported. A wrapper that is really there costs nothing —
              it shrink-wraps the button and the row spaces it the same.

              `relative z-10` for the same reason the links carry it: the
              travelling pill is positioned, so anything unpositioned in
              this bar paints beneath it.
            */}
            <span className="relative z-10 hidden shrink-0 items-center md:flex">{trailing}</span>
          </>
        )}
      </div>

      {moreOpen && (
        <Overlay label="All destinations" align="sheet" onDismiss={() => setMoreOpen(false)}>
          <div className="pointer-events-auto max-h-[88svh] w-full overflow-y-auto overscroll-contain rounded-t-[var(--radius-card)] bg-surface-lowest p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)] sm:max-w-sm sm:rounded-[var(--radius-card)] sm:pb-5">
            <div
              aria-hidden="true"
              className="mx-auto mb-4 h-1 w-9 rounded-full bg-outline-variant sm:hidden"
            />
            {/* Grouped under headings rather than folders: every page is
                still one tap away, and a heading costs nothing to pass. A
                group nobody here can open has no items, so no heading. */}
            <div className="flex flex-col gap-4">
              {groupItems(items).map((run) => (
                <section key={run.group ?? 'top'} aria-label={run.group ?? undefined}>
                  {run.group && (
                    <h2 className="mb-1 px-3 font-mono text-label-sm text-on-surface-faint">
                      {run.group}
                    </h2>
                  )}
                  <ul className="flex flex-col gap-0.5">
                    {run.items.map((item) => {
                const Icon = item.icon
                      return (
                        <li key={item.to}>
                          <NavLink
                            to={item.to}
                            end={item.to === '/'}
                            // The sheet has done its job once you have picked
                            // something out of it.
                            onClick={() => setMoreOpen(false)}
                            className={({ isActive }) =>
                              [
                                'flex min-h-11 items-center gap-3 rounded-[var(--radius-chip)] px-3 text-body-md transition-colors duration-200 ease-[var(--ease-glide)]',
                                isActive || isCurrent(item)
                                  ? 'bg-primary text-on-primary'
                                  : 'text-on-surface hover:bg-raised-strong',
                              ].join(' ')
                            }
                          >
                            <Icon className="shrink-0" width={19} height={19} />
                            {item.label}
                            {item.badge && (
                              <span
                                aria-hidden="true"
                                className="ml-auto h-2 w-2 rounded-full bg-accent-orange"
                              />
                            )}
                          </NavLink>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              ))}
            </div>
            {trailing && <div className="mt-3 flex justify-center border-t border-outline-variant pt-3">{trailing}</div>}
          </div>
        </Overlay>
      )}
    </nav>
  )
}
