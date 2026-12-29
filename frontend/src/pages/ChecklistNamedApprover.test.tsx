import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ChecklistsIndexPage } from './ChecklistsIndexPage'
import type { FinalApprover } from '../lib/finalApprovers'
import { openParts } from '../test/checklistParts'

/*
 * Somebody the church named to give the final approval (0410).
 *
 * They are on no team and not on the rota. Named for the after-service
 * part, they see every team's list as the sign-off team does, and the
 * Sign-off box is theirs on the packing-up items only; taking an approval
 * back waits for that right as well. Not named, the page has nothing for
 * them. Laid out as ChecklistAfterService.test is.
 */
const SUNDAY = '2026-09-06'
const MEDIA = 'media'

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ session: { user: { id: 'me' } }, isAdmin: false, isDepartmentHead: () => false }),
}))

const named = vi.hoisted(() => ({ approver: null as FinalApprover | null, progress: [] as { assignment_id: string; item_id: string; status: string }[] }))
vi.mock('../lib/useMyFinalApproval', () => ({ useMyFinalApproval: () => ({ approver: named.approver, settled: true }) }))

vi.mock('../lib/queries', () => ({
  fetchDepartments: () => Promise.resolve([{ id: MEDIA, name: 'Media', color: '#fff', is_service_flow: false }]),
  fetchServices: () => Promise.resolve([{ id: 'svc', date: SUNDAY, service_type: 'English', created_at: '' }]),
  fetchRotaAssignments: () =>
    Promise.resolve([
      {
        id: 'a1',
        service_id: 'svc',
        department_id: MEDIA,
        user_id: 'grace',
        role_label: 'Camera Operator 1',
        role_id: 'cam1',
        profile: { id: 'grace', first_name: 'Grace', last_name: 'Mensah' },
        department: { id: MEDIA, name: 'Media', color: '#fff' },
      },
    ]),
  fetchRoleChecklistItems: () =>
    Promise.resolve([
      { id: 'i1', role_id: 'cam1', department_id: MEDIA, label: 'Check batteries', sort_order: 0, phase: 'pre' },
      { id: 'i2', role_id: 'cam1', department_id: MEDIA, label: 'Pack the camera away', sort_order: 0, phase: 'post' },
    ]),
  fetchRotaProgress: () => Promise.resolve(named.progress),
  fetchTeamReadiness: () => Promise.resolve([]),
  fetchOwnMemberships: () => Promise.resolve([]),
}))

vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        in: () => Promise.resolve({ data: [{ department_id: MEDIA, on_date: SUNDAY, call_time: '06:30:00' }], error: null }),
      }),
      upsert: () => Promise.resolve({ error: null }),
    }),
  },
}))

// Twenty minutes before a 13:00 end: both halves of a list are open.
vi.mock('../lib/useFinishedServices', () => ({
  useFinishedServices: () => ({
    isFinished: () => false,
    afterServiceOpenUntil: () => null,
    afterServiceOpensAt: () => new Date(`${SUNDAY}T12:40:00`).getTime(),
    startsAt: () => null,
    now: Date.now(),
  }),
}))

vi.mock('../lib/appSettings', async () => {
  const { DISPLAY_DEFAULTS } = await import('../lib/display')
  return {
    useDisplay: () => DISPLAY_DEFAULTS,
    useAppSettings: () => ({ rota_window_days: 14, after_service_checklist_minutes: 120, after_service_checklist_opens_minutes: 20 }),
  }
})

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <ChecklistsIndexPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const after: FinalApprover = { user_id: 'me', signs_pre: false, signs_during: false, signs_post: true, may_undo: false }
const verified = (itemId: string, status = 'head_verified') => ({ assignment_id: 'a1', item_id: itemId, status })

/** Somebody else's role arrives folded: open it and hand back its two rows. */
async function openRole() {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  await user.click(await screen.findByRole('button', { name: /Camera Operator 1/ }))
  await openParts()
  return {
    pack: (await screen.findByText('Pack the camera away')).closest('li')!,
    batteries: screen.getByText('Check batteries').closest('li')!,
  }
}

afterEach(() => vi.useRealTimers())

describe('somebody named to give the final approval', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date(`${SUNDAY}T12:45:00`))
    named.approver = after
    named.progress = [verified('i1'), verified('i2')]
  })

  it('signs the part they were named for, and no other', async () => {
    show()
    expect(await screen.findByText('For your sign-off')).toBeInTheDocument()
    const { pack, batteries } = await openRole()
    expect(within(pack).getByRole('checkbox', { name: /Sign-off/ })).toBeEnabled()
    expect(within(batteries).getByRole('checkbox', { name: /Sign-off/ })).toBeDisabled()
    // The other two signatures are never theirs.
    expect(within(pack).getByRole('checkbox', { name: /Done/ })).toBeDisabled()
    expect(within(pack).getByRole('checkbox', { name: /Head\/Coordinator/ })).toBeDisabled()
  })

  it('cannot take a final approval back without that right', async () => {
    named.progress = [verified('i1'), verified('i2', 'coordinator_verified')]
    show()
    const { pack } = await openRole()
    const box = within(pack).getByRole('checkbox', { name: /Sign-off/ })
    expect(box).toBeChecked()
    expect(box).toBeDisabled()
  })

  it('takes one back when they may undo', async () => {
    named.approver = { ...after, may_undo: true }
    named.progress = [verified('i1'), verified('i2', 'coordinator_verified')]
    show()
    const { pack } = await openRole()
    expect(within(pack).getByRole('checkbox', { name: /Sign-off/ })).toBeEnabled()
  })

  it('sees nothing of other teams when not named', async () => {
    named.approver = null
    show()
    await waitFor(() => expect(screen.queryByText(/Loading/)).not.toBeInTheDocument())
    expect(screen.queryByText('Camera Operator 1')).not.toBeInTheDocument()
    expect(screen.queryByText('For your sign-off')).not.toBeInTheDocument()
  })
})
