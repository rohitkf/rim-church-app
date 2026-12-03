import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { GuestPastorsPage } from './GuestPastorsPage'
import { GuestPastorPage } from './GuestPastorPage'
import { GuestFormPage } from './GuestFormPage'

/*
 * The guest pastors directory (0366): the list, one pastor's page with a
 * card a visit, and the form a pastor fills in from their link. The
 * database decides who may read and write; these hold the screens to what
 * it hands back, and to what they send it.
 */

vi.mock('../auth/AuthContext', () => ({
  useAuth: () => ({ isAdmin: true, isSuperAdmin: false, session: { user: { id: 'me' } } }),
}))

let rows: Record<string, Record<string, unknown>[]> = {}
const calls: { fn: string; args: Record<string, unknown> }[] = []
let rpcData: Record<string, unknown> = {}

vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    from: (table: string) => {
      const filters: ((r: Record<string, unknown>) => boolean)[] = []
      const result = () => (rows[table] ?? []).filter((r) => filters.every((f) => f(r)))
      const list = {
        select: () => list,
        order: () => list,
        gte: () => list,
        lte: () => list,
        eq: (k: string, v: unknown) => {
          filters.push((r) => r[k] === v)
          return list
        },
        in: (k: string, v: unknown[]) => {
          filters.push((r) => v.includes(r[k]))
          return list
        },
        then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: result(), error: null }).then(ok),
        maybeSingle: () => Promise.resolve({ data: result()[0] ?? null, error: null }),
      }
      return list
    },
    rpc: (fn: string, args: Record<string, unknown>) => {
      calls.push({ fn, args })
      return Promise.resolve({ data: rpcData[fn] ?? null, error: null })
    },
    storage: { from: () => ({ createSignedUrl: () => Promise.resolve({ data: null, error: new Error('none') }), createSignedUrls: () => Promise.resolve({ data: [] }) }) },
  },
}))

const iso = (days: number) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const TOKEN = 'ab'.repeat(16)
const pastor = { id: 'p1', number: 1, title: 'Pastor', name: 'Godlee Cherian', email: 'godlee@example.org', phone: '+91 98470 12345', home_church: 'Grace Church', place: 'Kochi', photo_path: null, notes: null, guest_id: null, created_at: '2026-01-01T00:00:00Z' }
const visit = (id: string, from: number, to: number, over: Record<string, unknown> = {}) => ({
  id,
  pastor_id: 'p1',
  occasion: null,
  from_date: iso(from),
  to_date: iso(to),
  token: TOKEN,
  answers: null,
  submitted_at: null,
  answered_at: null,
  notes: null,
  maybe_same_as: null,
  created_at: '2026-01-01T00:00:00Z',
  ...over,
})
const answers = { full_name: 'Pastor Godlee Cherian', phone: '+91 98470 12345', accommodation: 'hotel', diet: ['vegetarian'], confirmed: true, signed_name: 'Godlee Cherian', signed_on: iso(-40) }

beforeEach(() => {
  calls.length = 0
  rpcData = {}
  rows = {
    guest_pastors: [pastor, { ...pastor, id: 'p2', number: 2, title: null, name: 'Anna George', email: null, phone: null, home_church: null, place: null }],
    guest_pastor_visits: [visit('coming', 10, 12, { occasion: 'Anniversary weekend' }), visit('was', -30, -28, { occasion: 'Missions conference', answers, submitted_at: '2026-10-01T10:00:00Z', answered_at: '2026-10-01T10:00:00Z', notes: 'Stayed with Pastor Paul.' })],
    guest_pastor_talks: [{ id: 't1', visit_id: 'was', service_id: null, on_date: iso(-29), service_name: 'Sunday Service', topic: 'Faith that moves' }],
    guest_pastor_money: [{ id: 'm1', visit_id: 'was', kind: 'honorarium', amount_pence: 15000, note: 'Cash', paid_on: iso(-29) }],
    guest_pastor_files: [],
    guest_pastor_mail: [],
    guests: [],
  }
})

function show(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/guest-pastors" element={<GuestPastorsPage />} />
          <Route path="/guest-pastors/:id" element={<GuestPastorPage />} />
          <Route path="/guest-form/:token" element={<GuestFormPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

describe('the directory', () => {
  it('lists everybody, whoever is coming first, with what still needs somebody', async () => {
    show('/guest-pastors')
    const links = await screen.findAllByRole('link')
    expect(links.map((l) => l.getAttribute('href'))).toEqual(['/guest-pastors/p1', '/guest-pastors/p2'])
    expect(within(links[0]).getByText(/^Coming .* · Anniversary weekend/)).toBeInTheDocument()
    expect(within(links[0]).getByText('· 2 visits')).toBeInTheDocument()
    expect(within(links[0]).getByText('Form not back yet')).toBeInTheDocument()
    expect(within(links[1]).getByText('No visits written down yet')).toBeInTheDocument()
  })

  it('asks before making a second entry of the same name, and opens the one there on a yes', async () => {
    rpcData.guest_pastor_save = { ask: ['p2'] }
    const user = show('/guest-pastors')
    await user.click(await screen.findByRole('button', { name: 'Add a guest pastor' }))
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Anna George')
    await user.click(screen.getByRole('button', { name: 'Add to the directory' }))
    const asked = await screen.findByRole('region', { name: 'Already in the directory?' })
    expect(calls[0]).toMatchObject({ fn: 'guest_pastor_save', args: { p_id: null, p_name: 'Anna George', p_anyway: false } })
    await user.click(within(asked).getByRole('button', { name: 'Yes, open them' }))
    // On their page now.
    expect(await screen.findByRole('heading', { name: 'Anna George', level: 1 })).toBeInTheDocument()
  })

  it('adds them all the same when told they are somebody else', async () => {
    rpcData.guest_pastor_save = { ask: ['p2'] }
    const user = show('/guest-pastors')
    await user.click(await screen.findByRole('button', { name: 'Add a guest pastor' }))
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Anna George')
    await user.click(screen.getByRole('button', { name: 'Add to the directory' }))
    await user.click(await screen.findByRole('button', { name: 'No, somebody else: add them' }))
    await waitFor(() => expect(calls.filter((c) => c.fn === 'guest_pastor_save')).toHaveLength(2))
    expect(calls[1].args).toMatchObject({ p_anyway: true })
  })
})

describe('one pastor’s page', () => {
  it('shows who they are, and each visit as a card that is closed until opened', async () => {
    const user = show('/guest-pastors/p1')
    expect(await screen.findByRole('heading', { name: 'Pastor Godlee Cherian', level: 1 })).toBeInTheDocument()
    const cards = screen.getAllByRole('article')
    expect(cards).toHaveLength(2)
    for (const card of cards) expect(within(card).getByRole('button', { expanded: false })).toBeInTheDocument()
    // Nothing of a visit shows until its card is opened.
    expect(screen.queryByText('Stayed with Pastor Paul.')).toBeNull()

    await user.click(within(cards[1]).getByRole('button', { name: /Missions conference/ }))
    expect(within(cards[1]).getByText('Stayed with Pastor Paul.')).toBeInTheDocument()
    expect(within(cards[1]).getByText('Hotel')).toBeInTheDocument()
    expect(within(cards[1]).getByText('Faith that moves')).toBeInTheDocument()
    expect(within(cards[1]).getByText('£150.00')).toBeInTheDocument()
    // The visit is over: its link is not offered.
    expect(within(cards[1]).queryByRole('button', { name: /Email/ })).toBeNull()
  })

  it('emails the link for a visit that is coming', async () => {
    rpcData.guest_visit_send = 'invite'
    const user = show('/guest-pastors/p1')
    const cards = await screen.findAllByRole('article')
    await user.click(within(cards[0]).getByRole('button', { name: /Anniversary weekend/ }))
    expect(within(cards[0]).getByText(`https://rim-church-app.vercel.app/guest-form/${TOKEN}`)).toBeInTheDocument()
    await user.click(within(cards[0]).getByRole('button', { name: 'Email them the link' }))
    await waitFor(() => expect(calls.find((c) => c.fn === 'guest_visit_send')?.args).toEqual({ p_id: 'coming' }))
  })

  it('opens the visit named in the address', async () => {
    show('/guest-pastors/p1?visit=was')
    expect(await screen.findByText('Stayed with Pastor Paul.')).toBeInTheDocument()
  })

  it('says so when they are not in the directory', async () => {
    show('/guest-pastors/nobody')
    expect(await screen.findByText(/That pastor is not in the directory/)).toBeInTheDocument()
  })
})

describe('the form, from a pastor’s link', () => {
  const open = { state: 'open', name: 'Pastor Godlee Cherian', occasion: 'Anniversary weekend', from: iso(10), to: iso(12), sent: false, sent_at: null, from_last_time: true, has_photo: false, answers: { full_name: 'Pastor Godlee Cherian', phone: '+91 98470 12345', diet: ['vegetarian'] } }

  it('says nothing for a link that is not one of ours, without asking the database', async () => {
    show('/guest-form/not-a-link')
    expect(await screen.findByRole('heading', { name: 'This link is not one of ours' })).toBeInTheDocument()
    expect(calls).toHaveLength(0)
  })

  it('says the form is closed once the visit is over', async () => {
    rpcData.guest_form_view = { state: 'closed' }
    show(`/guest-form/${TOKEN}`)
    expect(await screen.findByRole('heading', { name: 'This form is closed' })).toBeInTheDocument()
  })

  it('comes with last time’s answers, and is not sent unsigned', async () => {
    rpcData.guest_form_view = open
    const user = show(`/guest-form/${TOKEN}`)
    expect(await screen.findByRole('heading', { name: 'Dear Pastor Godlee Cherian,' })).toBeInTheDocument()
    expect(screen.getByText(/Welcome back/)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Your name' })).toHaveValue('Pastor Godlee Cherian')
    expect(screen.getByRole('checkbox', { name: 'Vegetarian' })).toBeChecked()

    await user.click(screen.getByRole('button', { name: 'Send to the church' }))
    expect(screen.getAllByText('Tick the confirmation.').length).toBeGreaterThan(0)
    expect(calls.some((c) => c.fn === 'guest_form_submit')).toBe(false)
  })

  it('sends what was filled in, tidied, and thanks them', async () => {
    rpcData.guest_form_view = open
    const user = show(`/guest-form/${TOKEN}`)
    await screen.findByRole('heading', { name: 'Dear Pastor Godlee Cherian,' })
    await user.click(screen.getByRole('radio', { name: 'Train' }))
    await user.click(screen.getByRole('checkbox', { name: /I confirm/ }))
    await user.type(screen.getByRole('textbox', { name: 'Type your name to sign' }), '  Godlee Cherian ')
    await user.click(screen.getByRole('button', { name: 'Send to the church' }))
    await waitFor(() => expect(calls.some((c) => c.fn === 'guest_form_submit')).toBe(true))
    const sent = calls.find((c) => c.fn === 'guest_form_submit')!.args
    expect(sent.p_token).toBe(TOKEN)
    expect(sent.p_photo).toBeNull()
    expect(sent.p_answers).toMatchObject({ full_name: 'Pastor Godlee Cherian', phone: '+91 98470 12345', diet: ['vegetarian'], travel_mode: 'train', confirmed: true, signed_name: 'Godlee Cherian' })
    expect(await screen.findByText('Thank you. The church has your details.')).toBeInTheDocument()
  })
})
