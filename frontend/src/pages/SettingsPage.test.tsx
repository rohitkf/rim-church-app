import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Outlet, Route, RouterProvider, createMemoryRouter, createRoutesFromElements, useLocation } from 'react-router-dom'
import { AppearanceSettingsPane, SettingsPage } from './SettingsPage'
import { ChurchSettingsRedirect } from './ChurchSettingsRedirect'
import { SETTINGS_SECTIONS } from '../lib/settingsSections'
import { SaveBar } from '../components/SettingRows'

let standing = { isAdmin: false, isSuperAdmin: false }
/** Rights given to this person by name (permission_grants), for the tests that give one. */
let given: string[] = []
/** The church's own settings in the grid, for the tests that close a room to Admins. */
let grid: Record<string, Record<string, string>> = {}
const profile = { first_name: 'Grace', last_name: 'Mensah', email: 'grace@example.test' }

vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ ...standing, profile }) }))
// The grid at its defaults, for whoever `standing` says is looking.
vi.mock('../lib/usePermissions', async () => {
  const { decide } = await import('../lib/permissions')
  return {
    usePermissions: () => ({
      can: (cap: Parameters<typeof decide>[2]) =>
        decide(
          grid as never,
          {
            myId: 'me',
            owner: standing.isSuperAdmin,
            admin: standing.isAdmin,
            ledTeams: [],
            memberTeams: [],
            grants: given.map((capability, i) => ({ id: String(i), capability, userId: 'me', departmentId: null, reach: 'all' as const, leadsOnly: false })) as never,
          },
          cap,
        ),
    }),
  }
})

vi.mock('../components/PermissionsCard', () => ({ PermissionsCard: () => <p>permissions</p> }))
vi.mock('../components/AdminResetCard', () => ({ AdminResetCard: () => <p>erase</p> }))

/** A room with a Save bar, changed and not saved. */
function Changed() {
  const [changed, setChanged] = useState(false)
  return (
    <>
      <p>Giving pane</p>
      <button onClick={() => setChanged(true)}>Change something</button>
      <SaveBar changed={changed} saving={false} saved={false} error={null} onSave={() => setChanged(false)} />
    </>
  )
}

function Where() {
  return <p data-testid="where">{useLocation().pathname + useLocation().hash}</p>
}

function show(at: string, as: Partial<typeof standing> = {}, closed: Record<string, Record<string, string>> = {}) {
  standing = { isAdmin: false, isSuperAdmin: false, ...as }
  grid = closed
  // A data router, as the app has: leaving a room with something unsaved asks first.
  const router = createMemoryRouter(
    createRoutesFromElements(
      <Route element={<><Outlet /><Where /></>}>
        <Route path="/settings" element={<SettingsPage />}>
          <Route index element={null} />
          {SETTINGS_SECTIONS.map((s) => (
            <Route key={s.to} path={s.to.replace('/settings/', '')} element={s.to === '/settings/giving' ? <Changed /> : <p>{s.label} pane</p>} />
          ))}
          <Route path="church" element={<ChurchSettingsRedirect />} />
        </Route>
      </Route>,
    ),
    { initialEntries: [at] },
  )
  render(<RouterProvider router={router} />)
  return userEvent.setup()
}

const roomLinks = () =>
  screen
    .getAllByRole('link')
    .filter((a) => a.getAttribute('href')?.startsWith('/settings/') && !a.getAttribute('aria-label'))

describe('the Settings hall', () => {
  it('greets you, and your profile is one tap away', () => {
    show('/settings')
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument()
    const me = screen.getByRole('link', { name: 'Your profile: Grace Mensah' })
    expect(me).toHaveAttribute('href', '/settings/profile')
    expect(within(me).getByText('Hi, Grace')).toBeInTheDocument()
  })

  it('shows an ordinary member their own rooms and nothing else', () => {
    // A menu of doors that will not open is worse than no menu: it invites
    // somebody to ask why they cannot go through them.
    show('/settings')
    expect(roomLinks().map((a) => a.getAttribute('href'))).toEqual([
      '/settings/profile',
      '/settings/appearance',
      '/settings/notifications',
      '/settings/account',
    ])
    // And no heading over a group they have nothing in.
    expect(screen.queryByRole('heading', { name: 'Pages' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'The app itself' })).toBeNull()
  })

  it('gives an Admin every room but App Look and Documentation out of the box, the Owner’s old ones included (0361)', () => {
    show('/settings', { isAdmin: true })
    for (const heading of ['You', 'Access', 'Church', 'Pages', 'Tools', 'The app itself']) {
      expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument()
    }
    expect(roomLinks()).toHaveLength(SETTINGS_SECTIONS.length - 2)
    // How the app looks for everybody (0414) and the documentation are the Owner’s alone.
    const hrefs = roomLinks().map((a) => a.getAttribute('href'))
    expect(hrefs).not.toContain('/settings/look')
    expect(hrefs).not.toContain('/settings/documentation')
  })

  it('gives an Admin access, the church, its pages and the tools, but not what the Owner closes to Admins', () => {
    show('/settings', { isAdmin: true }, { 'settings.erase': { admin: 'none' }, 'settings.logo': { admin: 'none' } })
    for (const heading of ['You', 'Access', 'Church', 'Pages', 'Tools']) {
      expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument()
    }
    const hrefs = roomLinks().map((a) => a.getAttribute('href'))
    expect(hrefs).toEqual(
      expect.arrayContaining(['/settings/pages', '/settings/rota', '/settings/giving', '/settings/menu']),
    )
    // A page's clocks, what it keeps and what it shows are Page by Page's,
    // not a second room each.
    for (const folded of ['/settings/timings', '/settings/retention', '/settings/display']) expect(hrefs).not.toContain(folded)
    expect(hrefs).not.toContain('/settings/data')
    expect(hrefs).not.toContain('/settings/logo')
  })

  it('gives the Owner every room, erasing included, under its own heading', () => {
    show('/settings', { isAdmin: true, isSuperAdmin: true })
    expect(roomLinks()).toHaveLength(SETTINGS_SECTIONS.length)
    const owner = screen.getByRole('heading', { name: 'The app itself' }).closest('section')!
    expect(within(owner).getByRole('link', { name: /Erase Data/ })).toBeInTheDocument()
    expect(within(owner).getByRole('link', { name: /App Logo/ })).toBeInTheDocument()
  })

  it('opens a room to somebody given it by name, and only that room (0277)', () => {
    given = ['settings.logo', 'settings.general']
    show('/settings')
    const hrefs = roomLinks().map((a) => a.getAttribute('href'))
    expect(hrefs).toEqual(['/settings/profile', '/settings/appearance', '/settings/notifications', '/settings/account', '/settings/general', '/settings/logo'])
    expect(screen.getByRole('heading', { name: 'The app itself' })).toBeInTheDocument()
    given = []
  })

  it('keeps an Admin out of a room the church closed to Admins (0277)', () => {
    show('/settings/logo', { isAdmin: true }, { 'settings.logo': { admin: 'none' } })
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/settings$/)
    expect(screen.queryByText('App Logo pane')).toBeNull()
  })

  it('says what each room is for in a line', () => {
    show('/settings', { isAdmin: true })
    expect(
      within(screen.getByRole('link', { name: /Page by Page/ })).getByText(
        'Each page’s clocks, what it keeps and what it shows.',
      ),
    ).toBeInTheDocument()
  })
})

describe('a Settings room', () => {
  it('renders the room that was asked for, under its own title', () => {
    show('/settings/profile')
    expect(screen.getByText('Profile pane')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Profile' })).toBeInTheDocument()
  })

  it('keeps phone notifications in a room of their own, signposted from where they were', () => {
    show('/settings/notifications')
    expect(screen.getByRole('heading', { level: 1, name: 'Notifications' })).toBeInTheDocument()
    cleanup()
    render(
      <MemoryRouter>
        <AppearanceSettingsPane />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: /Looking for phone notifications/ })).toHaveAttribute(
      'href',
      '/settings/notifications',
    )
  })

  it('asks before leaving with something unsaved, and not once it is saved', async () => {
    const user = show('/settings/giving', { isAdmin: true })
    await user.click(screen.getByRole('button', { name: 'Change something' }))
    await user.click(screen.getByRole('link', { name: 'All settings' }))
    expect(screen.getByRole('heading', { name: 'Leave this page?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByTestId('where')).toHaveTextContent('/settings/giving')
    // Still there, and now saved: the way out is open.
    await user.click(screen.getByRole('button', { name: 'Save settings' }))
    await user.click(screen.getByRole('link', { name: 'All settings' }))
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/settings$/)
  })

  it('lets go of what was not saved when told to', async () => {
    const user = show('/settings/giving', { isAdmin: true })
    await user.click(screen.getByRole('button', { name: 'Change something' }))
    await user.click(screen.getByRole('link', { name: 'All settings' }))
    await user.click(screen.getByRole('button', { name: 'Discard changes' }))
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/settings$/)
  })

  it('carries a way back to the hall', async () => {
    const user = show('/settings/appearance')
    await user.click(screen.getByRole('link', { name: 'All settings' }))
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/settings$/)
  })

  it('keeps the hall beside it as a grouped sidebar, marking where you are', () => {
    show('/settings/giving', { isAdmin: true })
    const nav = screen.getByRole('navigation', { name: 'Settings sections' })
    expect(within(nav).getByText('Pages')).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Giving' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Erase Data' })).toBeInTheDocument()
  })

  it('sends somebody without the key back to the hall rather than an empty room', () => {
    show('/settings/pages')
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/settings$/)
    expect(screen.queryByText('Page by Page pane')).toBeNull()
  })

  it('keeps the erase room to the Owner, whatever an Admin types, once the Owner closes it to Admins', () => {
    show('/settings/data', { isAdmin: true }, { 'settings.erase': { admin: 'none' } })
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/settings$/)
  })
})

describe('the old App settings address', () => {
  it.each([
    ['/settings/church', '/settings/pages'],
    ['/settings/church#rota', '/settings/rota'],
    ['/settings/church#giving', '/settings/giving'],
    ['/settings/church#menu', '/settings/menu'],
  ])('%s lands in %s', (from, to) => {
    show(from, { isAdmin: true })
    expect(screen.getByTestId('where')).toHaveTextContent(new RegExp(`^${to}$`))
  })
})
