import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Tour } from './Tour'
import { endTour, startTour, type TourChapter } from '../lib/tour'

/*
 * The tour, walked. The pages here are stubs that carry the anchors the
 * real ones do, which is what the steps point at.
 */

const auth = vi.hoisted(() => ({
  profile: { id: 'me', first_name: 'Ada', last_name: 'Grace', onboarded_at: '2026-10-01T10:00:00Z' } as Record<
    string,
    unknown
  > | null,
  isAdmin: false,
  isSuperAdmin: false,
  viewAs: null as unknown,
}))
const access = vi.hoisted(() => ({
  standing: 'church',
  settled: true,
  open: null as Set<string> | null,
  /** Given the door: Reception opens, as it does to nobody without a right in the grid. */
  door: false,
}))

const teams = vi.hoisted(() => ({ onATeam: false, settled: true }))
const db = vi.hoisted(() => ({
  row: null as { user_id: string; seen: Record<string, string>; pushed_at: string | null } | null,
  marked: [] as string[][],
}))

vi.mock('../auth/AuthContext', () => ({ useAuth: () => auth }))
vi.mock('../lib/usePageAccess', () => ({
  usePageAccess: () => ({
    standing: access.standing,
    settled: access.settled,
    // Registrations and Reception open by a right, not a standing: shut
    // to the people in these tests unless one is given the door.
    // Families and DBS Checks (0327) are the Owner's and a Pastor's: nobody here is either.
    // Nor does anybody here raise or deal with expense claims (0343), buys anything (0417), keeps the staff rota (0418), or keep a Pastor's Diary (0354).
    canOpen: (path: string) =>
      path === '/registrations' || path === '/families' || path === '/dbs' || path === '/expenses' || path === '/purchases' || path === '/staff-rota' || path === '/church-card' || path === '/newcomers' || path === '/newcomers-list' || path === '/newcomers-day' || path === '/diary'
        ? false
        : path === '/door'
          ? access.door
          : access.open
            ? access.open.has(path)
            : true,
  }),
}))
vi.mock('../lib/useMyTeams', () => ({ useMyTeams: () => teams }))
vi.mock('../lib/usePermissions', () => ({
  // Everything but what opens Settings › Reception: running registrations, or holding the grid.
  usePermissions: () => ({ can: (cap: string) => !cap.startsWith('reg.') && cap !== 'app.permissions' }),
}))
vi.mock('../lib/onboarding', async () => {
  const actual = await vi.importActual<typeof import('../lib/onboarding')>('../lib/onboarding')
  return {
    ...actual,
    fetchMyOnboarding: () => Promise.resolve(db.row),
    markChaptersSeen: (keys: string[]) => {
      db.marked.push(keys)
      return Promise.resolve()
    },
  }
})

function Page({ name }: { name: string }) {
  const { pathname, search } = useLocation()
  return (
    <div>
      <header data-tour="page-title">{name}</header>
      <p data-testid="where">{pathname + search}</p>
      {pathname === '/' && <div data-tour="dock">the dock</div>}
      {search === '?show=service' && <div data-tour="services">the chips</div>}
      {pathname === '/' && <button data-tour="search">search</button>}
      {pathname === '/' && <button data-tour="bell">bell</button>}
      {pathname === '/' && <button data-tour="account">account</button>}
      {pathname === '/departments' && <div data-tour="join-team">join</div>}
    </div>
  )
}

function show(at = '/') {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[at]}>
        <Routes>
          {['/', '/service-planner', '/events', '/updates', '/polls', '/giving', '/prayer', '/calls', '/church-feedback', '/feedback', '/stage', '/settings/profile', '/settings/account', '/departments', '/availability', '/rota', '/checklists', '/messages', '/team-chat', '/set-lists', '/inventory', '/debriefs', '/issues', '/registrations', '/door'].map(
            (p) => (
              <Route key={p} path={p} element={<Page name={p} />} />
            ),
          )}
        </Routes>
        <Tour />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const dialog = () => screen.getByRole('dialog')

beforeEach(() => {
  endTour()
  auth.profile = { id: 'me', first_name: 'Ada', last_name: 'Grace', onboarded_at: '2026-10-01T10:00:00Z' }
  auth.isSuperAdmin = false
  auth.viewAs = null
  access.standing = 'church'
  access.settled = true
  access.open = null
  access.door = false
  teams.onATeam = false
  teams.settled = true
  db.row = null
  db.marked = []
})

describe('starting itself', () => {
  it('welcomes a brand-new account by name, with the whole Church Member tour', async () => {
    show()
    expect(await screen.findByText('Welcome, Ada.')).toBeInTheDocument()
    expect(dialog().textContent).toContain('Welcome · Part 1 of 3')
  })

  it('does nothing for somebody who has seen it all', async () => {
    db.row = { user_id: 'me', seen: { welcome: 'x', around: 'x', church: 'x' }, pushed_at: null }
    show()
    await screen.findByTestId('where')
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('shows a new Team Member only the chapters they have gained, starting on Availability', async () => {
    access.standing = 'member'
    teams.onATeam = true
    db.row = { user_id: 'me', seen: { welcome: 'x', around: 'x', church: 'x' }, pushed_at: null }
    show()
    expect(await screen.findByText('Can you serve?')).toBeInTheDocument()
    expect(screen.getByTestId('where')).toHaveTextContent('/availability')
    expect(dialog().textContent).toContain('Your Sunday · Part 1 of 3')
  })

  it('shows somebody given the door Reception, and nothing they have seen', async () => {
    access.door = true
    db.row = { user_id: 'me', seen: { welcome: 'x', around: 'x', church: 'x' }, pushed_at: null }
    show()
    expect(await screen.findByText('Reception')).toBeInTheDocument()
    expect(screen.getByTestId('where')).toHaveTextContent('/door')
    expect(dialog().textContent).toContain('Events, families, DBS, claims and the diary · Part 1 of 1')
  })

  // The Owner's screenshot, 11 December 2026: the Pastor's Diary step had so much to say that the card
  // ran off the bottom of a phone, Next and Skip went with it, and nobody could get out. Nothing here
  // has a size, so this holds the shape that keeps them in sight and the sweep's TOUR=1 walk measures it.
  it('keeps the buttons out of the part that scrolls, and holds the card to the screen', async () => {
    access.door = true
    db.row = { user_id: 'me', seen: { welcome: 'x', around: 'x', church: 'x' }, pushed_at: null }
    show()
    await screen.findByText('Reception')
    const words = dialog().querySelector('[data-tour-words]') as HTMLElement
    expect(words).not.toBeNull()
    expect(words.className).toContain('overflow-y-auto')
    expect(words.className).toContain('min-h-0')
    expect(words).toHaveTextContent('Reception')
    for (const name of ['Next', 'Skip', 'Back']) {
      const button = within(dialog()).getByRole('button', { name: new RegExp(`^${name}`), hidden: true })
      expect(words.contains(button)).toBe(false)
    }
    expect(dialog().className).toContain('max-h-[calc(100dvh-2rem)]')
    expect(dialog().className).toContain('flex-col')
  })

  it('starts over from the welcome when the tour was sent after it was seen', async () => {
    const seen = Object.fromEntries(['welcome', 'around', 'church'].map((k) => [k, '2026-10-01T10:00:00Z']))
    db.row = { user_id: 'me', seen, pushed_at: '2026-10-05T10:00:00Z' }
    show()
    expect(await screen.findByText('Welcome, Ada.')).toBeInTheDocument()
  })

  it('waits until it knows who it is talking to', async () => {
    access.settled = false
    show()
    await screen.findByTestId('where')
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('never tours an Admin as the person they are previewing', async () => {
    auth.viewAs = { as: 'church' }
    show()
    await screen.findByTestId('where')
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})

describe('walking it', () => {
  it('goes step by step, page by page, and marks each chapter seen as it is finished', async () => {
    const user = userEvent.setup()
    db.row = { user_id: 'me', seen: { welcome: 'x', around: 'x' }, pushed_at: null }
    show()
    // The church chapter opens on the Calendar, having gone there.
    expect(await within(await screen.findByRole('dialog')).findByText('Calendar')).toBeInTheDocument()
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/events$/)
    expect(dialog().textContent).toContain('What’s on · Part 1 of 1')

    // The services are planned from it: the next step is the same page
    // with its Services view chosen, not a page of its own.
    await user.click(screen.getByRole('button', { name: /Next/ }))
    expect(await screen.findByText('Planning a service')).toBeInTheDocument()
    expect(screen.getByTestId('where')).toHaveTextContent('/events?show=service')

    // Back goes back, and puts the Calendar back to showing everything.
    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(await within(dialog()).findByText('Calendar')).toBeInTheDocument()
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/events$/)

    // Through to the end: thirteen steps for somebody on no team (Church Feedback was the last to join it).
    for (let i = 0; i < 13; i += 1) await user.click(await screen.findByRole('button', { name: /Next/ }))
    expect(await screen.findByText('That’s the tour.')).toBeInTheDocument()
    expect(db.marked).toEqual([['church']])

    await user.click(screen.getByRole('button', { name: 'Done' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('shows the services step on the planner’s own page to somebody the Calendar is closed to', async () => {
    const user = userEvent.setup()
    db.row = { user_id: 'me', seen: { welcome: 'x', around: 'x' }, pushed_at: null }
    access.open = new Set(['/', '/service-planner', '/updates'])
    show()
    // No chips to point at there, so it settles on the page's title after a moment.
    expect(await screen.findByText('Planning a service', undefined, { timeout: 4000 })).toBeInTheDocument()
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/service-planner$/)
    await user.click(screen.getByRole('button', { name: /Next/ }))
    await waitFor(() => expect(screen.getByTestId('where')).toHaveTextContent('/updates'))
  })

  it('offers to skip this part or the whole thing, and marks what was skipped', async () => {
    const user = userEvent.setup()
    show()
    await screen.findByText('Welcome, Ada.')
    await user.click(screen.getByRole('button', { name: 'Skip' }))
    expect(screen.getByText('Skip what?')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'This part' }))
    expect(await screen.findByText('The dock')).toBeInTheDocument()
    expect(db.marked).toEqual([['welcome']])

    await user.click(screen.getByRole('button', { name: 'Skip' }))
    await user.click(screen.getByRole('button', { name: 'The whole tour' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(db.marked).toEqual([['welcome'], ['around', 'church']])
  })

  it('changes its mind about skipping', async () => {
    const user = userEvent.setup()
    show()
    await screen.findByText('Welcome, Ada.')
    await user.click(screen.getByRole('button', { name: 'Skip' }))
    await user.click(screen.getByRole('button', { name: 'Keep going' }))
    expect(screen.getByText('Welcome, Ada.')).toBeInTheDocument()
    expect(db.marked).toEqual([])
  })

  it('walks with the arrow keys, and Escape asks', async () => {
    const user = userEvent.setup()
    show()
    await screen.findByText('Welcome, Ada.')
    await user.keyboard('{ArrowRight}')
    expect(await screen.findByText('How a Sunday works here')).toBeInTheDocument()
    await user.keyboard('{ArrowLeft}')
    expect(await screen.findByText('Welcome, Ada.')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.getByText('Skip what?')).toBeInTheDocument()
  })

  it('points at the thing on the page, and dims the rest', async () => {
    const user = userEvent.setup()
    db.row = { user_id: 'me', seen: { welcome: 'x' }, pushed_at: null }
    show()
    expect(await screen.findByText('The dock')).toBeInTheDocument()
    // The welcome had no anchor; this step has one, so the dark has a hole.
    const overlay = document.querySelector('[data-tour-overlay]')!
    await waitFor(() => expect(overlay.querySelector('.ring-primary')).not.toBeNull())
    await user.click(screen.getByRole('button', { name: /Next/ }))
    expect(await screen.findByText('Search anything')).toBeInTheDocument()
  })
})

describe('a guide to one job (lib/guides)', () => {
  const guide: TourChapter = {
    key: 'guide-test',
    standing: 'church',
    title: 'How to ask a poll',
    steps: [
      { path: '/polls', at: '/polls?guide=ask', target: 'page-title', title: 'Start here', body: 'The first thing.' },
      { path: '/polls', target: 'page-title', title: 'Then this', body: 'The second thing.' },
    ],
  }
  const seenAll = { user_id: 'me', seen: { welcome: 'x', around: 'x', church: 'x' }, pushed_at: null }

  it('is walked like the tour, goes where its steps say, and is never marked on the account', async () => {
    db.row = seenAll
    const user = userEvent.setup()
    show('/polls')
    await screen.findByTestId('where')
    startTour([guide], 'guide')
    expect(await screen.findByText('Start here')).toBeInTheDocument()
    expect(within(dialog()).getByText('How to ask a poll')).toBeInTheDocument()
    expect(within(dialog()).queryByText(/Part 1 of/)).toBeNull()
    await waitFor(() => expect(screen.getByTestId('where')).toHaveTextContent('/polls?guide=ask'))
    await user.click(screen.getByRole('button', { name: /Next/ }))
    expect(await screen.findByText('Then this')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByTestId('where')).toHaveTextContent(/^\/polls$/))
    await user.click(screen.getByRole('button', { name: /Next/ }))
    expect(await screen.findByText('That’s all of it.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Done' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(db.marked).toEqual([])
  })

  it('closes on Close, with nothing to choose between and nothing marked', async () => {
    db.row = seenAll
    const user = userEvent.setup()
    show('/polls')
    await screen.findByTestId('where')
    startTour([guide], 'guide')
    await screen.findByText('Start here')
    expect(screen.queryByRole('button', { name: 'Skip' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.queryByText('Skip what?')).toBeNull()
    expect(db.marked).toEqual([])
  })
})
