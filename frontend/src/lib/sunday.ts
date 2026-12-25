import { READER_LOCALE } from './readerLocale'

function toIso(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function isSundayIso(iso: string): boolean {
  return new Date(`${iso}T12:00:00`).getDay() === 0
}

/** Sunday one week either side, for the Admin's week-to-week stepper. */
export function shiftSundayIso(iso: string, weeks: number): string {
  const d = new Date(`${iso}T12:00:00`)
  d.setDate(d.getDate() + weeks * 7)
  return toIso(d)
}

export function formatServiceDay(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString(READER_LOCALE, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/**
 * The same day, short enough to sit in an eyebrow beside other words.
 *
 * "Sunday, September 6, 2026" is the right answer when the date is the whole
 * line, and much too long when it is a third of one.
 */
export function shortServiceDay(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString(READER_LOCALE, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}
