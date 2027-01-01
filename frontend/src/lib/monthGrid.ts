import { READER_LOCALE } from './readerLocale'

export interface MonthCell {
  iso: string // YYYY-MM-DD
  day: number
  inMonth: boolean
}

/** A date as YYYY-MM-DD, in this device's own day. */
export function toIso(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function todayIso(): string {
  return toIso(new Date())
}

/** How far past midnight a day still counts as the day before, for a service: four in the morning. */
export const SERVICE_DAY_TURNS_AT = 4

/**
 * The day a service list counts as today. It is the calendar day, except in the small hours, which belong to the
 * day before: a service that began in the evening and runs past midnight is still today's.
 *
 * The Owner, 1 January 2027, four minutes into the New Year service's last two hours: "Seems like someone deleted the
 * new year service ... it shouldn't be doing that because it's midnight. Because the service itself isn't over".
 * Nobody had deleted it. Every list of services kept the ones dated today or later, and at midnight the watchnight
 * service, dated 31 December and running until two, was dated yesterday: gone from the Dashboard, the planner, the
 * rota and the checklists while it was on, and its checklists locked as "another day's".
 *
 * The pages ask lib/useServiceDay, which holds the day open for as long as a service dated before it is still on, and
 * falls back to this for a service with no running order. Anything about the calendar (a date of birth, a form's
 * day, a birthday) asks todayIso().
 */
export function serviceDayIso(now: Date = new Date()): string {
  return toIso(new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() - SERVICE_DAY_TURNS_AT))
}

/** Monday-first calendar grid for a month (month is 0-based), padded with
 * the surrounding days so every week is a full row of 7. */
export function monthGrid(year: number, month: number): MonthCell[][] {
  const first = new Date(year, month, 1)
  const mondayOffset = (first.getDay() + 6) % 7
  const start = new Date(year, month, 1 - mondayOffset)

  const weeks: MonthCell[][] = []
  const cursor = new Date(start)
  do {
    const week: MonthCell[] = []
    for (let i = 0; i < 7; i++) {
      week.push({ iso: toIso(cursor), day: cursor.getDate(), inMonth: cursor.getMonth() === month })
      cursor.setDate(cursor.getDate() + 1)
    }
    weeks.push(week)
  } while (cursor.getMonth() === month)
  return weeks
}

export function monthTitle(year: number, month: number): string {
  return new Date(year, month, 1).toLocaleDateString(READER_LOCALE, { month: 'long', year: 'numeric' })
}

/** Pieces for the "AUG 30, Sun" date badge on agenda-style cards. */
export function agendaDate(iso: string): { weekday: string; day: string; month: string } {
  const d = new Date(iso + 'T12:00:00')
  return {
    weekday: d.toLocaleDateString(READER_LOCALE, { weekday: 'short' }),
    day: d.toLocaleDateString(READER_LOCALE, { day: 'numeric' }),
    month: d.toLocaleDateString(READER_LOCALE, { month: 'short' }),
  }
}
