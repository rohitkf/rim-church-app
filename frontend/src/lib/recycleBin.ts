import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { supabase } from './supabaseClient'
import { showToast } from './toast'
import { useAppSettings } from './appSettings'

/**
 * Recently deleted (0359): an expense claim, a call request or a diary
 * entry that is deleted waits in the recycle bin, and can be put back as
 * it was — number, history, receipts — by whoever deleted it, whoever it
 * is about, and whoever deals with that page's things.
 *
 * A guest pastor and a visit wait there too (0373), for whoever keeps the
 * directory. How long anything waits is the church's own number of days,
 * thirty out of the box (Settings › General): `useBinDays()`.
 */
export const BIN_KINDS = ['expense_claim', 'call_request', 'diary_entry', 'guest_pastor', 'guest_visit', 'newcomer'] as const
export type BinKind = (typeof BIN_KINDS)[number]

export const RECYCLE_BIN_KEY = ['recycle-bin'] as const
/**
 * How long a deleted thing waits, as the church has set it and the nightly
 * job reads it. Every sentence that promises a number of days reads this,
 * so none can promise thirty after the church has said seven.
 */
export function useBinDays(): number {
  return useAppSettings().recycle_bin_days
}

/** "30 days", "1 day". */
export const daysWords = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`
/** How long the Undo after a delete stays on screen. */
export const UNDO_MS = 10_000

const binRowSchema = z.object({
  id: z.string(),
  kind: z.enum(BIN_KINDS),
  item_id: z.string(),
  label: z.string(),
  deleted_at: z.string(),
  deleted_by_name: z.string().nullable(),
  kept_until: z.string(),
  /** A removed visit's pastor (0373), so a pastor's own page lists theirs. Absent from a database before it. */
  parent_id: z.string().nullable().optional(),
})
export type BinRow = z.infer<typeof binRowSchema>

/** What this person may put back, of one kind, newest first. */
export async function fetchRecentlyDeleted(kind: BinKind): Promise<BinRow[]> {
  const { data, error } = await supabase.rpc('recycle_bin_list', { p_kind: kind })
  if (error) throw error
  return z.array(binRowSchema).parse(data ?? [])
}

/**
 * The rows of one kind this person may put back, for a list or for a count
 * of them (the Guest Pastors menu says how many are waiting). Here and not
 * beside the component that draws them: a file of components exports
 * components only.
 */
export function useRecentlyDeleted(kind: BinKind, only?: (row: BinRow) => boolean): BinRow[] {
  const list = useQuery({ queryKey: [...RECYCLE_BIN_KEY, kind], queryFn: () => fetchRecentlyDeleted(kind) })
  return (list.data ?? []).filter((r) => !only || only(r))
}

/** Put one back from Recently deleted. */
export async function putBack(binId: string): Promise<void> {
  const { error } = await supabase.rpc('recycle_bin_restore', { p_id: binId })
  if (error) throw error
}

/**
 * A claim that was paid or closed is the church's record of money paid out:
 * only the Owner can delete one at all, so only the Owner can delete one for
 * good (0400). The database says so in these words; this finds them, so the
 * person is told why and not only "you don't have permission".
 */
export const PAID_CLAIM_KEPT = 'A claim that was paid is the church’s record, and only the Owner can delete it for good.'
export function isPaidClaimKept(err: unknown): boolean {
  const message = typeof err === 'object' && err !== null && 'message' in err ? String((err as { message: unknown }).message) : ''
  return /paid is the church/.test(message)
}

/**
 * Delete one for good, now: any kind in Recently deleted (0397 for a guest
 * pastor and a visit; every kind since 0400, at the Owner's word, "yes add
 * the delete things for all", 12 December 2026). Answers how many went: a
 * pastor takes their separately removed visits along, which could never come
 * back without them.
 */
export async function deleteForGood(binId: string): Promise<number> {
  const { data, error } = await supabase.rpc('recycle_bin_delete', { p_id: binId })
  if (error) throw error
  return z.number().int().catch(1).parse(data)
}

/** Undo, just after deleting: put back the newest copy of what was deleted. */
export async function undoDelete(kind: BinKind, itemId: string): Promise<void> {
  const { error } = await supabase.rpc('recycle_bin_restore_item', { p_kind: kind, p_item: itemId })
  if (error) throw error
}

/**
 * Say it was deleted, with Undo for a few seconds (0359): Undo puts it back
 * and runs `after` (the page's refresh). If that fails, it says where to
 * find it instead — Recently deleted keeps it either way.
 */
export function deletedWithUndo(text: string, kind: BinKind, itemId: string, after: () => Promise<unknown>): void {
  showToast(text, 'success', UNDO_MS, {
    label: 'Undo',
    run: () =>
      void undoDelete(kind, itemId)
        .then(after)
        .then(() => showToast('Put back'))
        .catch(() => showToast('It could not be put back from here. Find it under Recently deleted.', 'error', 6000)),
  })
}
