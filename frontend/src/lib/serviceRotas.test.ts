import { beforeEach, describe, expect, it, vi } from 'vitest'

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }))
vi.mock('./supabaseClient', () => ({ supabase: { rpc } }))

import { fetchServiceRotas, roleWords, setServiceRotaTeams, sheetRotas } from './serviceRotas'
import migration from '../../../supabase/migrations/0406_a_service_shows_the_rotas_its_planner_chooses.sql?raw'

beforeEach(() => rpc.mockReset())

const answer = {
  chosen: ['w', 'm'],
  teams: [
    {
      id: 'w',
      name: 'Worship',
      color: '#7c3aed',
      lines: [
        { group: 'Band', people: [{ name: 'Ben Thomas', role: 'Keys', shadow: false }, { name: 'Ann Roy', role: 'Keys', shadow: true }] },
        { group: null, people: [{ name: 'Sam Paul', role: '', shadow: false }] },
      ],
    },
    { id: 'm', name: 'Media', color: null, lines: [] },
  ],
}

describe('the rotas a service shows under its running order (0406)', () => {
  it('reads them in one call, for one service', async () => {
    rpc.mockResolvedValue({ data: answer, error: null })
    const got = await fetchServiceRotas('svc')
    expect(rpc).toHaveBeenCalledWith('service_rotas', { p_service: 'svc' })
    expect(got.chosen).toEqual(['w', 'm'])
    expect(got.teams[0].lines[0].people[1].shadow).toBe(true)
    expect(migration).toContain("public.can_open_page(auth.uid(), 'service-planner')")
  })

  it('answers nothing rather than failing when the database says nothing', async () => {
    rpc.mockResolvedValue({ data: null, error: null })
    expect(await fetchServiceRotas('svc')).toEqual({ chosen: [], teams: [] })
  })

  it('says a role with whoever is shadowing it', () => {
    expect(roleWords({ name: 'Ben', role: 'Keys', shadow: false })).toBe('Keys')
    expect(roleWords({ name: 'Ann', role: 'Keys', shadow: true })).toBe('Keys, shadowing')
    expect(roleWords({ name: 'Sam', role: '', shadow: true })).toBe('Shadowing')
    expect(roleWords({ name: 'Sam', role: '  ', shadow: false })).toBe('')
  })

  it('goes onto the sheet as the session teams do, a team with nobody on said so', () => {
    expect(sheetRotas(answer.teams)).toEqual([
      {
        team: 'Worship',
        lines: [
          { group: 'Band', people: [{ name: 'Ben Thomas', role: 'Keys' }, { name: 'Ann Roy', role: 'Keys, shadowing' }] },
          { group: null, people: [{ name: 'Sam Paul', role: '' }] },
        ],
      },
      { team: 'Media', lines: [] },
    ])
  })

  it('is chosen in one call, for this service or the rest of its repeat too', async () => {
    rpc.mockResolvedValue({ data: { services: 3 }, error: null })
    expect(await setServiceRotaTeams('svc', ['w', 'm'], true)).toBe(3)
    expect(rpc).toHaveBeenCalledWith('set_service_rota_teams', { p_service: 'svc', p_teams: ['w', 'm'], p_later: true })
  })
})
