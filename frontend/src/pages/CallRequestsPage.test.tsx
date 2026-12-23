import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CallRequestsPage } from './CallRequestsPage'
import type { CallRequest } from '../lib/callRequests'
import { markedLabels, unmarked } from '../test/required'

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
  owner: false,
  rights: new Set<string>(),
  requests: [] as unknown[],
  calls: [] as unknown[][],
}))

vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ session: { user: { id: state.me } }, isSuperAdmin: state.owner, profile: { phone: '07700 900999' } }) }))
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
    remindCall: record('remind'),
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
  state.owner = false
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
    expect(screen.getByRole('combobox', { name: 'What kind of call' })).toHaveClass('field-error')
    // Answered, so nothing is said against it.
    expect(screen.getByRole('radiogroup', { name: 'How soon' })).not.toHaveAccessibleDescription()
    expect(markedLabels()).toEqual(['How soon', 'What kind of call', 'Number to call you on', 'What it is about'])
    // Everything it insists on said so with a * beforehand.
    expect(unmarked()).toEqual([])
    expect(state.calls).toEqual([])
    await user.click(screen.getByRole('combobox', { name: 'What kind of call' }))
    // A hidden category is not offered.
    expect(screen.queryByRole('option', { name: 'Old one' })).toBeNull()
    await user.click(screen.getByRole('option', { name: 'Just to talk' }))
    await user.click(screen.getByRole('button', { name: 'Send the request' }))
    await waitFor(() => expect(state.calls).toEqual([['ask', { phone: '07700 900999', about: 'A chat about baptism', urgency: 'today', bestTimes: '', category: 'c2', slots: [] }]]))
  })

  // 0386. The Owner, 10 December 2026: "add ui option ... to add multiple timings for availability or even time periods".
  it('takes several times to be called, each a day and a time', async () => {
    state.me = 'mia'
    state.rights = new Set(['calls.ask'])
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Ask for a call' }))
    await user.click(screen.getByRole('radio', { name: 'This week' }))
    await user.type(screen.getByRole('textbox', { name: 'What it is about' }), 'A chat about baptism')
    await user.click(screen.getByRole('combobox', { name: 'What kind of call' }))
    await user.click(screen.getByRole('option', { name: 'Just to talk' }))
    // Nothing is asked about when until a time is added.
    expect(screen.queryByRole('group', { name: 'Time 1 to call' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Add a time' }))
    await user.click(screen.getByRole('combobox', { name: 'Day for time 1' }))
    await user.click(screen.getByRole('option', { name: 'Mondays' }))
    await user.click(screen.getByRole('combobox', { name: 'Hours for time 1' }))
    await user.click(screen.getByRole('option', { name: 'Evening, 5 to 9' }))
    await user.click(screen.getByRole('button', { name: 'Add another time' }))
    await user.click(screen.getByRole('combobox', { name: 'Day for time 2' }))
    await user.click(screen.getByRole('option', { name: 'Weekends' }))
    await user.type(screen.getByRole('textbox', { name: 'Best times to call, in your own words' }), 'Not during the school run')
    await user.click(screen.getByRole('button', { name: 'Send the request' }))
    await waitFor(() =>
      expect(state.calls).toEqual([
        ['ask', {
          phone: '07700 900999', about: 'A chat about baptism', urgency: 'week', bestTimes: 'Not during the school run', category: 'c2',
          slots: [{ day: 'mon', from: '17:00', to: '21:00' }, { day: 'weekend' }],
        }],
      ]),
    )
  })

  // The Owner, 23 December 2026: "fix the How soon screen reader gap too".
  it('says with How soon itself that it is needed and why it was refused', async () => {
    state.me = 'mia'
    state.rights = new Set(['calls.ask'])
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Ask for a call' }))
    const soon = screen.getByRole('radiogroup', { name: 'How soon' })
    expect(soon).toBeRequired()
    expect(soon).not.toHaveAttribute('aria-invalid')
    await user.click(screen.getByRole('button', { name: 'Send the request' }))
    expect(soon).toBeInvalid()
    expect(soon).toHaveAccessibleDescription('Say how soon.')
    // The first thing wrong is where the form goes, so it is what is read out.
    expect(within(soon).getByRole('radio', { name: 'As soon as possible' })).toHaveFocus()
    expect(unmarked()).toEqual([])
    await user.click(within(soon).getByRole('radio', { name: 'Today' }))
    expect(soon).not.toHaveAttribute('aria-invalid')
    expect(soon).not.toHaveAccessibleDescription()
  })

  it('does not send a time left half said, and sends once it is taken off', async () => {
    state.me = 'mia'
    state.rights = new Set(['calls.ask'])
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Ask for a call' }))
    await user.click(screen.getByRole('radio', { name: 'Today' }))
    await user.type(screen.getByRole('textbox', { name: 'What it is about' }), 'A chat about baptism')
    await user.click(screen.getByRole('combobox', { name: 'What kind of call' }))
    await user.click(screen.getByRole('option', { name: 'Prayer' }))
    await user.click(screen.getByRole('button', { name: 'Add a time' }))
    await user.click(screen.getByRole('combobox', { name: 'Day for time 1' }))
    await user.click(screen.getByRole('option', { name: 'One date' }))
    await user.click(screen.getByRole('button', { name: 'Send the request' }))
    const problems = screen.getByRole('alert', { name: 'What to put right' })
    expect(within(problems).getByText('Time 1 to call is not finished: finish it, or take it off.')).toBeInTheDocument()
    expect(within(screen.getByRole('group', { name: 'Time 1 to call' })).getByText('Choose the date.')).toBeInTheDocument()
    expect(state.calls).toEqual([])
    await user.click(screen.getByRole('button', { name: 'Take time 1 off' }))
    await user.click(screen.getByRole('button', { name: 'Send the request' }))
    await waitFor(() => expect(state.calls).toHaveLength(1))
    expect(state.calls[0][1]).toMatchObject({ slots: [] })
  })
})

describe('the times somebody can be called', () => {
  it('are on the card of whoever rings, with a mark when now is one of them', async () => {
    state.me = 'paul'
    state.rights = new Set(['calls.take'])
    // Weekdays and weekends between them are every day: now is always one of these.
    state.requests = [request({ best_slots: [{ day: 'weekdays' }, { day: 'weekend' }, { day: 'date', date: '2026-01-05', from: '09:30' }], best_times: 'Not during the school run' })]
    show()
    const card = (await screen.findByText('Mia Member')).closest('article')!
    expect(within(card).getByText('Best times to call')).toBeInTheDocument()
    expect(within(card).getByText('Weekdays, any time')).toBeInTheDocument()
    expect(within(card).getByText('Weekends, any time')).toBeInTheDocument()
    // A date that has gone by is said to be.
    expect(within(card).getByText(/around 0?9:30.*\(gone by\)/)).toBeInTheDocument()
    expect(within(card).getByText('Not during the school run')).toBeInTheDocument()
    expect(within(card).getByText('A good time now')).toBeInTheDocument()
  })

  it('are on the asker’s own card as they said them, without the mark', async () => {
    state.me = 'mia'
    state.rights = new Set(['calls.ask'])
    state.requests = [request({ best_slots: [{ day: 'weekdays' }, { day: 'weekend' }] })]
    show()
    expect(await screen.findByText('Weekdays, any time')).toBeInTheDocument()
    expect(screen.queryByText('A good time now')).toBeNull()
  })

  it('show nothing where none were given', async () => {
    state.me = 'paul'
    state.rights = new Set(['calls.take'])
    state.requests = [request()]
    show()
    await screen.findByText('Mia Member')
    expect(screen.queryByText('Best times to call')).toBeNull()
  })
})

/*
 * The Owner, 10 December 2026: "i raised a call request and was able to
 * see only withdraw and delete". Nobody deals with their own request,
 * except the Owner, who may do everything; the database has said so since
 * 0383, and the page left theirs out of the lists that carry the steps.
 */
describe('a request of one’s own', () => {
  const everyRight = ['calls.ask', 'calls.take', 'calls.oversee', 'calls.help']

  it('is the Owner’s to deal with like anybody’s, and still theirs to withdraw', async () => {
    state.me = 'olu'
    state.owner = true
    state.rights = new Set(everyRight)
    state.requests = [request({ asked_by: 'olu', asked_by_name: 'Olu Owner' })]
    const user = show()
    const list = within(await screen.findByRole('region', { name: 'Requests' }))
    expect(screen.getByRole('tab', { name: 'Open · 1' })).toHaveAttribute('aria-selected', 'true')
    for (const name of ['I’ll call', 'Called', 'Couldn’t reach', 'Close without calling']) expect(list.getByRole('button', { name })).toBeInTheDocument()
    expect(list.getByText('Hand to')).toBeInTheDocument()
    const own = within(screen.getByRole('region', { name: 'Your requests' }))
    expect(own.getByRole('button', { name: 'Withdraw' })).toBeInTheDocument()
    await user.click(list.getByRole('button', { name: 'I’ll call' }))
    await waitFor(() => expect(state.calls).toContainEqual(['step', 'r1', 'take', null, null]))
  })

  it('is not a Pastor’s to deal with: the database refuses, so the steps are not offered', async () => {
    state.me = 'paul'
    state.rights = new Set(everyRight)
    state.requests = [request({ asked_by: 'paul', asked_by_name: 'Paul Pastor' })]
    show()
    const own = within(await screen.findByRole('region', { name: 'Your requests' }))
    expect(own.getByRole('button', { name: 'Withdraw' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Open · 0' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'I’ll call' })).toBeNull()
  })
})

/*
 * The Owner, 10 December 2026: "For requests assigned to someone else, can
 * we keep tract of the status until they send back the report ? Can we
 * click a button to remind them to complete it ?"
 */
describe('a request that is with somebody else', () => {
  const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()
  const ev = (kind: string, minutes: number, note: string | null = null) => ({ id: `${kind}-${minutes}`, kind, by_name: 'Paul Pastor', note, at: ago(minutes) })
  const withKofi = (events: unknown[] = [ev('assigned', 300, 'Kofi Helper')]) =>
    request({ status: 'taken', taken_by: 'kofi', taken_by_name: 'Kofi Helper', taken_at: ago(300), assigned_by_name: 'Paul Pastor', events: events as CallRequest['events'] })

  beforeEach(() => {
    state.me = 'paul'
    state.rights = new Set(['calls.take', 'calls.oversee', 'calls.help'])
  })

  it('has a tab of its own for whoever oversees calls, and says where it stands', async () => {
    state.requests = [withKofi([ev('assigned', 300, 'Kofi Helper'), ev('tried', 120, 'No answer')]), request({ id: 'r2', number: 5 })]
    const user = show()
    await user.click(await screen.findByRole('tab', { name: 'Others · 1' }))
    const card = within(screen.getByRole('article'))
    const stages = within(card.getByRole('list', { name: 'Where Mia Member’s request stands' })).getAllByRole('listitem')
    expect(stages.map((s) => s.textContent?.match(/Asked|Calling|Report|Closed/)?.[0])).toEqual(['Asked', 'Calling', 'Report', 'Closed'])
    expect(stages[1]).toHaveAttribute('aria-current', 'step')
    expect(card.getByText(/Kofi Helper is to call/)).toHaveTextContent('handed over by Paul Pastor')
    expect(card.getByLabelText('How it is going')).toHaveTextContent(/^tried once, last 2 hours ago$/i)
  })

  it('says so when they have not been heard from', async () => {
    state.requests = [withKofi()]
    show()
    expect(await screen.findByLabelText('How it is going')).toHaveTextContent(/^no word from them yet$/i)
  })

  it('reminds whoever has it at a press, and says who was reminded', async () => {
    state.requests = [withKofi()]
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Remind Kofi' }))
    await waitFor(() => expect(state.calls).toEqual([['remind', 'r1']]))
  })

  it('waits an hour before another reminder, and says how long is left', async () => {
    state.requests = [withKofi([ev('assigned', 300, 'Kofi Helper'), ev('reminded', 20, 'Kofi Helper')])]
    show()
    expect(await screen.findByRole('button', { name: 'Remind Kofi' })).toBeDisabled()
    expect(screen.getByText('Another reminder can go in 40 min.')).toBeInTheDocument()
    expect(screen.getByLabelText('How it is going')).toHaveTextContent(/^no word from them yet · reminded 20 min ago$/i)
  })

  it('lets another go once the hour is up, and counts them', async () => {
    state.requests = [withKofi([ev('assigned', 300, 'Kofi Helper'), ev('reminded', 200, 'Kofi Helper'), ev('reminded', 90, 'Kofi Helper')])]
    show()
    expect(await screen.findByRole('button', { name: 'Remind Kofi' })).toBeEnabled()
    expect(screen.getByLabelText('How it is going')).toHaveTextContent('reminded 2 times, last 2 hours ago')
  })

  it('shows what still needs doing when a report was sent back', async () => {
    state.requests = [withKofi([ev('assigned', 3000, 'Kofi Helper'), ev('called', 2000, 'We spoke'), ev('follow_up', 60, 'Ring her again on Friday')])]
    show()
    expect(await screen.findByLabelText('How it is going')).toHaveTextContent(/^sent back for a follow-up 1 hour ago · no word from them yet$/i)
    expect(screen.getByText('Still to do: Ring her again on Friday')).toBeInTheDocument()
  })

  it('moves to Reports once the report is in, with nobody left to remind', async () => {
    state.requests = [request({ status: 'reported', taken_by: 'kofi', taken_by_name: 'Kofi Helper', reported_at: ago(5), events: [ev('called', 5, 'We spoke and prayed')] as CallRequest['events'] })]
    const user = show()
    expect(await screen.findByRole('tab', { name: 'Others · 0' })).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Reports · 1' }))
    const stages = within(screen.getByRole('list', { name: 'Where Mia Member’s request stands' })).getAllByRole('listitem')
    expect(stages[2]).toHaveAttribute('aria-current', 'step')
    expect(screen.queryByRole('button', { name: /^Remind/ })).toBeNull()
  })

  it('offers no reminder on a call that is one’s own to make', async () => {
    state.requests = [request({ status: 'taken', taken_by: 'paul', taken_by_name: 'Paul Pastor', taken_at: ago(30) })]
    const user = show()
    await user.click(await screen.findByRole('tab', { name: 'You’ll call · 1' }))
    expect(screen.getByText(/You are to call/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Remind/ })).toBeNull()
    expect(screen.queryByLabelText('How it is going')).toBeNull()
  })

  it('is not somebody’s to chase who only takes calls', async () => {
    state.rights = new Set(['calls.take'])
    state.requests = [withKofi()]
    show()
    expect(await screen.findByText(/Kofi Helper is to call/)).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: /^Others/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /^Remind/ })).toBeNull()
  })

  it('says in the history who was reminded, and by whom', async () => {
    state.requests = [withKofi([ev('assigned', 300, 'Kofi Helper'), ev('reminded', 90, 'Kofi Helper')])]
    show()
    expect(await screen.findByText('Reminded')).toBeInTheDocument()
    expect(screen.getByText('Reminded').closest('li')).toHaveTextContent('Reminded Kofi Helper by Paul Pastor')
  })
})
