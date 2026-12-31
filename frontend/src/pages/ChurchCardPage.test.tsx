import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ChurchCardPage } from './ChurchCardPage'

/* The church's bank card (0447): what each person may press, the question, the record, and who may add people. */

const state = vi.hoisted(() => ({
  caps: [] as string[],
  owner: false,
  tables: {} as Record<string, unknown[]>,
  rpc: {} as Record<string, unknown>,
  refuse: null as string | null,
  keep: null as number | null,
  saved: [] as unknown[],
  calls: [] as { fn: string; args: unknown }[],
  scanned: null as ((text: string) => void) | null,
  phase: 'scanning',
}))

vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ session: { user: { id: 'me' } }, isAdmin: false, isSuperAdmin: state.owner }) }))
vi.mock('../lib/usePermissions', () => ({ PERMISSIONS_KEY: ['p'], usePermissions: () => ({ can: (c: string) => state.caps.includes(c), grants: [], holder: { owner: state.owner } }) }))
vi.mock('../lib/usePageAccess', () => ({ usePageAccess: () => ({ canOpen: () => true }) }))
vi.mock('../lib/appSettings', async (real) => ({ ...(await real<object>()), useAppSettings: () => ({ timezone: 'Europe/London', church_card_keep_months: state.keep }), updateSettings: async (patch: unknown) => void state.saved.push(patch) }))
vi.mock('../lib/queries', async (real) => ({ ...(await real<object>()), fetchDepartments: async () => [] }))
vi.mock('../lib/qrCamera', () => ({
  useQrCamera: (_video: unknown, onText: (text: string) => void) => {
    state.scanned = onText
    return state.phase
  },
}))
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    from: (table: string) => {
      const answer = { data: state.tables[table] ?? [], error: null }
      const chain: Record<string, unknown> = { then: (ok: (v: unknown) => unknown) => Promise.resolve(answer).then(ok) }
      for (const step of ['select', 'order', 'range', 'eq', 'is', 'in']) chain[step] = () => chain
      return chain
    },
    rpc: async (fn: string, args: unknown) => {
      state.calls.push({ fn, args })
      if (state.refuse && fn === state.refuse) return { data: null, error: { message: 'Somebody else has the card now.', code: 'P0001' } }
      return { data: state.rpc[fn] ?? null, error: null }
    },
  },
}))

const card = (over = {}) => ({ id: 'c1', name: 'Church card', last_four: '4821', name_on_card: null, safe_name: 'The office safe', in_safe: false, holder_id: 'me', holder_name: 'Me Myself', held_since: '2026-12-20T10:00:00Z', lost_at: null, lost_by_name: null, active: true, ...over })
const grace = { holder_id: 'g', holder_name: 'Grace Okafor' }
const offer = (over = {}) => ({ id: 'o1', card_id: 'c1', kind: 'scan', from_id: 'g', from_name: 'Grace Okafor', to_id: 'me', to_name: 'Me Myself', reason: 'Sunday lunch', ...over })
const called = (fn: string) => state.calls.filter((c) => c.fn === fn).map((c) => c.args)

/** Say what it is for, on the sheet that asks (0448). */
async function sayWhy(user: ReturnType<typeof userEvent.setup>, press: string, why = 'Milk') {
  await user.type(await screen.findByLabelText(/need it for|What it is for/), why)
  await user.click(screen.getByRole('button', { name: press }))
}

function show() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <ChurchCardPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

beforeEach(() => {
  Object.assign(state, { caps: ['card.hold'], owner: false, refuse: null, keep: null, saved: [], calls: [], scanned: null, phase: 'scanning' })
  state.tables = { church_cards: [card()], church_card_offers: [], church_card_events: [] }
  state.rpc = { church_card_people: [{ id: 'me', name: 'Me Myself' }, { id: 'g', name: 'Grace Okafor' }, { id: 'd', name: 'Daniel Mathew' }], my_church_card_code: 'a'.repeat(32), church_card_scan: 'Daniel Mathew', church_card_claim: 'asked', church_card_purchases: [] }
})

describe('somebody on the card list', () => {
  it('who has it gives it by name, and is not offered themselves', async () => {
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Search by name' }))
    await sayWhy(user, 'Next')
    const sheet = screen.getByRole('dialog')
    await within(sheet).findByRole('button', { name: 'Grace Okafor' })
    expect(within(sheet).queryByRole('button', { name: 'Me Myself' })).not.toBeInTheDocument()
    await user.type(within(sheet).getByRole('searchbox'), 'dan')
    await user.click(within(sheet).getByRole('button', { name: 'Daniel Mathew' }))
    await waitFor(() => expect(called('church_card_offer')).toEqual([{ p_card: 'c1', p_to: 'd', p_reason: 'Milk' }]))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('scans a code, turns away one that is not a card code, and sends one code once', async () => {
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Scan their code' }))
    await sayWhy(user, 'Next')
    state.scanned!('https://example.org')
    expect(await screen.findByText(/not somebody’s card code/)).toBeInTheDocument()
    expect(called('church_card_scan')).toEqual([])
    const code = `RIM-CARD-${'b'.repeat(32)}`
    state.scanned!(code)
    state.scanned!(code)
    await waitFor(() => expect(called('church_card_scan')).toEqual([{ p_card: 'c1', p_code: 'b'.repeat(32), p_reason: 'Milk' }]))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('says so on the scanner when the scan is refused, and stays open', async () => {
    state.refuse = 'church_card_scan'
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Scan their code' }))
    await sayWhy(user, 'Next')
    state.scanned!(`RIM-CARD-${'b'.repeat(32)}`)
    expect(await within(screen.getByRole('dialog')).findByText('Somebody else has the card now.')).toBeInTheDocument()
  })

  it('offers the name when there is no camera', async () => {
    state.phase = 'denied'
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Scan their code' }))
    await sayWhy(user, 'Next')
    await user.click(within(screen.getByRole('dialog', { name: 'Scan their code' })).getByRole('button', { name: 'Search by name' }))
    expect(screen.getByRole('dialog', { name: 'Who are you giving it to?' })).toBeInTheDocument()
  })

  it('is asked before the card is theirs, and may put the question off without answering it', async () => {
    state.tables = { church_cards: [card(grace)], church_card_offers: [offer()] }
    const user = show()
    const ask = await screen.findByRole('dialog', { name: 'Grace Okafor is giving you the church card' })
    await user.keyboard('{Escape}')
    await waitFor(() => expect(ask).not.toBeInTheDocument())
    expect(called('church_card_answer')).toEqual([])
    await user.click(screen.getByRole('button', { name: 'Yes, I have it' }))
    await waitFor(() => expect(called('church_card_answer')).toEqual([{ p_offer: 'o1', p_yes: true }]))
  })

  it('says no with a reason, or with none', async () => {
    state.tables = { church_cards: [card(grace)], church_card_offers: [offer()] }
    const user = show()
    const ask = await screen.findByRole('dialog', { name: 'Grace Okafor is giving you the church card' })
    // The first press opens the line to say why, and sends nothing.
    await user.click(within(ask).getByRole('button', { name: 'No, I don’t have it' }))
    expect(called('church_card_answer')).toEqual([])
    await user.type(within(ask).getByRole('textbox', { name: 'Why not?' }), 'I am away this week')
    await user.click(within(ask).getByRole('button', { name: 'No, I don’t have it' }))
    await waitFor(() => expect(called('church_card_answer')).toEqual([{ p_offer: 'o1', p_yes: false, p_reason: 'I am away this week' }]))
  })

  it('says it has the card, and the holder is asked', async () => {
    state.tables.church_cards = [card(grace)]
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'I have the card now' }))
    await sayWhy(user, 'I have it')
    await waitFor(() => expect(called('church_card_claim')).toEqual([{ p_card: 'c1', p_reason: 'Milk' }]))
  })

  it('cannot give, take or say they have it without saying what it is for (0448)', async () => {
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Scan their code' }))
    await sayWhy(user, 'Next', ' . ')
    expect(screen.getAllByText('Say what the card is for.').length).toBeGreaterThan(0)
    expect(state.scanned).toBeNull()
    expect(state.calls.filter((c) => c.fn !== 'church_card_people')).toEqual([])
  })

  it('takes it from the safe with a reason, and puts it back without one', async () => {
    state.tables.church_cards = [card({ in_safe: true, holder_id: null, holder_name: 'The office safe' }), card({ id: 'c2', name: 'Second' })]
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Take it from the safe' }))
    await user.click(screen.getByRole('button', { name: 'I have it' }))
    expect(called('church_card_safe')).toEqual([])
    await sayWhy(user, 'I have it', 'Stamps')
    await waitFor(() => expect(called('church_card_safe')).toEqual([{ p_card: 'c1', p_in: false, p_reason: 'Stamps' }]))
    await user.click(screen.getByRole('button', { name: 'Put it back in the safe' }))
    await user.click(screen.getByRole('button', { name: 'It is back' }))
    await waitFor(() => expect(called('church_card_safe')[1]).toEqual({ p_card: 'c2', p_in: true, p_reason: null }))
  })

  it('reads what it is for before saying yes', async () => {
    state.tables = { church_cards: [card(grace)], church_card_offers: [offer()] }
    show()
    expect(await within(await screen.findByRole('dialog')).findByText('For: Sunday lunch')).toBeInTheDocument()
  })

  it('waits for the other person, and can cancel', async () => {
    state.tables.church_card_offers = [offer({ from_id: 'me', from_name: 'Me Myself', to_id: 'd', to_name: 'Daniel Mathew' })]
    const user = show()
    expect(await screen.findByText('Waiting for Daniel Mathew')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Scan their code' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(called('church_card_cancel')).toEqual([{ p_offer: 'o1' }]))
  })

  it('sees who has it, and nothing of the record, the cards or the list', async () => {
    show()
    expect(await screen.findByText('You have the card')).toBeInTheDocument()
    expect(screen.queryByText(/The record/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add a card' })).not.toBeInTheDocument()
    expect(screen.queryByText('Who can use the card')).not.toBeInTheDocument()
    expect(called('church_card_purchases')).toEqual([])
  })

  it('offers nothing on a lost card but finding it', async () => {
    state.tables.church_cards = [card({ lost_at: '2026-12-26T10:00:00Z', lost_by_name: 'Me Myself' })]
    show()
    expect(await screen.findByText('Reported lost. Do not use it.')).toBeInTheDocument()
    expect(screen.getByText(/Only the bank can/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'It has been found' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Scan their code' })).not.toBeInTheDocument()
  })
})

describe('whoever keeps the tracker', () => {
  beforeEach(() => {
    state.caps = ['card.hold', 'card.manage']
    const line = { card_id: 'c1', moves: true, in_safe: false, from_id: null, from_name: null, by_name: 'Me Myself', note: null }
    state.tables.church_card_events = [
      { ...line, id: 'e1', seq: 1, at: '2026-12-01T10:00:00Z', kind: 'start', person_id: 'g', person_name: 'Grace Okafor' },
      { ...line, id: 'e2', seq: 2, at: '2026-12-20T10:00:00Z', kind: 'scan', person_id: 'me', person_name: 'Me Myself', from_id: 'g', from_name: 'Grace Okafor' },
    ]
    state.rpc.church_card_purchases = [{ id: 'p1', claim_id: 'k1', number: 9, people: ['g'], spent_on: '2026-12-05', amount_pence: 1250, what_for: 'Flowers', status: 'approved', receipt: false }]
  })

  it('sees every turn, newest first, with what was bought in it', async () => {
    const user = show()
    await user.click(await screen.findByRole('button', { name: /The record: Church card/ }))
    const lines = within(screen.getByRole('list', { name: /Every handover/ })).getAllByText(/^(Grace Okafor|Me Myself)$/)
    expect(lines.map((l) => l.textContent)).toEqual(['Me Myself', 'Grace Okafor'])
    expect(await screen.findByRole('link', { name: 'Flowers' })).toHaveAttribute('href', '/expenses?claim=k1')
    expect(screen.getByText('£12.50')).toBeInTheDocument()
    expect(screen.getByText(/no receipt/)).toBeInTheDocument()
  })

  it('adds people to the card list, and only the Owner chooses who else can', async () => {
    const user = show()
    await user.click(await screen.findByRole('button', { name: /Who can use the card/ }))
    expect(screen.getByRole('button', { name: /^Card list/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Can add people/ })).not.toBeInTheDocument()
  })

  it('lets the Owner choose who can add people', async () => {
    state.owner = true
    const user = show()
    await user.click(await screen.findByRole('button', { name: /Who can use the card/ }))
    expect(screen.getByRole('button', { name: /^Can add people/ })).toBeInTheDocument()
  })

  it('keeps the record for ever until the Owner says otherwise, and says what would go first (0448)', async () => {
    state.owner = true
    state.tables.church_card_events[0] = { ...(state.tables.church_card_events[0] as object), at: '2020-01-01T10:00:00Z' }
    state.tables.church_card_events.push({ ...(state.tables.church_card_events[0] as object), id: 'e0', seq: 3, at: '2019-01-01T10:00:00Z', kind: 'memory' })
    const user = show()
    await user.click(await screen.findByRole('button', { name: /How long the record is kept/ }))
    expect(screen.getByText('For ever. Nothing is deleted.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
    await user.click(screen.getByRole('combobox', { name: 'How long the record is kept' }))
    await user.click(screen.getByRole('option', { name: '1 year' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    // Grace, from 2020, is who had it when the year starts: only the line before hers goes.
    expect(screen.getByText(/^One line, from .*2019.*cannot be brought back/)).toBeInTheDocument()
    expect(state.saved).toEqual([])
    await user.click(screen.getByRole('button', { name: 'Keep it that long' }))
    await waitFor(() => expect(state.saved).toEqual([{ church_card_keep_months: 12 }]))
  })

  it('lets a keeper read how long, and change nothing', async () => {
    state.keep = 24
    const user = show()
    await user.click(await screen.findByRole('button', { name: /How long the record is kept/ }))
    expect(screen.getByText('For 2 years. Older lines are deleted each night.')).toBeInTheDocument()
    expect(screen.getByText('Only the Owner can change this.')).toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'How long the record is kept' })).not.toBeInTheDocument()
    expect(screen.getByText(/Kept for 2 years/)).toBeInTheDocument()
  })

  it('is told what is missing before a card is added', async () => {
    state.tables = {}
    const user = show()
    await user.click(await screen.findByRole('button', { name: 'Add a card' }))
    await user.type(screen.getByLabelText(/Last four digits/), '12345678')
    expect(screen.getByLabelText(/Last four digits/)).toHaveValue('1234')
    await user.click(screen.getByRole('button', { name: 'Add the card' }))
    expect(screen.getAllByText('Say who has it now.').length).toBeGreaterThan(0)
    expect(called('church_card_save')).toEqual([])
  })
})
