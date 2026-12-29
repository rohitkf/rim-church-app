import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { StaffRotaPage } from './StaffRotaPage'
import { Toaster } from '../components/Toaster'
import { pickTime } from '../test/pickers'
import { toPutRight } from '../test/putRight'
import { unmarked } from '../test/required'
import { addDays } from '../lib/dateRange'
import { churchToday } from '../lib/callSlots'
import { mondayOf } from '../lib/staffRota'
import { shortServiceDay } from '../lib/sunday'

/*
 * The church staff's rota (0418): a week a person, planned, filled in and
 * signed off, against a small stand-in for the three tables.
 */

type Row = Record<string, unknown>
const db = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, unknown>[]>,
  /** What was sent, in order: "insert staff_shifts". */
  sent: [] as { what: string; row?: Record<string, unknown> }[],
  rpcs: [] as { name: string; args: unknown }[],
  copied: 3,
  fail: null as null | { message: string; code?: string },
  books: [] as { sheets: { name: string; rows: unknown[][] }[]; file: string }[],
}))

vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ session: { user: { id: 'pastor' } }, isAdmin: false, isSuperAdmin: false }) }))
/** What the page takes for now, where a test needs a day of its own. */
const clock = vi.hoisted(() => ({ today: null as string | null }))
vi.mock('../lib/useNow', () => ({ useNow: () => (clock.today ? Date.parse(clock.today) : Date.now()) }))
vi.mock('../lib/writeWorkbook', () => ({ writeWorkbook: (sheets: never, file: string) => Promise.resolve(void db.books.push({ sheets, file })) }))
vi.mock('../lib/appSettings', async (original) => ({
  ...(await original<typeof import('../lib/appSettings')>()),
  useAppSettings: () => ({ timezone: 'Europe/London', toast_seconds: 3 }),
}))
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    rpc: (name: string, args: unknown) => {
      db.rpcs.push({ name, args })
      return Promise.resolve(db.fail ? { data: null, error: db.fail } : { data: db.copied, error: null })
    },
    from: (table: string) => {
      const tests: ((r: Row) => boolean)[] = []
      let verb = 'select'
      let row: Row = {}
      const q: Record<string, unknown> = {
        then: (done: (r: unknown) => unknown, no: (e: unknown) => unknown) => {
          if (verb !== 'select') db.sent.push({ what: `${verb} ${table}`, row })
          if (verb !== 'select' && db.fail) return Promise.resolve({ data: null, error: db.fail }).then(done, no)
          const all = (db.tables[table] ??= [])
          if (verb === 'insert') all.push({ id: `new${all.length}`, active: true, approved_name: 'Paul Pastor', approved_at: '2026-12-26T10:05:00Z', ...row })
          const hit = all.filter((r) => tests.every((t) => t(r)))
          if (verb === 'update') hit.forEach((r) => Object.assign(r, row))
          if (verb === 'delete') db.tables[table] = all.filter((r) => !hit.includes(r))
          return Promise.resolve({ data: hit, error: null }).then(done, no)
        },
        gte: (k: string, v: string) => (tests.push((r) => String(r[k]) >= v), q),
        lte: (k: string, v: string) => (tests.push((r) => String(r[k]) <= v), q),
        eq: (k: string, v: string) => (tests.push((r) => r[k] === v), q),
        insert: (r: Row) => ((verb = 'insert'), (row = r), q),
        update: (r: Row) => ((verb = 'update'), (row = r), q),
        delete: () => ((verb = 'delete'), q),
      }
      for (const k of ['select', 'order', 'range']) q[k] = () => q
      return q
    },
  },
}))

const monday = mondayOf(churchToday(new Date(), 'Europe/London'))
const on = (n: number) => addDays(monday, n)
const staff = (id: string, name: string, over: Row = {}): Row => ({ id, user_id: null, name, job_title: null, weekly_hours: 16, active: true, ...over })
const work = (id: string, day: string, over: Row = {}): Row => ({
  id, staff_id: 'ruth', day, kind: 'work', starts: '09:00:00', ends: '17:00:00', break_minutes: 0, note: null, worked_starts: null, worked_ends: null, worked_break: null, ...over,
})
const away = (id: string, day: string, kind: string): Row => work(id, day, { kind, starts: null, ends: null })
const worked = { worked_starts: '09:00:00', worked_ends: '17:00:00', worked_break: 0 }

async function show() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <StaffRotaPage />
        <Toaster />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  await waitFor(() => expect(screen.queryByText('Loading…')).toBeNull())
  return userEvent.setup()
}
const card = (name: string) => screen.getByRole('listitem', { name })
/** Each person's week is shut until their name is pressed. */
const week = (name = 'Ruth Mathew') => screen.getByRole('button', { name: `${name}’s week` })
const open = (user: UserEvent, name?: string) => user.click(week(name))
const signOff = () => screen.getByRole('button', { name: 'Sign off the week for Ruth Mathew' })

beforeEach(() => {
  db.tables = { church_staff: [staff('ruth', 'Ruth Mathew')], staff_shifts: [], staff_weeks: [], profiles: [{ id: 'joel', first_name: 'Joel', last_name: 'Skaria', avatar_url: null }] }
  db.sent = []
  db.rpcs = []
  db.books = []
  db.copied = 3
  db.fail = null
  clock.today = null
})

describe('the staff list', () => {
  it('says what to do when nobody is on it, and offers nothing there is nobody to do it to', async () => {
    db.tables.church_staff = []
    await show()
    expect(screen.getByRole('heading', { level: 1, name: 'Church Staff Rota' })).toBeInTheDocument()
    expect(screen.getByText('Nobody is on the staff list yet.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Copy last week/ })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Export' })).toBeNull()
  })

  it('adds somebody by a written name, tidied, once everything is right', async () => {
    const user = await show()
    await user.click(screen.getByRole('button', { name: 'Add somebody' }))
    await user.click(screen.getByRole('button', { name: 'Add' }))
    expect(toPutRight()).toEqual(['Choose somebody, or write their name in.'])
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'anne varghese')
    await user.click(screen.getByRole('button', { name: /Add “anne varghese” by hand/ }))
    await user.type(screen.getByRole('textbox', { name: /Contracted hours/ }), 'lots')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    expect(toPutRight()).toEqual(['Weekly hours are a number up to 100, such as 37.5.'])
    await user.clear(screen.getByRole('textbox', { name: /Contracted hours/ }))
    await user.type(screen.getByRole('textbox', { name: /Contracted hours/ }), '20')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    expect(await screen.findByText('Added to the staff')).toBeInTheDocument()
    expect(db.sent).toEqual([{ what: 'insert church_staff', row: { user_id: null, name: 'Anne Varghese', job_title: null, weekly_hours: 20 } }])
  })

  it('takes somebody from the app, but not twice', async () => {
    db.tables.church_staff.push(staff('j', 'Joel Skaria', { user_id: 'joel', active: false }))
    const user = await show()
    await user.click(screen.getByRole('button', { name: 'Add somebody' }))
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'joel')
    await user.click(await screen.findByRole('button', { name: /Joel Skaria/ }))
    await user.click(screen.getByRole('button', { name: 'Add' }))
    expect(toPutRight()).toEqual(['Joel Skaria was on the list before: put them back under No longer on the list.'])
    expect(db.sent).toEqual([])
  })

  it('takes somebody off the list, keeps the week they worked, and puts them back', async () => {
    db.tables.staff_shifts = [work('s1', on(0), worked)]
    const user = await show()
    await user.click(screen.getByRole('button', { name: 'Ruth Mathew’s details' }))
    await user.click(screen.getByRole('button', { name: 'Take off the list' }))
    await user.click(screen.getByRole('button', { name: 'Take off' }))
    await user.click(await screen.findByRole('button', { name: /^No longer on the list/ }))
    expect(within(card('Ruth Mathew')).getByText('No longer on the list')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Put Ruth Mathew back on the list' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: /^No longer on the list/ })).toBeNull())
    expect(db.sent.map((s) => s.row)).toEqual([{ active: false }, { active: true }])
  })
})

describe('a person’s week', () => {
  it('is shut to begin with, the name saying what is planned and worked', async () => {
    db.tables.church_staff.push(staff('sam', 'Sam Lee'))
    db.tables.staff_shifts = [work('s1', on(0), worked), work('s2', on(6), { ends: '13:00:00', ...worked })]
    await show()
    expect(week()).toHaveAttribute('aria-expanded', 'false')
    // Heard as well as seen: the button is called by the name, and described by the line.
    expect(week()).toHaveAccessibleDescription('12h planned, 16h worked')
    expect(week('Sam Lee')).toHaveAccessibleDescription('Nothing down yet')
    expect(screen.getByRole('heading', { level: 3, name: /^Ruth Mathew/ })).toBeInTheDocument()
    // No day, no hours and no sign-off until it is opened.
    expect(screen.queryByRole('button', { name: /^Plan |^Ruth Mathew, |^Sign off the week/ })).toBeNull()
    expect(screen.queryByText('Contracted')).toBeNull()
  })

  it('says how much is to be filled in, counting only the days that have come', async () => {
    // Wednesday, whatever day the tests are run on.
    clock.today = `${on(2)}T12:00:00Z`
    db.tables.staff_shifts = [work('mon', on(0), worked), work('tue', on(1)), work('wed', on(2)), work('thu', on(3)), away('fri', on(4), 'holiday')]
    await show()
    expect(within(week()).getByText('2 to fill in')).toBeInTheDocument()
  })

  it('asks for nothing when all there is to fill in is still to come', async () => {
    clock.today = `${on(0)}T12:00:00Z`
    db.tables.staff_shifts = [work('mon', on(0), worked), work('thu', on(3))]
    await show()
    expect(screen.queryByText(/to fill in/)).toBeNull()
  })

  it('says it is signed off, and not that anything is left', async () => {
    db.tables.staff_shifts = [work('s1', on(0), worked)]
    db.tables.staff_weeks = [{ staff_id: 'ruth', week: monday, approved_name: 'Paul Pastor', approved_at: '2026-12-26T10:05:00Z' }]
    await show()
    expect(week()).toHaveAccessibleDescription(/^8h planned, 8h worked ?Signed off$/)
  })

  it('opens and shuts by its name, from the keyboard too, one person at a time', async () => {
    db.tables.church_staff.push(staff('sam', 'Sam Lee'))
    const user = await show()
    week().focus()
    await user.keyboard('{Enter}')
    expect(week()).toHaveAttribute('aria-expanded', 'true')
    expect(within(card('Ruth Mathew')).getAllByRole('button', { name: /^Plan Ruth Mathew/ })).toHaveLength(7)
    // The line that stood in for the week goes once the week is there.
    expect(week()).not.toHaveAccessibleDescription()
    expect(week('Sam Lee')).toHaveAttribute('aria-expanded', 'false')
    await user.keyboard(' ')
    expect(week()).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('button', { name: /^Plan / })).toBeNull()
    expect(week()).toHaveFocus()
  })

  it('stays open, or shut, as another week is looked at', async () => {
    db.tables.church_staff.push(staff('sam', 'Sam Lee'))
    const user = await show()
    await open(user)
    await user.click(screen.getByRole('button', { name: 'The week after' }))
    expect(await screen.findByRole('button', { name: `Plan Ruth Mathew, ${shortServiceDay(on(7))}` })).toBeInTheDocument()
    expect(week()).toHaveAttribute('aria-expanded', 'true')
    expect(week('Sam Lee')).toHaveAttribute('aria-expanded', 'false')
  })

  it('opens their details without opening the week', async () => {
    const user = await show()
    await user.click(screen.getByRole('button', { name: 'Ruth Mathew’s details' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(document.querySelector('[aria-label="Ruth Mathew’s week"]')).toHaveAttribute('aria-expanded', 'false')
  })
})

describe('a week', () => {
  it('shows work, a holiday and a sick day in words, and adds the hours up', async () => {
    db.tables.staff_shifts = [work('s1', on(0), worked), away('s2', on(1), 'holiday'), away('s3', on(2), 'sick'), work('old', on(-7), worked)]
    await open(await show())
    const ruth = within(card('Ruth Mathew'))
    expect(ruth.getByRole('button', { name: new RegExp(`Ruth Mathew, ${shortServiceDay(on(0))}:.*Worked`) })).toBeInTheDocument()
    expect(ruth.getByRole('button', { name: /Holiday$/ })).toBeInTheDocument()
    expect(ruth.getByRole('button', { name: /Sick$/ })).toBeInTheDocument()
    expect(ruth.getAllByRole('button', { name: /^Plan Ruth Mathew/ })).toHaveLength(4)
    expect(ruth.getByText('Planned').parentElement).toHaveTextContent('Planned8h')
    expect(ruth.getByText('Worked 8h under, with 1 holiday day and 1 sick day')).toBeInTheDocument()
  })

  it('puts a day down, and says what is wrong with it first', async () => {
    const user = await show()
    await open(user)
    await user.click(screen.getByRole('button', { name: `Plan Ruth Mathew, ${shortServiceDay(on(0))}` }))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(toPutRight()).toEqual(['Say when the shift starts.', 'Say when the shift ends.'])
    expect(unmarked()).toEqual([])
    await pickTime(user, screen.getByRole('button', { name: 'Planned start' }), '17:00')
    await pickTime(user, screen.getByRole('button', { name: 'Planned end' }), '09:00')
    expect(toPutRight()).toEqual(['The end has to be after the start. Past midnight, put the rest down on the next day.'])
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(db.sent).toEqual([])
    await pickTime(user, screen.getByRole('button', { name: 'Planned start' }), '08:00')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(db.sent).toHaveLength(1)
    expect(db.sent[0]).toMatchObject({ what: 'insert staff_shifts', row: { staff_id: 'ruth', day: on(0), kind: 'work', starts: '08:00', ends: '09:00', worked_starts: null } })
  })

  it('takes a holiday without asking for times', async () => {
    const user = await show()
    await open(user)
    await user.click(screen.getByRole('button', { name: `Plan Ruth Mathew, ${shortServiceDay(on(3))}` }))
    await user.click(screen.getByRole('radio', { name: 'Holiday' }))
    expect(screen.queryByRole('button', { name: 'Planned start' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await within(card('Ruth Mathew')).findByRole('button', { name: /Holiday$/ })).toBeInTheDocument()
  })

  it('fills in what was worked in one press, once however often it is pressed', async () => {
    db.tables.staff_shifts = [work('s1', on(0), { break_minutes: 30 })]
    const user = await show()
    await open(user)
    await user.click(screen.getByRole('button', { name: /^Ruth Mathew, / }))
    await user.dblClick(screen.getByRole('button', { name: 'Worked as planned' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(db.sent).toHaveLength(1)
    expect(db.sent[0].row).toMatchObject({ worked_starts: '09:00', worked_ends: '17:00', worked_break: 30 })
  })

  it('keeps the day open, and what was typed, when it could not be saved', async () => {
    db.tables.staff_shifts = [work('s1', on(0))]
    const user = await show()
    await open(user)
    await user.click(screen.getByRole('button', { name: /^Ruth Mathew, / }))
    await user.type(screen.getByRole('textbox', { name: 'Note' }), 'Early finish')
    db.fail = { message: 'TypeError: Failed to fetch' }
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Note' })).toHaveValue('Early finish')
  })

  it('moves a week at a time, and back to this one', async () => {
    db.tables.staff_shifts = [away('next', on(7), 'holiday')]
    const user = await show()
    await open(user)
    expect(screen.queryByText('Holiday')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'The week after' }))
    expect(await screen.findByText('Holiday')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'This week' }))
    await waitFor(() => expect(screen.queryByText('Holiday')).toBeNull())
  })

  it('copies the plan of the week before onto the week shown, and says how much', async () => {
    const user = await show()
    await user.click(screen.getByRole('button', { name: 'Copy last week’s plan' }))
    expect(await screen.findByText('3 days copied from the week before.')).toBeInTheDocument()
    expect(db.rpcs).toEqual([{ name: 'staff_copy_week', args: { p_from: on(-7), p_to: on(0) } }])
    db.copied = 0
    await user.click(screen.getByRole('button', { name: 'Copy last week’s plan' }))
    expect(await screen.findByText(/^Nothing to copy/)).toBeInTheDocument()
  })
})

describe('signing a week off', () => {
  it('is refused until every work day says what was worked, naming the days', async () => {
    db.tables.staff_shifts = [work('s1', on(0), worked), work('s2', on(1)), away('s3', on(2), 'holiday')]
    const user = await show()
    await open(user)
    await user.click(signOff())
    expect(screen.getByRole('alert')).toHaveTextContent(`Fill in what was worked first: ${shortServiceDay(on(1))}.`)
    expect(db.sent).toEqual([])
    await user.click(screen.getByRole('button', { name: new RegExp(`^Ruth Mathew, ${shortServiceDay(on(1))}`) }))
    await user.click(screen.getByRole('button', { name: 'Worked as planned' }))
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
    await user.click(signOff())
    expect(await screen.findByText(/^By Paul Pastor, /)).toHaveTextContent(/26 Dec|Dec 26/)
    expect(db.sent.at(-1)).toEqual({ what: 'insert staff_weeks', row: { staff_id: 'ruth', week: monday } })
  })

  it('leaves a signed week to be read only, until the sign-off is taken back', async () => {
    db.tables.staff_shifts = [work('s1', on(0), { ...worked, note: 'Covered the office' })]
    db.tables.staff_weeks = [{ staff_id: 'ruth', week: monday, approved_name: 'Paul Pastor', approved_at: '2026-12-26T10:05:00Z' }]
    const user = await show()
    await open(user)
    const ruth = within(card('Ruth Mathew'))
    expect(ruth.getByText('Signed off')).toBeInTheDocument()
    expect(ruth.getByText('Covered the office')).toBeInTheDocument()
    expect(ruth.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Ruth Mathew’s week', 'Ruth Mathew’s details', 'Take the sign-off back for Ruth Mathew'])
    await user.click(ruth.getByRole('button', { name: /Take the sign-off back/ }))
    expect(await ruth.findByRole('button', { name: /^Ruth Mathew, / })).toBeInTheDocument()
    expect(signOff()).toBeInTheDocument()
  })

  it('says why in words anybody can use when the database refuses', async () => {
    db.tables.staff_shifts = [work('s1', on(0), worked)]
    const user = await show()
    await open(user)
    db.fail = { message: 'Fill in what was worked each day before signing the week off.', code: '22023' }
    await user.click(signOff())
    expect(await screen.findByText('Fill in what was worked each day before signing the week off.')).toBeInTheDocument()
  })
})

describe('the time sheets', () => {
  it('are exported for the days chosen, the week shown to begin with', async () => {
    db.tables.staff_shifts = [work('s1', on(0), worked), work('s2', on(-7), worked)]
    const user = await show()
    await user.click(screen.getByRole('button', { name: 'Export' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Export' }))
    await waitFor(() => expect(db.books).toHaveLength(1))
    expect(db.books[0].file).toBe(`staff-time-sheets-${on(0)}-to-${on(6)}.xlsx`)
    expect(db.books[0].sheets.map((s) => [s.name, s.rows.length])).toEqual([['Time sheet', 1], ['Totals', 1]])
  })
})
