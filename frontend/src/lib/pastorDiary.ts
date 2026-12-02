import { z } from 'zod'
import { supabase } from './supabaseClient'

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
    .select('id, kind, title, starts_at, ends_at, all_day, place, notes, repeat_weekly_until, added_by')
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
}

/** Every time an entry falls between `from` and `to`, repeats included, in order. */
export function occurrencesBetween(entries: PastorDiaryEntry[], from: Date, to: Date): Occurrence[] {
  const out: Occurrence[] = []
  for (const entry of entries) {
    const first = new Date(entry.starts_at)
    const length = new Date(entry.ends_at).getTime() - first.getTime()
    // Up to the end of the "until" day; once, for an entry that does not repeat.
    const last = entry.repeat_weekly_until ? plusDays(dayStart(entry.repeat_weekly_until), 1) : null
    for (let i = 0; i < 520; i++) {
      const start = plusDays(first, 7 * i)
      if (i > 0 && (!last || start >= last)) break
      if (start >= to) break
      const end = new Date(start.getTime() + length)
      if (end > from) out.push({ entry, start, end, key: `${entry.id}:${i}` })
      if (!last) break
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
  const t = (d: Date) => d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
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
  /** Every week until this date, or "" for once. */
  repeatUntil: string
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
    repeatUntil: e.repeat_weekly_until ?? '',
  }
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

/** Add an entry to a diary — the keeper's own, or theirs by whoever may open it — or change one. */
export async function saveDiaryEntry(d: DiaryDraft, id: string | undefined, keeper: string): Promise<void> {
  const times = draftTimes(d)
  if (!times) throw new Error('The end has to be after the start.')
  const row = {
    kind: d.kind,
    title: d.title.trim() || KIND_LABEL[d.kind],
    starts_at: times.start.toISOString(),
    ends_at: times.end.toISOString(),
    all_day: d.allDay,
    place: d.place.trim() || null,
    notes: d.notes.trim() || null,
    repeat_weekly_until: d.repeatUntil || null,
  }
  const { error } = id ? await supabase.from('diary_entries').update(row).eq('id', id) : await supabase.from('diary_entries').insert({ ...row, owner_id: keeper })
  if (error) throw error
}

export async function deleteDiaryEntry(id: string): Promise<void> {
  const { error } = await supabase.from('diary_entries').delete().eq('id', id)
  if (error) throw error
}
