import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query'
import { AdminResetCard } from './AdminResetCard'

const who = vi.hoisted(() => ({ owner: false, refused: [] as string[], rpc: vi.fn() }))
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isSuperAdmin: who.owner }) }))
vi.mock('../lib/usePermissions', () => ({ usePermissions: () => ({ can: (cap: string) => !who.refused.includes(cap) }) }))
vi.mock('../lib/supabaseClient', () => ({ supabase: { rpc: who.rpc } }))

beforeEach(() => {
  who.owner = false
  who.refused = []
  who.rpc.mockReset().mockResolvedValue({ error: null })
  onlineManager.setOnline(true)
})

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AdminResetCard />
    </QueryClientProvider>,
  )

const clearEverything = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('button', { name: 'Clear everything' }))
  await user.type(screen.getByRole('textbox'), 'RESET')
  await user.click(screen.getByRole('button', { name: 'Yes, clear everything' }))
}

describe('Settings › Erase Data', () => {
  it('names what stays, and whose accounts, before and after', async () => {
    const user = userEvent.setup()
    show()
    expect(screen.getByText(/Expense claims, giving records, registrations.* stay, and so do your own account and the Owner’s/)).toBeInTheDocument()
    await clearEverything(user)
    const done = await screen.findByRole('status')
    expect(done).toHaveTextContent(/Expense claims, giving records.* are still here/)
    expect(done).toHaveTextContent(/your own account and the Owner’s\.$/)
  })

  it('says one account to the Owner, whose own is the Owner’s', () => {
    who.owner = true
    show()
    expect(screen.getByText(/and so does your own account\. /)).toBeInTheDocument()
  })

  it('says beforehand that it will be refused to somebody who may not take Admin away', () => {
    who.refused = ['people.unadmin']
    show()
    expect(screen.getByText(/refused while anybody else is an Admin/)).toBeInTheDocument()
  })

  it('is tried at once with no signal, and never left waiting to go ahead later', async () => {
    who.rpc.mockResolvedValue({ error: { message: 'Failed to fetch' } })
    onlineManager.setOnline(false)
    show()
    await clearEverything(userEvent.setup())
    await waitFor(() => expect(who.rpc).toHaveBeenCalledTimes(1))
    expect(await screen.findByRole('button', { name: 'Yes, clear everything' })).toBeEnabled()
  })
})
