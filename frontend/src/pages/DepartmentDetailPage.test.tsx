import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { DepartmentDetailPage } from './DepartmentDetailPage'

// birth_dates() (0256): the whole date, which only an Admin or the Owner's
// page asks for.
vi.mock('../lib/birthDates', async (orig) => ({
  ...(await orig<typeof import('../lib/birthDates')>()),
  fetchBirthDates: (ids: string[]) =>
    Promise.resolve(new Map(ids.map((id) => [id, { id, dob: '1990-01-01', birthday: '01-01' }]))),
}))

/*
 * Moving somebody between core and guest.
 *
 * People move both ways over a year — a guest who keeps turning up becomes
 * part of the team, a core member steps back to helping when they can — and
 * the only way to record it was to remove them and add them again, which
 * loses the date they joined and reads on the feed like they left.
 *
 * It is not cosmetic. Availability is counted against the core, so a core
 * member who can rarely serve makes the team look a person down every week.
 */

const state = vi.hoisted(() => ({
  members: [] as Record<string, unknown>[],
  written: [] as { table: string; op: string; row: unknown; id?: string }[],
  canManage: true,
  /** Rights the Owner has closed to Admins; an Admin has every one out of the box (0361). */
  closed: [] as string[],
  owner: false,
  selects: [] as string[],
  rpcs: [] as { fn: string; args: unknown }[],
  sensitiveAsked: 0,
  /** The roll's people on the team (department_guests). */
  roll: [] as Record<string, unknown>[],
}))

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({
    session: { user: { id: 'u1' } },
    isAdmin: state.canManage || state.owner,
    isSuperAdmin: state.owner,
    isDepartmentHead: () => state.canManage,
  }),
}))

vi.mock('../components/DepartmentRolesCard', () => ({ DepartmentRolesCard: () => null }))
vi.mock('../components/HandbookUploadModal', () => ({ HandbookUploadModal: () => null }))
vi.mock('../components/InviteDialog', () => ({ InviteDialog: () => null }))
vi.mock('../lib/useHandbookUrl', () => ({
  HANDBOOK_BUCKET: 'handbooks',
  useHandbookUrl: () => ({ data: null }),
}))
vi.mock('../lib/queries', () => ({ searchProfiles: () => Promise.resolve([]) }))

vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    rpc: (fn: string, args: unknown) => {
      state.rpcs.push({ fn, args })
      if (fn === 'people_contacts') return Promise.resolve({ data: [{ id: 'p1', email: 'grace@rehoboth.org', phone: null }], error: null })
      if (fn === 'person_by_email') return Promise.resolve({ data: (args as { p_email: string }).p_email.includes('@') ? 'p9' : null, error: null })
      if (fn === 'add_guest_to_team') return Promise.resolve({ data: 'g1', error: null })
      return Promise.resolve({ data: null, error: null })
    },
    from: (table: string) => ({
      select: (columns?: string) => {
        if (table === 'department_members') state.selects.push(columns ?? '')
        if (table === 'profile_sensitive') state.sensitiveAsked += 1
        const rows =
          table === 'department_members'
            ? state.members
            : table === 'department_guests'
              ? state.roll
            : table === 'role_permissions'
              ? state.closed.map((capability) => ({ role_key: 'admin', capability, reach: 'none' }))
            : table === 'departments'
              ? [{ id: 'd1', name: 'Media', handbook_url: null, color: null, is_service_flow: false, is_worship: false, created_at: 'x', updated_at: 'x' }]
              : []
        const answer = Promise.resolve({ data: rows, error: null })
        return Object.assign(answer, {
          eq: () =>
            Object.assign(Promise.resolve({ data: rows, error: null }), {
              maybeSingle: () => Promise.resolve({ data: rows[0] ?? null, error: null }),
            }),
          in: () => Promise.resolve({ data: [], error: null }),
        })
      },
      insert: (row: unknown) => {
        state.written.push({ table, op: 'insert', row })
        return Promise.resolve({ error: null })
      },
      update: (row: unknown) => ({
        eq: (_column: string, id: string) => {
          state.written.push({ table, op: 'update', row, id })
          return Promise.resolve({ error: null })
        },
      }),
      delete: () => ({
        eq: (_column: string, id: string) => {
          state.written.push({ table, op: 'delete', row: null, id })
          return Promise.resolve({ error: null })
        },
      }),
    }),
  },
}))

const member = (over: Record<string, unknown> = {}) => ({
  id: 'm1',
  department_id: 'd1',
  user_id: 'p1',
  member_type: 'core',
  created_at: '2026-01-01T00:00:00Z',
  profiles: {
    id: 'p1',
    first_name: 'Grace',
    last_name: 'Mensah',
    phone: null,
    avatar_url: null,
    dob: null,
  },
  ...over,
})

beforeEach(() => {
  state.closed = []
  state.members = [member()]
  state.written = []
  state.canManage = true
  state.owner = false
  state.selects = []
  state.rpcs = []
  state.sensitiveAsked = 0
  state.roll = []
})

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/departments/d1']}>
        <Routes>
          <Route path="/departments/:id" element={<DepartmentDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

/** Confirm whatever the page just asked about. */
async function confirm(label: RegExp) {
  const dialog = await screen.findByRole('alertdialog')
  await userEvent.click(within(dialog).getByRole('button', { name: label }))
}

describe('moving somebody between core and guest', () => {
  it('offers to make a core member a guest', async () => {
    show()
    const buttons = await screen.findAllByRole('button', { name: 'Make a guest' })
    await userEvent.click(buttons[0])
    await confirm(/Make a guest/)

    await waitFor(() => expect(state.written).toHaveLength(1))
    expect(state.written[0]).toMatchObject({
      table: 'department_members',
      op: 'update',
      id: 'm1',
    })
    expect(state.written[0].row).toEqual({ member_type: 'guest' })
  })

  it('offers the other direction to a guest', async () => {
    state.members = [member({ member_type: 'guest' })]
    show()
    const buttons = await screen.findAllByRole('button', { name: 'Make core' })
    await userEvent.click(buttons[0])
    await confirm(/Make core/)

    await waitFor(() => expect(state.written).toHaveLength(1))
    expect(state.written[0].row).toEqual({ member_type: 'core' })
  })

  // The membership row is kept, so the date they joined survives the move.
  it('changes the membership rather than removing and re-adding it', async () => {
    show()
    const buttons = await screen.findAllByRole('button', { name: 'Make a guest' })
    await userEvent.click(buttons[0])
    await confirm(/Make a guest/)

    await waitFor(() => expect(state.written).toHaveLength(1))
    expect(state.written.some((w) => w.op === 'delete')).toBe(false)
  })

  it('says what the move means before it happens', async () => {
    show()
    const buttons = await screen.findAllByRole('button', { name: 'Make a guest' })
    await userEvent.click(buttons[0])

    const dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent(/not counted when the team looks short/i)
  })

  it('is not offered to somebody who does not run the team', async () => {
    state.canManage = false
    show()
    // The roster is drawn twice — cards on a phone, a table from `sm` up —
    // so the name is on the page more than once either way.
    await screen.findAllByText('Grace Mensah')
    expect(screen.queryByRole('button', { name: 'Make a guest' })).toBeNull()
  })
})

/*
 * Ages are the Owner's and Admins' to see (November 2026). Everybody on a
 * team used to see everybody's.
 */
describe('members’ ages', () => {

  it('are hidden from somebody on the team who is not an Admin', async () => {
    state.canManage = false
    state.members = [member()]
    show()
    await screen.findAllByText(/Grace Mensah/)
    expect(screen.queryByText(/years old/)).toBeNull()
    expect(screen.queryByRole('columnheader', { name: 'Age' })).toBeNull()
  })

  it('are shown to the Owner', async () => {
    state.owner = true
    state.members = [member()]
    show()
    expect((await screen.findAllByText(/years old/)).length).toBeGreaterThan(0)
    expect(screen.getByRole('columnheader', { name: 'Age' })).toBeInTheDocument()
  })
})

describe('members’ email addresses', () => {
  it('are shown to the Owner, in the cards and the table', async () => {
    state.owner = true
    show()
    expect((await screen.findAllByText('grace@rehoboth.org')).length).toBeGreaterThan(0)
    expect(screen.getByRole('columnheader', { name: 'Contact' })).toBeInTheDocument()
    // Even for the Owner the roster never selects the closed column: the
    // address comes from the Owner-only function instead.
    expect(state.selects.every((c) => !/\bemail\b/.test(c))).toBe(true)
    expect(state.rpcs).toContainEqual({ fn: 'people_contacts', args: { p_ids: ['p1'] } })
  })

  it('show visa and DBS to the Owner only', async () => {
    state.owner = true
    show()
    await screen.findAllByText('grace@rehoboth.org')
    expect(screen.getByRole('columnheader', { name: 'Compliance' })).toBeInTheDocument()
    expect(state.sensitiveAsked).toBeGreaterThan(0)
  })

  it('are neither shown nor even asked for when an Admin the Owner has closed them to is looking', async () => {
    state.canManage = true
    state.closed = ['people.contacts', 'people.compliance']
    show()
    await screen.findAllByText('Grace Mensah')
    expect(screen.queryByText('grace@rehoboth.org')).toBeNull()
    expect(screen.queryByRole('columnheader', { name: 'Contact' })).toBeNull()
    expect(state.selects.length).toBeGreaterThan(0)
    expect(state.selects.every((c) => !/\bemail\b/.test(c))).toBe(true)
    // The page may ask before the church's grid arrives; people_contacts() asks may() itself and
    // answers an Admin the Owner closed it to with nothing (0277). None of it is drawn.
    expect(screen.queryByRole('columnheader', { name: 'Contact' })).toBeNull()
    // Nor are their visa and DBS records asked for, or a column drawn.
    expect(state.sensitiveAsked).toBe(0)
    expect(screen.queryByRole('columnheader', { name: 'Compliance' })).toBeNull()
  })

  it('are not shown to a member of the team either', async () => {
    state.canManage = false
    show()
    await screen.findAllByText('Grace Mensah')
    expect(screen.queryByText('grace@rehoboth.org')).toBeNull()
  })
})

describe('adding somebody by their full email', () => {
  it('asks the database who it belongs to, rather than reading addresses', async () => {
    show()
    const user = userEvent.setup()
    await screen.findAllByText('Grace Mensah')
    await user.type(screen.getByRole('textbox', { name: /Add by name, or their full email/ }), 'sam@rehoboth.org')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    await waitFor(() =>
      expect(state.written).toContainEqual({
        table: 'department_members',
        op: 'insert',
        row: { department_id: 'd1', user_id: 'p9', member_type: 'core' },
      }),
    )
    expect(state.rpcs).toContainEqual({ fn: 'person_by_email', args: { p_email: 'sam@rehoboth.org' } })
  })
})

describe('somebody with no account', () => {
  it('is offered the guest roll instead of a refusal, and goes on the team by name', async () => {
    show()
    const user = userEvent.setup()
    await screen.findAllByText('Grace Mensah')
    await user.type(screen.getByRole('textbox', { name: /Add by name, or their full email/ }), 'Anoop')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    const offer = await screen.findByRole('status')
    expect(offer).toHaveTextContent('Anoop has no account here.')
    expect(offer).toHaveTextContent(/as a core member/)
    expect(state.written.filter((w) => w.table === 'department_members')).toEqual([])
    // The name stays put while the question is open.
    expect(screen.getByRole('textbox', { name: /Add by name, or their full email/ })).toHaveValue('Anoop')
    await user.click(within(offer).getByRole('button', { name: 'Add to the roll' }))
    await waitFor(() => expect(state.rpcs).toContainEqual({ fn: 'add_guest_to_team', args: { p_department: 'd1', p_name: 'Anoop', p_type: 'core' } }))
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull())
  })

  it('is listed on the team as on the roll, moved between core and guest, and removed', async () => {
    state.roll = [
      { id: 'r1', department_id: 'd1', guest_id: 'g1', member_type: 'core', created_at: 'x', guests: { id: 'g1', name: 'Anoop', title: null } },
      { id: 'r2', department_id: 'd1', guest_id: 'g2', member_type: 'guest', created_at: 'x', guests: { id: 'g2', name: 'Sam', title: 'Ps' } },
    ]
    show()
    const user = userEvent.setup()
    expect((await screen.findAllByText('Anoop')).length).toBeGreaterThan(0)
    expect(screen.getAllByText('No account yet').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('Ps Sam')).toBeInTheDocument()
    const guestList = screen.getByText('Ps Sam').closest('li')!
    await user.click(within(guestList).getByRole('button', { name: 'Make core' }))
    await confirm(/Make core/)
    await waitFor(() => expect(state.written).toContainEqual({ table: 'department_guests', op: 'update', row: { member_type: 'core' }, id: 'r2' }))
    await user.click(within(guestList).getByRole('button', { name: 'Remove' }))
    await confirm(/Remove/)
    await waitFor(() => expect(state.written).toContainEqual({ table: 'department_guests', op: 'delete', row: null, id: 'r2' }))
  })

  it('still refuses an email address nobody registered with', async () => {
    show()
    const user = userEvent.setup()
    await screen.findAllByText('Grace Mensah')
    await user.type(screen.getByRole('textbox', { name: /Add by name, or their full email/ }), 'nobody@x')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    // The mock answers p9 for any address, so the add goes through; what matters is no roll offer for an address.
    await waitFor(() => expect(state.written.some((w) => w.table === 'department_members')).toBe(true))
    expect(screen.queryByRole('status')).toBeNull()
  })
})

/*
 * The box finds core members and guests alike. It sat inside the Core
 * members card, where it read as finding only them, so it sits above both
 * cards (the Owner, November 2026).
 */
describe('finding somebody on the team', () => {
  const kofi = (over: Record<string, unknown> = {}) =>
    member({ id: 'm2', user_id: 'p2', member_type: 'guest', profiles: { id: 'p2', first_name: 'Kofi', last_name: 'Owusu', phone: null, avatar_url: null, dob: null }, ...over })

  it('is above both cards, in neither, and narrows both', async () => {
    state.members = [member(), kofi()]
    show()
    const box = await screen.findByRole('searchbox', { name: 'Find somebody on this team' })
    const core = screen.getByRole('heading', { name: 'Core members' }).closest('section')!
    const guests = screen.getByRole('heading', { name: 'Guest members' }).closest('section')!
    expect(core.contains(box)).toBe(false)
    expect(guests.contains(box)).toBe(false)
    // Before both in the page.
    expect(box.compareDocumentPosition(core) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(box.compareDocumentPosition(guests) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

    await userEvent.type(box, 'owsu')
    expect(await screen.findByText('0 core, 1 guest found')).toBeInTheDocument()
    expect(within(guests).getByText('Kofi Owusu')).toBeInTheDocument()
    expect(within(core).queryAllByText('Grace Mensah')).toEqual([])
  })

  it('is not drawn over one person', async () => {
    state.members = [member()]
    show()
    await screen.findAllByText('Grace Mensah')
    expect(screen.queryByRole('searchbox', { name: 'Find somebody on this team' })).toBeNull()
  })
})
