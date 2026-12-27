import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { PollsPage } from './PollsPage'

const auth = {
  session: { user: { id: 'me' } },
  isAdmin: false,
  ledDepartmentIds: [] as string[],
}
vi.mock('../auth/AuthContext', () => ({ useAuth: () => auth }))
const settings = vi.hoisted(() => ({ current: {} as Record<string, unknown> }))
vi.mock('../lib/appSettings', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/appSettings')>()
  return { ...actual, useAppSettings: () => ({ ...actual.DEFAULT_SETTINGS, ...settings.current }) }
})

vi.mock('../lib/queries', () => ({
  fetchDepartments: () =>
    Promise.resolve([
      { id: 'd1', name: 'Media', color: '#ff0000' },
      { id: 'd2', name: 'Worship', color: '#00ff00' },
    ]),
}))

const state = vi.hoisted(() => ({
  polls: [] as Record<string, unknown>[],
  inserts: [] as { table: string; row: unknown }[],
  updates: [] as { table: string; row: unknown }[],
  deletes: [] as { table: string; ids: unknown }[],
  places: [] as Record<string, unknown>[],
  written: {} as Record<string, unknown>,
  optionNotes: {} as Record<string, unknown>,
  calls: [] as { fn: string; args: unknown }[],
}))

vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    // The counts come from the database (0172): one row per option that
    // has a vote, with the number of people who answered the poll.
    rpc: (fn: string, args: Record<string, unknown>) => {
      state.calls.push({ fn, args })
      // A new poll goes with its options, in one call (0443).
      if (fn === 'post_poll') {
        state.inserts.push({ table: 'team_polls', row: args.p_poll })
        if ((args.p_options as unknown[]).length > 0) state.inserts.push({ table: 'team_poll_options', row: args.p_options })
        return Promise.resolve({ data: 'new-poll', error: null })
      }
      if (fn === 'poll_written') return Promise.resolve({ data: state.written, error: null })
      if (fn === 'poll_option_notes') return Promise.resolve({ data: state.optionNotes, error: null })
      return Promise.resolve({ data: fn === 'poll_tallies' ? [] : null, error: null })
    },
    from: (table: string) => {
      const builder: Record<string, unknown> = {}
      const rows =
        table === 'team_polls'
          ? state.polls
          : table === 'services'
            ? [{ id: 's1', date: '2026-10-04', service_type: 'English Service' }]
            : table === 'profiles'
              ? [{ id: 'p1', first_name: 'Grace', last_name: 'Mensah' }]
              : table === 'department_members'
                ? state.places
                : []
      builder.select = () => builder
      builder.order = () => builder
      builder.gte = () => builder
      builder.limit = () => builder
      builder.eq = () => builder
      builder.delete = () => {
        builder.deleting = true
        return builder
      }
      builder.update = (row: unknown) => {
        state.updates.push({ table, row })
        return builder
      }
      builder.in = (_col: string, ids: unknown) => {
        if (builder.deleting) state.deletes.push({ table, ids })
        return builder
      }
      builder.insert = (row: unknown) => {
        state.inserts.push({ table, row })
        return builder
      }
      builder.single = () => Promise.resolve({ data: { id: 'new-poll' }, error: null })
      builder.then = (resolve: (v: unknown) => void) => resolve({ data: rows, error: null })
      return builder
    },
  },
}))

const poll = (over: Record<string, unknown>) => ({
  id: 'q1',
  audience: 'everyone',
  department_id: null,
  service_id: null,
  recipient_ids: [],
  created_by: 'someone',
  question: 'Which Sunday suits the picnic?',
  choice_mode: 'single',
  anonymous: true,
  closes_at: null,
  clears_at: new Date(Date.now() + 6 * 86_400_000).toISOString(),
  created_at: new Date().toISOString(),
  department: null,
  service: null,
  options: [
    { id: 'o1', label: '4 October', sort_order: 0 },
    { id: 'o2', label: '11 October', sort_order: 1 },
  ],
  votes: [{ option_id: 'o1', user_id: 'x' }],
  ...over,
})

function show(path = '/polls') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <PollsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

beforeEach(() => {
  auth.isAdmin = false
  auth.ledDepartmentIds = []
  state.polls = []
  state.inserts = []
  state.updates = []
  state.deletes = []
  state.places = []
  state.written = {}
  state.optionNotes = {}
  state.calls = []
  settings.current = {}
})

const writtenPoll = (over: Record<string, unknown> = {}) =>
  poll({ id: 'w1', question: 'What would make Sunday mornings easier?', answer_kind: 'written', answers_seen_by: 'asker', options: [], votes: [], ...over })

describe('a poll answered in your own words (0407)', () => {
  it('gives a box to write in, and sends what is written', async () => {
    state.polls = [writtenPoll()]
    state.written = { w1: { count: 3, mine: null, answers: null } }
    const user = show()
    const box = await screen.findByRole('textbox', { name: 'Your answer to: What would make Sunday mornings easier?' })
    expect(screen.getByText('Written answers')).toBeInTheDocument()
    expect(screen.getByText('3 answers')).toBeInTheDocument()
    expect(screen.getByText('Whoever asked reads the answers, without names. The Owner can read them too, and see whose they are.')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Answers' })).toBeNull()
    await user.type(box, '  Earlier coffee  ')
    await user.click(screen.getByRole('button', { name: 'Send answer' }))
    await waitFor(() =>
      expect(state.calls).toContainEqual({ fn: 'poll_answer_set', args: { p_poll: 'w1', p_answer: 'Earlier coffee' } }),
    )
  })

  it('gives Overwatch the poll to read, with no box to answer one put to other people', async () => {
    state.polls = [writtenPoll({ asked_of_me: false }), poll({ id: 'q2', question: 'Which day?', asked_of_me: false })]
    state.written = { w1: { count: 3, mine: null, answers: null } }
    show()
    expect(await screen.findAllByText('This was asked of other people: you can read it, not answer it.')).toHaveLength(2)
    expect(screen.queryByRole('textbox', { name: /Your answer to/ })).toBeNull()
    expect(screen.getByRole('button', { name: /4 October/ })).toBeDisabled()
  })

  it('lets you change or take back your answer while it is open', async () => {
    state.polls = [writtenPoll()]
    state.written = { w1: { count: 1, mine: 'Earlier coffee', answers: null } }
    const user = show()
    const box = await screen.findByRole('textbox', { name: /Your answer to/ })
    expect(box).toHaveValue('Earlier coffee')
    expect(screen.getByRole('button', { name: 'Update answer' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Take back' }))
    await waitFor(() => expect(state.calls).toContainEqual({ fn: 'poll_answer_set', args: { p_poll: 'w1', p_answer: '' } }))
  })

  it('sends nothing for a box of spaces', async () => {
    state.polls = [writtenPoll()]
    state.written = { w1: { count: 0, mine: null, answers: null } }
    const user = show()
    const box = await screen.findByRole('textbox', { name: /Your answer to/ })
    await user.type(box, '   ')
    expect(screen.getByRole('button', { name: 'Send answer' })).toBeDisabled()
    expect(state.calls.some((c) => c.fn === 'poll_answer_set')).toBe(false)
  })

  it('says so when an answer is too long, and sends nothing', async () => {
    state.polls = [writtenPoll()]
    state.written = { w1: { count: 0, mine: null, answers: null } }
    const user = show()
    const box = await screen.findByRole('textbox', { name: /Your answer to/ })
    await user.click(box)
    await user.paste('a'.repeat(2001))
    expect(screen.getByText('2001/2000')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Send answer' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Keep it to 2,000 characters; this is 2,001.')
    expect(state.calls.some((c) => c.fn === 'poll_answer_set')).toBe(false)
  })

  it('shows the answers to whoever may read them, a name only where the database gives one', async () => {
    state.polls = [writtenPoll({ created_by: 'me' })]
    state.written = {
      w1: {
        count: 2,
        mine: null,
        answers: [
          { id: 'a1', answer: 'Earlier coffee', name: null, mine: false, at: '2026-12-21T10:00:00Z' },
          { id: 'a2', answer: 'A quieter room for children', name: 'Joel Skaria', mine: false, at: '2026-12-21T11:00:00Z' },
        ],
      },
    }
    show()
    const list = await screen.findByRole('list', { name: 'Answers' })
    expect(within(list).getByText('Earlier coffee')).toBeInTheDocument()
    expect(within(list).getByText('Anonymous')).toBeInTheDocument()
    expect(within(list).getByText('Joel Skaria')).toBeInTheDocument()
  })

  it('after the deadline shows your answer, with nothing to change it', async () => {
    state.polls = [writtenPoll({ closes_at: new Date(Date.now() - 3_600_000).toISOString(), created_at: new Date(Date.now() - 7_200_000).toISOString() })]
    state.written = { w1: { count: 1, mine: 'Earlier coffee', answers: null } }
    show()
    expect(await screen.findByText('Earlier coffee')).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: /Your answer to/ })).toBeNull()
    expect(screen.getByText('The deadline has passed — answers are final.')).toBeInTheDocument()
  })

  it('is asked with no options, and the asker says who reads the answers', async () => {
    auth.isAdmin = true
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'New poll' }))
    await user.type(screen.getByRole('textbox', { name: 'Question' }), 'What would make Sunday mornings easier?')
    await user.click(screen.getByRole('button', { name: 'In their own words' }))
    expect(screen.queryByRole('textbox', { name: 'Option 1' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Pick one' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Everyone it is for' }))
    await user.click(screen.getByRole('button', { name: 'Post poll' }))
    await waitFor(() => expect(state.inserts.some((i) => i.table === 'team_polls')).toBe(true))
    const row = state.inserts.find((i) => i.table === 'team_polls')!.row as Record<string, unknown>
    expect(row).toMatchObject({ answer_kind: 'written', answers_seen_by: 'everyone', choice_mode: 'single', question: 'What would make Sunday mornings easier?' })
    expect(state.inserts.some((i) => i.table === 'team_poll_options')).toBe(false)
  })
})

const dayPoll = (over: Record<string, unknown> = {}) =>
  poll({
    id: 'd1',
    question: 'Which day can you help?',
    anonymous: false,
    options: [
      { id: 'o1', label: 'Saturday', sort_order: 0, asks_note: true, note_prompt: 'What time are you free?' },
      { id: 'o2', label: 'Sunday', sort_order: 1, asks_note: false, note_prompt: null },
    ],
    votes: [{ option_id: 'o1', user_id: 'me' }],
    ...over,
  })

describe('a note under an option (0409)', () => {
  it('opens a box under the option you picked when it asks for a detail, and saves the note', async () => {
    state.polls = [dayPoll()]
    state.optionNotes = { d1: { mine: {}, notes: null } }
    const user = show()
    const box = await screen.findByRole('textbox', { name: 'What time are you free? (Saturday)' })
    await user.type(box, ' after 2pm ')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() =>
      expect(state.calls).toContainEqual({ fn: 'poll_option_note_set', args: { p_option: 'o1', p_note: 'after 2pm' } }),
    )
  })

  it('shows your saved note in the box, and no box under an option you did not pick or that does not ask', async () => {
    state.polls = [dayPoll({ votes: [{ option_id: 'o1', user_id: 'me' }, { option_id: 'o2', user_id: 'me' }], choice_mode: 'multiple' })]
    state.optionNotes = { d1: { mine: { o1: 'after 2pm' }, notes: null } }
    show()
    expect(await screen.findByRole('textbox', { name: 'What time are you free? (Saturday)' })).toHaveValue('after 2pm')
    expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled()
    expect(screen.queryByRole('textbox', { name: /\(Sunday\)/ })).toBeNull()
  })

  it('offers no box before the option is picked', async () => {
    state.polls = [dayPoll({ votes: [] })]
    state.optionNotes = { d1: { mine: {}, notes: null } }
    show()
    await screen.findByText('Saturday')
    expect(screen.queryByRole('textbox', { name: /What time are you free/ })).toBeNull()
  })

  it('lists the notes under their option for whoever may read them, a name only where one is given', async () => {
    state.polls = [dayPoll({ created_by: 'me', votes: [] })]
    state.optionNotes = {
      d1: {
        mine: {},
        notes: [
          { option_id: 'o1', note: 'after 2pm, need a lift', name: 'Joel Skaria', mine: false },
          { option_id: 'o1', note: 'mornings only', name: null, mine: false },
        ],
      },
    }
    show()
    const notes = await screen.findByRole('list', { name: 'Notes on Saturday' })
    expect(within(notes).getByText('after 2pm, need a lift')).toBeInTheDocument()
    expect(within(notes).getByText('Joel Skaria')).toBeInTheDocument()
    expect(within(notes).getByText('Anonymous')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Notes on Sunday' })).toBeNull()
  })

  it('is asked by ticking Ask for a detail on an option, with what to ask and who reads the notes', async () => {
    auth.isAdmin = true
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'New poll' }))
    await user.type(screen.getByRole('textbox', { name: 'Question' }), 'Which day can you help?')
    await user.type(screen.getByRole('textbox', { name: 'Option 1' }), 'Saturday')
    await user.type(screen.getByRole('textbox', { name: 'Option 2' }), 'Sunday')
    expect(screen.queryByRole('button', { name: 'Whoever asked' })).toBeNull()
    await user.click(screen.getByRole('checkbox', { name: 'Ask for a detail on option 1' }))
    await user.type(screen.getByRole('textbox', { name: 'What to ask on option 1' }), 'What time are you free?')
    expect(screen.getByRole('button', { name: 'Whoever asked' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(screen.getByRole('button', { name: 'Post poll' }))
    await waitFor(() => expect(state.inserts.some((i) => i.table === 'team_poll_options')).toBe(true))
    expect(state.inserts.find((i) => i.table === 'team_polls')!.row).toMatchObject({ answer_kind: 'choice', answers_seen_by: 'asker' })
    expect(state.inserts.find((i) => i.table === 'team_poll_options')!.row).toEqual([
      { label: 'Saturday', asks_note: true, note_prompt: 'What time are you free?' },
      { label: 'Sunday', asks_note: false, note_prompt: null },
    ])
  })
})
