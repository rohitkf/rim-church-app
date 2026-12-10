import { useRef } from 'react'
import { ActionButton } from './Surface'
import { Select } from './Select'
import { DateField, TimeField } from './DateTimeFields'
import {
  DAY_CHOICES,
  SLOTS_MOST,
  SLOT_DAYS_AHEAD,
  SLOT_RUN_MOST,
  TIME_CHOICES,
  addDays,
  churchToday,
  goodTimeNow,
  newSlot,
  slotIsPast,
  slotProblem,
  slotWords,
  type CallSlot,
  type DayChoice,
  type SlotDraft,
  type TimeChoice,
} from '../lib/callSlots'

/**
 * When somebody asking for a call can be rung (0386): as many times as they
 * have, six at most, each a day and a time. "Mondays between 6 and 8", "the
 * weekend, any time", "Saturday 12 December around half past nine", "from
 * the 14th to the 18th, in the afternoon".
 *
 * Nothing is here until "Add a time" is pressed, so somebody who can be
 * rung whenever still has a short form. What a row holds lives with whoever
 * holds the form: it has to know whether one is unfinished before sending.
 */
export function CallSlotsField({ rows, onChange, today, showErrors }: {
  rows: SlotDraft[]
  onChange: (rows: SlotDraft[]) => void
  /** Today by the church's clock: the first date that can be chosen. */
  today: string
  /** Say what is unfinished in a row that was never visited: a form that was sent. */
  showErrors: boolean
}) {
  const next = useRef(rows.reduce((most, r) => Math.max(most, r.key), 0) + 1)
  const set = (key: number, change: Partial<SlotDraft>) => onChange(rows.map((r) => (r.key === key ? { ...r, ...change } : r)))
  const last = addDays(today, SLOT_DAYS_AHEAD)

  return (
    <div className="flex flex-col gap-3">
      {rows.map((row, i) => {
        const problem = showErrors ? slotProblem(row, today) : null
        const n = i + 1
        return (
          <div key={row.key} role="group" aria-label={`Time ${n} to call`} className="flex flex-col gap-3 rounded-[var(--radius-chip)] p-3 hairline">
            {/* At the row's top right, as a guest pastor's extra numbers have it: an unfilled button under the
                boxes would start its words a button's padding in from theirs. */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-label-md text-on-surface">Time {n}</span>
              <ActionButton tone="ghost" size="sm" aria-label={`Take time ${n} off`} onClick={() => onChange(rows.filter((r) => r.key !== row.key))}>
                Take it off
              </ActionButton>
            </div>
            {/* Two columns where there is room: the day and what it needs, the time and what it needs.
                On a phone the day's dates come straight under the day, before the time is asked. */}
            <div className="grid items-start gap-3 sm:grid-cols-2">
              <div className="flex min-w-0 flex-col gap-3">
                <Labelled label="Day">
                  <Select aria-label={`Day for time ${n}`} value={row.day} onChange={(day) => set(row.key, { day: day as DayChoice })} options={DAY_CHOICES} />
                </Labelled>
                {(row.day === 'date' || row.day === 'dates') && (
                  <Labelled label={row.day === 'dates' ? 'First date' : 'Date'}>
                    <DateField
                      aria-label={row.day === 'dates' ? `First date for time ${n}` : `Date for time ${n}`}
                      label={row.day === 'dates' ? 'The first date' : 'The date to call you on'}
                      value={row.date}
                      onChange={(date) => set(row.key, { date })}
                      min={today}
                      max={last}
                    />
                  </Labelled>
                )}
                {row.day === 'dates' && (
                  <Labelled label="Last date">
                    <DateField
                      aria-label={`Last date for time ${n}`}
                      label="The last date"
                      value={row.until}
                      onChange={(until) => set(row.key, { until })}
                      min={row.date ? addDays(row.date, 1) : today}
                      max={row.date ? addDays(row.date, SLOT_RUN_MOST) : last}
                    />
                  </Labelled>
                )}
              </div>
              <div className="flex min-w-0 flex-col gap-3">
                <Labelled label="Time">
                  <Select aria-label={`Hours for time ${n}`} value={row.time} onChange={(time) => set(row.key, { time: time as TimeChoice })} options={TIME_CHOICES} />
                </Labelled>
                {(row.time === 'at' || row.time === 'between') && (
                  <Labelled label={row.time === 'between' ? 'From' : 'Around'}>
                    <TimeField
                      aria-label={row.time === 'between' ? `From for time ${n}` : `Around for time ${n}`}
                      label={row.time === 'between' ? 'From what time' : 'Around what time'}
                      value={row.from}
                      onChange={(from) => set(row.key, { from })}
                      minuteStep={15}
                    />
                  </Labelled>
                )}
                {row.time === 'between' && (
                  <Labelled label="Until">
                    <TimeField aria-label={`Until for time ${n}`} label="Until what time" value={row.to} onChange={(to) => set(row.key, { to })} minuteStep={15} />
                  </Labelled>
                )}
              </div>
            </div>
            {problem && <p className="text-label-md font-medium text-accent-red-soft">{problem}</p>}
          </div>
        )
      })}
      {rows.length < SLOTS_MOST && (
        <div className="flex flex-col gap-1.5">
          <div>
            <ActionButton tone="quiet" size="sm" glyph="+" onClick={() => onChange([...rows, newSlot(next.current++)])}>
              {rows.length === 0 ? 'Add a time' : 'Add another time'}
            </ActionButton>
          </div>
          <span className="text-label-sm text-on-surface-faint">
            {rows.length === 0
              ? 'A day and a time you can take a call: Mondays after 6, the weekend, one date. As many as six.'
              : `${SLOTS_MOST - rows.length} more can be added.`}
          </span>
        </div>
      )}
    </div>
  )
}

/** A box with what it is said above it, as the form's other boxes have. */
function Labelled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-body-sm text-on-surface-variant">{label}</span>
      {children}
    </div>
  )
}

/**
 * The times on a request, for whoever is to ring: each on its own line, a
 * date that has gone by said to be so, the free words last, and a mark when
 * now is one of them.
 */
export function CallSlotsShown({ slots, words, now, timeZone, live }: {
  slots: CallSlot[] | null | undefined
  /** The line of free words that came with them. */
  words: string | null
  now: number
  timeZone: string
  /** Still to be called: only then does it matter what time it is now. */
  live: boolean
}) {
  const list = slots ?? []
  if (list.length === 0 && !words) return null
  const at = new Date(now)
  const today = churchToday(at, timeZone)
  const good = live && goodTimeNow(list, at, timeZone)
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <p className="text-label-md text-on-surface-variant">Best times to call</p>
        {good && <span className="shrink-0 rounded-full bg-accent-green/15 px-2.5 py-1 font-mono text-label-sm text-accent-green-soft">A good time now</span>}
      </div>
      <ul className="flex flex-col gap-0.5 text-body-sm text-on-surface">
        {list.map((s, i) => {
          const past = live && slotIsPast(s, today)
          return (
            <li key={i} className={past ? 'text-on-surface-faint' : undefined}>
              {slotWords(s)}
              {past && ' (gone by)'}
            </li>
          )
        })}
        {words && <li className="break-words text-on-surface-variant">{words}</li>}
      </ul>
    </div>
  )
}
