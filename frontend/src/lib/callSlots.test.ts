import { describe, expect, it } from 'vitest'
import { addDays, churchMoment, goodTimeNow, newSlot, slotIsPast, slotOf, slotProblem, slotSchema, slotWords, slotsToSend, type SlotDraft } from './callSlots'

const row = (over: Partial<SlotDraft>): SlotDraft => ({ ...newSlot(1), ...over })
const saying = { time: (t: string) => t, day: (iso: string) => iso }
const TODAY = '2026-12-10'

describe('a row of the form', () => {
  it('starts as any day, any time, which can be sent as it is', () => {
    expect(slotProblem(newSlot(1), TODAY)).toBeNull()
    expect(slotOf(newSlot(1))).toEqual({ day: 'any' })
  })

  it('asks for the date a date row needs', () => {
    expect(slotProblem(row({ day: 'date' }), TODAY)).toBe('Choose the date.')
    expect(slotProblem(row({ day: 'date', date: '2026-12-09' }), TODAY)).toBe('That date has already passed.')
    expect(slotProblem(row({ day: 'date', date: TODAY }), TODAY)).toBeNull()
    expect(slotProblem(row({ day: 'date', date: addDays(TODAY, 91) }), TODAY)).toBe('Choose a date within the next three months.')
  })

  it('asks a run of dates to end after it starts, within a month', () => {
    expect(slotProblem(row({ day: 'dates' }), TODAY)).toBe('Choose the first date.')
    expect(slotProblem(row({ day: 'dates', date: '2026-12-12' }), TODAY)).toBe('Choose the last date.')
    expect(slotProblem(row({ day: 'dates', date: '2026-12-12', until: '2026-12-12' }), TODAY)).toBe('The last date has to be after the first.')
    expect(slotProblem(row({ day: 'dates', date: '2026-12-12', until: '2027-01-20' }), TODAY)).toBe('Keep a run of dates within a month.')
    expect(slotProblem(row({ day: 'dates', date: '2026-12-12', until: '2026-12-18' }), TODAY)).toBeNull()
  })

  it('asks for the times a time needs', () => {
    expect(slotProblem(row({ time: 'at' }), TODAY)).toBe('Choose the time.')
    expect(slotProblem(row({ time: 'between', from: '18:00' }), TODAY)).toBe('Choose both times.')
    expect(slotProblem(row({ time: 'between', from: '18:00', to: '18:00' }), TODAY)).toBe('The second time has to be after the first.')
    expect(slotProblem(row({ time: 'between', from: '18:00', to: '20:00' }), TODAY)).toBeNull()
  })

  it('is kept as the database reads it', () => {
    expect(slotOf(row({ day: 'mon', time: 'between', from: '18:00', to: '20:00' }))).toEqual({ day: 'mon', from: '18:00', to: '20:00' })
    expect(slotOf(row({ day: 'weekend', time: 'morning' }))).toEqual({ day: 'weekend', from: '08:00', to: '12:00' })
    expect(slotOf(row({ day: 'date', date: '2026-12-12', time: 'at', from: '09:30' }))).toEqual({ day: 'date', date: '2026-12-12', from: '09:30' })
    expect(slotOf(row({ day: 'dates', date: '2026-12-12', until: '2026-12-18' }))).toEqual({ day: 'date', date: '2026-12-12', until: '2026-12-18' })
    // What a box held before the choice moved on is not sent.
    expect(slotOf(row({ day: 'tue', date: '2026-12-12', until: '2026-12-18', time: 'any', from: '09:00', to: '10:00' }))).toEqual({ day: 'tue' })
    for (const d of [row({ day: 'dates', date: '2026-12-12', until: '2026-12-18', time: 'evening' }), newSlot(2)]) {
      expect(slotSchema.safeParse(slotOf(d)).success).toBe(true)
    }
  })

  it('is sent once, however many times it was given', () => {
    const rows = [row({ key: 1, day: 'mon', time: 'evening' }), row({ key: 2, day: 'mon', time: 'between', from: '17:00', to: '21:00' }), row({ key: 3, day: 'sat' })]
    expect(slotsToSend(rows)).toEqual([{ day: 'mon', from: '17:00', to: '21:00' }, { day: 'sat' }])
  })
})

describe('saying a time', () => {
  it('reads as somebody would say it', () => {
    expect(slotWords({ day: 'mon', from: '18:00', to: '20:00' }, saying)).toBe('Mondays, 18:00 to 20:00')
    expect(slotWords({ day: 'weekend' }, saying)).toBe('Weekends, any time')
    expect(slotWords({ day: 'weekdays', from: '17:00', to: '21:00' }, saying)).toBe('Weekdays, in the evening')
    expect(slotWords({ day: 'any', from: '08:00', to: '12:00' }, saying)).toBe('Any day, in the morning')
    expect(slotWords({ day: 'date', date: '2026-12-12', from: '09:30' }, saying)).toBe('2026-12-12, around 09:30')
    expect(slotWords({ day: 'date', date: '2026-12-12', until: '2026-12-18', from: '12:00', to: '14:00' }, saying)).toBe('2026-12-12 to 2026-12-18, 12:00 to 14:00')
    expect(slotWords({ day: 'any' }, saying)).toBe('Any time')
  })

  it('writes a date and a time in the reader’s own way when left to', () => {
    const words = slotWords({ day: 'date', date: '2026-12-12', from: '09:30' })
    expect(words).toContain('12')
    expect(words).toMatch(/around 0?9:30/)
  })
})

describe('whether now is one of the times', () => {
  // Thursday 10 December 2026. London is on GMT, so the church's clock reads as UTC does.
  const at = (hhmm: string, date = TODAY) => new Date(`${date}T${hhmm}:00Z`)
  const zone = 'Europe/London'

  it('reads the day and the time by the church’s clock', () => {
    expect(churchMoment(at('18:30'), zone)).toEqual({ date: TODAY, day: 'thu', minutes: 18 * 60 + 30 })
    // In summer London is an hour ahead of UTC, and past midnight it is already tomorrow.
    expect(churchMoment(new Date('2026-07-04T23:30:00Z'), zone)).toEqual({ date: '2026-07-05', day: 'sun', minutes: 30 })
  })

  it('fits a day of the week between two times', () => {
    const slots = [{ day: 'thu' as const, from: '18:00', to: '20:00' }]
    expect(goodTimeNow(slots, at('18:00'), zone)).toBe(true)
    expect(goodTimeNow(slots, at('19:59'), zone)).toBe(true)
    expect(goodTimeNow(slots, at('20:00'), zone)).toBe(false)
    expect(goodTimeNow(slots, at('17:59'), zone)).toBe(false)
    expect(goodTimeNow([{ day: 'fri', from: '18:00', to: '20:00' }], at('18:30'), zone)).toBe(false)
  })

  it('fits weekdays, weekends and a whole day', () => {
    expect(goodTimeNow([{ day: 'weekdays' }], at('10:00'), zone)).toBe(true)
    expect(goodTimeNow([{ day: 'weekend' }], at('10:00'), zone)).toBe(false)
    expect(goodTimeNow([{ day: 'weekend' }], at('10:00', '2026-12-12'), zone)).toBe(true)
    expect(goodTimeNow([{ day: 'thu' }], at('03:00'), zone)).toBe(true)
  })

  it('fits a date and a run of dates', () => {
    expect(goodTimeNow([{ day: 'date', date: TODAY }], at('10:00'), zone)).toBe(true)
    expect(goodTimeNow([{ day: 'date', date: '2026-12-11' }], at('10:00'), zone)).toBe(false)
    expect(goodTimeNow([{ day: 'date', date: '2026-12-08', until: '2026-12-12' }], at('10:00'), zone)).toBe(true)
    expect(goodTimeNow([{ day: 'date', date: '2026-12-01', until: '2026-12-09' }], at('10:00'), zone)).toBe(false)
  })

  it('takes "around a time" as half an hour either side', () => {
    const slots = [{ day: 'any' as const, from: '18:00' }]
    expect(goodTimeNow(slots, at('17:30'), zone)).toBe(true)
    expect(goodTimeNow(slots, at('18:30'), zone)).toBe(true)
    expect(goodTimeNow(slots, at('18:31'), zone)).toBe(false)
    expect(goodTimeNow(slots, at('17:29'), zone)).toBe(false)
  })

  it('says nothing for any day at any time, for no times, or for a zone it does not know', () => {
    expect(goodTimeNow([{ day: 'any' }], at('10:00'), zone)).toBe(false)
    expect(goodTimeNow([], at('10:00'), zone)).toBe(false)
    expect(goodTimeNow(null, at('10:00'), zone)).toBe(false)
    expect(goodTimeNow([{ day: 'thu' }], at('10:00'), 'Not/AZone')).toBe(false)
  })

  it('finds one that fits among several', () => {
    expect(goodTimeNow([{ day: 'mon' }, { day: 'thu', from: '09:00', to: '11:00' }], at('10:00'), zone)).toBe(true)
  })

  it('knows a date that is over', () => {
    expect(slotIsPast({ day: 'date', date: '2026-12-09' }, TODAY)).toBe(true)
    expect(slotIsPast({ day: 'date', date: '2026-12-01', until: TODAY }, TODAY)).toBe(false)
    expect(slotIsPast({ day: 'mon' }, TODAY)).toBe(false)
  })
})
