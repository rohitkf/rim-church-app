import { addMinutesIso } from './time'
import { grantedMinutes, runsForMinutes, type TimeGrant } from './sessionLength'

/**
 * Working a running order while the service is actually on.
 *
 * Two things happen in a live service that a plan cannot predict: a session
 * starts later (or earlier) than it was meant to, and a session gets
 * dropped. Both change every time after them, because a running order
 * cascades — each session starts when the one before it was due to end.
 *
 * The arithmetic for that lives here, as plain functions over plain rows,
 * returning the writes to make rather than making them. That is what lets
 * the confirmation dialog show exactly what is about to happen: it is
 * reading the same plan the mutation will apply, not a description of it
 * written separately and free to drift.
 */

export interface RunSession {
  id: string
  session_name: string
  start_time: string
  duration_minutes: number | null
  skipped_at?: string | null
  /** Minutes granted on request. The session runs for these as well. */
  added_minutes?: number | null
  /** One entry per grant, for the timeline to itemise. */
  added_grants?: TimeGrant[] | null
  /** Set when the clock reached this one and it had not begun. */
  held_at?: string | null
}

export interface RunWrite {
  id: string
  patch: {
    start_time?: string
    skipped_at?: string | null
    skip_reason?: string | null
    duration_minutes?: number
    added_minutes?: number
    added_grants?: TimeGrant[]
    held_at?: string | null
  }
}

const isSkipped = (s: RunSession) => !!s.skipped_at

/** To the minute: 10:06 reads as a decision, 10:06:43 reads as a machine. */
export function toTheMinute(now: number): string {
  const at = new Date(now)
  at.setSeconds(0, 0)
  return at.toISOString()
}

/**
 * When a session actually stops: at its own end (planned length plus any
 * time granted), or when the next session that runs began, whichever is
 * sooner.
 *
 * The second half is what makes "started early" mean what it says. Starting
 * the Conclusion at 14:56 while the Message was planned to 15:00 ends the
 * Message at 14:56 — its row keeps its own start and length, because the
 * difference is its under-run (see runVariance). Read off its own length
 * alone, the Message was still "on" until 15:00, so starting the next
 * session after the Conclusion found the Message running and offered to
 * mark the Conclusion skipped.
 */
function endOf(sessions: RunSession[], index: number): number {
  const session = sessions[index]
  const start = new Date(session.start_time).getTime()
  const own = start + Math.max(runsForMinutes(session), 0) * 60_000
  for (let i = index + 1; i < sessions.length; i += 1) {
    if (isSkipped(sessions[i])) continue
    const next = new Date(sessions[i].start_time).getTime()
    if (Number.isNaN(next)) continue
    return next > start ? Math.min(own, next) : own
  }
  return own
}

/** Is `now` inside this session's window? */
function isRunningAt(sessions: RunSession[], index: number, now: number): boolean {
  const session = sessions[index]
  if (!session || isSkipped(session)) return false
  const start = new Date(session.start_time).getTime()
  if (Number.isNaN(start)) return false
  return now >= start && now < endOf(sessions, index)
}

/**
 * The session the service is waiting on: the one running now, or failing
 * that the next one still to come. Skipped sessions are never it.
 *
 * With nothing running and nothing left ahead, the service is at its end, so
 * the front is the last session rather than the first — going back to the
 * top would make every session look jumped over.
 */
export function frontIndex(sessions: RunSession[], now: number): number {
  let firstAhead = -1
  let lastLive = -1
  for (let i = 0; i < sessions.length; i += 1) {
    const s = sessions[i]
    if (isSkipped(s)) continue
    const start = new Date(s.start_time).getTime()
    if (Number.isNaN(start)) continue
    lastLive = i
    if (isRunningAt(sessions, i, now)) return i
    if (start > now && firstAhead === -1) firstAhead = i
  }
  if (firstAhead !== -1) return firstAhead
  return lastLive === -1 ? 0 : lastLive
}

/**
 * Re-time everything from `index` onwards, starting at `startIso`.
 *
 * A skipped session still gets a place on the clock — it is where in the
 * service it was dropped — but contributes nothing, so the session after it
 * begins at the same moment.
 */
function cascade(sessions: RunSession[], index: number, startIso: string): Map<string, string> {
  const times = new Map<string, string>()
  let cursor = startIso
  for (let i = index; i < sessions.length; i += 1) {
    times.set(sessions[i].id, cursor)
    if (!isSkipped(sessions[i])) {
      cursor = addMinutesIso(cursor, runsForMinutes(sessions[i]))
    }
  }
  return times
}

/** Only rows whose start actually moves are worth a write. */
function timeWrites(
  sessions: RunSession[],
  times: Map<string, string>,
  forced: Map<string, RunWrite['patch']>,
): RunWrite[] {
  const writes: RunWrite[] = []
  for (const session of sessions) {
    const next = times.get(session.id)
    const extra = forced.get(session.id)
    const moved = next !== undefined && next !== session.start_time
    if (!moved && !extra) continue
    writes.push({ id: session.id, patch: { ...(moved ? { start_time: next } : {}), ...extra } })
  }
  return writes
}

/**
 * The sessions that starting `index` would jump over.
 *
 * The session on right now is not one of them. It is the session that has
 * just ended — pressing the next one is how a service that finished early
 * says so, and the gap it leaves is that session's under-run, not grounds
 * for marking it as never having happened. Only the sessions strictly
 * between it and the target were actually missed.
 *
 * Before the service, and in a gap between sessions, nothing is running, so
 * the next session up is itself jumpable: skipping straight past it is a
 * real skip.
 */
export function jumpedSessions(sessions: RunSession[], index: number, now: number): RunSession[] {
  const front = frontIndex(sessions, now)
  const first = isRunningAt(sessions, front, now) ? front + 1 : front
  if (index <= first) return []
  return sessions.slice(first, index).filter((s) => !isSkipped(s))
}

/**
 * "This session is starting now."
 *
 * It begins at this minute and everything after it follows. Anything jumped
 * over is marked skipped with the reason given — and the session it was
 * jumped from keeps its own start, so the difference between when it was due
 * to end and when the next thing actually began is its overrun.
 *
 * Starting a session that was itself skipped un-skips it: pressing the
 * button is a clearer statement than the earlier skip was.
 */
export function startAtPlan(
  sessions: RunSession[],
  index: number,
  now: number,
  reason: string | null = null,
): RunWrite[] {
  if (index < 0 || index >= sessions.length) return []
  const at = toTheMinute(now)

  const jumped = jumpedSessions(sessions, index, now)
  const forced = new Map<string, RunWrite['patch']>()
  for (const skipped of jumped) {
    forced.set(skipped.id, { skipped_at: at, skip_reason: reason?.trim() || null })
  }
  if (isSkipped(sessions[index])) {
    forced.set(sessions[index].id, { skipped_at: null, skip_reason: null })
  }
  // Pressing the button is the statement that it has begun, so it can no
  // longer be the thing the service is waiting on.
  if (sessions[index].held_at) {
    forced.set(sessions[index].id, { ...forced.get(sessions[index].id), held_at: null })
  }

  // The cascade has to see the new skips, or a session skipped in this same
  // action would still be given its full length in the times that follow.
  const marked = sessions.map((s) =>
    forced.has(s.id) ? { ...s, skipped_at: forced.get(s.id)!.skipped_at ?? null } : s,
  )

  /*
   * The cascade starts at the first session being dropped, not at the one
   * being started.
   *
   * A dropped session takes no time, so both land on the same minute either
   * way — but starting further back stamps the dropped ones with the moment
   * they were dropped. Left at their old planned times they read as a
   * later slot than the session that replaced them: "Offering, 11:26,
   * skipped" sitting above "Sermon, 11:10".
   */
  const from = jumped.length > 0 ? sessions.indexOf(jumped[0]) : index
  return timeWrites(sessions, cascade(marked, from, at), forced)
}

/**
 * "This session is not happening."
 *
 * Dropping the session the service is waiting on starts the next one at this
 * minute. Dropping one further down the plan does not drag the service
 * backwards — it keeps its slot and the sessions after it move up into the
 * time it was going to take.
 */
export function skipPlan(
  sessions: RunSession[],
  index: number,
  now: number,
  reason: string | null = null,
): RunWrite[] {
  if (index < 0 || index >= sessions.length) return []
  const at = toTheMinute(now)
  const live = index === frontIndex(sessions, now)

  const forced = new Map<string, RunWrite['patch']>([
    [sessions[index].id, { skipped_at: at, skip_reason: reason?.trim() || null }],
  ])
  const marked = sessions.map((s) => (s.id === sessions[index].id ? { ...s, skipped_at: at } : s))
  const anchor = live ? at : sessions[index].start_time
  return timeWrites(sessions, cascade(marked, index, anchor), forced)
}

/** Putting a skipped session back, with the plan closing up around it. */
export function unskipPlan(sessions: RunSession[], index: number): RunWrite[] {
  if (index < 0 || index >= sessions.length) return []
  const forced = new Map<string, RunWrite['patch']>([
    [sessions[index].id, { skipped_at: null, skip_reason: null }],
  ])
  const marked = sessions.map((s) =>
    s.id === sessions[index].id ? { ...s, skipped_at: null } : s,
  )
  return timeWrites(sessions, cascade(marked, index, sessions[index].start_time), forced)
}

/**
 * The writes that put things back exactly as they were.
 *
 * Taken before a plan is applied, from the same rows it is about to touch,
 * so undoing is a restore rather than an inverse operation someone had to
 * derive — and gets the fields right even where a plan changed three of them
 * on one row.
 *
 * `mayHold` is whether this person may mark a session not started: without
 * it, putting that mark back would be refused, and the rest with it.
 */
export function snapshotFor(sessions: RunSession[], writes: RunWrite[], mayHold = true): RunWrite[] {
  const byId = new Map(sessions.map((s) => [s.id, s]))
  return writes.flatMap((write) => {
    const before = byId.get(write.id)
    if (!before) return []
    const patch: RunWrite['patch'] = {}
    if ('start_time' in write.patch) patch.start_time = before.start_time
    if ('skipped_at' in write.patch) patch.skipped_at = before.skipped_at ?? null
    if ('skip_reason' in write.patch) {
      patch.skip_reason = (before as { skip_reason?: string | null }).skip_reason ?? null
    }
    if ('added_minutes' in write.patch) patch.added_minutes = before.added_minutes ?? 0
    if ('added_grants' in write.patch) patch.added_grants = before.added_grants ?? []
    if ('held_at' in write.patch && (mayHold || !before.held_at)) patch.held_at = before.held_at ?? null
    return [{ id: write.id, patch }]
  })
}

/**
 * More time, because somebody in the room asked for it.
 *
 * The extra lands on this session's length and on the running total of what
 * was granted, so the plan keeps both numbers: what it now runs to, and how
 * much of that was handed over rather than planned. Everything after it
 * moves by the same amount — which is the whole reason this is a button and
 * not an edit to the duration box.
 */
export function addTimePlan(
  sessions: RunSession[],
  index: number,
  minutes: number,
  note: string | null = null,
  now: number = Date.now(),
): RunWrite[] {
  if (index < 0 || index >= sessions.length) return []
  if (!Number.isFinite(minutes) || minutes <= 0) return []
  const whole = Math.round(minutes)
  const session = sessions[index]

  const grant: TimeGrant = {
    minutes: whole,
    note: note?.trim() || null,
    at: toTheMinute(now),
  }

  // The planned length is deliberately untouched: it is the number next
  // month's running order gets built from, and folding a grant into it
  // erases the fact that the session was ever given anything.
  const forced = new Map<string, RunWrite['patch']>([
    [
      session.id,
      {
        added_minutes: grantedMinutes(session) + whole,
        added_grants: [...(session.added_grants ?? []), grant],
      },
    ],
  ])

  const longer = sessions.map((s) =>
    s.id === session.id ? { ...s, added_minutes: grantedMinutes(s) + whole } : s,
  )
  return timeWrites(sessions, cascade(longer, index, session.start_time), forced)
}

/**
 * "Not started yet."
 *
 * The clock has reached this session and nothing has happened. Saying so
 * leaves the session before it running — its overrun goes on growing instead
 * of stopping at its planned end — and stops anything here being treated as
 * under way until somebody presses the button.
 *
 * No time moves. That is the point: the plan is wrong about this moment and
 * the honest thing is to say so, not to invent a new set of start times that
 * will be wrong again in a minute.
 */
export function holdPlan(sessions: RunSession[], index: number, now: number): RunWrite[] {
  if (index < 0 || index >= sessions.length) return []
  if (sessions[index].held_at) return []
  return [{ id: sessions[index].id, patch: { held_at: toTheMinute(now) } }]
}

/** Taking back a "not started yet" — pressed by mistake, or it did start. */
export function releasePlan(sessions: RunSession[], index: number): RunWrite[] {
  if (index < 0 || index >= sessions.length) return []
  if (!sessions[index].held_at) return []
  return [{ id: sessions[index].id, patch: { held_at: null } }]
}

/**
 * The session the service is actually still on, when the next one has been
 * held back.
 *
 * Its planned end has passed, so nothing on the clock says it is running —
 * but somebody has stated that what follows has not begun, which says it is.
 */
export function heldBackBy(sessions: RunSession[], index: number): RunSession | null {
  const next = sessions.slice(index + 1).find((s) => !s.skipped_at)
  return next?.held_at ? next : null
}
