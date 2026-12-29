import { byPhase } from './checklistPhase'
import { countsTowardReadiness } from './readiness'
import type { ChecklistItemStatus, ChecklistPhase } from './types'

const RANK: Record<ChecklistItemStatus, number> = {
  pending: 0,
  member_complete: 1,
  head_verified: 2,
  coordinator_verified: 3,
}

/** The furthest box Check all may tick for somebody on this list, as checklist_check_all() works it out (0232, 0410). */
export const checkAllReach = (may: { head: boolean; sign: boolean }): number => (may.sign ? 3 : may.head ? 2 : 1)

/**
 * How many lines of one part Check all would tick: those not yet as far as this person may take them. An optional line
 * nobody has taken on is left alone (0259).
 */
export function leftToCheck(
  items: { id: string; phase: ChecklistPhase; optional?: boolean }[],
  phase: ChecklistPhase,
  statusOf: (itemId: string) => ChecklistItemStatus,
  reach: number,
): number {
  return byPhase(items, phase).filter((i) => countsTowardReadiness(i, statusOf(i.id)) && RANK[statusOf(i.id)] < reach).length
}
