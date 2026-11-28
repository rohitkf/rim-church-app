import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { ServiceTemplatesPage } from './ServiceTemplatesPage'
import { chooseOption } from '../test/select'

const db = vi.hoisted(() => ({
  rpc: [] as { fn: string; args: Record<string, unknown> }[],
  upcoming: 6,
  result: { id: 't1', updated: 5, kept: 1, untouched: 0 } as { id: string; updated: number; kept: number; untouched: number; told?: number },
  descriptions: [] as { session_key: string; note: string }[],
}))

vi.mock('../lib/usePermissions', () => ({ usePermissions: () => ({ can: () => true }) }))
vi.mock('../lib/usePageAccess', () => ({ usePageAccess: () => ({ settled: true, canOpen: () => true }) }))
vi.mock('../lib/useErrorText', () => ({ useErrorText: () => (_: unknown, fallback: string) => fallback }))
vi.mock('../lib/queries', () => ({
  fetchServiceTemplates: () =>
    Promise.resolve([{ id: 't1', name: 'Malayalam Service', start_time: '11:30:00', created_at: 'x' }]),
  fetchTemplateSessions: () =>
    Promise.resolve([
      { id: 's1', template_id: 't1', order_index: 1, session_name: 'Worship', duration_minutes: 25 },
      { id: 's2', template_id: 't1', order_index: 2, session_name: 'Conclusion | Live Ens', duration_minutes: 2 },
    ]),
}))
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    from: (table: string) => ({
      select: () => {
        const chain = {
          eq: () =>
            Promise.resolve({
              data: table === 'service_series' ? [{ id: 'ser1' }] : table === 'service_template_descriptions' ? db.descriptions : [],
              error: null,
            }),
          in: () => chain,
          gte: () => Promise.resolve({ count: db.upcoming, error: null }),
        }
        return chain
      },
    }),
    rpc: (fn: string, args: Record<string, unknown>) => {
      db.rpc.push({ fn, args })
      return Promise.resolve({ data: db.result, error: null })
    },
  },
}))

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createMemoryRouter([{ path: '/', element: <ServiceTemplatesPage /> }])
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

beforeEach(() => {
  db.rpc = []
  db.upcoming = 6
  db.result = { id: 't1', updated: 5, kept: 1, untouched: 0 }
  db.descriptions = []
})

describe('editing a template reaches the services it made (0222)', () => {
  it('offers what to do with the upcoming services, keeping hand changes unless told otherwise', async () => {
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    expect(await screen.findByText(/6 upcoming services were made from this template/)).toBeInTheDocument()
    const fix = screen.getByDisplayValue('Conclusion | Live Ens')
    await user.clear(fix)
    await user.type(fix, 'Conclusion | Live End')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(db.rpc).toHaveLength(1))
    expect(db.rpc[0]).toEqual({
      fn: 'save_service_template_described',
      args: {
        p_id: 't1',
        p_name: 'Malayalam Service',
        p_start: '11:30',
        p_sessions: [
          { session_name: 'Worship', duration_minutes: 25, description: '' },
          { session_name: 'Conclusion | Live End', duration_minutes: 2, description: '' },
        ],
        p_upcoming: 'keep',
      },
    })
    expect(await screen.findByRole('status')).toHaveTextContent('5 upcoming services updated. One kept its own changes')
  })

  it('can make every upcoming service match exactly', async () => {
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await chooseOption(user, await screen.findByLabelText('What saving does to the upcoming services'), 'Update them all to match exactly')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(db.rpc[0]?.args.p_upcoming).toBe('all'))
  })

  it('asks nothing when no repeat has made a service from it', async () => {
    db.upcoming = 0
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await screen.findByDisplayValue('Worship')
    expect(screen.queryByLabelText('What saving does to the upcoming services')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(db.rpc[0]?.args.p_upcoming).toBe('none'))
  })
})

describe('a template says what to do in a session (0341)', () => {
  it('has a box under a session, opened when asked for, and saves it tidied with the template', async () => {
    db.upcoming = 0
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await screen.findByDisplayValue('Worship')
    expect(screen.getByText(/whoever is put on it reads that on their Dashboard, in every service made from this template/)).toBeInTheDocument()
    // Nothing to fill in until it is asked for: a description is optional.
    expect(screen.queryByRole('textbox', { name: 'What to do in session 1' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Say what to do in session 1' }))
    const box = screen.getByRole('textbox', { name: 'What to do in session 1' })
    expect(box).toHaveAttribute('maxlength', '2000')
    await user.type(box, 'Three songs:{Enter}1. The new one   {Enter}{Enter}{Enter}{Enter}Hand over to the MC.  ')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(db.rpc).toHaveLength(1))
    expect(db.rpc[0].fn).toBe('save_service_template_described')
    expect(db.rpc[0].args.p_sessions).toEqual([
      { session_name: 'Worship', duration_minutes: 25, description: 'Three songs:\n1. The new one\n\nHand over to the MC.' },
      { session_name: 'Conclusion | Live Ens', duration_minutes: 2, description: '' },
    ])
  })

  it('shows what a template already says, found by the session’s name whatever its capitals', async () => {
    db.upcoming = 0
    db.descriptions = [{ session_key: 'worship', note: 'Three songs.\nHand over to the MC.' }]
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    expect(await screen.findByRole('textbox', { name: 'What to do in session 1' })).toHaveValue('Three songs.\nHand over to the MC.')
    expect(screen.queryByRole('textbox', { name: 'What to do in session 2' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Say what to do in session 2' })).toBeInTheDocument()
  })

  it('takes one out when its box is emptied', async () => {
    db.upcoming = 0
    db.descriptions = [{ session_key: 'worship', note: 'Three songs.' }]
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await user.clear(await screen.findByRole('textbox', { name: 'What to do in session 1' }))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(db.rpc).toHaveLength(1))
    expect((db.rpc[0].args.p_sessions as { description: string }[])[0].description).toBe('')
  })

  it('says how many people already on those sessions were told', async () => {
    db.upcoming = 0
    db.result = { id: 't1', updated: 0, kept: 0, untouched: 0, told: 3 }
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    await user.click(await screen.findByRole('button', { name: 'Say what to do in session 1' }))
    await user.type(screen.getByRole('textbox', { name: 'What to do in session 1' }), 'Three songs.')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByRole('status')).toHaveTextContent('3 people already on those sessions were told there is something new to read.')
  })
})
