import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CelebrationsPanel } from './CelebrationsPanel'
import { celebrationDays } from '../lib/celebrations'
import { DISPLAY_DEFAULTS, type Celebrations } from '../lib/display'

// birth_dates() (0256), from the same people: the day for everybody, the
// whole date for an Admin and for yourself.
vi.mock('../lib/birthDates', async (orig) => ({
  ...(await orig<typeof import('../lib/birthDates')>()),
  fetchBirthDates: () =>
    Promise.resolve(
      new Map(
        (state.people as { id: string; dob: string | null }[])
          .filter((p) => p.dob)
          .map((p) => [p.id, { id: p.id, dob: state.admin || p.id === 'me' ? p.dob : null, birthday: p.dob!.slice(5) }]),
      ),
    ),
}))

/*
 * The Dashboard's birthdays and anniversaries: what the church's settings
 * make of the same people (Settings › Display).
 */

const state = vi.hoisted(() => ({
  people: [] as unknown[],
  couples: [] as unknown[],
  eventsOpen: true,
  services: [] as { id: string; date: string }[],
  admin: true,
  wishes: [] as unknown[],
  sent: [] as { fn: string; args: unknown }[],
}))

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ session: { user: { id: 'me' } }, isAdmin: state.admin, isSuperAdmin: false }),
}))
vi.mock('../lib/monthGrid', () => ({ todayIso: () => '2026-10-25' , serviceDayIso: () => '2026-10-25'}))
vi.mock('../lib/queries', () => ({ fetchServices: () => Promise.resolve(state.services) }))
vi.mock('../lib/usePageAccess', () => ({ usePageAccess: () => ({ canOpen: () => state.eventsOpen }) }))
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    from: () => ({ select: () => Promise.resolve({ data: state.people, error: null }) }),
    rpc: (fn: string, args: unknown) => {
      if (fn === 'celebration_wish') {
        state.sent.push({ fn, args })
        // As the database does: kept, and counted for whoever asks next.
        const { p_kind, p_person } = args as { p_kind: string; p_person: string }
        state.wishes = [...state.wishes, { kind: p_kind, people: [p_person], count: 1, mine: true }]
        return Promise.resolve({ data: 1, error: null })
      }
      if (fn === 'celebration_wishes_today') return Promise.resolve({ data: state.wishes, error: null })
      return Promise.resolve({ data: state.couples, error: null })
    },
  },
}))

const person = (id: string, first: string, dob: string | null, anniversary: string | null = null) => ({
  id,
  first_name: first,
  last_name: 'Mathew',
  dob,
  anniversary,
})

function show(over: Partial<Celebrations> = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <CelebrationsPanel settings={{ ...DISPLAY_DEFAULTS.celebrations, ...over }} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  state.people = [
    person('me', 'Rohit', '1990-10-25'),
    person('a', 'Asha', '1985-10-28', '2010-10-30'),
    person('b', 'Joel', '1979-10-30', '2010-10-30'),
    person('c', 'Cal', '2000-12-01'),
  ]
  state.couples = [{ a: 'a', b: 'b' }]
  state.eventsOpen = true
  state.services = []
  state.admin = true
  state.wishes = []
  state.sent = []
})

/** Every row, birthdays' card then anniversaries'. */
const allRows = () => [...screen.queryAllByRole('list')].flatMap((l) => within(l).queryAllByRole('listitem'))

describe('birthdays and anniversaries on the Dashboard', () => {
  it('lists the week ahead, today first, with ages, and a couple once', async () => {
    show()
    // Two cards in one: birthdays, then anniversaries (28 November 2026).
    expect(await screen.findByText('Celebrations')).toBeInTheDocument()
    const birthdays = await screen.findByRole('list', { name: 'Birthdays' })
    const anniversaries = screen.getByRole('list', { name: 'Anniversaries' })
    const rows = within(birthdays).getAllByRole('listitem')
    expect(rows.map((r) => r.textContent)).toEqual([
      expect.stringContaining('Rohit Mathew'),
      expect.stringContaining('Asha Mathew'),
      expect.stringContaining('Joel Mathew'),
    ])
    expect(within(anniversaries).getAllByRole('listitem').map((r) => r.textContent)).toEqual([expect.stringContaining('Asha Mathew & Joel Mathew')])
    expect(rows[0]).toHaveTextContent('You')
    expect(rows[0]).toHaveTextContent('Today')
    expect(rows[0]).toHaveTextContent('Turns 36')
    expect(within(anniversaries).getByRole('listitem')).toHaveTextContent('16 years')
    // December is outside the week.
    expect(screen.queryByText(/Cal Mathew/)).not.toBeInTheDocument()
  })

  // Ages are the Owner's and Admins' to see (November 2026); how long a
  // couple has been married is not anybody's age, so it stays.
  it('keeps how old somebody is turning from everybody but Admins', async () => {
    state.admin = false
    show()
    const list = await screen.findByRole('list', { name: 'Birthdays' })
    expect(within(list).queryByText(/Turns/)).toBeNull()
    expect(within(screen.getByRole('list', { name: 'Anniversaries' })).getByText('16 years')).toBeInTheDocument()
  })

  it('gives names and days alone with ages off', async () => {
    show({ ages: false })
    await screen.findByText('Rohit Mathew')
    expect(screen.queryByText(/Turns/)).not.toBeInTheDocument()
    expect(screen.queryByText(/years/)).not.toBeInTheDocument()
  })

  it('lists only what the church switched on', async () => {
    show({ anniversaries: false })
    const list = await screen.findByRole('list', { name: 'Birthdays' })
    expect(within(list).queryByText(/&/)).not.toBeInTheDocument()
    expect(within(list).getAllByRole('listitem')).toHaveLength(3)
  })

  it('shows only today’s at no weeks', async () => {
    show({ weeks: 0 })
    await screen.findByRole('list', { name: 'Birthdays' })
    expect(allRows()).toHaveLength(1)
    expect(screen.queryByRole('list', { name: 'Anniversaries' })).toBeNull()
    expect(screen.getByText('Today', { selector: 'span.font-mono.text-label-sm.text-on-surface-variant' })).toBeInTheDocument()
  })

  // The Owner, 12 December 2026: "can i control how many weeks of birthdays or anniversary to show in dashboard?"
  it('shows as many weeks as the church asks for, and says so', async () => {
    // Cal's birthday is on 1 December, five weeks and two days off: not in one week, in six.
    const { unmount } = show({ weeks: 1 })
    await screen.findByRole('list', { name: 'Birthdays' })
    expect(screen.queryByText(/Cal/)).toBeNull()
    expect(screen.getByText('This week')).toBeInTheDocument()
    unmount()
    // More than one week: a week at a time, each under its own heading, and no "Next 6 weeks" (the Owner, 13 December 2026).
    show({ weeks: 6, limit: 20 })
    const week = await screen.findByRole('list', { name: 'Birthdays, in 5 weeks' })
    expect(within(week).getByText(/Cal/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /In 5 weeks\s*30 Nov – 6 Dec/ })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /This week\s*25 Oct – 1 Nov/ })).toBeInTheDocument()
    expect(screen.queryByText('Next 6 weeks')).toBeNull()
    // A week with nobody in it has no heading.
    expect(screen.queryByRole('heading', { name: /In 4 weeks/ })).toBeNull()
    // Beyond a week, a day says only its date: the heading says when.
    expect(within(week).queryByText('In 5 weeks')).toBeNull()
  })

  it('counts a week from the next service day, and seven days for each week more', () => {
    // No weeks: today alone.
    expect(celebrationDays(0, 3)).toBe(0)
    // One: up to the day before the next service day.
    expect(celebrationDays(1, 3)).toBe(3)
    expect(celebrationDays(1, 0)).toBe(0)
    // A week at the most where no service is that near, or none is planned.
    expect(celebrationDays(1, 13)).toBe(7)
    expect(celebrationDays(1, null)).toBe(7)
    // Each week more is seven days on.
    expect(celebrationDays(2, 3)).toBe(10)
    expect(celebrationDays(4, 3)).toBe(24)
    expect(celebrationDays(8, null)).toBe(56)
  })

  it('stops at its limit and points to the Calendar for the rest', async () => {
    show({ limit: 2 })
    await screen.findByRole('list', { name: 'Birthdays' })
    expect(allRows()).toHaveLength(2)
    expect(screen.getByRole('link', { name: '+2 more on the Calendar' })).toHaveAttribute('href', '/events')
  })

  it('counts the rest without a link for somebody Events is closed to', async () => {
    state.eventsOpen = false
    show({ limit: 2 })
    await screen.findByRole('list', { name: 'Birthdays' })
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.getByText('+2 more')).toBeInTheDocument()
  })

  it('is not there at all when nobody has one', async () => {
    state.people = [person('c', 'Cal', '2000-12-01')]
    const { container } = show()
    // Give the query its turn, then expect nothing drawn.
    await new Promise((r) => setTimeout(r, 20))
    expect(container).toBeEmptyDOMElement()
  })

  it('shows this week only: nothing from the next service day on, which is that week’s', async () => {
    // Today is Sunday 25 October; the next service is Sunday 1 November.
    state.services = [
      { id: 's0', date: '2026-10-25' },
      { id: 's1', date: '2026-11-01' },
    ]
    state.people = [person('a', 'Asha', '1985-10-31'), person('b', 'Joel', '1979-11-01'), person('me', 'Rohit', '1990-10-25')]
    show()
    const list = await screen.findByRole('list', { name: 'Birthdays' })
    await within(list).findByText(/Asha Mathew/)
    expect(within(list).queryByText(/Joel Mathew/)).toBeNull()
    expect(within(list).getByText(/Rohit Mathew/)).toBeInTheDocument()
    expect(screen.getByText('This week')).toBeInTheDocument()
  })
})

describe('a wish on the day (0342)', () => {
  beforeEach(() => {
    state.people = [person('me', 'Rohit', '1990-11-30'), person('g', 'Grace', '1991-10-25'), person('a', 'Asha', '1985-10-28', '2010-10-25'), person('b', 'Joel', '1979-12-30', '2010-10-25')]
    state.couples = [{ a: 'a', b: 'b' }]
  })

  it('offers a wish on the day only, and never for your own', async () => {
    state.people.push(person('me2', 'Rohit', '1990-10-25'))
    show()
    await screen.findByRole('list', { name: 'Birthdays' })
    expect(screen.getByRole('button', { name: 'Wish Grace Mathew a happy birthday' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Wish Asha Mathew and Joel Mathew a happy anniversary' })).toBeInTheDocument()
    // Asha's birthday is in three days: nothing to press yet.
    expect(screen.queryByRole('button', { name: /Wish Asha Mathew a happy birthday/ })).toBeNull()
  })

  it('sends it once, fills the page once, and says how many have', async () => {
    const user = userEvent.setup()
    show()
    await user.click(await screen.findByRole('button', { name: 'Wish Grace Mathew a happy birthday' }))
    expect(state.sent).toEqual([{ fn: 'celebration_wish', args: { p_kind: 'birthday', p_person: 'g' } }])
    // The page fills: a layer over everything that nobody can press or hear.
    const burst = document.body.querySelector('.wish-burst')?.parentElement
    expect(burst).toBeTruthy()
    expect(burst).toHaveAttribute('aria-hidden', 'true')
    expect(burst?.className).toContain('pointer-events-none')
    expect(burst?.className).toContain('fixed inset-0')
    const done = screen.getByRole('button', { name: 'You wished Grace Mathew' })
    expect(done).toBeDisabled()
    expect(done).toHaveTextContent('Wished')
    expect(within(screen.getByRole('list', { name: 'Birthdays' })).getByText('1 wished')).toBeInTheDocument()
  })

  it('says how many wished you on your own day, and never who', async () => {
    state.people = [person('me', 'Rohit', '1990-10-25')]
    state.wishes = [{ kind: 'birthday', people: ['me'], count: 3, mine: false }]
    show()
    expect(await screen.findByText('3 people wished you')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Wish/ })).toBeNull()
  })

  it('stops what rises behind a card once you have wished everybody in it, and only that card', async () => {
    state.wishes = [{ kind: 'birthday', people: ['g'], count: 2, mine: true }]
    show()
    const birthdays = await screen.findByRole('region', { name: 'Birthdays' })
    const anniversaries = screen.getByRole('region', { name: 'Anniversaries' })
    await waitFor(() => expect(within(birthdays).getByText('2 wished')).toBeInTheDocument())
    expect(birthdays.querySelector('.celebration-sky')).toBeNull()
    expect(anniversaries.querySelector('.celebration-sky')).not.toBeNull()
    // Each card rises with its own: hearts in the anniversaries' card, not balloons.
    expect(anniversaries.querySelector('.celebration-sky')?.textContent).not.toMatch(/🎈|🎂/)
  })
})

