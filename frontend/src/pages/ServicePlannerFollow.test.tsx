import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ServiceSheet } from '../lib/serviceSheet'
import { ServicePlannerPage } from './ServicePlannerPage'

/*
 * A session that takes whoever leads it from a team's rota (0376).
 *
 * The Owner: "Wouldn't it be easier if the service planner auto populates
 * based on the workship leader they assign ? And would be great if the rest
 * of the band or people in worship team that supports the worship team is
 * also shown in that worship card in the service planner."
 *
 * And, asked whether a planner could still change the leader by hand:
 * "Rota decides. But in case we are asked to add a session in between a
 * service while it's running, then we'll have to be able to add who'll be
 * worship leaders etc without having to rely on the rota purely."
 *
 * The database keeps a following session's leaders in step (the migration's
 * own checks try that). This is the page: it shows them as the rota's and
 * not the planner's to type, shows the rest of the team, and offers the
 * two ways between the rota and a hand.
 */

const SUNDAY = '2099-01-04'
const db = vi.hoisted(() => ({
  // On a team, or not. The rota's own tables ask that; the team on a session's card does not (0377).
  standing: 'member',
  // What service_follow_teams() answers: the people on the teams the service's sessions follow.
  team: [] as Record<string, unknown>[],
  asked: [] as [string, Record<string, unknown>][],
  rows: {} as Record<string, Record<string, unknown>[]>,
  updates: [] as { table: string; id: unknown; patch: Record<string, unknown> }[],
  rights: [] as string[],
  // What the export dialog is handed.
  sheet: null as unknown,
}))

// The dialog draws a file; what matters here is the sheet it is handed.
vi.mock('../components/ExportServiceDialog', () => ({
  ExportServiceDialog: ({ sheet }: { sheet: unknown }) => {
    db.sheet = sheet
    return <div role="dialog" aria-label="Export" />
  },
}))

vi.mock('../lib/supabaseClient', () => {
  const chain = (table: string): unknown => {
    let after: (() => { data: unknown; error: unknown }) | null = null
    let patch: Record<string, unknown> | null = null
    const result = () => Promise.resolve(after ? after() : { data: db.rows[table] ?? [], error: null })
    const proxy: unknown = new Proxy(
      {},
      {
        get: (_t, key) => {
          if (key === 'then') return (ok: (v: unknown) => unknown, bad: (e: unknown) => unknown) => result().then(ok, bad)
          if (key === 'single' || key === 'maybeSingle') return () => Promise.resolve({ data: (db.rows[table] ?? [])[0] ?? null, error: null })
          if (key === 'update')
            return (next: Record<string, unknown>) => {
              patch = next
              return proxy
            }
          if (key === 'eq')
            return (_column: string, value: unknown) => {
              if (patch) {
                const change = patch
                after = () => {
                  db.updates.push({ table, id: value, patch: change })
                  db.rows[table] = (db.rows[table] ?? []).map((r) => (r.id === value ? { ...r, ...change, updated_at: `t${db.updates.length}` } : r))
                  return { data: null, error: null }
                }
              }
              return proxy
            }
          return () => proxy
        },
      },
    )
    return proxy
  }
  return {
    supabase: {
      from: (table: string) => chain(table),
      rpc: (fn: string, args: Record<string, unknown>) => {
        db.asked.push([fn, args])
        return Promise.resolve({ data: fn === 'service_follow_teams' ? db.team : null, error: null })
      },
      channel: () => ({ on: () => ({ subscribe: () => ({}) }), subscribe: () => ({}) }),
      removeChannel: () => undefined,
    },
  }
})

vi.mock('../lib/usePageAccess', () => ({ usePageAccess: () => ({ settled: true, canOpen: () => false, standing: db.standing }) }))
vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ session: { user: { id: 'me' } }, isAdmin: false, isSuperAdmin: false, isDepartmentHead: () => false }),
}))
vi.mock('../lib/usePermissions', () => ({ usePermissions: () => ({ can: (cap: string) => db.rights.includes(cap) }) }))
vi.mock('../lib/appSettings', async (original) => {
  const real = await original<typeof import('../lib/appSettings')>()
  return { ...real, useAppSettings: () => real.DEFAULT_SETTINGS }
})

const at = (hhmm: string) => new Date(`${SUNDAY}T${hhmm}:00`).toISOString()
const person = (id: string, first: string, last: string) => ({ id, first_name: first, last_name: last })
const lead = (id: string, who: ReturnType<typeof person>, fromRota: boolean) => ({
  id,
  user_id: who.id,
  guest_id: null,
  order_index: 0,
  is_substitute: false,
  is_translator: false,
  from_rota: fromRota,
  profile: who,
  guest: null,
})
const session = (id: string, name: string, start: string, order: number, more: Record<string, unknown> = {}) => ({
  id,
  service_id: 'svc',
  order_index: order,
  start_time: at(start),
  duration_minutes: 25,
  session_name: name,
  department_id: null,
  role_label: null,
  note: null,
  follows_role_id: null,
  follows_group_id: null,
  updated_at: '',
  assignees: [],
  ...more,
})
const onRota = (id: string, who: ReturnType<typeof person>, role: string, roleId: string) => ({
  id,
  department_id: 'w',
  person: who.id,
  name: `${who.first_name} ${who.last_name}`,
  role,
  role_id: roleId,
})

const JOEL = person('joel', 'Joel', 'Lead')
const ROSE = person('rose', 'Rose', 'Lead')
const BEN = person('ben', 'Ben', 'Keys')
const ANU = person('anu', 'Anu', 'Vocal')
const MIA = person('mia', 'Mia', 'Member')

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/services/svc']}>
        <Routes>
          <Route path="/services/:serviceId" element={<ServicePlannerPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

const menuOf = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  await user.click(screen.getByRole('button', { name: `Actions for ${name}` }))
  return within(screen.getByRole('menu'))
}

beforeEach(() => {
  db.sheet = null
  db.updates = []
  db.asked = []
  db.standing = 'member'
  db.rights = ['svc.sessions']
  db.team = [
    onRota('ra1', JOEL, 'Worship Leader 1', 'r-wl1'),
    onRota('ra2', ROSE, 'Worship Leader 2', 'r-wl2'),
    onRota('ra3', BEN, 'Keys 1', 'r-keys'),
    onRota('ra4', ANU, 'Backing Vocal 1', 'r-bv1'),
  ]
  db.rows = {
    services: [{ id: 'svc', date: SUNDAY, service_type: 'Malayalam Service', created_at: '', ended_at: null, end_held_at: null, series_id: null, template_id: 't1' }],
    departments: [{ id: 'w', name: 'Worship', color: null, handbook_url: null, is_service_flow: false, is_worship: true, created_at: '', updated_at: '' }],
    department_role_groups: [
      { id: 'g-lead', department_id: 'w', name: 'Worship Leaders', sort_order: 1 },
      { id: 'g-band', department_id: 'w', name: 'Band', sort_order: 2 },
      { id: 'g-bv', department_id: 'w', name: 'Backing Vocals', sort_order: 3 },
    ],
    department_roles: [
      { id: 'r-keys', department_id: 'w', name: 'Keys 1', sort_order: 15, group_id: 'g-band' },
      { id: 'r-wl1', department_id: 'w', name: 'Worship Leader 1', sort_order: 18, group_id: 'g-lead' },
      { id: 'r-wl2', department_id: 'w', name: 'Worship Leader 2', sort_order: 19, group_id: 'g-lead' },
      { id: 'r-bv1', department_id: 'w', name: 'Backing Vocal 1', sort_order: 2, group_id: 'g-bv' },
    ],
    service_template_follows: [{ template_id: 't1', session_key: 'worship 2', role_id: 'r-wl2', group_id: null }],
    // Everybody a planner can put on a session: the picker names people from this list.
    profiles: [JOEL, ROSE, BEN, ANU, MIA].map((p) => ({ id: p.id, first_name: p.first_name, last_name: p.last_name })),
    service_sessions: [
      session('s1', 'Worship 1', '10:00', 0, { follows_role_id: 'r-wl1', assignees: [lead('a1', JOEL, true)] }),
      session('s2', 'Worship 2', '10:25', 1, { assignees: [lead('a2', MIA, false)] }),
      session('s3', 'Sermon', '10:50', 2),
    ],
  }
})

describe('a session that follows the rota', () => {
  // 0380. The Owner: "I should also have option to add from service planner the worship leaders as well
  // (in case there's like a change and the worship leaders are busy to update the rota and al that)".
  it('shows the rota’s leader, says whose word that is, and lets whoever plans the service change who leads', async () => {
    show()
    expect(await screen.findByText('From the Worship rota')).toBeInTheDocument()
    expect(screen.getByText('Joel Lead')).toBeInTheDocument()
    // The planner's own picker is on it, as on a session set by hand.
    expect(screen.getByLabelText('Who leads Worship 1')).toBeInTheDocument()
    expect(screen.getByLabelText('Who leads Sermon')).toBeInTheDocument()
  })

  it('says so when somebody was added in the planner beside the rota’s leader', async () => {
    db.rows.service_sessions = [session('s1', 'Worship 1', '10:00', 0, { follows_group_id: 'g-lead', assignees: [lead('a1', JOEL, true), { ...lead('a9', MIA, false), order_index: 1 }] })]
    show()
    expect(await screen.findByText('From the Worship rota, and added here')).toBeInTheDocument()
    expect(screen.getByText('Joel Lead')).toBeInTheDocument()
    expect(screen.getByLabelText('Who leads Worship 1')).toBeInTheDocument()
  })

  it('shows the rest of the team as the team groups it, and not the leader twice', async () => {
    show()
    const team = within(await screen.findByLabelText('The Worship team on Worship 1'))
    const lines = team.getAllByRole('term').map((t) => `${t.textContent}: ${t.nextElementSibling?.textContent}`)
    expect(lines).toEqual([
      // A leader the session does not follow is with the team, not leading it.
      'Worship Leaders: Rose Lead Worship Leader 2',
      'Band: Ben Keys Keys 1',
      'Backing Vocals: Anu Vocal Backing Vocal 1',
    ])
    expect(team.queryByText('Joel Lead')).toBeNull()
  })

  it('says the rota is empty in the rota’s own terms', async () => {
    db.rows.service_sessions = [session('s1', 'Worship 1', '10:00', 0, { follows_role_id: 'r-wl1' })]
    db.team = []
    show()
    expect(await screen.findByText('Nobody is on the Worship rota as Worship Leader 1 yet')).toBeInTheDocument()
    expect(screen.queryByText('Nobody assigned yet')).toBeNull()
  })

  // 0378. The Owner: "in case we are asked to add a session in between a service while it's running, then
  // we'll have to be able to add who'll be worship leaders etc without having to rely on the rota purely".
  it('while the rota has nobody for it, lets whoever plans the service name who leads', async () => {
    db.rows.service_sessions = [session('s1', 'Worship 1', '10:00', 0, { follows_role_id: 'r-wl1' })]
    db.team = []
    show()
    expect(await screen.findByText('Follows the Worship rota')).toBeInTheDocument()
    expect(screen.getByLabelText('Who leads Worship 1')).toBeInTheDocument()
    expect(screen.queryByText('From the Worship rota')).toBeNull()
  })

  it('with only somebody a planner put there, says it follows and nothing of how long they stay', async () => {
    db.rows.service_sessions = [session('s1', 'Worship 1', '10:00', 0, { follows_role_id: 'r-wl1', assignees: [lead('a9', MIA, false)] })]
    db.team = []
    show()
    expect(await screen.findByText('Follows the Worship rota')).toBeInTheDocument()
    // They stay until a planner takes them off (0380): 0378's "until the rota has somebody" is gone.
    expect(screen.queryByText(/^Until the Worship rota/)).toBeNull()
    expect(screen.getByLabelText('Who leads Worship 1')).toBeInTheDocument()
  })

  it('following a group, is led by everybody in it', async () => {
    db.rows.service_sessions = [session('s1', 'Worship', '10:00', 0, { follows_group_id: 'g-lead', assignees: [lead('a1', JOEL, true), { ...lead('a2', ROSE, true), order_index: 1 }] })]
    show()
    expect(await screen.findByText('From the Worship rota')).toBeInTheDocument()
    const team = within(await screen.findByLabelText('The Worship team on Worship'))
    expect(team.getAllByRole('term').map((t) => t.textContent)).toEqual(['Band', 'Backing Vocals'])
  })

  it('can be set by hand, from its menu, with the names staying', async () => {
    const user = show()
    await screen.findByText('From the Worship rota')
    const menu = await menuOf(user, 'Worship 1')
    const item = menu.getByRole('menuitem', { name: /Set who leads by hand/ })
    expect(item).toHaveTextContent('Stops following the Worship rota. The names stay, for you to change.')
    expect(menu.queryByRole('menuitem', { name: /Take who leads from a rota/ })).toBeNull()
    await user.click(item)
    await waitFor(() => expect(db.updates).toEqual([{ table: 'service_sessions', id: 's1', patch: { follows_role_id: null, follows_group_id: null } }]))
  })
})

describe('a session set by hand', () => {
  it('can take who leads from a rota: the template’s word first, and a warning for whoever is typed in', async () => {
    const user = show()
    await screen.findByLabelText('Who leads Worship 2')
    const menu = await menuOf(user, 'Worship 2')
    expect(menu.queryByRole('menuitem', { name: /Set who leads by hand/ })).toBeNull()
    await user.click(menu.getByRole('menuitem', { name: /Take who leads from a rota/ }))

    const sheet = within(await screen.findByRole('dialog', { name: 'Who leads Worship 2?' }))
    // What the service's template says a session of this name follows.
    await waitFor(() => expect(sheet.getByRole('combobox', { name: 'Take who leads from' })).toHaveTextContent('Worship Leader 2'))
    expect(sheet.getByText('The person typed in as leading it now stays, beside whoever the rota has. Take them off here if they should not.')).toBeInTheDocument()
    await user.click(sheet.getByRole('button', { name: 'Follow the rota' }))

    await waitFor(() => expect(db.updates).toEqual([{ table: 'service_sessions', id: 's2', patch: { follows_role_id: 'r-wl2', follows_group_id: null } }]))
    expect(screen.queryByRole('dialog', { name: 'Who leads Worship 2?' })).toBeNull()
  })

  it('with nothing in the template, opens on what its name alone says: every leader, whatever its number (0378, 0379)', async () => {
    db.rows.service_template_follows = []
    db.rows.service_sessions = [session('s2', 'Worship 2', '10:25', 0, { follow_chosen: true })]
    const user = show()
    await screen.findByLabelText('Who leads Worship 2')
    await user.click((await menuOf(user, 'Worship 2')).getByRole('menuitem', { name: /Take who leads from a rota/ }))
    const sheet = within(await screen.findByRole('dialog', { name: 'Who leads Worship 2?' }))
    await waitFor(() => expect(sheet.getByRole('combobox', { name: 'Take who leads from' })).toHaveTextContent('Everybody in Worship Leaders'))
  })

  it('with nothing in the template for its name, asks, and does not let nothing be chosen', async () => {
    const user = show()
    await screen.findByLabelText('Who leads Sermon')
    await user.click((await menuOf(user, 'Sermon')).getByRole('menuitem', { name: /Take who leads from a rota/ }))
    const sheet = within(await screen.findByRole('dialog', { name: 'Who leads Sermon?' }))
    expect(sheet.getByRole('combobox', { name: 'Take who leads from' })).toHaveTextContent('Choose a team’s role')
    expect(sheet.getByRole('button', { name: 'Follow the rota' })).toBeDisabled()
    // Nobody is typed into it, so there is nothing to warn about.
    expect(sheet.queryByText(/until the rota has somebody/)).toBeNull()

    await user.click(sheet.getByRole('combobox', { name: 'Take who leads from' }))
    await user.click(await screen.findByRole('option', { name: 'Everybody in Worship Leaders' }))
    await user.click(sheet.getByRole('button', { name: 'Follow the rota' }))
    await waitFor(() => expect(db.updates).toEqual([{ table: 'service_sessions', id: 's3', patch: { follows_role_id: null, follows_group_id: 'g-lead' } }]))
  })
})

describe('somebody who reads the running order and does not plan it', () => {
  beforeEach(() => {
    db.rights = []
  })

  it('sees the leader, whose word it is, and the team, and neither way to change it', async () => {
    show()
    expect(await screen.findByText('From the Worship rota')).toBeInTheDocument()
    expect(screen.getByText('Joel Lead')).toBeInTheDocument()
    expect(await screen.findByLabelText('The Worship team on Worship 1')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Actions for Worship 1' })).toBeNull()
    expect(screen.queryByLabelText('Who leads Sermon')).toBeNull()
  })

  // The Owner, told the band showed only to whoever could read the rota: "Show the band to everyone".
  it('on no team and with Team Rota closed to them, sees the band all the same', async () => {
    db.standing = 'church'
    show()
    expect(await screen.findByText('From the Worship rota')).toBeInTheDocument()
    const team = within(await screen.findByLabelText('The Worship team on Worship 1'))
    expect(team.getByText('Ben Keys')).toBeInTheDocument()
    // Asked of the database for this one service, which decides who is told; never read off the rota's own tables.
    expect(db.asked).toContainEqual(['service_follow_teams', { p_service: 'svc' }])
  })

  it('asks for nobody’s rota on a service whose sessions follow nothing', async () => {
    db.rows.service_sessions = [session('s3', 'Sermon', '10:50', 0)]
    show()
    await screen.findAllByText('Sermon')
    expect(db.asked.map(([fn]) => fn)).not.toContain('service_follow_teams')
  })
})

// The Owner, of the planner's Export: "Let's show the band as well in the export".
describe('the exported running order', () => {
  const exported = async () => {
    const user = show()
    await screen.findByLabelText('The Worship team on Worship 1')
    await user.click(screen.getByRole('button', { name: 'Actions for this service' }))
    await user.click(screen.getByRole('menuitem', { name: /Export/ }))
    await screen.findByRole('dialog', { name: 'Export' })
    return db.sheet as ServiceSheet
  }

  it('carries the rest of the team under a session that follows a rota, as the card lists it', async () => {
    const sheet = await exported()
    expect(sheet.sessions.map((s) => s.name)).toEqual(['Worship 1', 'Worship 2', 'Sermon'])
    expect(sheet.sessions[0].leads).toEqual([{ name: 'Joel Lead', note: null }])
    expect(sheet.sessions[0].team).toEqual({
      team: 'Worship',
      lines: [
        { group: 'Worship Leaders', people: [{ name: 'Rose Lead', role: 'Worship Leader 2' }] },
        { group: 'Band', people: [{ name: 'Ben Keys', role: 'Keys 1' }] },
        { group: 'Backing Vocals', people: [{ name: 'Anu Vocal', role: 'Backing Vocal 1' }] },
      ],
    })
  })

  it('says nothing of a team under a session set by hand', async () => {
    const sheet = await exported()
    expect(sheet.sessions[1].team).toBeUndefined()
    expect(sheet.sessions[2].team).toBeUndefined()
  })

  it('carries it for somebody who only reads the running order too', async () => {
    db.rights = []
    const sheet = await exported()
    expect(sheet.sessions[0].team?.lines.map((l) => l.group)).toEqual(['Worship Leaders', 'Band', 'Backing Vocals'])
  })
})
