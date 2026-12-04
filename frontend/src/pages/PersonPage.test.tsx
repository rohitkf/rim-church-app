import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { PersonPage } from './PersonPage'

/*
 * One person, whole (the Owner, 4 December 2026).
 *
 * The page is every part of somebody's record, each shown to whoever holds
 * the right it was always read by. So the thing to hold it to is not what
 * the Owner sees, which is everything, but what somebody with fewer rights
 * does NOT: the part is not drawn and, more to the point, never asked for.
 */

const state = vi.hoisted(() => ({
  rights: new Set<string>(),
  seesAllTeams: false,
  me: 'owner',
  asked: [] as string[],
  nobody: false,
}))

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ seesAllTeams: state.seesAllTeams, ownerId: 'owner', session: { user: { id: state.me } } }),
}))
vi.mock('../lib/usePermissions', () => ({ usePermissions: () => ({ can: (cap: string) => state.rights.has(cap) }) }))
vi.mock('../lib/minors', () => ({ useMinors: () => new Set<string>() }))
vi.mock('../lib/queries', () => ({
  fetchDepartments: () =>
    Promise.resolve([
      { id: 'media', name: 'Media', color: '#a855f7' },
      { id: 'worship', name: 'Worship', color: '#ef4444' },
    ]),
}))
vi.mock('../lib/accountBlocks', async (original) => ({
  ...(await original<typeof import('../lib/accountBlocks')>()),
  fetchAccountBlocks: () => {
    state.asked.push('blocks')
    return Promise.resolve([{ user_id: 'anna', reason: 'Asked to step back for a while', blocked_by: 'owner', blocked_at: '2026-11-30T10:00:00Z' }])
  },
}))
vi.mock('../lib/gettingSetUp', async (original) => ({
  ...(await original<typeof import('../lib/gettingSetUp')>()),
  fetchPeopleSetup: () => {
    state.asked.push('setup')
    return Promise.resolve([{ user_id: 'anna', joined: true, gaps: ['postcode'], notifications: true, completed_at: null }])
  },
}))
vi.mock('../lib/dbs', async (original) => ({
  ...(await original<typeof import('../lib/dbs')>()),
  fetchDbs: () => {
    state.asked.push('dbs')
    return Promise.resolve({
      user_id: 'anna',
      first_name: 'Anna',
      last_name: 'Jacob',
      dob: '1990-03-14',
      has_dbs: true,
      log: [],
      details: {
        kind: 'enhanced',
        certificate_number: '001234567890',
        surname: 'Jacob',
        issued_on: '2025-07-22',
        workforce: 'child',
        update_service: true,
        share_code: null,
        consented_at: '2026-01-01T10:00:00Z',
        consent_wording: 'I agree.',
        verified_at: '2026-02-01T10:00:00Z',
        verified_by: 'owner',
        verified_by_name: 'Rohit Owner',
        status_checked: true,
        certificate_seen: false,
        id_seen: false,
      },
    })
  },
}))
vi.mock('../lib/familyLinks', async (original) => ({
  ...(await original<typeof import('../lib/familyLinks')>()),
  fetchFamilyOf: () => {
    state.asked.push('family')
    return Promise.resolve({
      spouse: [{ id: 'tom', first_name: 'Tom', last_name: 'Jacob', gender: 'male' }],
      children: [],
      parents: [],
      siblings: [],
      written_people: { spouse: [], children: [{ id: 'w1', first_name: 'Joel', last_name: 'Jacob', dob: '2019-11-02', gender: 'male', school: null, year_group: 'Year 2' }], parents: [], siblings: [] },
    })
  },
}))
vi.mock('../lib/personProfile', async (original) => ({
  ...(await original<typeof import('../lib/personProfile')>()),
  fetchPersonCore: () => {
    state.asked.push('core')
    return Promise.resolve(
      state.nobody
        ? null
        : {
            person: { id: 'anna', first_name: 'Anna', last_name: 'Jacob', anniversary: '2014-06-21', avatar_url: null },
            // The database sends the whole date to whoever may have it; the page still asks its own rights.
            birth: { id: 'anna', dob: '1990-03-14', birthday: '03-14' },
            roles: [{ id: 'r1', role_type: 'department_head', department_id: 'media', service_id: null }],
            memberships: [
              { department_id: 'media', member_type: 'core' },
              { department_id: 'worship', member_type: 'guest' },
            ],
          },
    )
  },
  fetchPersonContacts: () => {
    state.asked.push('contacts')
    return Promise.resolve({
      contact: { id: 'anna', email: 'anna@example.test', phone: '+447911123456', emergency_contact_name: 'Tom Jacob', emergency_contact_phone: '+447911654321', emergency_contact_relation: 'spouse' },
      details: { marital_status: 'married', joined_at: '2026-05-06T15:00:00Z', email_confirmed_at: '2026-05-06T16:00:00Z', last_sign_in_at: null },
    })
  },
  fetchPersonHome: () => {
    state.asked.push('home')
    return Promise.resolve({ home: { id: 'h', address_line1: '14 Wilberforce House', address_line2: null, town: 'Manchester', postcode: 'M15 5TQ' }, withParents: false, gender: 'female' })
  },
  fetchPersonSensitive: () => {
    state.asked.push('sensitive')
    return Promise.resolve({ visa_type: 'skilled_worker', has_dbs: true, visa_expiry: '2028-01-08', visa_has_expiry: true, visa_note: 'Waiting on a decision.' })
  },
  fetchPersonServing: () => {
    state.asked.push('serving')
    return Promise.resolve([{ department_id: 'media', role_label: 'Camera 1', is_shadow: false, date: '2020-01-05', service_type: 'English Service' }])
  },
}))

function show(id = 'anna') {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[`/volunteers/${id}`]}>
        <Routes>
          <Route path="/volunteers/:id" element={<PersonPage />} />
          <Route path="/" element={<p>The Dashboard</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const EVERYTHING = ['page.volunteers', 'people.contacts', 'people.ages', 'people.compliance', 'people.family', 'people.onboard', 'people.block', 'app.permissions']

const part = (title: string) => screen.getByRole('heading', { level: 2, name: title }).closest('section')!

beforeEach(() => {
  state.rights = new Set(EVERYTHING)
  state.seesAllTeams = false
  state.me = 'owner'
  state.asked = []
  state.nobody = false
})

describe('somebody’s whole record, for a reader who holds every right', () => {
  it('shows every part of it', async () => {
    show()
    expect(await screen.findByRole('heading', { level: 1, name: 'Anna Jacob' })).toBeInTheDocument()

    const about = within(part('About them'))
    expect(about.getByText('14 March 1990', { exact: false })).toBeInTheDocument()
    expect(await about.findByText('Married')).toBeInTheDocument()
    expect(about.getByText('21 June 2014', { exact: false })).toBeInTheDocument()

    const reach = within(part('How to reach them'))
    expect(await reach.findByRole('link', { name: 'anna@example.test' })).toHaveAttribute('href', 'mailto:anna@example.test')
    expect(await reach.findByText('M15 5TQ')).toBeInTheDocument()
    expect(reach.getByText('Tom Jacob', { exact: false })).toBeInTheDocument()

    const teams = within(part('Teams and roles'))
    expect(await teams.findByRole('link', { name: 'Media' })).toHaveAttribute('href', '/departments/media')
    expect(teams.getByText('Team Head')).toBeInTheDocument()
    expect(teams.getByText('Guest on the team')).toBeInTheDocument()

    const family = within(part('Family'))
    // A relative with an account is a way to their own page.
    expect(await family.findByRole('link', { name: 'Tom Jacob' })).toHaveAttribute('href', '/volunteers/tom')
    expect(family.getByText('Husband')).toBeInTheDocument()
    expect(family.getByText('Joel Jacob', { exact: false })).toBeInTheDocument()

    const status = within(part('Status in the UK and DBS'))
    expect(await status.findByText('Skilled Worker visa')).toBeInTheDocument()
    expect(status.getByText('8 January 2028')).toBeInTheDocument()
    expect(await status.findByText('DBS verified')).toBeInTheDocument()
    expect(status.getByText('001234567890')).toBeInTheDocument()

    const account = within(part('Their account'))
    expect(await account.findByText('Never')).toBeInTheDocument()
    expect(await account.findByText('Still to give: Postcode')).toBeInTheDocument()

    expect(await within(part('On the rota')).findByText('1 day served', { selector: 'dd' })).toBeInTheDocument()
    expect(await screen.findByText(/Blocked on/)).toHaveTextContent('Asked to step back for a while')
    expect(screen.queryByText(/Not on this page for you/)).toBeNull()
  })

  it('leads back to their card, and to what they can do', async () => {
    show()
    expect(await screen.findByRole('link', { name: 'Their card on People' })).toHaveAttribute('href', '/volunteers?q=Anna%20Jacob')
    expect(screen.getByRole('link', { name: 'What they can do' })).toHaveAttribute('href', '/settings/access?tab=person&person=anna')
    expect(screen.getByRole('link', { name: 'Open the family' })).toHaveAttribute('href', '/families?person=anna')
  })
})

describe('the same page for somebody who can only open People', () => {
  beforeEach(() => {
    state.rights = new Set(['page.volunteers'])
  })

  it('never asks for a part its reader has no right to', async () => {
    show()
    expect(await screen.findByRole('heading', { level: 1, name: 'Anna Jacob' })).toBeInTheDocument()
    await within(part('On the rota')).findByText('1 day served', { selector: 'dd' })
    expect([...state.asked].sort()).toEqual(['core', 'serving'])
  })

  it('shows who they are and the teams they are on, and says what is left out', async () => {
    show()
    expect(await screen.findByRole('heading', { level: 2, name: 'Teams and roles' })).toBeInTheDocument()
    for (const hidden of ['How to reach them', 'Family', 'Status in the UK and DBS', 'Their account']) {
      expect(screen.queryByRole('heading', { level: 2, name: hidden })).toBeNull()
    }
    expect(screen.queryByText('Blocked')).toBeNull()
    expect(screen.queryByRole('link', { name: 'What they can do' })).toBeNull()
    expect(screen.getByText(/Not on this page for you/)).toHaveTextContent('their date of birth and age')
  })

  it('gives the birthday without its year, though the whole date arrived', async () => {
    // A preview: the Owner's own data comes back, and the page must still narrow it.
    show()
    const about = within(await screen.findByRole('heading', { level: 2, name: 'About them' }).then((h) => h.closest('section')!))
    expect(about.getByText('Birthday')).toBeInTheDocument()
    expect(about.getByText('14 March')).toBeInTheDocument()
    expect(about.queryByText(/1990/)).toBeNull()
  })
})

describe('who the page opens for', () => {
  it('sends away somebody who cannot open People, and reads nothing', async () => {
    state.rights = new Set(['people.contacts'])
    show()
    expect(await screen.findByText('The Dashboard')).toBeInTheDocument()
    expect(state.asked).toEqual([])
  })

  it('opens for somebody who sees every team', async () => {
    state.rights = new Set()
    state.seesAllTeams = true
    show()
    expect(await screen.findByRole('heading', { level: 1, name: 'Anna Jacob' })).toBeInTheDocument()
  })

  it('says so when nobody has that address', async () => {
    state.nobody = true
    show('gone')
    expect(await screen.findByText(/Nobody has an account by that address/)).toBeInTheDocument()
  })

  it('points somebody looking at themselves to where their own details are changed', async () => {
    state.me = 'anna'
    show()
    expect(await screen.findByRole('link', { name: 'Change your own details' })).toHaveAttribute('href', '/settings/profile')
    expect(screen.getByText('You')).toBeInTheDocument()
  })
})
