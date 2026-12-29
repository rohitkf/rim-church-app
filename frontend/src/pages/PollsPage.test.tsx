import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query'
import { PollsPage } from './PollsPage'
import { toPutRight } from '../test/putRight'
import { audienceLabel } from '../lib/pollAudience'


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
  /** No signal: what the client gets from a write that never left the phone. */
  noSignal: false,
  deletes: [] as { table: string; ids: unknown }[],
  places: [] as Record<string, unknown>[],
}))

vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    // The counts come from the database (0172): one row per option that
    // has a vote, with the number of people who answered the poll.
    rpc: (fn: string, args: { p_polls: string[]; p_poll?: unknown; p_options?: unknown[] }) => {
      // A new poll goes with its options, in one call (0443).
      if (fn === 'post_poll') {
        if (state.noSignal) return Promise.resolve({ data: null, error: { message: 'TypeError: Failed to fetch' } })
        state.inserts.push({ table: 'team_polls', row: args.p_poll }, { table: 'team_poll_options', row: args.p_options })
        return Promise.resolve({ data: 'new-poll', error: null })
      }
      const rows: { poll_id: string; option_id: string; votes: number; voters: number }[] = []
      for (const p of state.polls) {
        if (!args.p_polls.includes(p.id as string)) continue
        const votes = p.votes as { option_id: string; user_id: string }[]
        const voters = new Set(votes.map((v) => v.user_id)).size
        const byOption = new Map<string, number>()
        for (const v of votes) byOption.set(v.option_id, (byOption.get(v.option_id) ?? 0) + 1)
        for (const [option_id, n] of byOption) rows.push({ poll_id: p.id as string, option_id, votes: n, voters })
      }
      return Promise.resolve({ data: rows, error: null })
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
      const lost = { data: null, error: { message: 'TypeError: Failed to fetch' } }
      let writing = false
      for (const verb of ['insert', 'update'] as const) {
        const real = builder[verb] as (row: unknown) => unknown
        builder[verb] = (row: unknown) => {
          writing = true
          return real(row)
        }
      }
      builder.single = () => Promise.resolve(state.noSignal ? lost : { data: { id: 'new-poll' }, error: null })
      builder.then = (resolve: (v: unknown) => void) => resolve(writing && state.noSignal ? lost : { data: rows, error: null })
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
  state.noSignal = false
  onlineManager.setOnline(true)
  state.deletes = []
  state.places = []
  settings.current = {}
})

const guestPlace = (user_id: string, first_name: string, department_id: string, team: string, member_type = 'guest') => ({
  user_id,
  department_id,
  member_type,
  department: { name: team },
  person: { first_name, last_name: 'Guest' },
})

describe('who a poll says it is for', () => {
  it('names each audience', () => {
    const base = { department: null, service: null, recipient_ids: [] as string[] }
    expect(audienceLabel({ ...base, audience: 'everyone' })).toBe('Everyone')
    expect(audienceLabel({ ...base, audience: 'team', department: { name: 'Media' } })).toBe('Media')
    expect(audienceLabel({ ...base, audience: 'people', recipient_ids: ['a', 'b'] })).toBe('2 people')
    expect(
      audienceLabel({
        ...base,
        audience: 'service',
        service: { date: '2026-10-04', service_type: 'English Service' },
      }),
    ).toMatch(/^Serving at English Service · /)
    expect(
      audienceLabel({
        ...base,
        audience: 'service',
        department: { name: 'Media' },
        service: { date: '2026-10-04', service_type: 'English Service' },
      }),
    ).toMatch(/^Media at English Service/)
  })
})

describe('the Polls page', () => {
  it('shows a member the polls put to them, to answer but not to ask or delete', async () => {
    state.polls = [poll({})]
    show()
    expect(await screen.findByText('Which Sunday suits the picnic?')).toBeInTheDocument()
    expect(screen.getByText('Everyone')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /4 October/ })).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'New poll' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Delete poll/ })).not.toBeInTheDocument()
  })

  it('lets a Head ask only their own team, whole or at a service', async () => {
    auth.ledDepartmentIds = ['d1']
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'New poll' }))
    expect(screen.queryByRole('button', { name: 'Everyone' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'People' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'A team' })).toHaveAttribute('aria-pressed', 'true')

    await user.type(screen.getByLabelText('Question'), 'Rehearsal night?')
    await user.type(screen.getByLabelText('Option 1'), 'Tuesday')
    await user.type(screen.getByLabelText('Option 2'), 'Thursday')
    await user.click(screen.getByRole('button', { name: 'Post poll' }))

    await waitFor(() => expect(state.inserts).toHaveLength(2))
    expect(state.inserts[0].row).toMatchObject({
      audience: 'team',
      department_id: 'd1',
      service_id: null,
      recipient_ids: [],
      question: 'Rehearsal night?',
    })
  })

  it('lets an Admin ask everyone', async () => {
    auth.isAdmin = true
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'New poll' }))
    expect(screen.getByRole('button', { name: 'Everyone' })).toHaveAttribute('aria-pressed', 'true')
    await user.type(screen.getByLabelText('Question'), 'Picnic?')
    await user.type(screen.getByLabelText('Option 1'), 'Yes')
    await user.type(screen.getByLabelText('Option 2'), 'No')
    await user.click(screen.getByRole('button', { name: 'Post poll' }))
    await waitFor(() => expect(state.inserts).toHaveLength(2))
    expect(state.inserts[0].row).toMatchObject({ audience: 'everyone', department_id: null })
    // Every poll clears; with no deadline the form starts it a week out (0128).
    const clears = new Date((state.inserts[0].row as { clears_at: string }).clears_at).getTime()
    expect(Math.round((clears - Date.now()) / 86_400_000)).toBe(7)
  })

  // The button was grey and did not say why (23 December 2026).
  it('says what a poll still needs when it is posted too soon, and rings only what is short', async () => {
    auth.isAdmin = true
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'New poll' }))
    await user.click(screen.getByRole('button', { name: 'A team' }))
    const post = screen.getByRole('button', { name: 'Post poll' })
    expect(post).toBeEnabled()
    expect(screen.queryByRole('alert')).toBeNull()
    await user.click(post)
    expect(toPutRight()).toEqual(['Choose the team it is for.', 'Write the question.', 'Write at least two options to pick from.'])
    expect(screen.getByRole('combobox', { name: 'Team' })).toHaveFocus()
    expect(state.inserts).toHaveLength(0)

    await user.type(screen.getByLabelText('Option 1'), 'Yes')
    expect(screen.getByLabelText('Option 1')).not.toHaveAttribute('aria-invalid')
    expect(screen.getByLabelText('Option 2')).toHaveAccessibleDescription('Write at least two options to pick from.')
    // The line goes to the option still empty, not back to the one already written.
    await user.click(screen.getByRole('button', { name: 'Write at least two options to pick from.' }))
    expect(screen.getByLabelText('Option 2')).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'In their own words' }))
    expect(toPutRight()).toEqual(['Choose the team it is for.', 'Write the question.'])
  })

  // It said "Posting…" until the signal came back, and then why at the top of the page, out of sight (23 December 2026).
  it('with no signal, says at once by the button that it was not posted, and keeps what was typed', async () => {
    auth.isAdmin = true
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'New poll' }))
    await user.type(screen.getByLabelText('Question'), 'Can you bring a dish?')
    await user.type(screen.getByLabelText('Option 1'), 'Yes')
    await user.type(screen.getByLabelText('Option 2'), 'No')
    state.noSignal = true
    onlineManager.setOnline(false)
    await user.click(screen.getByRole('button', { name: 'Post poll' }))
    const form = within(screen.getByRole('form', { name: 'New poll' }))
    expect(await form.findByRole('alert')).toHaveTextContent('Could not reach the server. Check your connection and try again.')
    expect(form.getByRole('button', { name: 'Post poll' })).toBeEnabled()
    expect(form.getByLabelText('Question')).toHaveValue('Can you bring a dish?')

    state.noSignal = false
    onlineManager.setOnline(true)
    await user.click(form.getByRole('button', { name: 'Post poll' }))
    await waitFor(() => expect(screen.queryByRole('form', { name: 'New poll' })).toBeNull())
  })

  it('with no signal, says at once that a change to a poll was not saved', async () => {
    state.polls = [poll({ id: 'mine', question: 'Picnic?', created_by: 'me', votes: [] })]
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit poll: Picnic?' }))
    const form = within(screen.getByRole('form', { name: 'Edit poll' }))
    await user.type(form.getByLabelText('Question'), ' On Sunday?')
    state.noSignal = true
    onlineManager.setOnline(false)
    await user.click(form.getByRole('button', { name: 'Save' }))
    expect(await form.findByRole('alert')).toHaveTextContent('Could not reach the server.')
    expect(form.getByLabelText('Question')).toHaveValue('Picnic? On Sunday?')
  })

  it('does not take off an option somebody picked because its words were cleared', async () => {
    state.polls = [
      poll({
        id: 'mine',
        question: 'Picnic?',
        created_by: 'me',
        options: ['4 October', '11 October', '18 October'].map((label, i) => ({ id: `o${i + 1}`, label, sort_order: i })),
        votes: [{ option_id: 'o1', user_id: 'x' }],
      }),
    ]
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit poll: Picnic?' }))
    const form = within(screen.getByRole('form', { name: 'Edit poll' }))
    await user.clear(form.getByLabelText('Option 1'))
    await user.click(form.getByRole('button', { name: 'Save' }))
    expect(toPutRight()).toEqual(['Somebody picked that option, so it needs its words. It can be renamed, not removed.'])
    expect(state.deletes).toHaveLength(0)
  })

  it('will not post a people poll with nobody picked', async () => {
    auth.isAdmin = true
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'New poll' }))
    await user.click(screen.getByRole('button', { name: 'People' }))
    await user.type(screen.getByLabelText('Question'), 'Can you drive?')
    await user.type(screen.getByLabelText('Option 1'), 'Yes')
    await user.type(screen.getByLabelText('Option 2'), 'No')
    await user.click(screen.getByRole('button', { name: 'Post poll' }))
    expect(toPutRight()).toEqual(['Tick at least one person to ask.'])
    expect(state.inserts).toHaveLength(0)
    await user.click(await screen.findByLabelText('Grace Mensah'))
    expect(screen.queryByRole('alert', { name: 'What to put right' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Post poll' }))
    await waitFor(() => expect(state.inserts).toHaveLength(2))
    expect(state.inserts[0].row).toMatchObject({ audience: 'people', recipient_ids: ['p1'] })
  })

  it('keeps an anonymous poll to counts, and shows the names it is sent', async () => {
    state.polls = [
      poll({
        id: 'anon',
        question: 'Anonymous one?',
        // A member's own row is all the database sends on an anonymous poll.
        votes: [{ option_id: 'o1', user_id: 'me', voter: { first_name: 'Me', last_name: 'Myself' } }],
      }),
      poll({
        id: 'seen',
        question: 'Seen by a leader?',
        votes: [
          { option_id: 'o1', user_id: 'me', voter: { first_name: 'Me', last_name: 'Myself' } },
          { option_id: 'o2', user_id: 'g', voter: { first_name: 'Grace', last_name: 'Mensah' } },
        ],
      }),
      poll({
        id: 'named',
        question: 'Named one?',
        anonymous: false,
        votes: [{ option_id: 'o2', user_id: 'k', voter: { first_name: 'Kofi', last_name: 'Asante' } }],
      }),
    ]
    show()
    expect(await screen.findByText('Anonymous one?')).toBeInTheDocument()
    expect(screen.getAllByText('Anonymous')).toHaveLength(2)
    expect(screen.getByText('Named')).toBeInTheDocument()
    // Only the person's own row came back: counts, no names, no note.
    const anon = within(document.getElementById('poll-anon')!)
    expect(anon.queryByText('Me Myself')).not.toBeInTheDocument()
    expect(anon.queryByText(/shown to you as a leader/)).not.toBeInTheDocument()
    // Somebody else's row came back: the database let this person see the
    // names, their own among them.
    const seen = within(document.getElementById('poll-seen')!)
    // Once under the option they picked, once in the list of who answered.
    expect(seen.getAllByText('Me Myself')).toHaveLength(2)
    expect(seen.getAllByText('Grace Mensah')).toHaveLength(2)
    expect(seen.getByText(/shown to you as a leader/)).toBeInTheDocument()
    // A named poll shows who picked what, and needs no note.
    expect(screen.getAllByText('Kofi Asante')).toHaveLength(2)
    expect(screen.getAllByText(/shown to you as a leader/)).toHaveLength(1)
    // Nobody else's row on the anonymous poll: no list of who answered.
    expect(anon.queryByRole('list', { name: 'Who answered' })).not.toBeInTheDocument()
  })

  it('lists who answered once each, with their teams', async () => {
    const teams = (...names: [string, string][]) =>
      names.map(([name, member_type]) => ({ member_type, department: { name } }))
    state.polls = [
      poll({
        id: 'who',
        question: 'Picnic?',
        choice_mode: 'multiple',
        anonymous: false,
        votes: [
          // Two picks, one person.
          { option_id: 'o1', user_id: 'g', voter: { first_name: 'Grace', last_name: 'Mensah', teams: teams(['Media', 'core'], ['Choir', 'guest']) } },
          { option_id: 'o2', user_id: 'g', voter: { first_name: 'Grace', last_name: 'Mensah', teams: teams(['Media', 'core'], ['Choir', 'guest']) } },
          { option_id: 'o2', user_id: 'k', voter: { first_name: 'Kofi', last_name: 'Asante', teams: [] } },
        ],
      }),
    ]
    show()
    const list = within(await screen.findByRole('list', { name: 'Who answered' }))
    expect(screen.getByText('Who answered · 2')).toBeInTheDocument()
    expect(list.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Grace MensahChoir (guest), Media',
      // Not an Admin: no team visible may only mean not visible to me.
      'Kofi Asante',
    ])
  })

  it('tells an Admin who is on no team at all', async () => {
    auth.isAdmin = true
    state.polls = [
      poll({
        id: 'who',
        question: 'Picnic?',
        anonymous: false,
        votes: [{ option_id: 'o1', user_id: 'k', voter: { first_name: 'Kofi', last_name: 'Asante', teams: [] } }],
      }),
    ]
    show()
    const list = within(await screen.findByRole('list', { name: 'Who answered' }))
    expect(list.getByText('Church member')).toBeInTheDocument()
  })

  it('lets whoever asked edit a poll, and nobody else who cannot manage it', async () => {
    state.polls = [
      poll({ id: 'mine', question: 'Mine?', created_by: 'me' }),
      poll({ id: 'theirs', question: 'Theirs?', created_by: 'someone' }),
    ]
    show()
    expect(await screen.findByRole('button', { name: 'Edit poll: Mine?' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Edit poll: Theirs?' })).not.toBeInTheDocument()
  })

  it("lets a team's Head manage their own team's polls, and no other team's or everyone's (0179)", async () => {
    auth.ledDepartmentIds = ['d1']
    state.polls = [
      poll({ id: 'team', question: 'Team?', audience: 'team', department_id: 'd1', department: { name: 'Media' }, created_by: 'someone' }),
      poll({ id: 'other', question: 'Other?', audience: 'team', department_id: 'd2', department: { name: 'Worship' }, created_by: 'someone' }),
      poll({ id: 'all', question: 'All?', created_by: 'someone' }),
    ]
    show()
    expect(await screen.findByRole('button', { name: 'Edit poll: Team?' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete poll: Team?' })).toBeInTheDocument()
    for (const q of ['Other?', 'All?']) {
      expect(screen.queryByRole('button', { name: `Edit poll: ${q}` })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: `Delete poll: ${q}` })).not.toBeInTheDocument()
    }
  })

  it('lets the church keep editing to the asker and Admins, leaving the team Head out (0181)', async () => {
    settings.current = { poll_managed_by: 'askers' }
    auth.ledDepartmentIds = ['d1']
    state.polls = [
      poll({ id: 'team', question: 'Team?', audience: 'team', department_id: 'd1', department: { name: 'Media' }, created_by: 'someone' }),
    ]
    show()
    expect(await screen.findByText('Team?')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Edit poll: Team?' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete poll: Team?' })).not.toBeInTheDocument()
  })

  const fourOptions = {
    options: [
      { id: 'o1', label: 'Friday', sort_order: 0 },
      { id: 'o2', label: 'Saturday', sort_order: 1 },
      { id: 'o3', label: 'Sunday', sort_order: 2 },
      { id: 'o4', label: 'Monday', sort_order: 3 },
    ],
    votes: [
      { option_id: 'o3', user_id: 'a' },
      { option_id: 'o3', user_id: 'b' },
      { option_id: 'o3', user_id: 'c' },
      { option_id: 'o2', user_id: 'd' },
      { option_id: 'o2', user_id: 'e' },
      { option_id: 'o1', user_id: 'f' },
    ],
  }
  const optionOrder = () =>
    screen.getAllByRole('button', { pressed: false }).map((b) => b.textContent ?? '').filter((t) => /day/.test(t))

  it('lifts the two most-picked options to the top and marks them, for whoever asked (0181)', async () => {
    state.polls = [poll({ id: 'mine', question: 'Picnic day?', created_by: 'me', ...fourOptions })]
    show()
    await screen.findByText('Picnic day?')
    const order = optionOrder()
    expect(order[0]).toMatch(/^Sunday.*Top/)
    expect(order[1]).toMatch(/^Saturday.*Top/)
    expect(order.slice(2).map((t) => t.replace(/\d+$/, ''))).toEqual(['Friday', 'Monday'])
    expect(screen.getAllByText('Top')).toHaveLength(2)
  })

  it('keeps the order as asked for somebody the setting leaves out, and follows the count it sets', async () => {
    state.polls = [poll({ id: 'theirs', question: 'Picnic day?', created_by: 'someone', ...fourOptions })]
    show()
    await screen.findByText('Picnic day?')
    expect(optionOrder()[0]).toMatch(/^Friday/)
    expect(screen.queryByText('Top')).not.toBeInTheDocument()
  })

  it('shows everybody the top options when the church says so, as many as it says', async () => {
    settings.current = { poll_top_seen_by: 'everyone', poll_top_count: 1 }
    state.polls = [poll({ id: 'theirs', question: 'Picnic day?', created_by: 'someone', ...fourOptions })]
    show()
    await screen.findByText('Picnic day?')
    expect(optionOrder()[0]).toMatch(/^Sunday.*Top/)
    expect(screen.getAllByText('Top')).toHaveLength(1)
  })

  it('asks every guest by default, only those ticked, or none', async () => {
    auth.isAdmin = true
    state.places = [
      guestPlace('g1', 'Ama', 'd1', 'Media'),
      guestPlace('g2', 'Kofi', 'd2', 'Worship'),
      guestPlace('c1', 'Esi', 'd1', 'Media', 'core'),
    ]
    const user = show()
    const fill = async (q: string) => {
      await user.type(screen.getByLabelText('Question'), q)
      await user.type(screen.getByLabelText('Option 1'), 'Yes')
      await user.type(screen.getByLabelText('Option 2'), 'No')
    }

    await user.click(await screen.findByRole('button', { name: 'New poll' }))
    expect(await screen.findByText('2 of 2 guests')).toBeInTheDocument()
    await fill('All guests?')
    await user.click(screen.getByRole('button', { name: 'Post poll' }))
    await waitFor(() => expect(state.inserts).toHaveLength(2))
    expect(state.inserts[0].row).toMatchObject({ include_guests: true, guest_ids: null })

    // Only Worship's guest: clear them all, then take one team in a tap.
    state.inserts = []
    await user.click(await screen.findByRole('button', { name: 'New poll' }))
    await user.click(await screen.findByRole('button', { name: 'Unselect all' }))
    expect(screen.getByText('0 of 2 guests')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Worship' }))
    expect(screen.getByRole('checkbox', { name: /Kofi Guest/ })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: /Ama Guest/ })).not.toBeChecked()
    await fill('Some guests?')
    await user.click(screen.getByRole('button', { name: 'Post poll' }))
    await waitFor(() => expect(state.inserts).toHaveLength(2))
    expect(state.inserts[0].row).toMatchObject({ include_guests: true, guest_ids: ['g2'] })

    state.inserts = []
    await user.click(await screen.findByRole('button', { name: 'New poll' }))
    await user.click(await screen.findByLabelText('Include guests'))
    expect(screen.queryByText(/of 2 guests/)).not.toBeInTheDocument()
    await fill('No guests?')
    await user.click(screen.getByRole('button', { name: 'Post poll' }))
    await waitFor(() => expect(state.inserts).toHaveLength(2))
    expect(state.inserts[0].row).toMatchObject({ include_guests: false, guest_ids: null })
  })

  it('runs a deadline down as a clock, to the second', async () => {
    const closes = Date.now() + 2 * 86_400_000 + 3 * 3_600_000 + 4 * 60_000 + 30_000
    state.polls = [poll({ closes_at: new Date(closes).toISOString() })]
    show()
    expect(await screen.findByLabelText(/^2 days 03:04:\d\d to answer, closes /)).toBeInTheDocument()
    expect(screen.queryByText('Closed')).not.toBeInTheDocument()
  })

  it('says a poll past its deadline is closed, with no clock', async () => {
    state.polls = [poll({ closes_at: new Date(Date.now() - 60_000).toISOString() })]
    show()
    expect(await screen.findByText('Closed')).toBeInTheDocument()
    expect(screen.queryByLabelText(/to answer/)).not.toBeInTheDocument()
  })

  it('says on the card when a poll left guests out', async () => {
    state.polls = [poll({ include_guests: false })]
    show()
    expect(await screen.findByText('No guests')).toBeInTheDocument()
  })

  it('edits a poll nobody has answered: question, options, answer type and names', async () => {
    state.polls = [poll({ id: 'mine', question: 'Picnic?', created_by: 'me', votes: [] })]
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit poll: Picnic?' }))
    const form = within(screen.getByRole('form', { name: 'Edit poll' }))
    await user.clear(form.getByLabelText('Question'))
    await user.clear(form.getByLabelText('Option 2'))
    // Emptied and saved: it says what is missing, and nothing is written.
    await user.click(form.getByRole('button', { name: 'Save' }))
    expect(toPutRight()).toEqual(['Write the question.', 'Write at least two options to pick from.'])
    expect(state.updates).toHaveLength(0)
    await user.type(form.getByLabelText('Question'), 'Picnic on Sunday?')
    await user.type(form.getByLabelText('Option 2'), '18 October')
    await user.click(form.getByRole('button', { name: '+ Add option' }))
    await user.type(form.getByLabelText('Option 3'), '25 October')
    await user.click(form.getByRole('button', { name: 'Named' }))
    await user.click(form.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(state.inserts).toHaveLength(1))
    expect(state.updates[0]).toMatchObject({
      table: 'team_polls',
      row: { question: 'Picnic on Sunday?', anonymous: false, choice_mode: 'single' },
    })
    // An option also says whether it asks for a detail, and what it asks (0409): unchanged here.
    expect(state.updates).toContainEqual({ table: 'team_poll_options', row: { label: '18 October', sort_order: 1, asks_note: false, note_prompt: null } })
    expect(state.inserts[0]).toEqual({
      table: 'team_poll_options',
      row: [{ poll_id: 'mine', label: '25 October', sort_order: 2, asks_note: false, note_prompt: null }],
    })
    expect(state.deletes).toHaveLength(0)
  })

  it('once answered, keeps the answer type and names, and the picked option, as they are', async () => {
    auth.isAdmin = true
    state.polls = [
      poll({
        id: 'theirs',
        question: 'Picnic?',
        options: [
          { id: 'o1', label: '4 October', sort_order: 0 },
          { id: 'o2', label: '11 October', sort_order: 1 },
          { id: 'o3', label: '18 October', sort_order: 2 },
        ],
        votes: [{ option_id: 'o1', user_id: 'x' }],
      }),
    ]
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit poll: Picnic?' }))
    const form = within(screen.getByRole('form', { name: 'Edit poll' }))
    expect(form.queryByRole('button', { name: 'Named' })).not.toBeInTheDocument()
    expect(form.getByText(/Somebody has answered/)).toBeInTheDocument()
    // The picked option cannot go; an unpicked one can.
    expect(form.queryByRole('button', { name: 'Remove option 1' })).not.toBeInTheDocument()
    await user.click(form.getByRole('button', { name: 'Remove option 3' }))
    await user.click(form.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(state.deletes).toHaveLength(1))
    expect(state.deletes[0]).toEqual({ table: 'team_poll_options', ids: ['o3'] })
    const pollUpdate = state.updates.find((u) => u.table === 'team_polls')!.row as Record<string, unknown>
    expect(pollUpdate).not.toHaveProperty('anonymous')
    expect(pollUpdate).not.toHaveProperty('choice_mode')
  })

  it('posts a poll as anonymous unless the asker says otherwise', async () => {
    auth.isAdmin = true
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'New poll' }))
    expect(screen.getByRole('button', { name: 'Anonymous' })).toHaveAttribute('aria-pressed', 'true')
    await user.type(screen.getByLabelText('Question'), 'Picnic?')
    await user.type(screen.getByLabelText('Option 1'), 'Yes')
    await user.type(screen.getByLabelText('Option 2'), 'No')
    await user.click(screen.getByRole('button', { name: 'Post poll' }))
    await waitFor(() => expect(state.inserts).toHaveLength(2))
    expect(state.inserts[0].row).toMatchObject({ anonymous: true })

    state.inserts = []
    await user.click(await screen.findByRole('button', { name: 'New poll' }))
    await user.click(screen.getByRole('button', { name: 'Named' }))
    expect(screen.getByText(/sees who picked what/)).toBeInTheDocument()
    await user.type(screen.getByLabelText('Question'), 'Drive?')
    await user.type(screen.getByLabelText('Option 1'), 'Yes')
    await user.type(screen.getByLabelText('Option 2'), 'No')
    await user.click(screen.getByRole('button', { name: 'Post poll' }))
    await waitFor(() => expect(state.inserts).toHaveLength(2))
    expect(state.inserts[0].row).toMatchObject({ anonymous: false })
  })

  it('counts down to when each poll is deleted, and drops one that has gone', async () => {
    state.polls = [
      poll({ id: 'live', question: 'Picnic Sunday?' }),
      poll({ id: 'gone', question: 'Old question?', clears_at: new Date(Date.now() - 1000).toISOString() }),
    ]
    show()
    expect(await screen.findByText('Picnic Sunday?')).toBeInTheDocument()
    // Down to the second, whether or not it has a deadline.
    expect(screen.getByLabelText(/^5 days 23:59:\d\d until this poll is deleted$/)).toBeInTheDocument()
    expect(screen.queryByText('Old question?')).toBeNull()
  })
})

/*
 * A link to a poll, to send wherever the people it was asked of will see
 * it (November 2026). It opens the poll for them and for nobody else: who
 * may see a poll is the database's rule, and a link does not change it.
 */
describe('sharing a poll', () => {
  const question = 'Which Sunday suits the picnic?'
  const link = `${window.location.origin}/polls?poll=q1`

  afterEach(() => {
    // Whatever a test put on the browser comes off again.
    Reflect.deleteProperty(navigator, 'share')
    Reflect.deleteProperty(window, 'matchMedia')
    vi.restoreAllMocks()
  })

  it('is offered on every poll, to anybody who can see it', async () => {
    state.polls = [poll({}), poll({ id: 'q2', question: 'Tea or coffee?' })]
    show()
    expect(await screen.findByRole('button', { name: `Share poll: ${question}` })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Share poll: Tea or coffee?' })).toBeEnabled()
  })

  it('copies the link at a desk, and says who it will open for', async () => {
    state.polls = [poll({})]
    const user = show()
    await user.click(await screen.findByRole('button', { name: `Share poll: ${question}` }))
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Link copied. It opens this poll for the people it was asked of, once they are signed in.',
    )
    expect(await navigator.clipboard.readText()).toBe(link)
  })

  it('says it on the card of the poll that was shared, not on the others', async () => {
    state.polls = [poll({}), poll({ id: 'q2', question: 'Tea or coffee?' })]
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Share poll: Tea or coffee?' }))
    const said = await screen.findByRole('status')
    expect(said.closest('li')).toHaveAttribute('id', 'poll-q2')
    expect(await navigator.clipboard.readText()).toBe(`${window.location.origin}/polls?poll=q2`)
  })

  it('opens the phone’s own share sheet, with the question and the link', async () => {
    state.polls = [poll({})]
    const share = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'share', { configurable: true, value: share })
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: (q: string) => ({ matches: q === '(pointer: coarse)' }) })
    const user = show()
    await user.click(await screen.findByRole('button', { name: `Share poll: ${question}` }))
    await waitFor(() => expect(share).toHaveBeenCalledWith({ title: 'A poll for you', text: question, url: link }))
    // The sheet says what happened; the card adds nothing.
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('shows the link to copy by hand when the browser will not copy it', async () => {
    state.polls = [poll({})]
    const user = show()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('NotAllowedError'))
    await user.click(await screen.findByRole('button', { name: `Share poll: ${question}` }))
    expect(await screen.findByRole('status')).toHaveTextContent('This browser would not copy it. Here is the link, to copy by hand:')
    expect(screen.getByRole('textbox', { name: 'Link to this poll' })).toHaveValue(link)
  })

  it('marks the poll a link is for', async () => {
    state.polls = [poll({}), poll({ id: 'q2', question: 'Tea or coffee?' })]
    show('/polls?poll=q2')
    await screen.findByText('Tea or coffee?')
    expect(document.getElementById('poll-q2')?.firstElementChild).toHaveClass('ring-2')
    expect(document.getElementById('poll-q1')?.firstElementChild).not.toHaveClass('ring-2')
    expect(screen.queryByText(/isn’t on your list/)).toBeNull()
  })

  it('says so when the link is for a poll that is not among theirs', async () => {
    // Asked of another team, or cleared since: the database returns neither, and does not say which.
    state.polls = [poll({})]
    show('/polls?poll=somebody-elses')
    expect(await screen.findByText(question)).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'The poll that link was for isn’t on your list. It was asked of other people, or it has been cleared since.',
    )
  })

  it('says the same when they have no polls at all', async () => {
    state.polls = []
    show('/polls?poll=somebody-elses')
    expect(await screen.findByRole('status')).toHaveTextContent(/isn’t on your list/)
  })

  it('says nothing of the kind on the page opened plainly', async () => {
    state.polls = []
    show()
    expect(await screen.findByText('Nobody has asked you anything yet.')).toBeInTheDocument()
    expect(screen.queryByRole('status')).toBeNull()
  })
})
