import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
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

const db = vi.hoisted(() => ({ rows: [] as Record<string, unknown>[], calls: [] as { fn: string; args: Record<string, unknown> }[], fail: false }))
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    rpc: (fn: string, args: Record<string, unknown>) => {
      db.calls.push({ fn, args })
      if (fn === 'recycle_bin_list') return Promise.resolve({ data: db.rows, error: null })
      return Promise.resolve({ data: null, error: db.fail ? { message: 'That is no longer in Recently deleted.', code: '22023' } : null })
    },
  },
}))
vi.mock('../auth/AuthContext', () => ({ useAuth: () => ({ isAdmin: false }) }))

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
    expect(await screen.findByRole('alert')).toHaveTextContent('It could not be put back.')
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
