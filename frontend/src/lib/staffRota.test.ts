import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  asPlanned,
  balanceWords,
  draftOf,
  fetchStaffRota,
  mondayOf,
  parseWeeklyHours,
  plannedMinutes,
  saveShift,
  shiftProblems,
  shiftRow,
  staffSheets,
  staffTotals,
  weekDays,
  workedMinutes,
  type ShiftDraft,
  type StaffMember,
  type StaffShift,
} from './staffRota'

/* The church staff's hours (0418): what adds up, what is refused, and what goes in the spreadsheet. */

const db = vi.hoisted(() => ({ shifts: [] as unknown[], changed: [] as unknown[], ranges: [] as [number, number][] }))
vi.mock('./supabaseClient', () => ({
  supabase: {
    from: (table: string) => {
      let page: [number, number] | null = null
      const q: Record<string, unknown> = {
        then: (done: (r: unknown) => unknown) => {
          const rows = table !== 'staff_shifts' ? [] : page ? db.shifts.slice(page[0], page[1] + 1) : db.changed
          return Promise.resolve({ data: rows, error: null }).then(done)
        },
        range: (a: number, b: number) => {
          page = [a, b]
          db.ranges.push(page)
          return q
        },
      }
      for (const k of ['select', 'gte', 'lte', 'order', 'update', 'eq']) q[k] = () => q
      return q
    },
  },
}))

const shift = (over: Partial<StaffShift> = {}): StaffShift => ({
  id: 's1', staff_id: 'm1', day: '2026-12-21', kind: 'work', starts: '09:00', ends: '17:00', break_minutes: 30,
  note: null, worked_starts: null, worked_ends: null, worked_break: null, ...over,
})
const draft = (over: Partial<ShiftDraft> = {}): ShiftDraft => ({ ...draftOf('m1', '2026-12-21', shift()), ...over })
const texts = (d: ShiftDraft, others: StaffShift[] = []) => shiftProblems(d, others).map((f) => f.text)

beforeEach(() => {
  db.shifts = []
  db.changed = []
  db.ranges = []
})

describe('the week a day is in', () => {
  it('starts on its Monday, a Sunday included', () => {
    expect(mondayOf('2026-12-21')).toBe('2026-12-21')
    expect(mondayOf('2026-12-27')).toBe('2026-12-21')
    expect(mondayOf('2027-01-01')).toBe('2026-12-28')
  })
  it('is seven days across a month, a year and both changes of the clocks', () => {
    expect(weekDays('2026-12-28')).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'])
    expect(weekDays('2026-03-23').at(-1)).toBe('2026-03-29')
    expect(weekDays('2026-10-19').at(-1)).toBe('2026-10-25')
    expect(mondayOf('2026-10-25')).toBe('2026-10-19')
    expect(mondayOf('2026-03-29')).toBe('2026-03-23')
  })
})

describe('hours', () => {
  it('takes the break off, planned and worked apart', () => {
    const s = shift({ worked_starts: '09:15', worked_ends: '17:45', worked_break: null })
    expect(plannedMinutes(s)).toBe(450)
    expect(workedMinutes(s)).toBe(510)
  })
  it('counts a holiday, a sick day and a day off as none, and says which days are to fill in', () => {
    const t = staffTotals([
      shift(),
      shift({ id: 's2', worked_starts: '09:00', worked_ends: '12:00', worked_break: 0 }),
      shift({ id: 's3', day: '2026-12-22', kind: 'holiday', starts: null, ends: null, break_minutes: 0 }),
      shift({ id: 's4', day: '2026-12-23', kind: 'sick', starts: null, ends: null, break_minutes: 0 }),
      shift({ id: 's5', day: '2026-12-24', kind: 'off', starts: null, ends: null, break_minutes: 0 }),
    ])
    expect(t).toMatchObject({ planned: 900, worked: 180, holidays: 1, sick: 1 })
    expect(t.toFill.map((s) => s.id)).toEqual(['s1'])
  })
  it('holds the plan to the contract until every day is filled in, then what was worked', () => {
    const open = staffTotals([shift()])
    expect(balanceWords(open, 7.5)).toBe('Planned as contracted')
    expect(balanceWords(open, 10)).toBe('Planned 2h 30m under')
    expect(balanceWords(open, null)).toBeNull()
    const done = staffTotals([shift({ worked_starts: '09:00', worked_ends: '18:00', worked_break: 30 }), shift({ id: 'h', day: '2026-12-22', kind: 'holiday', starts: null, ends: null })])
    expect(balanceWords(done, 7.5)).toBe('Worked 1h over, with 1 holiday day')
  })
})

describe('what a day will not be saved with', () => {
  it('needs a start and an end, and nothing on a holiday', () => {
    expect(texts(draft({ starts: '', ends: '' }))).toEqual(['Say when the shift starts.', 'Say when the shift ends.'])
    expect(texts(draft({ kind: 'holiday', starts: '', ends: '', rest: 'x' }))).toEqual([])
  })
  it('refuses an end before the start, or past midnight', () => {
    expect(texts(draft({ ends: '08:00' }))[0]).toMatch(/after the start/)
    expect(texts(draft({ ends: '09:00' }))[0]).toMatch(/after the start/)
    expect(texts(draft({ worked_starts: '22:00', worked_ends: '02:00' }))[0]).toMatch(/next day/)
  })
  it('refuses a break that is not minutes, is too long, or eats the shift', () => {
    expect(texts(draft({ rest: 'half' }))).toEqual(['A break is in whole minutes, 480 at most.'])
    expect(texts(draft({ rest: '481' }))).toEqual(['A break is in whole minutes, 480 at most.'])
    expect(texts(draft({ rest: '480' }))).toEqual(['The break has to be shorter than the shift.'])
  })
  it('refuses half of what was worked', () => {
    expect(texts(draft({ worked_starts: '09:00' }))).toEqual(['Say when they finished.'])
    expect(texts(draft({ worked_ends: '17:00' }))).toEqual(['Say when they started.'])
  })
  it('refuses hours that overlap another shift that day, and not one that follows it', () => {
    expect(texts(draft(), [shift({ id: 'o', starts: '16:00', ends: '20:00' })])).toEqual(['That overlaps another shift that day.'])
    expect(texts(draft(), [shift({ id: 'o', starts: '17:00', ends: '20:00' })])).toEqual([])
  })
})

describe('what is kept', () => {
  it('fills what was worked from the plan', () => {
    expect(shiftRow(asPlanned(draft()))).toMatchObject({ worked_starts: '09:00', worked_ends: '17:00', worked_break: 30 })
  })
  it('keeps no times on a holiday, whatever the form still holds', () => {
    expect(shiftRow(asPlanned(draft({ kind: 'holiday', note: ' Away ' })))).toEqual({
      staff_id: 'm1', day: '2026-12-21', kind: 'holiday', starts: null, ends: null, break_minutes: 0, note: 'Away', worked_starts: null, worked_ends: null, worked_break: null,
    })
  })
  it('says so when the day being changed has gone', async () => {
    await expect(saveShift(draft())).rejects.toMatchObject({ code: 'P0001' })
    db.changed = [{ id: 's1' }]
    await expect(saveShift(draft())).resolves.toBeUndefined()
  })
  it('reads weekly hours as typed', () => {
    expect(parseWeeklyHours(' 37,5 ')).toBe(37.5)
    expect(parseWeeklyHours('')).toBeNull()
    for (const no of ['101', '-1', 'full time', '37:30', '1.234']) expect(parseWeeklyHours(no)).toBeUndefined()
  })
})

describe('the spreadsheet', () => {
  const member = (over: Partial<StaffMember> = {}): StaffMember => ({ id: 'm1', user_id: null, name: 'Ruth Mathew', job_title: 'Administrator', weekly_hours: 37.5, active: true, ...over })

  it('is a row a shift with who signed its week, and a row of totals a person', () => {
    const [days, totals] = staffSheets({
      staff: [member(), member({ id: 'gone', name: 'Left Long Ago', active: false })],
      shifts: [shift({ worked_starts: '09:00', worked_ends: '17:20', worked_break: 30 }), shift({ id: 'h', day: '2026-12-28', kind: 'holiday', starts: null, ends: null, break_minutes: 0 })],
      signed: [{ staff_id: 'm1', week: '2026-12-21', approved_name: 'Paul Pastor', approved_at: '2026-12-26T10:00:00Z' }],
    })
    expect(days.rows).toEqual([
      ['Ruth Mathew', '2026-12-21', 'Work', '09:00', '17:00', 30, 7.5, '09:00', '17:20', 30, 7.83, null, 'Paul Pastor'],
      ['Ruth Mathew', '2026-12-28', 'Holiday', null, null, null, null, null, null, null, null, null, null],
    ])
    expect(totals.rows).toEqual([['Ruth Mathew', 'Administrator', 37.5, 7.5, 7.83, 1, 0, 0, 1]])
    for (const sheet of [days, totals]) for (const row of sheet.rows) expect(row).toHaveLength(sheet.columns.length)
  })

  it('reads past the thousand rows one answer holds', async () => {
    db.shifts = Array.from({ length: 1500 }, (_, i) => ({ ...shift({ id: `s${i}` }), starts: '09:00:00' }))
    const got = await fetchStaffRota('2026-01-01', '2026-12-31')
    expect(got.shifts).toHaveLength(1500)
    expect(got.shifts[0].starts).toBe('09:00')
    // One for the sign-offs, and two for the shifts.
    expect(db.ranges).toHaveLength(3)
    expect(db.ranges).toContainEqual([1000, 1999])
  })
})
