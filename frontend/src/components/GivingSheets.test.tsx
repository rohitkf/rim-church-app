import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { GiverSheet } from './GivingSheets'
import type { Declaration, Giver } from '../lib/givingRecords'

/*
 * 0387. The Owner, 10 December 2026: "Add a button to remake the reference
 * from a corrected name". A giver's reference is made once from their
 * surname (0386) and stays. Where the name on the record has since been put
 * right, whoever keeps the records can make the reference again from it; the
 * one it had still finds the giver on a bank statement.
 */
const state = vi.hoisted(() => ({ calls: [] as unknown[][], toasts: [] as string[], refuse: false }))

vi.mock('../lib/useErrorText', () => ({ useErrorText: () => (_e: unknown, fallback: string) => fallback }))
vi.mock('../lib/toast', () => ({ showToast: (words: string) => void state.toasts.push(words) }))
vi.mock('../lib/givingRecords', async (original) => ({
  ...(await original<typeof import('../lib/givingRecords')>()),
  remakeReference: (id: string) => {
    state.calls.push(['remake', id])
    return Promise.resolve('RIM-FRANCIS-0042')
  },
  saveGiver: (g: unknown) => {
    state.calls.push(['save', g])
    return Promise.resolve('v1')
  },
  declareFor: (...args: unknown[]) => {
    state.calls.push(['declare', ...args])
    return state.refuse ? Promise.reject(new Error('refused')) : Promise.resolve('d1')
  },
  writtenSent: (id: string, on: string | null) => {
    state.calls.push(['written', id, on])
    return Promise.resolve(null)
  },
  confirmDeclaration: (id: string, on: string) => {
    state.calls.push(['checked', id, on])
    return Promise.resolve(null)
  },
}))

const giver = (over: Partial<Giver> = {}): Giver => ({
  id: 'v1', number: 42, reference: 'RIM-FANCIS-0042', reference_was: [], reference_from_name: 'RIM-FRANCIS-0042', user_id: null, title: 'Mrs',
  first_name: 'Grace', last_name: 'Francis', house: '14', postcode: 'SE15 4QT', address: null, email: null, phone: null, notes: null,
  created_at: '2026-12-01T10:00:00Z', ...over,
})

function show(g: Giver | null, declaration: Declaration | null = null) {
  const onSaved = vi.fn()
  render(<GiverSheet giver={g} declaration={declaration} onClose={() => undefined} onSaved={onSaved} />)
  return { user: userEvent.setup(), onSaved }
}

const isoToday = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const daysAgo = (n: number) => new Date(Date.now() - n * 86400e3).toISOString().slice(0, 10)
const declaration = (over: Partial<Declaration> = {}): Declaration => ({
  id: 'd1', giver_id: 'v1', made_on: daysAgo(10), covers_from: daysAgo(10), how: 'paper', wording: 'I want to Gift Aid my donation…', cancelled_on: null, written_sent_on: null,
  confirmed_on: null, ...over,
})

beforeEach(() => {
  state.calls = []
  state.toasts = []
  state.refuse = false
})

describe('remaking a giver’s reference', () => {
  it('is offered where the saved name gives another reference, says what it will be, and asks first', async () => {
    const { user, onSaved } = show(giver())
    expect(screen.getByText('RIM-FANCIS-0042')).toBeInTheDocument()
    expect(screen.getByText('RIM-FRANCIS-0042')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Remake the reference' }))
    const dialog = screen.getByRole('alertdialog')
    expect(within(dialog).getByText('Remake the reference as RIM-FRANCIS-0042?')).toBeInTheDocument()
    // What the keeper needs to know before saying yes: nobody's standing order breaks.
    expect(within(dialog).getByText(/RIM-FANCIS-0042 still finds Mrs Grace Francis on a bank statement/)).toBeInTheDocument()
    expect(state.calls).toEqual([])
    await user.click(within(dialog).getByRole('button', { name: 'Remake it' }))
    await waitFor(() => expect(state.calls).toEqual([['remake', 'v1']]))
    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(state.toasts).toEqual(['The reference is now RIM-FRANCIS-0042.'])
  })

  it('is not offered where the reference already is what the name gives', () => {
    show(giver({ reference: 'RIM-FRANCIS-0042' }))
    expect(screen.queryByRole('button', { name: 'Remake the reference' })).toBeNull()
  })

  it('waits for a name being changed in the sheet to be saved', async () => {
    const { user } = show(giver({ reference: 'RIM-FRANCIS-0042' }))
    const last = screen.getByRole('textbox', { name: 'Last name' })
    await user.clear(last)
    await user.type(last, 'Mensah')
    expect(screen.getByText(/Saving a new name leaves the reference as it is/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Remake the reference' })).toBeNull()
  })

  it('says which references they had before, which a statement still matches', () => {
    show(giver({ reference: 'RIM-FRANCIS-0042', reference_was: ['RIM-FANCIS-0042'] }))
    expect(screen.getByText(/Had before:/)).toHaveTextContent('Had before: RIM-FANCIS-0042. Still matched on a bank statement.')
  })
})

// 0390. The Owner, 10 December 2026, sent HMRC's Gift Aid page "to see if we missed anything or not".
describe('a declaration made out loud', () => {
  it('is said not to count yet, offers the written record to send, and is marked sent with its day', async () => {
    const { user, onSaved } = show(giver({ reference: 'RIM-FRANCIS-0042' }), declaration({ how: 'spoken' }))
    const box = screen.getByRole('group', { name: 'The written record to send' })
    expect(box).toHaveTextContent('Not counted yet. HMRC counts a declaration made out loud only once a written record of it has been sent')
    expect(within(box).getByRole('button', { name: 'Copy The written record' })).toBeInTheDocument()
    expect(within(box).getByRole('button', { name: 'Download it' })).toBeInTheDocument()
    await user.click(within(box).getByRole('button', { name: 'Mark the record as sent' }))
    await waitFor(() => expect(state.calls).toEqual([['written', 'd1', isoToday()]]))
    await waitFor(() => expect(onSaved).toHaveBeenCalled())
  })

  it('says when the record went once it has, and asks for nothing more', () => {
    show(giver({ reference: 'RIM-FRANCIS-0042' }), declaration({ how: 'spoken', written_sent_on: '2026-12-05' }))
    expect(screen.getByText('Written record sent on 2026-12-05.')).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'The written record to send' })).toBeNull()
  })

  it('is not asked of a declaration on paper', () => {
    show(giver({ reference: 'RIM-FRANCIS-0042' }), declaration())
    expect(screen.queryByRole('group', { name: 'The written record to send' })).toBeNull()
  })
})

describe('checking a declaration is still right', () => {
  it('records a check made with the giver in person', async () => {
    const { user } = show(giver({ reference: 'RIM-FRANCIS-0042' }), declaration())
    const box = screen.getByRole('group', { name: 'Checking it is still right' })
    expect(box).toHaveTextContent('Nobody has said it is still right since it was made.')
    expect(box).not.toHaveTextContent('two years or more')
    await user.click(within(box).getByRole('button', { name: 'I checked with them today' }))
    await waitFor(() => expect(state.calls).toEqual([['checked', 'd1', isoToday()]]))
  })

  it('says so when two years have gone without one', () => {
    show(giver({ reference: 'RIM-FRANCIS-0042' }), declaration({ made_on: daysAgo(800), covers_from: daysAgo(800) }))
    expect(screen.getByRole('group', { name: 'Checking it is still right' })).toHaveTextContent('That is two years or more: HMRC suggests checking')
  })
})

describe('cancelling a declaration', () => {
  const asked = async (over: Partial<Declaration>) => {
    const { user } = show(giver({ reference: 'RIM-FRANCIS-0042' }), declaration(over))
    await user.click(screen.getByRole('button', { name: 'Cancel the declaration' }))
    return screen.getByRole('alertdialog')
  }
  it('within 30 days of its written record is as if it had never been made, as the record says', async () => {
    expect(await asked({ how: 'spoken', written_sent_on: daysAgo(5) })).toHaveTextContent('Cancel this declaration, as if it had never been made?')
  })
  it('stops it from today once those days have gone, or where it was made on paper', async () => {
    expect(await asked({ how: 'spoken', made_on: daysAgo(60), covers_from: daysAgo(60), written_sent_on: daysAgo(40) })).toHaveTextContent('Gifts before today still are.')
    cleanup()
    expect(await asked({})).toHaveTextContent('Gifts before today still are.')
  })
})

describe('adding a giver with a declaration', () => {
  const fill = async () => {
    const shown = show(null)
    await shown.user.type(screen.getByRole('textbox', { name: 'First name' }), 'Tobi')
    await shown.user.type(screen.getByRole('textbox', { name: 'Last name' }), 'Ade')
    await shown.user.click(screen.getByRole('button', { name: 'Record a declaration' }))
    return shown
  }
  const add = (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole('button', { name: 'Add the giver' }))
  const address = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.type(screen.getByRole('textbox', { name: 'House name or number' }), '9')
    await user.type(screen.getByRole('textbox', { name: 'Postcode' }), 'SE15 4QT')
  }

  it('asks for the address before anything is saved', async () => {
    const { user } = await fill()
    await add(user)
    expect(await screen.findByText('HMRC needs their house name or number and their postcode.')).toBeInTheDocument()
    expect(state.calls).toEqual([])
  })

  it('saves the same giver again, and not a second one, when the declaration was refused', async () => {
    state.refuse = true
    const { user } = await fill()
    await address(user)
    await add(user)
    await screen.findByText('The giver could not be saved.')
    state.refuse = false
    await add(user)
    await waitFor(() => expect(state.calls).toHaveLength(4))
    expect(state.calls.filter((c) => c[0] === 'save').map((c) => (c[1] as { id: string | null }).id)).toEqual([null, 'v1'])
  })
})

describe('a giver living outside the UK', () => {
  it('is asked for the address in full and the country, and saved as living abroad', async () => {
    const { user } = show(giver({ reference: 'RIM-FRANCIS-0042' }))
    await user.click(screen.getByRole('combobox', { name: 'Where their home is' }))
    await user.click(screen.getByRole('option', { name: 'Outside the UK' }))
    expect(screen.getByRole('textbox', { name: /^Rest of the address/ })).toBeInTheDocument()
    await user.type(screen.getByRole('textbox', { name: 'Country' }), 'France')
    await user.click(screen.getByRole('button', { name: 'Save the changes' }))
    await waitFor(() => expect(state.calls).toHaveLength(1))
    expect(state.calls[0][1]).toMatchObject({ residence: 'abroad', country: 'France' })
  })

  it('has no postcode box for the Channel Islands or the Isle of Man', async () => {
    const { user } = show(giver({ reference: 'RIM-FRANCIS-0042' }))
    await user.click(screen.getByRole('combobox', { name: 'Where their home is' }))
    await user.click(screen.getByRole('option', { name: 'Channel Islands or Isle of Man' }))
    expect(screen.queryByRole('textbox', { name: /Postcode|ZIP/ })).toBeNull()
  })

  it('says a declaration made as a UK donor wants making again when the home moves abroad', async () => {
    const { user } = show(giver({ reference: 'RIM-FRANCIS-0042' }), declaration())
    await user.click(screen.getByRole('combobox', { name: 'Where their home is' }))
    await user.click(screen.getByRole('option', { name: 'Outside the UK' }))
    expect(screen.getByText(/Their declaration was made as a UK donor/)).toBeInTheDocument()
  })
})
