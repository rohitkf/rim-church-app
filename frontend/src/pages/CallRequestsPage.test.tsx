import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CallRequestsPage } from './CallRequestsPage'
import type { CallRequest } from '../lib/callRequests'

/*
 * Call Requests since 0383: a request has a category; whoever oversees
 * calls hands it to somebody; that person rings and writes a report, and
 * may add what they heard as a private prayer request; whoever oversees
 * calls reads the report and closes the request or asks for a follow-up.
 *
 * The Owner, 10 December 2026: "pastor or anyone pastor assigns ... should
 * submit a report which is then sent to that assigned person and pastor.
 * pastor can then choose to like close this prayer request or not".
 */
const state = vi.hoisted(() => ({
  me: 'kofi',
  rights: new Set<string>(),
  requests: [] as unknown[],
  calls: [] as unknown[][],
}))

vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ session: { user: { id: state.me } }, isSuperAdmin: false, profile: { phone: '07700 900999' } }) }))
vi.mock('../lib/usePermissions', () => ({ usePermissions: () => ({ can: (cap: string) => state.rights.has(cap) }) }))
vi.mock('../lib/useErrorText', () => ({ useErrorText: () => (_e: unknown, fallback: string) => fallback }))
vi.mock('../lib/toast', () => ({ showToast: () => undefined }))
vi.mock('../components/RecentlyDeleted', () => ({ RecentlyDeleted: () => null }))
vi.mock('../lib/recycleBin', async (original) => ({ ...(await original<typeof import('../lib/recycleBin')>()), useBinDays: () => 30 }))
vi.mock('../lib/callRequests', async (original) => {
  const real = await original<typeof import('../lib/callRequests')>()
  const record =
    (name: string) =>
    (...args: unknown[]) => {
      state.calls.push([name, ...args])
      return Promise.resolve('new')
    }
  return {
    ...real,
    fetchCallRequests: () => Promise.resolve(state.requests),
    fetchCallCategories: () =>
      Promise.resolve([
        { id: 'c1', name: 'Prayer', position: 1, hidden: false },
        { id: 'c2', name: 'Just to talk', position: 2, hidden: false },
        { id: 'c3', name: 'Old one', position: 3, hidden: true },
      ]),
    fetchAssignable: () => Promise.resolve([{ id: 'kofi', name: 'Kofi Helper' }, { id: 'paul', name: 'Paul Pastor' }, { id: 'mia', name: 'Mia Member' }]),
    takeCallStep: record('step'),
    assignCall: record('assign'),
    askForCall: record('ask'),
  }
})

const request = (over: Partial<CallRequest> = {}): CallRequest => ({
  id: 'r1', number: 4, asked_by: 'mia', asked_by_name: 'Mia Member', phone: '07700 900123', about: 'I would like prayer for my mother',
  urgency: 'today', best_times: null, status: 'waiting', taken_by: null, taken_by_name: null, taken_at: null, called: null,
  close_reason: null, finished_at: null, created_at: new Date().toISOString(), category: { id: 'c1', name: 'Prayer' }, assigned_by_name: null, reported_at: null, events: [], ...over,
})

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <CallRequestsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

beforeEach(() => {
  state.calls = []
  state.requests = []
  state.me = 'kofi'
  state.rights = new Set()
})

describe('somebody handed a request', () => {
  beforeEach(() => {
    state.rights = new Set(['calls.help'])
    state.requests = [request({ status: 'taken', taken_by: 'kofi', taken_by_name: 'Kofi Helper', assigned_by_name: 'Paul Pastor' })]
  })

  it('sees it under You’ll call, with its category and who handed it over, and no Open tab', async () => {
    show()
    expect(await screen.findByText('Mia Member')).toBeInTheDocument()
    expect(screen.getByText('Prayer')).toBeInTheDocument()
    expect(screen.getByText(/You are to call/)).toHaveTextContent('handed over by Paul Pastor')
    expect(screen.queryByRole('tab', { name: /^Open/ })).toBeNull()
    expect(screen.getByRole('tab', { name: 'You’ll call · 1' })).toHaveAttribute('aria-selected', 'true')
    // Ring and report: not "I'll call", not closing without a call, not handing it on.
    expect(screen.getByRole('button', { name: 'Called' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Close without calling' })).toBeNull()
    expect(screen.queryByText('Hand to')).toBeNull()
  })

  it('cannot say Called without a report, and sends the report with a prayer request when ticked', async () => {
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Called' }))
    const send = screen.getByRole('button', { name: 'Send the report' })
    expect(send).toBeDisabled()
    await user.type(screen.getByRole('textbox', { name: /^Your report/ }), 'Her mother is in hospital. We prayed.')
    expect(send).toBeEnabled()
    await user.click(screen.getByRole('checkbox', { name: /Add a private prayer request for Mia Member/ }))
    // Ticked, with nothing to pray for yet: not sent.
    expect(send).toBeDisabled()
    await user.type(screen.getByRole('textbox', { name: 'What to pray for' }), 'For Mia’s mother')
    await user.click(send)
    await waitFor(() => expect(state.calls).toEqual([['step', 'r1', 'called', 'Her mother is in hospital. We prayed.', 'For Mia’s mother']]))
  })

  it('sends no prayer request when the box is not ticked', async () => {
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Called' }))
    await user.type(screen.getByRole('textbox', { name: /^Your report/ }), 'All well.')
    await user.click(screen.getByRole('button', { name: 'Send the report' }))
    await waitFor(() => expect(state.calls).toEqual([['step', 'r1', 'called', 'All well.', null]]))
  })
})

describe('whoever oversees calls', () => {
  const reported = request({
    id: 'r2', status: 'reported', taken_by: 'kofi', taken_by_name: 'Kofi Helper', called: true, reported_at: new Date().toISOString(),
    events: [{ id: 'e1', kind: 'called', by_name: 'Kofi Helper', note: 'Her mother is in hospital. We prayed.', at: new Date().toISOString() }],
  })
  beforeEach(() => {
    state.me = 'paul'
    state.rights = new Set(['calls.take', 'calls.oversee', 'calls.help'])
    state.requests = [request(), reported]
  })

  it('hands a waiting request to somebody, never to whoever asked', async () => {
    const user = show()
    await user.click(await screen.findByRole('combobox', { name: 'Hand Mia Member’s request to' }))
    expect(screen.getByRole('option', { name: 'Kofi Helper' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: 'Mia Member' })).toBeNull()
    await user.click(screen.getByRole('option', { name: 'Kofi Helper' }))
    await waitFor(() => expect(state.calls).toEqual([['assign', 'r1', 'kofi']]))
  })

  it('reads a report under Reports, and closes the request', async () => {
    const user = show()
    await user.click(await screen.findByRole('tab', { name: 'Reports · 1' }))
    // In its own box on the card (it is in the history below too).
    expect(screen.getByText('Report by Kofi Helper').parentElement).toHaveTextContent('Her mother is in hospital. We prayed.')
    await user.click(screen.getByRole('button', { name: 'Close the request' }))
    // A word back is optional.
    await user.click(screen.getByRole('button', { name: 'Close the request' }))
    await waitFor(() => expect(state.calls).toEqual([['step', 'r2', 'finish', null, null]]))
  })

  it('asks for a follow-up only with what still needs doing', async () => {
    const user = show()
    await user.click(await screen.findByRole('tab', { name: 'Reports · 1' }))
    await user.click(screen.getByRole('button', { name: 'Ask for a follow-up' }))
    const send = screen.getByRole('button', { name: 'Ask for a follow-up' })
    expect(send).toBeDisabled()
    await user.type(screen.getByRole('textbox', { name: /^What still needs doing/ }), 'Ring again on Friday')
    await user.click(send)
    await waitFor(() => expect(state.calls).toEqual([['step', 'r2', 'follow_up', 'Ring again on Friday', null]]))
  })
})

describe('asking for a call', () => {
  it('asks what kind of call it is, from the church’s list, and sends it', async () => {
    state.me = 'mia'
    state.rights = new Set(['calls.ask'])
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Ask for a call' }))
    await user.click(screen.getByRole('radio', { name: 'Today' }))
    await user.type(screen.getByRole('textbox', { name: 'What it is about' }), 'A chat about baptism')
    await user.click(screen.getByRole('button', { name: 'Send the request' }))
    const problems = screen.getByRole('alert', { name: 'What to put right' })
    expect(within(problems).getByText('Choose what kind of call it is.')).toBeInTheDocument()
    expect(state.calls).toEqual([])
    await user.click(screen.getByRole('combobox', { name: 'What kind of call' }))
    // A hidden category is not offered.
    expect(screen.queryByRole('option', { name: 'Old one' })).toBeNull()
    await user.click(screen.getByRole('option', { name: 'Just to talk' }))
    await user.click(screen.getByRole('button', { name: 'Send the request' }))
    await waitFor(() => expect(state.calls).toEqual([['ask', { phone: '07700 900999', about: 'A chat about baptism', urgency: 'today', bestTimes: '', category: 'c2' }]]))
  })
})
