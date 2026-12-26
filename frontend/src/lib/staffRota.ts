import { z } from 'zod'
import { supabase } from './supabaseClient'
import { addDays } from './dateRange'
import { formatDuration } from './duration'
import { nameToSave } from './personName'
import type { Fault } from './usePutRight'
import type { ExportSheet } from './volunteerExport'

/*
 * The church staff's rota and time sheets (0418): who is on the staff, what
 * each is down to work, what they worked, and a week signed off once it is
 * right. The database holds the same rules as `shiftProblems` and refuses
 * the same things; here they are said beside the box.
 *
 * Every time is the church's wall clock, with no date in it: 09:00 is 09:00
 * whatever the reader's own zone.
 * shortcut: a shift worked through the night the clocks change is an hour
 * out, upgrade if anybody on the staff works nights.
 */

/** Every query here starts with this, so one live message refreshes them all. */
export const STAFF_ROTA_KEY = ['staff-rota'] as const

export type ShiftKind = 'work' | 'holiday' | 'sick' | 'off'
export const KIND_LABEL: Record<ShiftKind, string> = { work: 'Work', holiday: 'Holiday', sick: 'Sick', off: 'Day off' }

/** "09:00:00" as the database sends it, "09:00" as the time boxes hold it. */
const clock = z.string().transform((t) => t.slice(0, 5)).nullable()

const staffSchema = z.object({
  id: z.string(),
  user_id: z.string().nullable(),
  name: z.string(),
  job_title: z.string().nullable(),
  weekly_hours: z.number().nullable(),
  active: z.boolean(),
})
const shiftSchema = z.object({
  id: z.string(),
  staff_id: z.string(),
  day: z.string(),
  kind: z.enum(['work', 'holiday', 'sick', 'off']),
  starts: clock,
  ends: clock,
  break_minutes: z.number(),
  note: z.string().nullable(),
  worked_starts: clock,
  worked_ends: clock,
  worked_break: z.number().nullable(),
})
const signedSchema = z.object({ staff_id: z.string(), week: z.string(), approved_name: z.string().nullable(), approved_at: z.string() })

export type StaffMember = z.infer<typeof staffSchema>
export type StaffShift = z.infer<typeof shiftSchema>
export type SignedWeek = z.infer<typeof signedSchema>
export interface StaffRota {
  staff: StaffMember[]
  shifts: StaffShift[]
  signed: SignedWeek[]
}

// -- days ---------------------------------------------------------------------------------

/** The Monday of the week a day is in. */
export function mondayOf(iso: string): string {
  return addDays(iso, -((new Date(`${iso}T12:00:00`).getDay() + 6) % 7))
}

export const weekDays = (monday: string): string[] => Array.from({ length: 7 }, (_, i) => addDays(monday, i))

// -- hours --------------------------------------------------------------------------------

function minutesOf(starts: string | null, ends: string | null, rest: number | null): number {
  if (!starts || !ends) return 0
  const at = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
  return at(ends) - at(starts) - (rest ?? 0)
}

/** Minutes down to work, the break taken off. A holiday, a sick day or a day off is none. */
export const plannedMinutes = (s: StaffShift): number => (s.kind === 'work' ? minutesOf(s.starts, s.ends, s.break_minutes) : 0)
export const workedMinutes = (s: StaffShift): number => minutesOf(s.worked_starts, s.worked_ends, s.worked_break)

export interface StaffTotals {
  planned: number
  worked: number
  holidays: number
  sick: number
  /** Work days with nothing said yet of what was worked: a week with one is not signed off. */
  toFill: StaffShift[]
}

export function staffTotals(shifts: StaffShift[]): StaffTotals {
  const daysOf = (kind: ShiftKind) => new Set(shifts.filter((s) => s.kind === kind).map((s) => s.day)).size
  return {
    planned: shifts.reduce((sum, s) => sum + plannedMinutes(s), 0),
    worked: shifts.reduce((sum, s) => sum + workedMinutes(s), 0),
    holidays: daysOf('holiday'),
    sick: daysOf('sick'),
    toFill: shifts.filter((s) => s.kind === 'work' && !s.worked_starts),
  }
}

/**
 * A week against the contract, in words: by what was worked once every work
 * day says, and by the plan until then. Null with no contracted hours to
 * hold it to. Holidays and sick days are said beside it, never as hours.
 */
export function balanceWords(t: StaffTotals, weeklyHours: number | null): string | null {
  if (weeklyHours === null) return null
  const byWorked = t.toFill.length === 0
  const over = (byWorked ? t.worked : t.planned) - Math.round(weeklyHours * 60)
  const said = over === 0 ? 'as contracted' : `${formatDuration(Math.abs(over))} ${over > 0 ? 'over' : 'under'}`
  const days = (n: number, what: string) => (n > 0 ? `${n} ${n === 1 ? `${what} day` : `${what} days`}` : null)
  const away = [days(t.holidays, 'holiday'), days(t.sick, 'sick')].filter(Boolean).join(' and ')
  return `${byWorked ? 'Worked' : 'Planned'} ${said}${away ? `, with ${away}` : ''}`
}

// -- putting a day down ---------------------------------------------------------------------

/** A day as its form holds it: times "" where there are none, breaks as typed. */
export interface ShiftDraft {
  id: string | null
  staff_id: string
  day: string
  kind: ShiftKind
  starts: string
  ends: string
  rest: string
  note: string
  worked_starts: string
  worked_ends: string
  worked_rest: string
}

export function draftOf(staffId: string, day: string, s: StaffShift | null): ShiftDraft {
  return {
    id: s?.id ?? null,
    staff_id: staffId,
    day,
    kind: s?.kind ?? 'work',
    starts: s?.starts ?? '',
    ends: s?.ends ?? '',
    rest: s?.break_minutes ? String(s.break_minutes) : '',
    note: s?.note ?? '',
    worked_starts: s?.worked_starts ?? '',
    worked_ends: s?.worked_ends ?? '',
    worked_rest: s?.worked_break ? String(s.worked_break) : '',
  }
}

export const asPlanned = (d: ShiftDraft): ShiftDraft => ({ ...d, worked_starts: d.starts, worked_ends: d.ends, worked_rest: d.rest })

export type ShiftSpot = 'starts' | 'ends' | 'rest' | 'worked_starts' | 'worked_ends' | 'worked_rest'

/** What the database would refuse, and hours counted twice. `others` is what else that person has down that day. */
export function shiftProblems(d: ShiftDraft, others: StaffShift[]): Fault<ShiftSpot>[] {
  if (d.kind !== 'work') return []
  const wrong: Fault<ShiftSpot>[] = []
  const check = (spots: [ShiftSpot, ShiftSpot, ShiftSpot], starts: string, ends: string, rest: string, verb: [string, string], taken: [string | null, string | null][]) => {
    if (!starts) wrong.push({ spot: spots[0], text: `Say when ${verb[0]}.` })
    if (!ends) wrong.push({ spot: spots[1], text: `Say when ${verb[1]}.` })
    if (starts && ends && ends <= starts) {
      wrong.push({ spot: spots[1], text: 'The end has to be after the start. Past midnight, put the rest down on the next day.' })
    } else if (starts && ends && taken.some(([a, b]) => a && b && starts < b && a < ends)) {
      wrong.push({ spot: spots[0], text: 'That overlaps another shift that day.' })
    }
    if (!/^\d*$/.test(rest.trim()) || Number(rest) > 480) wrong.push({ spot: spots[2], text: 'A break is in whole minutes, 480 at most.' })
    else if (starts && ends > starts && minutesOf(starts, ends, Number(rest)) <= 0) wrong.push({ spot: spots[2], text: 'The break has to be shorter than the shift.' })
  }
  check(['starts', 'ends', 'rest'], d.starts, d.ends, d.rest, ['the shift starts', 'the shift ends'], others.map((s) => [s.starts, s.ends]))
  if (d.worked_starts || d.worked_ends) {
    check(['worked_starts', 'worked_ends', 'worked_rest'], d.worked_starts, d.worked_ends, d.worked_rest, ['they started', 'they finished'], others.map((s) => [s.worked_starts, s.worked_ends]))
  }
  return wrong
}

/** A day as the database keeps it: no times on anything but work, and no break where nothing was worked. */
export function shiftRow(d: ShiftDraft) {
  const work = d.kind === 'work'
  const worked = work && !!d.worked_starts
  return {
    staff_id: d.staff_id,
    day: d.day,
    kind: d.kind,
    starts: work ? d.starts : null,
    ends: work ? d.ends : null,
    break_minutes: work ? Number(d.rest) : 0,
    note: d.note.trim() || null,
    worked_starts: worked ? d.worked_starts : null,
    worked_ends: worked ? d.worked_ends : null,
    worked_break: worked ? Number(d.worked_rest) : null,
  }
}

/** "37.5" as hours a week; null for none given, undefined for something that is not hours. */
export function parseWeeklyHours(typed: string): number | null | undefined {
  const text = typed.trim().replace(',', '.')
  if (!text) return null
  return /^\d{1,3}(\.\d{1,2})?$/.test(text) && Number(text) <= 100 ? Number(text) : undefined
}

// -- reading and saving -----------------------------------------------------------------------

const PAGE = 1000

/** Everybody on the staff, off the list too, and every shift and sign-off from one day to another. */
export async function fetchStaffRota(from: string, to: string): Promise<StaffRota> {
  const every = async (page: (first: number, last: number) => PromiseLike<{ data: unknown[] | null; error: unknown }>) => {
    const rows: unknown[] = []
    // A thousand at a time: the API hands back no more than that in one answer, and a year's export is more.
    for (let at = 0; ; at += PAGE) {
      const { data, error } = await page(at, at + PAGE - 1)
      if (error) throw error
      rows.push(...(data ?? []))
      if ((data ?? []).length < PAGE) return rows
    }
  }
  const [staff, shifts, signed] = await Promise.all([
    supabase.from('church_staff').select('id, user_id, name, job_title, weekly_hours, active').order('name'),
    every((first, last) =>
      supabase
        .from('staff_shifts')
        .select('id, staff_id, day, kind, starts, ends, break_minutes, note, worked_starts, worked_ends, worked_break')
        .gte('day', from)
        .lte('day', to)
        .order('day')
        .order('starts')
        .order('id')
        .range(first, last),
    ),
    every((first, last) =>
      supabase.from('staff_weeks').select('staff_id, week, approved_name, approved_at').gte('week', mondayOf(from)).lte('week', to).order('week').order('staff_id').range(first, last),
    ),
  ])
  if (staff.error) throw staff.error
  return { staff: z.array(staffSchema).parse(staff.data ?? []), shifts: z.array(shiftSchema).parse(shifts), signed: z.array(signedSchema).parse(signed) }
}

/** An update that found no row says nothing is wrong: said here instead, or a change would be lost without a word. */
function mustChange(rows: unknown[] | null): void {
  // P0001 is how the database's own sentences arrive (lib/humanError).
  if (!rows?.length) throw Object.assign(new Error('That is no longer there. Somebody else may have removed it.'), { code: 'P0001' })
}

export async function saveShift(d: ShiftDraft): Promise<void> {
  if (!d.id) {
    const { error } = await supabase.from('staff_shifts').insert(shiftRow(d))
    if (error) throw error
    return
  }
  const { data, error } = await supabase.from('staff_shifts').update(shiftRow(d)).eq('id', d.id).select('id')
  if (error) throw error
  mustChange(data)
}

export async function removeShift(id: string): Promise<void> {
  const { error } = await supabase.from('staff_shifts').delete().eq('id', id)
  if (error) throw error
}

export async function saveStaffMember(id: string | null, m: Pick<StaffMember, 'user_id' | 'name' | 'job_title' | 'weekly_hours'>): Promise<void> {
  const row = { ...m, name: nameToSave(m.name), job_title: m.job_title?.trim() || null }
  if (!id) {
    const { error } = await supabase.from('church_staff').insert(row)
    if (error) throw error
    return
  }
  const { data, error } = await supabase.from('church_staff').update(row).eq('id', id).select('id')
  if (error) throw error
  mustChange(data)
}

/** Off the list, or back on it. Their hours stay either way. */
export async function setStaffActive(id: string, active: boolean): Promise<void> {
  const { data, error } = await supabase.from('church_staff').update({ active }).eq('id', id).select('id')
  if (error) throw error
  mustChange(data)
}

export async function signOffWeek(staffId: string, week: string): Promise<void> {
  const { error } = await supabase.from('staff_weeks').insert({ staff_id: staffId, week })
  // Somebody else signed it a moment ago: it is signed, which is what was asked.
  if (error && error.code !== '23505') throw error
}

export async function takeSignOffBack(staffId: string, week: string): Promise<void> {
  const { error } = await supabase.from('staff_weeks').delete().eq('staff_id', staffId).eq('week', week)
  if (error) throw error
}

/** The plan of the week before onto this one, for everybody with nothing down yet. Answers how many days were put down. */
export async function copyLastWeek(week: string): Promise<number> {
  const { data, error } = await supabase.rpc('staff_copy_week', { p_from: addDays(week, -7), p_to: week })
  if (error) throw error
  return z.number().parse(data)
}

// -- the time sheet ---------------------------------------------------------------------------

/** Hours as a spreadsheet adds them: 7.5, not "7h 30m". */
const hours = (minutes: number) => Math.round((minutes / 60) * 100) / 100

export function staffSheets({ staff, shifts, signed }: StaffRota): ExportSheet[] {
  const signer = new Map(signed.map((w) => [`${w.staff_id} ${w.week}`, w]))
  return [
    {
      name: 'Time sheet',
      columns: [
        { label: 'Name', width: 24 },
        { label: 'Day', width: 11 },
        { label: 'What', width: 9 },
        { label: 'Planned start', width: 13 },
        { label: 'Planned end', width: 12 },
        { label: 'Planned break (minutes)', width: 22 },
        { label: 'Planned hours', width: 13 },
        { label: 'Started', width: 9 },
        { label: 'Finished', width: 9 },
        { label: 'Break taken (minutes)', width: 20 },
        { label: 'Hours worked', width: 13 },
        { label: 'Note', width: 34 },
        { label: 'Signed off by', width: 22 },
      ],
      rows: staff.flatMap((m) =>
        shifts
          .filter((s) => s.staff_id === m.id)
          .map((s) => {
            const work = s.kind === 'work'
            const worked = !!s.worked_starts
            const week = signer.get(`${m.id} ${mondayOf(s.day)}`)
            return [
              m.name,
              s.day,
              KIND_LABEL[s.kind],
              s.starts,
              s.ends,
              work ? s.break_minutes : null,
              work ? hours(plannedMinutes(s)) : null,
              s.worked_starts,
              s.worked_ends,
              worked ? (s.worked_break ?? 0) : null,
              worked ? hours(workedMinutes(s)) : null,
              s.note,
              week ? (week.approved_name ?? 'Signed off') : null,
            ]
          }),
      ),
    },
    {
      name: 'Totals',
      columns: [
        { label: 'Name', width: 24 },
        { label: 'Job title', width: 22 },
        { label: 'Contracted hours a week', width: 23 },
        { label: 'Planned hours', width: 13 },
        { label: 'Hours worked', width: 13 },
        { label: 'Holiday days', width: 12 },
        { label: 'Sick days', width: 10 },
        { label: 'Shifts to fill in', width: 15 },
        { label: 'Weeks signed off', width: 16 },
      ],
      rows: staff
        .map((m) => ({ m, theirs: shifts.filter((s) => s.staff_id === m.id) }))
        // Somebody off the list is on it only for the days they were here.
        .filter(({ m, theirs }) => m.active || theirs.length > 0)
        .map(({ m, theirs }) => {
          const t = staffTotals(theirs)
          return [m.name, m.job_title, m.weekly_hours, hours(t.planned), hours(t.worked), t.holidays, t.sick, t.toFill.length, signed.filter((w) => w.staff_id === m.id).length]
        }),
    },
  ]
}
