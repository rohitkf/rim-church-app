import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { FinalApprover } from '../lib/finalApprovers'

/*
 * Naming people to give the final approval, on the Teams page (0410).
 * Each tick saves as it is pressed, through the database's own function;
 * the last part somebody signs cannot be unticked, only the person removed.
 */
const api = vi.hoisted(() => ({
  list: [] as FinalApprover[],
  save: vi.fn((_id: string, _rights: unknown) => Promise.resolve()),
  remove: vi.fn((_id: string) => Promise.resolve()),
  found: [] as { id: string; first_name: string; last_name: string; avatar_url: null }[],
}))

vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ session: { user: { id: 'me' } } }) }))
vi.mock('../lib/finalApprovers', async (orig) => ({
  ...(await orig<typeof import('../lib/finalApprovers')>()),
  fetchFinalApprovers: () => Promise.resolve(api.list),
  saveFinalApprover: api.save,
  removeFinalApprover: api.remove,
}))
vi.mock('../lib/family', () => ({ findPeople: () => Promise.resolve(api.found) }))
vi.mock('../lib/toast', () => ({ showToast: vi.fn() }))

import { FinalApproversCard } from './FinalApproversCard'
import { showToast } from '../lib/toast'

const grace: FinalApprover = {
  user_id: 'grace',
  signs_pre: false,
  signs_during: false,
  signs_post: true,
  may_undo: false,
  profile: { first_name: 'Grace', last_name: 'Mensah' },
}
const ben: FinalApprover = { ...grace, user_id: 'ben', signs_pre: true, may_undo: true, profile: { first_name: 'Ben', last_name: 'Thomas' } }

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <FinalApproversCard />
    </QueryClientProvider>,
  )
}
/** A person's row, with their options unfolded: they arrive folded, names only. */
const row = async (name: string) => {
  const button = await screen.findByRole('button', { name })
  if (button.getAttribute('aria-expanded') !== 'true') await userEvent.click(button)
  return button.closest('li')!
}

beforeEach(() => {
  api.list = [grace, ben]
  api.found = []
  api.save.mockClear()
  api.remove.mockClear()
  vi.mocked(showToast).mockClear()
})

describe('people named to give the final approval', () => {
  it('shows names only until one is opened', async () => {
    show()
    const name = await screen.findByRole('button', { name: 'Grace Mensah' })
    expect(name).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('button', { name: 'Ben Thomas' })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
    expect(screen.queryByRole('button', { name: /^Remove/ })).not.toBeInTheDocument()

    await userEvent.click(name)
    expect(within(name.closest('li')!).getAllByRole('checkbox')).toHaveLength(4)
    // Only the one pressed: the other stays folded.
    expect(screen.getAllByRole('checkbox')).toHaveLength(4)
    await userEvent.click(name)
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0)
  })

  it('lists each person with what they may do', async () => {
    show()
    const g = await row('Grace Mensah')
    const ticked = (li: HTMLElement) =>
      within(li).getAllByRole('checkbox').filter((c) => (c as HTMLInputElement).checked).map((c) => c.closest('label')!.textContent)
    expect(ticked(g)).toEqual(['After the service'])
    expect(ticked(await row('Ben Thomas'))).toEqual(['Before the service', 'After the service', 'May undo an approval'])
  })

  it('saves a tick as it is pressed', async () => {
    show()
    const g = await row('Grace Mensah')
    await userEvent.click(within(g).getByRole('checkbox', { name: 'May undo an approval' }))
    expect(api.save).toHaveBeenCalledWith('grace', { signs_pre: false, signs_during: false, signs_post: true, may_undo: true })
    api.save.mockClear()
    await userEvent.click(within(g).getByRole('checkbox', { name: 'During the service' }))
    expect(api.save).toHaveBeenCalledWith('grace', { signs_pre: false, signs_during: true, signs_post: true, may_undo: false })
  })

  it('keeps the last part ticked: somebody named signs something', async () => {
    show()
    const g = await row('Grace Mensah')
    expect(within(g).getByRole('checkbox', { name: 'After the service' })).toBeDisabled()
    // With two parts, either can go.
    const b = await row('Ben Thomas')
    expect(within(b).getByRole('checkbox', { name: 'After the service' })).toBeEnabled()
  })

  it('takes somebody off', async () => {
    show()
    await row('Grace Mensah')
    await userEvent.click(screen.getByRole('button', { name: 'Remove Grace Mensah' }))
    expect(api.remove).toHaveBeenCalledWith('grace')
    await waitFor(() => expect(showToast).toHaveBeenCalledWith('Grace Mensah no longer gives the final approval'))
  })

  it('names somebody new for the after-service part, and nobody twice', async () => {
    api.found = [
      { id: 'rose', first_name: 'Rose', last_name: 'Kurian', avatar_url: null },
      { id: 'grace', first_name: 'Grace', last_name: 'Mensah', avatar_url: null },
    ]
    show()
    await screen.findByRole('button', { name: 'Grace Mensah' })
    const box = screen.getByRole('textbox', { name: 'Add a person who can give the final approval' })
    await userEvent.type(box, 'ro')
    await userEvent.click(await screen.findByRole('button', { name: /Rose Kurian/ }))
    expect(api.save).toHaveBeenCalledWith('rose', { signs_pre: false, signs_during: false, signs_post: true, may_undo: false })
    await waitFor(() => expect(showToast).toHaveBeenCalledWith('Rose Kurian can now give the final approval'))
    // The box empties after a pick.
    expect(screen.getByRole('textbox', { name: 'Add a person who can give the final approval' })).toHaveValue('')

    api.save.mockClear()
    await userEvent.type(screen.getByRole('textbox', { name: 'Add a person who can give the final approval' }), 'gr')
    await userEvent.click(await screen.findByRole('button', { name: /Grace Mensah.*On the app/ }))
    expect(api.save).not.toHaveBeenCalled()
    expect(showToast).toHaveBeenCalledWith('Grace Mensah is already named')
  })

  it('says so when nobody is named', async () => {
    api.list = []
    show()
    expect(await screen.findByText('Nobody is named yet. The team above signs alone.')).toBeInTheDocument()
  })
})
