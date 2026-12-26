import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { localIso } from '../lib/pastorDiary'
import { SLOT_PX, isGround, placeOnDay, type BlockTone, type GridAllDay, type GridBlock } from '../lib/diaryGrid'
import { READER_LOCALE } from '../lib/readerLocale'
import { Named } from './Named'

export type { BlockTone, GridAllDay, GridBlock }

/**
 * A week of a diary as hours down and days across, the way Teams and
 * Outlook draw one (0362, the Owner: "drag and select the range of hours
 * which then opens the modal").
 *
 * Choosing a time:
 *   - with a mouse, press and drag down a day; a click is an hour;
 *   - on a phone, press and hold until the half hour lights, then drag; a
 *     quick touch that moves is the page scrolling, as it always was, and a
 *     tap is an hour. Holding first is what lets one finger both scroll the
 *     week and choose a time in it.
 * What is already there is drawn on top as blocks; pressing one opens it.
 * A block given no `onOpen` is only a picture (free time, to somebody
 * booking): pressing it chooses a time there instead.
 */

const SLOTS = 48
const HOLD_MS = 350
const MOVE_PX = 8

const TONE: Record<BlockTone, string> = {
  appointment: 'border-l-4 border-accent-blue bg-accent-blue/15',
  unavailable: 'border-l-4 border-accent-red bg-accent-red/15',
  available: 'border-l-4 border-accent-green bg-accent-green/15',
  waiting: 'border-2 border-dashed border-accent-orange bg-accent-orange/10',
  booked: 'border-l-4 border-accent-blue bg-accent-blue/20',
  free: 'bg-accent-green/20 ring-1 ring-inset ring-accent-green/40',
  // Somebody else's: grey, so it reads as neither yours nor free. Dashed while it waits, as your own request is.
  asked: 'border-2 border-dashed border-outline bg-surface-lowest/85',
  taken: 'border-l-4 border-outline bg-raised',
}

const hourName = (h: number) => new Date(2000, 0, 1, h).toLocaleTimeString(READER_LOCALE, { hour: 'numeric' })
const timeName = (d: Date) => d.toLocaleTimeString(READER_LOCALE, { hour: '2-digit', minute: '2-digit' })
const slotTime = (day: Date, slot: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, slot * 30)

interface Choosing {
  day: number
  a: number
  b: number
  active: boolean
  touch: boolean
  pointer: number
  x: number
  y: number
  column: HTMLElement
  timer: number | undefined
}

export function DiaryWeekGrid({
  days,
  blocks,
  allDay = [],
  now,
  label,
  onSelect,
  onDay,
  focusDay,
}: {
  days: Date[]
  blocks: GridBlock[]
  allDay?: GridAllDay[]
  now: Date
  label: string
  /** A time chosen on the grid: dragged, or tapped (an hour). Without it the grid is only to look at. */
  onSelect?: (start: Date, end: Date) => void
  /** A day's heading pressed. */
  onDay?: (iso: string) => void
  /** The day to bring into view across a narrow screen: today, or the first with free time. */
  focusDay?: string
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const choosing = useRef<Choosing | null>(null)
  const [shown, setShown] = useState<{ day: number; a: number; b: number } | null>(null)

  // Open at the working day, not at midnight.
  useEffect(() => {
    const first = blocks.filter((b) => b.tone !== 'free').map((b) => b.start.getHours())
    const hour = Math.max(0, Math.min(first.length ? Math.min(...first) : 8, 8) - 1)
    if (scroller.current) scroller.current.scrollTop = hour * 2 * SLOT_PX
    // Only on first drawing: a week moved later keeps where somebody had scrolled to.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // On a phone the week is wider than the screen: open it at the day that matters, not at Monday.
  useEffect(() => {
    const el = scroller.current
    const column = focusDay ? el?.querySelector<HTMLElement>(`[data-day="${focusDay}"]`) : null
    const gutter = el?.querySelector<HTMLElement>('[data-gutter]')
    // Measured on screen: the column's offsetLeft counts from whatever positioned box is above it, not from the week.
    if (el && column) el.scrollLeft = Math.max(0, el.scrollLeft + column.getBoundingClientRect().left - el.getBoundingClientRect().left - (gutter?.offsetWidth ?? 0))
  }, [focusDay, days[0]?.getTime()]) // eslint-disable-line react-hooks/exhaustive-deps

  // While a time is being chosen with a finger, the page does not scroll under it.
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const hold = (e: TouchEvent) => {
      if (choosing.current?.active) e.preventDefault()
    }
    el.addEventListener('touchmove', hold, { passive: false })
    return () => el.removeEventListener('touchmove', hold)
  }, [])

  const slotAt = (y: number, column: HTMLElement) => Math.max(0, Math.min(SLOTS - 1, Math.floor((y - column.getBoundingClientRect().top) / SLOT_PX)))

  const stop = () => {
    if (choosing.current?.timer) window.clearTimeout(choosing.current.timer)
    choosing.current = null
    setShown(null)
  }

  const down = (e: ReactPointerEvent<HTMLDivElement>, day: number) => {
    if (!onSelect || (e.pointerType === 'mouse' && e.button !== 0)) return
    const column = e.currentTarget
    const slot = slotAt(e.clientY, column)
    const touch = e.pointerType !== 'mouse'
    const c: Choosing = { day, a: slot, b: slot, active: !touch, touch, pointer: e.pointerId, x: e.clientX, y: e.clientY, column, timer: undefined }
    choosing.current = c
    if (!touch) {
      column.setPointerCapture?.(e.pointerId)
      setShown({ day, a: slot, b: slot })
      e.preventDefault()
      return
    }
    c.timer = window.setTimeout(() => {
      if (choosing.current !== c) return
      c.active = true
      setShown({ day, a: c.a, b: c.b })
      navigator.vibrate?.(8)
    }, HOLD_MS)
  }

  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const c = choosing.current
    if (!c || e.pointerId !== c.pointer) return
    if (!c.active) {
      // A finger that moves before the hold is somebody scrolling.
      if (Math.hypot(e.clientX - c.x, e.clientY - c.y) > MOVE_PX) stop()
      return
    }
    c.b = slotAt(e.clientY, c.column)
    setShown({ day: c.day, a: c.a, b: c.b })
  }

  const up = (e: ReactPointerEvent<HTMLDivElement>) => {
    const c = choosing.current
    if (!c || e.pointerId !== c.pointer) return
    stop()
    const day = days[c.day]
    const lo = Math.min(c.a, c.b)
    const hi = Math.max(c.a, c.b) + 1
    // A tap, or a click that did not move: an hour from there.
    const single = !c.active || lo + 1 === hi
    onSelect?.(slotTime(day, lo), single ? slotTime(day, Math.min(lo + 2, SLOTS)) : slotTime(day, hi))
  }

  const todayIso = localIso(now)
  const nowTop = ((now.getHours() * 60 + now.getMinutes()) / 30) * SLOT_PX

  return (
    // `isolate`: the sticky day header and hour gutter are raised over the grid's own cells and
    // over nothing else. Without it they were raised over the whole page, the top bar's panels
    // included.
    <section aria-label={label} className="isolate overflow-hidden rounded-[var(--radius-card)] bg-surface-lowest hairline">
      <div
        ref={scroller}
        className="max-h-[70dvh] select-none overflow-auto overscroll-contain [-webkit-touch-callout:none]"
        data-testid="diary-grid"
      >
        <div className="grid min-w-[680px]" style={{ gridTemplateColumns: `3.25rem repeat(${days.length}, minmax(5.5rem, 1fr))` }}>
          {/* The days across the top, kept in view. */}
          <div className="sticky left-0 top-0 z-30 bg-surface-lowest" />
          {days.map((d) => {
            const iso = localIso(d)
            const today = iso === todayIso
            const name = d.toLocaleDateString(READER_LOCALE, { weekday: 'short' })
            const head = (
              <>
                <span className="text-label-sm text-on-surface-variant">{name}</span>
                <span className={`font-mono text-body-lg tabular ${today ? 'rounded-full bg-primary px-2 text-on-primary' : 'text-on-surface'}`}>{d.getDate()}</span>
              </>
            )
            // Whole days, and what is on at church, under the date: kept in view with it as the hours scroll.
            const items = allDay.filter((a) => a.day === iso)
            return (
              <div key={iso} className="sticky top-0 z-20 flex flex-col border-b border-l border-outline-variant bg-surface-lowest">
                {onDay ? (
                  <button
                    type="button"
                    onClick={() => onDay(iso)}
                    className="tap flex w-full flex-col items-center gap-0.5 py-2 hover:bg-raised"
                    aria-label={`Add to ${d.toLocaleDateString(READER_LOCALE, { weekday: 'long', day: 'numeric', month: 'long' })}`}
                  >
                    {head}
                  </button>
                ) : (
                  <div className="flex flex-col items-center gap-0.5 py-2">{head}</div>
                )}
                {items.length > 0 && (
                  <div className="flex min-w-0 flex-col gap-1 px-1 pb-1.5">
                    {items.map((a) =>
                      a.onOpen ? (
                        <button
                          key={a.key}
                          type="button"
                          onClick={a.onOpen}
                          className={`tap min-w-0 break-words rounded-[var(--radius-chip)] px-1.5 py-0.5 text-left text-label-sm leading-tight text-on-surface ${a.tone === 'church' ? '' : TONE[a.tone]}`}
                        >
                          {a.title}
                        </button>
                      ) : (
                        <span key={a.key} className="min-w-0 break-words text-label-sm leading-tight text-on-surface-variant">
                          {a.tone === 'church' && <span className="font-mono text-on-surface-faint">Church </span>}
                          {a.title}
                        </span>
                      ),
                    )}
                  </div>
                )}
              </div>
            )
          })}

          {/* The hours down the side, kept in view. */}
          <div data-gutter className="sticky left-0 z-10 bg-surface-lowest" style={{ height: SLOTS * SLOT_PX }}>
            {Array.from({ length: 24 }, (_, h) => (
              <span key={h} className="absolute right-1.5 -translate-y-1/2 text-label-sm tabular text-on-surface-faint" style={{ top: h * 2 * SLOT_PX }}>
                {h === 0 ? '' : hourName(h)}
              </span>
            ))}
          </div>

          {days.map((d, i) => {
            const iso = localIso(d)
            const placed = placeOnDay(blocks, d)
            const choosingHere = shown?.day === i ? shown : null
            return (
              <div
                key={iso}
                role="group"
                aria-label={d.toLocaleDateString(READER_LOCALE, { weekday: 'long', day: 'numeric', month: 'long' })}
                data-day={iso}
                className={`relative border-l border-outline-variant ${onSelect ? 'cursor-crosshair' : ''}`}
                style={{
                  height: SLOTS * SLOT_PX,
                  // An hour's line, and a fainter half hour's.
                  backgroundImage: `repeating-linear-gradient(to bottom, var(--color-outline-variant) 0 1px, transparent 1px ${SLOT_PX}px, color-mix(in srgb, var(--color-outline-variant) 45%, transparent) ${SLOT_PX}px ${SLOT_PX + 1}px, transparent ${SLOT_PX + 1}px ${2 * SLOT_PX}px)`,
                }}
                onPointerDown={(e) => down(e, i)}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={stop}
              >
                {placed.map(({ block: b, top, height, lane, lanes, clear }) => {
                  const ground = isGround(b)
                  // Over free time, a sliver of it shows on the left, so it can still be seen and pressed.
                  const inset = ground ? 2 : 10
                  const style = ground
                    ? { top, height, left: 2, right: 2 }
                    : { top, height, left: `calc(${(lane / lanes) * 100}% + ${lane === 0 ? inset : 2}px)`, width: `calc(${100 / lanes}% - ${lane === 0 ? inset + 2 : 4}px)` }
                  // As many lines as the block has room for: the title wraps rather than being cut to "…".
                  // Free time has only the room above whatever sits in it, and no words at all where that is none:
                  // it is still there to press, by the sliver down its left, and is still read out by name.
                  const room = ground ? Math.min(height, clear ?? height) : height
                  const lines = room < height ? Math.floor((room - 3) / 15) : Math.max(1, Math.floor((height - 6) / 15))
                  const showTime = lines >= 3
                  const showSub = lines >= 5 && !!b.sub
                  // The time may take a second line where there are lines to spare: on a phone a day is too narrow
                  // for "10:00 AM–12:00 PM" on one, and it was cut to "10:00 AM–1…".
                  const timeLines = !showTime ? 0 : lines >= 4 ? 2 : 1
                  const titleLines = Math.max(1, lines - timeLines - (showSub ? 1 : 0))
                  // The box that clamps to whole lines is set here and not by a class: beside `block` in a class
                  // list, which of the two `display`s won was the stylesheet's order to decide, and when `block`
                  // won nothing was clamped and a long title was cut through the middle of a line.
                  const clamp = (n: number) => ({ display: '-webkit-box', WebkitBoxOrient: 'vertical' as const, WebkitLineClamp: n })
                  const words = lines < 1 ? null : (
                    <>
                      <span className="overflow-hidden break-words text-label-sm font-semibold leading-[15px] text-on-surface" style={clamp(titleLines)}>
                        <Named text={b.title} />
                      </span>
                      {showTime && (
                        <span className="overflow-hidden break-words text-label-sm leading-[15px] text-on-surface-variant" style={clamp(timeLines)}>
                          {`${timeName(b.start)}–${timeName(b.end)}`}
                        </span>
                      )}
                      {showSub && (
                        <span className="overflow-hidden break-words text-label-sm leading-[15px] text-on-surface-variant" style={clamp(1)}>
                          <Named text={b.sub ?? ''} />
                        </span>
                      )}
                    </>
                  )
                  const z = ground ? 'z-[1]' : 'z-[2]'
                  return b.onOpen ? (
                    <button
                      key={b.key}
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={b.onOpen}
                      style={style}
                      // From the top, as the same block is when it cannot be pressed: a button centres what is in it, which
                      // put a long free time's name in its middle, under whatever had been asked for in it.
                      className={`tap absolute ${z} flex flex-col items-stretch justify-start overflow-hidden rounded-[var(--radius-chip)] px-1.5 py-0.5 text-left ${TONE[b.tone]}`}
                      aria-label={`${b.title}, ${timeName(b.start)} to ${timeName(b.end)}`}
                    >
                      {words}
                    </button>
                  ) : (
                    <div key={b.key} style={style} className={`pointer-events-none absolute ${z} overflow-hidden rounded-[var(--radius-chip)] px-1.5 py-0.5 ${TONE[b.tone]}`} aria-hidden="true">
                      {words}
                    </div>
                  )
                })}
                {choosingHere && (
                  <div
                    className="pointer-events-none absolute inset-x-0.5 z-[3] rounded-[var(--radius-chip)] border-2 border-primary bg-primary/20 px-1.5 py-1"
                    style={{ top: Math.min(choosingHere.a, choosingHere.b) * SLOT_PX, height: (Math.abs(choosingHere.a - choosingHere.b) + 1) * SLOT_PX }}
                  >
                    <span className="text-label-sm font-semibold text-on-surface">
                      {timeName(slotTime(d, Math.min(choosingHere.a, choosingHere.b)))}–{timeName(slotTime(d, Math.max(choosingHere.a, choosingHere.b) + 1))}
                    </span>
                  </div>
                )}
                {iso === todayIso && (
                  <div className="pointer-events-none absolute inset-x-0 z-[4] h-0.5 bg-accent-red" style={{ top: nowTop }} aria-hidden="true">
                    <span className="absolute -left-1 -top-1 h-2.5 w-2.5 rounded-full bg-accent-red" />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
