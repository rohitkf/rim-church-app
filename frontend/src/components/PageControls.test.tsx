import { useEffect } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Link, Outlet, RouterProvider, createMemoryRouter } from 'react-router-dom'
import { AuthProvider, useAuth, type ViewAs } from '../auth/AuthContext'
import { DEFAULT_SETTINGS } from '../lib/appSettings'
import type { CapabilityKey } from '../lib/permissions'
import { useUnsaved } from '../lib/unsaved'
import { usePageAccess } from '../lib/usePageAccess'
import { usePermissions } from '../lib/usePermissions'
import { chooseOption } from '../test/select'
import { PageControls } from './PageControls'

/*
 * Each page's access and settings, at the foot of the page (0457). The
 * sign-in, the preview and the grid are the app's own here, over a database
 * that is a few lists: whether the card is there is decided by all three.
 */
type Row = Record<string, unknown>
const db = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, unknown>[]>,
  settings: {} as Record<string, unknown>,
  writes: [] as Record<string, unknown>[],
  rpc: [] as { fn: string; args: unknown }[],
}))

vi.mock('../lib/supabaseClient', () => {
  const session = { user: { id: 'me' }, access_token: 'token' }
  const answer = (rows: Record<string, unknown>[]) => {
    const builder: Record<string, unknown> = {}
    for (const step of ['select', 'eq', 'is', 'not', 'or', 'in', 'ilike', 'order', 'limit']) builder[step] = () => builder
    builder.maybeSingle = () => Promise.resolve({ data: rows[0] ?? null, error: null })
    builder.then = (done: (v: unknown) => void) => done({ data: rows, error: null })
    return builder
  }
  return {
    supabase: {
      auth: {
        getSession: () => Promise.resolve({ data: { session }, error: null }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      },
      from: (table: string) => ({
        ...answer(table === 'app_settings' ? [{ ...db.settings }] : (db.tables[table] ?? [])),
        update: (patch: Record<string, unknown>) => {
          db.writes.push(patch)
          Object.assign(db.settings, patch)
          return answer([{ id: true }])
        },
      }),
      rpc: (fn: string, args: unknown) => {
        if (fn === 'my_profile') return answer([{ id: 'me', first_name: 'Ada', last_name: 'Grace', dob: null, email: 'ada@example.com', phone: null, avatar_url: null }])
        if (fn === 'set_permissions') {
          db.rpc.push({ fn, args })
          for (const c of (args as { p_changes: Record<string, unknown>[] }).p_changes) cell(c.role as string, c.capability as string, c.reach as string)
        }
        return answer([])
      },
    },
  }
})

const cell = (role_key: string, capability: string, reach: string) => (db.tables.role_permissions ??= []).push({ role_key, capability, reach })
const iAm = (standing: 'owner' | 'admin' | 'pastor' | 'department_head' | 'nobody') => {
  db.tables.app_owner = standing === 'owner' ? [{ user_id: 'me' }] : [{ user_id: 'somebody-else' }]
  db.tables.user_roles =
    standing === 'nobody' ? [] : [{ id: 'r1', role_type: standing === 'owner' ? 'admin' : standing, department_id: standing === 'department_head' ? 'd1' : null, service_id: null }]
}
const give = (capability: CapabilityKey) =>
  (db.tables.permission_grants ??= []).push({ id: `g-${capability}`, capability, user_id: 'me', department_id: null, reach: 'all', leads_only: false, expires_at: null } as Row)

const TEAM = { departmentId: 'd1', departmentName: 'Media' }
const PREVIEWS: ViewAs[] = [
  { as: 'church' },
  { as: 'member', ...TEAM },
  { as: 'coordinator', ...TEAM },
  { as: 'assistant', ...TEAM },
  { as: 'head', ...TEAM },
  { as: 'overwatch' },
  { as: 'pastor' },
  { as: 'admin' },
]

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  db.tables = { departments: [{ id: 'd1', name: 'Media', handbook_url: null, color: '#a855f7', is_service_flow: false, is_worship: false, created_at: 'x', updated_at: 'x' }] }
  db.settings = { ...DEFAULT_SETTINGS }
  db.writes = []
  db.rpc = []
  iAm('owner')
})

let setViewAs: (next: ViewAs | null) => void = () => {}
/** Says who is looking, and what they may do, once it is all read. */
function Shell() {
  const auth = useAuth()
  const { can, query } = usePermissions()
  const { canOpen, settled } = usePageAccess()
  useEffect(() => {
    setViewAs = auth.setViewAs
  })
  const may = (['app.page_controls', 'app.email_exports', 'voice.send', 'voice.manage'] as const).filter((c) => can(c))
  return (
    <div>
      {!auth.loading && query.isSuccess && settled && <p data-testid="me">{`${auth.viewAs?.as ?? 'myself'}: ${may.join(', ')}; ${canOpen('/church-feedback') ? 'opens' : 'shut out of'} Church Feedback`}</p>}
      <Link to="/giving">Giving</Link>
      <Outlet />
      <PageControls />
    </div>
  )
}

async function show(at = '/rota', page = <h1>The page</h1>) {
  const router = createMemoryRouter([{ element: <Shell />, children: [{ path: '*', element: page }] }], { initialEntries: [at] })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>,
  )
  await screen.findByTestId('me')
  return { user: userEvent.setup(), router }
}

const card = (name: string | RegExp = /access and settings$/) => screen.queryByRole('heading', { level: 2, name })
const opener = () => screen.getByRole('button', { name: /access and settings/ })
/** The card, opened, with whatever it was asked to load in it. */
async function opened(at = '/rota') {
  const { user, router } = await show(at)
  await user.click(opener())
  await waitFor(() => expect(screen.queryByText('Loading…')).toBeNull())
  return { user, router }
}

describe('who sees a page’s controls at its foot', () => {
  it('shows the Owner a card, folded, on an ordinary page', async () => {
    await show()
    expect(card('Team Rota: access and settings')).toBeInTheDocument()
    expect(opener()).toHaveAttribute('aria-expanded', 'false')
    expect(opener()).toHaveTextContent('Who can open this page, what each role may do on it, and its settings')
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('shows nobody else one until the Owner gives it, an Admin included', async () => {
    for (const standing of ['admin', 'pastor', 'department_head', 'nobody'] as const) {
      iAm(standing)
      await show()
      expect(card(), standing).toBeNull()
      cleanup()
    }
  })

  it('takes it away from the Owner in every preview, and gives it back on the way out', async () => {
    await show()
    for (const view of PREVIEWS) {
      setViewAs(view)
      await waitFor(() => expect(screen.getByTestId('me')).toHaveTextContent(`${view.as}: `))
      expect(card(), view.as).toBeNull()
    }
    setViewAs(null)
    await waitFor(() => expect(card()).toBeInTheDocument())
  })

  it('shows it in the preview of a role the Owner has given it to', async () => {
    cell('admin', 'app.page_controls', 'all')
    await show()
    setViewAs({ as: 'pastor' })
    await waitFor(() => expect(card()).toBeNull())
    setViewAs({ as: 'admin' })
    await waitFor(() => expect(card()).toBeInTheDocument())
  })

  it('shows an Admin who has been given it the card, with both halves', async () => {
    iAm('admin')
    give('app.page_controls')
    await opened('/messages')
    expect(await screen.findByRole('heading', { name: 'Who can open it' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument()
  })

  it('shows only the half somebody may change, and no card where neither is theirs', async () => {
    iAm('nobody')
    give('app.page_controls')
    await show()
    expect(card()).toBeNull()
    cleanup()

    give('app.permissions')
    await opened()
    expect(opener()).toHaveTextContent('Who can open this page, and what each role may do on it')
    expect(await screen.findByRole('heading', { name: 'Who can open it' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Settings' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Save settings' })).toBeNull()
    cleanup()

    db.tables.permission_grants = []
    give('app.page_controls')
    give('settings.pages')
    await opened()
    expect(opener()).toHaveTextContent('This page’s settings')
    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Who can open it' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Save permissions' })).toBeNull()
  })

  it('is not there in Settings or on an address that is no page of the app', async () => {
    for (const at of ['/settings', '/settings/pages', '/settings/access', '/nowhere', '/tickets/x']) {
      await show(at)
      expect(card(), at).toBeNull()
      cleanup()
    }
  })

  it('is the page’s own on an address under it', async () => {
    for (const [at, name] of [
      ['/volunteers/x', 'Volunteers'],
      ['/registrations/x', 'Registrations'],
      ['/departments/x', 'Teams'],
      ['/', 'Dashboard'],
    ]) {
      await show(at)
      expect(card(`${name}: access and settings`), at).toBeInTheDocument()
      cleanup()
    }
  })
})

describe('the four new rights, role by role in a preview (0457 to 0459)', () => {
  it('opens Church Feedback for everybody, emails exports for the Owner and an Admin alone, and gives nobody the controls', async () => {
    await show()
    expect(screen.getByTestId('me')).toHaveTextContent('myself: app.page_controls, app.email_exports, voice.send, voice.manage; opens Church Feedback')
    for (const view of PREVIEWS) {
      setViewAs(view)
      const rights = view.as === 'admin' ? 'app.email_exports, voice.send, voice.manage' : 'voice.send'
      await waitFor(() => expect(screen.getByTestId('me')).toHaveTextContent(`${view.as}: ${rights}; opens Church Feedback`))
    }
  })

  it('follows a change the church makes: a role that may not send it is shut out, and one that reads it is let in', async () => {
    cell('newcomer', 'voice.send', 'none')
    cell('pastor', 'voice.send', 'none')
    cell('pastor', 'voice.manage', 'all')
    await show()
    setViewAs({ as: 'church' })
    await waitFor(() => expect(screen.getByTestId('me')).toHaveTextContent(/^church: ; shut out of Church Feedback/))
    setViewAs({ as: 'pastor' })
    await waitFor(() => expect(screen.getByTestId('me')).toHaveTextContent('pastor: voice.manage; opens Church Feedback'))
  })
})

describe('changing them there', () => {
  const everyone = async () => within(await screen.findByRole('radiogroup', { name: 'Who can open Team Rota' })).getByRole('radio', { name: 'Everyone' })
  /** A switch among Team Rota's settings. */
  const aSwitch = async () => (await screen.findAllByRole('switch'))[0]

  it('sends each half on its own Save, only what changed, and keeps the other half’s draft', async () => {
    const { user } = await opened()
    await user.click(await everyone())
    const toggle = await aSwitch()
    const was = (toggle as HTMLInputElement).checked
    await user.click(toggle)
    expect(screen.getAllByRole('heading', { name: 'One change to save' })).toHaveLength(2)

    await user.click(screen.getByRole('button', { name: 'Save permissions' }))
    await waitFor(() => expect(db.rpc).toHaveLength(1))
    expect(db.rpc[0].args).toEqual({ p_changes: [{ role: 'newcomer', capability: 'page.rota', reach: 'all' }] })
    expect(db.writes).toEqual([])
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save permissions' })).toBeDisabled())
    // The setting is still as they left it, and still theirs to save.
    expect(((await aSwitch()) as HTMLInputElement).checked).toBe(!was)
    await user.click(screen.getByRole('button', { name: 'Save settings' }))
    await waitFor(() => expect(db.writes).toHaveLength(1))
    expect(Object.keys(db.writes[0])).toHaveLength(1)
    expect(db.rpc).toHaveLength(1)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save settings' })).toBeDisabled())
  })

  it('keeps the rules’ draft when the settings are saved first', async () => {
    const { user } = await opened()
    await user.click(await everyone())
    await user.click(await aSwitch())
    await user.click(screen.getByRole('button', { name: 'Save settings' }))
    await waitFor(() => expect(db.writes).toHaveLength(1))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save settings' })).toBeDisabled())
    expect(db.rpc).toEqual([])
    expect(await everyone()).toBeChecked()
    expect(screen.getByRole('button', { name: 'Save permissions' })).toBeEnabled()
  })

  it('holds each Save bar inside its own half, so one can never stand over the other', async () => {
    const { user } = await opened()
    await user.click(await everyone())
    await user.click(await aSwitch())
    const bar = (name: string) => screen.getByRole('button', { name }).parentElement!
    const rules = bar('Save permissions')
    const settings = bar('Save settings')
    // A sticky bar moves only within its parent: two parents, one after the other, never meet.
    for (const b of [rules, settings]) expect(b.className).toContain('sticky')
    expect(rules.parentElement!.contains(settings)).toBe(false)
    expect(settings.parentElement!.contains(rules)).toBe(false)
    expect(rules.compareDocumentPosition(settings) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('keeps a change that is not saved when the card is folded, and says there is one', async () => {
    const { user } = await opened()
    await user.click(await everyone())
    await user.click(opener())
    expect(opener()).toHaveTextContent('Changes here are not saved yet.')
    expect(screen.queryByRole('button', { name: 'Save permissions' })).toBeNull()
    await user.click(opener())
    expect(await everyone()).toBeChecked()
    expect(screen.getByRole('button', { name: 'Save permissions' })).toBeEnabled()
  })

  it('asks before the page is left with a change not saved, as Settings does', async () => {
    const { user, router } = await opened()
    await user.click(await everyone())
    await user.click(screen.getByRole('link', { name: 'Giving' }))
    const ask = await screen.findByRole('dialog', { name: 'Leave this page?' })
    await user.click(within(ask).getByRole('button', { name: 'Cancel' }))
    expect(router.state.location.pathname).toBe('/rota')
    expect(await everyone()).toBeChecked()

    await user.click(screen.getByRole('link', { name: 'Giving' }))
    await user.click(await screen.findByRole('button', { name: 'Discard changes' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/giving'))
    expect(card('Giving: access and settings')).toBeInTheDocument()
    expect(opener()).toHaveAttribute('aria-expanded', 'false')
    expect(opener()).not.toHaveTextContent('not saved')
    expect(db.rpc).toEqual([])
  })

  it('does not take another card’s change for its own, and still asks before it is lost', async () => {
    const Another = () => {
      useUnsaved(true)
      return <h1>A list with its own Save</h1>
    }
    const { user } = await show('/expenses', <Another />)
    expect(opener()).not.toHaveTextContent('not saved')
    await user.click(screen.getByRole('link', { name: 'Giving' }))
    const ask = await screen.findByRole('dialog', { name: 'Leave this page?' })
    expect(ask).toHaveTextContent('Something you changed on this page is not saved.')
    expect(ask).not.toHaveTextContent('access or settings')
  })

  it('lets them go without asking once it is saved, or when nothing was changed', async () => {
    const { user, router } = await opened()
    await user.click(await everyone())
    await user.click(screen.getByRole('button', { name: 'Save permissions' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save permissions' })).toBeDisabled())
    await user.click(screen.getByRole('link', { name: 'Giving' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/giving'))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('sends one cell of the table alone', async () => {
    const { user } = await opened()
    const row = (await screen.findByRole('rowheader', { name: /Assign somebody to a role/ })).closest('tr')!
    await chooseOption(user, within(row).getByRole('combobox', { name: /Team Member$/ }), 'Team')
    await user.click(screen.getByRole('button', { name: 'Save permissions' }))
    await waitFor(() => expect(db.rpc).toHaveLength(1))
    expect(db.rpc[0].args).toEqual({ p_changes: [{ role: 'member', capability: 'rota.assign', reach: 'team' }] })
  })
})
