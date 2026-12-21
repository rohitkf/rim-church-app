import { z } from 'zod'
import { supabase } from './supabaseClient'

/*
 * People named to give the final approval on checklists (0410).
 *
 * The Owner, 21 December 2026: "i should also be able to assign who all can
 * mark the final approval ... I choose which team can do the final approval.
 * But allow to add people as well and what permissions they have". The team
 * chosen on the Teams page signs as it always has. Beside it, whoever may
 * choose that team names people (0412), and say for each which part of a checklist they sign
 * (before, during or after the service) and whether they may also take a
 * final approval back. The database holds every one of those to the item's
 * own part (may_sign_off, may_undo_sign_off); this file reads the list and
 * says the same thing to the page so the right boxes are live.
 */

export const FINAL_APPROVERS_KEY = ['final-approvers'] as const

export type ChecklistPart = 'pre' | 'during' | 'post'

const approverSchema = z.object({
  user_id: z.string(),
  signs_pre: z.boolean(),
  signs_during: z.boolean(),
  signs_post: z.boolean(),
  may_undo: z.boolean(),
  profile: z.object({ first_name: z.string().nullable(), last_name: z.string().nullable() }).nullable().catch(null).optional(),
})
export type FinalApprover = z.infer<typeof approverSchema>
export type ApproverRights = Pick<FinalApprover, 'signs_pre' | 'signs_during' | 'signs_post' | 'may_undo'>

const COLUMNS = 'user_id, signs_pre, signs_during, signs_post, may_undo'

/** The signed-in person's own naming, or null when they are not named. */
export async function fetchMyFinalApproval(myId: string): Promise<FinalApprover | null> {
  const { data, error } = await supabase.from('checklist_final_approvers').select(COLUMNS).eq('user_id', myId).maybeSingle()
  if (error) throw error
  return data ? approverSchema.parse(data) : null
}

export const approverName = (a: FinalApprover) => `${a.profile?.first_name ?? ''} ${a.profile?.last_name ?? ''}`.trim() || 'Somebody'

/** Everybody named, by name: read by whoever may choose the sign-off team (0412). */
export async function fetchFinalApprovers(): Promise<FinalApprover[]> {
  const { data, error } = await supabase
    .from('checklist_final_approvers')
    .select(`${COLUMNS}, profile:profiles!checklist_final_approvers_user_id_fkey(first_name, last_name)`)
    .order('created_at')
  if (error) throw error
  return z
    .array(approverSchema)
    .parse(data ?? [])
    .sort((a, b) => approverName(a).localeCompare(approverName(b)))
}

export async function saveFinalApprover(userId: string, rights: ApproverRights): Promise<void> {
  const { error } = await supabase.rpc('checklist_final_approver_save', {
    p_user: userId,
    p_pre: rights.signs_pre,
    p_during: rights.signs_during,
    p_post: rights.signs_post,
    p_undo: rights.may_undo,
  })
  if (error) throw error
}

export async function removeFinalApprover(userId: string): Promise<void> {
  const { error } = await supabase.rpc('checklist_final_approver_remove', { p_user: userId })
  if (error) throw error
}

const signs = (a: ApproverRights, part: ChecklistPart) => (part === 'pre' ? a.signs_pre : part === 'during' ? a.signs_during : a.signs_post)

/**
 * Whether somebody named may press the final-approval box of an item in
 * this part of a checklist, as it stands: to give it, the part has to be
 * theirs; to take it back, they also need may_undo. The database asks the
 * same (rota_checklist_guard).
 */
export function approverMaySign(approver: ApproverRights | null | undefined, part: string, status: string): boolean {
  if (!approver || (part !== 'pre' && part !== 'during' && part !== 'post')) return false
  if (!signs(approver, part)) return false
  return status === 'coordinator_verified' ? approver.may_undo : true
}
