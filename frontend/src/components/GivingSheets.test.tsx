import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { GiverSheet } from './GivingSheets'
import type { Giver } from '../lib/givingRecords'

/*
 * 0387. The Owner, 10 December 2026: "Add a button to remake the reference
 * from a corrected name". A giver's reference is made once from their
 * surname (0386) and stays. Where the name on the record has since been put
 * right, whoever keeps the records can make the reference again from it; the
 * one it had still finds the giver on a bank statement.
 */
const state = vi.hoisted(() => ({ calls: [] as unknown[][], toasts: [] as string[] }))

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
}))

const giver = (over: Partial<Giver> = {}): Giver => ({
  id: 'v1', number: 42, reference: 'RIM-FANCIS-0042', reference_was: [], reference_from_name: 'RIM-FRANCIS-0042', user_id: null, title: 'Mrs',
  first_name: 'Grace', last_name: 'Francis', house: '14', postcode: 'SE15 4QT', address: null, email: null, phone: null, notes: null,
  created_at: '2026-12-01T10:00:00Z', ...over,
})

function show(g: Giver) {
  const onSaved = vi.fn()
  render(<GiverSheet giver={g} declaration={null} onClose={() => undefined} onSaved={onSaved} />)
  return { user: userEvent.setup(), onSaved }
}

beforeEach(() => {
  state.calls = []
  state.toasts = []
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
