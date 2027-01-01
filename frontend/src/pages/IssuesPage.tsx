import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { FloatingServiceTitle } from '../components/FloatingServiceTitle'
import { shortServiceDay } from '../lib/sunday'
import { Navigate, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../auth/AuthContext'
import { usePermissions } from '../lib/usePermissions'
import { useAppSettings } from '../lib/appSettings'
import { useMyTeams } from '../lib/useMyTeams'
import { useErrorText } from '../lib/useErrorText'
import { useFinishedServices } from '../lib/useFinishedServices'
import { useNow } from '../lib/useNow'
import { fetchDepartments, fetchServices } from '../lib/queries'
import { formatRelativeTime } from '../lib/relativeTime'
import { formatTime } from '../lib/time'
import { formatMinutes } from '../lib/lifespan'
import { useServiceDay } from '../lib/useServiceDay'
import { shiftIsoDays } from '../lib/rotaWindow'
import { serviceDays } from '../lib/callTimes'
import { inStartOrder } from '../lib/upcomingServices'
import {
  ISSUES_KEY,
  ISSUE_OUTCOMES,
  OUTCOME_LABEL,
  fetchIssues,
  issueWindow,
  mayDeleteIssue,
  mayMarkIssue,
  mayRaiseIssue,
  orderIssues,
  raisesIssuesAnyTime,
  type Issue,
  type IssueOutcome,
  type IssueWindow,
} from '../lib/issues'
import { QueryState } from '../components/QueryState'
import { ActionButton, Field, PageHeader, Pill, SegmentedControl, type PillTone, inputClasses } from '../components/Surface'
import { Select } from '../components/Select'
import { TeamMark } from '../components/TeamMark'
import { Lifespan } from '../components/Lifespan'
import { DayHeading } from '../components/DayHeading'
import { Chevron, useExpanded } from '../components/Collapsible'
import { serviceAnchor, useServiceFocus } from '../lib/serviceLinks'
import { ServiceSections } from '../components/ServiceSections'
import { ServiceCountdown } from '../components/ServiceCountdown'
import { useConfirmAction } from '../components/ConfirmAction'
import { PutRight, Reason, Refused } from '../components/PutRight'
import { usePutRight, type Fault } from '../lib/usePutRight'
import { READER_LOCALE } from '../lib/readerLocale'
import { Named } from '../components/Named'
import { changedRow } from '../lib/changedRow'
import { showToast } from '../lib/toast'

const OUTCOME_TONE: Record<IssueOutcome, PillTone> = {
  resolved: 'green',
  not_resolved: 'red',
  persistent: 'indigo',
}

/**
 * Issues.
 *
 * What somebody noticed at a service that a team needs to fix — the mic
 * that crackled, the slide that would not advance — kept under the
 * service it happened at, like the debriefs, each service shut until it
 * is opened. The next service day is always on the page, its fields shut
 * until its window opens; one can be raised only while its service is on,
 * from a while before it starts until a while after it ends (App
 * settings) — except by a Head or an Admin, who can at any time (0119). A Head of
 * the team it is for, or an Admin, gives the verdict — resolved, not
 * resolved, persistent — with remarks, and after that only an Admin can
 * delete it.
 *
 * The database (0117, 0118) holds every one of those rules; this page only
 * decides what to offer.
 */
export function IssuesPage() {
  const { session, isAdmin, isOverwatch, ledDepartmentIds } = useAuth()
  // Marking and deleting are the church's to grant (Settings › Access & Privileges).
  const { can, watches } = usePermissions()
  const settings = useAppSettings()
  const { teamIds, onATeam, settled } = useMyTeams()
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const [params] = useSearchParams()
  const openedId = params.get('issue')
  const myId = session?.user.id ?? null
  // The service's day: a service running past midnight is still today's until it is over (lib/useServiceDay).
  const today = useServiceDay()
  const [error, setError] = useState<string | null>(null)
  const [mineOnly, setMineOnly] = useState(false)
  const { isExpanded, toggle } = useExpanded()
  // The service a link from its running order asked for (lib/serviceLinks).
  const focusId = useServiceFocus()
  const { ask, dialog } = useConfirmAction()

  const myTeamIds = useMemo(() => [...new Set([...teamIds, ...ledDepartmentIds])], [teamIds, ledDepartmentIds])
  // Overwatch raises as Overwatch, while the church allows it (0187) — its cell in the grid (0214).
  const raisesAsOverwatch = watches('issues')
  const canRaise =
    mayRaiseIssue(settings.issues_raise_scope, {
      isAdmin,
      onATeam: onATeam && !(isOverwatch && myTeamIds.length === 0),
      leadsATeam: ledDepartmentIds.length > 0,
    }) || raisesAsOverwatch
  // The window is for the people in the room; an Admin or a Head can
  // write one up whenever they get to it (0119).
  const anyTime = raisesIssuesAnyTime({ isAdmin, leadsATeam: ledDepartmentIds.length > 0 })

  // Seen by anybody on a team, and by everybody once App settings let
  // everybody raise them; anybody else is sent back to the dashboard.
  const mayView = onATeam || settings.issues_raise_scope === 'everyone'

  const issuesQuery = useQuery({ queryKey: ISSUES_KEY, queryFn: fetchIssues, enabled: mayView })
  const servicesQuery = useQuery({ queryKey: ['services'], queryFn: fetchServices, enabled: mayView })
  const departmentsQuery = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments })
  const departments = departmentsQuery.data ?? []
  const allIssues = useMemo(() => issuesQuery.data ?? [], [issuesQuery.data])

  /*
   * The services worth a card: every one that has issues, the last
   * `issue_retention_days` of them (the Finished list), and the next day
   * after today that has any — so the coming Sunday is on the page all
   * week, ready to open, rather than appearing an hour before.
   */
  const candidates = useMemo(() => {
    const withIssues = new Set(allIssues.map((i) => i.service_id))
    const since = shiftIsoDays(today, -settings.issue_retention_days)
    const all = servicesQuery.data ?? []
    const nextLater = all.reduce<string | null>(
      (nearest, s) => (s.date > today && (nearest === null || s.date < nearest) ? s.date : nearest),
      null,
    )
    return all.filter(
      (s) => withIssues.has(s.id) || (s.date >= since && s.date <= today) || s.date === nextLater,
    )
  }, [servicesQuery.data, allIssues, today, settings.issue_retention_days])
  const timing = useFinishedServices(useMemo(() => candidates.map((s) => s.id), [candidates]))
  // Five seconds, not the hook's thirty: a countdown that reaches zero
  // should unlock its form while the person is still looking at it.
  const now = useNow(5_000)

  const windowOf = (serviceId: string): IssueWindow => {
    const starts = timing.startsAt(serviceId)
    return issueWindow(starts ? Date.parse(starts) : null, timing.endsAt(serviceId), settings, now)
  }

  const issuesFor = (serviceId: string) =>
    orderIssues(
      allIssues.filter(
        (i) => i.service_id === serviceId && (!mineOnly || myTeamIds.includes(i.department_id)),
      ),
    )

  /*
   * Finished: its window has closed — or it is from before today and never
   * had a running order, so it never will.
   */
  const isFinished = (s: { id: string; date: string }) => {
    const state = windowOf(s.id).state
    return state === 'closed' || (state === 'unplanned' && s.date < today)
  }

  // The nearest service day after today — under Next service, whether or
  // not today has services of its own.
  const nextDay = candidates
    .filter((s) => s.date > today && !isFinished(s))
    .reduce<string | null>((nearest, s) => (nearest === null || s.date < nearest ? s.date : nearest), null)

  const startOf = (s: { id: string }) => timing.startsAt(s.id)
  // A service stays upcoming until entry for it closes, then moves down.
  const upcoming = inStartOrder(
    candidates.filter(
      (s) => !isFinished(s) && (s.date === today || s.date === nextDay || windowOf(s.id).state === 'open'),
    ),
    startOf,
  )
  const since = shiftIsoDays(today, -settings.issue_retention_days)
  const finished = inStartOrder(
    candidates.filter(
      (s) => isFinished(s) && (s.date >= since || allIssues.some((i) => i.service_id === s.id)),
    ),
    startOf,
  )
  /*
   * The four sections every page with services uses, less Upcoming: a
   * service further out cannot take an issue yet. Today's is only ever
   * today's; the next service day sits under Next.
   */
  const sections = {
    today: upcoming.filter((s) => s.date === today),
    next: upcoming.filter((s) => s.date > today),
    upcoming: [],
    // Last night's service still taking issues sits here, and opens the
    // section, rather than calling itself one of today's.
    finished: [...upcoming.filter((s) => s.date < today), ...finished],
  }
  const finishedStillOpen = sections.finished.some((s) => windowOf(s.id).state === 'open')

  // A tap on the notification opens its service and lands on the issue.
  const linkedService = openedId ? allIssues.find((i) => i.id === openedId)?.service_id : undefined
  const linkedIsFinished = !!linkedService && finished.some((s) => s.id === linkedService)
  useEffect(() => {
    if (!openedId || !linkedService) return
    document.getElementById(`issue-${openedId}`)?.scrollIntoView?.({ block: 'center' })
  }, [openedId, linkedService])

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ISSUES_KEY })
  const done = () => {
    setError(null)
    return invalidate()
  }
  // The line is at the top of a long page, so it is said where they are as well.
  const complain = (fallback: string) => (err: unknown) => {
    const text = errorText(err, fallback)
    setError(text)
    showToast(text, 'error', 6000)
  }

  const mark = useMutation({
    mutationFn: async (v: { id: string; outcome: IssueOutcome | null; remarks: string | null }) => {
      const { error: e } = await supabase.rpc('mark_issue', { issue: v.id, outcome: v.outcome, remarks: v.remarks })
      if (e) throw e
    },
    onSuccess: done,
    onError: complain('Could not mark that issue.'),
  })

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { data, error: e } = await supabase.from('service_issues').delete().eq('id', id).select('id')
      if (e) throw e
      changedRow(data, 'That issue was not deleted. It may have been marked since, or somebody else may have deleted it already.')
    },
    onSuccess: done,
    onError: (err: unknown) => {
      complain('Could not delete that issue.')(err)
      void invalidate()
    },
  })

  const renderService = (service: { id: string; date: string; service_type: string }) => {
    const issues = issuesFor(service.id)
    const w = windowOf(service.id)
    const openCount = issues.filter((i) => i.outcome === null).length
    // Shut until opened — except the service a notification pointed at,
    // which arrives open on the issue.
    const open = (service.id === linkedService || service.id === focusId) !== isExpanded(service.id)
    return (
      <section
        key={service.id}
        id={serviceAnchor(service.id)}
        aria-label={service.service_type}
        className="rounded-[var(--radius-card)] bg-surface-lowest p-5 hairline sm:p-6"
      >
        <button
          type="button"
          onClick={() => toggle(service.id)}
          aria-expanded={open}
          aria-controls={`issues-${service.id}`}
          className="flex w-full flex-col items-start gap-y-1 text-left sm:flex-row sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-x-3"
        >
          <span className="min-w-0 text-headline-md">{service.service_type}</span>
          <span className="flex items-baseline gap-2.5">
            <span className="font-mono text-label-sm text-on-surface-faint">
              {openCount} open · {issues.length - openCount} marked
            </span>
            <Chevron open={open} />
          </span>
        </button>
        <div className="mt-1.5 text-label-md text-on-surface-faint">
          <WindowLine w={w} past={service.date < today} />
        </div>

        <div id={`issues-${service.id}`} hidden={!open} className="mt-4 flex flex-col gap-3">
          {/* Which service this is, once its heading has scrolled away. */}
          {open && (
            <FloatingServiceTitle title={service.service_type} detail={shortServiceDay(service.date)} className="-mb-3" />
          )}
          {issues.length === 0 ? (
            <p className="text-body-sm text-on-surface-variant">
              {mineOnly ? 'Nothing for your teams at this service.' : 'Nothing raised at this service.'}
            </p>
          ) : (
            /* The teams' issues, then Overwatch's own group (0187): what the
               people watching the whole Sunday raised, gathered in one place. */
            [
              { key: 'teams', heading: null, list: issues.filter((i) => !i.raised_as_overwatch) },
              { key: 'overwatch', heading: 'Raised by Overwatch', list: issues.filter((i) => i.raised_as_overwatch) },
            ]
              .filter((group) => group.list.length > 0)
              .map(({ key, heading, list }) => (
                <div key={key} aria-label={heading ?? undefined} role={heading ? 'group' : undefined}>
                  {heading && (
                    <h3 className="mb-2 font-mono text-label-sm text-accent-indigo-soft">
                      {heading}
                    </h3>
                  )}
                  <ul className="flex flex-col gap-3">
              {list.map((issue) => (
                <IssueRow
                  key={issue.id}
                  issue={issue}
                  highlighted={issue.id === openedId}
                  canMark={mayMarkIssue(issue, can)}
                  canDelete={mayDeleteIssue(issue, { can, myId })}
                  busy={mark.isPending}
                  onMark={(outcome, remarks, saved) => mark.mutate({ id: issue.id, outcome, remarks }, { onSuccess: saved })}
                  onDelete={() =>
                    ask({
                      title: 'Delete this issue?',
                      body: (
                        <>
                          <strong>{issue.title}</strong> goes for everybody.
                        </>
                      ),
                      onConfirm: () => remove.mutate(issue.id),
                    })
                  }
                />
              ))}
                  </ul>
                </div>
              ))
          )}
          {canRaise && (anyTime || w.state !== 'closed') && (
            <RaiseIssue
              serviceId={service.id}
              opensNote={anyTime || w.state === 'open' ? null : opensNote(w)}
              aside={
                anyTime && w.state !== 'open'
                  ? 'Outside the window — as a Head or Admin you can still raise one.'
                  : null
              }
              departments={departments}
              myTeamIds={myTeamIds}
              asOverwatch={raisesAsOverwatch}
              onRaised={invalidate}
              onError={setError}
            />
          )}
        </div>
      </section>
    )
  }

  const renderDay = (day: { date: string; services: { id: string; date: string; service_type: string }[] }) => (
    <section key={day.date} aria-label={day.date}>
      <DayHeading date={day.date} today={today} count={day.services.length} />
      <div className="mt-3 flex flex-col gap-4">{day.services.map(renderService)}</div>
    </section>
  )

  if (settled && !mayView) return <Navigate to="/" replace />

  return (
    <div className="w-full max-w-3xl">
      <PageHeader
        title="Issues"
        description="Something a team needs to put right — who noticed it at which service, and what its Head made of it."
      />
      <Lifespan page="issues" className="mb-4" />

      {error && (
        <p className="mt-4 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}

      {myTeamIds.length > 0 && (
        <SegmentedControl
          label="Which issues"
          kind="pressed"
          value={mineOnly ? 'mine' : 'all'}
          onChange={(which) => setMineOnly(which === 'mine')}
          options={[
            { value: 'all', label: 'All teams' },
            { value: 'mine', label: 'For my teams' },
          ]}
          className="mt-6"
        />
      )}

      <QueryState
        isLoading={issuesQuery.isLoading || servicesQuery.isLoading}
        error={issuesQuery.error || servicesQuery.error}
        isEmpty={false}
      >
        <ServiceSections
          sections={sections}
          has={{ next: true, upcoming: false }}
          finishedId="finished-issue-services"
          finishedOpen={linkedIsFinished || finishedStillOpen}
          finishedAside={
            <span className="font-mono text-label-sm text-on-surface-faint">
              last {settings.issue_retention_days} days
            </span>
          }
          empty={`Nothing planned yet. The next service day appears here as soon as it is, and takes issues from ${formatMinutes(settings.issue_open_minutes_before)} before each service until ${formatMinutes(settings.issue_close_minutes_after)} after it ends.`}
          render={(list, isFinishedSection) => (
            <div className="flex flex-col gap-8">
              {(isFinishedSection ? serviceDays(list).reverse() : serviceDays(list)).map(renderDay)}
            </div>
          )}
        />
      </QueryState>

      {dialog}
    </div>
  )
}

/** Why the form is shut, for somebody held to the window. */
function opensNote(w: IssueWindow): string {
  if (w.state === 'before') {
    const at = new Date(w.opensAt!)
    const sameDay = at.toDateString() === new Date().toDateString()
    return `You can raise an issue here from ${formatTime(at.toISOString())}${
      sameDay ? '' : ` on ${at.toLocaleDateString(READER_LOCALE, { weekday: 'long', day: 'numeric', month: 'long' })}`
    }.`
  }
  return 'This opens once the service has a running order.'
}

/**
 * Where a service stands for issues, with a live clock either side of the
 * window: counting down to when entry opens, then to when it closes.
 */
function WindowLine({ w, past }: { w: IssueWindow; past: boolean }) {
  if (w.state === 'unplanned') {
    return past ? <>Closed — it never had a running order.</> : <>No running order yet, so it is not taking issues.</>
  }
  if (w.state === 'before') {
    return <ServiceCountdown startsAt={new Date(w.opensAt!).toISOString()} label="until issues open" until="opens" />
  }
  if (w.state === 'open') {
    return <ServiceCountdown startsAt={new Date(w.closesAt!).toISOString()} label="until issues close" until="closes" />
  }
  return <>Closed for issues {formatRelativeTime(new Date(w.closesAt!).toISOString())}</>
}

function fullName(p: { first_name: string; last_name: string } | null, fallback: string) {
  return p ? `${p.first_name} ${p.last_name}` : fallback
}

/** One issue: what is wrong, who raised it, and the Head's verdict if there is one. */
function IssueRow({
  issue,
  highlighted,
  canMark,
  canDelete,
  busy,
  onMark,
  onDelete,
}: {
  issue: Issue
  highlighted: boolean
  canMark: boolean
  canDelete: boolean
  busy: boolean
  /** `saved` is called once it is in: the box keeps the remarks until then. */
  onMark: (outcome: IssueOutcome | null, remarks: string | null, saved?: () => void) => void
  onDelete: () => void
}) {
  const [marking, setMarking] = useState(false)
  const [outcome, setOutcome] = useState<IssueOutcome>(issue.outcome ?? 'resolved')
  const [remarks, setRemarks] = useState(issue.remarks ?? '')

  const startMarking = () => {
    setOutcome(issue.outcome ?? 'resolved')
    setRemarks(issue.remarks ?? '')
    setMarking(true)
  }

  return (
    <li
      id={`issue-${issue.id}`}
      className={`rounded-[var(--radius-row)] bg-surface-muted p-3.5 hairline ${highlighted ? 'ring-2 ring-primary/50' : ''}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex min-w-0 items-center gap-2 text-label-md font-medium text-on-surface">
          <TeamMark color={issue.team?.color ?? null} />
          For {issue.team?.name ?? 'a team'}
        </span>
        {issue.outcome ? (
          <Pill tone={OUTCOME_TONE[issue.outcome]}>{OUTCOME_LABEL[issue.outcome]}</Pill>
        ) : (
          <Pill tone="orange">Open</Pill>
        )}
      </div>
      <h3 className="mt-2 break-words text-body-lg font-medium text-on-surface">{issue.title}</h3>
      {issue.details && (
        <p className="mt-1 whitespace-pre-line break-words text-body-sm text-on-surface-variant">{issue.details}</p>
      )}
      <p className="mt-2 text-label-md text-on-surface-variant">
        Raised by <span className="font-medium text-on-surface"><Named text={fullName(issue.raiser, 'Somebody')} /></span>
        {issue.raised_as_overwatch ? <> · Overwatch</> : issue.raiser_team && <> · {issue.raiser_team.name}</>} ·{' '}
        {formatRelativeTime(issue.created_at)}
      </p>

      {issue.outcome && issue.marked_at && (
        <div className="mt-2">
          <p className="text-label-md text-on-surface-variant">
            Marked {OUTCOME_LABEL[issue.outcome].toLowerCase()} by{' '}
            <span className="font-medium text-on-surface"><Named text={fullName(issue.marker, 'somebody')} /></span> ·{' '}
            {formatRelativeTime(issue.marked_at)}
          </p>
          {issue.remarks && (
            <p className="mt-1 whitespace-pre-line break-words border-l border-border-subtle pl-3 text-body-sm text-on-surface">
              {issue.remarks}
            </p>
          )}
        </div>
      )}

      {marking ? (
        <div className="mt-3 flex flex-col gap-3">
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Outcome">
            {ISSUE_OUTCOMES.map((o) => (
              <button
                key={o}
                type="button"
                role="radio"
                aria-checked={outcome === o}
                onClick={() => setOutcome(o)}
                className={`tap rounded-full px-3 py-1.5 text-label-md hairline transition-colors ${
                  outcome === o ? 'bg-primary font-semibold text-on-primary' : 'text-on-surface-variant'
                }`}
              >
                {OUTCOME_LABEL[o]}
              </button>
            ))}
          </div>
          <Field label="Remarks (optional)">
            <textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value.slice(0, 1000))}
              rows={2}
              placeholder="Swapped the cable; a new one is on order."
              className={inputClasses}
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            <ActionButton
              size="sm"
              disabled={busy}
              onClick={() => onMark(outcome, remarks.trim() || null, () => setMarking(false))}
            >
              Save
            </ActionButton>
            <ActionButton size="sm" tone="ghost" onClick={() => setMarking(false)}>
              Cancel
            </ActionButton>
          </div>
        </div>
      ) : (
        (canMark || canDelete) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {canMark && (
              <ActionButton size="sm" tone={issue.outcome ? 'ghost' : 'success'} onClick={startMarking}>
                {issue.outcome ? 'Change' : 'Mark'}
              </ActionButton>
            )}
            {canMark && issue.outcome && (
              <ActionButton size="sm" tone="ghost" disabled={busy} onClick={() => onMark(null, null)}>
                Reopen
              </ActionButton>
            )}
            {canDelete && (
              <ActionButton size="sm" tone="danger-quiet" aria-label={`Delete issue: ${issue.title}`} onClick={onDelete}>
                Delete
              </ActionButton>
            )}
          </div>
        )
      )}
    </li>
  )
}

/** Raising one at this service: which team it is for, and what is wrong. */
function RaiseIssue({
  serviceId,
  opensNote,
  aside,
  departments,
  myTeamIds,
  asOverwatch = false,
  onRaised,
  onError,
}: {
  serviceId: string
  /** Set while the window is still to open: the fields show, shut, with this said. */
  opensNote: string | null
  /** Said to an Admin or Head raising one outside the window. */
  aside: string | null
  departments: { id: string; name: string }[]
  myTeamIds: string[]
  /** May raise it as Overwatch (0187): offered beside their teams, and the default with none. */
  asOverwatch?: boolean
  onRaised: () => void
  onError: (message: string | null) => void
}) {
  const errorText = useErrorText()
  const shut = opensNote !== null
  const myTeams = departments.filter((d) => myTeamIds.includes(d.id))
  const [teamId, setTeamId] = useState('')
  const [asTeam, setAsTeam] = useState('')
  const [title, setTitle] = useState('')
  const [details, setDetails] = useState('')
  const [note, setNote] = useState<string | null>(null)
  // Why it did not go, by the button: at the top of the page it was out of sight.
  const [refused, setRefused] = useState<string | null>(null)

  // Somebody on one team raises as that team without being asked, and
  // Overwatch on none as Overwatch.
  const OVERWATCH = 'overwatch'
  const chosen =
    asTeam ||
    (myTeams.length === 1 && !asOverwatch ? myTeams[0].id : myTeams.length === 0 && asOverwatch ? OVERWATCH : '')
  const chosenAsOverwatch = asOverwatch && chosen === OVERWATCH
  const chosenAsTeam = chosenAsOverwatch ? '' : chosen

  const raise = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('raise_issue', {
        service: serviceId,
        team: teamId,
        title: title.trim(),
        details: details.trim() || null,
        as_team: chosenAsTeam || null,
        as_overwatch: chosenAsOverwatch,
      })
      if (error) throw error
    },
    onSuccess: () => {
      setTitle('')
      setDetails('')
      setTeamId('')
      onError(null)
      setRefused(null)
      const team = departments.find((d) => d.id === teamId)?.name ?? 'the team'
      setNote(`Raised — ${team} has been told.`)
      onRaised()
    },
    onError: (err: unknown) => {
      setNote(null)
      setRefused(errorText(err, 'That issue did not go through.'))
    },
  })

  const wrong: Fault<'team' | 'title'>[] = []
  if (!teamId) wrong.push({ spot: 'team', text: 'Choose which team it is for.' })
  if (!title.trim()) wrong.push({ spot: 'title', text: 'Say what is wrong.' })
  const form = usePutRight(wrong)

  function submit(e: FormEvent) {
    e.preventDefault()
    setRefused(null)
    if (form.check()) raise.mutate()
  }

  return (
    <form onSubmit={submit} aria-label="Raise an issue" className="flex min-w-0 flex-col gap-4 rounded-[var(--radius-row)] bg-surface-muted p-3.5 hairline">
      <h3 className="font-mono text-label-md text-on-surface">Raise an issue</h3>
      {(opensNote ?? aside) && <p className="-mt-2 text-body-sm text-on-surface-variant">{opensNote ?? aside}</p>}
      <fieldset disabled={shut} className="flex min-w-0 flex-col gap-4 disabled:opacity-60">
      <div ref={form.at('team')} className="flex min-w-0 flex-col gap-2">
        <span className="required-mark font-mono text-label-sm text-on-surface-variant">Which team it is for</span>
        <Select
          aria-label="Team it is for"
          disabled={shut}
          value={teamId}
          onChange={setTeamId}
          placeholder="Choose a team…"
          options={departments.map((d) => ({ value: d.id, label: d.name }))}
          aria-required
          {...form.marked('team')}
        />
        <Reason id={form.reasonId('team')} text={form.of('team')} />
      </div>
      <div ref={form.at('title')} className="flex flex-col gap-2">
      <Field required label="What is wrong">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value.slice(0, 200))}
          placeholder="Mic 2 crackles when it moves"
          className={`${inputClasses} ${form.of('title') ? 'field-error' : ''}`}
          {...form.marked('title')}
        />
      </Field>
      <Reason id={form.reasonId('title')} text={form.of('title')} />
      </div>
      <Field label="More detail (optional)">
        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value.slice(0, 2000))}
          rows={3}
          placeholder="Left side of the stage, during worship."
          className={inputClasses}
        />
      </Field>
      {myTeams.length + (asOverwatch ? 1 : 0) > 1 && (
        <div className="flex min-w-0 flex-col gap-2">
          <span className="font-mono text-label-sm text-on-surface-variant">Raised as</span>
          <Select
            aria-label="Raised as"
            disabled={shut}
            value={chosen}
            onChange={setAsTeam}
            placeholder="Which of your teams?"
            options={[
              ...(asOverwatch ? [{ value: OVERWATCH, label: 'Overwatch' }] : []),
              ...myTeams.map((d) => ({ value: d.id, label: d.name })),
            ]}
          />
        </div>
      )}
      <p className="text-label-sm text-on-surface-faint">
        Your name{chosenAsOverwatch ? ' and Overwatch' : chosenAsTeam ? ' and team' : ''} go on it, and the team it is for is told — bell and phone.
      </p>
      </fieldset>
      <PutRight title="Not raised yet:" faults={form.faults} onGo={form.goTo} />
      <Refused text={refused} />
      <div className="flex flex-wrap items-center gap-3">
        <ActionButton type="submit" size="sm" disabled={shut || raise.isPending}>
          {raise.isPending ? 'Raising…' : 'Raise issue'}
        </ActionButton>
        {note && <p className="text-body-sm text-accent-green-soft">{note}</p>}
      </div>
    </form>
  )
}
