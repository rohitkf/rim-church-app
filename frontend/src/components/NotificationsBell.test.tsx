import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { NotificationsBell } from './NotificationsBell'

const ROWS = [
  {
    id: 'n1',
    user_id: 'u1',
    type: 'message',
    reference_id: null,
    read_boolean: false,
    created_at: new Date().toISOString(),
  },
  {
    id: 'n2',
    user_id: 'u1',
    type: 'team_join_approved',
    reference_id: 'dept-7',
    read_boolean: true,
    created_at: new Date().toISOString(),
  },
]

const updated = vi.fn()

/** The live channel the bell opened, and the handler it gave. */
const live = vi.hoisted(() => ({
  topic: '',
  config: undefined as unknown,
  event: '',
  fire: (_message: { payload?: unknown }) => {},
}))
const shown = vi.hoisted(() => vi.fn())
/** What the read of the list answers, and what they want on their phone (null: never chosen). */
const read = vi.hoisted(() => ({
  answer: (() => null) as unknown as () => Promise<{ data: unknown; error: unknown }>,
  wants: null as { board: boolean; team_chat: boolean } | null,
}))
read.answer = () => Promise.resolve({ data: ROWS, error: null })
vi.mock('../lib/push', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/push')>()),
  showLocalNotification: (...args: unknown[]) => shown(...args),
}))

vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ session: { user: { id: 'u1' } } }) }))

vi.mock('../lib/supabaseClient', () => {
  const chain = {
    select: () => chain,
    eq: () => chain,
    order: () => chain,
    limit: () => read.answer(),
    maybeSingle: () => Promise.resolve({ data: read.wants, error: null }),
  }
  return {
    supabase: {
      from: () => ({
        ...chain,
        update: (patch: unknown) => ({
          eq: (col: string, value: string) => {
            updated(patch, col, value)
            return { eq: () => Promise.resolve({ error: null }), then: undefined, error: null }
          },
        }),
      }),
      channel: (topic: string, options?: { config?: unknown }) => {
        live.topic = topic
        live.config = options?.config
        return {
          on: (_type: string, filter: { event: string }, handler: (message: { payload?: unknown }) => void) => {
            live.event = filter.event
            live.fire = handler
            return { subscribe: () => ({}) }
          },
        }
      },
      removeChannel: () => {},
    },
  }
})

function Where() {
  return <span data-testid="where">{useLocation().pathname}</span>
}

function renderBell() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/']}>
        <NotificationsBell />
        <Where />
        <Routes>
          <Route path="*" element={null} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

describe('the notifications bell', () => {
  afterEach(() => {
    read.answer = () => Promise.resolve({ data: ROWS, error: null })
    read.wants = null
    shown.mockClear()
  })

  it('says it is still loading, and that it could not load, rather than that there are none', async () => {
    let fail = (_e: unknown) => {}
    read.answer = () => new Promise((_, reject) => (fail = reject))
    const user = renderBell()
    await user.click(screen.getByRole('button', { name: 'Notifications' }))
    expect(screen.getByText('Loading your notifications…')).toBeInTheDocument()
    fail(new Error('no signal'))
    expect(await screen.findByText(/could not be loaded/)).toBeInTheDocument()
    expect(screen.queryByText('No notifications yet.')).not.toBeInTheDocument()
  })

  it('opens each notification on the page it came from', async () => {
    const user = renderBell()
    await user.click(screen.getByRole('button', { name: 'Notifications' }))

    await user.click(await screen.findByRole('link', { name: /New message board post/ }))
    expect(screen.getByTestId('where')).toHaveTextContent('/messages')
  })

  it('deep-links to the team when the notification names one', async () => {
    const user = renderBell()
    await user.click(screen.getByRole('button', { name: 'Notifications' }))

    await user.click(await screen.findByRole('link', { name: /You have been added to a team/ }))
    expect(screen.getByTestId('where')).toHaveTextContent('/departments/dept-7')
  })

  it('marks the one you opened as read, and closes the panel behind you', async () => {
    updated.mockClear()
    const user = renderBell()
    await user.click(screen.getByRole('button', { name: 'Notifications' }))
    await user.click(await screen.findByRole('link', { name: /New message board post/ }))

    expect(updated).toHaveBeenCalledWith({ read_boolean: true }, 'id', 'n1')
    expect(screen.queryByRole('link', { name: /New message board post/ })).not.toBeInTheDocument()
  })

  // 0202: a new notification arrives on its owner's private topic, with
  // the row, so the bell can say it when the app is in the background.
  describe('a new notification', () => {
    const setVisibility = (state: 'visible' | 'hidden') =>
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state })

    it('is heard on its owner’s private topic', () => {
      renderBell()
      expect(live).toMatchObject({ topic: 'notifications:u1', config: { private: true }, event: 'inserted' })
    })

    it('is shown by the system while the app is out of sight', async () => {
      renderBell()
      setVisibility('hidden')
      live.fire({ payload: { type: 'message', reference_id: null, body: 'Rehearsal at 7' } })
      await waitFor(() => expect(shown).toHaveBeenCalledWith('message', null, 'Rehearsal at 7'))
      setVisibility('visible')
    })

    it('is left out when they switched that kind off, and only that kind', async () => {
      read.wants = { board: false, team_chat: true }
      renderBell()
      setVisibility('hidden')
      live.fire({ payload: { type: 'message', reference_id: null, body: 'Rehearsal at 7' } })
      live.fire({ payload: { type: 'team_chat', reference_id: 't1', body: 'Cables?' } })
      live.fire({ payload: { type: 'team_alert', reference_id: 'm1', body: 'Now' } })
      await waitFor(() => expect(shown).toHaveBeenCalledTimes(2))
      expect(shown.mock.calls.map((c) => c[0]).sort()).toEqual(['team_alert', 'team_chat'])
      setVisibility('visible')
    })

    it('is left to the bell while somebody is looking', () => {
      shown.mockClear()
      renderBell()
      setVisibility('visible')
      live.fire({ payload: { type: 'message', reference_id: null, body: 'Rehearsal at 7' } })
      expect(shown).not.toHaveBeenCalled()
    })
  })
})
