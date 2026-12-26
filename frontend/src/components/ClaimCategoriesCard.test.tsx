import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ClaimCategoriesCard } from './ClaimCategoriesCard'

/*
 * The church's claim categories (0352, 0355): each says in plain words what
 * it asks of a claim, opens to be edited one at a time, and changes nothing
 * until Save; hidden ones sit apart with Show again.
 */

const db = vi.hoisted(() => ({
  rows: [] as Record<string, unknown>[],
  updates: [] as { id: string; patch: Record<string, unknown> }[],
  inserts: [] as Record<string, unknown>[],
}))
vi.mock('../lib/supabaseClient', () => {
  const read = { select: () => read, order: () => read, then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: db.rows, error: null }).then(ok) }
  return {
    supabase: {
      from: () => ({
        ...read,
        update: (patch: Record<string, unknown>) => ({
          eq: (_: string, id: string) => {
            db.updates.push({ id, patch })
            return Promise.resolve({ error: null })
          },
        }),
        insert: (row: Record<string, unknown>) => {
          db.inserts.push(row)
          return Promise.resolve({ error: null })
        },
      }),
    },
  }
})

vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isAdmin: false }) }))

const category = (id: string, name: string, over: Record<string, unknown> = {}) => ({ id, name, receipt_expected: true, tax_declaration: false, position: 1, hidden: false, ...over })

const NOBODY = { approver_teams: [], approver_people: [], approver_pastors: false }

async function show() {
  db.updates = []
  db.inserts = []
  db.rows = [
    category('k1', 'Travel'),
    category('k5', 'Honorarium', { receipt_expected: false, tax_declaration: true, position: 5, approver_pastors: true }),
    category('k9', 'Flowers', { hidden: true, position: 9 }),
  ]
  const user = userEvent.setup()
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ClaimCategoriesCard />
    </QueryClientProvider>,
  )
  await user.click(screen.getByRole('button', { name: /Categories/ }))
  await screen.findByText('Travel')
  return user
}

describe('the claim categories', () => {
  it('says what each asks of a claim, in words', async () => {
    await show()
    const travel = screen.getByText('Travel').closest('li')!
    expect(within(travel).getByText('Receipt needed')).toBeInTheDocument()
    const honorarium = screen.getByText('Honorarium').closest('li')!
    expect(within(honorarium).getByText('No receipt needed')).toBeInTheDocument()
    expect(within(honorarium).getByText('Tax declaration')).toBeInTheDocument()
  })

  it('opens one to edit, explains its two questions, and keeps nothing until Save', async () => {
    const user = await show()
    await user.click(screen.getByRole('button', { name: 'Edit Travel' }))
    const form = screen.getByRole('form', { name: 'Edit Travel' })
    expect(within(form).getByText(/can’t be approved without a receipt/)).toBeInTheDocument()
    await user.click(within(form).getByRole('switch', { name: 'Pays somebody for their time' }))
    expect(db.updates).toEqual([])
    await user.clear(within(form).getByRole('textbox', { name: 'Name' }))
    await user.type(within(form).getByRole('textbox', { name: 'Name' }), 'Travel and fuel')
    await user.click(within(form).getByRole('button', { name: 'Save' }))
    expect(db.updates).toEqual([{ id: 'k1', patch: { name: 'Travel and fuel', receipt_expected: true, tax_declaration: true, ...NOBODY } }])
  })

  it('adds one with its answers, and refuses a name already taken', async () => {
    const user = await show()
    await user.click(screen.getByRole('button', { name: 'Add a category' }))
    const form = screen.getByRole('form', { name: 'A new category' })
    await user.type(within(form).getByRole('textbox', { name: 'Name' }), 'honorarium')
    await user.click(within(form).getByRole('button', { name: 'Add it' }))
    expect(within(form).getByText('There is already a category called honorarium.')).toBeInTheDocument()
    await user.clear(within(form).getByRole('textbox', { name: 'Name' }))
    await user.type(within(form).getByRole('textbox', { name: 'Name' }), 'Youth work')
    await user.click(within(form).getByRole('switch', { name: 'Needs a receipt' }))
    await user.click(within(form).getByRole('button', { name: 'Add it' }))
    expect(db.inserts).toEqual([{ name: 'Youth work', receipt_expected: false, position: 10, tax_declaration: false, ...NOBODY }])
  })

  it('says who approves each first, and sets the Pastors', async () => {
    const user = await show()
    const honorarium = screen.getByText('Honorarium').closest('li')!
    expect(within(honorarium).getByText('Approved first by the Pastors')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Edit Travel' }))
    const form = screen.getByRole('form', { name: 'Edit Travel' })
    expect(within(form).getByText('Nobody: it goes straight to the Team Head.')).toBeInTheDocument()
    // Enter in the search for a person does not save the category.
    await user.type(within(form).getByRole('textbox', { name: /add a person/ }), 'Zed{Enter}')
    expect(db.updates).toEqual([])
    await user.click(within(form).getByRole('switch', { name: 'The Pastors' }))
    await user.click(within(form).getByRole('button', { name: 'Save' }))
    expect(db.updates).toEqual([{ id: 'k1', patch: { name: 'Travel', receipt_expected: true, tax_declaration: false, ...NOBODY, approver_pastors: true } }])
  })

  it('keeps hidden ones apart, each with Show again', async () => {
    const user = await show()
    expect(screen.queryByRole('button', { name: 'Edit Flowers' })).not.toBeInTheDocument()
    await user.click(screen.getByText('Hidden (1)'))
    await user.click(screen.getByRole('button', { name: 'Show again' }))
    expect(db.updates).toEqual([{ id: 'k9', patch: { hidden: false } }])
  })
})
