import { describe, expect, it } from 'vitest'
import { endedBy, eventsOnDay, pastDiaryEntries } from './churchEvents'
import type { DiaryEvent } from './churchDiary'

const TODAY = '2026-09-16'

const event = (over: Partial<DiaryEvent> & { id: string; event_date: string }): DiaryEvent => ({
  title: 'Something',
  ends_on: null,
  start_time: null,
  location: null,
  details: null,
  department_id: null,
  created_by: null,
  creator: null,
  department: null,
  ...over,
})

describe('what is on today', () => {
  it('takes today and leaves the rest of the diary alone', () => {
    const today = eventsOnDay(
      [
        event({ id: 'yesterday', event_date: '2026-09-15' }),
        event({ id: 'today', event_date: TODAY }),
        event({ id: 'tomorrow', event_date: '2026-09-17' }),
      ],
      TODAY,
    )
    expect(today.map((e) => e.id)).toEqual(['today'])
  })

  /*
   * A week of prayer is one row in the table and seven answers to "what is
   * on today". The Wednesday of it is on, even though it started Monday.
   */
  it('counts a run as on for every day it covers', () => {
    const [on] = eventsOnDay(
      [event({ id: 'week', event_date: '2026-09-14', ends_on: '2026-09-20' })],
      TODAY,
    )
    expect(on.id).toBe('week')
    expect(on.day).toEqual({ nth: 3, of: 7 })
  })

  it('says nothing about days for a run that ended yesterday', () => {
    expect(
      eventsOnDay([event({ id: 'over', event_date: '2026-09-10', ends_on: '2026-09-15' })], TODAY),
    ).toEqual([])
  })

  it('leaves a single day without a day count, because "day 1 of 1" is noise', () => {
    const [on] = eventsOnDay([event({ id: 'one', event_date: TODAY })], TODAY)
    expect(on.day).toBeNull()
  })

  it('says the hour in the words a person would use', () => {
    const [on] = eventsOnDay(
      [event({ id: 'evening', event_date: TODAY, start_time: '19:30:00' })],
      TODAY,
    )
    expect(on.time).toBe('7:30pm')
  })

  /*
   * The hour belongs to the first day of a run: "7pm" on day three of a
   * conference is a time nobody ever said.
   */
  it('drops the start time on the later days of a run', () => {
    const [on] = eventsOnDay(
      [
        event({
          id: 'conference',
          event_date: '2026-09-15',
          ends_on: '2026-09-17',
          start_time: '19:00:00',
        }),
      ],
      TODAY,
    )
    expect(on.time).toBeNull()
  })

  it('keeps the start time on the first day of one', () => {
    const [on] = eventsOnDay(
      [
        event({
          id: 'conference',
          event_date: TODAY,
          ends_on: '2026-09-18',
          start_time: '19:00:00',
        }),
      ],
      TODAY,
    )
    expect(on.time).toBe('7:00pm')
  })

  it('carries the team and its colour through', () => {
    const [on] = eventsOnDay(
      [
        event({
          id: 'rehearsal',
          event_date: TODAY,
          location: 'Main hall',
          department: { name: 'Worship', color: '#ff0000' },
        }),
      ],
      TODAY,
    )
    expect(on.team).toBe('Worship')
    expect(on.color).toBe('#ff0000')
    expect(on.location).toBe('Main hall')
  })
})

describe('the order the day reads in', () => {
  /*
   * Sorted on "09:00:00" rather than on "9:00am", which as text puts ten
   * in the morning before nine.
   */
  it('is the clock, not the spelling of the clock', () => {
    const on = eventsOnDay(
      [
        event({ id: 'ten', event_date: TODAY, start_time: '10:30:00' }),
        event({ id: 'nine', event_date: TODAY, start_time: '09:00:00' }),
      ],
      TODAY,
    )
    expect(on.map((e) => e.id)).toEqual(['nine', 'ten'])
  })

  it('puts whatever has no hour after everything that has one', () => {
    const on = eventsOnDay(
      [
        event({ id: 'whenever', event_date: TODAY, title: 'Aardvark day' }),
        event({ id: 'seven', event_date: TODAY, start_time: '19:00:00' }),
      ],
      TODAY,
    )
    expect(on.map((e) => e.id)).toEqual(['seven', 'whenever'])
  })

  it('falls back to the title when two things start together', () => {
    const on = eventsOnDay(
      [
        event({ id: 'b', event_date: TODAY, title: 'Bible study', start_time: '19:00:00' }),
        event({ id: 'a', event_date: TODAY, title: 'Après-service tea', start_time: '19:00:00' }),
      ],
      TODAY,
    )
    expect(on.map((e) => e.id)).toEqual(['a', 'b'])
  })
})

/*
 * The events that are over.
 *
 * One row apiece, whatever they ran for: a week of prayer is seven answers
 * to "what is on today" while it is on, and one thing that happened once
 * it is not.
 */
describe('what has already happened', () => {
  it('takes what is over and leaves today and the rest alone', () => {
    const past = pastDiaryEntries(
      [
        event({ id: 'last-week', event_date: '2026-09-09', title: 'Workday' }),
        event({ id: 'today', event_date: TODAY }),
        event({ id: 'next-week', event_date: '2026-09-23' }),
      ],
      TODAY,
    )
    expect(past.map((e) => e.id)).toEqual(['event:last-week'])
  })

  it('leaves a run that has not finished out of it', () => {
    expect(
      pastDiaryEntries(
        [event({ id: 'week', event_date: '2026-09-14', ends_on: '2026-09-20' })],
        TODAY,
      ),
    ).toEqual([])
  })

  it('reads newest first, because history is read backwards', () => {
    const past = pastDiaryEntries(
      [
        event({ id: 'older', event_date: '2026-01-04' }),
        event({ id: 'newer', event_date: '2026-09-13' }),
        event({ id: 'middle', event_date: '2026-06-01' }),
      ],
      TODAY,
    )
    expect(past.map((e) => e.id)).toEqual(['event:newer', 'event:middle', 'event:older'])
  })

  it('is one row for a run, not one for each of its days', () => {
    const past = pastDiaryEntries(
      [event({ id: 'week', event_date: '2026-09-07', ends_on: '2026-09-13', title: 'Week of Prayer' })],
      TODAY,
    )
    expect(past).toHaveLength(1)
    expect(past[0].span).toEqual({ from: '2026-09-07', to: '2026-09-13', day: 0, of: 7 })
  })

  /*
   * The id is what the page splits to find the row an entry came from, so
   * a past row has to be editable and removable by the same reach as a
   * future one.
   */
  it('carries the id the page edits and removes by', () => {
    const [past] = pastDiaryEntries([event({ id: 'abc', event_date: '2026-09-01' })], TODAY)
    expect(past.id.split(':')[1]).toBe('abc')
    expect(past.kind).toBe('event')
  })

  it('says the hour, the place, the team and who added it', () => {
    const [past] = pastDiaryEntries(
      [
        event({
          id: 'e1',
          event_date: '2026-09-01',
          start_time: '19:30:00',
          location: 'Main hall',
          department: { name: 'Youth', color: '#30d158' },
          creator: { first_name: 'Grace', last_name: 'Mensah' },
        }),
      ],
      TODAY,
    )
    expect(past.detail).toBe('7:30pm · Main hall · Youth')
    expect(past.addedBy).toBe('Grace Mensah')
    expect(past.color).toBe('#30d158')
  })

  /*
   * A year back, the same distance the diary looks ahead: what this church
   * has done lately, not everything it ever did.
   */
  it('keeps the last year and no further', () => {
    const past = pastDiaryEntries(
      [
        event({ id: 'recent', event_date: '2025-09-17' }),
        event({ id: 'too-old', event_date: '2025-09-15' }),
        // Began over a year ago, ended within it: still part of the year.
        event({ id: 'long-run', event_date: '2025-09-01', ends_on: '2025-09-30' }),
      ],
      TODAY,
    )
    expect(past.map((e) => e.id).sort()).toEqual(['event:long-run', 'event:recent'])
  })

  it('leaves the detail empty rather than saying nothing in three dots', () => {
    const [past] = pastDiaryEntries([event({ id: 'e1', event_date: '2026-09-01' })], TODAY)
    expect(past.detail).toBeNull()
  })
})

/*
 * The Owner, 5 December 2026: "the whole night prayer was until 1am today.
 * So since it's passed, it doesn't make sense to show it in the main
 * dashboard page". It is kept as 4 December 20:30 to 5 December 01:00, and
 * was "On today, Day 2 of 2" all of the 5th.
 */
describe('what has ended is not on today', () => {
  const night = event({ id: 'night', title: 'Whole Night Prayer', event_date: '2026-12-04', ends_on: '2026-12-05', start_time: '20:30:00', end_time: '01:00:00' })

  it('keeps a night that runs past midnight on until it ends, and not after', () => {
    // The evening it starts, and the small hours of its last day.
    expect(eventsOnDay([night], '2026-12-04', '23:00').map((e) => e.id)).toEqual(['night'])
    expect(eventsOnDay([night], '2026-12-05', '00:59').map((e) => e.id)).toEqual(['night'])
    // From one o'clock it is over, for the rest of that day.
    expect(eventsOnDay([night], '2026-12-05', '01:00')).toEqual([])
    expect(eventsOnDay([night], '2026-12-05', '17:53')).toEqual([])
  })

  it('takes a meeting off once its end time has passed, and leaves the rest of the day’s', () => {
    const meeting = event({ id: 'meeting', event_date: '2026-12-05', start_time: '18:30:00', end_time: '20:00:00' })
    const later = event({ id: 'later', event_date: '2026-12-05', start_time: '21:00:00', end_time: '22:00:00' })
    expect(eventsOnDay([meeting, later], '2026-12-05', '19:59').map((e) => e.id)).toEqual(['meeting', 'later'])
    expect(eventsOnDay([meeting, later], '2026-12-05', '20:00').map((e) => e.id)).toEqual(['later'])
  })

  it('keeps on all day what nobody gave an end to', () => {
    const open = event({ id: 'open', event_date: '2026-12-05', start_time: '18:30:00' })
    const allDay = event({ id: 'all-day', event_date: '2026-12-05' })
    expect(eventsOnDay([open, allDay], '2026-12-05', '23:59').map((e) => e.id)).toEqual(['open', 'all-day'])
  })

  it('does not call one day’s late night over before it has begun', () => {
    // 20:30 to 01:00 with no second date: it ends tomorrow morning.
    const late = event({ id: 'late', event_date: '2026-12-05', start_time: '20:30:00', end_time: '01:00:00' })
    expect(endedBy(late, '2026-12-05', '09:00')).toBe(false)
    expect(endedBy(late, '2026-12-05', '23:30')).toBe(false)
    expect(eventsOnDay([late], '2026-12-05', '23:30').map((e) => e.id)).toEqual(['late'])
  })

  it('goes by the last day of a run, not the days before it', () => {
    const conference = event({ id: 'conf', event_date: '2026-12-04', ends_on: '2026-12-06', start_time: '10:00:00', end_time: '16:00:00' })
    expect(endedBy(conference, '2026-12-05', '18:00')).toBe(false)
    expect(endedBy(conference, '2026-12-06', '15:59')).toBe(false)
    expect(endedBy(conference, '2026-12-06', '16:00')).toBe(true)
  })

  it('without the time, is every event the day covers, as before', () => {
    expect(eventsOnDay([night], '2026-12-05').map((e) => e.id)).toEqual(['night'])
  })
})
