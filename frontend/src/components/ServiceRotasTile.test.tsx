import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const { rpc, departments } = vi.hoisted(() => ({ rpc: vi.fn(), departments: vi.fn() }))
vi.mock('../lib/supabaseClient', () => ({ supabase: { rpc } }))
vi.mock('../lib/queries', () => ({ fetchDepartments: departments }))
vi.mock('../lib/useErrorText', () => ({ useErrorText: () => (_err: unknown, fallback: string) => fallback }))

import { ServiceRotasTile } from './ServiceRotasTile'
import type { ServiceRotas } from '../lib/serviceRotas'

const rotas: ServiceRotas = {
  chosen: ['w'],
  teams: [
    {
      id: 'w',
      name: 'Worship',
      color: '#7c3aed',
      lines: [{ group: 'Band', people: [{ name: 'Ben Thomas', role: 'Keys', shadow: false }, { name: 'Ann Roy', role: 'Keys', shadow: true }] }],
    },
  ],
}

function show(props: Partial<Parameters<typeof ServiceRotasTile>[0]> = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <ServiceRotasTile serviceId="svc" rotas={rotas} canChoose={false} inRepeat={false} {...props} />
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

beforeEach(() => {
  rpc.mockReset()
  departments.mockResolvedValue([
    { id: 'm', name: 'Media' },
    { id: 'w', name: 'Worship' },
  ])
})

describe('the teams’ rotas at the foot of the running order', () => {
  it('shows each chosen team’s rota to whoever reads it, with no way to change it', () => {
    show()
    const worship = screen.getByRole('region', { name: 'Worship rota' })
    expect(within(worship).getByText('Band')).toBeInTheDocument()
    expect(within(worship).getByText('Ben Thomas')).toBeInTheDocument()
    expect(within(worship).getByText('Keys, shadowing')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /teams/ })).toBeNull()
  })

  it('is not there at all for a reader when no team is chosen', () => {
    show({ rotas: { chosen: [], teams: [] } })
    expect(screen.queryByText('Team rotas')).toBeNull()
  })

  it('says a team with nobody on it so', () => {
    show({ rotas: { chosen: ['m'], teams: [{ id: 'm', name: 'Media', color: null, lines: [] }] } })
    expect(screen.getByText('Nobody on the rota for this service yet.')).toBeInTheDocument()
  })

  it('lets whoever plans it choose teams: the ones shown keep their place, and the repeat can share it', async () => {
    rpc.mockResolvedValue({ data: { services: 4 }, error: null })
    const user = show({ canChoose: true, inRepeat: true })
    await user.click(screen.getByRole('button', { name: 'Change teams' }))
    expect(await screen.findByRole('checkbox', { name: 'Worship' })).toBeChecked()
    await user.click(screen.getByRole('checkbox', { name: 'Media' }))
    await user.click(screen.getByRole('checkbox', { name: 'Also for the later services in this repeat' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(rpc).toHaveBeenCalledWith('set_service_rota_teams', { p_service: 'svc', p_teams: ['w', 'm'], p_later: true })
    expect(await screen.findByText('Saved for this service and the next 3 in the repeat.')).toBeInTheDocument()
  })

  it('offers no repeat for a service that is not in one', async () => {
    const user = show({ canChoose: true, rotas: { chosen: [], teams: [] } })
    expect(screen.getByText(/Show a team’s rota for this service here/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Choose teams' }))
    await screen.findByRole('checkbox', { name: 'Media' })
    expect(screen.queryByRole('checkbox', { name: /repeat/ })).toBeNull()
  })
})
