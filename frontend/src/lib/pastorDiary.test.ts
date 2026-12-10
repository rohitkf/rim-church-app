import { describe, expect, it } from 'vitest'
import { DIARY_REPEATS, NO_END, dayStart, draftOf, draftOn, draftTimes, firstDayOf, localIso, newDraft, nextHourOn, occurrencesBetween, nextUp, onDay, plusDays, repeatColumns, repeatLabel, repeatOf, standingNow, weekOf, type PastorDiaryEntry } from './pastorDiary'

const at = (iso: string, hm: string) => {
  const [h, m] = hm.split(':').map(Number)
  const d = dayStart(iso)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m)
}
const entry = (over: Partial<PastorDiaryEntry> & { from: Date; to: Date }): PastorDiaryEntry => {
  const { from, to, ...rest } = over
  return { id: 'e1', kind: 'appointment', title: 'Hospital visit', starts_at: from.toISOString(), ends_at: to.toISOString(), all_day: false, place: null, notes: null, repeat_weekly_until: null, ...rest }
}

describe('weeks and days', () => {
  it('starts a week on the Monday', () => {
    expect(localIso(weekOf(dayStart('2026-12-02')))).toBe('2026-11-30') // a Wednesday
    expect(localIso(weekOf(dayStart('2026-11-30')))).toBe('2026-11-30')
    expect(localIso(weekOf(dayStart('2026-12-06')))).toBe('2026-11-30') // the Sunday
  })
})

describe('what is on', () => {
  const week = dayStart('2026-11-30')
  const next = plusDays(week, 7)

  it('finds a one-off entry in its week, and not in the next', () => {
    const e = entry({ from: at('2026-12-02', '10:00'), to: at('2026-12-02', '11:00') })
    expect(occurrencesBetween([e], week, next)).toHaveLength(1)
    expect(occurrencesBetween([e], next, plusDays(next, 7))).toHaveLength(0)
  })

  it('repeats weekly up to and including the last day, at the same time of day', () => {
    const e = entry({ id: 'off', kind: 'unavailable', title: 'Day off', from: at('2026-11-30', '00:00'), to: at('2026-12-01', '00:00'), all_day: true, repeat_weekly_until: '2027-01-11' })
    const all = occurrencesBetween([e], dayStart('2026-11-01'), dayStart('2027-03-01'))
    expect(all.map((o) => localIso(o.start))).toEqual(['2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28', '2027-01-04', '2027-01-11'])
  })

  it('keeps a weekly 10:00 at 10:00 across the clocks going forward', () => {
    const e = entry({ from: at('2027-03-21', '10:00'), to: at('2027-03-21', '11:00'), repeat_weekly_until: '2027-04-04' })
    const all = occurrencesBetween([e], dayStart('2027-03-01'), dayStart('2027-05-01'))
    expect(all.map((o) => `${localIso(o.start)} ${o.start.getHours()}:${String(o.start.getMinutes()).padStart(2, '0')}`)).toEqual(['2027-03-21 10:00', '2027-03-28 10:00', '2027-04-04 10:00'])
  })

  it('puts a day’s whole-day entries first, then the rest by time', () => {
    const list = occurrencesBetween(
      [
        entry({ id: 'b', from: at('2026-12-02', '14:00'), to: at('2026-12-02', '15:00') }),
        entry({ id: 'a', from: at('2026-12-02', '09:00'), to: at('2026-12-02', '10:00') }),
        entry({ id: 'away', kind: 'unavailable', title: 'Conference', all_day: true, from: dayStart('2026-12-01'), to: dayStart('2026-12-04') }),
      ],
      week,
      next,
    )
    expect(onDay(list, '2026-12-02').map((o) => o.entry.id)).toEqual(['away', 'a', 'b'])
    expect(onDay(list, '2026-12-04').map((o) => o.entry.id)).toEqual([])
  })
})

describe('where the Pastor is now', () => {
  it('says unavailable over an appointment over free time, and nothing between entries', () => {
    const free = entry({ id: 'free', kind: 'available', title: 'Office hours', from: at('2026-12-02', '09:00'), to: at('2026-12-02', '17:00') })
    const visit = entry({ id: 'visit', from: at('2026-12-02', '11:00'), to: at('2026-12-02', '12:00') })
    const list = occurrencesBetween([free, visit], dayStart('2026-12-02'), dayStart('2026-12-03'))
    expect(standingNow(list, at('2026-12-02', '10:00'))?.entry.id).toBe('free')
    expect(standingNow(list, at('2026-12-02', '11:30'))?.entry.id).toBe('visit')
    expect(standingNow(list, at('2026-12-02', '18:00'))).toBeNull()
  })

  it('names what starts next, and nothing once the last has begun', () => {
    const visit = entry({ id: 'visit', from: at('2026-12-02', '11:00'), to: at('2026-12-02', '12:00') })
    const meeting = entry({ id: 'meeting', from: at('2026-12-02', '15:00'), to: at('2026-12-02', '16:00') })
    const list = occurrencesBetween([meeting, visit], dayStart('2026-12-02'), dayStart('2026-12-03'))
    expect(nextUp(list, at('2026-12-02', '09:00'))?.entry.id).toBe('visit')
    expect(nextUp(list, at('2026-12-02', '13:00'))?.entry.id).toBe('meeting')
    expect(nextUp(list, at('2026-12-02', '15:30'))).toBeNull()
  })
})

describe('writing an entry', () => {
  it('turns a day and two times into a start and an end, and refuses an end before the start', () => {
    const t = draftTimes({ date: '2026-12-02', endDate: '', allDay: false, startTime: '10:00', endTime: '11:30' })!
    expect([t.start.getHours(), t.end.getHours(), t.end.getMinutes()]).toEqual([10, 11, 30])
    expect(draftTimes({ date: '2026-12-02', endDate: '', allDay: false, startTime: '11:00', endTime: '10:00' })).toBeNull()
  })

  it('makes a run of whole days end at midnight after the last, and reads it back the same', () => {
    const t = draftTimes({ date: '2026-12-01', endDate: '2026-12-03', allDay: true, startTime: '', endTime: '' })!
    expect(localIso(t.start)).toBe('2026-12-01')
    expect(localIso(t.end)).toBe('2026-12-04')
    const back = draftOf(entry({ all_day: true, from: t.start, to: t.end }))
    expect([back.date, back.endDate, back.allDay]).toEqual(['2026-12-01', '2026-12-03', true])
  })
})

// 0362: repeats beyond once a week, and a new entry from a drag on the grid.
describe('how an entry repeats (0362)', () => {
  const week = dayStart('2026-11-30') // a Monday
  const days = (os: { start: Date }[]) => os.map((o) => localIso(o.start))

  it('falls every weekday, every day, or every other week, until its last day', () => {
    const start = { from: at('2026-11-30', '09:00'), to: at('2026-11-30', '10:00'), repeat_weekly_until: '2026-12-31' }
    expect(days(occurrencesBetween([entry({ ...start, ...repeatColumns('weekdays') })], week, plusDays(week, 7)))).toEqual(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'])
    expect(occurrencesBetween([entry({ ...start, ...repeatColumns('daily') })], week, plusDays(week, 7))).toHaveLength(7)
    expect(days(occurrencesBetween([entry({ ...start, ...repeatColumns('fortnightly') })], week, plusDays(week, 28)))).toEqual(['2026-11-30', '2026-12-14'])
    expect(days(occurrencesBetween([entry({ ...start, ...repeatColumns('weekly') })], week, plusDays(week, 21)))).toEqual(['2026-11-30', '2026-12-07', '2026-12-14'])
    // Not before it starts, nor after its last day.
    const late = entry({ from: at('2026-12-02', '09:00'), to: at('2026-12-02', '10:00'), repeat_weekly_until: '2026-12-03', ...repeatColumns('daily') })
    expect(days(occurrencesBetween([late], week, plusDays(week, 7)))).toEqual(['2026-12-02', '2026-12-03'])
  })

  it('keeps its time of day, and reads back as the choice it was made with', () => {
    const e = entry({ from: at('2026-11-30', '19:30'), to: at('2026-11-30', '20:00'), repeat_weekly_until: '2026-12-31', ...repeatColumns('weekdays') })
    expect(occurrencesBetween([e], week, plusDays(week, 7)).every((o) => o.start.getHours() === 19 && o.start.getMinutes() === 30)).toBe(true)
    for (const r of DIARY_REPEATS) {
      const saved = r === 'none' ? { repeat_weekly_until: null } : { repeat_weekly_until: '2026-12-31', ...repeatColumns(r) }
      expect(repeatOf(saved), r).toBe(r)
    }
    expect(repeatLabel('weekly', '2026-12-01')).toMatch(/^Every week on Tuesday$/)
  })

  it('with no end date (0382), still falls years on, and reads back as never ending', () => {
    const e = entry({ from: at('2026-11-30', '09:00'), to: at('2026-11-30', '10:00'), repeat_weekly_until: NO_END, ...repeatColumns('weekly') })
    const far = dayStart('2029-06-04') // a Monday, two and a half years on
    expect(days(occurrencesBetween([e], far, plusDays(far, 14)))).toEqual(['2029-06-04', '2029-06-11'])
    expect(repeatOf(e)).toBe('weekly')
    // The sheet shows "Never", and keeps a real day ready should that be changed.
    expect(draftOf(e)).toMatchObject({ repeat: 'weekly', repeatForever: true, repeatUntil: '2027-03-01' })
    expect(draftOf({ ...e, repeat_weekly_until: '2026-12-31' })).toMatchObject({ repeatForever: false, repeatUntil: '2026-12-31' })
  })

  it('starts a new entry where the grid was dragged, as free time, ready to repeat three months', () => {
    const d = newDraft(at('2026-12-01', '10:00'), at('2026-12-01', '11:30'))
    expect(d).toMatchObject({ kind: 'available', date: '2026-12-01', startTime: '10:00', endTime: '11:30', repeat: 'none', repeatUntil: '2027-03-02', repeatForever: false })
  })

  it('starts Add on a day at the next whole hour today, or ten o’clock another day', () => {
    const now = at('2026-12-01', '14:20')
    expect(nextHourOn('2026-12-01', now).start.getHours()).toBe(15)
    expect(nextHourOn('2026-12-05', now).start.getHours()).toBe(10)
    // Not at one in the morning, nor at midnight.
    expect(nextHourOn('2026-12-01', at('2026-12-01', '00:20')).start.getHours()).toBe(9)
    expect(nextHourOn('2026-12-01', at('2026-12-01', '23:10')).start.getHours()).toBe(21)
  })
})

// 0375: one day of a repeat taken out, or changed by itself.
describe('one of a repeat (0375)', () => {
  const week = dayStart('2026-11-30') // a Monday
  const mondays = { from: at('2026-11-30', '00:00'), to: at('2026-12-01', '00:00'), all_day: true, kind: 'unavailable' as const, title: 'Day off', repeat_weekly_until: '2026-12-28' }

  it('leaves out the days taken out of it, and says which day each one is', () => {
    const e = entry({ ...mondays, repeat_except: ['2026-12-07', '2026-12-21'] })
    const found = occurrencesBetween([e], week, plusDays(week, 35))
    expect(found.map((o) => o.day)).toEqual(['2026-11-30', '2026-12-14', '2026-12-28'])
    // No days taken out, or an answer older than the column: every one of them.
    expect(occurrencesBetween([entry({ ...mondays, repeat_except: null })], week, plusDays(week, 35))).toHaveLength(5)
    expect(occurrencesBetween([entry(mondays)], week, plusDays(week, 35))).toHaveLength(5)
  })

  it('can take out the first one too', () => {
    const e = entry({ ...mondays, repeat_except: ['2026-11-30'] })
    expect(occurrencesBetween([e], week, plusDays(week, 14)).map((o) => o.day)).toEqual(['2026-12-07'])
  })

  it('always falls on the day it starts, as the database has it, whatever days it repeats on', () => {
    // Every weekday, first put in on a Saturday.
    const e = entry({ from: at('2026-12-05', '09:00'), to: at('2026-12-05', '10:00'), repeat_weekly_until: '2026-12-09', ...repeatColumns('weekdays') })
    expect(occurrencesBetween([e], week, plusDays(week, 14)).map((o) => o.day)).toEqual(['2026-12-05', '2026-12-07', '2026-12-08', '2026-12-09'])
  })

  it('drafts one day of it: the same times and words, on that day', () => {
    const e = entry({ from: at('2026-11-30', '19:30'), to: at('2026-11-30', '20:15'), title: 'Prayer', repeat_weekly_until: '2026-12-28' })
    expect(firstDayOf(e)).toBe('2026-11-30')
    expect(draftOn(e, '2026-12-14')).toMatchObject({ date: '2026-12-14', endDate: '2026-12-14', startTime: '19:30', endTime: '20:15', title: 'Prayer', repeat: 'weekly', repeatUntil: '2026-12-28' })
    // Two whole days stay two whole days.
    const away = entry({ from: at('2026-11-30', '00:00'), to: at('2026-12-02', '00:00'), all_day: true, repeat_weekly_until: '2026-12-28' })
    expect(draftOn(away, '2026-12-14')).toMatchObject({ date: '2026-12-14', endDate: '2026-12-15', allDay: true })
  })
})
