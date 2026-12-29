import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ChecklistsIndexPage } from './ChecklistsIndexPage'

/*
 * The reminder and the teams' lights wait for the call time (0374).
 *
 * The Owner, looking at Checklists two days before a service: "the remind
 * everyone button as well as the toggles are inactive or disabled for
 * everyone else except owner right ? (Until call time). Show even a
 * countdown timer if needed to know when it'll start getting activated".
 *
 * They were not: an Admin could turn a light early, and the reminder waited
 * for nothing. So: held for everybody but the Owner, with the page saying
 * when, and saying to the Owner that nobody else is let through yet.
 */
const SUNDAY = '2026-09-06'
const MEDIA = 'media'

const who = vi.hoisted(() => ({
  isAdmin: false,
  isSuperAdmin: false,
  isOverwatch: false,
  rights: new Set<string>(),
  /** Rights held for one team at a time, not for every team at once. */
  teamRights: new Set<string>(),
  /** On the rota for Sound as well, called an hour after Media. */
  sound: false,
  onNoTeam: false,
  /** The service is over; `inGrace`, by less than the grace time. */
  ended: false,
  inGrace: false,
}))

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({
    session: { user: { id: 'me' } },
    isAdmin: who.isAdmin,
    isSuperAdmin: who.isSuperAdmin,
    isOverwatch: who.isOverwatch,
    isDepartmentHead: () => false,
    previewCoordinates: null,
  }),
}))
vi.mock('../lib/usePermissions', () => ({ usePermissions: () => ({ can: (cap: string, where?: { departmentId?: string | null }) => who.rights.has(cap) || (!!where?.departmentId && who.teamRights.has(cap)) }) }))

vi.mock('../lib/queries', () => ({
  fetchDepartments: () =>
    Promise.resolve([
      { id: MEDIA, name: 'Media', color: '#fff', is_service_flow: false },
      { id: 'sound', name: 'Sound', color: '#fff', is_service_flow: false },
    ]),
  fetchServices: () => Promise.resolve([{ id: 'svc', date: SUNDAY, service_type: 'English', created_at: '' }]),
  fetchRotaAssignments: () =>
    Promise.resolve(who.onNoTeam ? [] : [
      ...(who.sound
        ? [{ id: 'a2', service_id: 'svc', department_id: 'sound', user_id: 'x', role_label: 'Mixer', role_id: 'mix', profile: null, department: { id: 'sound', name: 'Sound', color: '#fff' } }]
        : []),
      {
        id: 'a1',
        service_id: 'svc',
        department_id: MEDIA,
        user_id: 'me',
        role_label: 'Camera Operator 1',
        role_id: 'cam1',
        profile: { id: 'me', first_name: 'Rohit', last_name: 'K' },
        department: { id: MEDIA, name: 'Media', color: '#fff' },
      },
    ]),
  fetchRoleChecklistItems: () => Promise.resolve([{ id: 'i1', role_id: 'cam1', department_id: MEDIA, label: 'Check batteries', sort_order: 0, phase: 'pre' }]),
  fetchRotaProgress: () => Promise.resolve([]),
  fetchOwnMemberships: () => Promise.resolve(who.onNoTeam ? [] : [{ department_id: MEDIA, member_type: 'core' }]),
}))
vi.mock('../lib/teamReadiness', async (original) => ({
  ...(await original<typeof import('../lib/teamReadiness')>()),
  fetchTeamReadiness: () => Promise.resolve([]),
}))

// Media is due at half six that morning.
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    from: () => ({
      select: () => ({ in: () => Promise.resolve({ data: [{ department_id: MEDIA, on_date: SUNDAY, call_time: '06:30:00' }, { department_id: 'sound', on_date: SUNDAY, call_time: '07:30:00' }], error: null }) }),
      upsert: () => Promise.resolve({ error: null }),
    }),
    rpc: () => Promise.resolve({ data: 0, error: null }),
  },
}))

vi.mock('../lib/useFinishedServices', () => ({
  useFinishedServices: () => ({ isFinished: () => who.ended, afterServiceOpenUntil: (_id: string, minutes: number) => (who.ended && (minutes === 120 || who.inGrace) ? Date.now() + 60_000 : null), afterServiceOpensAt: () => null, startsAt: () => null, now: Date.now() }),
}))
vi.mock('../lib/appSettings', async () => {
  const { DISPLAY_DEFAULTS } = await import('../lib/display')
  return { useDisplay: () => DISPLAY_DEFAULTS, useAppSettings: () => ({ rota_window_days: 14, edit_grace_minutes: 60, after_service_checklist_minutes: 120 }) }
})

function show() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <ChecklistsIndexPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function freezeAt(iso: string) {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  vi.setSystemTime(new Date(iso))
}

const RUNS = ['day.nudge', 'day.ready']
const remind = () => screen.findByRole('button', { name: 'Remind whoever hasn’t finished' })
const noReminder = () => screen.queryByRole('button', { name: /^Remind whoever/ })
const light = () => screen.findByRole('switch', { name: 'Media ready for service' })

beforeEach(() => {
  who.isAdmin = false
  who.isSuperAdmin = false
  who.rights = new Set()
  Object.assign(who, { isOverwatch: false, teamRights: new Set(), sound: false, onNoTeam: false, ended: false, inGrace: false })
})
afterEach(() => vi.useRealTimers())

describe('before the call time', () => {
  beforeEach(() => freezeAt(`${SUNDAY}T05:00:00`))

  it('holds the light for an Admin and shows no reminder, and says when they come', async () => {
    who.isAdmin = true
    who.rights = new Set(RUNS)
    show()
    expect(await light()).toBeDisabled()
    expect(noReminder()).toBeNull()
    expect(screen.getByText(/^The teams’ ready lights open and the reminder appears at the call time: 06:30 on /)).toBeInTheDocument()
    expect(screen.getByText('Opens at 06:30, the team’s call time')).toBeInTheDocument()
  })

  it('lets the Owner turn a light, tells them nobody else can yet, and shows them no reminder either (0454)', async () => {
    who.isAdmin = true
    who.isSuperAdmin = true
    who.rights = new Set(RUNS)
    show()
    expect(await light()).toBeEnabled()
    expect(noReminder()).toBeNull()
    expect(screen.getByText(/^The teams’ ready lights are open to you now, as the Owner\. For everybody else they open at the call time: 06:30 on .* The reminder appears then too\.$/)).toBeInTheDocument()
  })

  it('says only what somebody has: a light and no reminder', async () => {
    who.rights = new Set(['day.ready'])
    show()
    expect(await light()).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Remind whoever hasn’t finished' })).toBeNull()
    expect(screen.getByText(/^The teams’ ready lights open at the call time: 06:30 on /)).toBeInTheDocument()
  })

  it('says nothing about either to somebody who has neither', async () => {
    show()
    expect(await screen.findByText('Check batteries')).toBeInTheDocument()
    expect(screen.queryByText(/ready lights open at/)).toBeNull()
    expect(screen.queryByText(/The reminder appears at/)).toBeNull()
    // Their own list still says when it opens, as it always did.
    await waitFor(() => expect(screen.getByText(/opens at 06:30 on .*when your team is called in/i)).toBeInTheDocument())
  })
})

describe('from the call time', () => {
  beforeEach(() => freezeAt(`${SUNDAY}T06:31:00`))

  it('opens both to whoever runs the day, and stops saying when', async () => {
    who.isAdmin = true
    who.rights = new Set(RUNS)
    show()
    expect(await remind()).toBeEnabled()
    expect(await light()).toBeEnabled()
    expect(screen.queryByText(/the call time:/)).toBeNull()
    expect(screen.getByText('Not ready yet')).toBeInTheDocument()
  })
})

describe('one team called and another still to come', () => {
  beforeEach(() => {
    freezeAt(`${SUNDAY}T06:45:00`)
    Object.assign(who, { sound: true, isAdmin: true, rights: new Set(RUNS) })
  })

  it('has the reminder for an Admin, and says only when the next lights open', async () => {
    show()
    expect(await remind()).toBeEnabled()
    expect(screen.getByText(/^The teams’ ready lights open at the next call time: 07:30 on /)).toBeInTheDocument()
    expect(screen.queryByText(/reminder appears/)).toBeNull()
  })

  it('says the same to the Owner, whose lights do not wait', async () => {
    who.isSuperAdmin = true
    show()
    expect(await remind()).toBeEnabled()
    expect(screen.getByText(/For everybody else they open at the next call time: 07:30 on [^.]*\.$/)).toBeInTheDocument()
    expect(screen.queryByText(/reminder appears/)).toBeNull()
  })

  it('has nothing to say to somebody with the reminder and no lights', async () => {
    who.isAdmin = false
    who.rights = new Set(['day.nudge'])
    show()
    expect(await remind()).toBeEnabled()
    expect(screen.queryByText(/call time:/)).toBeNull()
  })

  it('says the first of two times before either has come', async () => {
    freezeAt(`${SUNDAY}T05:00:00`)
    show()
    expect(await screen.findByText(/^The teams’ ready lights open and the reminder appears at the first call time: 06:30 on /)).toBeInTheDocument()
  })
})

describe('whoever runs two teams at a service', () => {
  beforeEach(() => {
    freezeAt(`${SUNDAY}T06:31:00`)
    who.sound = true
    who.teamRights = new Set(['day.nudge', 'day.verify'])
  })

  it('has a reminder for each, there from that team’s own call time', async () => {
    show()
    expect(await screen.findByRole('button', { name: 'Remind whoever hasn’t finished in Media' })).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Remind whoever hasn’t finished in Sound' })).toBeNull()
  })

  it('keeps them for the grace time after the service, as the database does, and no longer', async () => {
    who.ended = true
    who.inGrace = true
    show()
    expect(await screen.findByRole('button', { name: 'Remind whoever hasn’t finished in Media' })).toBeInTheDocument()
  })

  it('takes them away while packing up is still open, once that is over', async () => {
    who.ended = true
    show()
    expect(await screen.findByText(/checklist stays/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Remind/ })).toBeNull()
  })
})

describe('somebody who watches and is on no team', () => {
  it('is told why the page is empty for them', async () => {
    freezeAt(`${SUNDAY}T05:00:00`)
    who.onNoTeam = true
    who.isOverwatch = true
    show()
    expect(await screen.findByText(/so it is empty for you/)).toBeInTheDocument()
    expect(screen.queryByText(/once the rota puts you on a role/)).toBeNull()
  })
})

describe('a service on the page', () => {
  it('is a card of its own, as on Team Rota', async () => {
    freezeAt(`${SUNDAY}T05:00:00`)
    show()
    const heading = await screen.findByRole('heading', { level: 3, name: 'English' })
    const card = heading.closest('section')!
    expect(card.className).toContain('rounded-[var(--radius-tile)]')
    expect(card.className).toContain('bg-surface-lowest')
  })
})
