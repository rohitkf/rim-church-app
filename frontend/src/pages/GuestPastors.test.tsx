import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { GuestPastorsPage } from './GuestPastorsPage'
import { GuestPastorPage } from './GuestPastorPage'
import { GuestFormPage, GuestOpenFormPage } from './GuestFormPage'
import { dismissToast, subscribeToasts, type Toast } from '../lib/toast'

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
        range: () => list,
        not: (k: string) => {
          filters.push((r) => r[k] != null)
          return list
        },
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
          <Route path="/guest-register/:token" element={<GuestOpenFormPage />} />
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
    expect(calls.find((c) => c.fn === 'guest_pastor_save')).toMatchObject({ args: { p_id: null, p_name: 'Anna George', p_anyway: false } })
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
    expect(calls.filter((c) => c.fn === 'guest_pastor_save')[1].args).toMatchObject({ p_anyway: true })
  })
})

/*
 * Removed, and still to be had back (0373). The Owner, told a removed pastor
 * and a removed visit were gone for good: "Add 30 day recovery (can be
 * customised in settings)".
 */
/*
 * The Owner, 10 December 2026: a timeline of when the guest pastors came,
 * "for a single pastor or all pastors or selected ones", and "a dashboard
 * showing relevant information and total money given to them".
 */
/** Whose visit a card on the rail is: its link carries the avatar’s letters too, so read where it goes. */
const whose = (l: HTMLElement) => l.getAttribute('href')!.split('/').pop()

describe('the timeline', () => {
  beforeEach(() => {
    rows.guest_pastor_visits.push({ ...visit('annas', -400, -399, { occasion: 'Easter convention' }), pastor_id: 'p2' })
    rows.guest_pastor_money.push({ id: 'm2', visit_id: 'annas', kind: 'travel', amount_pence: 4250, note: null, paid_on: null })
  })

  it('hangs every visit off the rail, newest first, with what they spoke at and were given, and today between', async () => {
    const user = show('/guest-pastors')
    await user.click(await screen.findByRole('tab', { name: 'Timeline' }))
    const rail = within(await screen.findByRole('list', { name: 'Visits' }))
    expect(rail.getAllByRole('link').map(whose)).toEqual(['p1', 'p1', 'p2'])
    expect(rail.getByText('Coming')).toBeInTheDocument()
    expect(rail.getByText('Today')).toBeInTheDocument()
    expect(rail.getByText('Missions conference')).toBeInTheDocument()
    expect(within(rail.getAllByRole('list', { name: 'Spoke at' })[0]).getByText(/Sunday Service/)).toHaveTextContent('Faith that moves')
    expect(rail.getByText('£150.00')).toBeInTheDocument()
    expect(rail.getByText(/Honorarium £150.00/)).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('3 visits by 2 pastors · £192.50 given')
  })

  it('narrows to the pastors picked, and back to everybody', async () => {
    const user = show('/guest-pastors?tab=timeline')
    const pick = within(await screen.findByRole('group', { name: 'Pick pastors' }))
    expect(pick.getByRole('button', { name: 'Everybody' })).toHaveAttribute('aria-pressed', 'true')
    await user.click(pick.getByRole('button', { name: 'Anna George' }))
    expect(within(screen.getByRole('list', { name: 'Visits' })).getAllByRole('link').map(whose)).toEqual(['p2'])
    expect(screen.getByRole('status')).toHaveTextContent('One visit · £42.50 given')
    await user.click(pick.getByRole('button', { name: 'Pastor Godlee Cherian' }))
    expect(within(screen.getByRole('list', { name: 'Visits' })).getAllByRole('link')).toHaveLength(3)
    await user.click(pick.getByRole('button', { name: 'Everybody' }))
    expect(pick.getByRole('button', { name: 'Anna George' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('opens on one pastor from their own page', async () => {
    const user = show('/guest-pastors/p1')
    await user.click(await screen.findByRole('link', { name: 'See as a timeline' }))
    const pick = within(await screen.findByRole('group', { name: 'Pick pastors' }))
    expect(pick.getByRole('button', { name: 'Pastor Godlee Cherian' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(screen.getByRole('list', { name: 'Visits' })).getAllByRole('link').map(whose)).toEqual(['p1', 'p1'])
  })

  it('runs oldest first when asked', async () => {
    const user = show('/guest-pastors?tab=timeline')
    await user.click(await screen.findByRole('radio', { name: 'Oldest first' }))
    expect(within(screen.getByRole('list', { name: 'Visits' })).getAllByRole('link').map(whose)).toEqual(['p2', 'p1', 'p1'])
  })
})

describe('the overview', () => {
  beforeEach(() => {
    rows.guest_pastor_visits.push({ ...visit('annas', -400, -399, { occasion: 'Easter convention' }), pastor_id: 'p2' })
    rows.guest_pastor_money.push({ id: 'm2', visit_id: 'annas', kind: 'travel', amount_pence: 4250, note: null, paid_on: null })
    rows.guest_pastors[0] = { ...pastor, guest_id: 'g1' }
    rows.expense_claims = [
      { id: 'c1', owed_guest: 'g1', amount_pence: 8800, spent_on: iso(-31), status: 'paid' },
      { id: 'c2', owed_guest: 'g1', amount_pence: 999, spent_on: iso(-31), status: 'raised' },
    ]
  })

  it('adds up everybody: what was given, visits, pastors, services and days, and who is next', async () => {
    show('/guest-pastors?tab=overview')
    const totals = within(await screen.findByRole('region', { name: 'Totals' }))
    const figure = (label: string) => totals.getByText(label).parentElement!
    expect(figure('Given')).toHaveTextContent('£192.50')
    // The visits that have begun: the one still to come is said beside them.
    expect(figure('Visits')).toHaveTextContent('2')
    expect(figure('Pastors')).toHaveTextContent('2')
    expect(figure('Services spoken at')).toHaveTextContent('1')
    expect(figure('Days hosted')).toHaveTextContent('5')
    expect(totals.getByText(/1 visit still to come is not in them\./)).toBeInTheDocument()
    // A claim paid for somebody on the guest list is said beside the total, never inside it; one not paid is not said at all.
    expect(totals.getByText(/£88.00 was paid to them through 1 expense claim/)).toBeInTheDocument()
    const next = within(screen.getByRole('region', { name: 'Now and next' }))
    expect(next.getByRole('link', { name: 'Pastor Godlee Cherian' })).toBeInTheDocument()
    expect(next.getByText(/in 10 days · Anniversary weekend/)).toBeInTheDocument()
    expect(next.getByText('1 visit still to come has no form back yet.')).toBeInTheDocument()
    const kinds = within(screen.getByRole('region', { name: 'What it was for' }))
    expect(kinds.getByText('Honorarium').closest('li')).toHaveTextContent('£150.00')
    expect(kinds.getByText('Travel').closest('li')).toHaveTextContent('£42.50')
  })

  it('gives each pastor a line, whoever was given most first, and opens their timeline', async () => {
    const user = show('/guest-pastors?tab=overview')
    const list = within(await screen.findByRole('region', { name: 'Pastor by pastor' }))
    const lines = list.getAllByRole('listitem')
    expect(lines.map((l) => within(l).getByRole('link').textContent)).toEqual(['Pastor Godlee Cherian', 'Anna George'])
    expect(lines[0]).toHaveTextContent('£150.00')
    expect(lines[0]).toHaveTextContent('1 visit · 1 service')
    expect(lines[0]).toHaveTextContent(/ · coming \d+ \w+ \d{4}/)
    expect(lines[0]).toHaveTextContent('£88.00 more through claims')
    await user.click(within(lines[1]).getByRole('button', { name: 'Timeline' }))
    expect(within(await screen.findByRole('list', { name: 'Visits' })).getAllByRole('link').map(whose)).toEqual(['p2'])
  })

  it('narrows to a year from the year’s own line, and back', async () => {
    const user = show('/guest-pastors?tab=overview')
    const years = within(await screen.findByRole('region', { name: 'Year by year' }))
    const old = iso(-400).slice(0, 4)
    await user.click(years.getByRole('button', { name: new RegExp(`^${old}`) }))
    const totals = within(screen.getByRole('region', { name: 'Totals' }))
    // Only Anna's visit was that long ago, unless today is early in the year and last month's falls in it too.
    const inOld = iso(-30).startsWith(old) ? 1 : 0
    expect(totals.getByText('Visits').parentElement).toHaveTextContent(String(1 + inOld))
    await user.click(years.getByRole('button', { name: new RegExp(`^${old}`) }))
    expect(totals.getByText('Visits').parentElement).toHaveTextContent('2')
  })
})

describe('a pastor or a visit removed', () => {
  const binned = (id: string, kind: string, label: string, parent: string | null = null) => ({
    id,
    kind,
    item_id: `item-${id}`,
    label,
    deleted_at: '2026-12-02T10:00:00Z',
    deleted_by_name: 'Hana Head',
    kept_until: '2027-01-01T10:00:00Z',
    parent_id: parent,
  })
  /** The bin answers by kind, as the database does. */
  const fill = (list: ReturnType<typeof binned>[]) => {
    rpcData.recycle_bin_list = list
  }

  /** Recently removed is behind the page's three dots (the Owner, 11 December 2026), not at its foot. */
  const openBin = async (user: ReturnType<typeof show>) => {
    await user.click(await screen.findByRole('button', { name: 'Actions for Guest Pastors' }))
    await user.click(await screen.findByRole('menuitem', { name: /Recently removed/ }))
    return screen.findByRole('dialog', { name: 'Recently removed' })
  }

  it('keeps the removed pastors behind the three dots, and puts one back', async () => {
    fill([binned('b1', 'guest_pastor', 'Pastor Samuel Raj')])
    const user = show('/guest-pastors')
    await screen.findByRole('button', { name: 'Actions for Guest Pastors' })
    // Nothing of it on the page itself any more.
    expect(screen.queryByRole('button', { name: /Recently removed pastors/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /^Put back/ })).toBeNull()
    const sheet = await openBin(user)
    expect(within(sheet).getByText(/kept for 30 days, then gone for good/)).toBeInTheDocument()
    await user.click(within(sheet).getAllByRole('button', { name: 'Put back Pastor Samuel Raj' })[0])
    await waitFor(() => expect(calls).toContainEqual({ fn: 'recycle_bin_restore', args: { p_id: 'b1' } }))
  })

  it('says on the menu how many are waiting', async () => {
    fill([binned('b1', 'guest_pastor', 'Pastor Samuel Raj')])
    const user = show('/guest-pastors')
    await user.click(await screen.findByRole('button', { name: 'Actions for Guest Pastors' }))
    // The stub answers both kinds with the same list: one pastor's worth and one visit's worth.
    const item = await screen.findByRole('menuitem', { name: /Recently removed/ })
    await waitFor(() => expect(item).toHaveTextContent('Put back, or delete for good'))
    expect(item).toHaveTextContent('2')
  })

  it('says so when nothing has been removed', async () => {
    fill([])
    const user = show('/guest-pastors')
    await user.click(await screen.findByRole('button', { name: 'Actions for Guest Pastors' }))
    expect(await screen.findByRole('menuitem', { name: /Recently removed/ })).toHaveTextContent('Nothing waiting')
    await user.click(screen.getByRole('menuitem', { name: /Recently removed/ }))
    const sheet = await screen.findByRole('dialog', { name: 'Recently removed' })
    expect(within(sheet).getByText('Nothing has been removed in the last 30 days.')).toBeInTheDocument()
    await user.click(within(sheet).getByRole('button', { name: 'Done' }))
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Recently removed' })).toBeNull())
  })

  it('deletes a removed pastor for good only after being asked, and says what goes', async () => {
    fill([binned('b1', 'guest_pastor', 'Pastor Samuel Raj')])
    const user = show('/guest-pastors')
    const sheet = await openBin(user)
    await user.click(within(sheet).getAllByRole('button', { name: 'Delete Pastor Samuel Raj for good' })[0])
    const asked = await screen.findByRole('alertdialog')
    expect(asked).toHaveTextContent('Delete Pastor Samuel Raj for good?')
    expect(asked).toHaveTextContent('It cannot be put back after this.')
    expect(calls.some((c) => c.fn === 'recycle_bin_delete')).toBe(false)
    await user.click(within(asked).getByRole('button', { name: 'Delete for good' }))
    await waitFor(() => expect(calls).toContainEqual({ fn: 'recycle_bin_delete', args: { p_id: 'b1' } }))
  })

  it('backs out of deleting for good with nothing done', async () => {
    fill([binned('b1', 'guest_pastor', 'Pastor Samuel Raj')])
    const user = show('/guest-pastors')
    const sheet = await openBin(user)
    await user.click(within(sheet).getAllByRole('button', { name: 'Delete Pastor Samuel Raj for good' })[0])
    const asked = await screen.findByRole('alertdialog')
    await user.click(within(asked).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(calls.some((c) => c.fn === 'recycle_bin_delete')).toBe(false)
  })

  it('asks the bin for pastors and for visits, each by its own kind', async () => {
    show('/guest-pastors')
    await waitFor(() => expect(calls.filter((c) => c.fn === 'recycle_bin_list').map((c) => c.args.p_kind).sort()).toEqual(['guest_pastor', 'guest_visit']))
  })

  it('on a pastor’s page, lists only the visits that were theirs', async () => {
    fill([binned('b2', 'guest_visit', 'Pastor Godlee Cherian · Easter · 3 Apr 2026', 'p1'), binned('b3', 'guest_visit', 'Anna George · A visit', 'p2')])
    const user = show('/guest-pastors/p1')
    await user.click(await screen.findByRole('button', { name: /Recently removed visits/ }))
    expect(screen.getByText('Pastor Godlee Cherian · Easter · 3 Apr 2026')).toBeInTheDocument()
    expect(screen.queryByText('Anna George · A visit')).toBeNull()
    expect(screen.getByText(/^One visit\./)).toBeInTheDocument()
  })

  it('on a pastor’s page, a removed visit can be deleted for good too', async () => {
    fill([binned('b2', 'guest_visit', 'Pastor Godlee Cherian · Easter · 3 Apr 2026', 'p1')])
    const user = show('/guest-pastors/p1')
    await user.click(await screen.findByRole('button', { name: /Recently removed visits/ }))
    await user.click(screen.getByRole('button', { name: 'Delete Pastor Godlee Cherian · Easter · 3 Apr 2026 for good' }))
    const asked = await screen.findByRole('alertdialog')
    expect(asked).toHaveTextContent('The visit, the form they sent for it and its files go.')
    await user.click(within(asked).getByRole('button', { name: 'Delete for good' }))
    await waitFor(() => expect(calls).toContainEqual({ fn: 'recycle_bin_delete', args: { p_id: 'b2' } }))
  })

  it('says a pastor can be put back, removes them, and offers Undo', async () => {
    let toasts: Toast[] = []
    const stop = subscribeToasts((t) => (toasts = t))
    const user = show('/guest-pastors/p1')
    await user.click(await screen.findByRole('button', { name: 'Remove from the directory' }))
    const asked = await screen.findByRole('alertdialog')
    // It used to say "It cannot be undone".
    expect(asked).toHaveTextContent('Their 2 visits go with them')
    expect(asked).toHaveTextContent('They can be put back from Recently removed, under the three dots on Guest Pastors, for 30 days. Then they are gone for good.')
    expect(asked).not.toHaveTextContent('cannot be undone')
    await user.click(within(asked).getByRole('button', { name: 'Remove them' }))
    await waitFor(() => expect(calls).toContainEqual({ fn: 'guest_pastor_remove', args: { p_id: 'p1' } }))
    const toast = await waitFor(() => {
      const t = toasts.find((x) => x.text === 'Pastor Godlee Cherian is removed from the directory.')
      expect(t).toBeDefined()
      return t!
    })
    expect(toast.action?.label).toBe('Undo')
    toast.action!.run()
    await waitFor(() => expect(calls).toContainEqual({ fn: 'recycle_bin_restore_item', args: { p_kind: 'guest_pastor', p_item: 'p1' } }))
    for (const t of toasts) dismissToast(t.id)
    stop()
  })

  it('says a visit can be put back, removes it, and offers Undo', async () => {
    let toasts: Toast[] = []
    const stop = subscribeToasts((t) => (toasts = t))
    const user = show('/guest-pastors/p1?visit=coming')
    await user.click(await screen.findByRole('button', { name: 'Remove the visit' }))
    const asked = await screen.findByRole('alertdialog')
    expect(asked).toHaveTextContent('It can be put back from Recently removed visits, at the foot of this page, for 30 days.')
    expect(asked).not.toHaveTextContent('deleted for good')
    await user.click(within(asked).getByRole('button', { name: 'Remove the visit' }))
    await waitFor(() => expect(calls).toContainEqual({ fn: 'guest_visit_remove', args: { p_id: 'coming' } }))
    const toast = await waitFor(() => {
      const t = toasts.find((x) => x.text === 'The visit is removed.')
      expect(t).toBeDefined()
      return t!
    })
    toast.action!.run()
    await waitFor(() => expect(calls).toContainEqual({ fn: 'recycle_bin_restore_item', args: { p_kind: 'guest_visit', p_item: 'coming' } }))
    for (const t of toasts) dismissToast(t.id)
    stop()
  })

  it('asks which files nothing points at when the directory is opened, and removes none where there are none', async () => {
    show('/guest-pastors')
    await waitFor(() => expect(calls.some((c) => c.fn === 'guest_file_orphans')).toBe(true))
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
    // The frame asks for the church's logo (0398), which carries nothing of the link. The link itself is never sent.
    expect(calls.filter((c) => c.fn !== 'church_logo_path')).toHaveLength(0)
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
    expect(screen.getByRole('textbox', { name: 'Full Name' })).toHaveValue('Pastor Godlee Cherian')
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
    await user.type(screen.getByRole('textbox', { name: 'Arriving from' }), 'Newtown')
    await user.type(screen.getByRole('textbox', { name: 'Going on to' }), 'Leicester')
    await user.click(screen.getByRole('checkbox', { name: 'Accessibility requirements' }))
    await user.type(screen.getByRole('textbox', { name: 'Signature: your full name, typed' }), '  Godlee Cherian ')
    await user.click(screen.getByRole('button', { name: 'Send to the church' }))
    await waitFor(() => expect(calls.some((c) => c.fn === 'guest_form_submit')).toBe(true))
    const sent = calls.find((c) => c.fn === 'guest_form_submit')!.args
    expect(sent.p_token).toBe(TOKEN)
    expect(sent.p_photo).toBeNull()
    // The number goes as it is dialled from anywhere: the country code and no spaces.
    expect(sent.p_answers).toMatchObject({
      full_name: 'Pastor Godlee Cherian',
      phone: '+919847012345',
      diet: ['vegetarian'],
      travel_mode: 'train',
      arrival_from: 'Newtown',
      departure_to: 'Leicester',
      accessibility_needed: true,
      confirmed: true,
      signed_name: 'Godlee Cherian',
    })
    // Nothing was drawn, so no signature is sent: the typed name is the one that is needed.
    expect(sent.p_answers).not.toHaveProperty('signature')
    expect(await screen.findByText('Thank you. The church has your details.')).toBeInTheDocument()
  })

  it('asks what the paper form asks, under the paper’s headings and with its confirmation', async () => {
    rpcData.guest_form_view = open
    show(`/guest-form/${TOKEN}`)
    await screen.findByRole('heading', { name: 'Dear Pastor Godlee Cherian,' })
    const headings = screen.getAllByRole('group').flatMap((g) => (g.tagName === 'FIELDSET' ? [g.querySelector('legend')?.textContent] : []))
    expect(headings).toEqual(['Personal Information', 'Meeting Schedule', 'Travel Details', 'Accommodation Preferences', 'Dietary Requirements', 'Additional Needs or Preferences', 'Confirmation'])
    for (const name of ['Full Name', 'Phone Number', 'Email Address', 'Organization Name', 'Place', 'Preferred Meeting Times', 'Arriving from', 'Going on to', 'Other Requirements or Preferences']) {
      expect(screen.getByRole('textbox', { name }), name).toBeInTheDocument()
    }
    for (const name of ['Airplane', 'Train', 'Car', 'Other']) expect(within(screen.getByRole('radiogroup', { name: 'Preferred Mode of Travel' })).getByRole('radio', { name }), name).toBeInTheDocument()
    for (const name of ['Hotel', 'Pastor’s house', 'Hosted by a church member', 'Other']) expect(within(screen.getByRole('radiogroup', { name: 'Type of Accommodation Preferred' })).getByRole('radio', { name }), name).toBeInTheDocument()
    for (const name of ['Booking assistance', 'Local transportation (e.g., from airport to accommodation)', 'Accessibility requirements', 'Vegetarian', 'Non-Vegetarian', 'Gluten-free', 'Allergies (please specify)']) {
      expect(screen.getByRole('checkbox', { name }), name).toBeInTheDocument()
    }
    expect(screen.getByRole('checkbox', { name: 'I confirm that the above information is accurate and authorize the organizing team to arrange my travel and stay based on this information.' })).not.toBeChecked()
    expect(screen.getByText('Date:')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Your signature: not signed yet' })).toBeInTheDocument()
  })

  it('takes a phone number of any country, by its country or typed with a plus', async () => {
    rpcData.guest_form_view = { ...open, answers: { full_name: 'Pastor Godlee Cherian' } }
    const user = show(`/guest-form/${TOKEN}`)
    await screen.findByRole('heading', { name: 'Dear Pastor Godlee Cherian,' })
    expect(screen.getByRole('combobox', { name: 'Country of the phone number' })).toBeInTheDocument()
    // Pasted from their contacts, a Nigerian number: the plus says the country by itself.
    await user.type(screen.getByRole('textbox', { name: 'Phone Number' }), '+234 803 123 4567')
    await user.click(screen.getByRole('checkbox', { name: /I confirm/ }))
    await user.type(screen.getByRole('textbox', { name: 'Signature: your full name, typed' }), 'Godlee Cherian')
    await user.click(screen.getByRole('button', { name: 'Send to the church' }))
    await waitFor(() => expect(calls.some((c) => c.fn === 'guest_form_submit')).toBe(true))
    expect(calls.find((c) => c.fn === 'guest_form_submit')!.args.p_answers).toMatchObject({ phone: '+2348031234567' })
  })

  it('will not send a number that is not one, and says so', async () => {
    rpcData.guest_form_view = { ...open, answers: { full_name: 'Pastor Godlee Cherian', email: 'godlee@example.org' } }
    const user = show(`/guest-form/${TOKEN}`)
    await screen.findByRole('heading', { name: 'Dear Pastor Godlee Cherian,' })
    await user.type(screen.getByRole('textbox', { name: 'Phone Number' }), '12')
    await user.click(screen.getByRole('checkbox', { name: /I confirm/ }))
    await user.type(screen.getByRole('textbox', { name: 'Signature: your full name, typed' }), 'Godlee Cherian')
    await user.click(screen.getByRole('button', { name: 'Send to the church' }))
    expect(screen.getByRole('button', { name: 'That phone number does not look right for the country chosen.' })).toBeInTheDocument()
    expect(calls.some((c) => c.fn === 'guest_form_submit')).toBe(false)
  })

  it('says the church filled it in, where it did, and asks them to check and sign', async () => {
    rpcData.guest_form_view = { ...open, from_last_time: false, by_church: true, answers: { ...open.answers, arrival_from: 'Newtown' } }
    show(`/guest-form/${TOKEN}`)
    expect(await screen.findByText(/The church has filled this in from what you told them/)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Arriving from' })).toHaveValue('Newtown')
    expect(screen.getByRole('textbox', { name: 'Signature: your full name, typed' })).toHaveValue('')
  })
})

/*
 * More than one number (0369): the main one as before, and up to two more,
 * each said to be what it is.
 */
describe('a pastor’s other phone numbers', () => {
  const open = { state: 'open', name: 'Pastor Godlee Cherian', occasion: null, from: iso(10), to: iso(12), sent: false, sent_at: null, from_last_time: false, has_photo: false, answers: { full_name: 'Pastor Godlee Cherian', phone: '+919847012345' } }
  const sign = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(screen.getByRole('checkbox', { name: /I confirm/ }))
    await user.type(screen.getByRole('textbox', { name: 'Signature: your full name, typed' }), 'Godlee Cherian')
    await user.click(screen.getByRole('button', { name: 'Send to the church' }))
  }

  it('are not on the form until asked for, so it reads as the paper does', async () => {
    rpcData.guest_form_view = open
    const user = show(`/guest-form/${TOKEN}`)
    await screen.findByRole('heading', { name: 'Dear Pastor Godlee Cherian,' })
    expect(screen.queryByRole('group', { name: /number$/ })).toBeNull()
    await sign(user)
    await waitFor(() => expect(calls.some((c) => c.fn === 'guest_form_submit')).toBe(true))
    expect(calls.find((c) => c.fn === 'guest_form_submit')!.args.p_answers).not.toHaveProperty('more_phones')
  })

  it('take a second and a third number, each of any country, and no fourth', async () => {
    rpcData.guest_form_view = open
    const user = show(`/guest-form/${TOKEN}`)
    await screen.findByRole('heading', { name: 'Dear Pastor Godlee Cherian,' })
    await user.click(screen.getByRole('button', { name: 'Add another number' }))
    // The second number is most often the one they message on.
    await user.type(screen.getByRole('textbox', { name: 'WhatsApp number' }), '+44 7911 123456')
    await user.click(screen.getByRole('button', { name: 'Add another number' }))
    await user.type(screen.getByRole('textbox', { name: 'Office number' }), '+91 353 250 0000')
    expect(screen.queryByRole('button', { name: 'Add another number' })).toBeNull()
    await sign(user)
    await waitFor(() => expect(calls.some((c) => c.fn === 'guest_form_submit')).toBe(true))
    expect(calls.find((c) => c.fn === 'guest_form_submit')!.args.p_answers).toMatchObject({
      phone: '+919847012345',
      more_phones: [
        { label: 'whatsapp', number: '+447911123456' },
        { label: 'office', number: '+913532500000' },
      ],
    })
  })

  it('leave out a row that was added and not filled in, and one that was taken off', async () => {
    rpcData.guest_form_view = { ...open, answers: { ...open.answers, more_phones: [{ label: 'home', number: '+912222222222' }] } }
    const user = show(`/guest-form/${TOKEN}`)
    await screen.findByRole('heading', { name: 'Dear Pastor Godlee Cherian,' })
    // What the church has of them is there already.
    expect(screen.getByRole('group', { name: 'Home number' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Add another number' }))
    await user.click(screen.getByRole('button', { name: 'Take the Home number off' }))
    expect(screen.queryByRole('group', { name: 'Home number' })).toBeNull()
    await sign(user)
    await waitFor(() => expect(calls.some((c) => c.fn === 'guest_form_submit')).toBe(true))
    expect(calls.find((c) => c.fn === 'guest_form_submit')!.args.p_answers).not.toHaveProperty('more_phones')
  })

  it('will not send one that is not a number', async () => {
    rpcData.guest_form_view = open
    const user = show(`/guest-form/${TOKEN}`)
    await screen.findByRole('heading', { name: 'Dear Pastor Godlee Cherian,' })
    await user.click(screen.getByRole('button', { name: 'Add another number' }))
    await user.type(screen.getByRole('textbox', { name: 'WhatsApp number' }), '12')
    await sign(user)
    expect(screen.getByRole('button', { name: 'One of the other phone numbers does not look right for its country.' })).toBeInTheDocument()
    expect(calls.some((c) => c.fn === 'guest_form_submit')).toBe(false)
  })

  it('show on the pastor’s page, a WhatsApp number opening WhatsApp and the rest rung', async () => {
    rows.guest_pastors = [{ ...pastor, more_phones: [{ label: 'whatsapp', number: '+447911123456' }, { label: 'office', number: '+913532500000' }] }]
    show('/guest-pastors/p1')
    await screen.findByRole('heading', { name: 'Pastor Godlee Cherian', level: 1 })
    expect(screen.getByRole('link', { name: '+44 7911 123456' })).toHaveAttribute('href', 'https://wa.me/447911123456')
    expect(screen.getByRole('link', { name: '+91 353 250 0000' })).toHaveAttribute('href', 'tel:+913532500000')
  })

  it('are the church’s to add, change and clear on the pastor’s own sheet', async () => {
    rows.guest_pastors = [{ ...pastor, more_phones: [{ label: 'office', number: '+913532500000' }] }]
    rpcData.guest_pastor_save = { id: 'p1' }
    const user = show('/guest-pastors/p1')
    await user.click(await screen.findByRole('button', { name: 'Change their details' }))
    const sheet = await screen.findByRole('dialog', { name: 'Pastor Godlee Cherian' })
    await user.click(within(sheet).getByRole('button', { name: 'Take the Office number off' }))
    await user.click(within(sheet).getByRole('button', { name: 'Save the changes' }))
    await waitFor(() => expect(calls.some((c) => c.fn === 'guest_pastor_save')).toBe(true))
    // An empty list, not nothing: nothing would leave them as they were.
    expect(calls.find((c) => c.fn === 'guest_pastor_save')!.args).toMatchObject({ p_id: 'p1', p_phone: '+919847012345', p_more_phones: [] })
  })

  it('reach the database from a new pastor’s sheet', async () => {
    rpcData.guest_pastor_save = { id: 'p9', made: true }
    const user = show('/guest-pastors')
    await user.click(await screen.findByRole('button', { name: 'Add a guest pastor' }))
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'John Thomas')
    await user.type(screen.getByRole('textbox', { name: 'Phone' }), '+91 90748 28460')
    await user.click(screen.getByRole('button', { name: 'Add another number' }))
    await user.type(screen.getByRole('textbox', { name: 'WhatsApp number' }), '+91 98470 12345')
    await user.click(screen.getByRole('button', { name: 'Add to the directory' }))
    await waitFor(() => expect(calls.some((c) => c.fn === 'guest_pastor_save')).toBe(true))
    expect(calls.find((c) => c.fn === 'guest_pastor_save')!.args).toMatchObject({ p_phone: '+919074828460', p_more_phones: [{ label: 'whatsapp', number: '+919847012345' }] })
  })
})

/*
 * A visit the pastor dates (0368): "Add a visit" can ask them instead of
 * being told the days, and the form they are sent says them.
 */
describe('asking the pastor for the days', () => {
  it('adds a visit with no days, to be said on the form', async () => {
    rpcData.guest_visit_save = 'new-visit'
    const user = show('/guest-pastors/p1')
    await user.click(await screen.findByRole('button', { name: 'Add a visit' }))
    const sheet = await screen.findByRole('dialog', { name: 'A visit by Pastor Godlee Cherian' })
    await user.type(within(sheet).getByRole('textbox', { name: /^What for/ }), 'Convention')
    // Knowing the days is how it starts; asking takes the two day boxes away.
    expect(within(sheet).getByRole('radio', { name: /We know the days/ })).toBeChecked()
    await user.click(within(sheet).getByRole('radio', { name: /Ask them/ }))
    expect(within(sheet).getByText(/email them the link, or copy it/)).toBeInTheDocument()
    await user.click(within(sheet).getByRole('button', { name: 'Add the visit' }))
    await waitFor(() => expect(calls.some((c) => c.fn === 'guest_visit_save')).toBe(true))
    expect(calls.find((c) => c.fn === 'guest_visit_save')!.args).toEqual({ p_id: null, p_pastor: 'p1', p_occasion: 'Convention', p_from: null, p_to: null, p_notes: '', p_ask: true })
  })

  it('still wants the first day when the days are ours to say', async () => {
    const user = show('/guest-pastors/p1')
    await user.click(await screen.findByRole('button', { name: 'Add a visit' }))
    const sheet = await screen.findByRole('dialog', { name: 'A visit by Pastor Godlee Cherian' })
    await user.click(within(sheet).getByRole('button', { name: 'Add the visit' }))
    expect(await within(sheet).findByText('Say the first day of the visit.')).toBeInTheDocument()
    expect(calls.some((c) => c.fn === 'guest_visit_save')).toBe(false)
  })

  it('shows such a visit with no days yet, its link ready to send', async () => {
    rows.guest_pastor_visits = [visit('asked', 0, 0, { from_date: null, to_date: null, days_theirs: true, occasion: 'Convention' })]
    const user = show('/guest-pastors/p1')
    const card = (await screen.findAllByRole('article'))[0]
    expect(within(card).getByText('No days yet')).toBeInTheDocument()
    expect(within(card).getByText('Convention · They are asked for the days')).toBeInTheDocument()
    await user.click(within(card).getByRole('button', { name: /No days yet/ }))
    expect(within(card).getByText(/the form asks them when they arrive and leave/)).toBeInTheDocument()
    expect(within(card).getByRole('button', { name: 'Email them the link' })).toBeInTheDocument()
    expect(within(card).getByRole('button', { name: 'Copy the link' })).toBeInTheDocument()
  })

  it('says in the list that they are coming and the days are still to be said', async () => {
    rows.guest_pastor_visits = [visit('asked', 0, 0, { from_date: null, to_date: null, days_theirs: true, occasion: 'Convention' })]
    show('/guest-pastors')
    const links = await screen.findAllByRole('link')
    expect(within(links[0]).getByText('Coming, days to be said · Convention')).toBeInTheDocument()
  })

  it('says the days are theirs once they have given them, and keeps asking unless we fix them', async () => {
    rows.guest_pastor_visits = [visit('asked', 10, 12, { days_theirs: true, occasion: 'Convention', answers, answered_at: '2026-11-30T10:00:00Z' })]
    const user = show('/guest-pastors/p1')
    const card = (await screen.findAllByRole('article'))[0]
    await user.click(within(card).getByRole('button', { name: /Convention/ }))
    expect(within(card).getByText(/These days are the ones they gave on the form/)).toBeInTheDocument()
    await user.click(within(card).getByRole('button', { name: 'Change the visit' }))
    const sheet = await screen.findByRole('dialog', { name: 'The visit' })
    expect(within(sheet).getByRole('radio', { name: /Ask them/ })).toBeChecked()
    // Changing only the notes leaves the days theirs.
    await user.click(within(sheet).getByRole('button', { name: 'Save the changes' }))
    await waitFor(() => expect(calls.some((c) => c.fn === 'guest_visit_save')).toBe(true))
    expect(calls.find((c) => c.fn === 'guest_visit_save')!.args).toMatchObject({ p_id: 'asked', p_from: null, p_to: null, p_ask: true })
  })

  it('does not offer asking on a visit the church has dated', async () => {
    const user = show('/guest-pastors/p1')
    const cards = await screen.findAllByRole('article')
    await user.click(within(cards[0]).getByRole('button', { name: /Anniversary weekend/ }))
    await user.click(within(cards[0]).getByRole('button', { name: 'Change the visit' }))
    const sheet = await screen.findByRole('dialog', { name: 'The visit' })
    expect(within(sheet).queryByRole('radio', { name: /Ask them/ })).toBeNull()
  })
})

describe('the form, where the church asked for the days', () => {
  const asked = { state: 'open', name: 'Pastor Godlee Cherian', occasion: 'Convention', from: null, to: null, asks_days: true, sent: false, sent_at: null, from_last_time: false, has_photo: false, answers: { full_name: 'Pastor Godlee Cherian', email: 'godlee@example.org' } }

  it('says so, names no days, and will not be sent without them', async () => {
    rpcData.guest_form_view = asked
    const user = show(`/guest-form/${TOKEN}`)
    await screen.findByRole('heading', { name: 'Dear Pastor Godlee Cherian,' })
    expect(screen.getByText(/for Convention\. Please tell us the days you can come/)).toBeInTheDocument()
    expect(screen.getByText(/these are the days of your visit/)).toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: /I confirm/ }))
    await user.type(screen.getByRole('textbox', { name: 'Signature: your full name, typed' }), 'Godlee Cherian')
    await user.click(screen.getByRole('button', { name: 'Send to the church' }))
    expect(screen.getByRole('button', { name: 'Give the day you arrive.' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Give the day you leave.' })).toBeInTheDocument()
    expect(calls.some((c) => c.fn === 'guest_form_submit')).toBe(false)
  })

  it('sends the days alone, or with a time where one is given', async () => {
    rpcData.guest_form_view = asked
    const user = show(`/guest-form/${TOKEN}`)
    await screen.findByRole('heading', { name: 'Dear Pastor Godlee Cherian,' })
    // The time waits for the day.
    expect(screen.getByLabelText('Arrival time')).toBeDisabled()
    await user.type(screen.getByLabelText('Arrival Date'), iso(30))
    expect(screen.getByLabelText('Arrival time')).toBeEnabled()
    await user.type(screen.getByLabelText('Arrival time'), '19:00')
    await user.type(screen.getByLabelText('Departure Date'), iso(32))
    await user.click(screen.getByRole('checkbox', { name: /I confirm/ }))
    await user.type(screen.getByRole('textbox', { name: 'Signature: your full name, typed' }), 'Godlee Cherian')
    await user.click(screen.getByRole('button', { name: 'Send to the church' }))
    await waitFor(() => expect(calls.some((c) => c.fn === 'guest_form_submit')).toBe(true))
    expect(calls.find((c) => c.fn === 'guest_form_submit')!.args.p_answers).toMatchObject({ arrival: `${iso(30)}T19:00`, departure: iso(32) })
  })
})

/*
 * A form that came back on paper (0367): the church fills it in on the
 * visit, without the confirmation, which is the pastor's to give.
 */
describe('the church filling a form in for them', () => {
  it('saves what was written, with no confirmation or signature', async () => {
    const user = show('/guest-pastors/p1')
    const cards = await screen.findAllByRole('article')
    await user.click(within(cards[0]).getByRole('button', { name: /Anniversary weekend/ }))
    await user.click(within(cards[0]).getByRole('button', { name: 'Fill it in for them' }))
    const sheet = await screen.findByRole('dialog', { name: 'Fill in their form' })
    // What the directory knows of them is there already.
    expect(within(sheet).getByRole('textbox', { name: 'Full Name' })).toHaveValue('Pastor Godlee Cherian')
    expect(within(sheet).getByRole('textbox', { name: 'Organization Name' })).toHaveValue('Grace Church')
    expect(within(sheet).queryByRole('checkbox', { name: /I confirm/ })).toBeNull()
    await user.type(within(sheet).getByRole('textbox', { name: 'Arriving from' }), 'Newtown')
    await user.click(within(sheet).getByRole('radio', { name: 'Pastor’s house' }))
    await user.click(within(sheet).getByRole('checkbox', { name: 'Non-Vegetarian' }))
    await user.click(within(sheet).getByRole('button', { name: 'Save the form' }))
    await waitFor(() => expect(calls.some((c) => c.fn === 'guest_visit_answers_save')).toBe(true))
    const sent = calls.find((c) => c.fn === 'guest_visit_answers_save')!.args
    expect(sent.p_id).toBe('coming')
    expect(sent.p_answers).toMatchObject({ full_name: 'Pastor Godlee Cherian', phone: '+919847012345', arrival_from: 'Newtown', accommodation: 'pastors_house', diet: ['non_vegetarian'] })
    for (const k of ['confirmed', 'signed_name', 'signature']) expect(sent.p_answers, k).not.toHaveProperty(k)
  })

  it('says a form the church entered is not signed, and lets it be changed', async () => {
    rows.guest_pastor_visits = [visit('coming', 10, 12, { occasion: 'Anniversary weekend', answers: { full_name: 'Pastor Godlee Cherian', arrival_from: 'Newtown' }, answers_by: 'me', answered_at: '2026-11-30T10:00:00Z' })]
    const user = show('/guest-pastors/p1')
    const card = (await screen.findAllByRole('article'))[0]
    expect(within(card).getByText('Filled in by the church')).toBeInTheDocument()
    await user.click(within(card).getByRole('button', { name: /Anniversary weekend/ }))
    expect(within(card).getByText(/They have not signed it\./)).toBeInTheDocument()
    expect(within(card).getByText('from Newtown')).toBeInTheDocument()
    expect(within(card).getByRole('button', { name: 'Change what you entered' })).toBeInTheDocument()
  })

  it('is not offered over a form they signed and sent themselves, which shows their signature', async () => {
    rows.guest_pastor_visits = [visit('was', -30, -28, { occasion: 'Missions conference', answers: { ...answers, signature: 'M10 20 L30 40' }, answered_at: '2026-10-01T10:00:00Z' })]
    const user = show('/guest-pastors/p1')
    const card = (await screen.findAllByRole('article'))[0]
    await user.click(within(card).getByRole('button', { name: /Missions conference/ }))
    expect(within(card).getByRole('img', { name: 'Signed by hand: Godlee Cherian' })).toBeInTheDocument()
    expect(within(card).queryByRole('button', { name: /Fill it in|Change what you entered/ })).toBeNull()
  })

  it('is offered for a visit long over, whose link is closed', async () => {
    rows.guest_pastor_visits = [visit('was', -30, -28, { occasion: 'Missions conference' })]
    const user = show('/guest-pastors/p1')
    const card = (await screen.findAllByRole('article'))[0]
    await user.click(within(card).getByRole('button', { name: /Missions conference/ }))
    expect(within(card).getByRole('button', { name: 'Fill it in for them' })).toBeInTheDocument()
    expect(within(card).queryByRole('button', { name: /Email/ })).toBeNull()
  })
})

/*
 * 0384. The Owner, 10 December 2026: "a link that be sent to him via email
 * which shows information regarding the service time, their accommodation
 * if set by church etc", and of a first-time pastor, the personal link and
 * an open one: "Both option 1 or option 2 are supported".
 */
describe('the visit as the church has arranged it (0384)', () => {
  const open = {
    state: 'open', name: 'Pastor Godlee Cherian', occasion: 'Anniversary weekend', from: iso(10), to: iso(12), sent: true, sent_at: '2026-12-01T10:00:00Z', from_last_time: false, has_photo: false,
    plan: { stay: 'The Grange Hotel, 4 Mill Lane', contact_name: 'Ada Admin', contact_phone: '07700 900111' },
    talks: [{ on: '2027-06-06', name: 'English Service', time: '10:30', topic: 'Faith that works' }],
    answers: { full_name: 'Pastor Godlee Cherian', phone: '+919847012345' },
  }

  it('shows the pastor, on their link, when they speak, where they stay and who to call', async () => {
    rpcData.guest_form_view = open
    show(`/guest-form/${TOKEN}`)
    const visit = await screen.findByRole('region', { name: 'Your visit' })
    expect(within(visit).getByText('Sunday 6 June 2027, 10:30: English Service (Faith that works)')).toBeInTheDocument()
    expect(within(visit).getByText('The Grange Hotel, 4 Mill Lane')).toBeInTheDocument()
    expect(within(visit).getByText('Ada Admin, 07700 900111')).toBeInTheDocument()
    // A part the church left empty has no heading.
    expect(within(visit).queryByText('Meals')).toBeNull()
  })

  it('shows nothing of it while the church has arranged nothing', async () => {
    rpcData.guest_form_view = { ...open, plan: null, talks: [] }
    show(`/guest-form/${TOKEN}`)
    await screen.findByRole('heading', { name: 'Dear Pastor Godlee Cherian,' })
    expect(screen.queryByRole('region', { name: 'Your visit' })).toBeNull()
  })

  it('lets whoever keeps the directory set it on the visit, and email it', async () => {
    const user = show('/guest-pastors/p1')
    const cards = await screen.findAllByRole('article')
    await user.click(within(cards[0]).getByRole('button', { name: /Anniversary weekend/ }))
    const part = within(cards[0]).getByRole('region', { name: 'What they see of their visit' })
    // Nothing arranged, and no service on it yet: nothing to email.
    expect(within(part).queryByRole('button', { name: /Email/ })).toBeNull()
    await user.click(within(part).getByRole('button', { name: 'Add' }))
    const sheet = screen.getByRole('dialog', { name: 'What you have arranged' })
    await user.type(within(sheet).getByRole('textbox', { name: 'Where they are staying' }), 'The Grange Hotel')
    await user.type(within(sheet).getByRole('textbox', { name: 'Who to call' }), 'Ada Admin')
    await user.click(within(sheet).getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(calls.find((c) => c.fn === 'guest_visit_plan_save')?.args).toEqual({ p_id: 'coming', p_plan: { stay: 'The Grange Hotel', contact_name: 'Ada Admin' } }))
  })

  it('shows on the card what they see, and emails them the details', async () => {
    rows.guest_pastor_visits = rows.guest_pastor_visits.map((v) => (v.id === 'coming' ? { ...v, plan: { stay: 'The Grange Hotel' } } : v))
    const user = show('/guest-pastors/p1')
    const cards = await screen.findAllByRole('article')
    await user.click(within(cards[0]).getByRole('button', { name: /Anniversary weekend/ }))
    const part = within(cards[0]).getByRole('region', { name: 'What they see of their visit' })
    expect(within(part).getByText('The Grange Hotel')).toBeInTheDocument()
    await user.click(within(part).getByRole('button', { name: 'Email them the details' }))
    await waitFor(() => expect(calls.find((c) => c.fn === 'guest_visit_send_plan')?.args).toEqual({ p_id: 'coming' }))
  })

  it('still calls the form “not sent yet” when only the details were emailed', async () => {
    rows.guest_pastor_mail = [{ id: 'm9', visit_id: 'coming', kind: 'plan', email: 'godlee@example.org', created_at: '2026-12-01T10:00:00Z', sent_at: '2026-12-01T10:00:05Z', failed: null }]
    const user = show('/guest-pastors/p1')
    const cards = await screen.findAllByRole('article')
    expect(within(cards[0]).getByText('Form not sent yet')).toBeInTheDocument()
    await user.click(within(cards[0]).getByRole('button', { name: /Anniversary weekend/ }))
    expect(within(cards[0]).getByRole('button', { name: 'Email them the link' })).toBeInTheDocument()
  })
})

describe('the open registration link (0384)', () => {
  const OPEN = 'cd'.repeat(16)
  const THEIRS = 'ef'.repeat(16)

  it('says so when the link has been closed or replaced', async () => {
    rpcData.guest_open_view = null
    show(`/guest-register/${OPEN}`)
    expect(await screen.findByRole('heading', { name: 'This link is no longer open' })).toBeInTheDocument()
  })

  it('takes a pastor the church has not added, with no photo, and hands them their own link', async () => {
    rpcData.guest_open_view = { state: 'open' }
    rpcData.guest_open_submit = THEIRS
    const user = show(`/guest-register/${OPEN}`)
    expect(await screen.findByRole('heading', { name: 'Welcome,' })).toBeInTheDocument()
    // Nothing is uploaded by somebody the church has not looked at.
    expect(screen.queryByLabelText('A photo of you')).toBeNull()
    await user.type(screen.getByRole('textbox', { name: 'Full Name' }), 'Pastor Mary Koshy')
    await user.type(screen.getByRole('textbox', { name: 'Email Address' }), 'mary@example.org')
    await user.type(screen.getByLabelText('Arrival Date'), iso(30))
    await user.type(screen.getByLabelText('Departure Date'), iso(32))
    await user.click(screen.getByRole('checkbox', { name: /I confirm/ }))
    await user.type(screen.getByRole('textbox', { name: 'Signature: your full name, typed' }), 'Mary Koshy')
    await user.click(screen.getByRole('button', { name: 'Send to the church' }))
    await waitFor(() => expect(calls.some((c) => c.fn === 'guest_open_submit')).toBe(true))
    const sent = calls.find((c) => c.fn === 'guest_open_submit')!.args
    expect(sent.p_token).toBe(OPEN)
    expect(sent.p_answers).toMatchObject({ full_name: 'Pastor Mary Koshy', email: 'mary@example.org', arrival: iso(30), departure: iso(32), confirmed: true, signed_name: 'Mary Koshy' })
    expect(calls.some((c) => c.fn === 'guest_form_submit')).toBe(false)
    expect(await screen.findByText('Thank you. The church has your details.')).toBeInTheDocument()
    expect(screen.getByText(new RegExp(`/guest-form/${THEIRS}$`))).toBeInTheDocument()
  })

  it('keeps whoever came through it out of the directory until approved, in a list of their own', async () => {
    rows.guest_pastors = [...rows.guest_pastors, { ...pastor, id: 'p3', number: 3, title: null, name: 'Pastor Mary Koshy', email: 'mary@example.org', phone: null, home_church: 'Hope Chapel', place: 'Leeds', pending: true }]
    const user = show('/guest-pastors')
    const waiting = await screen.findByRole('region', { name: 'Waiting for approval' })
    expect(within(waiting).getByRole('heading', { name: 'One registration is waiting for you' })).toBeInTheDocument()
    expect(within(waiting).getByRole('link', { name: 'Pastor Mary Koshy' })).toHaveAttribute('href', '/guest-pastors/p3')
    // Not in the directory's own list, which is the two the church added.
    expect(screen.getAllByRole('link', { name: /Godlee Cherian|Anna George|Mary Koshy/ })).toHaveLength(3)
    await user.click(within(waiting).getByRole('button', { name: 'Approve Pastor Mary Koshy' }))
    await waitFor(() => expect(calls.find((c) => c.fn === 'guest_pastor_approve')?.args).toEqual({ p_id: 'p3' }))
  })

  it('is off until turned on, and then shows the link to copy', async () => {
    const user = show('/guest-pastors')
    const card = await screen.findByRole('region', { name: 'Open registration link' })
    // Nothing to open while it is off.
    expect(within(card).queryByRole('link', { name: 'Open the link' })).toBeNull()
    await user.click(within(card).getByRole('button', { name: 'Turn it on' }))
    await waitFor(() => expect(calls.find((c) => c.fn === 'guest_open_link_set')?.args).toEqual({ p_on: true }))
  })

  it('shows the link while it is on, and asks before replacing it', async () => {
    rows.guest_open_link = [{ token: OPEN }]
    const user = show('/guest-pastors')
    const card = await screen.findByRole('region', { name: 'Open registration link' })
    expect(within(card).getByText(`https://rim-church-app.vercel.app/guest-register/${OPEN}`)).toBeInTheDocument()
    // The Owner, 12 December 2026: "add button OPEN LINK to open that registration link". In a tab of its own.
    const open = within(card).getByRole('link', { name: 'Open the link' })
    expect(open).toHaveAttribute('href', `https://rim-church-app.vercel.app/guest-register/${OPEN}`)
    expect(open).toHaveAttribute('target', '_blank')
    expect(open.getAttribute('rel')).toContain('noopener')
    await user.click(within(card).getByRole('button', { name: 'Replace it' }))
    expect(calls.some((c) => c.fn === 'guest_open_link_set')).toBe(false)
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Replace it' }))
    await waitFor(() => expect(calls.find((c) => c.fn === 'guest_open_link_set')?.args).toEqual({ p_on: true }))
  })

  it('says on their page that somebody is waiting, and approves them there', async () => {
    rows.guest_pastors = [{ ...pastor, pending: true }]
    const user = show('/guest-pastors/p1')
    expect(await screen.findByText(/registered through the open link/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Approve' }))
    await waitFor(() => expect(calls.find((c) => c.fn === 'guest_pastor_approve')?.args).toEqual({ p_id: 'p1' }))
  })
})

