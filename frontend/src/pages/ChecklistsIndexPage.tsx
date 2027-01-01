import { Link } from 'react-router-dom'
import { useCallback, useMemo, useState } from 'react'
import { Lifespan } from '../components/Lifespan'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../auth/AuthContext'
import { usePermissions } from '../lib/usePermissions'
import { QueryState } from '../components/QueryState'
import { notRead } from '../lib/notRead'
import { PageHeader } from '../components/Surface'
import { StatusBadge } from '../components/ChecklistStatus'
import { TeamReadinessPanel } from '../components/TeamReadinessPanel'
import { READINESS_KEY, fetchTeamReadiness, mayMarkReady, servingTeams } from '../lib/teamReadiness'
import { ChecklistStageBoxes, ChecklistStageLegend } from '../components/ChecklistStageBoxes'
import {
  fetchDepartments,
  fetchRoleChecklistItems,
  fetchRotaAssignments,
  fetchRotaProgress,
  fetchServices,
} from '../lib/queries'
import { useOwnMemberships } from '../lib/useOwnMemberships'
import { useServiceDay } from '../lib/useServiceDay'
import { servicesToShow, shiftIsoDays } from '../lib/rotaWindow'
import { useAppSettings } from '../lib/appSettings'
import { formatServiceDay, shortServiceDay } from '../lib/sunday'
import { nearestServiceDate } from '../lib/nearestService'
import { TeamMark } from '../components/TeamMark'
import { NudgeButton } from '../components/NudgeButton'
import { useFinishedServices } from '../lib/useFinishedServices'
import { inStartOrder } from '../lib/upcomingServices'
import { serviceDays } from '../lib/callTimes'
import { DayHeading } from '../components/DayHeading'
import { FloatingServiceTitle } from '../components/FloatingServiceTitle'
import { sectionServices } from '../lib/serviceSections'
import { ServiceSections } from '../components/ServiceSections'
import { Chevron, useExpanded } from '../components/Collapsible'
import { serviceAnchor, useServiceFocus } from '../lib/serviceLinks'
import { PHASES, byPhase } from '../lib/checklistPhase'
import { approverMaySign } from '../lib/finalApprovers'
import { useMyFinalApproval } from '../lib/useMyFinalApproval'
import { carriesPhase, countsTowardReadiness } from '../lib/readiness'
import { teamWashSoft } from '../lib/teamGradient'
import { useTeamStyle } from '../lib/useTeamStyle'
import { isCoordinatorRole } from '../lib/useTeamCoordinator'
import type { ChecklistItemStatus, ChecklistPhase, RotaAssignment, RotaProgress } from '../lib/types'
import { useErrorText } from '../lib/useErrorText'
import { useNow } from '../lib/useNow'
import { checklistWindow, firstWindow, holdWords, whenItOpens } from '../lib/checklistWindow'
import { AFTER_LIST_DAYS, afterListWaits } from '../lib/afterList'
import { checkAllReach, leftToCheck } from '../lib/checkAll'
import { useConfirmAction } from '../components/ConfirmAction'
import { ServiceCountdown } from '../components/ServiceCountdown'
import { ActionButton, Pill, Tile } from '../components/Surface'
import { showToast } from '../lib/toast'
import { formatMinutes } from '../lib/lifespan'
import { callTimeRowSchema, type CallTimeRow } from '../lib/callTimes'
import { READER_LOCALE } from '../lib/readerLocale'
import { Named } from '../components/Named'

export function ChecklistsIndexPage() {
  const { session, isAdmin, isSuperAdmin, isDepartmentHead, isOverwatch, roles, previewCoordinates } = useAuth()
  // Verifying somebody else's ticks, and nudging a team, are the church's
  // to grant (Settings › Access & Privileges). An Admin keeps the window:
  // they can put a service right either side of it, as the database lets them.
  const { can } = usePermissions()
  // The rota's Coordinator for a team, at a service, verifies for it there
  // when the grid says so (day.verify's Coordinator column; 0164).
  const mayVerify = (departmentId: string, serviceId: string) =>
    can('day.verify', { departmentId, coordinating: coordinates(departmentId, serviceId) })
  const { teamStyle } = useTeamStyle()
  const errorText = useErrorText()
  const myId = session?.user.id
  const queryClient = useQueryClient()
  // The service's day: a service running past midnight is still today's until it is over (lib/useServiceDay).
  const today = useServiceDay()
  const settings = useAppSettings()
  const [error, setError] = useState<string | null>(null)

  const servicesQuery = useQuery({ queryKey: ['services'], queryFn: fetchServices })
  const departmentsQuery = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments })

  // The same window the rota and the availability tracker work to, and set
  // in the same place. This used to be the next service day and nothing
  // else, which buries a checklist somebody wants to prepare early and is
  // not the church's call to make from the source code.
  const dayIso = useMemo(
    () => nearestServiceDate((servicesQuery.data ?? []).map((s) => s.date), today),
    [servicesQuery.data, today],
  )
  const comingServices = useMemo(() => {
    const all = servicesQuery.data ?? []
    const ahead = servicesToShow(all, today, { days: settings.rota_window_days })
    // Nothing ahead: the page still has a day to show, and it is the most
    // recent one — a checklist is worked on the day and signed off after.
    return ahead.length > 0 ? ahead : all.filter((s) => s.date === dayIso)
  }, [servicesQuery.data, today, settings.rota_window_days, dayIso])
  // The days already gone whose after-service lists may still wait for their final approval (0452).
  const untilApproved = settings.after_service_checklist_until_approved === true
  const dayServices = useMemo(() => {
    if (!untilApproved) return comingServices
    const from = shiftIsoDays(today, -AFTER_LIST_DAYS)
    const gone = (servicesQuery.data ?? []).filter((s) => s.date < today && s.date >= from && !comingServices.includes(s))
    return [...gone, ...comingServices]
  }, [untilApproved, comingServices, servicesQuery.data, today])
  const dayServiceIds = useMemo(() => dayServices.map((s) => s.id), [dayServices])

  const assignmentsQuery = useQuery({
    queryKey: ['checklist-assignments', dayServiceIds],
    queryFn: () => fetchRotaAssignments(dayServiceIds),
    enabled: dayServiceIds.length > 0,
  })
  const assignments = useMemo(() => assignmentsQuery.data ?? [], [assignmentsQuery.data])
  /** Whether the rota has this viewer in Team Coordinator for this team, at this service. */
  function coordinates(departmentId: string, serviceId: string) {
    return assignments.some(
      (a) =>
        a.user_id === myId && a.department_id === departmentId && a.service_id === serviceId && isCoordinatorRole(a.role_label),
    )
  }

  // Each serving team's ready light, at the top of each service.
  const readinessQuery = useQuery({
    queryKey: [...READINESS_KEY, dayServiceIds],
    queryFn: () => fetchTeamReadiness(dayServiceIds),
    enabled: dayServiceIds.length > 0,
  })

  const deptIds = useMemo(
    () => [...new Set(assignments.map((a) => a.department_id))],
    [assignments],
  )
  const itemsQuery = useQuery({
    queryKey: ['role-checklist-items', deptIds],
    queryFn: () => fetchRoleChecklistItems(deptIds),
    enabled: deptIds.length > 0,
  })
  const assignmentIds = useMemo(() => assignments.map((a) => a.id), [assignments])
  const progressQuery = useQuery({
    queryKey: ['rota-progress', assignmentIds],
    queryFn: () => fetchRotaProgress(assignmentIds),
    enabled: assignmentIds.length > 0,
  })

  /*
   * When each team is due in on each of the days shown.
   *
   * A checklist opens at its team's call time on the day of the service —
   * the database refuses anything earlier (0079), and this is how the page
   * knows to say so rather than letting somebody tap a box that will bounce.
   */
  const dayDates = useMemo(() => [...new Set(dayServices.map((s) => s.date))].sort(), [dayServices])
  const callTimesQuery = useQuery({
    queryKey: ['call-times', dayDates],
    queryFn: async (): Promise<CallTimeRow[]> => {
      const { data, error: err } = await supabase
        .from('department_call_times')
        .select('department_id, on_date, call_time')
        .in('on_date', dayDates)
      if (err) throw err
      return callTimeRowSchema.array().parse(data)
    },
    enabled: dayDates.length > 0,
  })
  const callTimes = useMemo(() => callTimesQuery.data ?? [], [callTimesQuery.data])

  // Recomputed on a timer, so a checklist opens while somebody is looking
  // at the page rather than on the next reload.
  const now = useNow()

  /** Whether this team may tick anything yet, on this service's day. */
  const windowFor = (departmentId: string, serviceDate: string) =>
    checklistWindow({ serviceDate, departmentId, callTimes, now, alwaysOpen: isAdmin })
  /**
   * When a team's "ready" light can be turned: the same call time, and
   * before it the Owner's alone (0374). An Admin may still put a service's
   * ticks right early (above); saying a team is ready is not that. The
   * reminder waits for the same call time, for the Owner as well (0454).
   */
  const callWindowFor = (departmentId: string, serviceDate: string) =>
    checklistWindow({ serviceDate, departmentId, callTimes, now, alwaysOpen: isSuperAdmin })

  const serviceFlowDept = (departmentsQuery.data ?? []).find((d) => d.is_service_flow)

  // Anyone on the sign-off team sees the whole service's checklists, not
  // only the person rostered on it — the team needs to know how the service
  // is coming along. Giving the signature is still the signer's alone.
  const { teamIds: ownTeamIds } = useOwnMemberships()
  const onSignOffTeam =
    !!serviceFlowDept && (ownTeamIds.includes(serviceFlowDept.id) || isDepartmentHead(serviceFlowDept.id))
  // The final signature belongs to the team that signs checklists off —
  // any of its members, not only whoever the rota happened to put on this
  // service, so a finished list is never left waiting on one person.
  const isServiceFlowSigner = (serviceId: string) =>
    isAdmin ||
    onSignOffTeam ||
    assignments.some(
      (a) => a.service_id === serviceId && a.department_id === serviceFlowDept?.id && a.user_id === myId,
    )
  // Somebody the church named to give the final approval (0410) sees every
  // team's list as the sign-off team does, and signs the parts they were
  // named for — which is decided item by item below, by the item's own part.
  const { approver } = useMyFinalApproval()

  /*
   * Check all (0232): every item in one half of a role, up to the furthest
   * box this person may sign. Who may is the church's grid row
   * `day.check_all` — the Owner, unless Settings says more. A team's
   * button and the whole service's send every list at once (0453).
   */
  const { ask, dialog: confirmDialog } = useConfirmAction()
  const checkAll = useMutation({
    mutationFn: async (v: { key: string; lists: string[]; parts: ChecklistPhase[] }) => {
      const { data, error } =
        v.lists.length === 1 && v.parts.length === 1
          ? await supabase.rpc('checklist_check_all', { p_assignment: v.lists[0], p_phase: v.parts[0] })
          : await supabase.rpc('checklist_check_all_lists', { p_assignments: v.lists, p_parts: v.parts })
      if (error) throw error
      return (data ?? { ticked: 0, skipped: 0 }) as { ticked: number; skipped: number }
    },
    onSuccess: ({ ticked, skipped }) => {
      setError(null)
      showToast(
        ticked === 0 && skipped === 0
          ? 'Everything here was already ticked'
          : `Ticked ${ticked} ${ticked === 1 ? 'item' : 'items'}${skipped ? ` · ${skipped} not open yet` : ''}`,
      )
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not tick them all.')),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['rota-progress'] }),
  })

  const setStage = useMutation({
    mutationFn: async ({
      assignmentId,
      itemId,
      next,
    }: {
      assignmentId: string
      itemId: string
      next: ChecklistItemStatus
    }) => {
      const stamp = new Date().toISOString()
      // Each stage carries who signed it and when; taking a stage back
      // clears its signature rather than leaving a stale name on the row.
      const patch: Record<string, unknown> = {
        status: next,
        completed_by: null,
        completed_at: null,
        verified_by_head: null,
        verified_by_head_at: null,
        verified_by_coordinator: null,
        verified_by_coordinator_at: null,
      }
      if (next !== 'pending') Object.assign(patch, { completed_by: myId, completed_at: stamp })
      if (next === 'head_verified' || next === 'coordinator_verified') {
        Object.assign(patch, { verified_by_head: myId, verified_by_head_at: stamp })
      }
      if (next === 'coordinator_verified') {
        Object.assign(patch, { verified_by_coordinator: myId, verified_by_coordinator_at: stamp })
      }

      const { error } = await supabase
        .from('rota_checklist_progress')
        .upsert({ assignment_id: assignmentId, item_id: itemId, ...patch }, { onConflict: 'assignment_id,item_id' })
      if (error) throw error
    },
    // Tick the box straight away and reconcile afterwards: a checkbox that
    // waits for a round trip before moving feels broken.
    onMutate: async ({ assignmentId, itemId, next }) => {
      await queryClient.cancelQueries({ queryKey: ['rota-progress'] })
      const snapshot = queryClient.getQueriesData<RotaProgress[]>({ queryKey: ['rota-progress'] })
      queryClient.setQueriesData<RotaProgress[]>({ queryKey: ['rota-progress'] }, (rows) => {
        const current = rows ?? []
        const existing = current.find((p) => p.assignment_id === assignmentId && p.item_id === itemId)
        if (existing) {
          return current.map((p) => (p === existing ? { ...p, status: next } : p))
        }
        return [...current, { id: `optimistic:${assignmentId}:${itemId}`, assignment_id: assignmentId, item_id: itemId, status: next }]
      })
      setError(null)
      return { snapshot }
    },
    onError: (err: unknown, _vars, context) => {
      for (const [key, rows] of context?.snapshot ?? []) queryClient.setQueryData(key, rows)
      setError(errorText(err, 'Could not update that item.'))
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['rota-progress'] }),
  })

  /** One Check all button, wherever it stands; nothing at all when nothing would be ticked. */
  const checkAllButton = (v: { key: string; lists: string[]; parts: ChecklistPhase[]; left: number; where?: string; words?: string; confirm?: string }) =>
    v.left === 0 ? null : (
      <ActionButton
        size="sm"
        tone="quiet"
        className="shrink-0"
        disabled={checkAll.isPending}
        aria-label={v.where && !(checkAll.isPending && checkAll.variables?.key === v.key) ? `${v.words ?? 'Check all'} ${v.left} ${v.where}` : undefined}
        onClick={() => {
          const go = () => checkAll.mutate({ key: v.key, lists: v.lists, parts: v.parts })
          if (!v.confirm) go()
          else ask({ title: v.left === 1 ? 'Check the one line left, for every team?' : `Check all ${v.left} for every team?`, body: v.confirm, confirmLabel: 'Check all', tone: 'plain', onConfirm: go })
        }}
      >
        {checkAll.isPending && checkAll.variables?.key === v.key ? 'Ticking…' : `${v.words ?? 'Check all'} ${v.left}`}
      </ActionButton>
    )

  /** Which of the three signatures this viewer may give on this assignment. */
  function mayFor(assignment: RotaAssignment) {
    return {
      member: assignment.user_id === myId || (isAdmin && mayVerify(assignment.department_id, assignment.service_id)),
      head: mayVerify(assignment.department_id, assignment.service_id),
      sign: isServiceFlowSigner(assignment.service_id),
    }
  }

  // Everything you're responsible for, then everything you oversee, then —
  // for whoever Service Flow puts on the service — everything else, since
  // the final signature is theirs to give on every team's list.
  const mineFirst = useMemo(() => {
    const scored = assignments.map((a) => ({
      assignment: a,
      rank:
        a.user_id === myId
          ? 0
          : mayVerify(a.department_id, a.service_id)
            ? 1
            : onSignOffTeam || isServiceFlowSigner(a.service_id) || approver
              ? 2
              : 3,
    }))
    /*
     * Whoever is coordinating leads their band of the list.
     *
     * The Team Coordinator gives the last of the three signatures on
     * every row of their team's checklist, so on a page about getting
     * those signatures they are the one row you look for first — the same
     * reason the Teams page lifts the role above the groups. Sorted by
     * name it landed under T, at the bottom of a team whose other roles
     * start with C.
     *
     * Only when somebody holds it. An unassigned coordinator has no
     * signature to give and is not a person to look for, so an empty row
     * stays where its name puts it.
     */
    const held = (s: { assignment: RotaAssignment }) =>
      isCoordinatorRole(s.assignment.role_label) && !!s.assignment.user_id

    return scored
      .filter((s) => s.rank < 3)
      .sort(
        (a, b) =>
          a.rank - b.rank ||
          // A team's roles together, under its name: sorted by role alone,
          // eleven Media, Worship and Stage rows came out shuffled.
          (a.assignment.department?.name ?? '').localeCompare(b.assignment.department?.name ?? '') ||
          a.assignment.department_id.localeCompare(b.assignment.department_id) ||
          Number(held(b)) - Number(held(a)) ||
          a.assignment.role_label.localeCompare(b.assignment.role_label, undefined, { numeric: true }),
      )
    // isServiceFlowSigner reads the same assignments and departments this
    // memo already depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assignments, myId, can, serviceFlowDept, onSignOffTeam, approver])

  const {
    isFinished: hasEnded,
    afterServiceOpenUntil,
    afterServiceOpensAt,
    startsAt,
    endsAt,
    now: clockNow,
  } = useFinishedServices(dayServices.map((s) => s.id))
  // And it only opens near the end (0147): packing away cannot be ticked
  // before there is anything to pack away.
  const opensBefore = settings.after_service_checklist_opens_minutes ?? 20
  const afterOpensAt = useCallback(
    (id: string) => afterServiceOpensAt(id, opensBefore),
    [afterServiceOpensAt, opensBefore],
  )
  // The packing-up half stays open for a while after the end (0115), so a
  // service only folds away once that has closed too.
  const afterOpenUntil = useCallback(
    (id: string) => afterServiceOpenUntil(id, settings.after_service_checklist_minutes),
    [afterServiceOpenUntil, settings.after_service_checklist_minutes],
  )
  /**
   * Whether this after-service list waits for its final approval (lib/afterList). Null until it can be told, before the
   * service has ended, and where the church closes them by the clock instead.
   */
  const waits = (a: RotaAssignment): boolean | null =>
    !untilApproved || !itemsQuery.data || !progressQuery.data || !hasEnded(a.service_id)
      ? null
      : afterListWaits(
          a,
          itemsQuery.data,
          (itemId) => progressQuery.data.find((p) => p.assignment_id === a.id && p.item_id === itemId)?.status ?? 'pending',
          endsAt(a.service_id),
        )
  // Nothing in a finished service can be ticked or chased, so it folds
  // away and opens on a touch when somebody wants the record.
  const { isExpanded, toggle: toggleService } = useExpanded()
  // The service a link from its running order asked for (lib/serviceLinks): it arrives open.
  const focusId = useServiceFocus()
  // And each role's checklist inside a service.
  const { isExpanded: isRoleToggled, toggle: toggleRole } = useExpanded()
  // And each part of that list: all shut, until the service is over and After the service is the one with work left in it
  // (the Owner, 29 December 2026).
  const { isExpanded: isPartToggled, toggle: togglePart } = useExpanded()
  // In the order they happen — by date, then by start time — which is the
  // order every other page reads a Sunday in.
  const orderedServices = useMemo(
    () => inStartOrder(dayServices, (s) => startsAt(s.id)),
    [dayServices, startsAt],
  )

  // Off the page proper, not merely sorted last: a Sunday evening opened
  // on three cards of things that can no longer be ticked.
  // Under Finished the moment the service ends, like every other page —
  // the next service is the one worth having on top. Its "After the
  // service" half stays tickable down there until that closes.
  const sections = useMemo(
    () => sectionServices(orderedServices, today, (s) => hasEnded(s.id)),
    [orderedServices, today, hasEnded],
  )
  const liveServices = [...sections.today, ...sections.next, ...sections.upcoming]

  // Only the services this person has something on: a card that would be
  // empty is not drawn, so it must not be counted either — or the page
  // says nothing while believing it has shown something.
  // A day gone by is there for its after-service lists alone.
  const coming = new Set(comingServices.map((s) => s.id))
  const hasMine = (serviceId: string) =>
    mineFirst.some((m) => m.assignment.service_id === serviceId && (coming.has(serviceId) || waits(m.assignment) !== null))
  // The four sections, keeping only the services I have something on.
  const mine = {
    today: sections.today.filter((s) => hasMine(s.id)),
    next: sections.next.filter((s) => hasMine(s.id)),
    upcoming: sections.upcoming.filter((s) => hasMine(s.id)),
    finished: sections.finished.filter((s) => hasMine(s.id)),
  }

  const daysShown = new Set(comingServices.map((s) => s.date)).size
  // Finished arrives open while something down there can still be ticked, and is not shut under the finger that signs the
  // last line off.
  const stillOpen = mine.finished.some(
    (s) => afterOpenUntil(s.id) !== null || mineFirst.some((m) => m.assignment.service_id === s.id && waits(m.assignment)),
  )
  const [sawOpen, setSawOpen] = useState(false)
  if (stillOpen && !sawOpen) setSawOpen(true)

  /* One service, with my roles on it and the teams I oversee. */
  const renderService = (service: (typeof orderedServices)[number]) => {
                  // A service that has been and gone is a record now: it
                  // sinks below the ones still to prepare for, and nothing
                  // in it can be ticked, un-ticked or chased.
                  const forService = mineFirst.filter((m) => m.assignment.service_id === service.id)
                  if (forService.length === 0) return null
                  // Its after-service lists: some wait for their final approval, the rest have closed with theirs.
                  const lists = forService.map((m) => waits(m.assignment)).filter((w) => w !== null)
                  const waiting = lists.filter(Boolean).length
                  // What is left keeps the minutes.
                  const minutesRun = afterOpenUntil(service.id) !== null && lists.length < forService.length
                  const finished = hasEnded(service.id) && waiting === 0 && !minutesRun
                  // Ended, with only the "After the service" half still open.
                  const packingUpUntil = waiting === 0 && minutesRun ? afterOpenUntil(service.id) : null
                  const ended = hasEnded(service.id)
                  const packingOpensAt = afterOpensAt(service.id)
                  const packingNotYet =
                    !finished && (packingOpensAt === null || clockNow < packingOpensAt)
                  // During the service opens when it starts (0260); one
                  // with no times has no start to wait for.
                  const serviceStartsAt = startsAt(service.id)
                  const duringNotYet =
                    !ended && serviceStartsAt !== null && clockNow < new Date(serviceStartsAt).getTime()
                  /** Whether nothing more can be ticked in this part of a list, by the clock. */
                  const partShut = (part: string, a: RotaAssignment) =>
                    part === 'post'
                      ? packingNotYet || (ended && !(waits(a) ?? afterOpenUntil(service.id) !== null))
                      : part === 'during' ? ended || duringNotYet : ended

                  // What Check all would tick here, list by list and part by part, for whoever may press it.
                  const progress = progressQuery.data ?? []
                  const itemsOf = (a: RotaAssignment) =>
                    // Only the halves the rota gave this person: somebody
                    // down for setting up does not owe the packing-up list.
                    (itemsQuery.data ?? []).filter((i) => i.role_id === a.role_id && carriesPhase(a, i.phase))
                  const statusIn = (a: RotaAssignment) => (itemId: string): ChecklistItemStatus =>
                    progress.find((p) => p.assignment_id === a.id && p.item_id === itemId)?.status ?? 'pending'
                  const leftIn = (a: RotaAssignment, part: ChecklistPhase) => {
                    if (
                      partShut(part, a) ||
                      !windowFor(a.department_id, service.date).open ||
                      !can('day.check_all', { departmentId: a.department_id, coordinating: coordinates(a.department_id, service.id) })
                    )
                      return 0
                    const may = mayFor(a)
                    const reach = checkAllReach({ head: may.head, sign: may.sign || approverMaySign(approver, part, 'pending') })
                    return leftToCheck(itemsOf(a), part, statusIn(a), reach)
                  }
                  /** Several lists as one press: which of them, which parts, and how many lines. */
                  const leftAcross = (rows: { assignment: RotaAssignment }[]) => {
                    const lists = new Set<string>()
                    const parts = new Set<ChecklistPhase>()
                    let left = 0
                    for (const { assignment } of rows)
                      for (const { value } of PHASES) {
                        const n = leftIn(assignment, value)
                        if (n === 0) continue
                        lists.add(assignment.id)
                        parts.add(value)
                        left += n
                      }
                    return { lists: [...lists], parts: [...parts], left }
                  }
                  const bands = bandsOf(forService)
                  const everyTeam = bands.length > 1 ? leftAcross(forService) : null

                  // The teams on this service that the viewer runs — an
                  // Admin can chase the lot in one press, a head only their
                  // own, and everyone else sees no button at all.
                  const myTeamsHere = [
                    ...new Set(
                      forService
                        .map((m) => m.assignment.department_id)
                        .filter((id) => can('day.nudge', { departmentId: id, coordinating: coordinates(id, service.id) })),
                    ),
                  ]

                  // Every service folds. Its own day it arrives open, until it
                  // is over — the "before the service" list is worked through
                  // before anything starts, so it cannot wait for the start.
                  // Another day's, or a finished one, arrives folded, and a
                  // touch opens it.
                  const open = ((!finished && service.date === today) || service.id === focusId) !== isExpanded(service.id)
                  const heading = (
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      {/* The date is the day's heading above. */}
                      <h3 className="text-headline-lg">{service.service_type}</h3>
                      {finished && (
                        <span className="rounded-full bg-[color-mix(in_oklab,var(--color-accent-green)_16%,transparent)] px-2.5 py-1 font-mono text-label-sm text-accent-green-soft">
                          Finished · closed
                        </span>
                      )}
                      {waiting > 0 && (
                        <span className="rounded-full bg-accent-orange/15 px-2.5 py-1 font-mono text-label-sm text-accent-orange-soft">
                          After the service · {lists.length - waiting} of {lists.length} approved
                        </span>
                      )}
                      <span className="font-mono text-label-sm text-on-surface-faint">
                        {forService.length} {forService.length === 1 ? 'role' : 'roles'}
                      </span>
                      <Chevron open={open} />
                    </div>
                  )

                  // What waits for the call time on this service (0374): the reminder, for the teams it
                  // would reach, and the lights of the teams this person may turn.
                  const teamsHere = servingTeams(service.id, assignments)
                  // Refused by the database once the grace time is over (service_has_finished), while packing up runs on.
                  const chaseShut = ended && afterServiceOpenUntil(service.id, settings.edit_grace_minutes) === null
                  const remindTeams = chaseShut ? [] : can('day.nudge') ? teamsHere : myTeamsHere
                  const lightTeams = ended
                    ? []
                    : teamsHere.filter((id) => mayMarkReady({ can, myId: session?.user.id, serviceId: service.id, departmentId: id, assignments, previewCoordinates }))
                  const remindGate = firstWindow(remindTeams.map((id) => callWindowFor(id, service.date)))
                  // Not drawn before the call time, for the Owner either (0454): one for everybody from the first team's,
                  // which reaches the teams called by then, and one for a team from its own.
                  const called = (w: ReturnType<typeof callWindowFor> | null) => !w || (w.open && !w.early)
                  const nudgeTeams = myTeamsHere.filter((id) => called(callWindowFor(id, service.date)))
                  // What is still to come, and only that: a button already on the page is not said to be on its way.
                  const isCalled = (id: string) => called(callWindowFor(id, service.date))
                  const lightsWait = lightTeams.filter((id) => !isCalled(id))
                  const remindWaits = can('day.nudge') && called(remindGate) ? [] : remindTeams.filter((id) => !isCalled(id))
                  const waitingFor = [...new Set([...remindWaits, ...lightsWait])].map((id) => callWindowFor(id, service.date))
                  const hold = firstWindow(waitingFor)

                  return (
                    // A card a service, as Team Rota draws them: folded, it is still a thing with an
                    // edge, and not a heading adrift on the page (the Owner, 4 December 2026).
                    <Tile key={service.id} id={serviceAnchor(service.id)} as="section" padded={false} className="px-4 py-5 sm:p-6">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
                        <button
                          type="button"
                          onClick={() => toggleService(service.id)}
                          aria-expanded={open}
                          aria-controls={`checklist-roles-${service.id}`}
                          className="flex text-left"
                        >
                          {heading}
                        </button>

                        {chaseShut ? null : can('day.nudge') ? (
                          called(remindGate) && (
                            <NudgeButton
                              rpc="nudge_checklist"
                              args={{ svc_id: service.id, dept_id: null }}
                              nobodyLabel="Everyone is done"
                            >
                              Remind whoever hasn&rsquo;t finished
                            </NudgeButton>
                          )
                        ) : (
                          nudgeTeams.map((id) => (
                            <NudgeButton
                              key={id}
                              rpc="nudge_checklist"
                              args={{ svc_id: service.id, dept_id: id }}
                              nobodyLabel="Everyone is done"
                            >
                              {myTeamsHere.length === 1
                                ? 'Remind whoever hasn’t finished'
                                : `Remind whoever hasn’t finished in ${(departmentsQuery.data ?? []).find((d) => d.id === id)?.name ?? 'this team'}`}
                            </NudgeButton>
                          ))
                        )}
                      </div>

                      {everyTeam && everyTeam.left > 0 && (
                        <div className="mt-3">
                          {checkAllButton({
                            ...everyTeam,
                            key: service.id,
                            words: 'Check all teams',
                            where: `at ${service.service_type}`,
                            confirm: `On ${everyTeam.lists.length} ${everyTeam.lists.length === 1 ? 'list' : 'lists'}, ${partWords(everyTeam.parts)}, each line is ticked in your name as far as you may sign it. They can only be taken back one at a time.`,
                          })}
                        </div>
                      )}

                      {/* When the lights start answering and the reminder appears, with the clock running to it.
                          Said once for both, and said to the Owner too, whom the lights do not make wait. */}
                      {hold && (
                        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[var(--radius-chip)] bg-surface-container px-3 py-2 text-body-sm text-on-surface-variant">
                          <span className="min-w-0">
                            {holdWords({
                              window: hold,
                              dayLabel: formatServiceDay(service.date),
                              remind: remindWaits.length > 0,
                              lights: lightsWait.length > 0,
                              which: [...remindTeams, ...lightTeams].some(isCalled) ? 'next' : new Set(waitingFor.map((w) => w.clock)).size > 1 ? 'first' : undefined,
                            })}
                          </span>
                          <ServiceCountdown
                            startsAt={hold.opensAt}
                            label="until then"
                            fallback={<span className="font-mono text-label-sm text-on-surface-faint">opens at {hold.clock}</span>}
                          />
                        </p>
                      )}

                      {waiting > 0 && (
                        <p className="mt-3 rounded-[var(--radius-chip)] bg-[color-mix(in_oklab,var(--color-accent-indigo)_10%,transparent)] py-2 pl-4 pr-3 text-body-sm text-on-surface shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-accent-indigo)_28%,transparent)]">
                          The service has ended. Each{' '}
                          <span className="font-medium">After the service</span> checklist stays open until every line on it is signed off.
                        </p>
                      )}

                      {packingUpUntil !== null && (
                        <p className="mt-3 rounded-[var(--radius-chip)] bg-[color-mix(in_oklab,var(--color-accent-indigo)_10%,transparent)] py-2 pl-4 pr-3 text-body-sm text-on-surface shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-accent-indigo)_28%,transparent)]">
                          The service has ended. The{' '}
                          <span className="font-medium">After the service</span> checklist stays
                          open until{' '}
                          <span className="font-mono tabular">
                            {new Date(packingUpUntil).toLocaleTimeString(READER_LOCALE, {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          .
                        </p>
                      )}

                      {/* First thing under the service's name: is every
                          team ready to start? */}
                      {open && (
                        <TeamReadinessPanel
                          serviceId={service.id}
                          finished={ended}
                          assignments={assignments}
                          departments={departmentsQuery.data ?? []}
                          rows={readinessQuery.data ?? []}
                          windowFor={(departmentId) => callWindowFor(departmentId, service.date)}
                          inset
                          countdown={false}
                        />
                      )}

                      <div>
                      {/* Which service this is, once its heading has scrolled away. */}
                      {open && <FloatingServiceTitle title={service.service_type} detail={shortServiceDay(service.date)} />}
                      <ul
                        id={`checklist-roles-${service.id}`}
                        hidden={!open}
                        className="mt-4 flex flex-col gap-4">
                        {bands.map((band) => (
                        <li key={band.key} aria-label={band.label} className="flex flex-col gap-3">
                          {band.showHeading && (
                            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                              <h4 className="flex items-center gap-2 font-mono text-label-sm text-on-surface-variant">
                                <TeamMark color={band.color} />
                                {band.label}
                              </h4>
                              {checkAllButton({
                                ...leftAcross(band.roles),
                                key: `${service.id}:${band.key}`,
                                where: band.key === 'mine' ? 'of yours' : `in ${band.label}`,
                              })}
                            </div>
                          )}
                          <ul className="flex flex-col gap-4">
                        {band.roles.map(({ assignment, rank }) => {
                          const items = itemsOf(assignment)
                          // Shut until the team is called in. Nobody's
                          // signature is exempt: a Head cannot verify what
                          // nobody could have ticked yet.
                          const gate = windowFor(assignment.department_id, service.date)
                          const may = gate.open
                            ? mayFor(assignment)
                            : { member: false, head: false, sign: false }
                          const statusOf = statusIn(assignment)
                          // Your own list arrives open; the teams you oversee
                          // arrive folded, each saying how far along it is.
                          const roleOpen = (rank === 0) !== isRoleToggled(assignment.id)
                          // An optional line counts once it is taken on
                          // (0259); until then it is said apart.
                          const counted = items.filter((i) => countsTowardReadiness(i, statusOf(i.id)))
                          const ticked = counted.filter((i) => statusOf(i.id) !== 'pending').length
                          const untakenOptional = items.length - counted.length

                          return (
                            <li
                              key={assignment.id}
                              // A panel inside the service's card, a step lighter than it, as a team is on Team Rota.
                              className="rounded-[var(--radius-panel)] bg-raised hairline p-4 sm:p-5"
                              style={teamWashSoft(assignment.department?.color, teamStyle)}
                            >
                              {/* On a phone the role and the person get a
                                  line each: side by side, "Camera Operator 1
                                  · Media" and a full name were reaching for
                                  the same 40 characters and meeting in the
                                  middle. They sit on one line again as soon
                                  as there is room for both. */}
                              <button
                                type="button"
                                onClick={() => toggleRole(assignment.id)}
                                aria-expanded={roleOpen}
                                aria-controls={`checklist-role-${assignment.id}`}
                                className="flex w-full flex-col gap-1 text-left sm:flex-row sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-2"
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  <TeamMark color={assignment.department?.color ?? null} />
                                  <span className="min-w-0 break-words font-medium text-on-surface">
                                    {assignment.role_label}
                                  </span>
                                  <span className="shrink-0 text-body-sm text-on-surface-variant">
                                    · {assignment.department?.name}
                                  </span>
                                  <span className="text-body-lg">
                                    <Chevron open={roleOpen} />
                                  </span>
                                </span>
                                <span className="flex flex-wrap items-center gap-2">
                                  {items.length > 0 && (
                                    <span className="font-mono text-label-sm tabular text-on-surface-faint">
                                      {ticked} of {counted.length} ticked
                                      {untakenOptional > 0 && ` · ${untakenOptional} optional`}
                                    </span>
                                  )}
                                  {rank === 2 && (
                                    <span className="rounded-full bg-status-coordinator/15 px-2 py-0.5 font-mono text-label-sm text-accent-green-soft">
                                      {may.sign || (gate.open && approver)
                                        ? 'For your sign-off'
                                        : approver && !onSignOffTeam
                                          ? 'Final approval view'
                                          : 'Sign-off team view'}
                                    </span>
                                  )}
                                  <span className="text-body-sm text-on-surface-variant">
                                    {rank === 0
                                      ? 'You'
                                      : assignment.profile
                                        ? <Named text={`${assignment.profile.first_name} ${assignment.profile.last_name}`} />
                                        : 'Unassigned'}
                                  </span>
                                </span>
                              </button>

                              <div id={`checklist-role-${assignment.id}`} hidden={!roleOpen}>

                              {/*
                                Why the boxes are dead, and when they will
                                not be. A locked control with no explanation
                                reads as a broken one, and "your call time"
                                is a thing everybody on the team already
                                knows the meaning of — so it is said in
                                those words, with the same clock the rota
                                counts down to.
                              */}
                              {!finished && !gate.open && (
                                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[var(--radius-chip)] bg-surface-container px-3 py-2">
                                  <span className="text-body-sm text-on-surface-variant">
                                    {whenItOpens(gate, formatServiceDay(service.date))}
                                  </span>
                                  <ServiceCountdown
                                    startsAt={gate.opensAt}
                                    label="until it opens"
                                    fallback={
                                      <span className="font-mono text-label-sm text-on-surface-faint">
                                        opens at {gate.clock}
                                      </span>
                                    }
                                  />
                                </div>
                              )}

                              {items.length === 0 ? (
                                <p className="mt-3 text-body-sm text-on-surface-variant">
                                  No checklist defined for this role yet — the team head adds it under Teams.
                                </p>
                              ) : (
                                /* Before and after, kept apart. A single
                                   column meant scrolling past the packing-up
                                   jobs to find the setting-up ones, twice a
                                   service. A phase with nothing in it is not
                                   drawn at all — an empty heading is worse
                                   than no heading. */
                                PHASES.filter((phase) => byPhase(items, phase.value).length > 0).map((phase) => {
                                  const inPart = byPhase(items, phase.value)
                                  const owed = inPart.filter((i) => countsTowardReadiness(i, statusOf(i.id)))
                                  // Kept apart from how it stood before the end: the moment a service ends, After the
                                  // service is the one open, whatever had been opened by hand.
                                  const partKey = `${assignment.id}:${phase.value}:${ended ? 'ended' : 'ahead'}`
                                  const partOpen = (ended && phase.value === 'post') !== isPartToggled(partKey)
                                  const partId = `checklist-part-${assignment.id}-${phase.value}`
                                  return (
                                <div
                                  key={phase.value}
                                  className={`mt-4 rounded-[var(--radius-chip)] py-2 pl-4 pr-1 ${
                                    phase.value === 'pre'
                                      ? 'bg-[color-mix(in_oklab,var(--color-accent-blue)_7%,transparent)] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-accent-blue)_26%,transparent)]'
                                      : phase.value === 'during'
                                        ? 'bg-[color-mix(in_oklab,var(--color-accent-teal)_7%,transparent)] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-accent-teal)_26%,transparent)]'
                                        : 'bg-[color-mix(in_oklab,var(--color-accent-indigo)_7%,transparent)] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-accent-indigo)_26%,transparent)]'
                                  }`}
                                >
                                  {/* Two groups that have to read as two:
                                      a tint, an edge of the same colour all
                                      the way round (it was a thick rule down
                                      one side, which is how a template marks
                                      a card), and a heading in the group's colour —
                                      blue before, teal during, indigo after — rather than
                                      a faint label that looked like another
                                      row. */}
                                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pr-2">
                                    <button
                                      type="button"
                                      onClick={() => togglePart(partKey)}
                                      aria-expanded={partOpen}
                                      aria-controls={partId}
                                      className="flex min-h-11 min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-0.5 text-left"
                                    >
                                      <span
                                        className={`font-mono text-label-md font-semibold ${
                                          phase.value === 'pre'
                                            ? 'text-accent-blue-soft'
                                            : phase.value === 'during'
                                              ? 'text-accent-teal-soft'
                                              : 'text-accent-indigo-soft'
                                        }`}
                                      >
                                        {phase.label}
                                      </span>
                                      {/* How far it has got, for whoever leaves it shut. */}
                                      <span className="font-mono text-label-sm tabular text-on-surface-faint">
                                        {owed.length === 0
                                          ? 'optional'
                                          : `${owed.filter((i) => statusOf(i.id) !== 'pending').length} of ${owed.length}`}
                                      </span>
                                      <Chevron open={partOpen} />
                                    </button>
                                    {checkAllButton({
                                      key: partKey,
                                      lists: [assignment.id],
                                      parts: [phase.value],
                                      left: leftIn(assignment, phase.value),
                                    })}
                                  </div>
                                  <div id={partId} hidden={!partOpen}>
                                  <p className="text-label-sm text-on-surface-faint">{phase.blurb}</p>
                                  {/* Locked until near the end, and saying
                                      when — a locked box with no reason
                                      reads as broken. */}
                                  {phase.value === 'during' && duringNotYet && serviceStartsAt !== null && (
                                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[var(--radius-chip)] bg-surface-container px-3 py-2">
                                      <span className="text-body-sm text-on-surface-variant">
                                        {`Opens when the service starts, at ${new Date(serviceStartsAt).toLocaleTimeString(READER_LOCALE, { hour: '2-digit', minute: '2-digit' })}.`}
                                      </span>
                                      <ServiceCountdown startsAt={serviceStartsAt} label="until it opens" />
                                    </div>
                                  )}
                                  {phase.value === 'post' && waits(assignment) === false && (
                                    <p className="mt-1 text-body-sm text-accent-green-soft">Closed: every line is signed off.</p>
                                  )}
                                  {phase.value === 'post' && packingNotYet && (
                                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[var(--radius-chip)] bg-surface-container px-3 py-2">
                                      <span className="text-body-sm text-on-surface-variant">
                                        {packingOpensAt === null
                                          ? `Opens ${formatMinutes(opensBefore)} before the service ends — once it has an end time, or when End service is pressed.`
                                          : `Opens at ${new Date(packingOpensAt).toLocaleTimeString(READER_LOCALE, { hour: '2-digit', minute: '2-digit' })}, ${formatMinutes(opensBefore)} before the service ends.`}
                                      </span>
                                      {packingOpensAt !== null && (
                                        <ServiceCountdown
                                          startsAt={new Date(packingOpensAt).toISOString()}
                                          label="until it opens"
                                        />
                                      )}
                                    </div>
                                  )}
                                  <ul className="mt-1 divide-y divide-border-subtle">
                                  {inPart.map((item) => {
                                    const status = statusOf(item.id)
                                    return (
                                      <li
                                        key={item.id}
                                        className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5 first:pt-0 last:pb-0"
                                      >
                                        <span className="min-w-0 flex-1 text-body-md text-on-surface [overflow-wrap:anywhere]">
                                          {item.label}
                                          {item.optional && status !== 'pending' && (
                                            <Pill tone="neutral" className="ml-2 align-middle">
                                              Optional
                                            </Pill>
                                          )}
                                        </span>
                                        {/* Untaken, an optional line is not
                                            pending anything: it is not owed. */}
                                        {item.optional && status === 'pending' ? (
                                          <Pill tone="neutral">Optional · not counted</Pill>
                                        ) : (
                                          <StatusBadge status={status} />
                                        )}
                                        <ChecklistStageBoxes
                                          status={status}
                                          // An ended service signs nothing more
                                          // before the service; the packing-up
                                          // half stays open a while longer.
                                          may={
                                            // Closed by its approval, a list still lets that be taken back.
                                            partShut(phase.value, assignment) &&
                                            !(phase.value === 'post' && waits(assignment) === false && status === 'coordinator_verified')
                                              ? { member: false, head: false, sign: false }
                                              : // Somebody named signs the parts they were named
                                                // for, once the team is called in; taking one
                                                // back needs that right as well (0410).
                                                gate.open && approverMaySign(approver, phase.value, status)
                                                ? { ...may, sign: true }
                                                : may
                                          }
                                          busy={setStage.isPending}
                                          onChange={(next) =>
                                            setStage.mutate({
                                              assignmentId: assignment.id,
                                              itemId: item.id,
                                              next,
                                            })
                                          }
                                        />
                                      </li>
                                    )
                                  })}
                                  </ul>
                                  </div>
                                </div>
                                  )
                                })
                              )}
                              </div>
                            </li>
                          )
                        })}
                          </ul>
                        </li>
                        ))}
                      </ul>
                      </div>
                    </Tile>
                  )
  }

  // A day gone by with nothing of theirs open on it is not a role coming up.
  const nothingMine = !mineFirst.some((m) => hasMine(m.assignment.service_id))

  const isLoading = notRead(servicesQuery, assignmentsQuery, departmentsQuery)
  const loadError = servicesQuery.error || assignmentsQuery.error || departmentsQuery.error


  /* A day at a time, under one date heading. Finished days newest first,
     each still in its running order. */
  const renderDays = (list: typeof orderedServices, newestFirst = false) => {
    const days = serviceDays(list)
    return (newestFirst ? days.reverse() : days).map((day) => (
      <section key={day.date} aria-label={formatServiceDay(day.date)} className="flex flex-col gap-6">
        <DayHeading date={day.date} today={today} count={day.services.length} />
        {day.services.map(renderService)}
      </section>
    ))
  }

  return (
    <div>
      <PageHeader
        context={
          /* One day reads as a day; a window reads as a window. Saying
             "next service day" over a fortnight of them would be a lie the
             page then spends five sections contradicting. */
          daysShown > 1
            ? `The next ${settings.rota_window_days} days`
            : dayIso
              ? `${dayIso === today ? 'Today' : dayIso > today ? 'Next service day' : 'Most recent service day'} · ${formatServiceDay(dayIso)}`
              : 'No service day yet'
        }
        title="Checklists"
        description="Yours first, then the teams you oversee."
      />
      <Lifespan page="checklists" className="mb-4" />
      <ChecklistStageLegend className="mb-5" />

      {error && (
        <p className="mt-4 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">{error}</p>
      )}
      {confirmDialog}

      <QueryState isLoading={isLoading} error={loadError}>
        {!dayIso ? (
          <p className="mt-4 text-body-sm text-on-surface-variant">
            No services scheduled yet
            {can('svc.manage') ? ' — add one from the Service Planner.' : ' — check back soon.'}
          </p>
        ) : (
          <>

            {nothingMine && ownTeamIds.length === 0 && (isOverwatch || (roles ?? []).some((r) => r.role_type === 'pastor')) ? (
              // They are on no team, so "your team head puts you on a role" is not their answer.
              <p className="mt-6 text-body-sm text-on-surface-variant">
                This page holds the checklists of your own roles, and of teams you verify or sign off. You have none of
                those, so it is empty for you. It does not mean the teams have nothing to do.
              </p>
            ) : nothingMine ? (
              <p className="mt-6 text-body-sm text-on-surface-variant">
                Your checklist appears here once the rota puts you on a role for this service. Your
                team head assigns roles under{' '}
                <Link to="/rota" className="text-accent-blue-soft hover:underline">
                  Team Rota
                </Link>
                .
              </p>
            ) : (
              <ServiceSections
                sections={mine}
                finishedId="finished-checklists"
                finishedOpen={sawOpen}
                empty={
                  liveServices.length > 0
                    ? `You have no role on the rota for ${liveServices.length === 1 ? 'the service' : 'the services'} coming up (${[
                        ...new Set(liveServices.map((s) => formatServiceDay(s.date))),
                      ].join(', ')}). Your team head assigns roles under Team Rota.`
                    : 'Nothing left to prepare for. What was ticked is under Finished services.'
                }
                render={(list, finished) => (
                  <div className="flex flex-col gap-10">{renderDays(list, finished)}</div>
                )}
              />
            )}
          </>
        )}
      </QueryState>
    </div>
  )
}

/** "before and after the service", for the parts one press would tick. */
function partWords(parts: ChecklistPhase[]): string {
  const words = PHASES.filter((p) => parts.includes(p.value)).map((p) => ({ pre: 'before', during: 'during', post: 'after' })[p.value])
  return `${words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : words[0]} the service`
}

/**
 * The service's roles in bands: your own first, then a team at a time, in
 * the order they were sorted. Each team's band carries its name, so a page
 * of eleven rows reads as four teams rather than one long list.
 */
function bandsOf<T extends { assignment: RotaAssignment; rank: number }>(roles: T[]) {
  const bands: { key: string; label: string; color: string | null; showHeading: boolean; roles: T[] }[] = []
  for (const r of roles) {
    const mine = r.rank === 0
    const key = mine ? 'mine' : `team:${r.assignment.department_id}`
    const last = bands[bands.length - 1]
    if (last && last.key === key) {
      last.roles.push(r)
      continue
    }
    bands.push({
      key,
      label: mine ? 'Yours' : (r.assignment.department?.name ?? 'A team'),
      color: mine ? null : (r.assignment.department?.color ?? null),
      showHeading: true,
      roles: [r],
    })
  }
  // Only yours, and nothing else: no heading to tell it apart from.
  if (bands.length === 1 && bands[0].key === 'mine') bands[0].showHeading = false
  return bands
}
