import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MyGiftReports, ReportsToConfirm, TellTheChurchSheet } from './GiftReports'
import { useGaveThroughLink } from '../lib/useGaveThroughLink'
import { PRESSED_KEY, type GiftReport, type WaitingReports } from '../lib/giftReports'
import type { Giver } from '../lib/givingRecords'

/*
 * The Owner, 10 December 2026, having given through the PayPal link and
 * found nothing recorded: "What if someone clicks PayPal and when they come
 * back they're asked if they paid and how much etc ? Wouldn't that work".
 * What a giver says waits, and is a gift only once the church confirms it.
 */
const state = vi.hoisted(() => ({ calls: [] as unknown[][], mine: [] as unknown[], waiting: { reports: [], near: [], tied: [] } as unknown, fail: null as string | null }))

vi.mock('../lib/useErrorText', () => ({ useErrorText: () => (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback) }))
vi.mock('../lib/toast', () => ({ showToast: (...a: unknown[]) => void state.calls.push(['toast', a[0]]) }))
vi.mock('../lib/giftReports', async (original) => {
  const real = await original<typeof import('../lib/giftReports')>()
  const record =
    (name: string) =>
    (...args: unknown[]) => {
      state.calls.push([name, ...args])
      return state.fail ? Promise.reject(new Error(state.fail)) : Promise.resolve('new')
    }
  return {
    ...real,
    fetchMyGiftReports: () => Promise.resolve(state.mine),
    fetchWaitingReports: () => Promise.resolve(state.waiting),
    reportGift: record('report'),
    withdrawGiftReport: record('withdraw'),
    confirmGiftReport: record('confirm'),
    tieGiftReport: record('tie'),
    declineGiftReport: record('decline'),
  }
})

const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const report = (over: Partial<GiftReport> = {}): GiftReport => ({
  id: 'r1', giver_id: 'v1', amount_pence: 5000, given_on: '2026-12-08', method: 'card', fund: 'Tithe', via: 'PayPal', note: null, status: 'waiting', gift_id: null,
  decided_by_name: null, decided_at: null, reason: null, created_at: new Date(Date.now() - 2 * 3_600_000).toISOString(), ...over,
})
const giver: Giver = { id: 'v1', number: 42, reference: 'RIM-GRACEO-0042', user_id: 'u1', title: null, first_name: 'Grace', last_name: 'Oyelaran', house: null, postcode: null, address: null, email: null, phone: null, notes: null, created_at: '2026-01-01T00:00:00Z' }

function show(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>)
  return userEvent.setup()
}
const doing = () => state.calls.filter((c) => c[0] !== 'toast')

beforeEach(() => {
  state.calls = []
  state.mine = []
  state.waiting = { reports: [], near: [], tied: [] }
  state.fail = null
  sessionStorage.clear()
})

describe('telling the church about a gift', () => {
  it('asks, on coming back from a link, whether they gave through it, and sends what they say', async () => {
    let saved = 0
    const user = show(<TellTheChurchSheet via="PayPal" onClose={() => undefined} onSaved={() => void (saved += 1)} />)
    const sheet = within(screen.getByRole('dialog', { name: 'Did you give through PayPal?' }))
    expect(sheet.getByText(/PayPal does not tell the app what was paid/)).toBeInTheDocument()
    await user.type(sheet.getByRole('textbox', { name: 'How much (£)' }), '25')
    await user.click(sheet.getByRole('button', { name: 'Tell the church' }))
    await waitFor(() => expect(saved).toBe(1))
    expect(doing()).toEqual([['report', { pence: 2500, on: today(), method: 'card', fund: 'Offering', via: 'PayPal', note: '' }]])
  })

  it('takes "I did not give" in one press, and sends nothing', async () => {
    let closed = 0
    const user = show(<TellTheChurchSheet via="PayPal" onClose={() => void (closed += 1)} onSaved={() => undefined} />)
    await user.click(screen.getByRole('button', { name: 'I did not give' }))
    expect(closed).toBe(1)
    expect(doing()).toEqual([])
  })

  it('does not send without an amount, and says so', async () => {
    const user = show(<TellTheChurchSheet via={null} onClose={() => undefined} onSaved={() => undefined} />)
    expect(screen.getByRole('dialog', { name: 'Tell the church about a gift' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'I did not give' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Tell the church' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Say how much you gave')
    expect(doing()).toEqual([])
  })

  it('says what the church answered when it is refused', async () => {
    state.fail = 'You have ten gifts waiting to be confirmed already.'
    const user = show(<TellTheChurchSheet via={null} onClose={() => undefined} onSaved={() => undefined} />)
    await user.type(screen.getByRole('textbox', { name: 'How much (£)' }), '10')
    await user.click(screen.getByRole('button', { name: 'Tell the church' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('You have ten gifts waiting')
  })
})

describe('coming back from a giving link', () => {
  function Probe() {
    const gave = useGaveThroughLink()
    return (
      <div>
        <p>{gave.asking ? `asking about ${gave.asking.label}` : 'not asking'}</p>
        <button type="button" onClick={() => gave.press('PayPal')}>
          press
        </button>
        <button type="button" onClick={gave.done}>
          done
        </button>
      </div>
    )
  }

  it('asks nothing until a link was pressed and they have been away', async () => {
    const user = show(<Probe />)
    expect(screen.getByText('not asking')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'press' }))
    // Back at once: no time to have paid.
    act(() => void window.dispatchEvent(new Event('focus')))
    expect(screen.getByText('not asking')).toBeInTheDocument()
  })

  it('asks when they come back after long enough, and once', async () => {
    sessionStorage.setItem(PRESSED_KEY, JSON.stringify({ label: 'PayPal', at: Date.now() - 30_000 }))
    const user = show(<Probe />)
    expect(await screen.findByText('asking about PayPal')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'done' }))
    expect(screen.getByText('not asking')).toBeInTheDocument()
    act(() => void window.dispatchEvent(new Event('focus')))
    expect(screen.getByText('not asking')).toBeInTheDocument()
    expect(sessionStorage.getItem(PRESSED_KEY)).toBeNull()
  })
})

describe('what a member has told the church', () => {
  it('is offered to anybody, on the records or not, with why it is needed', () => {
    show(<MyGiftReports giverId={null} />)
    expect(screen.getByText(/does not show here by itself/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tell the church about a gift' })).toBeInTheDocument()
  })

  it('shows what is waiting and what was not found, with why, and nothing of the rest', async () => {
    state.mine = [report(), report({ id: 'r2', amount_pence: 2000, status: 'declined', reason: 'Nothing came in on that day' }), report({ id: 'r3', amount_pence: 999, status: 'confirmed' }), report({ id: 'r4', amount_pence: 777, status: 'withdrawn' })]
    show(<MyGiftReports giverId="v1" />)
    const rows = within(await screen.findByRole('list', { name: 'What you have told the church' })).getAllByRole('listitem')
    expect(rows).toHaveLength(2)
    expect(rows[0]).toHaveTextContent('£50.00')
    expect(rows[0]).toHaveTextContent('Waiting to be confirmed')
    expect(rows[0]).toHaveTextContent('Card (PayPal) · Tithe')
    expect(rows[1]).toHaveTextContent('Not found')
    expect(rows[1]).toHaveTextContent('The church says: Nothing came in on that day')
  })

  it('lets one be withdrawn while it waits', async () => {
    state.mine = [report()]
    const user = show(<MyGiftReports giverId="v1" />)
    await user.click(await screen.findByRole('button', { name: 'Withdraw' }))
    await waitFor(() => expect(doing()).toEqual([['withdraw', 'r1']]))
  })
})

describe('gifts to confirm, for whoever keeps the records', () => {
  const waiting = (over: Partial<WaitingReports> = {}): WaitingReports => ({ reports: [report({ note: 'For December' })], near: [], tied: [], ...over })

  it('is not drawn while nothing waits', async () => {
    show(<ReportsToConfirm givers={[giver]} onChanged={() => undefined} />)
    await new Promise((r) => setTimeout(r, 30))
    expect(screen.queryByRole('region', { name: 'Gifts to confirm' })).toBeNull()
  })

  it('lists each with who, how much, how and what they said, and that none is on the records yet', async () => {
    state.waiting = waiting()
    show(<ReportsToConfirm givers={[giver]} onChanged={() => undefined} />)
    const panel = within(await screen.findByRole('region', { name: 'Gifts to confirm' }))
    expect(panel.getByRole('heading', { name: 'One gift to confirm' })).toBeInTheDocument()
    expect(panel.getByText(/None is on the records yet/)).toBeInTheDocument()
    const row = panel.getByRole('listitem', { name: 'Grace Oyelaran, £50.00' })
    expect(row).toHaveTextContent('Card (PayPal) · Tithe · said 2 hours ago · RIM-GRACEO-0042')
    expect(row).toHaveTextContent('“For December”')
  })

  it('confirms at what the money really was', async () => {
    state.waiting = waiting()
    let changed = 0
    const user = show(<ReportsToConfirm givers={[giver]} onChanged={() => void (changed += 1)} />)
    await user.click(await screen.findByRole('button', { name: 'Confirm' }))
    const amount = screen.getByRole('textbox', { name: 'Amount (£)' })
    await user.clear(amount)
    await user.type(amount, '48.00')
    await user.click(screen.getByRole('button', { name: 'Add the gift' }))
    await waitFor(() => expect(changed).toBe(1))
    expect(doing()).toEqual([['confirm', 'r1', { pence: 4800, on: '2026-12-08', method: 'card', fund: 'Tithe' }]])
  })

  it('ties a report to the gift the statement already brought in, and makes no second one', async () => {
    state.waiting = waiting({ near: [{ id: 'g9', giver_id: 'v1', amount_pence: 5000, given_on: '2026-12-09', method: 'bank', fund: 'Tithe' }] })
    const user = show(<ReportsToConfirm givers={[giver]} onChanged={() => undefined} />)
    expect(await screen.findByText('Already on the records, it looks like:')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'It is this one' }))
    await waitFor(() => expect(doing()).toEqual([['tie', 'r1', 'g9']]))
  })

  it('turns one down only with a reason, which the giver reads', async () => {
    state.waiting = waiting()
    const user = show(<ReportsToConfirm givers={[giver]} onChanged={() => undefined} />)
    await user.click(await screen.findByRole('button', { name: 'Not found' }))
    const say = screen.getByRole('button', { name: 'Say it was not found' })
    expect(say).toBeDisabled()
    expect(screen.getByText('Grace Oyelaran reads this on their Giving page.')).toBeInTheDocument()
    await user.type(screen.getByRole('textbox', { name: 'Why it was not found' }), 'Nothing came in on that day')
    await user.click(say)
    await waitFor(() => expect(doing()).toEqual([['decline', 'r1', 'Nothing came in on that day']]))
  })
})
