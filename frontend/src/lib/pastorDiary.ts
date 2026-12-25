import { z } from 'zod'
import { supabase } from './supabaseClient'
import { READER_LOCALE } from './readerLocale'

/**
 * The Pastor's Diary (0354): a diary of one's own — appointments, and when
 * one is free or unavailable — which nobody else reads. Kept by whoever
 * holds `diary.keep` (a Pastor out of the box). The church's services and
 * events are drawn beside it from where they already are (lib/churchDiary).
 *
 * Times are the phone's local time, as a paper diary's are: an entry made
 * for 10:00 is 10:00, and one that repeats weekly stays at 10:00 when the
 * clocks change.
 */

export const PASTOR_DIARY_KEY = ['pastor-diary'] as const

export const DIARY_KINDS = ['appointment', 'unavailable', 'available'] as const
export type DiaryKindOwn = (typeof DIARY_KINDS)[number]
export const KIND_LABEL: Record<DiaryKindOwn, string> = { appointment: 'Appointment', unavailable: 'Unavailable', available: 'Free' }

const entrySchema = z.object({
  id: z.string(),
  kind: z.enum(DIARY_KINDS),
  title: z.string(),
  starts_at: z.string(),
  ends_at: z.string(),
  all_day: z.boolean(),
  place: z.string().nullable(),
  notes: z.string().nullable(),
  repeat_weekly_until: z.string().nullable(),
  // Which days of the week it repeats on (0362), 1 Monday … 7 Sunday; none is the day it starts. Every week, or every other.
  repeat_days: z.array(z.number()).nullable().optional(),
  repeat_every: z.number().optional(),
  // The days a repeat skips (0375): one taken out, or changed and written as an entry of its own.
  repeat_except: z.array(z.string()).nullable().optional(),
  // Who wrote it (0356): the keeper, or the Owner, who keeps the diary with them. Absent from an answer older than that.
  added_by: z.string().nullable().optional(),
})
export type PastorDiaryEntry = z.infer<typeof entrySchema>

/**
 * One person's diary: their own, or — for the Owner, the only other who
 * may (0356) — the diary of whoever keeps one. Row security gives nobody
 * else anybody's.
 */
export async function fetchPastorDiary(keeper: string): Promise<PastorDiaryEntry[]> {
  const { data, error } = await supabase
    .from('diary_entries')
    .select('id, kind, title, starts_at, ends_at, all_day, place, notes, repeat_weekly_until, repeat_days, repeat_every, repeat_except, added_by')
    .eq('owner_id', keeper)
    .order('starts_at')
  if (error) throw error
  return z.array(entrySchema).parse(data)
}

// -- days and weeks, in local time -----------------------------------------------------

/** "2026-12-02" for a local date. */
export function localIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
/** Local midnight of an ISO date. */
export function dayStart(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}
/** The same wall-clock time `days` later, whatever the clocks did in between. */
export function plusDays(d: Date, days: number): Date {
  const out = new Date(d)
  out.setDate(out.getDate() + days)
  return out
}
/** The Monday that starts the week a day is in. */
export function weekOf(d: Date): Date {
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  return plusDays(start, -((start.getDay() + 6) % 7))
}

// -- what is on ------------------------------------------------------------------------

export interface Occurrence {
  entry: PastorDiaryEntry
  start: Date
  end: Date
  /** Unique per occurrence: an entry repeated weekly is one entry on several days. */
  key: string
  /** The local day it starts on: which one of a repeat this is (0375). */
  day: string
}

/** 1 Monday … 7 Sunday, as the database counts the days of the week. */
export const isoDay = (d: Date) => ((d.getDay() + 6) % 7) + 1

/**
 * Every time an entry falls between `from` and `to`, repeats included, in
 * order. A repeat falls on each of its days of the week (0362: the day it
 * starts, unless it names others), every week or every other week counted
 * from the week it starts, until the end of its "until" day, less the
 * days taken out of it (0375) — the same rule as diary_occurrences() in
 * the database. The day it starts is always one of them, as it is there.
 */
export function occurrencesBetween(entries: PastorDiaryEntry[], from: Date, to: Date): Occurrence[] {
  const out: Occurrence[] = []
  for (const entry of entries) {
    const first = new Date(entry.starts_at)
    const length = new Date(entry.ends_at).getTime() - first.getTime()
    if (!entry.repeat_weekly_until) {
      if (first < to && first.getTime() + length > from.getTime()) out.push({ entry, start: first, end: new Date(first.getTime() + length), key: `${entry.id}:0`, day: localIso(first) })
      continue
    }
    const last = plusDays(dayStart(entry.repeat_weekly_until), 1)
    const days = entry.repeat_days?.length ? entry.repeat_days : [isoDay(first)]
    const every = entry.repeat_every === 2 ? 2 : 1
    const firstWeek = weekOf(first).getTime()
    // From a month before the span (an entry may last that long), a day at a time, as far as the span or the last day.
    const firstDay = new Date(first.getFullYear(), first.getMonth(), first.getDate())
    const skipped = new Set(entry.repeat_except ?? [])
    let day = from > plusDays(firstDay, 32) ? plusDays(new Date(from.getFullYear(), from.getMonth(), from.getDate()), -32) : firstDay
    for (let i = 0; i < 800 && day < to && day < last; i++, day = plusDays(day, 1)) {
      const iso = localIso(day)
      if (skipped.has(iso)) continue
      if (day.getTime() !== firstDay.getTime()) {
        if (!days.includes(isoDay(day))) continue
        const weeks = Math.round((weekOf(day).getTime() - firstWeek) / (7 * 86_400_000))
        if (weeks % every !== 0) continue
      }
      const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), first.getHours(), first.getMinutes())
      if (start < first) continue
      const end = new Date(start.getTime() + length)
      if (start < to && end > from) out.push({ entry, start, end, key: `${entry.id}:${iso}`, day: iso })
    }
  }
  return out.sort((a, b) => a.start.getTime() - b.start.getTime() || a.end.getTime() - b.end.getTime())
}

/** The occurrences on one local day, an all-day one first. */
export function onDay(occurrences: Occurrence[], iso: string): Occurrence[] {
  const from = dayStart(iso)
  const to = plusDays(from, 1)
  return occurrences.filter((o) => o.start < to && o.end > from).sort((a, b) => Number(b.entry.all_day) - Number(a.entry.all_day) || a.start.getTime() - b.start.getTime())
}

/** Where the diary has its keeper now: unavailable outranks an appointment, which outranks free time. */
export function standingNow(occurrences: Occurrence[], now: Date): Occurrence | null {
  const rank: Record<DiaryKindOwn, number> = { unavailable: 0, appointment: 1, available: 2 }
  const covering = occurrences.filter((o) => o.start <= now && o.end > now)
  return covering.sort((a, b) => rank[a.entry.kind] - rank[b.entry.kind] || a.end.getTime() - b.end.getTime())[0] ?? null
}

/** What starts next, from what is given (today and tomorrow, on the page): the earliest not yet begun. */
export function nextUp(occurrences: Occurrence[], now: Date): Occurrence | null {
  return occurrences.filter((o) => o.start > now).sort((a, b) => a.start.getTime() - b.start.getTime())[0] ?? null
}

/** "10:00" for a time, "10:00–11:30" for a span on one day, "All day" for a whole day. */
export function timesOf(o: Pick<Occurrence, 'start' | 'end' | 'entry'>): string {
  if (o.entry.all_day) return 'All day'
  const t = (d: Date) => d.toLocaleTimeString(READER_LOCALE, { hour: '2-digit', minute: '2-digit' })
  return `${t(o.start)}–${t(o.end)}`
}

// -- writing it ------------------------------------------------------------------------

export interface DiaryDraft {
  kind: DiaryKindOwn
  title: string
  /** The first day, and the last for a run of whole days. */
  date: string
  endDate: string
  allDay: boolean
  /** "HH:MM", for a timed entry. */
  startTime: string
  endTime: string
  place: string
  notes: string
  /** How it repeats (0362), and until when; "" for once. */
  repeat: DiaryRepeat
  repeatUntil: string
  /** A repeat with no last day (0382): repeatUntil is then not read. */
  repeatForever: boolean
}

/**
 * The "until" of a repeat that has no last day (0382). A repeating entry is
 * one whose repeat_weekly_until is set, in the database and here, so "never
 * ends" is a day nothing reaches and not a null: everything that expands a
 * repeat stops at the end of the span it was asked for, long before this.
 */
export const NO_END = '9999-12-31'
export const neverEnds = (e: Pick<PastorDiaryEntry, 'repeat_weekly_until'>) => e.repeat_weekly_until === NO_END

/** How an entry repeats, as the sheet offers it. */
export const DIARY_REPEATS = ['none', 'daily', 'weekdays', 'weekly', 'fortnightly'] as const
export type DiaryRepeat = (typeof DIARY_REPEATS)[number]

/** "Every week on Tuesday", for a draft starting on a day. */
export function repeatLabel(r: DiaryRepeat, date: string): string {
  const day = date ? dayStart(date).toLocaleDateString(READER_LOCALE, { weekday: 'long' }) : 'that day'
  switch (r) {
    case 'none':
      return 'Doesn’t repeat'
    case 'daily':
      return 'Every day'
    case 'weekdays':
      return 'Every weekday (Monday to Friday)'
    case 'weekly':
      return `Every week on ${day}`
    case 'fortnightly':
      return `Every two weeks on ${day}`
  }
}

/** The columns a repeat is kept in. */
export function repeatColumns(r: DiaryRepeat): { repeat_days: number[] | null; repeat_every: number } {
  if (r === 'daily') return { repeat_days: [1, 2, 3, 4, 5, 6, 7], repeat_every: 1 }
  if (r === 'weekdays') return { repeat_days: [1, 2, 3, 4, 5], repeat_every: 1 }
  return { repeat_days: null, repeat_every: r === 'fortnightly' ? 2 : 1 }
}

/** How a saved entry repeats, as the sheet says it. */
export function repeatOf(e: Pick<PastorDiaryEntry, 'repeat_weekly_until' | 'repeat_days' | 'repeat_every'>): DiaryRepeat {
  if (!e.repeat_weekly_until) return 'none'
  const days = [...(e.repeat_days ?? [])].sort().join(',')
  if (days === '1,2,3,4,5,6,7') return 'daily'
  if (days === '1,2,3,4,5') return 'weekdays'
  return e.repeat_every === 2 ? 'fortnightly' : 'weekly'
}

/** A new entry's draft: a day, a time, how long, and what it is — from a drag on the grid, or Add. */
export function newDraft(start: Date, end: Date, kind: DiaryKindOwn = 'available'): DiaryDraft {
  const hm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  return {
    kind,
    title: '',
    date: localIso(start),
    endDate: localIso(start),
    allDay: false,
    startTime: hm(start),
    endTime: localIso(end) === localIso(start) ? hm(end) : '23:59',
    place: '',
    notes: '',
    repeat: 'none',
    // Three months on, if it is made to repeat.
    repeatUntil: localIso(plusDays(start, 91)),
    repeatForever: false,
  }
}

/** The next whole hour from now (between seven and nine), for an hour: what Add starts with on a day; ten o'clock another day. */
export function nextHourOn(iso: string, now: Date): { start: Date; end: Date } {
  const day = dayStart(iso)
  const today = localIso(now) === iso
  // Within a working day: never a suggestion of one in the morning.
  const next = now.getHours() + 1
  const hour = today ? (next < 7 ? 9 : Math.min(next, 21)) : 10
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour)
  return { start, end: new Date(start.getTime() + 3_600_000) }
}

/** The draft as the two instants it starts and ends; null when the end is not after the start. */
export function draftTimes(d: Pick<DiaryDraft, 'date' | 'endDate' | 'allDay' | 'startTime' | 'endTime'>): { start: Date; end: Date } | null {
  if (!d.date) return null
  if (d.allDay) {
    const last = d.endDate && d.endDate >= d.date ? d.endDate : d.date
    return { start: dayStart(d.date), end: plusDays(dayStart(last), 1) }
  }
  if (!d.startTime || !d.endTime) return null
  const [sh, sm] = d.startTime.split(':').map(Number)
  const [eh, em] = d.endTime.split(':').map(Number)
  const day = dayStart(d.date)
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), sh, sm)
  const end = new Date(day.getFullYear(), day.getMonth(), day.getDate(), eh, em)
  return end > start ? { start, end } : null
}

/** A saved entry as a draft, to change it. */
export function draftOf(e: PastorDiaryEntry): DiaryDraft {
  const start = new Date(e.starts_at)
  const end = new Date(e.ends_at)
  const hm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  return {
    kind: e.kind,
    title: e.title,
    date: localIso(start),
    endDate: e.all_day ? localIso(plusDays(end, -1)) : localIso(start),
    allDay: e.all_day,
    startTime: e.all_day ? '09:00' : hm(start),
    endTime: e.all_day ? '10:00' : hm(end),
    place: e.place ?? '',
    notes: e.notes ?? '',
    repeat: repeatOf(e),
    repeatUntil: e.repeat_weekly_until && !neverEnds(e) ? e.repeat_weekly_until : localIso(plusDays(start, 91)),
    repeatForever: neverEnds(e),
  }
}

// -- one of a repeat (0375) ------------------------------------------------------------

/** Which of a repeat a change is for: that day alone, that day and every one after it, or all of them. */
export const REPEAT_SCOPES = ['one', 'following', 'all'] as const
export type RepeatScope = (typeof REPEAT_SCOPES)[number]

/** The day a repeating entry starts on: its first. */
export const firstDayOf = (e: Pick<PastorDiaryEntry, 'starts_at'>) => localIso(new Date(e.starts_at))

/** A saved entry as a draft for one of its days: the same times and words, on that day. */
export function draftOn(e: PastorDiaryEntry, day: string): DiaryDraft {
  const whole = draftOf(e)
  const days = Math.round((dayStart(whole.endDate).getTime() - dayStart(whole.date).getTime()) / 86_400_000)
  return { ...whole, date: day, endDate: localIso(plusDays(dayStart(day), days)) }
}

/** The diaries the Owner may open (0356): everybody who keeps one, by name. Nobody else is given the list. */
export async function fetchDiaryKeepers(): Promise<{ id: string; name: string }[]> {
  const { data, error } = await supabase.rpc('diary_keepers')
  if (error) throw error
  return z.array(z.object({ id: z.string(), name: z.string() })).parse(data ?? [])
}

/** Who wrote entries in somebody else's diary, by name (0357): the Owner, or whoever may open it. */
export async function fetchWriterNames(ids: string[]): Promise<Record<string, string>> {
  if (!ids.length) return {}
  const { data, error } = await supabase.from('profiles').select('id, first_name, last_name').in('id', ids)
  if (error) throw error
  const rows = z.array(z.object({ id: z.string(), first_name: z.string().nullable(), last_name: z.string().nullable() })).parse(data ?? [])
  return Object.fromEntries(rows.map((r) => [r.id, `${r.first_name ?? ''} ${r.last_name ?? ''}`.trim()]))
}

/** A draft as the row it is kept in. */
function rowOf(d: DiaryDraft) {
  const times = draftTimes(d)
  if (!times) throw new Error('The end has to be after the start.')
  return {
    kind: d.kind,
    title: d.title.trim() || KIND_LABEL[d.kind],
    starts_at: times.start.toISOString(),
    ends_at: times.end.toISOString(),
    all_day: d.allDay,
    place: d.place.trim() || null,
    notes: d.notes.trim() || null,
    repeat_weekly_until: d.repeat === 'none' ? null : d.repeatForever ? NO_END : d.repeatUntil || null,
    ...repeatColumns(d.repeat),
  }
}

/** Add an entry to a diary — the keeper's own, or theirs by whoever may open it — or change one. */
export async function saveDiaryEntry(d: DiaryDraft, id: string | undefined, keeper: string): Promise<void> {
  const row = rowOf(d)
  const { error } = id ? await supabase.from('diary_entries').update(row).eq('id', id) : await supabase.from('diary_entries').insert({ ...row, owner_id: keeper })
  if (error) throw error
}

export async function deleteDiaryEntry(id: string): Promise<void> {
  const { error } = await supabase.from('diary_entries').delete().eq('id', id)
  if (error) throw error
}

/**
 * Change or take out part of a repeat (0375): one day of it, or a day and
 * every one after it. With a draft, that part is written again as the draft
 * says; with none it is only taken out. The database does both halves as
 * one, so a failure leaves the diary as it was.
 *
 * From its first day on is the whole entry: that is saveDiaryEntry or
 * deleteDiaryEntry, and the sheet sends it there.
 */
export async function changeRepeat(entry: PastorDiaryEntry, day: string, scope: 'one' | 'following', d: DiaryDraft | null): Promise<void> {
  const row = d ? rowOf(scope === 'one' ? { ...d, repeat: 'none' } : d) : null
  const { error } = await supabase.rpc('diary_repeat_change', { p_entry: entry.id, p_day: day, p_only: scope === 'one', p_new: row })
  if (error) throw error
}

/** Put a repeat back as it was before part of it was taken out: the days it skipped, and its last day. */
export async function restoreRepeat(entry: PastorDiaryEntry): Promise<void> {
  const { error } = await supabase
    .from('diary_entries')
    .update({ repeat_except: entry.repeat_except ?? null, repeat_weekly_until: entry.repeat_weekly_until })
    .eq('id', entry.id)
  if (error) throw error
}
