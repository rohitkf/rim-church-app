import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RecentlyDeleted } from './RecentlyDeleted'
import { deletedWithUndo } from '../lib/recycleBin'
import { dismissToast, subscribeToasts, type Toast } from '../lib/toast'

/*
 * Recently deleted (0359): what this person may put back, each with when
 * and by whom it was deleted and until when it is kept; nothing at all when
 * the bin is empty; and Undo on the toast just after deleting.
 */

const db = vi.hoisted(() => ({ rows: [] as Record<string, unknown>[], calls: [] as { fn: string; args: Record<string, unknown> }[], fail: false, went: 1, refusal: null as string | null }))
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    rpc: (fn: string, args: Record<string, unknown>) => {
      db.calls.push({ fn, args })
      if (fn === 'recycle_bin_list') return Promise.resolve({ data: db.rows, error: null })
      if (fn === 'recycle_bin_delete' && db.refusal) return Promise.resolve({ data: null, error: { message: db.refusal, code: '42501' } })
      if (fn === 'recycle_bin_delete' && !db.fail) return Promise.resolve({ data: db.went, error: null })
      return Promise.resolve({ data: null, error: db.fail ? { message: 'That is no longer in Recently deleted.', code: '22023' } : null })
    },
  },
}))
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isAdmin: false }) }))
// How long the bin keeps things is the church's own number (0373).
const kept = vi.hoisted(() => ({ days: 30 }))
vi.mock('../lib/appSettings', async (original) => ({
  ...(await original<typeof import('../lib/appSettings')>()),
  useAppSettings: () => ({ recycle_bin_days: kept.days }),
}))

const row = (id: string, label: string) => ({
  id,
  kind: 'expense_claim',
  item_id: `item-${id}`,
  label,
  deleted_at: '2026-12-02T10:00:00Z',
  deleted_by_name: 'Hana Head',
  kept_until: '2027-01-01T10:00:00Z',
})

function show(onPutBack = vi.fn(async () => {})) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RecentlyDeleted kind="expense_claim" noun="claim" onPutBack={onPutBack} />
    </QueryClientProvider>,
  )
  return { user: userEvent.setup(), onPutBack }
}

describe('Recently deleted', () => {
  it('shows nothing when nothing was deleted', async () => {
    db.rows = []
    db.calls = []
    show()
    await vi.waitFor(() => expect(db.calls.some((c) => c.fn === 'recycle_bin_list')).toBe(true))
    expect(screen.queryByText('Recently deleted')).not.toBeInTheDocument()
  })

  it('lists what may be put back, with who deleted it and how long it is kept, and puts one back', async () => {
    db.rows = [row('b1', 'Claim 17 · £150.00 · Honorarium for preaching')]
    db.calls = []
    db.fail = false
    const { user, onPutBack } = show()
    await user.click(await screen.findByRole('button', { name: /Recently deleted/ }))
    expect(screen.getByText('Claim 17 · £150.00 · Honorarium for preaching')).toBeInTheDocument()
    expect(screen.getByText(/by Hana Head · kept until/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Put back Claim 17 · £150.00 · Honorarium for preaching' }))
    await vi.waitFor(() => expect(onPutBack).toHaveBeenCalled())
    expect(db.calls).toContainEqual({ fn: 'recycle_bin_restore', args: { p_id: 'b1' } })
  })

  it('says so when it cannot be put back', async () => {
    db.rows = [row('b2', 'Request 8 · Please ring me')]
    db.fail = true
    const { user } = show()
    await user.click(await screen.findByRole('button', { name: /Recently deleted/ }))
    await user.click(screen.getByRole('button', { name: /Put back Request 8/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('That is no longer in Recently deleted.')
  })
})

/*
 * Deleting for good (0397): a removed guest pastor or visit, and nothing else. Asked first, every time.
 */
describe('deleting for good', () => {
  const list = (kind: 'guest_pastor' | 'guest_visit' | 'expense_claim' | 'call_request' | 'diary_entry', plain = false) => {
    const changed = vi.fn(async () => {})
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <RecentlyDeleted kind={kind} noun="pastor" title="Recently removed pastors" plain={plain} onPutBack={changed} />
      </QueryClientProvider>,
    )
    return { user: userEvent.setup(), changed }
  }
  const said = () => {
    let now: Toast[] = []
    const stop = subscribeToasts((t) => (now = t))
    return { texts: () => now.map((t) => t.text), stop: () => { now.forEach((t) => dismissToast(t.id)); stop() } }
  }

  // Every kind since 0400 (the Owner, 12 December 2026: "yes add the delete things for all").
  it.each([
    ['expense_claim', 'The claim, its history and its receipts go.'],
    ['call_request', 'The request and everything that was done about it go.'],
    ['diary_entry', 'The entry goes.'],
  ] as const)('offers it for a %s, and says what goes', async (kind, words) => {
    db.rows = [{ ...row('b1', 'Something'), kind }]
    db.calls = []
    db.fail = false
    const { user } = list(kind)
    await user.click(await screen.findByRole('button', { name: /Recently removed pastors/ }))
    expect(screen.getByRole('button', { name: 'Put back Something' })).toBeInTheDocument()
    expect(screen.getByText(/put back anything deleted by mistake, or delete it for good now\.$/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Delete Something for good' }))
    const asked = await screen.findByRole('alertdialog')
    expect(asked).toHaveTextContent(words)
    expect(asked).toHaveTextContent('It cannot be put back after this.')
    expect(db.calls.some((c) => c.fn === 'recycle_bin_delete')).toBe(false)
    await user.click(within(asked).getByRole('button', { name: 'Delete for good' }))
    await vi.waitFor(() => expect(db.calls).toContainEqual({ fn: 'recycle_bin_delete', args: { p_id: 'b1' } }))
  })

  it('says why a paid claim is not theirs to delete for good', async () => {
    db.rows = [{ ...row('b4', 'Claim 12 · £80.00 · Flowers'), kind: 'expense_claim' }]
    db.refusal = 'A claim that was paid is the church\'s record, and only the Owner can delete it for good.'
    const { user } = list('expense_claim')
    await user.click(await screen.findByRole('button', { name: /Recently removed pastors/ }))
    await user.click(screen.getByRole('button', { name: /^Delete Claim 12 .* for good$/ }))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete for good' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('A claim that was paid is the church’s record, and only the Owner can delete it for good.')
    expect(screen.getByText('Claim 12 · £80.00 · Flowers')).toBeInTheDocument()
    db.refusal = null
  })

  it('asks first, then deletes a removed pastor and refreshes the page', async () => {
    db.rows = [{ ...row('b7', 'Pastor Samuel Raj'), kind: 'guest_pastor' }]
    db.calls = []
    db.fail = false
    db.went = 1
    const toasts = said()
    const { user, changed } = list('guest_pastor')
    await user.click(await screen.findByRole('button', { name: /Recently removed pastors/ }))
    expect(screen.getByText(/put back anything deleted by mistake, or delete it for good now\.$/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Delete Pastor Samuel Raj for good' }))
    const asked = await screen.findByRole('alertdialog')
    expect(asked).toHaveTextContent('Their record, every visit, what they spoke at, what they were given and their files go with them')
    expect(db.calls.some((c) => c.fn === 'recycle_bin_delete')).toBe(false)
    await user.click(within(asked).getByRole('button', { name: 'Delete for good' }))
    await vi.waitFor(() => expect(changed).toHaveBeenCalled())
    expect(db.calls).toContainEqual({ fn: 'recycle_bin_delete', args: { p_id: 'b7' } })
    await vi.waitFor(() => expect(toasts.texts()).toContain('Deleted for good'))
    toasts.stop()
  })

  it('says how many of their removed visits went with a pastor', async () => {
    db.rows = [{ ...row('b7', 'Pastor Samuel Raj'), kind: 'guest_pastor' }]
    db.fail = false
    db.went = 3
    const toasts = said()
    const { user } = list('guest_pastor')
    await user.click(await screen.findByRole('button', { name: /Recently removed pastors/ }))
    await user.click(screen.getByRole('button', { name: 'Delete Pastor Samuel Raj for good' }))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete for good' }))
    await vi.waitFor(() => expect(toasts.texts()).toContain('Deleted for good, with 2 removed visits of theirs'))
    toasts.stop()
    db.went = 1
  })

  it('says so when it cannot be deleted, and leaves the row', async () => {
    db.rows = [{ ...row('b8', 'Pastor Godlee Cherian · A visit'), kind: 'guest_visit' }]
    db.fail = true
    const { user } = list('guest_visit')
    await user.click(await screen.findByRole('button', { name: /Recently removed pastors/ }))
    await user.click(screen.getByRole('button', { name: /Delete Pastor Godlee Cherian · A visit for good/ }))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete for good' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('That is no longer in Recently deleted.')
    expect(screen.getByText('Pastor Godlee Cherian · A visit')).toBeInTheDocument()
    db.fail = false
  })

  it('as a plain list has a heading and its rows open, with no card to unfold', async () => {
    db.rows = [{ ...row('b9', 'Pastor Samuel Raj'), kind: 'guest_pastor' }]
    list('guest_pastor', true)
    expect(await screen.findByRole('heading', { name: 'Recently removed pastors' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Put back Pastor Samuel Raj' })).toBeInTheDocument()
    expect(screen.getByText('One pastor.')).toBeInTheDocument()
  })
})

describe('how long it says things are kept', () => {
  const list = (props: Partial<Parameters<typeof RecentlyDeleted>[0]> = {}) =>
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <RecentlyDeleted kind="diary_entry" noun="entry" onPutBack={async () => {}} {...props} />
      </QueryClientProvider>,
    )

  it('is the church’s own number of days, not thirty', async () => {
    kept.days = 7
    db.rows = [row('b1', 'Hospital visit')]
    list()
    expect(await screen.findByText('One entry. Kept for 7 days, then gone for good: put back anything deleted by mistake, or delete it for good now.')).toBeInTheDocument()
    kept.days = 30
  })

  it('says one day as one day', async () => {
    kept.days = 1
    db.rows = [row('b1', 'Hospital visit')]
    list()
    expect(await screen.findByText(/Kept for 1 day, then/)).toBeInTheDocument()
    kept.days = 30
  })

  it('counts in the plural it is given, under the title it is given, and only the rows asked for', async () => {
    db.rows = [row('b1', 'Hospital visit'), row('b2', 'Office hours'), row('b3', 'Somebody else’s')]
    list({ plural: 'entries', title: 'Recently removed', only: (r) => r.id !== 'b3' })
    expect(await screen.findByRole('heading', { name: 'Recently removed' })).toBeInTheDocument()
    expect(screen.getByText(/^2 entries\. Kept for 30 days/)).toBeInTheDocument()
  })

  it('draws nothing when none of the rows are the ones asked for', async () => {
    db.rows = [row('b3', 'Somebody else’s')]
    db.calls = []
    list({ only: () => false })
    await vi.waitFor(() => expect(db.calls.some((c) => c.fn === 'recycle_bin_list')).toBe(true))
    expect(screen.queryByText('Recently deleted')).not.toBeInTheDocument()
  })
})

describe('deleting, with Undo', () => {
  it('offers Undo, which puts back what was deleted and refreshes the page', async () => {
    db.calls = []
    db.fail = false
    let shown: Toast[] = []
    const stop = subscribeToasts((t) => (shown = t))
    const after = vi.fn(async () => {})
    deletedWithUndo('Claim deleted', 'expense_claim', 'c1', after)
    const toast = shown.find((t) => t.text === 'Claim deleted')!
    expect(toast.action?.label).toBe('Undo')
    toast.action!.run()
    await vi.waitFor(() => expect(after).toHaveBeenCalled())
    expect(db.calls).toContainEqual({ fn: 'recycle_bin_restore_item', args: { p_kind: 'expense_claim', p_item: 'c1' } })
    for (const t of shown) dismissToast(t.id)
    stop()
  })
})
