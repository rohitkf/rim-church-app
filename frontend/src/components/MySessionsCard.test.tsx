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
  my_note_from: null,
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

describe('your sessions, at the top of the Dashboard', () => {
  it('says it as a sentence would: you are leading this, on this day, at this time, in this service', async () => {
    show()
    const card = await screen.findByRole('region', { name: 'Your sessions' })
    expect(within(card).getByRole('heading', { level: 2, name: 'Your session' })).toBeInTheDocument()
    const row = within(card).getByRole('listitem', { name: 'You are leading Worship' })
    expect(row.textContent).toMatch(/^You are leadingWorship10:30Tomorrow · English Service · 30 min/)
    expect(within(row).getByRole('heading', { level: 3, name: 'Worship' })).toBeInTheDocument()
    expect(within(row).getByRole('link', { name: 'Open the running order' })).toHaveAttribute('href', '/service-planner/v1')
  })

  it('shows what they should do, with its lines kept, and says who else can read it', async () => {
    state.sessions = [session({ my_note: 'Three songs:\n1. The new one\n2. Offering song\n\nHand over to the Pastor.' })]
    show()
    const box = await screen.findByRole('note', { name: 'What to do in Worship' })
    expect(box).toHaveTextContent('What to do')
    const words = within(box).getByText(/Three songs:/)
    expect(words.textContent).toBe('Three songs:\n1. The new one\n2. Offering song\n\nHand over to the Pastor.')
    expect(words.className).toContain('whitespace-pre-line')
    expect(box).toHaveTextContent('Only you and whoever plans the service can see this.')
  })

  it('shows what the service’s template says to do, and says it is for whoever takes the session (0341)', async () => {
    state.sessions = [session({ my_note: 'Three songs, then hand over to the MC.', my_note_from: 'template' })]
    show()
    const box = await screen.findByRole('note', { name: 'What to do in Worship' })
    expect(box).toHaveTextContent('Three songs, then hand over to the MC.')
    expect(box).toHaveTextContent('For whoever takes this session, from the service’s template.')
    expect(box).not.toHaveTextContent('Only you')
  })

  it('shows no box where nothing was written: it is optional', async () => {
    show()
    await screen.findByRole('region', { name: 'Your sessions' })
    expect(screen.queryByRole('note')).toBeNull()
  })

  it('shows the session’s own note too, said to be everybody’s, apart from theirs', async () => {
    state.sessions = [session({ note: 'Communion follows.', my_note: 'Keep it to three songs.' })]
    show()
    const card = await screen.findByRole('region', { name: 'Your sessions' })
    expect(card).toHaveTextContent('Note for everyone Communion follows.')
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
    expect(within(card).getByRole('listitem', { name: 'You are standing in Worship' })).toHaveTextContent('Grace Mensah is taking it')
    expect(within(card).getByRole('listitem', { name: 'You are translating Sermon' })).toHaveTextContent('Visiting Speaker is taking it')
  })

  it('lists them in the order they come, each with its own day', async () => {
    state.sessions = [
      session({ assignee_id: 'a3', session_id: 's3', session_name: 'Sermon', starts_at: '2026-12-06T11:00:00Z', service: { id: 'v2', date: '2026-12-06', service_type: 'Malayalam Service' } }),
      session(),
    ]
    show()
    const card = await screen.findByRole('region', { name: 'Your sessions' })
    const rows = within(card).getAllByRole('listitem')
    expect(rows.map((r) => r.getAttribute('aria-label'))).toEqual(['You are leading Worship', 'You are leading Sermon'])
    expect(rows[1]).toHaveTextContent('Malayalam Service')
  })

  it('has no link to the running order for somebody the planner is closed to', async () => {
    state.planner = false
    show()
    const card = await screen.findByRole('region', { name: 'Your sessions' })
    expect(within(card).queryByRole('link', { name: 'Open the running order' })).toBeNull()
  })

  it('asks nothing about teams: whoever is signed in and on a session is shown it', async () => {
    // The card reads the session and the planner's page rule, and no team: nothing here is mocked for one.
    show()
    expect(await screen.findByRole('listitem', { name: 'You are leading Worship' })).toBeInTheDocument()
  })

  it('is not drawn for somebody on no session', async () => {
    state.sessions = []
    show()
    await new Promise((r) => setTimeout(r, 30))
    expect(screen.queryByRole('region', { name: 'Your sessions' })).toBeNull()
  })
})
