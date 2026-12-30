import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { NewcomersListPage, NewcomersRegisterPage } from './NewcomersPage'
import { chooseOption } from '../test/select'

/*
 * Newcomers (0460): the page that starts the form, and the list of everybody who has registered. Each thing on them
 * is for whoever holds its right, and somebody who only registers people sees nothing of the list.
 */

const state = vi.hoisted(() => ({
  can: [] as string[],
  rows: [] as Record<string, unknown>[],
  form: null as null | Record<string, unknown>,
  bin: [] as Record<string, unknown>[],
  sent: [] as { fn: string; args: Record<string, unknown> }[],
  fail: null as null | { message: string; code?: string },
  written: [] as { sheets: { name: string; rows: unknown[][] }[]; file: string }[],
  toasts: [] as { text: string; action?: string }[],
}))

vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isAdmin: false, isSuperAdmin: false, session: { user: { id: 'me' } } }) }))
vi.mock('../lib/usePermissions', () => ({ usePermissions: () => ({ can: (cap: string) => state.can.includes(cap) }) }))
vi.mock('../lib/usePageAccess', () => ({
  usePageAccess: () => ({
    settled: true,
    canOpen: (p: string) => (p === '/newcomers' ? state.can.some((c) => c === 'newcomers.register' || c === 'newcomers.manage') : state.can.some((c) => c === 'newcomers.view' || c === 'newcomers.manage')),
  }),
}))
vi.mock('../lib/toast', async (original) => ({
  ...(await original<typeof import('../lib/toast')>()),
  showToast: (text: string, _tone?: string, _ms?: number, action?: { label: string }) => state.toasts.push({ text, action: action?.label }),
}))
vi.mock('../lib/writeWorkbook', () => ({ writeWorkbook: async (sheets: { name: string; rows: unknown[][] }[], file: string) => void state.written.push({ sheets, file }) }))
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    from: () => ({ select: () => ({ maybeSingle: async () => ({ data: state.form, error: null }) }) }),
    rpc: async (fn: string, args: Record<string, unknown>) => {
      if (fn === 'newcomers_list') return { data: state.rows.map((r) => ({ ...r })), error: null }
      if (fn === 'recycle_bin_list') return { data: state.bin, error: null }
      if (fn === 'newcomer_form_pass') return { data: 'a'.repeat(32), error: null }
      state.sent.push({ fn, args })
      if (state.fail) return { data: null, error: state.fail }
      if (fn === 'newcomer_remove') state.rows = state.rows.filter((r) => r.id !== args.p_id)
      if (fn === 'newcomers_import') return { data: { added: (args.p_rows as unknown[]).length, already: 0, unreadable: 0 }, error: null }
      if (fn === 'newcomer_form_link_set') return { data: args.p_on ? 'b'.repeat(32) : null, error: null }
      return { data: null, error: null }
    },
  },
}))

const row = (over: Record<string, unknown> = {}) => ({
  id: 'n1', registered_on: '2026-12-27', first_name: 'Grace', last_name: 'Mensah', phone: '07123 456789', email: 'grace@example.org', heard_from: 'Friend', referrer: 'Hana Head',
  other_details: null, location: 'Ilford', other_church: false, photo_consent: true, consent_text: 'May we take your photograph?', consent_at: '2026-12-27T10:00:00Z',
  prayer_request: 'For my mum', source: 'form', taken_by_name: 'Ben Test', created_at: '2026-12-27T10:00:00Z', updated_at: null, ...over,
})
const FORM = { welcome_text: 'Welcome to Rehoboth', consent_text: 'May we take your photograph?', heard_from: ['Facebook', 'YouTube'], asks_prayer: true, link: null as string | null }
const REGISTERS = ['newcomers.register']
const SEES = ['newcomers.view']
const KEEPS = ['newcomers.register', 'newcomers.view', 'newcomers.manage']

beforeEach(() => {
  window.localStorage.clear()
  Object.assign(state, {
    can: KEEPS, form: { ...FORM }, bin: [], sent: [], fail: null, written: [], toasts: [],
    rows: [
      row(),
      row({ id: 'n2', first_name: 'Daniel', last_name: 'Okoro', phone: '+44 7000 000002', email: null, heard_from: 'Facebook', referrer: null, location: null, other_church: null, photo_consent: false, prayer_request: null, registered_on: '2026-11-02', source: 'link', taken_by_name: null }),
      row({ id: 'n3', first_name: 'Miriam', last_name: null, phone: '07000000003', email: null, heard_from: null, referrer: null, photo_consent: null, consent_text: null, consent_at: null, prayer_request: null, registered_on: '2024-06-22', source: 'import' }),
    ],
  })
})

function show(Page: () => React.ReactNode) {
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <Page />
      </QueryClientProvider>
    </MemoryRouter>,
  )
  return userEvent.setup()
}
const person = (name: RegExp) => screen.findByRole('button', { name })

describe('Newcomers: starting the form', () => {
  it('opens the form in a new window, with a pass in this person’s name on its address', async () => {
    state.can = REGISTERS
    show(NewcomersRegisterPage)
    const start = screen.getByRole('link', { name: /Start registration/ })
    await waitFor(() => expect(start).toHaveAttribute('href', `${window.location.origin}/welcome/${'a'.repeat(32)}`))
    expect(start).toHaveAttribute('target', '_blank')
    expect(start).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('shows somebody who only registers people nothing of the list, the form’s wording or a code that is off', async () => {
    state.can = REGISTERS
    show(NewcomersRegisterPage)
    await screen.findByRole('link', { name: /Start registration/ })
    expect(screen.queryByRole('button', { name: /What the form says/ })).toBeNull()
    expect(screen.queryByRole('img', { name: /QR code/ })).toBeNull()
    expect(screen.queryByText(/Turn it on below/)).toBeNull()
    expect(screen.getByText(/Who has registered is on the newcomers list, for whoever looks after it/)).toBeInTheDocument()
  })

  it('shows the QR code to whoever registers people, once it is on, with its own link', async () => {
    state.can = REGISTERS
    state.form = { ...FORM, link: 'c'.repeat(32) }
    const user = show(NewcomersRegisterPage)
    expect(await screen.findByRole('heading', { name: 'On their own phone' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Copy the link' }))
    expect(await navigator.clipboard.readText()).toBe(`${window.location.origin}/welcome/${'c'.repeat(32)}`)
    await user.click(screen.getByRole('button', { name: 'Show it full screen' }))
    expect(within(screen.getByRole('dialog')).getByRole('heading', { name: 'Welcome to Rehoboth' })).toBeInTheDocument()
  })

  it('lets whoever keeps the list change the welcome words, the consent, the choices and the prayer box', async () => {
    const user = show(NewcomersRegisterPage)
    await user.click(await screen.findByRole('button', { name: /What the form says/ }))
    const welcome = screen.getByRole('textbox', { name: /Welcome words/ })
    expect(welcome).toHaveValue('Welcome to Rehoboth')
    expect(screen.getByRole('button', { name: 'Saved' })).toBeDisabled()
    await user.clear(welcome)
    await user.type(welcome, 'Welcome home')
    await user.type(screen.getByRole('textbox', { name: /How did you hear about us: the choices/ }), '{enter}TikTok{enter}friend')
    await user.click(screen.getByRole('switch', { name: 'Ask for a prayer request' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(state.sent).toHaveLength(1))
    expect(state.sent[0]).toEqual({ fn: 'newcomer_form_save', args: { p_welcome: 'Welcome home', p_consent: 'May we take your photograph?', p_heard: ['Facebook', 'YouTube', 'TikTok'], p_prayer: false } })
  })

  it('does not save a form with no welcome words', async () => {
    const user = show(NewcomersRegisterPage)
    await user.click(await screen.findByRole('button', { name: /What the form says/ }))
    await user.clear(screen.getByRole('textbox', { name: /Welcome words/ }))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByRole('alert', { name: 'What to put right' })).toHaveTextContent('Give the welcome words.')
    expect(state.sent).toEqual([])
  })

  it('turns the QR code on at a press, and asks before turning it off or replacing it', async () => {
    const user = show(NewcomersRegisterPage)
    await user.click(await screen.findByRole('button', { name: /What the form says/ }))
    expect(screen.getByText(/People can also register on their own phones from a QR code/)).toBeInTheDocument()
    await user.click(screen.getByRole('switch', { name: 'QR code for people’s own phones' }))
    await waitFor(() => expect(state.sent).toEqual([{ fn: 'newcomer_form_link_set', args: { p_on: true } }]))
  })

  it('asks first before a printed code is stopped', async () => {
    state.form = { ...FORM, link: 'c'.repeat(32) }
    const user = show(NewcomersRegisterPage)
    await user.click(await screen.findByRole('button', { name: /What the form says/ }))
    await user.click(screen.getByRole('switch', { name: 'QR code for people’s own phones' }))
    expect(state.sent).toEqual([])
    const asked = await screen.findByRole('alertdialog')
    expect(asked).toHaveTextContent('A code that has been printed or saved stops working at once.')
    await user.click(within(asked).getByRole('button', { name: 'Turn it off' }))
    await waitFor(() => expect(state.sent).toEqual([{ fn: 'newcomer_form_link_set', args: { p_on: false } }]))
  })
})

describe('Newcomers: the list', () => {
  it('lists everybody, newest first as the database gives them, with how many there are', async () => {
    show(NewcomersListPage)
    expect(await person(/^Grace Mensah/)).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^(Grace|Daniel|Miriam)/ }).map((b) => b.textContent)).toEqual([expect.stringContaining('Grace Mensah'), expect.stringContaining('Daniel Okoro'), expect.stringContaining('Miriam')])
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByText(/people in all/)).toBeInTheDocument()
  })

  it('opens one to everything they gave, with the words they were shown', async () => {
    const user = show(NewcomersListPage)
    await user.click(await person(/^Grace Mensah/))
    expect(screen.getByRole('link', { name: '07123 456789' })).toHaveAttribute('href', 'tel:07123456789')
    expect(screen.getByRole('link', { name: 'grace@example.org' })).toHaveAttribute('href', 'mailto:grace@example.org')
    expect(screen.getByText('A friend: Hana Head')).toBeInTheDocument()
    expect(screen.getByText('For my mum')).toBeInTheDocument()
    expect(screen.getByText('On a phone handed to them by Ben Test')).toBeInTheDocument()
    expect(screen.getByText('Yes')).toBeInTheDocument()
    expect(screen.getByText('The consent wording they were shown')).toBeInTheDocument()
    await user.click(await person(/^Miriam/))
    expect(screen.getByText('Not recorded')).toBeInTheDocument()
    expect(screen.getByText(/Brought in from a file/)).toBeInTheDocument()
  })

  it('finds somebody by name, by number however it was typed, or by who invited them', async () => {
    const user = show(NewcomersListPage)
    const find = await screen.findByRole('searchbox', { name: 'Find a newcomer' })
    await user.type(find, 'okoro')
    expect(screen.getAllByRole('button', { name: /^(Grace|Daniel|Miriam)/ })).toHaveLength(1)
    await user.clear(find)
    await user.type(find, '07123456789')
    expect(await person(/^Grace Mensah/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Daniel/ })).toBeNull()
    await user.clear(find)
    await user.type(find, 'hana')
    expect(screen.getAllByRole('button', { name: /^(Grace|Daniel|Miriam)/ })).toHaveLength(1)
    await user.clear(find)
    await user.type(find, 'zzzz')
    expect(screen.getByText('Nobody matches that.')).toBeInTheDocument()
  })

  it('narrows by how they heard, and exports what is shown', async () => {
    const user = show(NewcomersListPage)
    await person(/^Grace Mensah/)
    await chooseOption(user, screen.getByRole('combobox', { name: /How they heard/ }), 'Facebook')
    expect(screen.getAllByRole('button', { name: /^(Grace|Daniel|Miriam)/ })).toHaveLength(1)
    expect(screen.getByText(/1 of 3 shown\. Export gives these\./)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Export to Excel' }))
    await waitFor(() => expect(state.written).toHaveLength(1))
    expect(state.written[0].file).toMatch(/^newcomers-\d{4}-\d{2}-\d{2}\.xlsx$/)
    expect(state.written[0].sheets[0].rows.map((r) => r[1])).toEqual(['Daniel'])
    await user.click(screen.getByRole('button', { name: 'Clear the filters' }))
    expect(screen.getAllByRole('button', { name: /^(Grace|Daniel|Miriam)/ })).toHaveLength(3)
  })

  it('shows somebody who may only see the list no way to change it', async () => {
    state.can = SEES
    const user = show(NewcomersListPage)
    await user.click(await person(/^Grace Mensah/))
    for (const name of ['Add somebody', 'Import a file', 'Change', 'Remove']) expect(screen.queryByRole('button', { name })).toBeNull()
    expect(screen.getByRole('button', { name: 'Export to Excel' })).toBeInTheDocument()
    expect(state.sent).toEqual([])
  })

  it('lets whoever keeps the list remove somebody, with Undo', async () => {
    const user = show(NewcomersListPage)
    await user.click(await person(/^Daniel Okoro/))
    await user.click(screen.getByRole('button', { name: 'Remove' }))
    await waitFor(() => expect(state.sent).toEqual([{ fn: 'newcomer_remove', args: { p_id: 'n2' } }]))
    await waitFor(() => expect(screen.queryByRole('button', { name: /^Daniel Okoro/ })).toBeNull())
    expect(state.toasts).toEqual([{ text: 'Daniel Okoro removed from the list', action: 'Undo' }])
  })

  it('says why when somebody cannot be removed, and keeps them', async () => {
    state.fail = { message: 'They are no longer on the list.', code: '22023' }
    const user = show(NewcomersListPage)
    await user.click(await person(/^Daniel Okoro/))
    await user.click(screen.getByRole('button', { name: 'Remove' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('They are no longer on the list.')
  })

  it('changes somebody from a sheet that starts with what they gave, and never their consent', async () => {
    const user = show(NewcomersListPage)
    await user.click(await person(/^Grace Mensah/))
    await user.click(screen.getByRole('button', { name: 'Change' }))
    const sheet = await screen.findByRole('dialog', { name: 'Change Grace Mensah' })
    const first = within(sheet).getByRole('textbox', { name: 'First name' })
    expect(first).toHaveValue('Grace')
    expect(sheet).toHaveTextContent('Photo consent: Yes. It is theirs to give, on the form, and cannot be changed here.')
    await user.clear(first)
    await user.click(within(sheet).getByRole('button', { name: 'Save changes' }))
    expect(within(sheet).getByRole('alert', { name: 'What to put right' })).toHaveTextContent('Give their first name.')
    expect(state.sent).toEqual([])
    await user.type(first, 'Gracie')
    await user.click(within(sheet).getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(state.sent).toHaveLength(1))
    expect(state.sent[0]).toMatchObject({ fn: 'newcomer_save', args: { p_id: 'n1', p_answers: { first_name: 'Gracie', last_name: 'Mensah', phone: '07123 456789', heard_from: 'Friend', referrer: 'Hana Head', registered_on: '2026-12-27' } } })
  })

  it('brings in a file after saying what it found, leaving out whoever is on the list already', async () => {
    const user = show(NewcomersListPage)
    await user.click(await screen.findByRole('button', { name: 'Import a file' }))
    const sheet = await screen.findByRole('dialog', { name: 'Import newcomers' })
    const csv = 'Date Of Registration,First Name,Last Name,Phone,Email,Heard From\n2024-06-22,Anna,A,7000000010,,Youtube\n2024-06-23,Anna,A,07000000010,,\n2024-06-24,grace,,07123456789,,\n2024-06-25,,Nameless,07000000011,,\n'
    await user.upload(sheet.querySelector('input[type=file]')!, new File([csv], 'old.csv', { type: 'text/csv' }))
    const found = await within(sheet).findByRole('status')
    expect(found).toHaveTextContent('1 person to add')
    expect(found).toHaveTextContent('1 already on the list: left as they are.')
    expect(found).toHaveTextContent('1 in the file twice: taken once.')
    expect(found).toHaveTextContent('1 with no first name or no phone number: not taken.')
    expect(found).toHaveTextContent('Anna A · 07000000010 · Jun 22, 2024')
    expect(state.sent).toEqual([])
    await user.click(within(sheet).getByRole('button', { name: 'Import 1 person' }))
    await waitFor(() => expect(state.sent).toHaveLength(1))
    expect(state.sent[0].fn).toBe('newcomers_import')
    expect((state.sent[0].args.p_rows as { first_name: string; phone: string; heard_from: string }[]).map((r) => [r.first_name, r.phone, r.heard_from])).toEqual([['Anna', '07000000010', 'YouTube'], ['grace', '07123456789', '']])
  })

  it('refuses a file that does not name its columns', async () => {
    const user = show(NewcomersListPage)
    await user.click(await screen.findByRole('button', { name: 'Import a file' }))
    const sheet = await screen.findByRole('dialog', { name: 'Import newcomers' })
    await user.upload(sheet.querySelector('input[type=file]')!, new File(['Grace,07123456789\nBen,07000000001\n'], 'bare.csv', { type: 'text/csv' }))
    expect(await within(sheet).findByRole('alert')).toHaveTextContent('This file has no First Name and Phone columns.')
    expect(within(sheet).queryByRole('button', { name: /^Import/ })).toBeNull()
  })

  it('says so when nobody has registered, and offers a file to whoever keeps the list', async () => {
    state.rows = []
    show(NewcomersListPage)
    expect(await screen.findByText('Nobody has registered yet.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Register' })).toHaveAttribute('href', '/newcomers')
    expect(screen.getByRole('button', { name: 'Import a file' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Export to Excel' })).toBeNull()
  })

  it('draws fifty at a time, and looks through all of them', async () => {
    state.rows = Array.from({ length: 120 }, (_, i) => row({ id: `p${i}`, first_name: `Person${i}`, last_name: null, phone: `0700000${String(i).padStart(4, '0')}` }))
    const user = show(NewcomersListPage)
    await screen.findByText('Person0')
    expect(screen.getAllByRole('button', { name: /^Person\d+/ })).toHaveLength(50)
    await user.click(screen.getByRole('button', { name: 'Show 50 more' }))
    expect(screen.getAllByRole('button', { name: /^Person\d+/ })).toHaveLength(100)
    expect(screen.getByRole('button', { name: 'Show 20 more' })).toBeInTheDocument()
    await user.type(screen.getByRole('searchbox', { name: 'Find a newcomer' }), 'Person119')
    expect(await person(/^Person119/)).toBeInTheDocument()
  })
})
