import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { GuestRollCard } from './GuestRollCard'
import type { Guest } from '../lib/guests'

// useErrorText reaches for the session to decide how blunt to be.
const who = vi.hoisted(() => ({ isAdmin: true }))
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isAdmin: who.isAdmin, session: { user: { id: 'me' } } }) }))

const roll = vi.fn<() => Guest[]>()
const added = vi.fn()
vi.mock('../lib/guests', async () => {
  const actual = await vi.importActual<typeof import('../lib/guests')>('../lib/guests')
  return {
    ...actual,
    fetchGuests: () => Promise.resolve(roll()),
    addGuest: (fields: { name: string; title?: string | null }) => {
      added(fields)
      return Promise.resolve({ id: 'new', name: fields.name, title: fields.title ?? null, note: null, became_member: null })
    },
  }
})

const updated = vi.fn()
/** Whether the rules let a change through. */
const changes = vi.fn(() => true)
const deleted = vi.fn()
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    from: () => ({
      select: () => ({ order: () => Promise.resolve({ data: [{ id: 'p1', first_name: 'Sam', last_name: 'Varghese' }], error: null }) }),
      update: (patch: Record<string, unknown>) => ({
        eq: (_c: string, id: string) => {
          updated(patch, id)
          return { select: () => Promise.resolve({ data: changes() ? [{ id }] : [], error: null }) }
        },
      }),
      delete: () => ({
        eq: (_c: string, id: string) => {
          deleted(id)
          return { select: () => Promise.resolve({ data: changes() ? [{ id }] : [], error: null }) }
        },
      }),
    }),
  },
}))

const guest = (over: Partial<Guest> = {}): Guest => ({
  id: 'g1',
  name: 'Gideon Clayton',
  title: 'Pastor',
  note: 'Visiting from Kochi',
  became_member: null,
  ...over,
})

async function show(find?: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <GuestRollCard find={find} />
    </QueryClientProvider>,
  )
  if (find) return userEvent.setup()
  const user = userEvent.setup()
  // The section is shut until asked for, like the rest of this page.
  await user.click(await screen.findByRole('button', { name: /Guests/ }))
  return user
}

beforeEach(() => {
  roll.mockReturnValue([guest()])
  added.mockReset()
  updated.mockReset()
  deleted.mockReset()
  changes.mockReturnValue(true)
  who.isAdmin = true
})

describe('the guest roll', () => {
  it('writes the designation in front of the name', async () => {
    await show()
    expect(await screen.findByText('Pastor Gideon Clayton')).toBeInTheDocument()
    expect(screen.getByText('Visiting from Kochi')).toBeInTheDocument()
  })

  it('is read, not changed, by somebody without the right to change it', async () => {
    who.isAdmin = false
    roll.mockReturnValue([guest(), guest({ id: 'g2', name: 'Anna Example', became_member: 'p1' })])
    await show()
    expect(await screen.findByText('Pastor Gideon Clayton')).toBeInTheDocument()
    expect(screen.getByText('Now members')).toBeInTheDocument()
    for (const name of ['+ Add guest', 'Edit', 'Now a member', 'Remove', 'Undo']) expect(screen.queryByRole('button', { name })).not.toBeInTheDocument()
  })

  it('says so when a change was turned away without an error', async () => {
    changes.mockReturnValue(false)
    const user = await show()
    await user.click(await screen.findByRole('button', { name: 'Remove' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent('availability answers')
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Remove' }))
    expect(await screen.findByText(/Nothing was changed/)).toBeInTheDocument()
  })

  it('adds somebody with a designation', async () => {
    const user = await show()
    await user.click(screen.getByRole('button', { name: '+ Add guest' }))
    await user.type(screen.getByLabelText('Designation'), 'Apostle')
    await user.type(screen.getByLabelText('Guest name'), 'Xavier')
    await user.click(screen.getByRole('button', { name: 'Add' }))

    await waitFor(() =>
      expect(added).toHaveBeenCalledWith(expect.objectContaining({ name: 'Xavier', title: 'Apostle' })),
    )
  })

  /*
   * The duplicates this whole change exists for. Twenty-nine rows in this
   * church's old table were twenty-three people.
   */
  it('refuses a name already on the list, whatever the capitals', async () => {
    const user = await show()
    await user.click(screen.getByRole('button', { name: '+ Add guest' }))
    await user.type(screen.getByLabelText('Guest name'), 'gideon clayton')
    await user.click(screen.getByRole('button', { name: 'Add' }))

    expect(await screen.findByText(/already on the list/)).toBeInTheDocument()
    expect(added).not.toHaveBeenCalled()
  })

  it('points a guest at the account they turn out to have', async () => {
    const user = await show()
    await user.click(await screen.findByRole('button', { name: 'Now a member' }))

    const dialog = screen.getByRole('dialog')
    // It opens searching for the guest's own name, which is who you are
    // looking for nine times in ten.
    expect(within(dialog).getByLabelText('Search people')).toHaveValue('Gideon Clayton')

    await user.clear(within(dialog).getByLabelText('Search people'))
    await user.type(within(dialog).getByLabelText('Search people'), 'Sam')
    await user.click(within(dialog).getByRole('button', { name: 'Sam Varghese' }))

    await waitFor(() => expect(updated).toHaveBeenCalledWith({ became_member: 'p1' }, 'g1'))
  })

  it('keeps the ones who joined, out of the way rather than deleted', async () => {
    // A running order from March still names them, and that name has to
    // resolve to somebody.
    roll.mockReturnValue([guest({ became_member: 'p1' })])
    await show()
    expect(await screen.findByText('Now members')).toBeInTheDocument()
    expect(screen.getByText('Pastor Gideon Clayton')).toBeInTheDocument()
  })

  it('asks before removing somebody', async () => {
    const user = await show()
    await user.click(await screen.findByRole('button', { name: 'Remove' }))
    expect(deleted).not.toHaveBeenCalled()

    const asked = screen.getByRole('alertdialog')
    await user.click(within(asked).getByRole('button', { name: 'Remove' }))
    await waitFor(() => expect(deleted).toHaveBeenCalledWith('g1'))
  })

  /*
   * The Owner, 29 November 2026: "we have the form at the very end. Better
   * would be to have like a '+add guest' which would then open the form".
   */
  describe('adding somebody', () => {
    it('keeps the form shut until “+ Add guest” is pressed, and puts it above the list', async () => {
      await show()
      await screen.findByText('Pastor Gideon Clayton')
      expect(screen.queryByLabelText('Guest name')).not.toBeInTheDocument()
      await userEvent.click(screen.getByRole('button', { name: '+ Add guest' }))
      const form = screen.getByRole('form', { name: 'Add a guest' })
      expect(within(form).getByLabelText('Guest name')).toHaveFocus()
      // Above the list, not under it.
      expect(form.compareDocumentPosition(screen.getByText('Pastor Gideon Clayton')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      // The button it came from steps aside while the form is open.
      expect(screen.queryByRole('button', { name: '+ Add guest' })).not.toBeInTheDocument()
    })

    it('opens the card with the form when pressed while the card is shut', async () => {
      const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
      render(
        <QueryClientProvider client={client}>
          <GuestRollCard />
        </QueryClientProvider>,
      )
      const user = userEvent.setup()
      expect(await screen.findByRole('button', { name: /Guests/ })).toHaveAttribute('aria-expanded', 'false')
      await user.click(screen.getByRole('button', { name: '+ Add guest' }))
      expect(screen.getByRole('button', { name: /Guests/ })).toHaveAttribute('aria-expanded', 'true')
      expect(screen.getByLabelText('Guest name')).toBeVisible()
    })

    it('shuts again on Cancel, forgetting what was typed, and after somebody is added', async () => {
      const user = await show()
      await user.click(screen.getByRole('button', { name: '+ Add guest' }))
      await user.type(screen.getByLabelText('Guest name'), 'Xavier')
      await user.click(screen.getByRole('button', { name: 'Cancel' }))
      expect(screen.queryByLabelText('Guest name')).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: '+ Add guest' }))
      expect(screen.getByLabelText('Guest name')).toHaveValue('')
      await user.type(screen.getByLabelText('Guest name'), 'Xavier')
      await user.click(screen.getByRole('button', { name: 'Add' }))
      await waitFor(() => expect(added).toHaveBeenCalled())
      await waitFor(() => expect(screen.queryByLabelText('Guest name')).not.toBeInTheDocument())
    })

    it('says a name is already on the list inside the form', async () => {
      const user = await show()
      await user.click(screen.getByRole('button', { name: '+ Add guest' }))
      await user.type(screen.getByLabelText('Guest name'), 'gideon clayton')
      await user.click(screen.getByRole('button', { name: 'Add' }))
      expect(within(screen.getByRole('form', { name: 'Add a guest' })).getByRole('alert')).toHaveTextContent(/already on the list/)
    })
  })

  /*
   * The Owner, 29 November 2026: "Why can't i search names in guest list as
   * well?" The page's box looked through accounts only.
   */
  describe('finding somebody on it', () => {
    const three = () => [
      guest(),
      guest({ id: 'g2', name: 'Sam Thomas', title: 'Ps', note: null }),
      guest({ id: 'g3', name: 'Anna George', title: null, note: 'Guest musician', became_member: 'p1' }),
    ]

    it('has a box of its own once there are two, and narrows the list as you type', async () => {
      roll.mockReturnValue(three())
      const user = await show()
      await user.type(await screen.findByLabelText('Find a guest'), 'sam')
      expect(screen.getByText('Ps Sam Thomas')).toBeInTheDocument()
      expect(screen.queryByText('Pastor Gideon Clayton')).not.toBeInTheDocument()
      expect(screen.getByRole('status')).toHaveTextContent('1 guest found')
    })

    it('finds by the note, and somebody who has since joined', async () => {
      roll.mockReturnValue(three())
      const user = await show()
      await user.type(await screen.findByLabelText('Find a guest'), 'musician')
      expect(screen.getByText('Anna George')).toBeInTheDocument()
      expect(screen.queryByText('Ps Sam Thomas')).not.toBeInTheDocument()
    })

    it('says so when nobody matches', async () => {
      roll.mockReturnValue(three())
      const user = await show()
      await user.type(await screen.findByLabelText('Find a guest'), 'zebedee')
      expect(screen.getByRole('status')).toHaveTextContent('Nobody on the guest list matches “zebedee”. Try fewer letters.')
    })

    it('has no box for a list of one', async () => {
      await show()
      await screen.findByText('Pastor Gideon Clayton')
      expect(screen.queryByLabelText('Find a guest')).not.toBeInTheDocument()
    })

    it('opens itself on whoever the page’s own search finds here, and stays shut when it finds nobody', async () => {
      roll.mockReturnValue(three())
      await show('gideon')
      expect(await screen.findByText('Pastor Gideon Clayton')).toBeVisible()
      expect(screen.queryByText('Ps Sam Thomas')).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: /Guests/ })).toHaveTextContent('1 of 3')
    })

    it('stays shut for a search that finds nobody on it', async () => {
      roll.mockReturnValue(three())
      await show('zebedee')
      await waitFor(() => expect(screen.getByRole('button', { name: /Guests/ })).toHaveTextContent('0 of 3'))
      expect(screen.getByRole('button', { name: /Guests/ })).toHaveAttribute('aria-expanded', 'false')
    })
  })
})
