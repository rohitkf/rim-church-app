import { carriesPhase, countsTowardReadiness } from './readiness'
import type { ChecklistItemStatus } from './types'

/** How far back the Checklists page looks for an after-service list still waiting for its final approval. */
export const AFTER_LIST_DAYS = 31

/**
 * Whether somebody's after-service list still waits for its final approval, as after_list_waits() asks it (0452): true, it is
 * open however long ago the service ended; false, every line is signed off and it has closed; null, nothing on it has to be
 * signed off, so it keeps the minutes. A line added to the role after the service ended was never on that day's list.
 */
export function afterListWaits(
  assignment: { role_id?: string | null; include_pre?: boolean; include_during?: boolean; include_post?: boolean },
  items: { id: string; role_id: string; phase: string; optional?: boolean; created_at?: string }[],
  statusOf: (itemId: string) => ChecklistItemStatus,
  endedAt: number | null,
): boolean | null {
  const owed = items.filter(
    (i) =>
      i.phase === 'post' &&
      i.role_id === assignment.role_id &&
      carriesPhase(assignment, i.phase) &&
      countsTowardReadiness(i, statusOf(i.id)) &&
      (endedAt === null || !i.created_at || Date.parse(i.created_at) <= endedAt),
  )
  return owed.length === 0 ? null : owed.some((i) => statusOf(i.id) !== 'coordinator_verified')
}
