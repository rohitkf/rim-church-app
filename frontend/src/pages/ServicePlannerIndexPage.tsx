import { Fragment, type Dispatch, type FormEvent, type ReactNode, type SetStateAction, useEffect, useMemo, useRef, useState } from 'react'
import { Lifespan } from '../components/Lifespan'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { supabase } from '../lib/supabaseClient'
import { QueryState } from '../components/QueryState'
import { useAuth } from '../auth/AuthContext'
import { usePermissions } from '../lib/usePermissions'
import { usePageAccess } from '../lib/usePageAccess'
import { fetchServices, fetchServiceTemplates, fetchTemplateSessions } from '../lib/queries'
import { addMinutesIso, combineDateAndTime } from '../lib/time'
import { agendaDate, monthGrid, monthTitle, todayIso } from '../lib/monthGrid'
import { serviceBounds, type SessionTiming } from '../lib/serviceProgress'
import { serviceStanding } from '../lib/serviceState'
import { lastWeeklyClear, lastWeeklyClearDate } from '../lib/plannerWeek'
import { ServiceSections } from '../components/ServiceSections'
import { useAppSettings, WEEKDAY_NAMES } from '../lib/appSettings'
import { formatTime } from '../lib/time'
import { formatServiceDay } from '../lib/sunday'
import { DateField } from '../components/DateTimeFields'
import { isNewServiceFormDirty } from '../lib/formDirty'
import { UnsavedChangesDialog, useUnsavedChangesGuard } from '../components/UnsavedChangesGuard'
import { ActionButton, Field, Overlay, PageHeader, inputClasses } from '../components/Surface'
import type { Service } from '../lib/types'
import { useErrorText } from '../lib/useErrorText'
import { Select } from '../components/Select'
import {
  createServiceSeries,
  repeatOptions,
  upcomingRepeats,
  type RepeatChoice,
} from '../lib/serviceRepeat'
import { addDays, formatRange } from '../lib/dateRange'
import { PutRight, Reason } from '../components/PutRight'
import { usePutRight, type Fault } from '../lib/usePutRight'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/** Which month a calendar is showing. */
export type MonthCursor = { year: number; month: number }

/**
 * The Service Planner's own address.
 *
 * The list of services used to be a page here, with a month, a list and a
 * New service button, and the Calendar was another page with the same
 * month and the same services in it. The Owner (November 2026): "Seems
 * like duplication for the service planner page and the church calendar
 * page. Can we somehow combine these 2 pages into a single one". They are
 * one page now: the Calendar, whose Services view is everything this page
 * was (ServicesView below).
 *
 * The address stays, because a great many things point at it: the back
 * link of every service, the Dashboard's "plan one", the search box, old
 * what's-new notes. It sends them to the Calendar's Services view, with
 * whatever they asked for (?new=1&date=…) carried along. Somebody whose
 * church has closed the Calendar to them but left the planner open still
 * gets the list here, on its own.
 */
export function ServicePlannerIndexPage() {
  const { canOpen, settled } = usePageAccess()
  const [params] = useSearchParams()
  if (!settled) return null
  if (canOpen('/events')) {
    const next = new URLSearchParams(params)
    next.set('show', 'service')
    return <Navigate to={`/events?${next.toString()}`} replace />
  }
  return <ServicesView standalone />
}

/**
 * The services, as whoever plans them wants them: the month with each
 * service on its day, today's and the next day's, what is coming, and
 * what finished this week, each with the times its running order gives
 * it. It is the Calendar's Services view (pages/EventsPage), which hands
 * it the month it is showing and its row of filters; `standalone` gives
 * it a heading of its own, for the one case above.
 */
export function ServicesView({
  standalone = false,
  cursor: cursorFromPage,
  onCursorChange,
  legend,
}: {
  standalone?: boolean
  /** The month, when the page around it keeps it: changing the filter must not lose the place. */
  cursor?: MonthCursor
  onCursorChange?: Dispatch<SetStateAction<MonthCursor>>
  /** Drawn under the month: the Calendar's filters. */
  legend?: ReactNode
}) {
  const navigate = useNavigate()
  const { isAdmin } = useAuth()
  // Who may start a service, and set one repeating, is the church's to
  // say (Settings › Access & Privileges). Seeing past services stays an
  // Admin's: they are history, not something to plan.
  const { can } = usePermissions()
  const canCreate = can('svc.manage')
  const canRepeat = can('svc.repeat')
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const servicesQuery = useQuery({ queryKey: ['services'], queryFn: fetchServices })
  const templatesQuery = useQuery({
    queryKey: ['service-templates'],
    queryFn: fetchServiceTemplates,
    enabled: canCreate,
  })

  const [newDate, setNewDate] = useState('')
  const [newType, setNewType] = useState('')
  const [templateId, setTemplateId] = useState('')
  /**
   * How often it comes round. "Doesn't repeat" is the default and makes the
   * one service it always made; anything else starts a repeat, which the
   * database fills eight weeks ahead and keeps filling nightly.
   */
  const [repeat, setRepeat] = useState<RepeatChoice>('none')

  // The modal lives in the URL: the button needs no shared state, and the
  // form stays linkable — /service-planner?new=1 opens it directly.
  const [params, setParams] = useSearchParams()
  const creating = params.get('new') === '1'
  // A date may ride along: tapping the 14th on the calendar is somebody
  // saying which day they mean, and making them say it again in the form
  // is the app not listening.
  const openCreate = (date?: string) => {
    params.set('new', '1')
    if (date) params.set('date', date)
    else params.delete('date')
    setParams(params)
  }
  // Closing puts the draft back where it was found. It used to only take
  // the modal off the screen: the date tapped on the calendar stayed in
  // state, the form stayed "dirty", and the next click on any other page
  // was met with "leave this page?" about a service nobody was writing.
  const closeCreate = () => {
    newForm.clear()
    setNewDate('')
    setNewType('')
    setTemplateId('')
    setCreateError(null)
    lastAutoFilledName.current = ''
    params.delete('new')
    params.delete('date')
    setParams(params, { replace: true })
  }
  const [createError, setCreateError] = useState<string | null>(null)
  // Tracks the last value WE wrote into the name field, so switching
  // templates keeps auto-filling until the admin types their own name.
  const lastAutoFilledName = useRef('')

  const { blocker, allowNavigation } = useUnsavedChangesGuard(isNewServiceFormDirty(newDate, newType))

  // The form reads its date from the URL, so /service-planner?new=1&date=…
  // opens ready to fill in — whether that came from a tap on the calendar
  // or from a link somebody sent.
  const dateParam = params.get('date')
  useEffect(() => {
    if (creating && dateParam) setNewDate(dateParam)
  }, [creating, dateParam])

  function handleTemplateChange(id: string) {
    setTemplateId(id)
    const template = templatesQuery.data?.find((t) => t.id === id)
    if (!newType.trim() || newType === lastAutoFilledName.current) {
      setNewType(template?.name ?? '')
      lastAutoFilledName.current = template?.name ?? ''
    }
  }

  const createService = useMutation({
    mutationFn: async () => {
      // A repeat is made in the database, all of it at once — the first
      // service, the next eight weeks, and each one's running order — so a
      // half-made series can never be left behind by a dropped connection.
      if (repeat !== 'none') {
        return createServiceSeries({
          date: newDate,
          serviceType: newType.trim(),
          frequency: repeat,
          templateId: templateId || null,
        })
      }
      const { data, error } = await supabase
        .from('services')
        // Which template it was made from (0341): what the template says to do in a session is found through it.
        .insert({ date: newDate, service_type: newType.trim(), template_id: templateId || null })
        .select()
        .single()
      if (error) throw error
      const created = z.object({ id: z.string() }).parse(data)

      // Materialize the template's timeline onto the new service: the
      // first session starts at the template's usual start time, each
      // later one at the previous start + duration.
      if (templateId) {
        const template = templatesQuery.data?.find((t) => t.id === templateId)
        const templateSessions = await fetchTemplateSessions(templateId)
        if (template && templateSessions.length > 0) {
          let start = combineDateAndTime(newDate, template.start_time.slice(0, 5))
          const rows = templateSessions.map((ts) => {
            const row = {
              service_id: created.id,
              order_index: ts.order_index,
              start_time: start,
              duration_minutes: ts.duration_minutes,
              session_name: ts.session_name,
            }
            start = addMinutesIso(start, ts.duration_minutes)
            return row
          })
          const { error: sessionsError } = await supabase.from('service_sessions').insert(rows)
          if (sessionsError) throw sessionsError
        }
      }
      return created.id
    },
    onSuccess: (id) => {
      // The form's contents just became a real service, so jumping into
      // its planner isn't "leaving unsaved work" — don't warn about it.
      allowNavigation()
      setNewDate('')
      setNewType('')
      setRepeat('none')
      setCreateError(null)
      queryClient.invalidateQueries({ queryKey: ['services'] })
      navigate(`/service-planner/${id}`)
    },
    onError: (err: unknown) => setCreateError(errorText(err, 'Could not create service.')),
  })

  const wrong: Fault<'date' | 'type'>[] = []
  if (!newDate) wrong.push({ spot: 'date', text: 'Choose the date.' })
  if (!newType.trim()) wrong.push({ spot: 'type', text: 'Say which service it is, like English or Malayalam.' })
  const newForm = usePutRight(wrong)

  function handleCreate(e: FormEvent) {
    e.preventDefault()
    if (!newForm.check()) return
    createService.mutate()
  }

  const now = new Date()
  const [ownCursor, setOwnCursor] = useState<MonthCursor>({ year: now.getFullYear(), month: now.getMonth() })
  const cursor = cursorFromPage ?? ownCursor
  const setCursor = onCursorChange ?? setOwnCursor
  const today = todayIso()
  const settings = useAppSettings()

  // Team members only plan ahead: past services are Admin-only history.
  const visibleServices = useMemo(
    () => (servicesQuery.data ?? []).filter((s) => isAdmin || s.date >= today),
    [servicesQuery.data, isAdmin, today],
  )
  const servicesByDate = useMemo(() => {
    const map = new Map<string, Service[]>()
    for (const s of visibleServices) {
      map.set(s.date, [...(map.get(s.date) ?? []), s])
    }
    return map
  }, [visibleServices])

  // What time each upcoming service runs, from its own running order. A
  // service with no order planned has no times to show — inventing some
  // would be worse than saying nothing.
  // Back to the last Tuesday, not just from today: a service that finished
  // this week still has to be drawn, with the times it actually ran.
  const weekStartDate = lastWeeklyClearDate(new Date(), settings.board_clear_dow)

  // Re-read the clock so a service that ends while the page is open moves
  // itself down rather than waiting for someone to reload.
  const [clock, setClock] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setClock(Date.now()), 30_000)
    return () => window.clearInterval(id)
  }, [])
  const upcomingIds = useMemo(
    () => visibleServices.filter((s) => s.date >= weekStartDate).map((s) => s.id),
    [visibleServices, weekStartDate],
  )
  const sessionsQuery = useQuery({
    queryKey: ['planner-index-sessions', upcomingIds],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('service_sessions')
        .select('service_id, start_time, duration_minutes, added_minutes, skipped_at, held_at')
        .in('service_id', upcomingIds)
      if (error) throw error
      return z
        .array(
          z.object({
            service_id: z.string(),
            start_time: z.string(),
            duration_minutes: z.number().nullable(),
            added_minutes: z.number().nullable().optional(),
            skipped_at: z.string().nullable().optional(),
            held_at: z.string().nullable().optional(),
          }),
        )
        .parse(data)
    },
    enabled: upcomingIds.length > 0,
  })

  const sessionsByService = useMemo(() => {
    const byService = new Map<string, SessionTiming[]>()
    for (const row of sessionsQuery.data ?? []) {
      byService.set(row.service_id, [
        ...(byService.get(row.service_id) ?? []),
        { id: `${row.service_id}-${row.start_time}`, ...row },
      ])
    }
    return byService
  }, [sessionsQuery.data])
  const windowFor = useMemo(() => {
    const windows = new Map<string, { from: number; to: number }>()
    for (const [serviceId, rows] of sessionsByService) {
      const bounds = serviceBounds(rows)
      if (bounds) windows.set(serviceId, bounds)
    }
    return windows
  }, [sessionsByService])

  // A service is finished when its last session's end has passed — the
  // running order already says so, and nothing has to be marked or
  // remembered for it to be true.
  //
  // Or when End service was pressed: that is the moment the service page and
  // the database treat it as over, so this list must not keep it upcoming.
  //
  // And not while somebody is holding it open — a session marked not
  // started, the service marked not ended. All of it is the one rule
  // (serviceStanding); this list used to work the end out for itself, and
  // filed a service under Finished with a session still waiting to start.
  const finishedIds = useMemo(() => {
    const done = new Set<string>()
    for (const service of visibleServices) {
      const standing = serviceStanding(sessionsByService.get(service.id) ?? [], clock, service.ended_at, service.end_held_at)
      if (standing.state === 'done') done.add(service.id)
    }
    return done
  }, [sessionsByService, clock, visibleServices])

  /*
   * Everything still to come in the next year.
   *
   * This used to stop at a count (six, by default) on the grounds that the
   * calendar above already showed the month. With services that repeat,
   * a count is the wrong unit: six weeks of Sunday services filled it and
   * the Christmas service somebody had already planned was nowhere on the
   * page. A year is how far the diary looks ahead too.
   */
  const upcomingHorizon = addDays(today, 365)
  const upcoming = useMemo(
    () =>
      visibleServices
        .filter((s) => s.date >= today && s.date <= upcomingHorizon && !finishedIds.has(s.id))
        // By day, then by when it actually starts — two services on one
        // Sunday should read morning before evening, which alphabetical
        // order by name does not promise.
        .sort(
          (a, b) =>
            a.date.localeCompare(b.date) ||
            (windowFor.get(a.id)?.from ?? Infinity) - (windowFor.get(b.id)?.from ?? Infinity) ||
            a.service_type.localeCompare(b.service_type),
        ),
    [visibleServices, today, upcomingHorizon, windowFor, finishedIds],
  )

  // What has already happened this week, most recent first. Anything that
  // ended before the last Tuesday is simply not here: the list empties on
  // the same clock as the message board rather than growing for ever.
  const finished = useMemo(() => {
    const since = lastWeeklyClear(new Date(), settings.board_clear_dow)
    return visibleServices
      .filter(
        (s) =>
          finishedIds.has(s.id) &&
          (s.ended_at ? Date.parse(s.ended_at) : (windowFor.get(s.id)?.to ?? 0)) >= since,
      )
      // Latest day first, but each day in its running order — English
      // before Malayalam, not the one that ended last first.
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) ||
          (windowFor.get(a.id)?.from ?? Infinity) - (windowFor.get(b.id)?.from ?? Infinity),
      )
  }, [visibleServices, finishedIds, windowFor, settings])

  // Two services on one Sunday are one day with two services in it, not
  // two unrelated rows that happen to repeat a date. Saying the date once
  // is both shorter and truer.
  // The four sections every page with services uses. Finished here keeps
  // its own rule — this week's, clearing on the board's day — and the
  // rest is split from Upcoming: today, the next service day, and on.
  // Upcoming stops at the church's span (0223, three weeks out of the
  // box); today and the next service day show whatever it is.
  const listedThrough = addDays(today, settings.planner_upcoming_days)
  const sections = useMemo(() => {
    const ahead = upcoming.filter((s) => s.date > today)
    const nextDate = ahead[0]?.date
    return {
      today: upcoming.filter((s) => s.date === today),
      next: ahead.filter((s) => s.date === nextDate),
      upcoming: ahead.filter((s) => s.date !== nextDate && s.date <= listedThrough),
      finished,
    }
  }, [upcoming, finished, today, listedThrough])

  function shiftMonth(delta: number) {
    setCursor(({ year, month }) => {
      const d = new Date(year, month + delta, 1)
      return { year: d.getFullYear(), month: d.getMonth() }
    })
  }

  const weeks = monthGrid(cursor.year, cursor.month)

  return (
    <div>
      {standalone && (
      <PageHeader
        title="Service Planner"
        description={
          canCreate
            ? 'Tap a service to open its running order.'
            : 'Tap a service to open its running order. Upcoming services appear here once they are scheduled.'
        }
        action={
          canCreate && (
            /* The only way to start a service. It used to live in the
               sidebar; the sidebar is now a dock of destinations, and an
               action is not a destination — so it belongs here, where the
               design puts every page's one primary action. */
            <ActionButton onClick={() => openCreate()} glyph={<span aria-hidden="true">+</span>}>
              New service
            </ActionButton>
          )
        }
      />
      )}
      <Lifespan page="planner" className="mb-4" />

      <QueryState isLoading={servicesQuery.isLoading} error={servicesQuery.error}>
        <section className="mt-6 rounded-[var(--radius-card)] bg-surface-lowest hairline p-4 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            {/* A size down on the narrowest phones, so "September 2026" stays on
                one line beside the three buttons that will not shrink. */}
            <div className="min-w-0 text-headline-md max-[400px]:text-headline-sm">{monthTitle(cursor.year, cursor.month)}</div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Previous month"
                className="tap-square rounded-full hairline px-2.5 py-1.5 text-body-sm text-on-surface hover:border-secondary"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => setCursor({ year: now.getFullYear(), month: now.getMonth() })}
                className="tap-square rounded-full hairline px-2.5 py-1.5 text-body-sm text-on-surface hover:border-secondary"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Next month"
                className="tap-square rounded-full hairline px-2.5 py-1.5 text-body-sm text-on-surface hover:border-secondary"
              >
                ›
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-px overflow-hidden rounded-md border border-border-subtle bg-border-subtle">
            {WEEKDAYS.map((d) => (
              <div
                key={d}
                className={`bg-surface-lowest px-1 py-2 text-center font-mono text-label-sm ${d === 'Sun' ? 'text-accent-blue-soft' : 'text-on-surface-variant'}`}
              >
                {d}
              </div>
            ))}
            {weeks.flat().map((cell) => {
              const dayServices = servicesByDate.get(cell.iso) ?? []
              const isToday = cell.iso === today
              return (
                <div
                  key={cell.iso}
                  className={`relative min-h-16 p-1 sm:min-h-20 ${cell.inMonth ? 'bg-surface-lowest' : 'bg-surface'}`}
                >
                  {/* The whole square starts a service on that day. It is a
                      real button behind the content rather than a click
                      handler on the square, so it can be tabbed to and
                      announces which day it means; the service chips sit
                      above it and take their own clicks. */}
                  {canCreate && (
                    <button
                      type="button"
                      onClick={() => openCreate(cell.iso)}
                      aria-label={`New service on ${formatServiceDay(cell.iso)}`}
                      title={`New service on ${formatServiceDay(cell.iso)}`}
                      className="absolute inset-0 z-0 rounded-sm transition-colors duration-200 hover:bg-surface-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
                    />
                  )}
                  <div
                    className={`pointer-events-none relative z-10 mx-auto flex h-6 w-6 items-center justify-center rounded-full font-mono text-label-sm ${
                      isToday ? 'bg-primary text-on-primary' : cell.inMonth ? 'text-on-surface-variant' : 'text-on-surface-faint'
                    }`}
                  >
                    {cell.day}
                  </div>
                  {/*
                    A seventh of a phone is 50px, which turns every service
                    name into "S…" — a chip that says nothing and cannot be
                    read. So below `sm` the day carries dots instead: the
                    calendar's job there is to say which days have
                    something on, and the agenda underneath — where the
                    names have a whole line each — says what.
                  */}
                  <div className="pointer-events-none relative z-10 mt-1 flex flex-wrap justify-center gap-1 sm:flex-col sm:flex-nowrap sm:justify-start">
                    {dayServices.map((s) => {
                      // Green once it has happened, blue while it is still
                      // to come — the same two colours the lists below
                      // use, so the calendar and the agenda never disagree
                      // about what is behind you.
                      const tone = finishedIds.has(s.id)
                        ? {
                            chip: 'bg-[color-mix(in_oklab,var(--color-accent-green)_20%,transparent)] text-accent-green-soft hover:opacity-90',
                            dot: 'bg-accent-green',
                          }
                        : s.date < today
                          ? {
                              chip: 'bg-surface-container text-on-surface-variant',
                              dot: 'bg-on-surface-faint',
                            }
                          : {
                              chip: 'bg-secondary text-on-primary hover:opacity-90',
                              dot: 'bg-secondary',
                            }
                      return (
                        <Fragment key={s.id}>
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 rounded-full sm:hidden ${tone.dot}`}
                          />
                          {/* A tablet's seventh is about 90px: a long word takes a
                              hyphen there rather than leaving one letter on a line. */}
                          <button
                            type="button"
                            onClick={() => navigate(`/service-planner/${s.id}`)}
                            title={`${s.service_type} — ${s.date}`}
                            className={`pointer-events-auto hidden w-full hyphens-auto break-words rounded-sm px-1 py-1 text-left text-label-sm font-medium sm:block lg:px-1.5 ${tone.chip}`}
                          >
                            {s.service_type}
                          </button>
                        </Fragment>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
          {legend}
        </section>

        {canCreate && creating && (
          <Overlay onDismiss={closeCreate} label="New service">
            <form
              onSubmit={handleCreate}
              className="w-full max-w-lg rounded-[var(--radius-shell)] bg-surface-lowest p-6 shadow-[var(--shadow-lifted)] ring-1 ring-black/10 dark:ring-white/12"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 id="new-service-title" className="text-headline-md">
                  New service
                </h2>
                {can('svc.templates') && (
                  <Link
                    to="/service-planner/templates"
                    className="shrink-0 text-body-sm font-medium text-accent-blue-soft"
                  >
                    Manage templates ›
                  </Link>
                )}
              </div>
              <p className="mt-1 text-body-sm text-on-surface-variant">
                Start from a template to get the usual running order pre-filled, or Blank to build
                it yourself.
              </p>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div ref={newForm.at('date')} className="flex flex-col gap-2">
                <Field required label="Date">
                  <DateField value={newDate} onChange={setNewDate} label="Date of the service" {...newForm.marked('date')} />
                </Field>
                <Reason id={newForm.reasonId('date')} text={newForm.of('date')} />
                </div>
                <div ref={newForm.at('type')} className="flex flex-col gap-2">
                <Field required label="Service type">
                  <input
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                    placeholder="English, Malayalam…"
                    className={`${inputClasses} ${newForm.of('type') ? 'field-error' : ''}`}
                    {...newForm.marked('type')}
                  />
                </Field>
                <Reason id={newForm.reasonId('type')} text={newForm.of('type')} />
                </div>
                <Field label="Template" className="sm:col-span-2">
                  <Select
                    value={templateId}
                    onChange={handleTemplateChange}
                    options={[
                      { value: '', label: 'Blank' },
                      ...(templatesQuery.data ?? []).map((t) => ({ value: t.id, label: t.name })),
                    ]}
                  />
                </Field>
                {canRepeat && (
                  <Field label="Repeats" className="sm:col-span-2">
                    <Select
                      value={repeat}
                      onChange={(value) => setRepeat(value as RepeatChoice)}
                      options={repeatOptions(newDate)}
                    />
                  </Field>
                )}
              </div>

              {/* Said before anything is made: which dates, how far ahead,
                  and that each one stands on its own. A repeat somebody
                  misread is eight services to delete by hand. */}
              {repeat !== 'none' && (
                <div className="mt-4 rounded-[var(--radius-chip)] bg-raised px-3.5 py-3 text-body-sm text-on-surface-variant">
                  {newDate ? (
                    <p>
                      <span className="text-on-surface">
                        {upcomingRepeats(newDate, repeat)
                          .map((d) => formatRange(d, null, today))
                          .join(', ')}
                        …
                      </span>
                    </p>
                  ) : (
                    <p className="text-on-surface">Pick the first date to see when it repeats.</p>
                  )}
                  <p className="mt-1">
                    Keeps the next eight weeks filled, until you stop it. Each one is its own
                    service — change or delete one and the others stay as they are.
                  </p>
                </div>
              )}

              <PutRight title="Not created yet:" faults={newForm.faults} onGo={newForm.goTo} className="mt-4" />
              {createError && (
                <p className="mt-4 rounded-xl bg-error-container px-3.5 py-2.5 text-body-sm text-on-error-container">
                  {createError}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeCreate}
                  className="rounded-full px-4 py-2.5 text-body-sm font-medium text-on-surface ring-1 ring-black/8 transition-[background-color,color,box-shadow,opacity,transform] duration-200 ease-[var(--ease-glide)] hover:ring-black/20 dark:ring-white/10"
                >
                  Cancel
                </button>
                <ActionButton
                  type="submit"
                  disabled={createService.isPending}
                  glyph="+"
                >
                  {createService.isPending
                    ? 'Creating'
                    : repeat === 'none'
                      ? 'Create service'
                      : 'Create repeating service'}
                </ActionButton>
              </div>
            </form>
          </Overlay>
        )}

        <ServiceSections
          sections={sections}
          finishedId="finished-services"
          finishedAside={
            <span className="font-mono text-label-sm text-on-surface-faint">
              Clears every {WEEKDAY_NAMES[settings.board_clear_dow]}
            </span>
          }
          render={(list, isFinishedSection) => (
            <div className="flex flex-col gap-5">
              {groupByDate(list).map(([date, services]) => (
                <DayGroup
                  key={date}
                  date={date}
                  services={services}
                  windowFor={windowFor}
                  finished={isFinishedSection}
                  onOpen={(id) => navigate(`/service-planner/${id}`)}
                />
              ))}
            </div>
          )}
        />
      </QueryState>

      <UnsavedChangesDialog
        blocker={blocker}
        message="This service hasn’t been created yet. Leaving now discards what you’ve entered."
      />
    </div>
  )
}

/** Services under the day they happen on, in the order they were given. */
function groupByDate(services: Service[]): [string, Service[]][] {
  const days = new Map<string, Service[]>()
  for (const service of services) {
    days.set(service.date, [...(days.get(service.date) ?? []), service])
  }
  return [...days.entries()]
}

/**
 * One day, and everything on in it.
 *
 * The date is the group's, not each row's: repeating "Sun · 2026-08-30"
 * under two services made them look like two separate days that happened
 * to collide, and left the reader comparing dates to work out that they
 * are the same morning. Said once at the top, the rows underneath are
 * free to be what actually distinguishes them — the name and the time.
 *
 * A finished day is green rather than blue. The blue accent is this app's
 * "here is where you are going"; green is its "this is done", the same
 * colour a signed-off checklist and a completed session already use, so a
 * glance down the page separates what happened from what is still to
 * come without reading a word.
 */
function DayGroup({
  date,
  services,
  windowFor,
  finished = false,
  onOpen,
}: {
  date: string
  services: Service[]
  windowFor: Map<string, { from: number; to: number }>
  finished?: boolean
  onOpen: (serviceId: string) => void
}) {
  const d = agendaDate(date)

  return (
    <div className="flex gap-4">
      <div
        className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-md ${
          finished
            ? 'bg-[color-mix(in_oklab,var(--color-accent-green)_14%,transparent)] text-accent-green-soft'
            : 'bg-secondary/10 text-accent-blue-soft'
        }`}
      >
        <span className="font-mono text-label-sm leading-none">{d.month}</span>
        <span className="text-headline-md leading-tight">{d.day}</span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          {/* The date in words, as every other page writes it — not
              "Sun 2026-10-04". */}
          <span className="text-body-md font-medium text-on-surface">{formatServiceDay(date)}</span>
          {services.length > 1 && (
            <span className="font-mono text-label-sm text-on-surface-faint">
              · {services.length} services
            </span>
          )}
        </div>

        <ul className="mt-2 flex flex-col gap-2">
          {services.map((service) => {
            const runWindow = windowFor.get(service.id)
            return (
              <li key={service.id}>
                <button
                  type="button"
                  onClick={() => onOpen(service.id)}
                  className={`flex w-full items-center gap-4 rounded-[var(--radius-card)] bg-surface-lowest p-4 text-left transition-colors ${
                    finished
                      ? 'shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-accent-green)_20%,transparent)] hover:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-accent-green)_40%,transparent)]'
                      : 'hairline hover:border-secondary'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-8 w-0.5 shrink-0 rounded-full ${
                      finished ? 'bg-accent-green' : 'bg-secondary'
                    }`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block break-words font-medium text-on-surface">
                      {service.service_type}
                    </span>
                    <span className="mt-0.5 block font-mono text-label-sm text-on-surface-faint tabular">
                      {runWindow
                        ? `${formatTime(new Date(runWindow.from).toISOString())} – ${formatTime(
                            new Date(runWindow.to).toISOString(),
                          )}`
                        : 'No running order yet'}
                    </span>
                  </span>
                  <span className="shrink-0 text-on-surface-variant">›</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
