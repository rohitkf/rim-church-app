import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { PageAccessCard } from './PageAccessCard'
import { renderWithClient, settingsRow } from '../test/settingsRow'
import { DEFAULT_SETTINGS } from '../lib/appSettings'

vi.mock('../auth/AuthContext', async () => (await import('../test/settingsRow')).adminAuth())
vi.mock('../lib/supabaseClient', async () => (await import('../test/settingsRow')).settingsRowMock())

beforeEach(() => settingsRow.reset({ ...DEFAULT_SETTINGS }))

async function show() {
  renderWithClient(
    <MemoryRouter>
      <PageAccessCard />
    </MemoryRouter>,
  )
  await screen.findByRole('radiogroup', { name: 'Preview as' })
  return userEvent.setup()
}

const tile = (label: string) =>
  within(screen.getByRole('list', { name: /^Pages a / })).getByRole('listitem', { name: new RegExp(`^${label}:`) })
/** A page's row under its menu heading, named for its level. */
const row = (label: string) =>
  screen
    .getAllByRole('listitem', { name: new RegExp(`^${label}: (Everyone|Teams|Heads|Admins)$`) })
    .find((li) => li.closest('ul')?.getAttribute('aria-label') === null)!

describe('who sees what', () => {
  it('previews Overwatch and a Pastor too, through what opens the menu (0214)', async () => {
    settingsRow.reset({ ...DEFAULT_SETTINGS, overwatch_pages: { volunteers: false, inventory: false } })
    const user = await show()
    await user.click(screen.getByRole('radio', { name: 'Overwatch' }))
    const pages = screen.getByRole('list', { name: 'Pages Overwatch can open' })
    expect(within(pages).getByRole('listitem', { name: 'Team Rota: can open' })).toBeInTheDocument()
    expect(within(pages).getByRole('listitem', { name: 'Inventory: cannot open' })).toBeInTheDocument()
    expect(within(pages).getByRole('listitem', { name: 'Volunteers: cannot open' })).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Pastor' }))
    const prayer = within(screen.getByRole('list', { name: 'Pages a Pastor can open' }))
    expect(prayer.getByRole('listitem', { name: 'Prayer Requests: can open' })).toBeInTheDocument()
    expect(prayer.getByRole('listitem', { name: 'Team Rota: cannot open' })).toBeInTheDocument()
    // They read Registrations and Reception out of the box.
    expect(prayer.getByRole('listitem', { name: 'Registrations: can open' })).toBeInTheDocument()
    expect(prayer.getByRole('listitem', { name: 'Reception: can open' })).toBeInTheDocument()
    // A Pastor is a Church Member too: what opens to everyone opens to them.
    expect(prayer.getByRole('listitem', { name: 'Giving: can open' })).toBeInTheDocument()
  })

  it('previews a Church Member’s pages, as the app has them out of the box', async () => {
    await show()
    expect(tile('Giving')).toHaveAccessibleName('Giving: can open')
    expect(tile('Team Rota')).toHaveAccessibleName('Team Rota: cannot open')
    expect(tile('Volunteers')).toHaveAccessibleName('Volunteers: cannot open')
  })

  it('previews each profile, and an Admin can open everything but the Staff Rota', async () => {
    const user = await show()
    await user.click(screen.getByRole('radio', { name: 'Team Member' }))
    expect(tile('Team Rota')).toHaveAccessibleName('Team Rota: can open')
    expect(tile('Volunteers')).toHaveAccessibleName('Volunteers: cannot open')
    await user.click(screen.getByRole('radio', { name: 'Admin' }))
    const labels = within(screen.getByRole('list', { name: /Pages an Admin can open/ }))
      .getAllByRole('listitem')
      .map((item) => item.getAttribute('aria-label'))
    // Registrations (0244) and Reception (0247) open by their own rights, an Admin's out of the box since 0312.
    expect(labels).toContain('Registrations: can open')
    expect(labels).toContain('Reception: can open')
    // The one right the Owner kept from Admins at the start (0445).
    expect(labels).toContain('Staff Rota: cannot open')
    // DBS Checks (0324) and Families (0326) open by their own rights, which an Admin holds out of the box since 0361.
    expect(labels).toContain('DBS Checks: can open')
    expect(labels).toContain('Families: can open')
    // The Pastor's Diary (0354) opens by "Keep a diary" or, since 0357, "Open others' diaries" — an Admin's out of the box.
    expect(labels).toContain('Pastor’s Diary: can open')
    for (const label of labels.filter((l) => !/^Staff Rota/.test(l ?? ''))) expect(label).toMatch(/can open$/)
  })

  it('arrives with the church’s saved choices, and marks what moved from the app’s own', async () => {
    // A page's level is its cells in the grid (0215): the Rota opened to Church Members.
    settingsRow.reset({ ...DEFAULT_SETTINGS }, [{ role_key: 'newcomer', capability: 'page.rota', reach: 'all' }])
    await show()
    await waitFor(() => expect(tile('Team Rota')).toHaveAccessibleName('Team Rota: can open'))
    const rota = row('Team Rota')
    expect(rota).toHaveAccessibleName('Team Rota: Everyone')
    expect(within(rota).getByLabelText('Changed from the app’s default')).toBeInTheDocument()
  })

  it('makes no choice here: each page links to its own section of By page, where it is made', async () => {
    await show()
    // One place for each choice: no picker, no Save in this room.
    expect(screen.queryByRole('radiogroup', { name: /^Who can open/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Save/ })).toBeNull()
    expect(screen.getByRole('link', { name: 'Change who can open Inventory, in By page' })).toHaveAttribute(
      'href',
      '/settings/access?tab=page&page=%2Finventory',
    )
    // Checklists had one level and no choice until 0277; it links like the rest now.
    expect(within(row('Checklists')).getByRole('link', { name: 'Change who can open Checklists, in By page' })).toHaveAttribute(
      'href',
      '/settings/access?tab=page&page=%2Fchecklists',
    )
    // Only the Dashboard has nothing to change, and says why.
    expect(within(row('Dashboard')).queryByRole('link')).toBeNull()
    expect(within(row('Dashboard')).getByText('Always open')).toBeInTheDocument()
    expect(screen.getByText('Where everybody lands. What is on it follows the other pages.')).toBeInTheDocument()
    // A page that opens by a row of its own says so, and links to where that row is set.
    expect(within(row('Clock In')).getByText('By permission')).toBeInTheDocument()
    expect(within(row('Clock In')).getByRole('link', { name: 'Change who can open Clock In, in By page' })).toBeInTheDocument()
  })

  it('says, page by page, whether the database follows the choice or only the menu does', async () => {
    await show()
    expect(within(row('Messages')).getByText('Database')).toBeInTheDocument()
    expect(within(row('Service Planner')).getByText('Hides page')).toBeInTheDocument()
  })
})
