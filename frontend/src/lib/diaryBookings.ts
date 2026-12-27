import { z } from 'zod'
import { supabase } from './supabaseClient'
import { READER_LOCALE } from './readerLocale'

/**
 * Asking for time in the Pastor's diary (0362). Whoever keeps a diary marks
 * when they are free; anybody given "Book time in a diary" — everybody, out
 * of the box — sees only that free time (never what is in the diary) and
 * asks for a meeting inside it. The keeper, or whoever opens their diary,
 * says yes or no; yes puts the meeting in the diary, which blocks the time.
 *
 * The limits are the database's (diary_book_request()), said here so the
 * page can say them before anybody runs into one.
 */
export const DIARY_BOOKINGS_KEY = ['pastor-diary', 'bookings'] as const

export const BOOKING_RULES = {
  /** Requests waiting with one keeper at a time. */
  waiting: 1,
  /** Meetings booked ahead with one keeper. */
  ahead: 2,
  maxMinutes: 120,
  /** What the grid snaps a press to. */
  stepMinutes: 15,
  /** The shortest meeting, and the marks a time may be on (0382): chosen in the sheet. */
  minMinutes: 5,
  noticeHours: 2,
  weeksAhead: 6,
} as const

export const MEETING_HOWS = ['in_person', 'phone', 'video'] as const
export type MeetingHow = (typeof MEETING_HOWS)[number]
export const HOW_LABEL: Record<MeetingHow, string> = { in_person: 'In person', phone: 'By phone', video: 'By video call' }

export const BOOKING_STATUSES = ['waiting', 'approved', 'declined', 'cancelled'] as const
/** The database's four, and a request nobody answered before its time passed: worked out here, not stored. */
export type BookingStatus = (typeof BOOKING_STATUSES)[number] | 'lapsed'
export const STATUS_LABEL: Record<BookingStatus, string> = {
  waiting: 'Waiting for an answer',
  approved: 'Booked',
  declined: 'Not possible',
  cancelled: 'Cancelled',
  lapsed: 'Not answered in time',
}

const bookingSchema = z.object({
  id: z.string(),
  keeper_id: z.string(),
  keeper_name: z.string(),
  asked_by: z.string(),
  asked_by_name: z.string(),
  starts_at: z.string(),
  ends_at: z.string(),
  about: z.string(),
  how: z.enum(MEETING_HOWS),
  status: z.enum(BOOKING_STATUSES),
  reply: z.string().nullable(),
  entry_id: z.string().nullable(),
  created_at: z.string(),
})
export type DiaryBooking = Omit<z.infer<typeof bookingSchema>, 'status'> & { status: BookingStatus }

/** The requests as they came, one whose time has passed unanswered no longer waiting: it cannot be approved, and another may be asked for. */
export function readBookings(rows: unknown, now = new Date()): DiaryBooking[] {
  return z
    .array(bookingSchema)
    .parse(rows ?? [])
    .map((b) => (b.status === 'waiting' && new Date(b.starts_at) <= now ? { ...b, status: 'lapsed' } : b))
}

const COLUMNS = 'id, keeper_id, keeper_name, asked_by, asked_by_name, starts_at, ends_at, about, how, status, reply, entry_id, created_at'

/** The requests for one keeper's time: theirs to answer, or an Admin's who opens their diary. Row security keeps them to those. */
export async function fetchKeeperBookings(keeper: string): Promise<DiaryBooking[]> {
  const { data, error } = await supabase.from('diary_bookings').select(COLUMNS).eq('keeper_id', keeper).order('starts_at')
  if (error) throw error
  return readBookings(data)
}

/** Your own requests, newest first. */
export async function fetchMyBookings(me: string): Promise<DiaryBooking[]> {
  const { data, error } = await supabase.from('diary_bookings').select(COLUMNS).eq('asked_by', me).order('starts_at', { ascending: false })
  if (error) throw error
  return readBookings(data)
}

/** Where one of your waiting requests stands in the keeper's queue (0381): numbers only, never who. */
export interface QueuePlace {
  place: number
  waiting: number
  sameTimeBefore: number
}

/** Your waiting requests' places, by request. The keeper answers in the order people asked. */
export async function fetchMyQueue(): Promise<Map<string, QueuePlace>> {
  const { data, error } = await supabase.rpc('diary_queue')
  if (error) throw error
  const rows = z.array(z.object({ booking: z.string(), place: z.number(), waiting: z.number(), same_time_before: z.number() })).parse(data ?? [])
  return new Map(rows.map((r) => [r.booking, { place: r.place, waiting: r.waiting, sameTimeBefore: r.same_time_before }]))
}

/** 1st, 2nd, 3rd, 4th … 11th, 12th, 13th … 21st. */
export function ordinal(n: number): string {
  const tens = n % 100
  const suffix = tens >= 11 && tens <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'
  return `${n}${suffix}`
}

/** What a waiting request says of its place: how many asked before you, and whether any of them want the same time. */
export function queueLine(q: QueuePlace): { line: string; sameTime: string | null } {
  const before = q.place - 1
  const line = `${ordinal(q.place)} in the queue: ${before === 0 ? 'nobody' : before === 1 ? '1 person' : `${before} people`} asked before you`
  const sameTime =
    q.sameTimeBefore === 0
      ? null
      : q.sameTimeBefore === 1
        ? 'Somebody ahead of you asked for the same time. If they are given it, you are told, and you can ask for another.'
        : `${q.sameTimeBefore} people ahead of you asked for the same time. If one of them is given it, you are told, and you can ask for another.`
  return { line, sameTime }
}

export interface FreeSlot {
  start: Date
  end: Date
}

/** A keeper's free time between two moments: what they marked Free, less anything else in the diary. */
export async function fetchFreeSlots(keeper: string, from: Date, to: Date): Promise<FreeSlot[]> {
  const { data, error } = await supabase.rpc('diary_free_slots', { p_keeper: keeper, p_from: from.toISOString(), p_to: to.toISOString() })
  if (error) throw error
  return onTheMark(
    z
      .array(z.object({ starts_at: z.string(), ends_at: z.string() }))
      .parse(data ?? [])
      .map((s) => ({ start: new Date(s.starts_at), end: new Date(s.ends_at) })),
  )
}

/**
 * Free time as it can be asked for: starting on a five-minute mark, and five
 * minutes long at least. The database begins free time two hours from this
 * very moment (`diary_free_slots`), so free time that had already started
 * came back starting at 03:04:37. A tap on it snapped to 03:00, which is not
 * inside, and was told to "choose a time in the green" while pressing the
 * green; and a meeting at 03:04:37 would not be on the marks a request must
 * be on (the Owner's screenshot, 12 December 2026).
 */
export function onTheMark(slots: FreeSlot[]): FreeSlot[] {
  const mark = BOOKING_RULES.minMinutes * 60_000
  return slots
    .map((s) => ({ start: new Date(Math.ceil(s.start.getTime() / mark) * mark), end: s.end }))
    .filter((s) => s.end.getTime() - s.start.getTime() >= mark)
}

/** Whose diary has time to ask for: everybody who keeps one and has free time ahead, but you. */
export async function fetchBookable(): Promise<{ id: string; name: string }[]> {
  const { data, error } = await supabase.rpc('diary_bookable')
  if (error) throw error
  return z.array(z.object({ id: z.string(), name: z.string() })).parse(data ?? [])
}

export async function requestBooking(keeper: string, start: Date, end: Date, about: string, how: MeetingHow): Promise<string> {
  const { data, error } = await supabase.rpc('diary_book_request', {
    p_keeper: keeper,
    p_start: start.toISOString(),
    p_end: end.toISOString(),
    p_about: about,
    p_how: how,
  })
  if (error) throw error
  return String(data)
}

export async function decideBooking(id: string, approve: boolean, reply: string | null): Promise<void> {
  const { error } = await supabase.rpc('diary_book_decide', { p_booking: id, p_approve: approve, p_reply: reply })
  if (error) throw error
}

export async function cancelBooking(id: string): Promise<void> {
  const { error } = await supabase.rpc('diary_book_cancel', { p_booking: id })
  if (error) throw error
}

/** Time in a keeper's diary that somebody else has asked for, or been given (0382): when, never who. */
export interface TakenBlock {
  start: Date
  end: Date
  state: 'waiting' | 'booked'
}

/** What other people have asked for or been given in a keeper's diary, between two moments. Your own are not in it. */
export async function fetchTaken(keeper: string, from: Date, to: Date): Promise<TakenBlock[]> {
  const { data, error } = await supabase.rpc('diary_taken', { p_keeper: keeper, p_from: from.toISOString(), p_to: to.toISOString() })
  if (error) throw error
  return z
    .array(z.object({ starts_at: z.string(), ends_at: z.string(), state: z.enum(['waiting', 'booked']) }))
    .parse(data ?? [])
    .map((t) => ({ start: new Date(t.starts_at), end: new Date(t.ends_at), state: t.state }))
}

/** Whether a time runs into none that somebody else is waiting on. A booked time is no longer free time, so it is never chosen. */
export function clearOf(taken: TakenBlock[], start: Date, end: Date): boolean {
  return !taken.some((t) => t.state === 'waiting' && t.start < end && t.end > start)
}

/**
 * Other times to offer somebody whose choice runs into a request already
 * waiting: up to `n` of the same length, in free time nobody has asked
 * for, nearest to what they chose. On the quarter hour where the free time
 * allows; where only the odd minutes fit, from where it starts.
 */
export function otherTimes(slots: FreeSlot[], taken: TakenBlock[], wanted: Date, minutes: number, n = 3): { slot: FreeSlot; start: Date; end: Date }[] {
  const length = minutes * 60_000
  const quarter = BOOKING_RULES.stepMinutes * 60_000
  const waiting = taken.filter((t) => t.state === 'waiting').sort((a, b) => a.start.getTime() - b.start.getTime())
  const found: { slot: FreeSlot; start: Date; end: Date }[] = []
  for (const slot of slots) {
    // The slot, less what is waited on: the stretches still clear.
    let from = slot.start.getTime()
    const clear: [number, number][] = []
    for (const t of waiting) {
      if (t.end.getTime() <= from || t.start.getTime() >= slot.end.getTime()) continue
      if (t.start.getTime() > from) clear.push([from, t.start.getTime()])
      from = Math.max(from, t.end.getTime())
    }
    if (from < slot.end.getTime()) clear.push([from, slot.end.getTime()])
    for (const [a, b] of clear) {
      const onQuarter = Math.ceil(a / quarter) * quarter
      const first = onQuarter + length <= b ? onQuarter : a
      for (let t = first; t + length <= b; t += Math.max(length, quarter)) found.push({ slot, start: new Date(t), end: new Date(t + length) })
    }
  }
  const near = (t: { start: Date }) => Math.abs(t.start.getTime() - wanted.getTime())
  return found
    .filter((t) => t.start.getTime() !== wanted.getTime())
    .sort((x, y) => near(x) - near(y) || x.start.getTime() - y.start.getTime())
    .slice(0, n)
    .sort((x, y) => x.start.getTime() - y.start.getTime())
}

/** When a meeting in a free slot may start: where the slot starts, and each quarter hour in it with five minutes to spare. */
export function startsIn(slot: FreeSlot): Date[] {
  const quarter = BOOKING_RULES.stepMinutes * 60_000
  const least = BOOKING_RULES.minMinutes * 60_000
  const out: number[] = []
  if (slot.start.getTime() + least <= slot.end.getTime()) out.push(slot.start.getTime())
  for (let t = Math.ceil(slot.start.getTime() / quarter) * quarter; t + least <= slot.end.getTime(); t += quarter) if (t !== slot.start.getTime()) out.push(t)
  return out.map((t) => new Date(t))
}

/** How long a meeting may be, with so many minutes of the free time left. */
export function lengthsFor(longest: number): number[] {
  return [5, 10, 15, 30, 45, 60, 90, 120].filter((m) => m <= Math.min(longest, BOOKING_RULES.maxMinutes))
}

/** Snap a moment down to the quarter hour. */
export function toStep(d: Date): Date {
  const step = BOOKING_RULES.stepMinutes * 60_000
  return new Date(Math.floor(d.getTime() / step) * step)
}

/**
 * The meeting a press or a drag on the free time asks for: inside the free
 * slot it began in (or reaches into), on the quarter hour or where the free
 * time starts, half an hour unless more was dragged, two hours at most.
 * Null when it touches no free time.
 */
export function meetingFrom(slots: FreeSlot[], start: Date, end: Date): { slot: FreeSlot; start: Date; end: Date } | null {
  // The free time the press began in; or, where it began just before free time that starts part of the way into
  // a quarter hour (03:05, the grid snapping the press to 03:00), the free time it reaches into.
  const slot = slots.find((s) => s.start <= start && s.end > start) ?? slots.find((s) => s.start > start && s.start < end)
  if (!slot) return null
  const from = new Date(Math.max(toStep(start).getTime(), slot.start.getTime()))
  const wanted = end.getTime() - start.getTime() > 30 * 60_000 ? end : new Date(from.getTime() + 30 * 60_000)
  const to = new Date(Math.min(wanted.getTime(), slot.end.getTime(), from.getTime() + BOOKING_RULES.maxMinutes * 60_000))
  return to > from ? { slot, start: from, end: to } : null
}

/** Whether a request may still be cancelled by whoever asked: while it waits, or until a booked one begins. */
export function mayCancel(b: Pick<DiaryBooking, 'status' | 'starts_at'>, now: Date): boolean {
  return b.status === 'waiting' || (b.status === 'approved' && new Date(b.starts_at) > now)
}

/** "Tuesday 8 December, 10:00–10:30". */
export function meetingWhen(start: Date, end: Date): string {
  const t = (d: Date) => d.toLocaleTimeString(READER_LOCALE, { hour: '2-digit', minute: '2-digit' })
  return `${start.toLocaleDateString(READER_LOCALE, { weekday: 'long', day: 'numeric', month: 'long' })}, ${t(start)}–${t(end)}`
}
