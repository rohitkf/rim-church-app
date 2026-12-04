import { describe, expect, it } from 'vitest'
import { addressLines, dayAndMonth, homeAmong, partsNotShown, servingSummary, standingOn, wholeDate, yearsSince, type PersonServing } from './personProfile'

const on = (date: string, over: Partial<PersonServing> = {}): PersonServing => ({
  department_id: 'media',
  role_label: 'Camera',
  is_shadow: false,
  date,
  service_type: 'English Service',
  ...over,
})

describe('what the rota says of one person', () => {
  const rows = [
    on('2026-12-13'),
    on('2026-12-06'),
    // Today's is still to come, not behind them.
    on('2026-12-04'),
    on('2026-11-29'),
    // Two services on one Sunday are one day served.
    on('2026-11-29', { service_type: 'Malayalam Service' }),
    on('2025-12-07'),
    // More than twelve months back.
    on('2025-11-30'),
    // Shadowing is not serving.
    on('2025-06-01', { is_shadow: true }),
  ]

  it('files today with what is coming, soonest first', () => {
    expect(servingSummary(rows, '2026-12-04').coming.map((r) => r.date)).toEqual(['2026-12-04', '2026-12-06', '2026-12-13'])
  })

  it('lists what is behind them newest first', () => {
    expect(servingSummary(rows, '2026-12-04', 2).recent.map((r) => `${r.date} ${r.service_type}`)).toEqual(['2026-11-29 Malayalam Service', '2026-11-29 English Service'])
  })

  it('counts days, not rows, and not days spent shadowing', () => {
    const s = servingSummary(rows, '2026-12-04')
    expect(s.daysThisYear).toBe(2)
    expect(s.daysEver).toBe(3)
    expect(s.first).toBe('2025-11-30')
  })

  it('says nothing was served by somebody who has only shadowed', () => {
    const s = servingSummary([on('2026-01-04', { is_shadow: true })], '2026-12-04')
    expect(s).toMatchObject({ daysEver: 0, daysThisYear: 0, first: null })
    expect(s.recent).toHaveLength(1)
  })
})

describe('where somebody lives', () => {
  const homes = [
    { id: 'own', address_line1: '1 Own Road', address_line2: null, town: 'Leeds', postcode: 'LS1 1AA' },
    { id: 'parents', address_line1: '2 Parents Lane', address_line2: '  ', town: 'York', postcode: 'YO1 1AA' },
  ]

  it('is the household they are an adult of, though they are still a child of their parents’', () => {
    const at = homeAmong(
      [
        { household_id: 'parents', kind: 'child', gender: null },
        { household_id: 'own', kind: 'adult', gender: 'female' },
      ],
      homes,
    )
    expect(at.home?.id).toBe('own')
    expect(at.withParents).toBe(false)
    expect(at.gender).toBe('female')
  })

  it('is their parents’ for a child of the household, and says so', () => {
    const at = homeAmong([{ household_id: 'parents', kind: 'child', gender: null }], homes)
    expect(at.home?.id).toBe('parents')
    expect(at.withParents).toBe(true)
  })

  it('is nowhere for somebody in no household', () => {
    expect(homeAmong([], homes)).toEqual({ home: null, withParents: false, gender: null })
  })

  it('reads as lines with the blank ones left out', () => {
    expect(addressLines(homes[1])).toEqual(['2 Parents Lane', 'York', 'YO1 1AA'])
    expect(addressLines(null)).toEqual([])
  })
})

describe('dates as a person reads them', () => {
  it('gives a birthday its day and month and never a year', () => {
    expect(dayAndMonth('03-14')).toBe('14 March')
    expect(dayAndMonth('1988-03-14')).toBeNull()
    expect(dayAndMonth(null)).toBeNull()
  })

  it('writes a whole date without shifting it by a time zone', () => {
    expect(wholeDate('2014-06-21')).toBe('21 June 2014')
    expect(wholeDate('2025-07-22T23:30:00+00:00')).toBe('22 July 2025')
    expect(wholeDate(null)).toBe('')
  })

  it('counts whole years, and none from a date with no real year or still to come', () => {
    expect(yearsSince('2014-06-21', '2026-12-04')).toBe(12)
    expect(yearsSince('2014-12-05', '2026-12-04')).toBe(11)
    expect(yearsSince('1900-06-21', '2026-12-04')).toBeNull()
    expect(yearsSince('2027-01-01', '2026-12-04')).toBeNull()
  })
})

describe('what somebody is on a team', () => {
  const roles = [
    { role_type: 'department_head' as const, department_id: 'media' },
    { role_type: 'assisting_head' as const, department_id: 'sound' },
    { role_type: 'admin' as const, department_id: null },
  ]
  it('is the highest thing they hold there', () => {
    expect(standingOn(roles, 'media')).toBe('Team Head')
    expect(standingOn(roles, 'sound')).toBe('Assisting Head')
    expect(standingOn(roles, 'welcome')).toBe('Team Member')
  })
})

describe('what a reader is told is not on the page', () => {
  it('is nothing for somebody who holds every right', () => {
    expect(partsNotShown({ contacts: true, ages: true, compliance: true, family: true, setup: true })).toEqual([])
  })

  it('names each part by the right it is missing for', () => {
    const none = partsNotShown({ contacts: false, ages: false, compliance: false, family: false, setup: false })
    expect(none).toHaveLength(5)
    expect(partsNotShown({ contacts: true, ages: true, compliance: false, family: true, setup: true })).toEqual(['their status in the UK and their DBS check'])
  })
})
