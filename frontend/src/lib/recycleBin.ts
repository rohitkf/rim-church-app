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
export const BIN_KINDS = ['expense_claim', 'call_request', 'diary_entry', 'guest_pastor', 'guest_visit'] as const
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

/** Put one back from Recently deleted. */
export async function putBack(binId: string): Promise<void> {
  const { error } = await supabase.rpc('recycle_bin_restore', { p_id: binId })
  if (error) throw error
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
