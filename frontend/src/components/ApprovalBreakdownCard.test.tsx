import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query'
import { ApprovalBreakdownCard } from './ApprovalBreakdownCard'
import { APPROVALS_KEY } from '../lib/approvals'
import { PERMISSIONS_KEY } from '../lib/usePermissions'

/* The Owner's breakdown (0431): who does each step, where they have it from, and who is emailed. */

const state = vi.hoisted(() => ({ owner: true, asked: [] as unknown[], answer: {} as unknown, error: null as unknown }))
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isSuperAdmin: state.owner, isAdmin: true }) }))
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    rpc: async (name: string, args: unknown) => {
      state.asked.push([name, args])
      return { data: state.answer, error: state.error }
    },
  },
}))

const right = (kind: string, people: string[], asked = true, source: string | null = null) => ({ kind, people, asked, source })
const heads = [{ team: 'Media', people: ['Hana Head'] }, { team: 'Kitchen', people: [] }, { team: 'Youth', people: [] }]
const claims = {
  heads,
  categories: [{ category: 'Food', kind: 'team', source: 'Food Team', people: [] }, { category: 'Food', kind: 'person', source: null, people: ['Fay Food'] }],
  approve: [right('team', ['Dariya T'], true, 'Church Office'), right('pastors', ['Paul P']), right('owner', ['Olu O'], false)],
  pay: [right('owner', ['Olu O']), right('admins', ['Ada A'])],
  listed: ['Olu O'],
}

function show(page: 'claims' | 'purchases') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const shown = render(
    <QueryClientProvider client={client}>
      <ApprovalBreakdownCard page={page} />
    </QueryClientProvider>,
  )
  return { ...shown, client, open: () => userEvent.setup().click(screen.getByRole('button', { name: /Who does what/ })) }
}
const said = (label: string) => screen.getByText(label, { selector: 'dt' }).nextElementSibling

describe('the breakdown', () => {
  beforeEach(() => Object.assign(state, { owner: true, asked: [], answer: claims, error: null }))

  it('is the Owner’s alone, and asks for nothing for anybody else', () => {
    state.owner = false
    expect(show('claims').container).toBeEmptyDOMElement()
    expect(state.asked).toEqual([])
  })

  it('asks when it is opened, and not before', async () => {
    const { open } = show('claims')
    expect(state.asked).toEqual([])
    await open()
    expect(state.asked).toEqual([['approval_breakdown', { p_page: 'claims' }]])
  })

  it('says who does each step of a claim, where from, and who is emailed', async () => {
    await show('claims').open()
    const steps = within(await screen.findByRole('list')).getAllByRole('listitem')
    expect(steps.map((s) => within(s).getByRole('heading').textContent)).toEqual(['1. Category approvers', '2. Team Head', '3. Final approvers', '4. Accounts'])
    expect(said('Food: Food Team')).toHaveTextContent('Nobody yet, so this does not hold a claim up.')
    expect(said('Food: By name')).toHaveTextContent('Fay Food')
    expect(said('No Head yet')).toHaveTextContent('Kitchen, Youth. Their claims go straight to the final approvers.')
    expect(said('Church Office')).toHaveTextContent('Dariya T')
    expect(said('May too, not emailed')).toHaveTextContent('Owner: Olu O')
    // Only the accounts have nobody named.
    expect(within(steps[3]).getByText(/^Nobody on a list/)).toBeInTheDocument()
    expect(within(steps[2]).queryByText(/^Nobody on a list/)).not.toBeInTheDocument()
    expect(said('Approved')).toHaveTextContent('Ada A, Olu O, and whoever raised it.')
    expect(said('Not approved')).toHaveTextContent('Whoever raised it.')
    expect(said('A Team Head is away')).toHaveTextContent('Dariya T, Paul P, to choose')
  })

  it('says it for a purchase request, each person once in the last email', async () => {
    state.answer = { heads, approve: [right('pastors', ['Paul P'])], buy: [right('team', [], true, 'Buyers'), right('owner', ['Olu O'])], office: [right('team', ['Paul P', 'Ann O'], true, 'Church Office')], pastors: ['Paul P'] }
    await show('purchases').open()
    expect(await screen.findByText('Buyers')).toBeInTheDocument()
    expect(said('Buyers')).toHaveTextContent('Nobody yet')
    expect(said('Bought')).toHaveTextContent('to Ann O, Olu O, Paul P. Also whoever asked for it')
  })

  it('says it is waiting for a signal, then loads by itself', async () => {
    onlineManager.setOnline(false)
    try {
      await show('claims').open()
      expect(screen.getByText(/there is no signal. It loads as soon as there is some/)).toBeInTheDocument()
    } finally {
      onlineManager.setOnline(true)
    }
    expect(await screen.findByText('Hana Head')).toBeInTheDocument()
  })

  it('says what went wrong, and is read again when a list is saved', async () => {
    state.error = { message: 'no', code: '42501' }
    const { open, client } = show('claims')
    await open()
    expect(await screen.findByText(/loading this|not allowed|permission|access/i)).toBeInTheDocument()
    state.error = null
    await client.invalidateQueries({ queryKey: PERMISSIONS_KEY })
    expect(await screen.findByText('Hana Head')).toBeInTheDocument()
    expect(APPROVALS_KEY.slice(0, PERMISSIONS_KEY.length)).toEqual(PERMISSIONS_KEY)
  })
})
