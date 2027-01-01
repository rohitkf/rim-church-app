import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { EventsPage } from './EventsPage'
import { formatTimeValue } from '../lib/dateTimeFormat'
import { toPutRight } from '../test/putRight'
import { unmarked } from '../test/required'

// Dates of birth come through birth_dates() (0256); nothing here is about them.
vi.mock('../lib/birthDates', async (orig) => ({
  ...(await orig<typeof import('../lib/birthDates')>()),
  fetchBirthDates: () => Promise.resolve(new Map()),
}))

/*
 * The diary, and putting something right in it.
 *
 * An event could be added and removed but not changed, so a time that
 * moved by half an hour meant deleting the thing and typing it again —
 * which loses who added it and, for anybody who had already seen it, looks
 * like the event was cancelled.
 */

const TODAY = '2026-09-13'

const state = vi.hoisted(() => ({
  events: [] as Record<string, unknown>[],
  people: [] as Record<string, unknown>[],
  couples: [] as { a: string; b: string }[],
  written: [] as { table: string; op: string; row: unknown; id?: string }[],
  /** The database turns the next write down. */
  refuse: false,
  /** The next insert lands, and its answer never comes. */
  lost: false,
  /** Changes and removals reach no row: gone, or not theirs (row security says nothing). */
  untouched: false,
  openSeries: [] as { id: string }[],
  rpcs: [] as unknown[],
  /** The rows a split run became (0263), as event_run_split leaves them. */
  splitDays: [] as { id: string; event_date: string }[],
}))

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({
    session: { user: { id: 'u1' } },
    isAdmin: true,
    isDepartmentHead: () => false,
  }),
}))

// Who may open the planner: the Calendar's Services view is the planner's
// own list for them, and a filter of the diary for anybody else.
const access = vi.hoisted(() => ({ planner: true }))
vi.mock('../lib/usePageAccess', () => ({
  usePageAccess: () => ({ settled: true, standing: 'admin', canOpen: (path: string) => path !== '/service-planner' || access.planner }),
}))
// The planner's view has its own tests (ServicePlannerIndexPage.test); here
// it is enough to see that the Calendar hands it the month and the chips.
vi.mock('./ServicePlannerIndexPage', () => ({
  ServicesView: ({ cursor, legend }: { cursor: { year: number; month: number }; legend: React.ReactNode }) => (
    <section aria-label="The services">
      <p>
        month {cursor.year}-{cursor.month + 1}
      </p>
      {legend}
    </section>
  ),
}))

vi.mock('../lib/monthGrid', async () => {
  const actual = await vi.importActual<typeof import('../lib/monthGrid')>('../lib/monthGrid')
  return { ...actual, todayIso: () => TODAY , serviceDayIso: () => TODAY}
})

vi.mock('../lib/queries', () => ({
  fetchServices: () => Promise.resolve([]),
  fetchDepartments: () =>
    Promise.resolve([
      { id: 'd1', name: 'Media', color: '#3b82f6' },
      { id: 'd2', name: 'Worship', color: '#f97316' },
      { id: 'd3', name: 'Ushers', color: '#22c55e' },
    ]),
}))

/** A change or a removal, noted, and the rows it reached when they are asked for. */
const wrote = (entry: { table: string; op: string; row: unknown; id?: string }) => {
  state.written.push(entry)
  const answer = { data: state.untouched ? [] : [{ id: entry.id ?? 'x' }], error: null }
  return Object.assign(Promise.resolve(answer), { select: () => Promise.resolve(answer) })
}

vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    rpc: (fn: string, args: unknown) => {
      if (fn === 'event_run_split') {
        state.rpcs.push([fn, args])
        return Promise.resolve({ data: 'RUN', error: null })
      }
      if (fn === 'extend_event_series') {
        state.rpcs.push([fn, args])
        return Promise.resolve({ data: 26, error: null })
      }
      return Promise.resolve(fn === 'married_couples' ? { data: state.couples, error: null } : { data: null, error: { message: 'no' } })
    },
    from: (table: string) => ({
      select: () => {
        const rows = Promise.resolve({
          data:
            table === 'church_events'
              ? state.events
              : table === 'profiles'
                ? state.people
                : table === 'church_event_series'
                  ? state.openSeries
                  : table === 'departments'
                    ? [
                        { id: 'd1', name: 'Media', color: '#3b82f6' },
                        { id: 'd2', name: 'Worship', color: '#f97316' },
                        { id: 'd3', name: 'Ushers', color: '#22c55e' },
                      ]
                    : [],
          error: null,
        })
        const days = Promise.resolve({ data: state.splitDays, error: null })
        return Object.assign(rows, {
          order: () => rows,
          is: () => rows,
          eq: (column: string) => ({ order: () => (column === 'series_id' ? days : rows) }),
        })
      },
      insert: (row: unknown) => {
        if (state.refuse) return Promise.resolve({ error: { message: 'Failed to fetch' } })
        state.written.push({ table, op: 'insert', row })
        if (state.lost) {
          state.lost = false
          return Promise.resolve({ error: { message: 'Failed to fetch' } })
        }
        return Promise.resolve({ error: null })
      },
      update: (row: unknown) => ({
        eq: (_column: string, id: string) => wrote({ table, op: 'update', row, id }),
      }),
      delete: () => ({
        eq: (column: string, id: string) => {
          // A series goes from a date onward (0234): .eq('series_id').gte('event_date').
          if (column === 'series_id') {
            return {
              gte: (_c: string, from: string) => wrote({ table, op: 'delete-series', row: { series: id, from }, id }),
              // The whole of it, when nothing more is asked.
              then: (done: (v: unknown) => unknown) => wrote({ table, op: 'delete-all', row: null, id }).then(done),
            }
          }
          return wrote({ table, op: 'delete', row: null, id })
        },
        in: (_column: string, ids: string[]) => wrote({ table, op: 'delete-days', row: ids }),
      }),
    }),
  },
}))

const meeting = (over: Record<string, unknown> = {}) => ({
  id: 'e1',
  title: 'Members meeting',
  details: null,
  event_date: '2026-09-18',
  ends_on: null,
  start_time: '19:30:00',
  location: 'Main hall',
  department_id: null,
  created_by: 'u9',
  creator: { first_name: 'Grace', last_name: 'Mensah' },
  department: null,
  // What 0262 gave every entry already in the diary: those that repeat are Meetings.
  category: over.repeat_rule ? 'meeting' : 'event',
  ...over,
})

beforeEach(() => {
  access.planner = true
  state.events = [meeting()]
  state.written = []
  state.people = []
  state.couples = []
  state.rpcs = []
  state.splitDays = []
  state.lost = false
  state.untouched = false
})

function show(at = '/events') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[at]}>
        <EventsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

/*
 * A diary row is one line, because twenty of them have to be scannable.
 * Everything else an event carries — where it is, whose it is, whatever
 * was typed under "anything else" — had nowhere to be read.
 */
describe('reading an event', () => {
  it('opens everything the event carries', async () => {
    state.events = [
      meeting({
        details: 'Ps K K Renjith speaking.',
        ends_on: '2026-09-20',
        department: { name: 'Media', color: '#3b82f6' },
        department_id: 'd1',
      }),
    ]
    show()

    // A run is drawn once per day it covers, so there are three of these;
    // any of them opens the same event.
    const rows = await screen.findAllByRole('button', {
      name: /Members meeting — see the details/,
    })
    expect(rows).toHaveLength(3)
    await userEvent.click(rows[2])

    const detail = screen.getByRole('dialog')
    expect(within(detail).getByText(/18–20 Sep/)).toBeInTheDocument()
    expect(within(detail).getByText(/3 days/)).toBeInTheDocument()
    expect(within(detail).getByText(/7:30pm/)).toBeInTheDocument()
    expect(within(detail).getByText('Main hall')).toBeInTheDocument()
    expect(within(detail).getByText('Media')).toBeInTheDocument()
    expect(within(detail).getByText('Ps K K Renjith speaking.')).toBeInTheDocument()
    expect(within(detail).getByText(/Grace Mensah/)).toBeInTheDocument()
  })

  it('says the event is for the whole church when no team owns it', async () => {
    show()
    await userEvent.click(await screen.findByRole('button', { name: /see the details/ }))
    expect(within(screen.getByRole('dialog')).getByText('Whole church')).toBeInTheDocument()
  })

  it('says All teams, not every name, when it is for every team', async () => {
    state.events = [meeting({ department_id: 'd1', department_ids: ['d1', 'd2', 'd3'] })]
    show()
    await userEvent.click(await screen.findByRole('button', { name: /see the details/ }))
    expect(within(screen.getByRole('dialog')).getByText('All teams')).toBeInTheDocument()
  })

  it('names every team an event is for', async () => {
    state.events = [meeting({ department_id: 'd2', department_ids: ['d2', 'd1'], department: { name: 'Worship', color: '#f97316' } })]
    show()
    await userEvent.click(await screen.findByRole('button', { name: /see the details/ }))
    expect(within(screen.getByRole('dialog')).getByText('Worship, Media')).toBeInTheDocument()
  })

  it('goes from reading to editing without a second trip', async () => {
    show()
    await userEvent.click(await screen.findByRole('button', { name: /see the details/ }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Edit' }))

    expect(screen.getByRole('heading', { name: 'Edit this event' })).toBeInTheDocument()
    expect(screen.getByDisplayValue('Members meeting')).toBeInTheDocument()
  })

  it('closes without changing anything', async () => {
    show()
    await userEvent.click(await screen.findByRole('button', { name: /see the details/ }))
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }))

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(state.written).toHaveLength(0)
  })
})

describe('editing an event', () => {
  it('opens the same form, holding what the event already says', async () => {
    show()
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }))

    expect(screen.getByRole('heading', { name: 'Edit this event' })).toBeInTheDocument()
    expect(screen.getByDisplayValue('Members meeting')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Main hall')).toBeInTheDocument()
    // "19:30:00" in the database is "19:30" to a time field, or it shows blank.
    expect(screen.getByRole('button', { name: 'Start time' })).toHaveTextContent(formatTimeValue('19:30'))
    expect(screen.getByText(/18 Sep/)).toBeInTheDocument()
  })

  it('writes the change to the event that was open, and adds nothing', async () => {
    show()
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }))

    const title = screen.getByDisplayValue('Members meeting')
    await userEvent.clear(title)
    await userEvent.type(title, 'Members meeting (moved)')
    await userEvent.click(screen.getByRole('button', { name: /Save changes/ }))

    await waitFor(() => expect(state.written).toHaveLength(1))
    expect(state.written[0]).toMatchObject({
      table: 'church_events',
      op: 'update',
      id: 'e1',
    })
    expect(state.written[0].row).toMatchObject({
      title: 'Members meeting (moved)',
      event_date: '2026-09-18',
      start_time: '19:30',
      location: 'Main hall',
    })
  })

  it('is not called saved when the change reached nothing', async () => {
    state.untouched = true
    show()
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    await userEvent.click(screen.getByRole('button', { name: /Save changes/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Nothing was changed. The event may have been removed already')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('stops a name, a place and a note at what the diary holds', async () => {
    show()
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    expect(screen.getByLabelText('What is it')).toHaveAttribute('maxlength', '120')
    expect(screen.getByLabelText('Where (optional)')).toHaveAttribute('maxlength', '160')
    expect(screen.getByLabelText('Anything else (optional)')).toHaveAttribute('maxlength', '1000')
  })

  /*
   * The name on a diary row is a fact about who decided the thing, not
   * about who last corrected a typo in it.
   */
  it('leaves the name of whoever added it alone', async () => {
    show()
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    await userEvent.click(screen.getByRole('button', { name: /Save changes/ }))

    await waitFor(() => expect(state.written).toHaveLength(1))
    expect(state.written[0].row).not.toHaveProperty('created_by')
  })

  it('can put an end date on an event that had none', async () => {
    show()
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }))

    await userEvent.click(screen.getByRole('button', { name: 'Add an end date' }))
    await userEvent.click(screen.getByRole('button', { name: /Save changes/ }))

    await waitFor(() => expect(state.written).toHaveLength(1))
    expect(state.written[0].row).toMatchObject({ ends_on: '2026-09-19' })
  })

  // A run is drawn once per day it covers; every one of those rows is the
  // same event, and editing any of them has to reach the same row.
  it('edits the one event behind a multi-day run, from any of its days', async () => {
    state.events = [meeting({ id: 'e2', title: 'Fasting prayer', ends_on: '2026-09-20' })]
    show()

    const edits = await screen.findAllByRole('button', { name: 'Edit' })
    expect(edits).toHaveLength(3)

    await userEvent.click(edits[2])
    expect(screen.getByDisplayValue('Fasting prayer')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Save changes/ }))

    await waitFor(() => expect(state.written).toHaveLength(1))
    expect(state.written[0].id).toBe('e2')
  })

  it('still adds a new one when nothing is being edited', async () => {
    show()
    await userEvent.click(await screen.findByRole('button', { name: /Add to calendar/ }))
    await userEvent.click(screen.getByRole('button', { name: /^Event\s?A one-off/ }))
    await userEvent.type(screen.getByLabelText('What is it'), 'Workday')

    const form = screen.getByRole('dialog')
    await userEvent.click(within(form).getByRole('button', { name: /Add to calendar/ }))

    await waitFor(() => expect(state.written).toHaveLength(1))
    expect(state.written[0]).toMatchObject({ op: 'insert' })
    expect(state.written[0].row).toMatchObject({ title: 'Workday', created_by: 'u1' })
  })
})

/*
 * An event used to leave the diary at midnight on the day it ended, which
 * made this page the only record of a thing and then lost it. It is kept
 * now, under its own heading, out of the way of what is still coming.
 */
describe('events that are over', () => {
  const sectionFor = async (name: RegExp) =>
    (await screen.findByRole('heading', { name })).closest('section') as HTMLElement

  /** Past events sit folded under their own heading; open it first. */
  const openPast = async () => {
    const toggle = await screen.findByRole('button', { name: /Past events/ })
    if (toggle.getAttribute('aria-expanded') !== 'true') await userEvent.click(toggle)
    return toggle.closest('section') as HTMLElement
  }

  it('are kept, under Past events rather than among what is coming', async () => {
    state.events = [
      meeting(),
      meeting({ id: 'e2', title: 'Church workday', event_date: '2026-08-22' }),
    ]
    show()

    await screen.findByText('Members meeting')
    const past = await openPast()
    expect(within(past).getByText('Church workday')).toBeInTheDocument()
    expect(within(past).queryByText('Members meeting')).toBeNull()

    const coming = await sectionFor(/Coming up/)
    expect(within(coming).getByText('Members meeting')).toBeInTheDocument()
    expect(within(coming).queryByText('Church workday')).toBeNull()
  })

  it('says how long a finished run was, not which day of it you are on', async () => {
    state.events = [meeting({ id: 'e2', title: 'Week of Prayer', event_date: '2026-08-22', ends_on: '2026-08-28' })]
    show()

    const past = await openPast()
    expect(within(past).getByText(/7 days/)).toBeInTheDocument()
    expect(within(past).queryByText(/Day 1 of 7/)).toBeNull()
    // One row for the whole run, not seven.
    expect(within(past).getAllByRole('listitem')).toHaveLength(1)
  })

  it('can still be corrected, because a record is worth being right', async () => {
    state.events = [meeting({ event_date: '2026-08-22' })]
    show()

    const past = await openPast()
    await userEvent.click(within(past).getByRole('button', { name: 'Edit' }))
    expect(screen.getByRole('heading', { name: 'Edit this event' })).toBeInTheDocument()
    expect(screen.getByDisplayValue('Members meeting')).toBeInTheDocument()
  })

  it('opens what it carried, same as any other row', async () => {
    state.events = [meeting({ event_date: '2026-08-22', details: 'Twelve of us came.' })]
    show()

    await openPast()
    await userEvent.click(await screen.findByRole('button', { name: /see the details/ }))
    expect(within(screen.getByRole('dialog')).getByText('Twelve of us came.')).toBeInTheDocument()
  })

  it('is not there at all for a church with nothing behind it', async () => {
    show()
    await screen.findByText('Members meeting')
    expect(screen.queryByRole('button', { name: /Past events/ })).toBeNull()
  })

  /*
   * Folded, like every page's finished services: the record is a real
   * question, but never the one this page is opened for. The count says
   * whether it is worth opening.
   */
  it('arrives folded, saying how many are inside', async () => {
    state.events = [
      meeting({ id: 'e2', title: 'Church workday', event_date: '2026-08-22' }),
      meeting({ id: 'e3', title: 'Harvest supper', event_date: '2026-07-04' }),
    ]
    show()

    const toggle = await screen.findByRole('button', { name: /Past events/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveTextContent('2')
    expect(screen.queryByRole('button', { name: /Church workday — see the details/ })).toBeNull()

    await userEvent.click(toggle)
    expect(screen.getByRole('button', { name: /Church workday — see the details/ })).toBeInTheDocument()
  })

  it('says how far back they go: no longer than an event is kept', async () => {
    state.events = [meeting({ event_date: '2026-08-22' })]
    show()
    expect(await screen.findByText('The last 60 days, most recent first')).toBeInTheDocument()
  })

  it('keeps the last year, and lets anything older go', async () => {
    state.events = [
      meeting({ id: 'e2', title: 'Last spring', event_date: '2026-03-01' }),
      meeting({ id: 'e3', title: 'Two summers ago', event_date: '2025-06-01' }),
    ]
    show()

    const past = await openPast()
    expect(within(past).getByText('Last spring')).toBeInTheDocument()
    expect(within(past).queryByText('Two summers ago')).toBeNull()
  })
})

/*
 * A husband and wife were two rows on the same day, each with the same
 * number of years. Linked as each other's spouse, they are one.
 */
describe("a couple's anniversary", () => {
  const people = [
    { id: 'r', first_name: 'Rohit', last_name: 'Francis', dob: null, anniversary: '2025-09-20' },
    { id: 'j', first_name: 'Jolsna', last_name: 'Rohit', dob: null, anniversary: '2025-09-20' },
  ]

  it('is one row: the occasion, then both names', async () => {
    state.events = []
    state.people = people
    state.couples = [{ a: 'j', b: 'r' }]
    show()
    const title = await screen.findByText('Wedding anniversary')
    const row = title.closest('li') as HTMLElement
    expect(row.textContent).toContain('Jolsna Rohit & Rohit Francis')
    expect(row.textContent).toContain('1 year')
    expect(row.textContent).not.toContain('1 years')
    expect(screen.getAllByText('Wedding anniversary')).toHaveLength(1)
    expect(screen.queryByText('Rohit Francis')).toBeNull()
  })

  it('stays two rows for two people nobody has linked', async () => {
    state.events = []
    state.people = people
    show()
    expect(await screen.findByText('Rohit Francis')).toBeTruthy()
    expect(screen.getByText('Jolsna Rohit')).toBeTruthy()
    expect(screen.queryByText('Wedding anniversary')).toBeNull()
  })
})

describe('showing one kind at a time', () => {
  it('filters the diary to the kind pressed, and back to everything', async () => {
    show()
    expect(await screen.findAllByText('Members meeting')).not.toHaveLength(0)
    const filter = screen.getByRole('group', { name: 'Show' })
    expect(within(filter).getByRole('button', { name: 'Everything' })).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(within(filter).getByRole('button', { name: 'Birthdays' }))
    expect(within(filter).getByRole('button', { name: 'Birthdays' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByText('Members meeting')).toBeNull()
    expect(screen.getByText('No birthdays coming up.')).toBeInTheDocument()

    await userEvent.click(within(filter).getByRole('button', { name: 'Events' }))
    expect(screen.getAllByText('Members meeting')).not.toHaveLength(0)

    await userEvent.click(within(filter).getByRole('button', { name: 'Everything' }))
    expect(screen.getAllByText('Members meeting')).not.toHaveLength(0)
  })
})

/*
 * The services are planned from here (November 2026). The Service Planner's
 * list and this page showed the same services a tap apart, so the Services
 * chip now shows the planner's own view in the diary's place.
 */
describe('the services, planned from the Calendar', () => {
  function Where() {
    const { pathname, search } = useLocation()
    return <p data-testid="where">{pathname + search}</p>
  }
  function showWithAddress(at = '/events') {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[at]}>
          <EventsPage />
          <Where />
        </MemoryRouter>
      </QueryClientProvider>,
    )
  }

  it('shows the planner’s view in the diary’s place when Services is pressed', async () => {
    showWithAddress()
    expect(await screen.findAllByText('Members meeting')).not.toHaveLength(0)
    await userEvent.click(within(screen.getByRole('group', { name: 'Show' })).getByRole('button', { name: 'Services' }))

    const services = screen.getByRole('region', { name: 'The services' })
    expect(screen.queryByText('Members meeting')).toBeNull()
    // The same chips, still there to go back by, and the address says which view.
    expect(within(services).getByRole('button', { name: 'Services' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByTestId('where')).toHaveTextContent('/events?show=service')

    await userEvent.click(within(services).getByRole('button', { name: 'Everything' }))
    expect(await screen.findAllByText('Members meeting')).not.toHaveLength(0)
    expect(screen.queryByRole('region', { name: 'The services' })).toBeNull()
  })

  it('opens on the services when the address asks, on the month the Calendar is on', async () => {
    showWithAddress('/events?show=service')
    // The Calendar's own month, which starts on this one: the two views share it.
    const now = new Date()
    expect(await screen.findByRole('region', { name: 'The services' })).toHaveTextContent(`month ${now.getFullYear()}-${now.getMonth() + 1}`)
  })

  it('offers New service there, which opens the planner’s form by the address', async () => {
    showWithAddress('/events?show=service')
    await userEvent.click(await screen.findByRole('button', { name: /New service/ }))
    expect(screen.getByTestId('where')).toHaveTextContent('show=service')
    expect(screen.getByTestId('where')).toHaveTextContent('new=1')
    // On the services the one thing to add is a service.
    expect(screen.queryByRole('button', { name: /Add to calendar/ })).toBeNull()
  })

  it('offers a service first when adding from the diary, and goes to the planner’s form', async () => {
    showWithAddress()
    await userEvent.click(await screen.findByRole('button', { name: /Add to calendar/ }))
    const first = screen.getByRole('dialog', { name: 'Add to the calendar' })
    const choices = within(first).getAllByRole('button').map((b) => b.textContent ?? '')
    const at = (word: string) => choices.findIndex((c) => c.startsWith(word))
    expect(at('Service')).toBeGreaterThanOrEqual(0)
    expect(at('Service')).toBeLessThan(at('Event'))

    await userEvent.click(within(first).getByRole('button', { name: /^Service/ }))
    expect(screen.queryByRole('dialog', { name: 'Add to the calendar' })).toBeNull()
    expect(screen.getByTestId('where')).toHaveTextContent('show=service')
    expect(screen.getByTestId('where')).toHaveTextContent('new=1')
    expect(state.written).toHaveLength(0)
  })

  it('stays a filter of the diary for somebody the planner is closed to, with no service to add', async () => {
    access.planner = false
    showWithAddress()
    expect(await screen.findAllByText('Members meeting')).not.toHaveLength(0)
    await userEvent.click(within(screen.getByRole('group', { name: 'Show' })).getByRole('button', { name: 'Services' }))
    expect(screen.queryByRole('region', { name: 'The services' })).toBeNull()
    expect(screen.getByText('No services coming up.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /Add to calendar/ }))
    const first = screen.getByRole('dialog', { name: 'Add to the calendar' })
    expect(within(first).queryByRole('button', { name: /^Service/ })).toBeNull()
  })
})

/*
 * Events that repeat (0234): every week, fortnight, month or year, each
 * occurrence its own row in the diary, joined by the series.
 */
describe('events that repeat', () => {
  beforeEach(() => {
    state.events = []
    state.written = []
  })

  it('adds one row for each time it happens, all of one series', async () => {
    show()
    await userEvent.click(await screen.findByRole('button', { name: /Add to calendar/ }))
    await userEvent.click(screen.getByRole('button', { name: /^Regular meeting\s?Happens/ }))
    await userEvent.type(screen.getByLabelText('What is it'), 'Prayer meeting')
    const form = screen.getByRole('dialog')
    // Weekly is what a regular meeting starts as; given an end date, it is a row a time.
    expect(within(form).getByRole('combobox', { name: 'How often' })).toHaveTextContent('Every week on Sunday')
    await userEvent.click(within(form).getByRole('checkbox', { name: 'No end date' }))
    expect(within(form).getByText(/14 times, each its own in the diary/)).toBeInTheDocument()
    await userEvent.click(within(form).getByRole('button', { name: /Add to calendar/ }))

    await waitFor(() => expect(state.written).toHaveLength(1))
    const rows = state.written[0].row as { event_date: string; series_id: string; repeat_rule: string; title: string }[]
    expect(rows).toHaveLength(14)
    expect(rows[0]).toMatchObject({ event_date: TODAY, repeat_rule: 'weekly', title: 'Prayer meeting' })
    expect(rows[1].event_date).toBe('2026-09-20')
    expect(new Set(rows.map((r) => r.series_id)).size).toBe(1)
  })

  it('asks which ones to remove, and can take this one and every one after it', async () => {
    state.events = [
      meeting({ id: 's1', title: 'Prayer meeting', event_date: '2026-09-20', series_id: 'S', repeat_rule: 'weekly' }),
      meeting({ id: 's2', title: 'Prayer meeting', event_date: '2026-09-27', series_id: 'S', repeat_rule: 'weekly' }),
    ]
    show()
    const remove = await screen.findAllByRole('button', { name: /Remove/ })
    await userEvent.click(remove[0])
    const dialog = screen.getByRole('dialog', { name: /Remove Prayer meeting/ })
    expect(within(dialog).getByRole('button', { name: 'Only this one' })).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'This one and every one after it' }))
    await waitFor(() => expect(state.written).toEqual([{ table: 'church_events', op: 'delete-series', row: { series: 'S', from: '2026-09-20' }, id: 'S' }]))
  })

  it('says in the question itself why a repeat could not be removed', async () => {
    state.untouched = true
    state.events = [meeting({ id: 's1', title: 'Prayer meeting', event_date: '2026-09-20', series_id: 'S', repeat_rule: 'weekly' })]
    show()
    await userEvent.click((await screen.findAllByRole('button', { name: /Remove/ }))[0])
    const dialog = screen.getByRole('dialog', { name: /Remove Prayer meeting/ })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Only this one' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Nothing was changed.')
  })

  // On a poor connection the first save can land and its answer be lost.
  it.each([
    ['with no end date', 'church_event_series', false],
    ['with a last day', 'church_events', true],
  ])('is in the diary once when Add is pressed again after a lost answer, %s', async (_what, table, ends) => {
    state.lost = true
    show()
    await userEvent.click(await screen.findByRole('button', { name: /Add to calendar/ }))
    await userEvent.click(screen.getByRole('button', { name: /^Regular meeting\s?Happens/ }))
    await userEvent.type(screen.getByLabelText('What is it'), 'Prayer meeting')
    const form = screen.getByRole('dialog')
    if (ends) await userEvent.click(within(form).getByRole('checkbox', { name: 'No end date' }))
    await userEvent.click(within(form).getByRole('button', { name: /Add to calendar/ }))
    await within(form).findByRole('alert')
    await userEvent.click(within(form).getByRole('button', { name: /Add to calendar/ }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    const idOf = (row: unknown) => (Array.isArray(row) ? row[0].series_id : (row as { id: string }).id) as string
    const first = idOf(state.written[0].row)
    expect(state.written.map((w) => [w.table, w.op])).toEqual([
      [table, 'insert'],
      ['church_events', 'delete-all'],
      ['church_event_series', 'delete'],
      [table, 'insert'],
    ])
    expect([state.written[1].id, state.written[2].id, idOf(state.written[3].row)]).toEqual([first, first, first])
  })

  it('says how it repeats when it is opened', async () => {
    state.events = [meeting({ id: 's1', title: 'Prayer meeting', event_date: '2026-09-20', series_id: 'S', repeat_rule: 'weekly' })]
    show()
    await userEvent.click(await screen.findByRole('button', { name: /see the details/ }))
    expect(within(screen.getByRole('dialog')).getByText('Repeats every week on Sunday')).toBeInTheDocument()
  })

  it('changes this one and every one after it, leaving earlier ones', async () => {
    state.events = [
      meeting({ id: 's0', title: 'Prayer meeting', event_date: '2026-09-13', series_id: 'S', repeat_rule: 'weekly' }),
      meeting({ id: 's1', title: 'Prayer meeting', event_date: '2026-09-20', series_id: 'S', repeat_rule: 'weekly' }),
      meeting({ id: 's2', title: 'Prayer meeting', event_date: '2026-09-27', series_id: 'S', repeat_rule: 'weekly' }),
    ]
    show()
    const edits = await screen.findAllByRole('button', { name: 'Edit' })
    await userEvent.click(edits[1])
    const title = screen.getByDisplayValue('Prayer meeting')
    await userEvent.clear(title)
    await userEvent.type(title, 'Prayer evening')
    await userEvent.click(screen.getByRole('radio', { name: 'This one and every one after it' }))
    await userEvent.click(screen.getByRole('button', { name: /Save changes/ }))
    await waitFor(() => expect(state.written).toHaveLength(2))
    expect(state.written.map((w) => w.id).sort()).toEqual(['s1', 's2'])
    expect(state.written[0].row).toMatchObject({ title: 'Prayer evening' })
  })

  it('goes on with no end date: a series row, and the database makes the next six months', async () => {
    state.rpcs = []
    show()
    await userEvent.click(await screen.findByRole('button', { name: /Add to calendar/ }))
    await userEvent.click(screen.getByRole('button', { name: /^Regular meeting\s?Happens/ }))
    await userEvent.type(screen.getByLabelText('What is it'), 'Prayer meeting')
    const form = screen.getByRole('dialog')
    // Nothing to tick: a regular meeting goes on until it is stopped.
    expect(within(form).getByRole('checkbox', { name: 'No end date' })).toBeChecked()
    expect(within(form).getByText(/goes on until you stop it/)).toBeInTheDocument()
    await userEvent.click(within(form).getByRole('button', { name: /Add to calendar/ }))

    await waitFor(() => expect(state.rpcs).toHaveLength(1))
    expect(state.written).toHaveLength(1)
    expect(state.written[0]).toMatchObject({ table: 'church_event_series', op: 'insert' })
    const series = state.written[0].row as { id: string; rule: string; anchor_date: string; generated_through: string }
    expect(series).toMatchObject({ rule: 'weekly', anchor_date: TODAY, generated_through: '2026-09-12' })
    expect(state.rpcs[0]).toEqual(['extend_event_series', { only_series: series.id }])
  })

  it('stops an open-ended one when this and every one after it are removed', async () => {
    state.openSeries = [{ id: 'S' }]
    state.events = [meeting({ id: 's1', title: 'Prayer meeting', event_date: '2026-09-20', series_id: 'S', repeat_rule: 'weekly' })]
    show()
    await userEvent.click(await screen.findByRole('button', { name: /see the details/ }))
    expect(within(screen.getByRole('dialog')).getByText('Repeats every week on Sunday, with no end date')).toBeInTheDocument()
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }))
    await userEvent.click((await screen.findAllByRole('button', { name: /Remove/ }))[0])
    await userEvent.click(screen.getByRole('button', { name: 'This one and every one after it' }))
    await waitFor(() => expect(state.written.map((w) => w.op)).toEqual(['update', 'delete-series']))
    expect(state.written[0]).toMatchObject({ table: 'church_event_series', id: 'S' })
    state.openSeries = []
  })

  it('shows a Repeats chip on each one, not which day of a run it is', async () => {
    state.events = [
      meeting({ id: 's1', title: 'Prayer meeting', event_date: '2026-09-20', ends_on: '2026-09-22', series_id: 'S', repeat_rule: 'weekly' }),
    ]
    show()
    const row = (await screen.findAllByRole('button', { name: /Prayer meeting — see the details/ }))[0]
    expect(row).toHaveTextContent('Regular')
    expect(row).toHaveTextContent('Every week')
    expect(row).not.toHaveTextContent(/Day \d of/)
  })

  it('is a category of its own in the filter, apart from one-off events', async () => {
    state.events = [
      meeting({ id: 's1', title: 'Prayer meeting', event_date: '2026-09-20', series_id: 'S', repeat_rule: 'weekly' }),
      meeting({ id: 'e9', title: 'Workday', event_date: '2026-09-21' }),
    ]
    show()
    await screen.findAllByRole('button', { name: /Prayer meeting — see the details/ })
    await userEvent.click(screen.getByRole('button', { name: 'Regular meetings' }))
    expect(screen.getAllByRole('button', { name: /Prayer meeting — see the details/ }).length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: /Workday — see the details/ })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Events' }))
    expect(screen.queryByRole('button', { name: /Prayer meeting — see the details/ })).toBeNull()
    expect(screen.getByRole('button', { name: /Workday — see the details/ })).toBeInTheDocument()
  })

  it('shows when it ends as well as when it starts', async () => {
    state.events = [meeting({ id: 'm1', end_time: '21:00:00' })]
    show()
    await userEvent.click(await screen.findByRole('button', { name: /see the details/ }))
    expect(within(screen.getByRole('dialog')).getByText(/7:30pm – 9:00pm/)).toBeInTheDocument()
  })

  it('will not save a one-day event that ends before it starts', async () => {
    state.events = [meeting({ id: 'm1', end_time: '19:00:00' })]
    show()
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    expect(screen.getByRole('alert')).toHaveTextContent('It ends before it starts')
    await userEvent.click(screen.getByRole('button', { name: /Save changes/ }))
    expect(toPutRight()).toEqual(['It ends before it starts. Change one of the times.'])
    expect(screen.getByRole('button', { name: 'Start time' })).toHaveClass('field-error')
    expect(screen.getByRole('button', { name: 'End time' })).toHaveClass('field-error')
    expect(state.written).toHaveLength(0)
  })
})

/*
 * An event for several teams (0237): All teams, or any of them ticked.
 */
describe('which teams an event is for', () => {
  it('starts on Whole church, and ticking teams makes it theirs', async () => {
    state.events = []
    show()
    await userEvent.click(await screen.findByRole('button', { name: /Add to calendar/ }))
    await userEvent.click(screen.getByRole('button', { name: /^Event\s?A one-off/ }))
    await userEvent.type(screen.getByLabelText('What is it'), 'Rehearsal')
    const form = screen.getByRole('dialog')
    const teams = within(form).getByRole('group', { name: 'Who is it for' })
    expect(within(teams).getByRole('checkbox', { name: 'Whole church' })).toBeChecked()

    await userEvent.click(within(teams).getByRole('checkbox', { name: 'Worship' }))
    await userEvent.click(within(teams).getByRole('checkbox', { name: 'Media' }))
    expect(within(teams).getByRole('checkbox', { name: 'Whole church' })).not.toBeChecked()
    await userEvent.click(within(form).getByRole('button', { name: /Add to calendar/ }))

    await waitFor(() => expect(state.written).toHaveLength(1))
    expect(state.written[0].row).toMatchObject({ department_id: 'd2', department_ids: ['d2', 'd1'] })
  })

  it('goes back to Whole church, and writes no team', async () => {
    state.events = []
    show()
    await userEvent.click(await screen.findByRole('button', { name: /Add to calendar/ }))
    await userEvent.click(screen.getByRole('button', { name: /^Event\s?A one-off/ }))
    await userEvent.type(screen.getByLabelText('What is it'), 'Picnic')
    const form = screen.getByRole('dialog')
    const teams = within(form).getByRole('group', { name: 'Who is it for' })
    await userEvent.click(within(teams).getByRole('checkbox', { name: 'Media' }))
    await userEvent.click(within(teams).getByRole('checkbox', { name: 'Whole church' }))
    expect(within(teams).getByRole('checkbox', { name: 'Media' })).not.toBeChecked()
    await userEvent.click(within(form).getByRole('button', { name: /Add to calendar/ }))

    await waitFor(() => expect(state.written).toHaveLength(1))
    expect(state.written[0].row).toMatchObject({ department_id: null, department_ids: [] })
  })

  it('opens an edit holding the teams it already has', async () => {
    state.events = [meeting({ department_id: 'd2', department_ids: ['d2', 'd1'] })]
    show()
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    const teams = within(screen.getByRole('dialog')).getByRole('group', { name: 'Who is it for' })
    expect(within(teams).getByRole('checkbox', { name: 'Worship' })).toBeChecked()
    expect(within(teams).getByRole('checkbox', { name: 'Media' })).toBeChecked()
    expect(within(teams).getByRole('checkbox', { name: 'Whole church' })).not.toBeChecked()
  })

  it('ticks every team with All teams, and clears them again', async () => {
    state.events = []
    show()
    await userEvent.click(await screen.findByRole('button', { name: /Add to calendar/ }))
    await userEvent.click(screen.getByRole('button', { name: /^Event\s?A one-off/ }))
    await userEvent.type(screen.getByLabelText('What is it'), 'Team night')
    const form = screen.getByRole('dialog')
    const teams = within(form).getByRole('group', { name: 'Who is it for' })
    await userEvent.click(within(teams).getByRole('checkbox', { name: 'All teams' }))
    expect(within(teams).getByRole('checkbox', { name: 'Media' })).toBeChecked()
    expect(within(teams).getByRole('checkbox', { name: 'Worship' })).toBeChecked()
    expect(within(teams).getByRole('checkbox', { name: 'Whole church' })).not.toBeChecked()
    await userEvent.click(within(form).getByRole('button', { name: /Add to calendar/ }))

    await waitFor(() => expect(state.written).toHaveLength(1))
    expect(state.written[0].row).toMatchObject({ department_ids: ['d1', 'd2', 'd3'] })
  })
})

describe('links in an event', () => {
  it('makes the addresses in its details and its place tappable', async () => {
    state.events = [
      meeting({ details: 'Meeting Link\n\nhttps://us02web.zoom.us/j/123 Passcode: 1', location: 'www.example.org/hall' }),
    ]
    show()
    await userEvent.click(await screen.findByRole('button', { name: /see the details/ }))
    const detail = screen.getByRole('dialog')
    expect(within(detail).getByRole('link', { name: 'https://us02web.zoom.us/j/123' })).toHaveAttribute(
      'href',
      'https://us02web.zoom.us/j/123',
    )
    expect(within(detail).getByRole('link', { name: 'www.example.org/hall' })).toHaveAttribute(
      'href',
      'https://www.example.org/hall',
    )
    expect(within(detail).getByText(/Passcode: 1/)).toBeInTheDocument()
  })
})

describe('an event with links', () => {
  it('saves each link with the name to show', async () => {
    state.events = []
    show()
    await userEvent.click(await screen.findByRole('button', { name: /Add to calendar/ }))
    await userEvent.click(screen.getByRole('button', { name: /^Event\s?A one-off/ }))
    await userEvent.type(screen.getByLabelText('What is it'), 'Stand up')
    const form = screen.getByRole('dialog')
    await userEvent.click(within(form).getByRole('button', { name: '+ Add a link' }))
    await userEvent.type(within(form).getByLabelText('Link 1 name'), 'Join on Zoom')
    await userEvent.type(within(form).getByLabelText('Link 1 address'), 'https://us02web.zoom.us/j/9')
    await userEvent.click(within(form).getByRole('button', { name: '+ Add a link' }))
    await userEvent.type(within(form).getByLabelText('Link 2 address'), 'www.example.org/form')
    // A third row left empty is dropped.
    await userEvent.click(within(form).getByRole('button', { name: '+ Add a link' }))
    await userEvent.click(within(form).getByRole('button', { name: /Add to calendar/ }))
    await waitFor(() => expect(state.written).toHaveLength(1))
    expect(state.written[0].row).toMatchObject({
      links: [
        { label: 'Join on Zoom', url: 'https://us02web.zoom.us/j/9' },
        { label: null, url: 'https://www.example.org/form' },
      ],
    })
  })

  it('will not save something that is not a web address', async () => {
    state.events = []
    show()
    await userEvent.click(await screen.findByRole('button', { name: /Add to calendar/ }))
    await userEvent.click(screen.getByRole('button', { name: /^Event\s?A one-off/ }))
    await userEvent.type(screen.getByLabelText('What is it'), 'Stand up')
    const form = screen.getByRole('dialog')
    await userEvent.click(within(form).getByRole('button', { name: '+ Add a link' }))
    await userEvent.type(within(form).getByLabelText('Link 1 address'), 'javascript:alert(1)')
    expect(screen.getByRole('alert')).toHaveTextContent(/isn’t a web address/)
    await userEvent.click(within(form).getByRole('button', { name: /Add to calendar/ }))
    expect(toPutRight()).toEqual(expect.arrayContaining(['One of the links isn’t a web address. It should start with https://']))
    expect(state.written).toHaveLength(0)
  })

  it('puts each behind a button with its name, on the event and on its row', async () => {
    state.events = [
      meeting({
        links: [
          { label: 'Join on Zoom', url: 'https://us02web.zoom.us/j/9' },
          { label: null, url: 'https://f.test/2' },
        ],
      }),
    ]
    show()
    expect(await screen.findByRole('link', { name: 'Join on Zoom' })).toHaveAttribute('href', 'https://us02web.zoom.us/j/9')
    expect(screen.getByRole('link', { name: 'Open link' })).toHaveAttribute('href', 'https://f.test/2')
    await userEvent.click(screen.getByRole('button', { name: /see the details/ }))
    const card = screen.getByRole('dialog')
    expect(within(card).getByRole('link', { name: /Join on Zoom/ })).toHaveAttribute('href', 'https://us02web.zoom.us/j/9')
    expect(within(card).getByRole('link', { name: /Open link/ })).toHaveAttribute('href', 'https://f.test/2')
  })

  it('still shows the one link an older event has', async () => {
    state.events = [meeting({ link: 'https://old.test/1' })]
    show()
    expect(await screen.findByRole('link', { name: 'Open link' })).toHaveAttribute('href', 'https://old.test/1')
  })

  it('opens an edit holding the links it has', async () => {
    state.events = [meeting({ links: [{ label: 'Join on Zoom', url: 'https://z.test/1' }] })]
    show()
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    const form = screen.getByRole('dialog')
    expect(within(form).getByLabelText('Link 1 name')).toHaveValue('Join on Zoom')
    expect(within(form).getByLabelText('Link 1 address')).toHaveValue('https://z.test/1')
  })
})

describe("an event's notes", () => {
  it('shows what was written under Anything else on its row', async () => {
    state.events = [meeting({ details: 'Bring your Bible.\nMeeting ID: 873 9595\nPasscode: 1\nCome early.' })]
    show()
    const row = await screen.findByRole('button', { name: /see the details/ })
    const notes = within(row).getByText(/Bring your Bible\./)
    expect(notes).toHaveTextContent(/Come early\./)
    // All of it, not cut to two lines.
    expect(notes.className).not.toMatch(/line-clamp/)
  })
})

describe('opening one event from elsewhere', () => {
  it('opens its card when the address names it (the Dashboard’s View event)', async () => {
    state.events = [meeting({ id: 'e7', title: 'Prophetical Prayer' })]
    show('/events?event=e7')
    const card = await screen.findByRole('dialog')
    expect(within(card).getByRole('heading', { name: 'Prophetical Prayer' })).toBeInTheDocument()
  })
})

/*
 * Event or Regular meeting is the maker's choice (0262), asked first.
 */
describe('event or regular meeting', () => {
  it('asks which it is before anything else, with what each one means', async () => {
    show()
    await userEvent.click(await screen.findByRole('button', { name: /Add to calendar/ }))
    const first = screen.getByRole('dialog', { name: 'Add to the calendar' })
    expect(within(first).getByText('What are you adding?')).toBeInTheDocument()
    expect(within(first).getByRole('button', { name: /^Event\s?A one-off/ })).toHaveTextContent(/conference, a baptism, a workday, a leaders’ meeting/)
    expect(within(first).getByRole('button', { name: /^Regular meeting\s?Happens/ })).toHaveTextContent(/Bible study, choir practice, a prayer meeting/)
    // Nothing to fill in yet, and nothing to save.
    expect(within(first).queryByLabelText('What is it')).toBeNull()
    expect(within(first).queryByRole('button', { name: /Add to calendar/ })).toBeNull()
    expect(state.written).toHaveLength(0)
  })

  it('gives an event a date and nothing about repeating, unless it happens more than once', async () => {
    show()
    await userEvent.click(await screen.findByRole('button', { name: /Add to calendar/ }))
    await userEvent.click(screen.getByRole('button', { name: /^Event\s?A one-off/ }))
    const form = screen.getByRole('dialog', { name: 'Add an event' })
    expect(within(form).queryByRole('combobox', { name: 'Repeats' })).toBeNull()
    expect(within(form).queryByRole('combobox', { name: 'How often' })).toBeNull()
    expect(within(form).queryByRole('checkbox', { name: 'No end date' })).toBeNull()

    await userEvent.click(within(form).getByRole('checkbox', { name: 'It happens more than once' }))
    expect(within(form).getByRole('combobox', { name: 'Repeats' })).toHaveTextContent('Every week on Sunday')
    // A guest for a few Sundays ends; it is not open-ended unless somebody says so.
    expect(within(form).getByRole('checkbox', { name: 'No end date' })).not.toBeChecked()

    await userEvent.click(within(form).getByRole('checkbox', { name: 'It happens more than once' }))
    expect(within(form).queryByRole('combobox', { name: 'Repeats' })).toBeNull()
    await userEvent.type(within(form).getByLabelText('What is it'), 'Workday')
    await userEvent.click(within(form).getByRole('button', { name: /Add to calendar/ }))
    await waitFor(() => expect(state.written).toHaveLength(1))
    expect(state.written[0].row).toMatchObject({ title: 'Workday', category: 'event' })
    state.written = []
  })

  it('gives a regular meeting its first day and how often, going on until it is stopped', async () => {
    state.rpcs = []
    show()
    await userEvent.click(await screen.findByRole('button', { name: /Add to calendar/ }))
    await userEvent.click(screen.getByRole('button', { name: /^Regular meeting\s?Happens/ }))
    const form = screen.getByRole('dialog', { name: 'Add a regular meeting' })
    expect(within(form).getByText('The first one is on')).toBeInTheDocument()
    expect(within(form).getByRole('combobox', { name: 'How often' })).toHaveTextContent('Every week on Sunday')
    expect(within(form).getByRole('checkbox', { name: 'No end date' })).toBeChecked()
    // It always repeats: "does not repeat" is not one of the answers.
    await userEvent.click(within(form).getByRole('combobox', { name: 'How often' }))
    expect(screen.queryByRole('option', { name: 'Does not repeat' })).toBeNull()
    await userEvent.click(screen.getByRole('option', { name: /^Every month on the \w+ Sunday$/ }))

    await userEvent.type(within(form).getByLabelText('What is it'), 'Members meeting')
    await userEvent.click(within(form).getByRole('button', { name: /Add to calendar/ }))
    await waitFor(() => expect(state.written).toHaveLength(1))
    expect(state.written[0]).toMatchObject({ table: 'church_event_series', op: 'insert' })
    expect(state.written[0].row).toMatchObject({ title: 'Members meeting', category: 'meeting', rule: 'monthly_weekday' })
    state.written = []
  })

  it('goes back to the first step and keeps what was typed', async () => {
    show()
    await userEvent.click(await screen.findByRole('button', { name: /Add to calendar/ }))
    await userEvent.click(screen.getByRole('button', { name: /^Regular meeting\s?Happens/ }))
    await userEvent.type(screen.getByLabelText('What is it'), 'Leaders’ meeting')
    await userEvent.click(screen.getByRole('button', { name: 'Not a regular meeting?' }))
    await userEvent.click(screen.getByRole('button', { name: /^Event\s?A one-off/ }))
    const form = screen.getByRole('dialog', { name: 'Add an event' })
    expect(within(form).getByLabelText('What is it')).toHaveValue('Leaders’ meeting')
    // And it is an event now: one date, no repeating.
    expect(within(form).queryByRole('combobox', { name: 'How often' })).toBeNull()
  })

  it('shows what was chosen, not whether it repeats', async () => {
    state.events = [
      meeting({ id: 'm1', title: 'Members meeting', category: 'meeting' }),
      meeting({ id: 'f1', title: 'Fundraiser', event_date: '2026-09-20', series_id: 'S', repeat_rule: 'weekly', category: 'event' }),
    ]
    show('/events?show=meetings')
    expect(await screen.findByText('Members meeting')).toBeInTheDocument()
    expect(screen.queryByText('Fundraiser')).toBeNull()
  })

  it('keeps an entry’s choice when it is edited', async () => {
    state.events = [meeting({ id: 'm1', title: 'Members meeting', category: 'meeting' })]
    show()
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    expect(within(screen.getByRole('dialog')).getByRole('radio', { name: 'Regular meeting' })).toBeChecked()
  })
})

/*
 * A run of days, changed a day at a time (0263): the same choices as a
 * meeting's, said in days, and "every day of it" as well.
 */
describe('a run of days', () => {
  const run = () =>
    meeting({ id: 'r1', title: 'Conference', event_date: '2026-09-20', ends_on: '2026-09-22', start_time: '09:00:00', end_time: '17:00:00' })
  const split = [
    { id: 'd20', event_date: '2026-09-20' },
    { id: 'd21', event_date: '2026-09-21' },
    { id: 'd22', event_date: '2026-09-22' },
  ]
  /** The Edit on the run's second day in the list. */
  const editDay = async (n: number) => {
    const edits = await screen.findAllByRole('button', { name: 'Edit' })
    await userEvent.click(edits[n])
  }

  it('is changed whole unless somebody says otherwise', async () => {
    state.events = [run()]
    show()
    await editDay(1)
    const form = screen.getByRole('dialog')
    expect(within(form).getByRole('radio', { name: 'Every day of it' })).toBeChecked()
    await userEvent.click(within(form).getByRole('button', { name: /Save/ }))
    await waitFor(() => expect(state.written).toHaveLength(1))
    expect(state.written[0]).toMatchObject({ op: 'update', id: 'r1' })
    expect(state.rpcs).toEqual([])
  })

  it('changes only the day it was opened from, splitting the run once', async () => {
    state.events = [run()]
    state.splitDays = split
    show()
    await editDay(1)
    const form = screen.getByRole('dialog')
    await userEvent.click(within(form).getByRole('radio', { name: /Only this day/ }))
    const where = within(form).getByPlaceholderText(/Main hall|Where/i) as HTMLInputElement
    await userEvent.clear(where)
    await userEvent.type(where, 'Upper room')
    await userEvent.click(within(form).getByRole('button', { name: /Save/ }))

    await waitFor(() => expect(state.written).toHaveLength(1))
    expect(state.rpcs).toEqual([['event_run_split', { p_event: 'r1' }]])
    expect(state.written[0]).toMatchObject({ op: 'update', id: 'd21' })
    // The day on its own: its own date, and none of the run's times (it had neither).
    expect(state.written[0].row).toMatchObject({ location: 'Upper room', event_date: '2026-09-21', ends_on: null, start_time: null, end_time: null })
  })

  it('changes that day and the days after it, and leaves the days before', async () => {
    state.events = [run()]
    state.splitDays = split
    show()
    await editDay(1)
    const form = screen.getByRole('dialog')
    await userEvent.click(within(form).getByRole('radio', { name: 'This day and the days after it' }))
    await userEvent.click(within(form).getByRole('button', { name: /Save/ }))
    await waitFor(() => expect(state.written).toHaveLength(2))
    expect(state.written.map((w) => w.id).sort()).toEqual(['d21', 'd22'])
  })

  it('takes away one day of it, or all of it', async () => {
    state.events = [run()]
    state.splitDays = split
    show()
    const removes = await screen.findAllByRole('button', { name: /Remove/ })
    await userEvent.click(removes[1])
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Only this day' }))
    await waitFor(() => expect(state.written).toEqual([{ table: 'church_events', op: 'delete-days', row: ['d21'] }]))
    expect(state.rpcs).toEqual([['event_run_split', { p_event: 'r1' }]])
  })

  it('reads as one event across its days once split', async () => {
    state.events = split.map((d) =>
      meeting({ id: d.id, title: 'Conference', event_date: d.event_date, series_id: 'RUN', repeat_rule: 'daily', category: 'event' }),
    )
    show()
    expect(await screen.findByText(/Day 2 of 3/)).toBeInTheDocument()
    expect(screen.queryByText(/Repeats/)).toBeNull()
  })
})

/*
 * A screen at a time. The Owner: "add lazy loading to EVENTS page so that
 * the page scrolling isn't so long. And that we load more events when we
 * press show more." A year of the diary is some hundred and ninety rows.
 */
describe('a long diary, a screen at a time', () => {
  // One event a day for forty days from tomorrow, and fifteen in the weeks before today.
  const day = (offset: number) => new Date(Date.parse(TODAY) + offset * 86_400_000).toISOString().slice(0, 10)
  const ahead = Array.from({ length: 40 }, (_, i) => meeting({ id: `a${i + 1}`, title: `Coming ${i + 1}`, event_date: day(i + 1) }))
  const behind = Array.from({ length: 15 }, (_, i) => meeting({ id: `p${i + 1}`, title: `Held ${i + 1}`, event_date: day(-(i + 1)) }))
  const comingUp = () => screen.getByRole('region', { name: 'Coming up' })
  const titles = (within_: HTMLElement, prefix: string) =>
    within(within_)
      .queryAllByText(new RegExp(`^${prefix} \\d+$`))
      .map((el) => el.textContent)

  it('draws the first ten and says how many more there are, and up to when', async () => {
    state.events = ahead
    show()
    await screen.findByText('Coming 1')
    expect(titles(comingUp(), 'Coming')).toEqual(Array.from({ length: 10 }, (_, i) => `Coming ${i + 1}`))
    expect(within(comingUp()).getByRole('status')).toHaveTextContent(/^30 more after .*Sep.* 23/)
    // Nothing has been opened up, so there is nothing to fold back.
    expect(within(comingUp()).queryByRole('button', { name: /Show fewer/ })).toBeNull()
  })

  it('brings twenty more each time Show more is pressed, until that is everything', async () => {
    state.events = ahead
    show()
    await screen.findByText('Coming 1')
    await userEvent.click(within(comingUp()).getByRole('button', { name: 'Show more of what is coming up' }))
    expect(titles(comingUp(), 'Coming')).toHaveLength(30)
    expect(within(comingUp()).getByRole('status')).toHaveTextContent(/^10 more after /)
    await userEvent.click(within(comingUp()).getByRole('button', { name: 'Show more of what is coming up' }))
    expect(titles(comingUp(), 'Coming')).toHaveLength(40)
    expect(within(comingUp()).queryByRole('button', { name: /Show more/ })).toBeNull()
    expect(within(comingUp()).getByRole('status')).toHaveTextContent('That is everything coming up.')
  })

  it('folds back to the first ten with Show fewer', async () => {
    state.events = ahead
    show()
    await screen.findByText('Coming 1')
    await userEvent.click(within(comingUp()).getByRole('button', { name: 'Show more of what is coming up' }))
    await userEvent.click(within(comingUp()).getByRole('button', { name: 'Show fewer of what is coming up' }))
    expect(titles(comingUp(), 'Coming')).toHaveLength(10)
    expect(within(comingUp()).queryByRole('button', { name: /Show fewer/ })).toBeNull()
  })

  it('never cuts a day in half: a day with twelve things on shows all twelve', async () => {
    state.events = [
      ...Array.from({ length: 12 }, (_, i) => meeting({ id: `b${i}`, title: `Busy ${i + 1}`, event_date: day(1), start_time: `${String(8 + i).padStart(2, '0')}:00:00` })),
      meeting({ id: 'later', title: 'Coming 99', event_date: day(2) }),
    ]
    show()
    await screen.findByText('Busy 1')
    expect(titles(comingUp(), 'Busy')).toHaveLength(12)
    expect(within(comingUp()).queryByText('Coming 99')).toBeNull()
    expect(within(comingUp()).getByRole('status')).toHaveTextContent(/^1 more after /)
  })

  it('offers nothing when the diary is shorter than a screen', async () => {
    state.events = ahead.slice(0, 4)
    show()
    await screen.findByText('Coming 1')
    expect(titles(comingUp(), 'Coming')).toHaveLength(4)
    expect(within(comingUp()).queryByRole('button', { name: /Show (more|fewer)/ })).toBeNull()
    expect(within(comingUp()).queryByRole('status')).toBeNull()
  })

  it('starts another kind from its top: more of everything is not more of the meetings', async () => {
    state.events = [
      ...ahead,
      ...Array.from({ length: 14 }, (_, i) => meeting({ id: `m${i}`, title: `Weekly ${i + 1}`, event_date: day(50 + i), category: 'meeting' })),
    ]
    show()
    await screen.findByText('Coming 1')
    await userEvent.click(within(comingUp()).getByRole('button', { name: 'Show more of what is coming up' }))
    expect(titles(comingUp(), 'Coming')).toHaveLength(30)
    await userEvent.click(within(screen.getByRole('group', { name: 'Show' })).getByRole('button', { name: 'Regular meetings' }))
    expect(titles(comingUp(), 'Weekly')).toHaveLength(10)
    // Named for the kind it is showing.
    expect(within(comingUp()).getByRole('button', { name: 'Show more regular meetings coming up' })).toBeInTheDocument()
    // And back to everything: from its top again.
    await userEvent.click(within(screen.getByRole('group', { name: 'Show' })).getByRole('button', { name: 'Everything' }))
    expect(titles(comingUp(), 'Coming')).toHaveLength(10)
  })

  it('pages what has been too, newest first, once Past events is opened', async () => {
    state.events = [...behind, ahead[0]]
    show()
    await screen.findByText('Coming 1')
    await userEvent.click(screen.getByRole('button', { name: /Past events/ }))
    const pastList = screen.getByRole('region', { name: 'Past events' })
    expect(titles(pastList, 'Held')).toEqual(Array.from({ length: 10 }, (_, i) => `Held ${i + 1}`))
    expect(within(pastList).getByRole('status')).toHaveTextContent(/^5 more before /)
    await userEvent.click(within(pastList).getByRole('button', { name: 'Show more past events' }))
    expect(titles(pastList, 'Held')).toHaveLength(15)
    expect(within(pastList).getByRole('status')).toHaveTextContent('That is every past event kept.')
    // The calendar still dots every day: the lists are shorter, the diary is not.
    expect(titles(comingUp(), 'Coming')).toEqual(['Coming 1'])
  })
})


describe('adding to the calendar too soon, or with it refused', () => {
  const open = async () => {
    state.refuse = false
    state.written = []
    state.events = []
    show()
    await userEvent.click(await screen.findByRole('button', { name: /Add to calendar/ }))
    await userEvent.click(screen.getByRole('button', { name: /^Event\s?A one-off/ }))
    return screen.getByRole('dialog')
  }

  it('says what is missing, rings it, and adds nothing', async () => {
    const form = await open()
    await userEvent.click(within(form).getByRole('button', { name: /Add to calendar/ }))
    expect(toPutRight()).toEqual(['Say what it is.'])
    expect(within(form).getByLabelText('What is it')).toHaveAttribute('aria-invalid', 'true')
    expect(unmarked(form)).toEqual([])
    expect(state.written).toHaveLength(0)
  })

  it('has forgotten it when the form is closed and opened again', async () => {
    const form = await open()
    await userEvent.click(within(form).getByRole('button', { name: /Add to calendar/ }))
    expect(toPutRight()).not.toEqual([])
    await userEvent.click(within(form).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await userEvent.click(await screen.findByRole('button', { name: /Add to calendar/ }))
    await userEvent.click(screen.getByRole('button', { name: /^Event\s?A one-off/ }))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByLabelText('What is it')).not.toHaveAttribute('aria-invalid', 'true')
  })

  it('says why it was refused inside the form, not on the page behind it', async () => {
    const form = await open()
    await userEvent.type(within(form).getByLabelText('What is it'), 'Picnic')
    state.refuse = true
    await userEvent.click(within(form).getByRole('button', { name: /Add to calendar/ }))
    expect(await within(form).findByRole('alert')).toHaveTextContent(/Could not reach the server/)
    expect(within(form).getByLabelText('What is it')).toHaveValue('Picnic')
    state.refuse = false
  })
})
