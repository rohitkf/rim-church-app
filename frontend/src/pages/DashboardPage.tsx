import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { supabase } from '../lib/supabaseClient'
import { DashboardReminders } from '../components/ReminderBanner'
import { useAuth } from '../auth/AuthContext'
import { usePermissions } from '../lib/usePermissions'
import { QueryState } from '../components/QueryState'
import { notRead } from '../lib/notRead'
import { Chevron, Fold } from '../components/Collapsible'
import { SegmentedProgressBar } from '../components/ChecklistStatus'
import {
  fetchAvailabilityFor,
  fetchDepartments,
  fetchMembersForDepartments,
  fetchRoleChecklistItems,
  fetchRotaAssignments,
  fetchRotaProgress,
  fetchServices,
} from '../lib/queries'
import { useOwnMemberships } from '../lib/useOwnMemberships'
import { countedWords, serviceReadiness } from '../lib/readiness'
import { StatusChip } from '../components/SectionPanel'
import {
  ActionButton,
  Eyebrow,
  PageHeader,
  Pill,
  StackedBar,
  Statistic,
  Tile,
} from '../components/Surface'
import { MyCallTimes } from '../components/MyCallTimes'
import { MySessionsCard } from '../components/MySessionsCard'
import { ServiceCountdown } from '../components/ServiceCountdown'
import { ReadinessDonut, ReadinessLegend } from '../components/ReadinessDonut'
import { ActivityFeed } from '../components/ActivityFeed'
import { FinishedServices } from '../components/FinishedServices'
import { useMyTeams } from '../lib/useMyTeams'
import { availabilitySummary } from '../lib/availabilitySummary'
import { AvailabilityBar } from '../components/AvailabilityBar'
import { combineTurnout, turnoutFrom } from '../lib/turnout'
import { TeamTurnoutRow } from '../components/TeamTurnoutRow'
import { availabilityLink } from '../lib/availabilityLink'
import { formatServiceDay, shiftSundayIso, shortServiceDay } from '../lib/sunday'
import { serviceStanding, type ServiceStanding } from '../lib/serviceState'
import {
  inStartOrder,
  nextServiceDayAfter,
  opensByChoice,
  servicesOnNextDays,
  upcomingServices,
  withNextDayOnceOver,
} from '../lib/upcomingServices'
import { eventsOnDay, fetchEvents } from '../lib/churchEvents'
import { TodayEvents } from '../components/TodayEvents'
import { WeatherCard } from '../components/WeatherCard'
import { CelebrationsPanel } from '../components/CelebrationsPanel'
import { FoldGrid } from '../components/DashboardFold'
import { ServiceLinkPill } from '../components/ServiceLinkControl'
import { OnMyWayCard } from '../components/OnMyWayCard'
import { WhereAmIDot } from '../components/WhereAmIDot'
import { FloatingServiceTitle } from '../components/FloatingServiceTitle'
import { useDisplay } from '../lib/appSettings'
import { usePageAccess } from '../lib/usePageAccess'
import { DateField } from '../components/DateTimeFields'
import { turnoutRing } from '../lib/teamTurnout'
import { useEndedToday, useServiceDay } from '../lib/useServiceDay'
import { formatTime } from '../lib/time'
import { greeting } from '../lib/greeting'
import { memberStanding, memberStandingLabel } from '../lib/memberStanding'
import type { RoleType, UserRole } from '../auth/types'
import { READINESS_KEY, fetchTeamReadiness } from '../lib/teamReadiness'
import { TeamReadinessPanel } from '../components/TeamReadinessPanel'
import { SessionGlimpse } from '../components/SessionGlimpse'
import { dashboardSections } from '../lib/dashboardSections'
import { sessionAssigneeSchema } from '../lib/types'
import { callTimeRowSchema, type CallTimeRow } from '../lib/callTimes'
import { checklistWindow } from '../lib/checklistWindow'
import { ROLE_NAME } from '../lib/roleNames'
import { serviceTeams } from '../lib/teamKind'


const roleChipTone: Record<RoleType, 'solid' | 'blue' | 'green' | 'indigo'> = {
  admin: 'solid',
  department_head: 'blue',
  assisting_head: 'blue',
  service_flow_coordinator: 'green',
  overwatch: 'solid',
  pastor: 'indigo',
}

/** A session as the Dashboard reads it: enough for the service's clock, and who is on it. */
const dashboardSessionSchema = z.object({
  id: z.string(),
  service_id: z.string(),
  order_index: z.number().nullable().optional(),
  session_name: z.string(),
  start_time: z.string(),
  duration_minutes: z.number().nullable(),
  added_minutes: z.number().nullable().optional(),
  skipped_at: z.string().nullable().optional(),
  held_at: z.string().nullable().optional(),
  note: z.string().nullable().optional(),
  assignees: z.array(sessionAssigneeSchema).optional(),
})
type DashboardSession = z.infer<typeof dashboardSessionSchema>

/** How far off a service is, in the words a person would use. */
function untilLabel(date: string, from = new Date()): string {
  const start = new Date(`${date}T00:00:00`)
  const midnight = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  const days = Math.round((start.getTime() - midnight.getTime()) / 86_400_000)
  if (days < 0) return days === -1 ? 'Yesterday' : `${Math.abs(days)} days ago`
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days < 7) return `In ${days} days`
  const weeks = Math.round(days / 7)
  return weeks === 1 ? 'In a week' : `In ${weeks} weeks`
}

/**
 * What the team rings mean.
 *
 * Four states, and the difference between two of them is the whole point:
 * grey is "the doors haven't opened", red is "nobody is coming". They look
 * identical as an empty ring, so only the key tells them apart.
 */
function TurnoutLegend({ className = '' }: { className?: string }) {
  const entries = [
    { label: 'All who said yes are in', color: 'var(--color-accent-green)' },
    { label: 'Some still missing', color: 'var(--color-accent-orange)' },
    { label: 'Nobody available', color: 'var(--color-accent-red)' },
    // Grey is the figure that has not happened yet: what the team said it
    // would do, rather than what it did.
    { label: 'Expected, not yet counted', color: 'var(--color-status-pending, var(--color-on-surface-faint))' },
  ]

  return (
    <ul className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 ${className}`}>
      {/* The ring carries two arcs now, and which is which is not a thing
          a ring can say for itself. */}
      <li className="w-full text-label-md text-on-surface-faint">
        The faint arc is what the team expects; the solid one is who has turned up.
      </li>
      {entries.map((entry) => (
        <li
          key={entry.label}
          className="flex items-center gap-1.5 text-label-md text-on-surface-variant"
        >
          <span
            aria-hidden="true"
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ background: entry.color }}
          />
          {entry.label}
        </li>
      ))}
    </ul>
  )
}

const roleLabel: Record<RoleType, string> = {
  admin: ROLE_NAME.admin,
  department_head: ROLE_NAME.head,
  assisting_head: ROLE_NAME.assistant,
  service_flow_coordinator: ROLE_NAME.serviceFlow,
  overwatch: ROLE_NAME.overwatch,
  pastor: ROLE_NAME.pastor,
}

/** Each role once, and of a team's Head which teams: somebody who leads two had "Team Head" twice, and no word of which. */
function RoleChips({ roles, teams }: { roles: UserRole[]; teams: { id: string; name: string }[] }) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      {[...new Set(roles.map((r) => r.role_type))].map((type) => {
        const of = teams.filter((t) => roles.some((r) => r.role_type === type && r.department_id === t.id)).map((t) => t.name)
        return (
          <Pill key={type} tone={roleChipTone[type]} className="max-w-full whitespace-normal">
            {roleLabel[type]}
            {of.length > 0 && ` · ${of.length > 2 ? `${of.length} teams` : of.join(', ')}`}
          </Pill>
        )
      })}
    </span>
  )
}

export function DashboardPage() {
  const { profile, roles, isAdmin, isSuperAdmin, seesAllTeams, ledDepartmentIds } = useAuth()
  const { can } = usePermissions()
  const mayAddService = can('svc.manage')
  // Whether this page has teams to report on at all — see useMyTeams.
  const { onATeam, settled } = useMyTeams()
  const { canOpen } = usePageAccess()
  // What the church has chosen this page shows (Settings › Page by Page › Dashboard).
  const display = useDisplay()
  const show = display.dashboard.show
  const counted = display.dashboard.counts
  const countedPart = countedWords(counted)
  const serviceDaysAhead = display.dashboard.serviceDays

  // Today is what the page is anchored to: what is on, and what is still
  // coming. Admins alone can step off it to a particular day, which is how
  // a service that has already happened gets looked at again.
  // The service's day: a service running past midnight is still today's until it is over (lib/useServiceDay).
  const today = useServiceDay()
  // A service dated yesterday that ended today: one of today's finished services (lib/useServiceDay).
  const endedToday = useEndedToday()
  const [adminDate, setAdminDate] = useState<string | null>(null)
  const focusDate = adminDate ?? today

  const servicesQuery = useQuery({ queryKey: ['services'], queryFn: fetchServices })
  const departmentsQuery = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments })
  // The diary, for the one part of it that is today. Same query key as the
  // Events page, so the two share a cache and a realtime invalidation.
  const eventsQuery = useQuery({ queryKey: ['church-events'], queryFn: fetchEvents })

  // Every distinct day that has services, so the steppers can land on
  // one that has something on it.
  const serviceDates = useMemo(
    () => [...new Set((servicesQuery.data ?? []).map((s) => s.date))].sort(),
    [servicesQuery.data],
  )

  // Step to the neighbouring service day rather than a fixed week, so
  // Previous/Next always lands on something worth looking at.
  function stepDay(delta: 1 | -1) {
    const ahead = delta === 1
    const candidates = ahead
      ? serviceDates.filter((d) => d > focusDate)
      : serviceDates.filter((d) => d < focusDate).reverse()
    setAdminDate(candidates[0] ?? shiftSundayIso(focusDate, delta))
  }

  // Two lists, one page: the day an Admin stepped to, or the next day with
  // services on it. The second is the normal one — just what is coming up,
  // not the fortnight after it; Previous/Next reach any other day.
  const dayServices = useMemo(
    () => (servicesQuery.data ?? []).filter((s) => s.date === focusDate),
    [servicesQuery.data, focusDate],
  )
  const listedServices = useMemo(
    () => {
      if (adminDate) return dayServices
      const all = servicesQuery.data ?? []
      // What ended today though it is dated yesterday goes with them, to be filed under Finished services below.
      const withEnded = (listed: typeof all) => [...listed, ...all.filter((s) => endedToday.includes(s.id) && !listed.some((l) => l.id === s.id))]
      // More than one service day, when the church asked for it: each one
      // listed with its own countdown.
      if (serviceDaysAhead > 1) return withEnded(servicesOnNextDays(all, today, serviceDaysAhead))
      const upcoming = upcomingServices(all, today)
      // Next service day too, when the nearest is today — shown only once
      // today is over (withNextDayOnceOver, below), but fetched now so its
      // countdown is ready the moment it is.
      return withEnded(
        upcoming.some((s) => s.date === today)
          ? [...upcoming, ...nextServiceDayAfter(all, today)]
          : upcoming,
      )
    },
    [adminDate, dayServices, servicesQuery.data, today, serviceDaysAhead, endedToday],
  )
  const listedIds = useMemo(() => listedServices.map((s) => s.id), [listedServices])

  // The running orders themselves, not just their starts: a session's
  // length is what says when a service ends, and therefore whether it is
  // still on, still to come, or over. Fetched for every service in the
  // list, open or shut, because a shut row still carries a countdown.
  const startsQuery = useQuery({
    queryKey: ['dashboard-service-starts', listedIds],
    queryFn: async () => {
      // The whole of what the running order's clock reads (lib/serviceClock),
      // and who is on each session: the card's glimpse of what is on now
      // says the same as the Service Planner and the Countdown page.
      const { data, error } = await supabase
        .from('service_sessions')
        .select(
          'id, service_id, order_index, session_name, start_time, duration_minutes, added_minutes, skipped_at, held_at, note, assignees:service_session_assignees(id, user_id, guest_id, order_index, is_substitute, is_translator, profile:profiles(id, first_name, last_name), guest:guests(id, name, title, note))',
        )
        .in('service_id', listedIds)
        .order('start_time')
      if (error) throw error
      return z.array(dashboardSessionSchema).parse(data)
    },
    enabled: listedIds.length > 0,
  })
  const sessionsByService = useMemo(() => {
    const map = new Map<string, DashboardSession[]>()
    for (const row of startsQuery.data ?? []) {
      map.set(row.service_id, [...(map.get(row.service_id) ?? []), row])
    }
    return map
  }, [startsQuery.data])
  const startsAt = useMemo(() => {
    const first = new Map<string, string>()
    for (const row of startsQuery.data ?? []) {
      if (!first.has(row.service_id)) first.set(row.service_id, row.start_time)
    }
    return first
  }, [startsQuery.data])

  // Re-read the clock on a timer: a service crossing its own end time has
  // to move on its own, without anyone reloading.
  const [clock, setClock] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setClock(Date.now()), 30_000)
    return () => window.clearInterval(id)
  }, [])

  // What is on today: until it ends, and not after (the Owner, of a prayer night that ran to one in
  // the morning and was still "On today" that afternoon). Said to the minute, so the list is worked
  // out again when the minute changes and not at every tick.
  const hourMinute = new Date(clock).toTimeString().slice(0, 5)
  const eventsToday = useMemo(
    () => eventsOnDay(eventsQuery.data ?? [], today, hourMinute),
    [eventsQuery.data, today, hourMinute],
  )

  const standingOf = useMemo(() => {
    const cache = new Map<string, ServiceStanding>()
    return (serviceId: string) => {
      const hit = cache.get(serviceId)
      if (hit) return hit
      // End service, when it was pressed, ends it here too — not only on
      // the planner.
      const row = (servicesQuery.data ?? []).find((s) => s.id === serviceId)
      const endedAt = row?.ended_at
      // A session marked not started, or the service marked not ended
      // (0292), holds it open past its planned end: the one rule.
      const standing = serviceStanding(sessionsByService.get(serviceId) ?? [], clock, endedAt, row?.end_held_at)
      cache.set(serviceId, standing)
      return standing
    }
  }, [sessionsByService, clock, servicesQuery.data])

  // In the order they happen, which on a day with two services is a fact
  // about the running order rather than about the names.
  const services = useMemo(
    () =>
      inStartOrder(
        adminDate || serviceDaysAhead > 1
          ? listedServices
          : withNextDayOnceOver(listedServices, today, (s) => standingOf(s.id).state === 'done'),
        (s) => startsAt.get(s.id) ?? null,
      ),
    [listedServices, startsAt, adminDate, today, standingOf, serviceDaysAhead],
  )

  const aheadCount = services.filter((s) => standingOf(s.id).state !== 'done').length

  /*
   * What is unfolded, and what is merely listed.
   *
   * Every service is a line with a countdown on it; the rings, the bars and
   * the feed are behind that line. They open by themselves on the day —
   * the one morning the detail is worth the room — and by touch on any
   * other. A finished service stays shut whatever day it is: it is a
   * record, and a record that unfolds itself pushes the service still to
   * come off the screen.
   */
  const [openOverrides, setOpenOverrides] = useState<Record<string, boolean>>({})
  const isOpen = (service: { id: string; date: string }) =>
    openOverrides[service.id] ??
    opensByChoice(display.dashboard.openNext, service.date, focusDate, standingOf(service.id).state)
  const toggleService = (service: { id: string; date: string }) =>
    setOpenOverrides((open) => ({ ...open, [service.id]: !isOpen(service) }))

  // Everything heavy hangs off this: a service nobody has opened costs one
  // row and no queries at all.
  const openIds = services.filter(isOpen).map((s) => s.id)

  // Checklist readiness comes from the rota: whoever it puts on the service
  // owes the checklist of the role they were given, and every item passes
  // through member -> head -> coordinator. Same source as the Checklists page.
  const rotaQuery = useQuery({
    queryKey: ['dashboard-rota', openIds],
    queryFn: () => fetchRotaAssignments(openIds),
    enabled: openIds.length > 0,
  })
  const rota = useMemo(() => rotaQuery.data ?? [], [rotaQuery.data])

  // Each serving team's ready light (0110), turned on the Checklists page.
  const teamReadinessQuery = useQuery({
    queryKey: [...READINESS_KEY, openIds],
    queryFn: () => fetchTeamReadiness(openIds),
    enabled: openIds.length > 0,
  })

  // Each team's call time on the days of the open services: a team's light
  // may be turned from its call time on (0122), the same window as its
  // checklist. The Checklists page's query, by the same key.
  const openDates = useMemo(
    () => [...new Set(services.filter((s) => openIds.includes(s.id)).map((s) => s.date))].sort(),
    [services, openIds],
  )
  const callTimesQuery = useQuery({
    queryKey: ['call-times', openDates],
    queryFn: async (): Promise<CallTimeRow[]> => {
      const { data, error: err } = await supabase
        .from('department_call_times')
        .select('department_id, on_date, call_time')
        .in('on_date', openDates)
      if (err) throw err
      return callTimeRowSchema.array().parse(data)
    },
    enabled: openDates.length > 0,
  })

  const rotaDeptIds = useMemo(() => [...new Set(rota.map((a) => a.department_id))], [rota])
  const roleItemsQuery = useQuery({
    queryKey: ['role-checklist-items', rotaDeptIds],
    queryFn: () => fetchRoleChecklistItems(rotaDeptIds),
    enabled: rotaDeptIds.length > 0,
  })
  const assignmentIds = useMemo(() => rota.map((a) => a.id), [rota])
  const progressQuery = useQuery({
    queryKey: ['rota-progress', assignmentIds],
    queryFn: () => fetchRotaProgress(assignmentIds),
    enabled: assignmentIds.length > 0,
  })


  // Availability: who has said they can serve. RLS narrows both the
  // answers and the rosters to teams the viewer may see, so a team member
  // sees their own teams here and an Admin sees all of them.
  // Memberships, not just their ids: whether someone is core or a guest
  // is what the header calls them when they hold no role.
  const { memberships: ownMemberships } = useOwnMemberships()
  const personStanding = memberStanding(roles.length > 0, ownMemberships)

  // A head sees their own team's stats; a member sees the teams they're
  // on. Admins see everything.
  const visibleDepartments = useMemo(() => {
    // Who can serve is asked of the teams that serve (0421).
    const all = serviceTeams(departmentsQuery.data ?? [])
    if (seesAllTeams) return all
    const mine = new Set([...ownMemberships.map((m) => m.department_id), ...ledDepartmentIds])
    return all.filter((d) => mine.has(d.id))
  }, [departmentsQuery.data, ownMemberships, ledDepartmentIds, seesAllTeams])

  const allDeptIds = useMemo(() => visibleDepartments.map((d) => d.id), [visibleDepartments])
  const availabilityQuery = useQuery({
    queryKey: ['availability', 'dashboard', openIds],
    queryFn: () => fetchAvailabilityFor(openIds),
    enabled: openIds.length > 0,
  })
  const rostersQuery = useQuery({
    queryKey: ['dashboard-rosters', allDeptIds],
    queryFn: () => fetchMembersForDepartments(allDeptIds),
    enabled: allDeptIds.length > 0,
  })
  const coreByDept = useMemo(() => {
    const map = new Map<string, string[]>()
    for (const m of rostersQuery.data ?? []) {
      if (m.member_type !== 'core') continue
      map.set(m.department_id, [...(map.get(m.department_id) ?? []), m.user_id])
    }
    return map
  }, [rostersQuery.data])

  const departmentName = (id: string) =>
    departmentsQuery.data?.find((d) => d.id === id)?.name ?? 'Unknown department'

  const isLoading = notRead(servicesQuery, departmentsQuery)
  const error = servicesQuery.error || departmentsQuery.error

  return (
    <div>
      <PageHeader
        // The dot over the greeting says whether this phone is at church
        // (0195); it was a "live" dot with nothing to say.
        status={<WhereAmIDot />}
        context={
          adminDate
            ? `${formatServiceDay(adminDate)} · ${
                dayServices.length === 1 ? '1 service' : `${dayServices.length} services`
              }`
            : `${formatServiceDay(today)} · ${
                // Ahead means not over: two finished this morning are not "ahead".
                aheadCount === 1 ? '1 service ahead' : `${aheadCount} services ahead`
              }`
        }
        title={`${greeting(new Date(clock))}${profile ? `, ${profile.first_name}` : ''}.`}
        tabTitle="Dashboard"
        description={
          roles.length > 0 ? (
            <RoleChips roles={roles} teams={departmentsQuery.data ?? []} />
          ) : personStanding ? (
            <span className="flex flex-wrap items-center gap-2">
              <Pill tone="neutral">{memberStandingLabel[personStanding]}</Pill>
            </span>
          ) : (
            'Everything for the day, in one place.'
          )
        }
        action={
          isAdmin && (
            <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:flex sm:flex-wrap">
              {/* A date input is as wide as the locale's format makes it,
                  which on a phone leaves no room for a word on either
                  side — so the steppers keep their arrows and drop their
                  labels, and the input takes whatever is left. “What’s coming”
                  goes under them there: beside them it cut the date short. */}
              <ActionButton
                tone="quiet"
                size="sm"
                onClick={() => stepDay(-1)}
                aria-label="Previous day"
              >
                &lsaquo;<span className="hidden sm:inline">&nbsp;Previous</span>
              </ActionButton>
              <DateField
                value={focusDate}
                onChange={(d) => d && setAdminDate(d)}
                label="Service day"
                aria-label="Service day"
                className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-full bg-raised-strong px-3.5 py-1.5 font-mono text-label-md text-on-surface hairline-strong sm:flex-none"
              />
              <ActionButton tone="quiet" size="sm" onClick={() => stepDay(1)} aria-label="Next day">
                <span className="hidden sm:inline">Next&nbsp;</span>&rsaquo;
              </ActionButton>
              {adminDate && (
                <ActionButton tone="ghost" size="sm" className="col-span-3 justify-self-start max-sm:-ml-3.5" onClick={() => setAdminDate(null)}>
                  What&rsquo;s coming
                </ActionButton>
              )}
            </div>
          )
        }
      />
      {/*
        Everything about this person before the services, folded into small
        tiles that open on a tap (the Owner, 13 December 2026: "a lot of
        information in the dashboard before we reach the service
        information ... small cards or something which expand on
        clicking"). Each says what it holds in a line; one that needs you
        now opens by itself (components/DashboardFold). In order: the
        sessions you are on (0339), your call time, who on your team is
        here and Clock in (0337, 0192), what is on today,
        birthdays and anniversaries where the church put them above, and
        the weather where they are (0415).
        A card with nothing to say is not there at all.
        What is waiting on you (0178, 0422, 0455) is above them, under the
        page each thing belongs to, open until somebody shuts it to its red
        bar (the Owner, 28 December 2026). Requests to be clocked in and
        family requests are in it, answered there.
      */}
      <DashboardReminders className="mb-6" />
      <FoldGrid className="mb-6">
        <MySessionsCard />
        <MyCallTimes />
        <OnMyWayCard />
        {show.todayEvents && <TodayEvents events={eventsToday} />}
        {display.celebrations.show && display.celebrations.place === 'above' && <CelebrationsPanel settings={display.celebrations} />}
        {show.weather && <WeatherCard clock={clock} />}
      </FoldGrid>

      <QueryState isLoading={isLoading} error={error}>
        {services.length === 0 ? (
          <p className="mt-8 text-body-sm text-on-surface-variant">
            {adminDate ? 'No services scheduled for this day.' : 'Nothing scheduled yet.'}{' '}
            {mayAddService && (
              <>
                Add one from the{' '}
                <Link to="/service-planner?new=1" className="text-accent-blue-soft">
                  Service Planner
                </Link>
                .
              </>
            )}
          </p>
        ) : (
          <div className="mt-7 flex flex-col gap-5">
            {/* One heading for a day an Admin has stepped to. Otherwise
                the headings are said per section, below: a service that is
                on now is not "upcoming". */}
            {adminDate && <Eyebrow className="block">Services that day</Eyebrow>}
            {(() => {
              /*
               * Still to come first, most imminent at the top; whatever has
               * finished goes to the foot of the page, shut, under
               * Finished — the same section the planner, the rota and the
               * checklists use. A service that finished this morning used
               * to keep its place in the day, above the one still coming.
               */
              const renderService = (service: (typeof services)[number]) => {
              const standing = standingOf(service.id)
              const done = standing.state === 'done'
              const open = isOpen(service)
              const startTime = startsAt.get(service.id) ?? null
              // Of everything listed, the one actually coming next — which
              // is not always the first row, since a service that finished
              // this morning keeps its place in the day.
              const isNextUp =
                services.find((other) => standingOf(other.id).state !== 'done')?.id === service.id
              // The next service after this one, later the same day.
              const laterToday = services
                .filter((other) => other.date === service.date)
                .map((other) => ({ service: other, ...standingOf(other.id) }))
                .filter(
                  (other) =>
                    other.service.id !== service.id &&
                    other.state !== 'done' &&
                    other.from !== null &&
                    (standing.from === null || other.from > standing.from),
                )
                .sort((a, b) => (a.from ?? 0) - (b.from ?? 0))[0]
              // The running order as it is drawn, for the glimpse of what is on.
              const runningOrder = [...(sessionsByService.get(service.id) ?? [])].sort(
                (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0),
              )
              const { overall: readiness, byDepartment: readinessByDept } = serviceReadiness({
                assignments: rota.filter((a) => a.service_id === service.id),
                roleItems: roleItemsQuery.data ?? [],
                progress: progressQuery.data ?? [],
                counted,
              })

              // Availability for this service, per team, plus the whole-
              // roster total across every team the viewer can see.
              const serviceAvailability = (availabilityQuery.data ?? []).filter(
                (a) => a.service_id === service.id,
              )
              const availabilityTeams = visibleDepartments
                .filter((d) => (coreByDept.get(d.id) ?? []).length > 0)
                .map((d) => {
                  const deptAnswers = serviceAvailability.filter((a) => a.department_id === d.id)
                  return {
                    dept: d,
                    summary: availabilitySummary(coreByDept.get(d.id) ?? [], deptAnswers),
                    turnout: turnoutFrom(coreByDept.get(d.id) ?? [], deptAnswers),
                  }
                })
              const serviceTurnout = combineTurnout(availabilityTeams.map((t) => t.turnout))
              const overallAvailability = availabilityTeams.reduce(
                (acc, t) => ({
                  total: acc.total + t.summary.total,
                  available: acc.available + t.summary.available,
                  tentative: acc.tentative + t.summary.tentative,
                  unavailable: acc.unavailable + t.summary.unavailable,
                  noAnswer: acc.noAnswer + t.summary.noAnswer,
                  pct: 0,
                }),
                { total: 0, available: 0, tentative: 0, unavailable: 0, noAnswer: 0, pct: 0 },
              )
              overallAvailability.pct =
                overallAvailability.total > 0
                  ? Math.round((overallAvailability.available / overallAvailability.total) * 100)
                  : 0

              const teamsNeedingAnswers = availabilityTeams.filter((t) => t.summary.noAnswer > 0)

              return (
                /*
                 * The design's rhythm: 7/5, then 5/7. Alternating the wide
                 * tile keeps a long day from reading as two stacked columns,
                 * and every tile is the same object — only its span changes.
                 */
                <div key={service.id} className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  {/*
                   * The line, and everything a week can be planned around
                   * without opening it: which service, which day, what time
                   * and how long to go. On a Tuesday it is the whole of the
                   * dashboard; on the morning itself it opens by itself.
                   */}
                  <Tile
                    tone={standing.state === 'running' ? 'accent' : done ? 'success' : 'plain'}
                    padded={false}
                    className="lg:col-span-12"
                  >
                    <button
                      type="button"
                      onClick={() => toggleService(service)}
                      aria-expanded={open}
                      aria-controls={`dashboard-service-${service.id}`}
                      className="flex w-full items-start gap-4 p-5 text-left sm:p-6"
                    >
                      <span className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <span className="text-headline-md">{service.service_type}</span>
                          {standing.state === 'running' ? (
                            <span className="font-mono text-label-sm text-accent-blue-soft">
                              On now
                            </span>
                          ) : done ? (
                            <span className="font-mono text-label-sm text-accent-green-soft">
                              Finished
                            </span>
                          ) : null}
                        </span>
                        {/* Day, hour and how long to go, on one wrapping
                            run. The clock sat out on the right until a
                            phone wrapped the row and left the chevron
                            stranded on a line of its own, reading as a
                            stray character. Kept with the words it belongs
                            to, it wraps like words do. */}
                        <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono text-label-sm text-on-surface-faint">
                          <span>{formatServiceDay(service.date)}</span>
                          {startTime && <span>{formatTime(startTime)}</span>}
                          {done && standing.to !== null && (
                            <span>ended {formatTime(new Date(standing.to).toISOString())}</span>
                          )}
                          {/* Opened, the hero below carries the clock, and
                              the same countdown twice on one card reads as
                              two different numbers until you check. */}
                          {!open && standing.state === 'running' && (
                            <SessionGlimpse
                              variant="line"
                              sessions={runningOrder}
                              endedAt={service.ended_at}
                              endHeld={!!service.end_held_at}
                            />
                          )}
                          {!open && !done && standing.state !== 'running' && (
                            <ServiceCountdown
                              startsAt={startTime}
                              fallback={<span className="text-on-surface">{untilLabel(service.date, new Date(clock))}</span>}
                            />
                          )}
                        </span>
                      </span>
                      <span className="shrink-0 pt-1">
                        <Chevron open={open} />
                      </span>
                    </button>
                  </Tile>

                  {open && (
                  <div id={`dashboard-service-${service.id}`} className="lg:col-span-12">
                  {/* Which service this is, once its own row has scrolled away. */}
                  <FloatingServiceTitle
                    title={service.service_type}
                    detail={[shortServiceDay(service.date), startTime ? formatTime(startTime) : null].filter(Boolean).join(' · ')}
                  />
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  {/* The one thing that is true right now. */}
                  <Tile
                    tone={standing.state === 'done' ? 'success' : 'accent'}
                    className="flex flex-col justify-between lg:col-span-7"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        {/* When it is, not just that it is next. The
                            countdown underneath says how long; a date and a
                            time say what to put in a diary. */}
                        {/* The row above already gave the name, the day and
                            the hour, so this says only which service of the
                            week it is — repeating the date here wrapped it
                            onto two lines of a phone to say nothing new. */}
                        <Eyebrow>
                          {standing.state === 'running'
                            ? 'Current service'
                            : standing.state === 'done'
                              ? 'Finished'
                              : isNextUp
                                ? 'Next service'
                                : 'Later service'}
                        </Eyebrow>
                        <p className="mt-2.5 text-body-md text-on-surface-variant">
                          {availabilityTeams.length}{' '}
                          {availabilityTeams.length === 1 ? 'team' : 'teams'} on duty
                        </p>
                        {/* One service being on doesn't mean the day is
                            done: when there is another later, say when,
                            small, so it informs without competing. */}
                        {standing.state === 'running' && laterToday && (
                          <p className="mt-2 font-mono text-label-sm text-on-surface-faint">
                            Next: {laterToday.service.service_type}
                            {laterToday.from !== null && ` · ${formatTime(new Date(laterToday.from).toISOString())}`}
                          </p>
                        )}
                      </div>
                      {readiness.total > 0 && standing.state !== 'done' && (
                        <StatusChip
                          tone={
                            readiness.pct === 100 ? 'good' : (readiness.pct ?? 0) >= 50 ? 'warn' : 'bad'
                          }
                        >
                          {readiness.pct === 100
                            ? 'Ready'
                            : (readiness.pct ?? 0) >= 50
                              ? 'On track'
                              : 'Behind'}
                        </StatusChip>
                      )}
                    </div>

                    <div className="mt-8">
                      {/* A countdown is only the right answer while there
                          is something to count down to. Once the doors are
                          open the number that matters is when it ends, and
                          once it's over, that it is. */}
                      {standing.state === 'running' ? (
                        <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
                          <span className="text-headline-xl text-accent-blue-soft">On now</span>
                          {standing.to !== null && (
                            <span className="pb-1.5 font-mono text-eyebrow text-on-surface-faint">
                              until {formatTime(new Date(standing.to).toISOString())}
                            </span>
                          )}
                        </div>
                      ) : standing.state === 'done' ? (
                        <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
                          {/* Green, not grey: done is an outcome, and it is
                              the colour a signed-off checklist and a
                              finished session already wear. */}
                          <span className="text-headline-xl text-accent-green-soft">Finished</span>
                          {standing.to !== null && (
                            <span className="pb-1.5 font-mono text-eyebrow text-on-surface-faint">
                              ended {formatTime(new Date(standing.to).toISOString())}
                            </span>
                          )}
                        </div>
                      ) : (
                        <ServiceCountdown
                          startsAt={startTime}
                          variant="hero"
                          fallback={
                            <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
                              <span className="text-headline-xl">{untilLabel(service.date)}</span>
                              <span className="pb-1.5 font-mono text-eyebrow text-on-surface-faint">
                                {formatServiceDay(service.date)}
                              </span>
                            </div>
                          }
                        />
                      )}
                      {/* What is on this minute: the session, who is taking
                          it, and its time left or its overrun. */}
                      {standing.state === 'running' && (
                        <SessionGlimpse
                          className="mt-5"
                          sessions={runningOrder}
                          endedAt={service.ended_at}
                          endHeld={!!service.end_held_at}
                        />
                      )}
                      <div className="mt-5 flex flex-wrap gap-2.5">
                        <Link
                          to={`/service-planner/${service.id}`}
                          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-body-sm font-semibold text-on-primary transition-transform duration-300 ease-[var(--ease-glide)] active:scale-[0.97] active:duration-[80ms]"
                        >
                          Open running order
                          <span aria-hidden="true">&rarr;</span>
                        </Link>
                        <ServiceLinkPill service={service} tone="strong" />
                        {overallAvailability.noAnswer > 0 && (
                          <Link
                            to="/availability"
                            className="inline-flex items-center rounded-full bg-raised-strong px-5 py-3 text-body-sm font-medium text-on-surface hairline-strong transition-transform duration-300 ease-[var(--ease-glide)] active:scale-[0.97] active:duration-[80ms]"
                          >
                            {overallAvailability.noAnswer} still to answer
                          </Link>
                        )}
                      </div>
                    </div>

                    {/* Is every team ready to start? The Checklists page's
                        own panel, here where the day is watched from: a
                        light for each team the rota has put on, the switch
                        for whoever may turn it, and how far the team is
                        through its checklist. Somebody not on a team yet
                        gets the countdown and the way in, and this arrives
                        with their first team. */}
                    {onATeam && show.teamsReady && (
                      <div className="mt-6 border-t border-outline-variant pt-5 empty:hidden">
                        <TeamReadinessPanel
                          embedded
                          serviceId={service.id}
                          finished={standing.state === 'done'}
                          assignments={rota}
                          departments={departmentsQuery.data ?? []}
                          rows={teamReadinessQuery.data ?? []}
                          progress={readinessByDept}
                          progressOf={countedPart}
                          windowFor={(departmentId) =>
                            checklistWindow({
                              serviceDate: service.date,
                              departmentId,
                              callTimes: callTimesQuery.data ?? [],
                              now: clock,
                              // Before the call time the lights are the Owner's alone (0374).
                              alwaysOpen: isSuperAdmin,
                            })
                          }
                          action={
                            <Link to="/checklists" className="text-label-md text-accent-blue-soft">
                              Checklists <span aria-hidden="true">&rarr;</span>
                            </Link>
                          }
                        />
                      </div>
                    )}
                  </Tile>

                  {/*
                    Everything below the clock is somebody's team: how
                    ready they are, who is missing, what they have just
                    ticked. To a person who has signed up and not been put
                    on a team yet it is a wall of other people's
                    arrangements, so they get the countdown and the way in,
                    and the rest arrives with their first team.
                  */}
                  {onATeam && (
                    <>
                  {show.readiness && (
                  <>
                  {/* Readiness, as the one big ring the screen is allowed. */}
                  <Tile className="lg:col-span-6">
                    <div className="flex items-baseline justify-between gap-4">
                      <Eyebrow>Service readiness</Eyebrow>
                      <span className="font-mono text-label-sm text-on-surface-faint">
                        {readiness.coordinatorVerified}/{readiness.total} signed off
                        {countedPart && ` · ${countedPart}`}
                      </span>
                    </div>
                    {readiness.total === 0 ? (
                      <p className="mt-5 text-body-sm text-on-surface-variant">
                        Nothing to check yet — readiness appears once the Team Rota puts people on
                        roles that have a checklist{countedPart && ` for ${countedPart}`}.
                      </p>
                    ) : (
                      <>
                        <div className="mt-4 flex flex-wrap items-center gap-6">
                          <ReadinessDonut readiness={readiness} variant="hero" size={156} />
                          <ul className="flex min-w-[9rem] flex-1 flex-col gap-3.5 text-body-sm">
                            {[
                              {
                                label: 'Signed off',
                                n: readiness.coordinatorVerified,
                                c: 'bg-status-coordinator',
                              },
                              { label: 'Head verified', n: readiness.headVerified, c: 'bg-status-head' },
                              { label: 'Checked', n: readiness.memberComplete, c: 'bg-status-member' },
                              {
                                label: 'Not started',
                                n:
                                  readiness.total -
                                  readiness.coordinatorVerified -
                                  readiness.headVerified -
                                  readiness.memberComplete,
                                c: 'bg-status-pending',
                              },
                            ].map((row) => (
                              <li key={row.label} className="flex items-center gap-2.5">
                                <span
                                  aria-hidden="true"
                                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${row.c}`}
                                />
                                {row.label}
                                <span className="ml-auto font-mono text-label-sm text-on-surface-faint">
                                  {row.n}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* The ring says how ready; the bar says ready in what
                            way. The same 62% is a very different Sunday when
                            it is all member-checked and nothing signed off,
                            so the straight line stays alongside the circle. */}
                        <div className="mt-6">
                          <SegmentedProgressBar
                            showLegend={false}
                            total={readiness.total}
                            memberComplete={readiness.memberComplete}
                            headVerified={readiness.headVerified}
                            coordinatorVerified={readiness.coordinatorVerified}
                          />
                        </div>
                      </>
                    )}

                    {/* Per-team checklist rings, for the head who needs to
                        know which one to chase rather than the total: the
                        same question as the ring above, closer up. Folded
                        under it, shut, so an opened service is its
                        headlines first (the Owner, November 2026). */}
                    {readinessByDept.size > 0 && (
                      <Fold
                        className="mt-6"
                        label="Checklist readiness by team"
                        summary={`${readinessByDept.size} ${readinessByDept.size === 1 ? 'team' : 'teams'}`}
                      >
                        {/* Two teams can both be 67% ready in different ways;
                            the ring says which, and this says how to read it. */}
                        <ReadinessLegend />
                        <ul className="mt-5 flex flex-wrap gap-x-8 gap-y-5">
                          {[...readinessByDept.entries()].map(([deptId, deptReadiness]) => (
                            <li key={deptId}>
                              <Link
                                to="/checklists"
                                className="block rounded-[var(--radius-chip)] transition-opacity hover:opacity-80"
                                title={`${departmentName(deptId)} checklist`}
                              >
                                <ReadinessDonut
                                  readiness={deptReadiness}
                                  label={departmentName(deptId)}
                                  size={96}
                                />
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </Fold>
                    )}
                  </Tile>

                  </>
                  )}
                  {(show.availability || show.turnout) && (
                  <>
                  {/* Estimate and outcome, side by side, same denominator. */}
                  <Tile className="lg:col-span-6">
                    <Eyebrow>People</Eyebrow>
                    {!show.availability ? null : availabilityTeams.length === 0 ? (
                      <p className="mt-5 text-body-sm text-on-surface-variant">
                        No teams to report on.
                      </p>
                    ) : (
                      <>
                        <div className="mt-5 flex flex-wrap gap-6 sm:flex-nowrap">
                          <div className="min-w-[9rem] flex-1">
                            <div className="text-body-sm text-on-surface-variant">
                              Said they can serve
                            </div>
                            <Statistic
                              className="mt-1"
                              value={`${overallAvailability.pct}%`}
                              unit={`${overallAvailability.available}/${overallAvailability.total}`}
                            />
                            <div className="mt-3">
                              <AvailabilityBar summary={overallAvailability} label="All teams" />
                            </div>
                          </div>
                          <div aria-hidden="true" className="hidden w-px bg-border-subtle sm:block" />
                          <div className="min-w-[9rem] flex-1">
                            <div className="text-body-sm text-on-surface-variant">Turned up</div>
                            <Statistic
                              className="mt-1"
                              value={serviceTurnout.pct !== null ? `${serviceTurnout.pct}%` : '—'}
                              unit={
                                serviceTurnout.expected > 0
                                  ? `${serviceTurnout.present}/${serviceTurnout.expected}`
                                  : undefined
                              }
                            />
                            <div className="mt-3">
                              <StackedBar
                                segments={[
                                  {
                                    key: 'present',
                                    value: serviceTurnout.present,
                                    className: 'bg-primary',
                                  },
                                  {
                                    key: 'rest',
                                    value: Math.max(
                                      serviceTurnout.expected - serviceTurnout.present,
                                      0,
                                    ),
                                    className: 'bg-transparent',
                                  },
                                ]}
                              />
                            </div>
                          </div>
                        </div>
                        <p className="mt-5 text-label-md text-on-surface-faint">
                          {serviceTurnout.keptPct !== null
                            ? `${serviceTurnout.keptPct}% of the ${serviceTurnout.committed} who said yes turned up`
                            : 'Nobody has been checked in yet'}
                          {serviceTurnout.unconfirmed > 0 &&
                            ` · ${serviceTurnout.unconfirmed} still to check in`}
                        </p>
                      </>
                    )}

                    {/* Every team at a glance, worst first — what you scan
                        when you only have ten seconds before the doors. The
                        two numbers above are all of them together; this is
                        the same, team by team, folded under them and shut
                        (the Owner, November 2026). Open when it is the
                        only thing the church has asked this card to show.

                        Deliberately no team wash: the colour here belongs
                        to the ring — red for unanswered, green for ready —
                        and two colour systems on one small row means
                        neither of them gets read. */}
                    {show.turnout && availabilityTeams.length > 0 && (
                      <Fold
                        className="mt-6"
                        label="Teams on duty"
                        summary={`${availabilityTeams.length} ${availabilityTeams.length === 1 ? 'team' : 'teams'}`}
                        defaultOpen={!show.availability}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                          {/* Grey rings are predictions and coloured ones are
                              facts, which is not a thing a ring can say for
                              itself. */}
                          <TurnoutLegend />
                          <Link to="/departments" className="tap inline-flex items-center text-label-md text-accent-blue-soft">
                            All teams
                          </Link>
                        </div>
                        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {availabilityTeams.map(({ dept, summary, turnout }) => (
                            <TeamTurnoutRow
                              key={dept.id}
                              name={dept.name}
                              ring={turnoutRing(summary, turnout)}
                              to={availabilityLink(service.id, dept.id)}
                            />
                          ))}
                        </div>
                        {teamsNeedingAnswers.length > 0 && (
                          <p className="mt-4 text-label-md text-on-surface-faint">
                            {teamsNeedingAnswers.length}{' '}
                            {teamsNeedingAnswers.length === 1 ? 'team is' : 'teams are'} still waiting on
                            answers.
                          </p>
                        )}
                      </Fold>
                    )}
                    {show.turnout && !show.availability && availabilityTeams.length === 0 && (
                      <p className="mt-5 text-body-sm text-on-surface-variant">No teams to report on.</p>
                    )}
                  </Tile>
                  </>
                  )}


                  {show.activity && <ActivityFeed serviceId={service.id} className="lg:col-span-12" />}
                    </>
                  )}

                  {!onATeam && settled && (
                    <Tile className="lg:col-span-12">
                      <Eyebrow>You are not on a team yet</Eyebrow>
                      <p className="mt-2 text-body-md text-on-surface-variant">
                        The countdown above is the whole church&rsquo;s. The rest of this page —
                        who is on duty, what each team still has to do — arrives once a team head
                        adds you to their team.
                      </p>
                      {/* Asking to join is from the Teams page, which is for
                          people on a team unless the church opens it (0189). */}
                      {canOpen('/departments') && can('team.request_join') ? (
                        <Link
                          to="/departments"
                          className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-body-sm font-semibold text-on-primary transition-transform duration-300 ease-[var(--ease-glide)] active:scale-[0.97] active:duration-[80ms]"
                        >
                          Find your team and ask to join
                          <span aria-hidden="true">&rarr;</span>
                        </Link>
                      ) : (
                        <p className="mt-3 text-body-sm text-on-surface-variant">
                          Speak to the head of the team you would like to serve on, and they will add you.
                        </p>
                      )}
                    </Tile>
                  )}
                  </div>
                  </div>
                  )}

                </div>
              )
              }
              const live = services.filter((s) => standingOf(s.id).state !== 'done')
              // Latest day first — the one that has just ended is the one
              // asked about — but a day still reads in its running order,
              // English before Malayalam, rather than backwards.
              const done = services.filter((s) => standingOf(s.id).state === 'done')
              const finished = [...new Set(done.map((s) => s.date))]
                .sort()
                .reverse()
                .flatMap((date) => done.filter((s) => s.date === date))
              return (
                <>
                  {adminDate
                    ? live.map(renderService)
                    : dashboardSections(live, (s) => standingOf(s.id).state === 'running', today).map((section) => (
                        <section key={section.key} aria-label={section.label} className="flex flex-col gap-4">
                          {/* A heading of the page, as Finished services below it is: one size for both. */}
                          <h2 className="text-headline-md text-on-surface">{section.label}</h2>
                          {section.services.map(renderService)}
                        </section>
                      ))}
                  {live.length === 0 && (
                    <p className="text-body-sm text-on-surface-variant">
                      Nothing still to come in this window. What has finished is below.
                    </p>
                  )}
                  {finished.length > 0 && (
                    <FinishedServices count={finished.length} id="dashboard-finished" label="Finished services">
                      <div className="flex flex-col gap-5">{finished.map(renderService)}</div>
                    </FinishedServices>
                  )}
                </>
              )
            })()}


          </div>
        )}
      </QueryState>

      {display.celebrations.show && display.celebrations.place === 'below' && (
        <CelebrationsPanel settings={display.celebrations} className="mt-8" />
      )}
    </div>
  )
}
