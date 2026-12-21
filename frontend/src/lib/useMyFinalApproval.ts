import { useQuery } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import { FINAL_APPROVERS_KEY, fetchMyFinalApproval, type FinalApprover } from './finalApprovers'

/**
 * The signed-in person's own naming as a final approver (0410), or null.
 *
 * Not asked for an Admin, who signs everything already, and not under View
 * as: a preview is of a standing, and a naming is one person's own, so the
 * Admin's row (if they have one) must not leak into the role they preview.
 */
export function useMyFinalApproval(): { approver: FinalApprover | null; settled: boolean } {
  const { session, isAdmin, viewAs } = useAuth()
  const myId = session?.user.id
  const query = useQuery({
    queryKey: [...FINAL_APPROVERS_KEY, 'mine', myId],
    queryFn: () => fetchMyFinalApproval(myId!),
    enabled: !!myId && !isAdmin && !viewAs,
    staleTime: 5 * 60_000,
  })
  return { approver: viewAs || isAdmin ? null : (query.data ?? null), settled: !query.isLoading }
}
