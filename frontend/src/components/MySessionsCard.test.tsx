import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import type { MySession } from '../lib/mySessions'

const state = vi.hoisted(() => ({
  sessions: [] as unknown[],
  // The sessions the team they are on the rota of is in (0376).
  team: [] as unknown[],
  planner: true,
  colour: 'blue',
  show: { whatToDo: true, note: true, others: true, length: true, link: true } as Record<string, boolean>,
}))

vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ session: { user: { id: 'me' } } }) }))
vi.mock('../lib/appSettings', () => ({
  useAppSettings: () => ({ timezone: 'Europe/London' }),
  useDisplay: () => ({ sessions: { colour: state.colour, show: state.show } }),
}))
vi.mock('../lib/usePageAccess', () => ({ usePageAccess: () => ({ canOpen: (path: string) => path === '/service-planner' && state.planner, settled: true }) }))
vi.mock('../lib/monthGrid', async (original) => ({ ...(await original<typeof import('../lib/monthGrid')>()), todayIso: () => '2026-11-28' }))
vi.mock('../lib/mySessions', async (original) => ({
  ...(await original<typeof import('../lib/mySessions')>()),
  fetchMySessions: () => Promise.resolve(state.sessions),
}))

vi.mock('../lib/sessionFollow', async (original) => ({
  ...(await original<typeof import('../lib/sessionFollow')>()),
  fetchMyTeamSessions: () => Promise.resolve(state.team),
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
  state.team = []
  state.planner = true
  state.colour = 'blue'
  state.show = { whatToDo: true, note: true, others: true, length: true, link: true }
})

describe('your sessions, at the top of the Dashboard', () => {
  it('says the service once, its day and its name, and under it: you are leading this, at this time', async () => {
    show()
    const card = await screen.findByRole('region', { name: 'Your sessions' })
    expect(within(card).getByRole('heading', { level: 2, name: 'Your session' })).toBeInTheDocument()
    const service = within(card).getByRole('region', { name: 'English Service, Tomorrow' })
    expect(within(service).getByRole('heading', { level: 3, name: 'English Service' })).toBeInTheDocument()
    // One session of it: the day, and no count.
    expect(service.textContent).toMatch(/^TomorrowEnglish Service/)
    const row = within(service).getByRole('listitem', { name: 'You are leading Worship' })
    expect(row.textContent).toMatch(/^You are leadingWorship10:3030 min/)
    expect(within(service).getByRole('link', { name: 'Open the running order of English Service, Tomorrow' })).toHaveAttribute('href', '/service-planner/v1')
  })

  it('groups several sessions of one service under it: the day and the service are not said again on each', async () => {
    state.sessions = [
      session({ assignee_id: 'a2', session_id: 's2', session_name: 'Closing song', starts_at: '2026-11-29T11:40:00Z', minutes: 5 }),
      session(),
      session({ assignee_id: 'a3', session_id: 's3', session_name: 'Sermon', starts_at: '2026-11-29T11:00:00Z', minutes: 40, part: 'translator' }),
    ]
    show()
    const card = await screen.findByRole('region', { name: 'Your sessions' })
    const services = within(card).getAllByRole('region')
    expect(services).toHaveLength(1)
    expect(services[0]).toHaveTextContent('Tomorrow · 3 sessions')
    expect(within(services[0]).getAllByText('English Service')).toHaveLength(1)
    expect(within(services[0]).getAllByText(/Tomorrow/)).toHaveLength(1)
    // In the order they come, whatever order they were handed in.
    expect(within(services[0]).getAllByRole('listitem').map((r) => r.getAttribute('aria-label'))).toEqual([
      'You are leading Worship',
      'You are translating Sermon',
      'You are leading Closing song',
    ])
    expect(within(services[0]).getAllByRole('link')).toHaveLength(1)
  })

  it('gives two services on one day a block each, so one is told from the other', async () => {
    state.sessions = [
      session({ assignee_id: 'a4', session_id: 's4', session_name: 'Worship', starts_at: '2026-11-29T13:30:00Z', service: { id: 'v2', date: '2026-11-29', service_type: 'Malayalam Service' } }),
      session(),
      session({ assignee_id: 'a5', session_id: 's5', session_name: 'Announcements', starts_at: '2026-11-29T11:40:00Z', minutes: 5 }),
    ]
    show()
    const card = await screen.findByRole('region', { name: 'Your sessions' })
    expect(within(card).getAllByRole('region').map((r) => r.getAttribute('aria-label'))).toEqual(['English Service, Tomorrow', 'Malayalam Service, Tomorrow'])
    const english = within(card).getByRole('region', { name: 'English Service, Tomorrow' })
    const malayalam = within(card).getByRole('region', { name: 'Malayalam Service, Tomorrow' })
    expect(within(english).getAllByRole('listitem')).toHaveLength(2)
    expect(english).toHaveTextContent('Tomorrow · 2 sessions')
    expect(within(malayalam).getAllByRole('listitem')).toHaveLength(1)
    expect(within(malayalam).getByRole('link')).toHaveAttribute('href', '/service-planner/v2')
  })

  it('wears the colour the church chose, behind the card and behind each service’s heading', async () => {
    state.colour = 'teal'
    show()
    const card = await screen.findByRole('region', { name: 'Your sessions' })
    expect(card.firstElementChild?.className).toContain('[--tile-accent:var(--color-accent-teal)]')
    expect(within(card).getByRole('heading', { level: 3 }).parentElement!.className).toContain('var(--tile-accent)')
  })

  it('is the plain tile when the church chose no colour', async () => {
    state.colour = 'plain'
    show()
    const card = await screen.findByRole('region', { name: 'Your sessions' })
    expect(card.firstElementChild?.className).not.toContain('--tile-accent:')
    expect(card.firstElementChild?.className).toContain('bg-surface-lowest')
    expect(within(card).getByRole('heading', { level: 3 }).parentElement!.className).toContain('bg-surface-container')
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
    const said = within(card).getByRole('note', { name: 'Note on Worship' })
    expect(said).toHaveTextContent('Note · for everyone on the running order')
    expect(said).toHaveTextContent('Communion follows.')
    expect(within(card).getByRole('note', { name: 'What to do in Worship' })).not.toHaveTextContent('Communion follows.')
  })

  it('keeps the note’s lines', async () => {
    state.sessions = [session({ note: 'Communion follows.\nElements on the table by 10:40.' })]
    show()
    const words = within(await screen.findByRole('note', { name: 'Note on Worship' })).getByText(/Communion follows/)
    expect(words.textContent).toBe('Communion follows.\nElements on the table by 10:40.')
    expect(words.className).toContain('whitespace-pre-line')
  })

  it('leaves off whatever the church switched off, and nothing else', async () => {
    state.sessions = [session({ note: 'Communion follows.', my_note: 'Three songs.', with: [{ name: 'Grace Mensah', part: 'substitute' }] })]
    state.show = { whatToDo: false, note: false, others: false, length: false, link: false }
    show()
    const card = await screen.findByRole('region', { name: 'Your sessions' })
    expect(within(card).queryByRole('note')).toBeNull()
    expect(card).not.toHaveTextContent('Grace Mensah')
    expect(card).not.toHaveTextContent('30 min')
    expect(within(card).queryByRole('link')).toBeNull()
    // What it is, when, and what they are on it as, always.
    expect(within(card).getByRole('listitem', { name: 'You are leading Worship' })).toHaveTextContent('10:30')
    expect(within(card).getByRole('region', { name: 'English Service, Tomorrow' })).toBeInTheDocument()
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
    expect(within(card).getAllByRole('region').map((r) => r.getAttribute('aria-label'))).toEqual(['English Service, Tomorrow', 'Malayalam Service, Sun, Dec 6'])
    const rows = within(card).getAllByRole('listitem').filter((r) => r.getAttribute('aria-label'))
    expect(rows.map((r) => r.getAttribute('aria-label'))).toEqual(['You are leading Worship', 'You are leading Sermon'])
  })

  it('has no link to the running order for somebody the planner is closed to', async () => {
    state.planner = false
    show()
    const card = await screen.findByRole('region', { name: 'Your sessions' })
    expect(within(card).queryByRole('link')).toBeNull()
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

// 0376: the Owner, asked whether the band and the singers should see the worship session here too: "Yes, everyone".
describe('the sessions their team is in', () => {
  const teamSession = (over: Record<string, unknown> = {}) => ({
    rota_id: 'ra1',
    role: 'Keys 1',
    team: 'Worship',
    session_id: 's1',
    session_name: 'Worship 1',
    starts_at: '2026-11-29T10:15:00Z',
    minutes: 25,
    note: null,
    service: sunday,
    leaders: ['Joel Lead'],
    ...over,
  })

  it('shows a player the session by their own part in it, with its time, its length and who leads it', async () => {
    state.sessions = []
    state.team = [teamSession()]
    show()
    const card = await screen.findByRole('region', { name: 'Your sessions' })
    const row = within(card).getByRole('listitem', { name: 'You are on Keys 1 Worship 1' })
    expect(row.textContent).toMatch(/^You are on Keys 1Worship 110:1525 min · led by Joel Lead$/)
    // Nothing was written for them: it is not theirs to take.
    expect(within(row).queryByRole('note')).toBeNull()
  })

  it('says every leader of a session several people lead', async () => {
    state.sessions = []
    state.team = [teamSession({ session_name: 'Worship', leaders: ['Joel Lead', 'Rose Lead', 'Binitha Lead'] })]
    show()
    const card = await screen.findByRole('region', { name: 'Your sessions' })
    expect(within(card).getByRole('listitem', { name: 'You are on Keys 1 Worship' }).textContent).toContain('led by Joel Lead, Rose Lead and Binitha Lead')
  })

  it('puts them among the sessions the person is on themselves, in the order they come', async () => {
    state.sessions = [session({ session_name: 'Offering', starts_at: '2026-11-29T11:00:00Z', minutes: 10 })]
    state.team = [teamSession(), teamSession({ rota_id: 'ra1', session_id: 's2', session_name: 'Worship 2', starts_at: '2026-11-29T11:30:00Z', leaders: [] })]
    show()
    const card = await screen.findByRole('region', { name: 'Your sessions' })
    const service = within(card).getByRole('region', { name: 'English Service, Tomorrow' })
    expect(within(service).getAllByRole('listitem').map((li) => li.getAttribute('aria-label'))).toEqual([
      'You are on Keys 1 Worship 1',
      'You are leading Offering',
      'You are on Keys 1 Worship 2',
    ])
    expect(service.textContent).toMatch(/^Tomorrow · 3 sessions/)
    // Nobody on the rota to lead it yet: the session is still theirs to turn up for.
    expect(within(service).getByRole('listitem', { name: 'You are on Keys 1 Worship 2' }).textContent).toMatch(/^You are on Keys 1Worship 211:3025 min$/)
  })

  it('is drawn for somebody whose only sessions are their team’s', async () => {
    state.sessions = []
    state.team = [teamSession()]
    show()
    expect(await screen.findByRole('heading', { level: 2, name: 'Your session' })).toBeInTheDocument()
  })
})
