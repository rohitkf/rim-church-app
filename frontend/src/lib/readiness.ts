import type { ChecklistItemStatus } from './types'

export interface StageCounts {
  total: number
  memberComplete: number
  headVerified: number
  coordinatorVerified: number
}

export interface Readiness extends StageCounts {
  /** Weighted completion, 0-100, or null when there is nothing to do. */
  pct: number | null
}

/**
 * An item is only truly ready once it has been through all three stages, so
 * each stage is worth a third of it: a member's tick is progress, the head's
 * verification is more progress, the coordinator's sign-off completes it.
 * Counting "not pending" alone would show 100% ready while nobody had
 * checked any of it.
 */
const STAGE_WEIGHT: Record<ChecklistItemStatus, number> = {
  pending: 0,
  member_complete: 1 / 3,
  head_verified: 2 / 3,
  coordinator_verified: 1,
}

export function readinessOf(counts: StageCounts): Readiness {
  if (counts.total <= 0) return { ...counts, pct: null }
  const weighted =
    counts.memberComplete * STAGE_WEIGHT.member_complete +
    counts.headVerified * STAGE_WEIGHT.head_verified +
    counts.coordinatorVerified * STAGE_WEIGHT.coordinator_verified
  return { ...counts, pct: Math.round((weighted / counts.total) * 100) }
}

interface AssignmentLike {
  id: string
  service_id: string
  department_id: string
  role_id: string | null
  /** Which halves it carries; both when not said (0112). */
  include_pre?: boolean
  include_during?: boolean
  include_post?: boolean
}
interface RoleItemLike {
  id: string
  role_id: string
  phase?: string
  /** Counts only once the person holding the role ticks it (0259). */
  optional?: boolean
}
interface ProgressLike {
  assignment_id: string
  item_id: string
  status: ChecklistItemStatus
}

const emptyCounts = (): StageCounts => ({
  total: 0,
  memberComplete: 0,
  headVerified: 0,
  coordinatorVerified: 0,
})

function add(counts: StageCounts, status: ChecklistItemStatus) {
  counts.total += 1
  if (status === 'member_complete') counts.memberComplete += 1
  if (status === 'head_verified') counts.headVerified += 1
  if (status === 'coordinator_verified') counts.coordinatorVerified += 1
}

/**
 * Readiness for one service, overall and per team.
 *
 * The work is defined by the rota: every person the rota puts on the service
 * owes the checklist of the role they were given. An item with no progress
 * row yet is pending, not absent — otherwise a service nobody had started
 * would read as 100% ready.
 *
 * An optional line is the exception: it is left out until somebody takes it
 * on — see countsTowardReadiness.
 */
export function serviceReadiness(input: {
  assignments: AssignmentLike[]
  roleItems: RoleItemLike[]
  progress: ProgressLike[]
  /** The parts of a list that count; all of them when not said. */
  counted?: CountedParts
}): { overall: Readiness; byDepartment: Map<string, Readiness> } {
  const itemsByRole = new Map<string, RoleItemLike[]>()
  for (const item of input.roleItems) {
    itemsByRole.set(item.role_id, [...(itemsByRole.get(item.role_id) ?? []), item])
  }

  const statusOf = new Map<string, ChecklistItemStatus>()
  for (const p of input.progress) statusOf.set(`${p.assignment_id}:${p.item_id}`, p.status)

  const overall = emptyCounts()
  const perDept = new Map<string, StageCounts>()

  for (const assignment of input.assignments) {
    if (!assignment.role_id) continue
    const counts = perDept.get(assignment.department_id) ?? emptyCounts()
    perDept.set(assignment.department_id, counts)

    for (const item of itemsByRole.get(assignment.role_id) ?? []) {
      if (!carriesPhase(assignment, item.phase) || !partCounts(input.counted, item.phase)) continue
      const status = statusOf.get(`${assignment.id}:${item.id}`) ?? 'pending'
      if (!countsTowardReadiness(item, status)) continue
      add(counts, status)
      add(overall, status)
    }
  }

  const byDepartment = new Map<string, Readiness>()
  for (const [deptId, counts] of perDept) byDepartment.set(deptId, readinessOf(counts))

  return { overall: readinessOf(overall), byDepartment }
}

/**
 * Whether an assignment carries this part of its role's checklist. An
 * assignment that has not said carries every part, which is what every one
 * did before 0112 (and, for during the service, before 0260).
 */
export function carriesPhase(
  assignment: { include_pre?: boolean; include_during?: boolean; include_post?: boolean },
  phase: string | undefined,
): boolean {
  if (phase === 'pre') return assignment.include_pre !== false
  if (phase === 'during') return assignment.include_during !== false
  if (phase === 'post') return assignment.include_post !== false
  return true
}


/**
 * Which parts of a checklist the Dashboard's percentages count. Before the service always does; the other two are the
 * church's to add (Settings, Page by Page, Dashboard). The Owner, 29 December 2026: "the metrics should only focus on the
 * completion of before the service".
 */
export interface CountedParts {
  during: boolean
  after: boolean
}

function partCounts(counted: CountedParts | undefined, phase: string | undefined): boolean {
  if (!counted) return true
  return phase === 'during' ? counted.during : phase === 'post' ? counted.after : true
}

/** What the percentages count, in words. Nothing to say when it is the whole list. */
export function countedWords({ during, after }: CountedParts): string | null {
  if (during && after) return null
  return during ? 'before and during the service' : after ? 'before and after the service' : 'before the service'
}

/**
 * Whether a line counts in a list's readiness (0259).
 *
 * A required line always does. An optional one counts only once the person
 * holding the role has ticked it: from then on it is an ordinary item, owed
 * its verification and sign-off like the rest, so it shows in that team's
 * percentage and the service's. Untaken, it neither holds the list back
 * nor pads it out; taken back to pending, it drops out again.
 */
export function countsTowardReadiness(
  item: { optional?: boolean },
  status: ChecklistItemStatus,
): boolean {
  return !item.optional || status !== 'pending'
}
