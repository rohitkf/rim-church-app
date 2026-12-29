import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ChecklistsIndexPage } from './ChecklistsIndexPage'
import { openParts } from '../test/checklistParts'

/*
 * After the service, the packing-up half stays open for a while (0115)
 * and the setting-up half does not.
 *
 * Adapted from ChecklistWindow.test: the whole point of the window: a box that cannot be ticked from an
 * armchair, and a page that says when it can be.
 *
 * The clock is frozen on the morning of the service and moved across the
 * team's call time, which is the only interesting line in the day.
 */
const SUNDAY = '2026-09-06'
const MEDIA = 'media'

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({
    session: { user: { id: 'me' } },
    isAdmin: false,
    isDepartmentHead: () => false,
  }),
}))

vi.mock('../lib/queries', () => ({
  fetchDepartments: () =>
    Promise.resolve([{ id: MEDIA, name: 'Media', color: '#fff', is_service_flow: false }]),
  fetchServices: () => Promise.resolve([{ id: 'svc', date: SUNDAY, service_type: 'English', created_at: '' }, ...clock.later]),
  fetchRotaAssignments: () =>
    Promise.resolve([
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
  fetchRoleChecklistItems: () =>
    Promise.resolve([
      {
        id: 'i1',
        role_id: 'cam1',
        department_id: MEDIA,
        label: 'Check batteries',
        sort_order: 0,
        phase: 'pre',
      },
      {
        id: 'i2',
        role_id: 'cam1',
        department_id: MEDIA,
        label: 'Pack the camera away',
        sort_order: 0,
        phase: 'post',
      },
    ]),
  fetchRotaProgress: () => Promise.resolve(clock.progress),
  fetchOwnMemberships: () =>
    Promise.resolve(([MEDIA]).map((department_id: string) => ({ department_id, member_type: 'core' }))),
}))

// The call time itself: Media is due at half six that morning.
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        in: () =>
          Promise.resolve({
            data: [{ department_id: MEDIA, on_date: SUNDAY, call_time: '06:30:00' }],
            error: null,
          }),
      }),
      upsert: () => Promise.resolve({ error: null }),
    }),
  },
}))

const clock = vi.hoisted(() => ({
  ended: true,
  openUntil: null as number | null,
  opensAt: null as number | null,
  later: [] as { id: string; date: string; service_type: string; created_at: string }[],
  progress: [] as { id: string; assignment_id: string; item_id: string; status: string }[],
  untilApproved: undefined as boolean | undefined,
}))
vi.mock('../lib/useFinishedServices', () => ({
  useFinishedServices: () => ({
    isFinished: () => clock.ended,
    afterServiceOpenUntil: () => clock.openUntil,
    afterServiceOpensAt: () => clock.opensAt,
    startsAt: () => null,
    endsAt: () => new Date(`${SUNDAY}T13:00:00`).getTime(),
    now: Date.now(),
  }),
}))

// The pages' display preferences, at the app's own defaults.
vi.mock('../lib/appSettings', async () => {
  const { DISPLAY_DEFAULTS } = await import('../lib/display')
  return {
    useDisplay: () => DISPLAY_DEFAULTS,
    useAppSettings: () => ({ rota_window_days: 14, after_service_checklist_minutes: 120, after_service_checklist_opens_minutes: 20, after_service_checklist_until_approved: clock.untilApproved }),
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

afterEach(() => vi.useRealTimers())

describe('the after-the-service checklist', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date(`${SUNDAY}T13:30:00`))
    clock.ended = true
    Object.assign(clock, { later: [], progress: [], untilApproved: undefined })
    // Twenty minutes before a 13:00 end.
    clock.opensAt = new Date(`${SUNDAY}T12:40:00`).getTime()
  })

  it('stays open after the service has ended, while the before half is closed', async () => {
    clock.openUntil = new Date(`${SUNDAY}T15:00:00`).getTime()
    show()
    expect(await screen.findByText('Pack the camera away')).toBeInTheDocument()
    // The one part with work left in it is open, and the rest is not.
    expect(screen.getByRole('button', { name: /^After the service/ })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: /^Before the service/ })).toHaveAttribute('aria-expanded', 'false')
    await openParts()
    expect(screen.getByText(/checklist stays\s+open until/)).toBeInTheDocument()

    const pack = screen.getByText('Pack the camera away').closest('li')!
    const batteries = screen.getByText('Check batteries').closest('li')!
    expect(within(pack).getByRole('checkbox', { name: /Done/ })).toBeEnabled()
    expect(within(batteries).getByRole('checkbox', { name: /Done/ })).toBeDisabled()
  })

  it('folds the service away once that window has closed too', async () => {
    clock.openUntil = null
    show()
    await waitFor(() => expect(screen.getByText(/Finished · closed/)).toBeInTheDocument())
    expect(screen.queryByText(/The service has ended/)).not.toBeInTheDocument()
  })

  /*
   * And not before (0147): packing away cannot be ticked while the
   * service is still running, only from twenty minutes before its end.
   */
  it('stays locked while the service runs, and says when it opens', async () => {
    vi.setSystemTime(new Date(`${SUNDAY}T12:00:00`))
    clock.ended = false
    clock.openUntil = null
    show()
    await openParts()
    const pack = screen.getByText('Pack the camera away').closest('li')!
    const batteries = screen.getByText('Check batteries').closest('li')!
    expect(within(pack).getByRole('checkbox', { name: /Done/ })).toBeDisabled()
    expect(screen.getByText(/Opens at .*20 minutes before the service ends/)).toBeInTheDocument()
    // The before half is the one that is open now.
    expect(within(batteries).getByRole('checkbox', { name: /Done/ })).toBeEnabled()
  })

  it('opens twenty minutes before the end, while the service is still on', async () => {
    vi.setSystemTime(new Date(`${SUNDAY}T12:45:00`))
    clock.ended = false
    clock.openUntil = null
    show()
    await openParts()
    const pack = screen.getByText('Pack the camera away').closest('li')!
    expect(within(pack).getByRole('checkbox', { name: /Done/ })).toBeEnabled()
    expect(screen.queryByText(/Opens at/)).not.toBeInTheDocument()
  })

  it('stays shut for a service with no end to count back from', async () => {
    vi.setSystemTime(new Date(`${SUNDAY}T12:00:00`))
    clock.ended = false
    clock.openUntil = null
    clock.opensAt = null
    show()
    await openParts()
    const pack = screen.getByText('Pack the camera away').closest('li')!
    expect(within(pack).getByRole('checkbox', { name: /Done/ })).toBeDisabled()
    expect(screen.getByText(/when End service is pressed/)).toBeInTheDocument()
  })

  /* 0452: it waits for its final approval, not for the clock. */
  describe('kept open until its final approval', () => {
    const signed = (status: string) => [{ id: 'p2', assignment_id: 'a1', item_id: 'i2', status }]
    beforeEach(() => {
      vi.setSystemTime(new Date('2026-09-10T09:00:00'))
      clock.untilApproved = true
      clock.openUntil = null
      clock.later = [{ id: 'next', date: '2026-09-13', service_type: 'Malayalam', created_at: '' }]
    })

    it('is still there, and can be ticked, days after the service', async () => {
      show()
      expect(await screen.findByText('After the service · 0 of 1 approved')).toBeInTheDocument()
      expect(screen.getByText(/stays open until every line on it is signed off/)).toBeInTheDocument()
      const row = (label: string) => within(screen.getByText(label).closest('li')!).getByRole('checkbox', { name: /Done/, hidden: true })
      expect(row('Pack the camera away')).toBeEnabled()
      expect(row('Check batteries')).toBeDisabled()
    })

    it('closes with its last sign-off', async () => {
      clock.progress = signed('coordinator_verified')
      show()
      // Nothing is open there, so Finished arrives shut.
      const finished = await screen.findByRole('button', { name: /Finished services/ })
      expect(finished).toHaveAttribute('aria-expanded', 'false')
      expect(screen.queryByText(/of 1 approved/)).not.toBeInTheDocument()
      expect(screen.queryByText(/The service has ended/)).not.toBeInTheDocument()
    })

    it('goes by the clock when the church says so: a day gone by is not on the page', async () => {
      clock.untilApproved = false
      show()
      await waitFor(() => expect(screen.getByText(/Your checklist appears here|no role on the rota/)).toBeInTheDocument())
      expect(screen.queryByText('Pack the camera away')).not.toBeInTheDocument()
    })
  })
})
