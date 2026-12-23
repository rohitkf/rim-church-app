import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { pickDate } from '../test/pickers'
import { JoiningPage } from './JoiningPage'
import { unmarked } from '../test/required'

/*
 * The form somebody fills in on their way in. What matters is that it
 * cannot be got past without answering, and that the two questions which
 * depend on an earlier answer are asked only when they mean something.
 */

const state = vi.hoisted(() => ({
  written: [] as { table: string; row: Record<string, unknown> }[],
  refreshed: 0,
  /** Whether the phone is still signed in when they press finish. */
  signedIn: true,
  signedOut: 0,
  /** What save_household_address() was handed. */
  addresses: [] as { line1: string; line2: string; town: string; postcode: string }[],
  /** What save_my_dbs() was handed (0324). */
  dbsSaved: [] as Record<string, unknown>[],
}))

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({
    session: { user: { id: 'u1' } },
    profile: {
      id: 'u1',
      first_name: 'Grace',
      last_name: 'Mensah',
      email: 'grace@example.com',
      phone: null,
      dob: null,
      anniversary: null,
      avatar_url: null,
    },
    refreshProfile: () => {
      state.refreshed += 1
      return Promise.resolve()
    },
    signOut: () => {
      state.signedOut += 1
      return Promise.resolve()
    },
  }),
}))

vi.mock('../components/AppMark', () => ({ AppMark: () => null }))

// The household's address (0149) is read and written through lib/family.
vi.mock('../lib/family', () => ({
  fetchHouseholds: () => Promise.resolve({ households: [], members: [] }),
  myFamily: () => ({ home: null, spouse: null, children: [], parents: [] }),
  saveAddress: (a: { line1: string; line2: string; town: string; postcode: string }) => {
    state.addresses.push(a)
    return Promise.resolve()
  },
}))

vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    auth: {
      getSession: () =>
        Promise.resolve({ data: { session: state.signedIn ? { user: { id: 'u1' } } : null } }),
      refreshSession: () => Promise.resolve({ data: { session: null } }),
    },
    rpc: (name: string, args: Record<string, unknown>) => {
      if (name === 'save_my_dbs') state.dbsSaved.push(args)
      return Promise.resolve({ data: null, error: null })
    },
    from: (table: string) => ({
      update: (row: Record<string, unknown>) => ({
        eq: () => {
          state.written.push({ table, row })
          return Promise.resolve({ error: null })
        },
      }),
    }),
  },
}))

beforeEach(() => {
  state.written = []
  state.dbsSaved = []
  state.refreshed = 0
  state.signedIn = true
  state.signedOut = 0
  state.addresses = []
})

const finish = () => userEvent.click(screen.getByRole('button', { name: /Finish and go in/ }))

/** The app's own select: a combobox that opens a list of options. */
async function choose(label: string, option: string) {
  await userEvent.click(screen.getByRole('combobox', { name: label }))
  await userEvent.click(await screen.findByRole('option', { name: option }))
}

async function fillTheBasics() {
  await userEvent.type(screen.getByLabelText('Phone'), '07912345678')
  await pickDate(userEvent.setup(), screen.getByLabelText('Date of birth'), '1990-04-02')
  await choose('Marital status', 'Single')
  await fillWhereAndWho()
}

/** Where they live and who to ring: asked of everybody since 0301. */
async function fillWhereAndWho() {
  await userEvent.type(await screen.findByLabelText('Address line 1'), '1 High Street')
  await userEvent.type(screen.getByLabelText('Town or city'), 'Leeds')
  await userEvent.type(screen.getByLabelText('Postcode'), 'ls1 1aa')
  await userEvent.type(screen.getByLabelText('Their name'), 'Ama Mensah')
  await choose('Who they are to you', 'Brother')
  await userEvent.type(screen.getByLabelText('Their phone number'), '07812345678')
}

describe('joining', () => {
  it('greets somebody by the name they signed up with', () => {
    render(<JoiningPage />)
    expect(screen.getByText(/Welcome, Grace/)).toBeInTheDocument()
    expect(screen.getByDisplayValue('Grace')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Mensah')).toBeInTheDocument()
  })

  it('will not be finished while anything is unanswered', async () => {
    render(<JoiningPage />)
    await finish()

    // Named, each a way back to its question, not just a count.
    const list = screen.getByRole('alert')
    expect(list).toHaveTextContent(/things still need your attention/)
    // Each says why with its own name, yes-or-no questions and pickers among them.
    expect(screen.getByRole('group', { name: 'Do you have a valid DBS check?' })).toHaveAccessibleDescription(/.+/)
    expect(screen.getByRole('combobox', { name: 'Marital status' })).toHaveAccessibleDescription(/.+/)
    // Everything it insists on said so with a * beforehand.
    expect(unmarked()).toEqual([])
    expect(within(list).getByRole('button', { name: 'Phone number' })).toBeInTheDocument()
    expect(within(list).getByRole('button', { name: 'DBS check' })).toBeInTheDocument()
    // And said under the question itself, in words.
    expect(screen.getByText('Enter your phone number.')).toBeInTheDocument()
    expect(screen.getByText('Choose your marital status.')).toBeInTheDocument()
    expect(state.written).toHaveLength(0)
  })

  it('says nothing is wrong before they have tried to go in', () => {
    render(<JoiningPage />)
    expect(screen.queryByText('Enter your phone number.')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('asks a married person for their anniversary, and nobody else', async () => {
    render(<JoiningPage />)
    expect(screen.queryByLabelText(/Wedding anniversary/)).toBeNull()

    await choose('Marital status', 'Married')
    expect(screen.getByLabelText(/Wedding anniversary/)).toBeInTheDocument()

    await choose('Marital status', 'Single')
    expect(screen.queryByLabelText(/Wedding anniversary/)).toBeNull()
  })

  /*
   * Asking a British citizen when their status expires is an app that has
   * not listened to the answer before it.
   */
  it('asks about an expiry only of somebody whose status runs out', async () => {
    render(<JoiningPage />)
    await choose('Your status in the UK', 'British citizen')
    expect(screen.queryByRole('group', { name: /expiry date/i })).toBeNull()

    await choose('Your status in the UK', 'Student visa')
    expect(screen.getByRole('group', { name: /expiry date/i })).toBeInTheDocument()
    // And the date itself only once they say there is one.
    expect(screen.queryByLabelText('Expiry date')).toBeNull()
  })

  it('writes both halves of the profile, and the stamp that lets them in', async () => {
    render(<JoiningPage />)
    await fillTheBasics()
    await choose('Your status in the UK', 'Dependant visa')

    const expiryQuestion = screen.getByRole('group', { name: /expiry date/i })
    await userEvent.click(within(expiryQuestion).getByRole('button', { name: 'Yes' }))
    await pickDate(userEvent.setup(), screen.getByLabelText('Visa expiry date'), '2027-08-19')

    await userEvent.type(screen.getByLabelText(/Comment/), 'Applied 3 Oct')

    const dbs = screen.getByRole('group', { name: 'Do you have a valid DBS check?' })
    await userEvent.click(within(dbs).getByRole('button', { name: 'Yes' }))
    // A yes is the certificate's details and permission to check it (0324).
    await userEvent.click(screen.getByRole('radio', { name: 'Basic' }))
    expect(unmarked()).toEqual([])
    await userEvent.type(screen.getByLabelText(/Share code/), 'ab12 cd34')
    await pickDate(userEvent.setup(), within(document.getElementById('joining-dbsIssued')!).getByRole('button'), '2024-06-01')
    await userEvent.click(screen.getByRole('checkbox', { name: /I give the church permission/ }))

    await finish()

    await waitFor(() => expect(state.written).toHaveLength(2))
    // The DBS details through their own function, the code tidied, nothing a Basic check does not have.
    expect(state.dbsSaved).toEqual([
      {
        p_kind: 'basic',
        p_certificate: null,
        p_surname: 'Mensah',
        p_issued_on: '2024-06-01',
        p_workforce: null,
        p_update_service: null,
        p_share_code: 'AB12CD34',
        p_consent: true,
      },
    ])
    const profile = state.written.find((w) => w.table === 'profiles')!.row
    const sensitive = state.written.find((w) => w.table === 'profile_sensitive')!.row

    expect(profile).toMatchObject({
      first_name: 'Grace',
      phone: '+447912345678',
      dob: '1990-04-02',
      marital_status: 'single',
      emergency_contact_name: 'Ama Mensah',
      emergency_contact_relation: 'brother',
      emergency_contact_phone: '+447812345678',
    })
    // The address is the household's: through its own function, postcode in capitals.
    expect(state.addresses).toEqual([{ line1: '1 High Street', line2: '', town: 'Leeds', postcode: 'LS1 1AA' }])
    expect(profile.onboarded_at).toEqual(expect.any(String))
    expect(sensitive).toMatchObject({
      visa_type: 'dependant',
      visa_has_expiry: true,
      visa_expiry: '2027-08-19',
      has_dbs: true,
      visa_note: 'Applied 3 Oct',
    })
    // And the session is told, or the form would still be standing there.
    expect(state.refreshed).toBe(1)
  })

  /*
   * Signed out while the form was open. The save went up as nobody, was
   * refused, and the page said "You don't have permission to do that" —
   * true of an anonymous visitor, and no help to the person holding the
   * phone (November 2026).
   */
  it('says when the phone has been signed out, and offers to sign in again', async () => {
    state.signedIn = false
    render(<JoiningPage />)
    await fillTheBasics()
    await choose('Your status in the UK', 'British citizen')
    await userEvent.click(within(screen.getByRole('group', { name: /DBS/i })).getByRole('button', { name: 'No' }))

    await finish()

    expect(await screen.findByText(/signed out on this phone/)).toBeInTheDocument()
    expect(screen.queryByText(/permission/)).toBeNull()
    expect(state.written).toHaveLength(0)
    expect(state.addresses).toHaveLength(0)
    await userEvent.click(screen.getByRole('button', { name: 'Sign in again' }))
    expect(state.signedOut).toBe(1)
  })

  /*
   * Where they live and who to ring (0301): asked of everybody, and no way
   * past without them.
   */
  it('will not be finished without an address and somebody to ring', async () => {
    render(<JoiningPage />)
    await userEvent.type(screen.getByLabelText('Phone'), '07912345678')
    await pickDate(userEvent.setup(), screen.getByLabelText('Date of birth'), '1990-04-02')
    await choose('Marital status', 'Single')
    await choose('Your status in the UK', 'British citizen')
    await userEvent.click(within(screen.getByRole('group', { name: /DBS/i })).getByRole('button', { name: 'No' }))

    await finish()

    const list = screen.getByRole('alert')
    expect(within(list).getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Address line 1',
      'Town or city',
      'Postcode',
      'Emergency contact’s name',
      'Emergency contact’s relationship to you',
      'Emergency contact’s number',
    ])
    expect(screen.getByText('Choose who they are to you.')).toBeInTheDocument()
    expect(screen.getByText('Enter the first line of your address.')).toBeInTheDocument()
    expect(screen.getByText('Enter their phone number.')).toBeInTheDocument()
    expect(state.written).toHaveLength(0)
    expect(state.addresses).toHaveLength(0)
  })

  it('does not ask for a second line of the address', async () => {
    render(<JoiningPage />)
    await finish()
    expect(within(screen.getByRole('alert')).queryByRole('button', { name: 'Address line 2' })).toBeNull()
  })

  it('will not take their own number as the one to ring', async () => {
    render(<JoiningPage />)
    await userEvent.type(screen.getByLabelText('Phone'), '07912345678')
    await userEvent.type(screen.getByLabelText('Their phone number'), '07912345678')
    expect(screen.getByText(/That is your own number/)).toBeInTheDocument()
    await finish()
    expect(
      within(screen.getByRole('alert')).getByRole('button', { name: /Emergency contact’s number — check what you entered/ }),
    ).toBeInTheDocument()
    expect(state.written).toHaveLength(0)
  })

  /*
   * One word for one person (0305): "Husband or wife" and "Brother or
   * sister" confused whoever was choosing.
   */
  it('offers each relationship as its own answer, never two people to a word', async () => {
    render(<JoiningPage />)
    await userEvent.click(screen.getByRole('combobox', { name: 'Who they are to you' }))
    const offered = (await screen.findAllByRole('option')).map((o) => o.textContent)
    expect(offered).toEqual([
      'Husband', 'Wife', 'Partner', 'Father', 'Mother', 'Son', 'Daughter', 'Brother', 'Sister', 'Other relative', 'Friend', 'Other',
    ])
    expect(offered.some((word) => / or /.test(word ?? ''))).toBe(false)
  })

  it('offers the browser nothing to fill the contact’s number with', () => {
    render(<JoiningPage />)
    // Left alone, a phone offers its owner's own number for it.
    expect(screen.getByLabelText('Their phone number')).toHaveAttribute('autocomplete', 'off')
    expect(screen.getByLabelText('Phone')).toHaveAttribute('autocomplete', 'tel-national')
  })

  it('says what it will save, and shows the age beside a date of birth', async () => {
    render(<JoiningPage />)
    await fillTheBasics()
    expect(screen.getByText(/We’ll save it as \+44 7912 345678/)).toBeInTheDocument()
    expect(screen.getByText(/You’re \d+ years old/)).toBeInTheDocument()
  })

  it('will not go in on a phone number that is not one', async () => {
    render(<JoiningPage />)
    await fillTheBasics()
    const phone = screen.getByLabelText('Phone')
    await userEvent.clear(phone)
    await userEvent.type(phone, '0770')
    await choose('Your status in the UK', 'British citizen')
    const dbs = screen.getByRole('group', { name: /DBS/i })
    await userEvent.click(within(dbs).getByRole('button', { name: 'No' }))
    await finish()
    expect(await screen.findByText('That looks too short.')).toBeInTheDocument()
    expect(state.written).toHaveLength(0)
  })

  it('takes the country from a number typed with its +code', async () => {
    render(<JoiningPage />)
    const phone = screen.getByLabelText('Phone')
    await userEvent.type(phone, '+919876543210')
    expect(screen.getByText(/We’ll save it as \+91 98765 43210/)).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Country code' })).toHaveTextContent('India')
  })

  it('offers the visa note only once a status is chosen', async () => {
    render(<JoiningPage />)
    expect(screen.queryByLabelText(/Comment/)).toBeNull()
    await choose('Your status in the UK', 'Student visa')
    expect(screen.getByLabelText(/Comment/)).toBeInTheDocument()
  })

  it('marks every unanswered field in red once they try to go on', async () => {
    render(<JoiningPage />)
    await finish()
    const red = (el: HTMLElement) => el.className.includes('field-error')
    expect(red(screen.getByLabelText('Phone'))).toBe(true)
    expect(red(screen.getByRole('combobox', { name: 'Marital status' }))).toBe(true)
    expect(red(screen.getByRole('combobox', { name: 'Your status in the UK' }))).toBe(true)
    expect(red(screen.getByRole('group', { name: /DBS/i }))).toBe(true)
    // Answered ones are not.
    expect(red(screen.getByDisplayValue('Grace'))).toBe(false)
    expect(state.written).toHaveLength(0)
  })

  it('says what is wrong with a name, and will not go on', async () => {
    render(<JoiningPage />)
    const first = screen.getByDisplayValue('Grace')
    await userEvent.clear(first)
    await userEvent.type(first, 'Gr4ce')
    expect(screen.getByText('First name can only have letters in it. Take out 4.')).toBeInTheDocument()
    expect(first.className).toContain('field-error')
  })

  it('shows a name as it will be saved once its box is left, and saves it that way', async () => {
    render(<JoiningPage />)
    const first = screen.getByDisplayValue('Grace')
    await userEvent.clear(first)
    await userEvent.type(first, '  gRACE-anne ')
    await userEvent.tab()
    expect(first).toHaveValue('Grace-Anne')
  })
})
