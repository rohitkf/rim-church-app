import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { GiftAidDeclarations } from './GiftAidDeclarations'
import type { Declaration, Giver, GivingBook } from '../lib/givingRecords'

/*
 * The Owner, 10 December 2026: "can we see who all gave declaration for
 * gift aid ? Maybe in the giving records ?" The Givers tab said it one
 * giver at a time, with a mark; this is the whole list.
 */
const state = vi.hoisted(() => ({ opened: [] as string[], files: [] as { name: string; text: string }[] }))

vi.mock('./GivingSheets', () => ({
  GiverSheet: ({ giver, declaration, onSaved }: { giver: { id: string; first_name: string }; declaration: { id: string } | null; onSaved: () => void }) => {
    state.opened.push(`${giver.id}:${declaration?.id ?? 'none'}`)
    return (
      <div role="dialog" aria-label={`${giver.first_name}’s record`}>
        <button type="button" onClick={onSaved}>
          Save
        </button>
      </div>
    )
  },
}))
vi.mock('../lib/downloadFile', () => ({
  downloadFile: (bytes: Uint8Array, name: string) => {
    state.files.push({ name, text: new TextDecoder().decode(bytes) })
  },
}))

const iso = (monthsAgo: number) => {
  const d = new Date()
  d.setMonth(d.getMonth() - monthsAgo)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(Math.min(d.getDate(), 28)).padStart(2, '0')}`
}
const giver = (id: string, first: string, last: string, number: number): Giver => ({
  id, number, reference: `RIM-${first.toUpperCase()}${last[0]}-${String(number).padStart(4, '0')}`, user_id: null, title: null, first_name: first, last_name: last, house: '14', postcode: 'SE15 4QT',
  address: null, email: null, phone: null, notes: null, created_at: '2026-01-01T00:00:00Z',
})
const declaration = (id: string, giverId: string, over: Partial<Declaration> = {}): Declaration => ({
  id, giver_id: giverId, made_on: iso(3), covers_from: iso(51), how: 'app', wording: 'I want to Gift Aid…', cancelled_on: null, written_sent_on: null, confirmed_on: null, ...over,
})
const book = (over: Partial<GivingBook> = {}): GivingBook => ({
  givers: [giver('v1', 'Grace', 'Oyelaran', 42), giver('v2', 'Ben', 'Adeyemi', 7), giver('v3', 'Ama', 'Mensah', 11), giver('v4', 'Kofi', 'Boateng', 19), giver('v5', 'Zed', 'Nobody', 20)],
  declarations: [
    declaration('d1', 'v1'),
    declaration('d2', 'v2', { how: 'spoken' }),
    declaration('d3', 'v3', { made_on: iso(30) }),
    declaration('d4', 'v4', { made_on: iso(40), cancelled_on: iso(20) }),
  ],
  gifts: [],
  claims: [],
  standings: {},
  ...over,
})

let changed = 0
function show(b: GivingBook = book()) {
  changed = 0
  render(<GiftAidDeclarations book={b} onChanged={() => void (changed += 1)} />)
  return userEvent.setup()
}
const names = (label: string) => within(screen.getByRole('list', { name: label })).getAllByRole('button').map((b) => b.textContent?.match(/^[A-Z][a-z]+ [A-Z][a-z]+/)?.[0])

beforeEach(() => {
  state.opened = []
  state.files = []
})

describe('the list of Gift Aid declarations', () => {
  it('says one cancelled as if it had never been made covers no gift', async () => {
    const user = show(book({ declarations: [declaration('d1', 'v1', { how: 'spoken', cancelled_on: iso(1), voided: true })] }))
    await user.click(screen.getByRole('tab', { name: 'Cancelled' }))
    expect(screen.getByRole('list', { name: 'Declarations' })).toHaveTextContent(/Covers no gift: cancelled .*, as if it had never been made/)
  })

  it('says in sum how many have one, how many count today and how many need something', () => {
    show()
    const sum = screen.getByRole('region', { name: 'Declarations in sum' })
    expect(sum).toHaveTextContent('3 people have a Gift Aid declaration. 2 count with HMRC today; 2 need something doing.')
    expect(sum).toHaveTextContent('2 givers on the records have none, and 1 declaration was cancelled.')
  })

  it('lists everybody who has one now, with when and how, and where it stands', () => {
    show()
    expect(names('Declarations')).toEqual(['Ben Adeyemi', 'Ama Mensah', 'Grace Oyelaran'])
    const rows = within(screen.getByRole('list', { name: 'Declarations' })).getAllByRole('button')
    expect(rows[0]).toHaveTextContent('RIM-BENA-0007')
    expect(rows[0]).toHaveTextContent('said out loud')
    expect(rows[0]).toHaveTextContent('written record not sent yet')
    expect(rows[0]).toHaveTextContent('Record to send')
    expect(rows[1]).toHaveTextContent('Check due')
    expect(rows[2]).toHaveTextContent('in the app')
    expect(rows[2]).toHaveTextContent('In force')
  })

  it('narrows to what needs doing, to the cancelled, and to who has none', async () => {
    const user = show()
    await user.click(screen.getByRole('tab', { name: 'To do' }))
    expect(names('Declarations')).toEqual(['Ben Adeyemi', 'Ama Mensah'])
    await user.click(screen.getByRole('tab', { name: 'Cancelled' }))
    expect(names('Declarations')).toEqual(['Kofi Boateng'])
    expect(screen.getByRole('list', { name: 'Declarations' })).toHaveTextContent('when it was cancelled')
    await user.click(screen.getByRole('tab', { name: 'None' }))
    expect(names('Givers with no declaration')).toEqual(['Kofi Boateng', 'Zed Nobody'])
  })

  it('finds somebody by name or reference within the list', async () => {
    const user = show()
    await user.type(screen.getByRole('searchbox', { name: 'Search this list' }), 'oyel')
    expect(names('Declarations')).toEqual(['Grace Oyelaran'])
    await user.clear(screen.getByRole('searchbox', { name: 'Search this list' }))
    await user.type(screen.getByRole('searchbox', { name: 'Search this list' }), 'zzz')
    expect(screen.getByText('Nobody matches that.')).toBeInTheDocument()
  })

  it('opens the giver’s record with their declaration, and reads the book again when it is saved', async () => {
    const user = show()
    await user.click(within(screen.getByRole('list', { name: 'Declarations' })).getAllByRole('button')[2])
    expect(state.opened.at(-1)).toBe('v1:d1')
    await user.click(within(screen.getByRole('dialog', { name: 'Grace’s record' })).getByRole('button', { name: 'Save' }))
    expect(changed).toBe(1)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('opens somebody with none on their record with no declaration, to record one', async () => {
    const user = show()
    await user.click(screen.getByRole('tab', { name: 'None' }))
    await user.click(within(screen.getByRole('list', { name: 'Givers with no declaration' })).getAllByRole('button')[1])
    expect(state.opened.at(-1)).toBe('v5:none')
  })

  it('downloads every declaration, the cancelled as well, a line each', async () => {
    const user = show()
    await user.click(screen.getByRole('button', { name: 'Download as a spreadsheet' }))
    expect(state.files).toHaveLength(1)
    expect(state.files[0].name).toMatch(/^gift-aid-declarations-\d{4}-\d{2}-\d{2}\.csv$/)
    const lines = state.files[0].text.trim().split(/\r?\n/)
    expect(lines[0]).toBe('Giver,Reference,Status,Made on,How,Covers gifts from,Written record sent,Last said to be right,Cancelled on,House,Postcode,Lives')
    expect(lines).toHaveLength(5)
    expect(lines.filter((l) => l.includes(',Cancelled,'))).toHaveLength(1)
  })

  it('says so when every giver has one', () => {
    show(book({ givers: book().givers.slice(0, 3), declarations: book().declarations.slice(0, 3) }))
    expect(screen.getByRole('region', { name: 'Declarations in sum' })).toHaveTextContent('Every giver on the records has one.')
  })

  it('says so when nobody has one, and how one is made', () => {
    show(book({ declarations: [] }))
    expect(screen.getByRole('region', { name: 'Declarations in sum' })).toHaveTextContent('Nobody has a Gift Aid declaration yet.')
    expect(screen.getByText(/A member makes one on their Giving page/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Download as a spreadsheet' })).toBeDisabled()
  })
})
