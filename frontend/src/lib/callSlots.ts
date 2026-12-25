import { z } from 'zod'
import { formatTimeValue } from './dateTimeFormat'
import { READER_LOCALE } from './readerLocale'

/**
 * When somebody asking for a call can be rung (0386): up to six times, each
 * a day and a time, beside the line of free words there always was.
 *
 * A time is kept as it was said, not as instants: "Mondays, 18:00 to 20:00"
 * is true every Monday until the call is made, and the clock it means is
 * the church's. `call_slots_clean()` in the database reads the same shape
 * strictly; what is refused here is refused there in the same words.
 */

export const SLOT_DAYS = ['any', 'weekdays', 'weekend', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun', 'date'] as const
export type SlotDay = (typeof SLOT_DAYS)[number]

export const slotSchema = z.object({
  day: z.enum(SLOT_DAYS),
  /** With `day: 'date'`: the date, and the last date of a run of them. */
  date: z.string().optional(),
  until: z.string().optional(),
  /** "HH:MM". Neither: any time. `from` alone: around then. Both: between them. */
  from: z.string().optional(),
  to: z.string().optional(),
})
export type CallSlot = z.infer<typeof slotSchema>

export const SLOTS_MOST = 6
/** How far ahead a date may be, and how long a run of dates. The database holds both. */
export const SLOT_DAYS_AHEAD = 90
export const SLOT_RUN_MOST = 31

// -- the form's row ----------------------------------------------------------------------

/** What the day box offers: the kept days, and a run of dates, which is kept as a date with an end. */
export type DayChoice = SlotDay | 'dates'
export type TimeChoice = 'any' | 'morning' | 'afternoon' | 'evening' | 'at' | 'between'

export interface SlotDraft {
  key: number
  day: DayChoice
  date: string
  until: string
  time: TimeChoice
  from: string
  to: string
}

export const DAY_CHOICES: { value: DayChoice; label: string }[] = [
  { value: 'any', label: 'Any day' },
  { value: 'weekdays', label: 'Weekdays' },
  { value: 'weekend', label: 'Weekends' },
  { value: 'mon', label: 'Mondays' },
  { value: 'tue', label: 'Tuesdays' },
  { value: 'wed', label: 'Wednesdays' },
  { value: 'thu', label: 'Thursdays' },
  { value: 'fri', label: 'Fridays' },
  { value: 'sat', label: 'Saturdays' },
  { value: 'sun', label: 'Sundays' },
  { value: 'date', label: 'One date' },
  { value: 'dates', label: 'A run of dates' },
]

/** The parts of a day people say, as the clock times they stand for. */
const DAY_PARTS: Record<'morning' | 'afternoon' | 'evening', [string, string]> = {
  morning: ['08:00', '12:00'],
  afternoon: ['12:00', '17:00'],
  evening: ['17:00', '21:00'],
}

export const TIME_CHOICES: { value: TimeChoice; label: string }[] = [
  { value: 'any', label: 'Any time' },
  { value: 'morning', label: 'Morning, 8 to 12' },
  { value: 'afternoon', label: 'Afternoon, 12 to 5' },
  { value: 'evening', label: 'Evening, 5 to 9' },
  { value: 'at', label: 'Around a time' },
  { value: 'between', label: 'Between two times' },
]

export const newSlot = (key: number): SlotDraft => ({ key, day: 'any', date: '', until: '', time: 'any', from: '', to: '' })

/** "2026-12-10" plus days, as a date and not an instant. */
export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

/** What is wrong with a row, in words for under it; null when it can be sent. */
export function slotProblem(d: SlotDraft, today: string): string | null {
  if (d.day === 'date' || d.day === 'dates') {
    if (!d.date) return d.day === 'dates' ? 'Choose the first date.' : 'Choose the date.'
    if (d.date < today) return 'That date has already passed.'
    if (d.date > addDays(today, SLOT_DAYS_AHEAD)) return 'Choose a date within the next three months.'
  }
  if (d.day === 'dates') {
    if (!d.until) return 'Choose the last date.'
    if (d.until <= d.date) return 'The last date has to be after the first.'
    if (d.until > addDays(d.date, SLOT_RUN_MOST)) return 'Keep a run of dates within a month.'
  }
  if (d.time === 'at' && !d.from) return 'Choose the time.'
  if (d.time === 'between') {
    if (!d.from || !d.to) return 'Choose both times.'
    if (d.to <= d.from) return 'The second time has to be after the first.'
  }
  return null
}

/** A row as it is kept. Only of a row `slotProblem` has nothing to say about. */
export function slotOf(d: SlotDraft): CallSlot {
  const slot: CallSlot = { day: d.day === 'dates' ? 'date' : d.day }
  if (d.day === 'date' || d.day === 'dates') slot.date = d.date
  if (d.day === 'dates') slot.until = d.until
  if (d.time === 'at') slot.from = d.from
  else if (d.time === 'between') {
    slot.from = d.from
    slot.to = d.to
  } else if (d.time !== 'any') {
    const [from, to] = DAY_PARTS[d.time]
    slot.from = from
    slot.to = to
  }
  return slot
}

/** The same time given twice says nothing new: one of each is sent. */
export function slotsToSend(rows: SlotDraft[]): CallSlot[] {
  const seen = new Set<string>()
  const out: CallSlot[] = []
  for (const row of rows) {
    const slot = slotOf(row)
    const key = [slot.day, slot.date ?? '', slot.until ?? '', slot.from ?? '', slot.to ?? ''].join('|')
    if (seen.has(key)) continue
    seen.add(key)
    out.push(slot)
  }
  return out
}

// -- saying it ---------------------------------------------------------------------------

const DAY_WORD: Record<Exclude<SlotDay, 'date'>, string> = {
  any: 'Any day',
  weekdays: 'Weekdays',
  weekend: 'Weekends',
  mon: 'Mondays',
  tue: 'Tuesdays',
  wed: 'Wednesdays',
  thu: 'Thursdays',
  fri: 'Fridays',
  sat: 'Saturdays',
  sun: 'Sundays',
}

/** "2026-12-12" → "Sat 12 Dec", in the reader's own words. */
function shortDay(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString(READER_LOCALE, { weekday: 'short', day: 'numeric', month: 'short' })
}

export interface SlotSaying {
  time?: (hhmm: string) => string
  day?: (iso: string) => string
}

/** "Mondays, 18:00 to 20:00" · "Weekends, any time" · "Sat 12 Dec, around 09:30" · "Any time". */
export function slotWords(s: CallSlot, saying: SlotSaying = {}): string {
  const time = saying.time ?? formatTimeValue
  const day = saying.day ?? shortDay
  const when =
    s.day === 'date'
      ? s.date
        ? s.until
          ? `${day(s.date)} to ${day(s.until)}`
          : day(s.date)
        : 'A date'
      : DAY_WORD[s.day]
  let clock = 'any time'
  if (s.from && s.to) {
    const part = (Object.keys(DAY_PARTS) as (keyof typeof DAY_PARTS)[]).find((p) => DAY_PARTS[p][0] === s.from && DAY_PARTS[p][1] === s.to)
    clock = part ? `in the ${part}` : `${time(s.from)} to ${time(s.to)}`
  } else if (s.from) clock = `around ${time(s.from)}`
  if (s.day === 'any' && clock === 'any time') return 'Any time'
  return `${when}, ${clock}`
}

// -- is it one of those times now --------------------------------------------------------

const WEEKDAY: SlotDay[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
/** How near "around a time" is: half an hour either side. */
const AROUND_MINUTES = 30

/** The date, the day of the week and the minutes past midnight it is now, by the church's clock. */
export function churchMoment(now: Date, timeZone: string): { date: string; day: SlotDay; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(now)
  const read = (type: string) => parts.find((p) => p.type === type)?.value ?? '00'
  const date = `${read('year')}-${read('month')}-${read('day')}`
  const [y, m, d] = date.split('-').map(Number)
  return { date, day: WEEKDAY[new Date(Date.UTC(y, m - 1, d)).getUTCDay()], minutes: Number(read('hour')) * 60 + Number(read('minute')) }
}

/** Today by the church's clock, as "YYYY-MM-DD"; by London's where the setting holds a zone this browser does not know. */
export function churchToday(now: Date, timeZone: string): string {
  try {
    return churchMoment(now, timeZone).date
  } catch {
    return churchMoment(now, 'Europe/London').date
  }
}

const minutesOf = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5))

/**
 * Whether now is one of the times they gave. "Any day, any time" does not
 * count: it says nothing about now that every other moment does not share.
 */
export function goodTimeNow(slots: CallSlot[] | null | undefined, now: Date, timeZone: string): boolean {
  if (!slots || slots.length === 0) return false
  let moment
  try {
    moment = churchMoment(now, timeZone)
  } catch {
    // A time zone this browser does not know: say nothing rather than something wrong.
    return false
  }
  const { date, day, minutes } = moment
  return slots.some((s) => {
    if (s.day === 'any' && !s.from) return false
    const dayFits =
      s.day === 'any' ||
      (s.day === 'weekdays' && day !== 'sat' && day !== 'sun') ||
      (s.day === 'weekend' && (day === 'sat' || day === 'sun')) ||
      (s.day === 'date' ? !!s.date && date >= s.date && date <= (s.until ?? s.date) : s.day === day)
    if (!dayFits) return false
    if (!s.from) return true
    if (!s.to) return Math.abs(minutes - minutesOf(s.from)) <= AROUND_MINUTES
    return minutes >= minutesOf(s.from) && minutes < minutesOf(s.to)
  })
}

/** A date, or a run of them, that is over: nothing to ring them on any more. */
export function slotIsPast(s: CallSlot, today: string): boolean {
  return s.day === 'date' && !!s.date && (s.until ?? s.date) < today
}
