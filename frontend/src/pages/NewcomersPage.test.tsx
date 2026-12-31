import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { NewcomersDayPage, NewcomersListPage, NewcomersRegisterPage } from './NewcomersPage'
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
  /** The days the By day tab asked the database for. */
  asked: [] as string[],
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
      // One day's, as the database gives them: without the prayer request for whoever holds only that tab.
      if (fn === 'newcomers_on') {
        state.asked.push(String(args.p_day))
        const all = state.can.includes('newcomers.view') || state.can.includes('newcomers.manage')
        return { data: state.rows.filter((r) => r.registered_on === args.p_day).map((r) => ({ ...r, prayer_request: all ? r.prayer_request : null })), error: null }
      }
      if (fn === 'newcomers_days') {
        const by = new Map<string, number>()
        for (const r of state.rows) by.set(String(r.registered_on), (by.get(String(r.registered_on)) ?? 0) + 1)
        return { data: [...by].map(([day, people]) => ({ day, people })).sort((a, b) => (a.day < b.day ? 1 : -1)), error: null }
      }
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
const DAY = ['newcomers.day']

beforeEach(() => {
  window.localStorage.clear()
  Object.assign(state, {
    can: KEEPS, form: { ...FORM }, bin: [], sent: [], fail: null, written: [], toasts: [], asked: [],
    rows: [
      row(),
      row({ id: 'n2', first_name: 'Daniel', last_name: 'Okoro', phone: '+44 7000 000002', email: null, heard_from: 'Facebook', referrer: null, location: null, other_church: null, photo_consent: false, prayer_request: null, registered_on: '2026-11-02', source: 'link', taken_by_name: null }),
      row({ id: 'n3', first_name: 'Miriam', last_name: null, phone: '07000000003', email: null, heard_from: null, referrer: null, photo_consent: null, consent_text: null, consent_at: null, prayer_request: null, registered_on: '2024-06-22', source: 'import' }),
    ],
  })
})

function show(Page: () => React.ReactNode, at = '/') {
  render(
    <MemoryRouter initialEntries={[at]}>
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
    await user.type(screen.getByRole('textbox', { name: /How did you hear about us: your own choices/ }), '{enter}TikTok{enter}friend')
    await user.click(screen.getByRole('switch', { name: 'Ask for a prayer request' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(state.sent).toHaveLength(1))
    expect(state.sent[0]).toEqual({ fn: 'newcomer_form_save', args: { p_welcome: 'Welcome home', p_consent: 'May we take your photograph?', p_heard: ['Facebook', 'YouTube', 'TikTok'], p_prayer: false } })
  })

  it('says what the form offers in full, with the two it always has', async () => {
    const user = show(NewcomersRegisterPage)
    await user.click(await screen.findByRole('button', { name: /What the form says/ }))
    expect(screen.getByTestId('heard-offered')).toHaveTextContent('The form offers, in this order: Facebook, YouTube, A friend, Other.')
    await user.type(screen.getByRole('textbox', { name: /How did you hear about us: your own choices/ }), '{enter}A leaflet')
    expect(screen.getByTestId('heard-offered')).toHaveTextContent('Facebook, YouTube, A leaflet, A friend, Other.')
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
    expect(screen.getByRole('link', { name: '+44 7123 456789' })).toHaveAttribute('href', 'tel:07123456789')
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

  it('shows a second number where there is one, and finds somebody by it', async () => {
    state.rows = [row({ phone: '+447400123456', phone_2: '+919876543210' }), ...state.rows.slice(1)]
    const user = show(NewcomersListPage)
    await user.click(await person(/^Grace Mensah/))
    expect(screen.getByRole('link', { name: '+44 7400 123456' })).toHaveAttribute('href', 'tel:+447400123456')
    expect(screen.getByText('Second phone')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '+91 98765 43210' })).toHaveAttribute('href', 'tel:+919876543210')
    // As it is dialled at home, with its country, or the second number.
    const find = screen.getByRole('searchbox', { name: 'Find a newcomer' })
    for (const typed of ['07400123456', '+447400123456', '9876543210']) {
      await user.clear(find)
      await user.type(find, typed)
      expect(screen.getAllByRole('button', { name: /^(Grace|Daniel|Miriam)/ }), typed).toHaveLength(1)
      expect(screen.getByRole('button', { name: /^Grace Mensah/ })).toBeInTheDocument()
    }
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

  it('shows the answers somebody gave, and nothing for the ones they did not', async () => {
    state.rows = [row({ first_visit: false, attends_service: 'malayalam', contact_ok: false, contact_by: null, age_group: '36-50', with_children: true }), ...state.rows.slice(1)]
    const user = show(NewcomersListPage)
    await user.click(await person(/^Grace Mensah/))
    const fact = (label: string) => screen.getByText(label).nextElementSibling
    expect(fact('First visit')).toHaveTextContent('No, they come to the Malayalam service')
    expect(fact('Age group')).toHaveTextContent('36 to 50')
    expect(fact('Came with children')).toHaveTextContent('Yes')
    expect(fact('May be contacted')).toHaveTextContent('No')
    // Somebody from before the form asked.
    await user.click(await person(/^Daniel/))
    for (const label of ['First visit', 'Age group', 'Came with children', 'May be contacted']) expect(screen.getAllByText(label)).toHaveLength(1)
  })

  it('lets whoever keeps the list change the answers, in the same words as the form’s', async () => {
    state.rows = [row({ first_visit: false, attends_service: 'english', contact_ok: true, contact_by: 'call', age_group: '18-25', with_children: false }), ...state.rows.slice(1)]
    const user = show(NewcomersListPage)
    await user.click(await person(/^Grace Mensah/))
    await user.click(screen.getByRole('button', { name: 'Change' }))
    const sheet = await screen.findByRole('dialog', { name: 'Change Grace Mensah' })
    const pressed = (group: string, name: string) => within(within(sheet).getAllByRole('group', { name: group }).at(-1)!).getByRole('button', { name })
    expect(pressed('Their first visit', 'No')).toHaveAttribute('aria-pressed', 'true')
    expect(pressed('The service they come to', 'English service')).toHaveAttribute('aria-pressed', 'true')
    expect(pressed('How to contact them', 'Phone call')).toHaveAttribute('aria-pressed', 'true')
    expect(within(sheet).getByRole('combobox', { name: 'Age group' })).toHaveTextContent('18 to 25')
    await user.click(pressed('The service they come to', 'Malayalam service'))
    await user.click(pressed('How to contact them', 'WhatsApp'))
    await user.click(pressed('Came with children', 'Yes'))
    await user.click(within(sheet).getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(state.sent).toHaveLength(1))
    expect(state.sent[0].args.p_answers).toMatchObject({ first_visit: false, attends_service: 'malayalam', contact_ok: true, contact_by: 'whatsapp', age_group: '18-25', with_children: true })
  })

  it('leaves an oddly written number alone in the sheet until it is touched, and then holds it to its country', async () => {
    state.rows = [row({ id: 'odd', first_name: 'Odd', last_name: 'Number', phone: '123456' }), ...state.rows.slice(1)]
    const user = show(NewcomersListPage)
    await user.click(await person(/^Odd Number/))
    await user.click(screen.getByRole('button', { name: 'Change' }))
    const sheet = await screen.findByRole('dialog', { name: 'Change Odd Number' })
    // Changing something else saves, with the number as it was written.
    const place = within(sheet).getByRole('textbox', { name: 'Where they come from' })
    await user.clear(place)
    await user.type(place, 'Barking')
    await user.click(within(sheet).getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(state.sent).toHaveLength(1))
    expect(state.sent[0].args.p_answers).toMatchObject({ phone: '123456', phone_2: '', location: 'Barking' })
  })

  it('refuses a wrong number typed into the sheet, and takes a second one', async () => {
    const user = show(NewcomersListPage)
    await user.click(await person(/^Grace Mensah/))
    await user.click(screen.getByRole('button', { name: 'Change' }))
    const sheet = await screen.findByRole('dialog', { name: 'Change Grace Mensah' })
    const phone = within(sheet).getByRole('textbox', { name: 'Phone number' })
    await user.clear(phone)
    await user.type(phone, '12345')
    await user.click(within(sheet).getByRole('button', { name: 'Save changes' }))
    expect(within(sheet).getByRole('alert', { name: 'What to put right' })).toHaveTextContent('That phone number does not look right for the country chosen.')
    expect(state.sent).toEqual([])
    await user.clear(phone)
    await user.type(phone, '07400 123456')
    await user.click(within(sheet).getByRole('button', { name: 'Add another number' }))
    await user.type(within(sheet).getByRole('textbox', { name: 'A second phone number' }), '+353 85 123 4567')
    await user.click(within(sheet).getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(state.sent).toHaveLength(1))
    expect(state.sent[0].args.p_answers).toMatchObject({ phone: '+447400123456', phone_2: '+353851234567' })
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

describe('Newcomers: by day', () => {
  const today = new Date().toLocaleDateString('en-CA')
  const names = () => screen.queryAllByRole('button', { name: /^(Grace|Daniel|Miriam|Tess)/ }).map((b) => b.textContent)

  it('opens on today, and says so when nobody has registered yet', async () => {
    state.can = DAY
    show(NewcomersDayPage)
    expect(await screen.findByRole('status')).toHaveTextContent(/^Nobody registered on .* · today$/)
    expect(state.asked).toEqual([today])
    expect(screen.getByText('They show here as soon as somebody does.')).toBeInTheDocument()
    // Nothing later than today, and no way back to a day they are already on.
    expect(screen.getByRole('button', { name: 'Nobody registered on a later day' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Back to today' })).toBeNull()
  })

  it('shows today’s people as they register', async () => {
    state.can = DAY
    state.rows = [row({ id: 't1', first_name: 'Tess', last_name: 'Today', registered_on: today }), ...state.rows]
    show(NewcomersDayPage)
    expect(await screen.findByRole('status')).toHaveTextContent(/^1 person registered on .* · today$/)
    expect(names()).toEqual([expect.stringContaining('Tess Today')])
    // Beside the name is when in the day they registered, not the day everybody on the page shares.
    expect(names()[0]).toMatch(/\d{1,2}:\d{2}/)
    expect(names()[0]).not.toMatch(/20\d\d/)
  })

  it('gives no time of day for somebody brought in from a file', async () => {
    state.can = DAY
    show(NewcomersDayPage, '/?day=2024-06-22')
    expect((await person(/^Miriam/)).textContent).not.toMatch(/\d{1,2}:\d{2}/)
  })

  it('goes to the day before that somebody registered on, and the one after, and back to today', async () => {
    state.can = DAY
    const user = show(NewcomersDayPage)
    await screen.findByRole('status')
    await user.click(screen.getByRole('button', { name: /^Earlier: .*Dec 27, 2026, 1 person$/ }))
    expect(await screen.findByRole('status')).toHaveTextContent(/^1 person registered on .*Dec 27, 2026$/)
    expect(names()).toEqual([expect.stringContaining('Grace Mensah')])
    await user.click(screen.getByRole('button', { name: /^Earlier: .*Nov 2, 2026, 1 person$/ }))
    await waitFor(() => expect(names()).toEqual([expect.stringContaining('Daniel Okoro')]))
    await user.click(screen.getByRole('button', { name: /^Later: .*Dec 27, 2026/ }))
    await waitFor(() => expect(names()).toEqual([expect.stringContaining('Grace Mensah')]))
    await user.click(screen.getByRole('button', { name: 'Back to today' }))
    expect(await screen.findByRole('status')).toHaveTextContent(/· today$/)
    expect(state.asked).toEqual([today, '2026-12-27', '2026-11-02', '2026-12-27', today])
  })

  it('opens on the day its address names, and on today when that is no day', async () => {
    state.can = DAY
    show(NewcomersDayPage, '/?day=2024-06-22')
    expect(await screen.findByRole('status')).toHaveTextContent(/^1 person registered on .*Jun 22, 2024$/)
    expect(screen.getByRole('button', { name: 'Nobody registered on an earlier day' })).toBeDisabled()
    cleanup()
    state.asked = []
    show(NewcomersDayPage, '/?day=2026-02-31')
    await screen.findByRole('status')
    expect(state.asked).toEqual([today])
  })

  it('offers the last day somebody did, on a day nobody registered', async () => {
    state.can = DAY
    const user = show(NewcomersDayPage, '/?day=2026-12-25')
    expect(await screen.findByRole('status')).toHaveTextContent(/^Nobody registered on .*Dec 25, 2026$/)
    await user.click(screen.getByRole('button', { name: /^Go to Nov 2, 2026: 1 person$/ }))
    await waitFor(() => expect(names()).toEqual([expect.stringContaining('Daniel Okoro')]))
  })

  it('shows whoever holds only this tab everything but the prayer request, and nothing to change', async () => {
    state.can = DAY
    const user = show(NewcomersDayPage, '/?day=2026-12-27')
    await user.click(await person(/^Grace Mensah/))
    expect(screen.getByRole('link', { name: '+44 7123 456789' })).toBeInTheDocument()
    expect(screen.getByText('A friend: Hana Head')).toBeInTheDocument()
    expect(screen.queryByText('For my mum')).toBeNull()
    expect(screen.queryByText('Prayer request')).toBeNull()
    for (const name of ['Change', 'Remove', 'Export to Excel', 'Import a file', 'Add somebody']) expect(screen.queryByRole('button', { name })).toBeNull()
    expect(screen.queryByRole('searchbox')).toBeNull()
  })

  it('lets whoever keeps the list change or remove somebody from the day, and read the prayer request', async () => {
    const user = show(NewcomersDayPage, '/?day=2026-12-27')
    await user.click(await person(/^Grace Mensah/))
    expect(screen.getByText('For my mum')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Change' }))
    expect(await screen.findByRole('dialog', { name: 'Change Grace Mensah' })).toBeInTheDocument()
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }))
    await user.click(screen.getByRole('button', { name: 'Remove' }))
    await waitFor(() => expect(state.sent).toEqual([{ fn: 'newcomer_remove', args: { p_id: 'n1' } }]))
    expect(await screen.findByRole('status')).toHaveTextContent(/^Nobody registered on .*Dec 27, 2026$/)
    expect(state.toasts).toEqual([{ text: 'Grace Mensah removed from the list', action: 'Undo' }])
  })
})
