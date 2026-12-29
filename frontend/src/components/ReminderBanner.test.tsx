import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { DashboardReminders, ReminderBanner } from './ReminderBanner'
import { FoldGrid } from './DashboardFold'
import { readWaitingOpen } from '../lib/reminders'
import { subscribeToasts, type Toast } from '../lib/toast'

vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ session: { user: { id: 'me' } }, viewAs: state.viewAs, ledDepartmentIds: state.leads }) }))
vi.mock('../lib/usePermissions', () => ({ usePermissions: () => ({ can: (c: string) => state.caps.includes(c) }) }))

vi.mock('./ClockInRequests', () => ({ ClockInRequests: ({ otherwise }: { otherwise?: ReactNode }) => (state.unread ? otherwise : <p>Clock-in answers</p>) }))
vi.mock('./FamilyCard', () => ({ FamilyRequests: () => <p>Family answers</p> }))

const state = vi.hoisted(() => ({
  viewAs: null as { as: string } | null,
  leads: [] as string[],
  caps: [] as string[],
  rows: [] as Record<string, unknown>[],
  updates: [] as { table: string; row: unknown; eq: [string, unknown][] }[],
  answers: [] as unknown[],
  refused: null as null | { message: string },
  /** The clock-in list on its own page could not be read. */
  unread: false,
}))

vi.mock('../lib/useErrorText', () => ({ useErrorText: () => (_: unknown, fallback: string) => fallback }))
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    rpc: (fn: string, args?: { p_request: string; p_later: boolean }) => {
      if (fn === 'my_open_requests') return Promise.resolve({ data: state.rows, error: null })
      state.answers.push([fn, args])
      if (!state.refused) state.rows = state.rows.filter((r) => r.ref_id !== args?.p_request)
      return Promise.resolve({ data: null, error: state.refused })
    },
    from: (table: string) => {
      const entry = { table, row: null as unknown, eq: [] as [string, unknown][] }
      const builder: Record<string, unknown> = {
        update: (row: unknown) => {
          entry.row = row
          state.updates.push(entry)
          return builder
        },
        eq: (col: string, v: unknown) => {
          entry.eq.push([col, v])
          return builder
        },
        then: (resolve: (v: unknown) => void) => resolve({ data: null, error: null }),
      }
      return builder
    },
  },
}))

const soon = new Date(Date.now() + 3 * 3_600_000).toISOString()
const later = new Date(Date.now() + 5 * 86_400_000).toISOString()

function show(ui = <DashboardReminders />) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

beforeEach(() => {
  state.rows = []
  state.updates = []
  state.answers = []
  state.refused = null
  state.unread = false
  state.viewAs = null
  state.leads = []
  state.caps = []
  localStorage.clear()
})

describe('the reminder banner', () => {
  it('shows its words and, only when given one, a link', () => {
    show(<ReminderBanner eyebrow="Heads up" title="Bring the cables" detail="Before 9am" />)
    expect(screen.getByRole('note')).toHaveTextContent('Bring the cables')
    expect(screen.getByText('Before 9am')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})

describe('what is waiting on me, on the dashboard', () => {
  it('shows nothing when nothing is waiting', async () => {
    show()
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Waiting on you' })).not.toBeInTheDocument())
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
  })

  it('keeps a poll, an availability ask and a mention in sight, soonest due first, each with its link', async () => {
    state.rows = [
      { kind: 'poll', ref_id: 'p1', title: 'Picnic?', detail: null, on_date: null, due_at: later, created_at: null },
      { kind: 'availability', ref_id: 's1', title: 'English Service', detail: 'Media', on_date: '2026-10-25', due_at: soon, created_at: null },
      { kind: 'mention', ref_id: 'm1', title: 'Grace: can you bring the cables?', detail: null, on_date: null, due_at: null, created_at: null },
    ]
    show()
    const notes = await screen.findAllByRole('note')
    expect(notes.map((n) => n.textContent)).toEqual([
      expect.stringContaining('English Service'),
      expect.stringContaining('Picnic?'),
      expect.stringContaining('can you bring the cables'),
    ])
    expect(screen.getByRole('link', { name: 'Answer' })).toHaveAttribute('href', '/polls?poll=p1')
    expect(screen.getByRole('link', { name: 'Give availability' })).toHaveAttribute('href', '/availability')
  })

  it('says which day and which team an availability ask is for, each as a tag of its own', async () => {
    state.rows = [
      { kind: 'availability', ref_id: 's1', title: 'English Service', detail: 'Media, Worship', on_date: '2026-10-25', due_at: later, created_at: null },
    ]
    show()
    const note = await screen.findByRole('note')
    const tags = [...note.querySelectorAll('span.rounded-pill')].map((t) => t.textContent)
    expect(tags).toHaveLength(3)
    expect(tags[0]).toMatch(/25/)
    expect(tags.slice(1)).toEqual(['Media', 'Worship'])
    // Read straight through, it is still a sentence.
    expect(note).toHaveTextContent(/English Service.*25.*for\s*Media\s*Worship/)
  })

  it('marks a mention read when it is opened from here', async () => {
    state.rows = [
      { kind: 'mention', ref_id: 'm1', title: 'Hello', detail: null, on_date: null, due_at: null, created_at: null },
    ]
    const user = show()
    await user.click(await screen.findByRole('link', { name: 'Open' }))
    expect(state.updates).toHaveLength(1)
    expect(state.updates[0]).toMatchObject({ table: 'notifications', row: { read_boolean: true } })
    expect(state.updates[0].eq).toEqual([
      ['user_id', 'me'],
      ['type', 'mention'],
      ['reference_id', 'm1'],
    ])
  })

  const money = (kind: string, ref_id: string, title: string, detail: string) => ({ kind, ref_id, title, detail, on_date: null, due_at: null, created_at: null })

  it('shows a question and what is to be approved, open from the start, each leading to its own request', async () => {
    state.rows = [
      money('claim_question', 'c1', '£24.50', 'Hana asked: Which day was it?'),
      money('claim_first', 'c2', '£90.00 · Grace Mensah', 'Taxi home'),
      money('purchase_approve', 'p1', '£19.99 · Mic', 'For Media, asked for by Grace Mensah'),
    ]
    show(
      <FoldGrid>
        <DashboardReminders />
      </FoldGrid>,
    )
    expect(await screen.findByRole('heading', { name: 'Waiting on you' })).toBeInTheDocument()
    expect(screen.getByText('Hana asked: Which day was it?')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Answer' })).toHaveAttribute('href', '/expenses?claim=c1')
    expect(screen.getAllByRole('link', { name: 'Open' }).map((a) => a.getAttribute('href'))).toEqual(['/expenses?claim=c2', '/purchases?request=p1'])
    // Its one button is the heading's own.
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Waiting on you'])
  })

  it('shuts to a bar that says how many and the first of them, and stays shut on this device', async () => {
    state.rows = [
      { kind: 'poll', ref_id: 'p1', title: 'Picnic?', detail: null, on_date: null, due_at: later, created_at: null },
      { kind: 'availability', ref_id: 's1', title: 'English Service', detail: 'Media', on_date: '2026-10-25', due_at: soon, created_at: null },
    ]
    const user = show()
    const bar = await screen.findByRole('button', { name: 'Waiting on you' })
    expect(bar).toHaveAttribute('aria-expanded', 'true')
    await user.click(bar)
    expect(bar).toHaveAttribute('aria-expanded', 'false')
    expect(bar).toHaveAccessibleDescription(/^2 things, first: .*English Service/)
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
    expect(readWaitingOpen()).toBe(false)
    await user.click(bar)
    expect(screen.getAllByRole('note')).toHaveLength(2)
    expect(readWaitingOpen()).toBe(true)
  })

  describe('something bought and not in the inventory', () => {
    let said: Toast[] = []
    let stop = () => {}
    beforeEach(() => {
      stop = subscribeToasts((t) => (said = t))
      state.rows = [money('purchase_inventory', 'p1', '£79.99 · Guitar stands', 'For Media, asked for by Grace Mensah'), money('claim_pay', 'c1', '£5.00', 'x')]
    })
    afterEach(() => stop())

    it.each([
      ['Remind me later', true, 'You will be reminded in a week'],
      ['Dismiss', false, 'Dismissed for the whole team. The request can still put it in the inventory.'],
    ])('%s takes it away, says so, and leaves the keyboard on the list', async (label, later, words) => {
      const user = show()
      expect((await screen.findAllByRole('link', { name: 'Open' }))[0]).toHaveAttribute('href', '/purchases?request=p1')
      await user.click(screen.getByRole('button', { name: label }))
      await waitFor(() => expect(screen.queryByText('£79.99 · Guitar stands')).not.toBeInTheDocument())
      expect(state.answers).toEqual([['purchase_inventory_answer', { p_request: 'p1', p_later: later }]])
      expect(said.at(-1)?.text).toBe(words)
      expect(screen.getByRole('heading', { name: 'Waiting on you' })).toHaveFocus()
    })

    it('stays, and says it was not saved, when that is refused', async () => {
      state.refused = { message: 'offline' }
      const user = show()
      await user.click(await screen.findByRole('button', { name: 'Dismiss' }))
      await waitFor(() => expect(said.at(-1)?.text).toBe('That was not saved. Try again.'))
      expect(screen.getByText('£79.99 · Guitar stands')).toBeInTheDocument()
      await waitFor(() => expect(screen.getByRole('button', { name: 'Dismiss' })).toBeEnabled())
    })
  })

  it('puts each page’s own under its heading, once there is more than one page', async () => {
    state.rows = [
      money('purchase_approve', 'p1', '£19.99 · Mic', 'For Media'),
      money('late_answer', 's1', 'Grace Mensah asks to change to No', 'Media · English Service'),
      money('purchase_buy', 'p2', '£5.00 · Tape', 'For Media'),
    ]
    show()
    const purchases = await screen.findByRole('group', { name: 'Purchase Requests' })
    expect(within(purchases).getAllByRole('note')).toHaveLength(2)
    expect(within(purchases).getByRole('heading', { level: 3 })).toHaveTextContent('Purchase Requests2')
    const late = screen.getByRole('group', { name: 'Availability' })
    expect(within(late).getByRole('note')).toHaveTextContent('Grace Mensah asks to change to No')
    expect(within(late).getByRole('link', { name: 'Open' })).toHaveAttribute('href', '/availability?service=s1')
  })

  it('has no heading over one page’s worth: there is nothing to keep apart', async () => {
    state.rows = [money('purchase_approve', 'p1', 'Mic', ''), money('purchase_buy', 'p2', 'Tape', '')]
    show()
    expect(await screen.findAllByRole('note')).toHaveLength(2)
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull()
  })

  it('draws a request to be clocked in and a family request with their own buttons, not a line that leads away', async () => {
    state.rows = [money('clock_in_request', 'k1', 'Grace asks to be clocked in', ''), money('family_request', 'f1', 'Grace says you are their aunt', '')]
    show()
    expect(await screen.findByText('Clock-in answers')).toBeInTheDocument()
    expect(screen.getByText('Family answers')).toBeInTheDocument()
    expect(screen.queryByRole('note')).toBeNull()
  })

  it('leads to the page instead when that list cannot be read, so no heading is ever over nothing', async () => {
    state.unread = true
    state.rows = [money('clock_in_request', 'k1', 'Grace asks to be clocked in', ''), money('family_request', 'f1', 'Grace says you are their aunt', '')]
    show()
    expect(await screen.findByRole('note')).toHaveTextContent('Grace asks to be clocked in')
    expect(screen.getByRole('link')).toHaveAttribute('href', '/clock-in')
  })

  it('shows a preview only what its role is asked', async () => {
    state.rows = [money('claim_question', 'c1', 'q', ''), money('claim_first', 'c2', 'first', ''), money('claim_pay', 'c3', 'pay', ''), money('purchase_approve', 'p1', 'buy', ''), money('call_report', 'r1', 'report', ''), money('gift_report', 'g1', 'gifts', '')]
    state.viewAs = { as: 'head' }
    state.leads = ['media']
    state.caps = ['buy.approve']
    show()
    expect((await screen.findAllByRole('note')).map((n) => n.querySelectorAll('p')[1].textContent)).toEqual(['q', 'first', 'buy'])
  })
})
