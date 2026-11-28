import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import type { MySession } from '../lib/mySessions'

const state = vi.hoisted(() => ({ sessions: [] as unknown[], planner: true }))

vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ session: { user: { id: 'me' } } }) }))
vi.mock('../lib/appSettings', () => ({ useAppSettings: () => ({ timezone: 'Europe/London' }) }))
vi.mock('../lib/usePageAccess', () => ({ usePageAccess: () => ({ canOpen: (path: string) => path === '/service-planner' && state.planner, settled: true }) }))
vi.mock('../lib/monthGrid', async (original) => ({ ...(await original<typeof import('../lib/monthGrid')>()), todayIso: () => '2026-11-28' }))
vi.mock('../lib/mySessions', async (original) => ({
  ...(await original<typeof import('../lib/mySessions')>()),
  fetchMySessions: () => Promise.resolve(state.sessions),
}))

import { MySessionsCard } from './MySessionsCard'

const sunday = { id: 'v1', date: '2026-11-29', service_type: 'English Service' }
const session = (over: Partial<MySession> = {}): MySession => ({
  assignee_id: 'a1',
  part: 'lead',
  session_id: 's1',
  session_name: 'Worship',
  starts_at: '2026-11-29T10:30:00Z',
  minutes: 30,
  note: null,
  my_note: null,
  service: sunday,
  with: [],
  ...over,
})

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <MySessionsCard />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  state.sessions = [session()]
  state.planner = true
})

describe('your sessions, on the Dashboard', () => {
  it('says what somebody is down for: the service, the session, when and how long', async () => {
    show()
    const card = await screen.findByRole('region', { name: 'Your sessions' })
    expect(within(card).getByRole('heading', { level: 2, name: 'Your session' })).toBeInTheDocument()
    expect(card).toHaveTextContent('You are on the running order. This is what you are down for.')
    const day = within(card).getByRole('listitem', { name: 'Tomorrow, English Service' })
    expect(day).toHaveTextContent('Tomorrow · English Service')
    expect(day).toHaveTextContent('Worship')
    expect(day).toHaveTextContent('10:30')
    expect(day).toHaveTextContent('30 min')
    expect(within(day).getByRole('link', { name: 'Running order' })).toHaveAttribute('href', '/service-planner/v1')
  })

  it('shows the note written for them, and says who else can read it', async () => {
    state.sessions = [session({ my_note: 'Start with the new song, then the offering.' })]
    show()
    const note = await screen.findByRole('note', { name: 'A note for you about Worship' })
    expect(note).toHaveTextContent('For you')
    expect(note).toHaveTextContent('Start with the new song, then the offering.')
    expect(note).toHaveTextContent('Only you and whoever plans the service can see this.')
  })

  it('shows no note box where none was written: it is optional', async () => {
    show()
    await screen.findByRole('region', { name: 'Your sessions' })
    expect(screen.queryByRole('note')).toBeNull()
  })

  it('shows the session’s own note too, apart from theirs', async () => {
    state.sessions = [session({ note: 'Communion follows.', my_note: 'Keep it to three songs.' })]
    show()
    const card = await screen.findByRole('region', { name: 'Your sessions' })
    expect(card).toHaveTextContent('Note Communion follows.')
    expect(within(card).getByRole('note')).not.toHaveTextContent('Communion follows.')
  })

  it('says when they are standing in or translating, and whose session it is', async () => {
    state.sessions = [
      session({ part: 'substitute', with: [{ name: 'Grace Mensah', part: 'lead' }] }),
      session({ assignee_id: 'a2', session_id: 's2', session_name: 'Sermon', starts_at: '2026-11-29T11:00:00Z', minutes: 40, part: 'translator', with: [{ name: 'Visiting Speaker', part: 'lead' }] }),
    ]
    show()
    const card = await screen.findByRole('region', { name: 'Your sessions' })
    expect(within(card).getByRole('heading', { level: 2, name: 'Your sessions' })).toBeInTheDocument()
    expect(card).toHaveTextContent('Standing in')
    expect(card).toHaveTextContent('Grace Mensah is taking it')
    expect(card).toHaveTextContent('Translating')
    expect(card).toHaveTextContent('Visiting Speaker is taking it')
  })

  it('files a later service under its own day', async () => {
    state.sessions = [session(), session({ assignee_id: 'a3', session_id: 's3', session_name: 'Sermon', starts_at: '2026-12-06T11:00:00Z', service: { id: 'v2', date: '2026-12-06', service_type: 'Malayalam Service' } })]
    show()
    const card = await screen.findByRole('region', { name: 'Your sessions' })
    const days = within(card).getAllByRole('listitem').filter((li) => li.getAttribute('aria-label'))
    expect(days.map((d) => d.getAttribute('aria-label'))).toEqual(['Tomorrow, English Service', expect.stringMatching(/Malayalam Service$/)])
  })

  it('has no link to the running order for somebody the planner is closed to', async () => {
    state.planner = false
    show()
    const card = await screen.findByRole('region', { name: 'Your sessions' })
    expect(within(card).queryByRole('link', { name: 'Running order' })).toBeNull()
  })

  it('is not drawn for somebody on no session', async () => {
    state.sessions = []
    show()
    await new Promise((r) => setTimeout(r, 30))
    expect(screen.queryByRole('region', { name: 'Your sessions' })).toBeNull()
  })
})
