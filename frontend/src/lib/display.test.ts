import { describe, expect, it } from 'vitest'
import { DISPLAY_DEFAULTS, readDisplay, SESSIONS_COLOURS } from './display'

describe('readDisplay', () => {
  it('is the app’s own defaults when nothing is stored', () => {
    expect(readDisplay({})).toEqual(DISPLAY_DEFAULTS)
    expect(readDisplay(null)).toEqual(DISPLAY_DEFAULTS)
    expect(readDisplay('nonsense')).toEqual(DISPLAY_DEFAULTS)
  })

  it('takes what the church chose', () => {
    const d = readDisplay({
      dashboard: { serviceDays: 3, openNext: 'always', show: { activity: false } },
      lists: { upcomingOpen: true },
      windows: { setListDays: 14 },
    })
    expect(d.dashboard.serviceDays).toBe(3)
    expect(d.dashboard.openNext).toBe('always')
    // Never chosen: before the service alone.
    expect(d.dashboard.counts).toEqual({ during: false, after: false })
    expect(d.dashboard.show.activity).toBe(false)
    expect(d.dashboard.show.teamsReady).toBe(true)
    expect(d.lists).toEqual({ upcomingOpen: true, finishedOpen: false })
    expect(d.windows.setListDays).toBe(14)
    expect(d.windows.debriefAheadDays).toBe(21)
  })

  /*
   * One bad value costs that one preference, not the page: a row edited
   * by hand, or written by a newer app, must not blank the Dashboard.
   */
  it('drops a value it does not understand, keeping everything around it', () => {
    const d = readDisplay({
      dashboard: { serviceDays: 40, openNext: 'sideways', show: { activity: 'no' }, counts: { during: 'yes', after: true } },
      lists: { finishedOpen: true, somethingNew: 1 },
      windows: { setListDays: -3, diaryPastDays: 90 },
      future: { anything: true },
    })
    expect(d.dashboard.serviceDays).toBe(1)
    expect(d.dashboard.openNext).toBe('auto')
    expect(d.dashboard.show.activity).toBe(true)
    expect(d.dashboard.counts).toEqual({ during: false, after: true })
    expect(d.lists.finishedOpen).toBe(true)
    expect(d.windows.setListDays).toBe(21)
    expect(d.windows.diaryPastDays).toBe(90)
  })

  it('reads the Dashboard’s birthdays and anniversaries card, today-only included', () => {
    expect(readDisplay({}).celebrations).toEqual({
      show: true,
      place: 'above',
      weeks: 1,
      birthdays: true,
      anniversaries: true,
      ages: true,
      limit: 6,
      float: true,
    })
    expect(readDisplay({ celebrations: { float: false } }).celebrations.float).toBe(false)
    const chosen = readDisplay({ celebrations: { place: 'below', weeks: 4, ages: false, limit: 3 } }).celebrations
    expect(chosen).toMatchObject({ place: 'below', weeks: 4, ages: false, limit: 3, birthdays: true })
    expect(readDisplay({ celebrations: { weeks: 0 } }).celebrations.weeks).toBe(0)
    // More weeks than there are to choose, or a list of none, is not one of the choices.
    const odd = readDisplay({ celebrations: { weeks: 400, limit: 0, place: 'sideways' } }).celebrations
    expect(odd).toMatchObject({ weeks: 1, limit: 6, place: 'above' })
  })
  it('reads what was kept as days before 12 December 2026 as what it showed: this week, or today only', () => {
    // The card cut any number of days to this week, so thirty days was one week on screen.
    expect(readDisplay({ celebrations: { days: 7 } }).celebrations.weeks).toBe(1)
    expect(readDisplay({ celebrations: { days: 30 } }).celebrations.weeks).toBe(1)
    expect(readDisplay({ celebrations: { days: 0 } }).celebrations.weeks).toBe(0)
    // Once the church has chosen weeks, the old number says nothing.
    expect(readDisplay({ celebrations: { days: 0, weeks: 3 } }).celebrations.weeks).toBe(3)
    expect(readDisplay({ celebrations: { days: 30, weeks: 0 } }).celebrations.weeks).toBe(0)
  })
  it('reads the Dashboard’s call-time card, and keeps each choice to what it can be', () => {
    expect(readDisplay({}).callTimes).toEqual({ show: true, days: 7, stayMinutes: 0, who: 'team', countdown: true, next: 'after' })
    const chosen = readDisplay({ callTimes: { show: false, days: 0, stayMinutes: 20, who: 'rota', countdown: false, next: 'day' } }).callTimes
    expect(chosen).toEqual({ show: false, days: 0, stayMinutes: 20, who: 'rota', countdown: false, next: 'day' })
    // A month and a half ahead, a negative wait or an audience nobody offered are not choices.
    const odd = readDisplay({ callTimes: { days: 45, stayMinutes: -5, who: 'everyone', countdown: 'yes', next: 'never' } }).callTimes
    expect(odd).toEqual({ show: true, days: 7, stayMinutes: 0, who: 'team', countdown: true, next: 'after' })
  })

  it('reads the colour behind “Your sessions”: one of the few on offer, blue when it is anything else', () => {
    expect(readDisplay({}).sessions.colour).toBe('blue')
    for (const c of SESSIONS_COLOURS) expect(readDisplay({ sessions: { colour: c.value } }).sessions.colour).toBe(c.value)
    expect(readDisplay({ sessions: { colour: '#ff00ff' } }).sessions.colour).toBe('blue')
    expect(readDisplay({ sessions: { colour: 'red' } }).sessions.colour).toBe('blue')
    expect(readDisplay({ sessions: 'teal' }).sessions.colour).toBe('blue')
    // Red means refused or missing here, and is not on offer; Plain is no colour.
    expect(SESSIONS_COLOURS.map((c) => c.value)).toEqual(['blue', 'indigo', 'teal', 'green', 'orange', 'plain'])
  })

  it('reads what “Your sessions” shows: each part on unless the church switched it off', () => {
    expect(readDisplay({}).sessions.show).toEqual({ whatToDo: true, note: true, others: true, length: true, link: true })
    const read = readDisplay({ sessions: { colour: 'teal', show: { note: false, link: false, others: 'no' } } }).sessions
    expect(read.colour).toBe('teal')
    expect(read.show).toEqual({ whatToDo: true, note: false, others: true, length: true, link: false })
    expect(readDisplay({ sessions: { show: 'none' } }).sessions.show.note).toBe(true)
  })
})
