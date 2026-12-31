import type { Department, JoinRequest } from './types'

/**
 * What a person's relationship to a team currently is, from the point of
 * view of the "can I join this?" question.
 *
 *  - `member`   — already on it, as a core member or a guest
 *  - `pending`  — asked, waiting on the head
 *  - `declined` — asked before and was turned down; they may ask again
 *  - `open`     — never asked, or withdrew
 */
export type JoinState = 'member' | 'pending' | 'declined' | 'open'

export type TeamJoinOption = {
  department: Department
  state: JoinState
  /** The open request, when there is one to withdraw. */
  requestId: string | null
  /** Why the latest ask was declined, where the head said (0465). */
  declineReason: string | null
  /** When they may ask again, while that is still to come: request_team_join() refuses for a day after an answer or a withdrawal. */
  askAgainAt: string | null
}

const A_DAY = 86_400_000

/**
 * Pair every team with where the person stands on it.
 *
 * Only one request per person per team can be open at a time (the database
 * enforces that), so "pending" is unambiguous. A withdrawn or declined ask
 * leaves the door open a day later — people change their minds, and so do
 * heads.
 */
export function joinOptions(
  departments: Department[],
  memberDeptIds: Iterable<string>,
  myRequests: JoinRequest[],
  now: number = Date.now(),
): TeamJoinOption[] {
  const mine = new Set(memberDeptIds)
  const pending = new Map<string, JoinRequest>()
  const declined = new Set<string>()
  /** The latest no for each team, to say its reason. */
  const lastNo = new Map<string, JoinRequest>()
  const again = new Map<string, number>()

  for (const request of myRequests) {
    if (request.status === 'pending') pending.set(request.department_id, request)
    else if (request.status === 'declined') {
      declined.add(request.department_id)
      const was = lastNo.get(request.department_id)
      const when = (r: JoinRequest) => Date.parse(r.responded_at ?? r.created_at)
      if (!was || when(request) > when(was)) lastNo.set(request.department_id, request)
    }
    if (request.status === 'declined' || request.status === 'withdrawn') {
      const at = Date.parse(request.responded_at ?? request.created_at) + A_DAY
      if (at > now) again.set(request.department_id, Math.max(at, again.get(request.department_id) ?? 0))
    }
  }

  return departments.map((department) => {
    const open = pending.get(department.id)
    const state: JoinState = mine.has(department.id)
      ? 'member'
      : open
        ? 'pending'
        : declined.has(department.id)
          ? 'declined'
          : 'open'
    const at = again.get(department.id)
    const declineReason = state === 'declined' ? (lastNo.get(department.id)?.decline_reason?.trim() || null) : null
    return { department, state, requestId: open?.id ?? null, declineReason, askAgainAt: at ? new Date(at).toISOString() : null }
  })
}

/** The teams worth showing under "ask to join" — everything you're not on. */
export function joinableTeams(options: TeamJoinOption[]): TeamJoinOption[] {
  return options.filter((o) => o.state !== 'member')
}
