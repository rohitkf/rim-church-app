import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { supabase } from '../lib/supabaseClient'
import { notRead } from '../lib/notRead'
import { celebrationDate, fetchBirthDates } from '../lib/birthDates'
import { useAuth } from '../auth/AuthContext'
import { usePermissions } from '../lib/usePermissions'
import { QueryState } from '../components/QueryState'
import { SearchField } from '../components/SearchField'
import { matchScore, tokensOf } from '../lib/searchMatch'
import { ActionButton, Field, FieldGroup, Overlay, PageHeader, SegmentedControl, inputClasses } from '../components/Surface'
import { fetchDepartments, fetchServices } from '../lib/queries'
import { monthGrid, monthTitle, todayIso } from '../lib/monthGrid'
import { formatServiceDay } from '../lib/sunday'
import { useErrorText } from '../lib/useErrorText'
import { TeamMark } from '../components/TeamMark'
import { LinkedText } from '../components/LinkedText'
import { webAddress } from '../lib/links'
import {
  KIND_LABEL,
  buildDiary,
  byDay,
  diaryTime,
  diaryTimes,
  type DiaryEntry,
  teamsOf,
  linksOf,
  linkLabel,
  type DiaryEvent,
  type DiaryKind,
} from '../lib/churchDiary'
import { fetchEvents, pastDiaryEntries } from '../lib/churchEvents'
import { useAppSettings, useDisplay } from '../lib/appSettings'
import { daysWords } from '../lib/recycleBin'
import { showToast } from '../lib/toast'
import { Select } from '../components/Select'
import { DateRangePicker } from '../components/DateRangePicker'
import { DateField, TimeField } from '../components/DateTimeFields'
import { defaultUntil, occurrences, rangeIsRepeatPeriod, repeatChoices, repeatWords, shiftRun, type RepeatRule } from '../lib/eventRepeat'
import { dayCount, formatRange } from '../lib/dateRange'
import { useConfirmAction } from '../components/ConfirmAction'
import { FinishedServices } from '../components/FinishedServices'
import { Lifespan } from '../components/Lifespan'
import { ServicesView } from './ServicePlannerIndexPage'
import { usePageAccess } from '../lib/usePageAccess'
import { ShowMore } from '../components/ShowMore'
import { FIRST_PAGE, NEXT_PAGE, firstDays, moreWords } from '../lib/showMore'
import { PutRight, Reason, Refused } from '../components/PutRight'
import { usePutRight, type Fault } from '../lib/usePutRight'
import { Named } from '../components/Named'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const personSchema = z.object({
  id: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  dob: z.string().nullable(),
  anniversary: z.string().nullable(),
})

async function fetchPeople() {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, first_name, last_name, anniversary')
  if (error) throw error
  // The day of everybody's birthday, the year only where it is yours to
  // know (birth_dates, 0256): profiles.dob is closed (0257).
  const dates = await fetchBirthDates()
  return z
    .array(personSchema.omit({ dob: true }))
    .parse(data)
    .map((p) => ({ ...p, dob: celebrationDate(dates.get(p.id)) }))
}

const coupleSchema = z.object({ a: z.string(), b: z.string() })

/**
 * Who is married to whom (0152), so a couple's anniversary is drawn once.
 *
 * Until that migration is on the database the call fails; the diary then
 * draws each person's anniversary on its own, as it always did, rather
 * than losing the whole page over a nicety.
 */
async function fetchCouples() {
  const { data, error } = await supabase.rpc('married_couples')
  if (error) return []
  return z.array(coupleSchema).parse(data ?? [])
}

/**
 * The dot a day wears in the calendar, and the chip a row wears in the list.
 *
 * Four kinds, four hues, and no two of them the same one: an anniversary
 * used to wear the secondary blue and a service the primary blue, which
 * are a shade apart and read as one colour in a list — so the legend
 * claimed a distinction the rows did not make. Anniversaries are indigo
 * now, leaving blue to mean "a service" alone.
 */
/*
 * Meetings are a category of their own on this page: a weekly prayer
 * meeting is a different thing to look for from a one-off workday.
 * Underneath they are still events — read, edited and removed as events.
 * Which one an entry is was worked out from whether it repeats (0234); it
 * is the maker's choice now, stored on the entry (0262). The key stays
 * 'repeating' (the address says ?show=meetings) so saved links still work.
 */
type Category = DiaryKind | 'repeating'

const categoryOf = (entry: DiaryEntry): Category => (entry.kind === 'event' && entry.meeting ? 'repeating' : entry.kind)

// The two kinds somebody adds, as the church uses them (November 2026): an
// Event is a one-off — a conference, a workday, a leaders' meeting called
// for one evening — and a Regular meeting is what happens every week or
// month. They were "Event" and "Meeting", and every one-off with Meeting
// in its name was filed, rightly, under Event: the words asked what the
// thing was called when the question was how often it happens.
const CATEGORY_LABEL: Record<Category, string> = { ...KIND_LABEL, repeating: 'Regular' }

const PLURAL: Record<Category, string> = {
  service: 'Services',
  birthday: 'Birthdays',
  anniversary: 'Anniversaries',
  event: 'Events',
  repeating: 'Regular meetings',
}

const KIND_TONE: Record<Category, { dot: string; chip: string }> = {
  repeating: { dot: 'bg-accent-teal', chip: 'bg-accent-teal/15 text-accent-teal-soft' },
  birthday: { dot: 'bg-accent-orange', chip: 'bg-accent-orange/15 text-accent-orange-soft' },
  anniversary: {
    dot: 'bg-accent-indigo',
    chip: 'bg-[color-mix(in_oklab,var(--color-accent-indigo)_18%,transparent)] text-accent-indigo-soft',
  },
  service: { dot: 'bg-primary', chip: 'bg-primary/15 text-accent-blue-soft' },
  event: { dot: 'bg-accent-green', chip: 'bg-accent-green/15 text-accent-green-soft' },
}

/** A write that reaches no row is no error to the database: the event has gone, or is not theirs to change. */
function landed(res: { data: unknown[] | null; error: unknown }, said = 'Nothing was changed. The event may have been removed already, or is not yours to change.') {
  if (res.error) throw res.error
  if (!res.data?.length) throw Object.assign(new Error(said), { code: 'P0001' })
}
const NOT_ALL = 'Some of them were not changed. They may have been removed already, or are not yours to change.'

/**
 * One line of the diary.
 *
 * The same row draws what is coming and what has been: a past event is
 * still an event somebody added, can still be corrected, and still has to
 * say whose it was. Two renderings of it would have drifted the first time
 * one of them gained a chip.
 */
function DiaryRow({
  entry,
  today,
  past = false,
  canEdit,
  onRead,
  onEdit,
  onRemove,
}: {
  entry: DiaryEntry
  today: string
  /** Over, rather than coming: changes what the run chip can truthfully say. */
  past?: boolean
  canEdit: (entry: DiaryEntry) => boolean
  onRead: (entry: DiaryEntry) => void
  onEdit: (entry: DiaryEntry) => void
  onRemove: (entry: DiaryEntry) => void
}) {
  const body = entry.couple ? (
    // A couple's anniversary is one occasion with two people in it: the
    // occasion as the title, and the two of them underneath.
    <div className="flex w-full flex-col gap-1.5">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-label-sm ${KIND_TONE.anniversary.chip}`}
        >
          Wedding anniversary
        </span>
        {entry.detail && (
          <span className="min-w-0 break-words text-body-sm text-on-surface-variant">
            {entry.detail}
          </span>
        )}
      </div>
      <span className="min-w-0 break-words text-body-md font-medium text-on-surface">
        <Named text={entry.couple[0]} /> <span className="text-on-surface-variant">&amp;</span> <Named text={entry.couple[1]} />
      </span>
    </div>
  ) : (
    <div className="flex w-full flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="min-w-0 break-words text-body-md font-medium text-on-surface">
        <Named text={entry.title} />
      </span>
      <span
        className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-label-sm ${KIND_TONE[categoryOf(entry)].chip}`}
      >
        {CATEGORY_LABEL[categoryOf(entry)]}
      </span>
      {/* A run says which day of itself this is, or the same name on five
          days reads as five events somebody entered by mistake. Once it is
          over there is no day of it to be on, so it says how long it ran. */}
      {/* One of a repeating series says so, rather than which day of a
          run it is: "Day 3 of 29" on a weekly meeting read as one long one. */}
      {entry.repeats && (
        <span className="shrink-0 rounded-full bg-raised-strong px-2 py-0.5 font-mono text-label-sm text-on-surface-variant">
          {entry.repeats.charAt(0).toUpperCase() + entry.repeats.slice(1)}
        </span>
      )}
      {entry.span && !entry.repeats && (
        <span className="shrink-0 rounded-full bg-raised-strong px-2 py-0.5 font-mono text-label-sm text-on-surface-variant">
          {past ? `${entry.span.of} days` : `Day ${entry.span.day} of ${entry.span.of}`} ·{' '}
          {formatRange(entry.span.from, entry.span.to, today)}
        </span>
      )}
      {/* A team's colour is a dot by the words, not a bar before the
          title: the bar pushed a team's events out of line with the rest. */}
      {entry.detail && (
        <span className="min-w-0 break-words text-body-sm text-on-surface-variant">
          {entry.color && (
            <span
              aria-hidden="true"
              className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle"
              style={{ backgroundColor: entry.color }}
            />
          )}
          {entry.detail}
        </span>
      )}
      {/* "Anything else", where it can be seen without opening the event:
          all of it, as it was typed. Its links are tappable on the event
          itself; the row is one button, and a link can't sit inside one. */}
      {entry.notes && (
        <p className="w-full whitespace-pre-line break-words text-body-sm text-on-surface-variant">
          {entry.notes}
        </p>
      )}
    </div>
  )

  return (
    <li className="rounded-[var(--radius-row)] bg-surface-lowest p-3.5 hairline">
      {entry.href ? (
        <Link to={entry.href} className="block hover:opacity-90">
          {body}
        </Link>
      ) : entry.kind === 'event' ? (
        <button
          type="button"
          onClick={() => onRead(entry)}
          aria-label={`${entry.title} — see the details`}
          className="block w-full text-left hover:opacity-90"
        >
          {body}
        </button>
      ) : (
        body
      )}
      {/* Whose idea it was, said quietly — an event with no name on it
          invites "who put this here?" every time somebody reads it. */}
      {(entry.addedBy || canEdit(entry) || !!entry.links?.length) && (
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-label-sm text-on-surface-faint">
            {entry.addedBy ? `Added by ${entry.addedBy}` : ''}
          </span>
          {(canEdit(entry) || !!entry.links?.length) && (
            <span className="flex flex-wrap items-center justify-end gap-x-3">
              {/* Straight to the meeting, without opening the event first. */}
              {entry.links?.map((link, i) => (
                <a
                  key={`${link.url}-${i}`}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="tap inline-flex items-center text-label-md font-medium text-accent-blue-soft hover:underline"
                >
                  {linkLabel(link)}
                </a>
              ))}
              {canEdit(entry) && (
                <>
                  <button
                    type="button"
                    onClick={() => onEdit(entry)}
                    className="tap text-label-md text-on-surface-faint hover:text-accent-blue-soft hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(entry)}
                    className="tap text-label-md text-on-surface-faint hover:text-error hover:underline"
                  >
                    Remove
                  </button>
                </>
              )}
            </span>
          )}
        </div>
      )}
    </li>
  )
}

/** Days of the diary, each saying its date once and then what is on it. */
function DiaryDays({
  days,
  today,
  past = false,
  ...row
}: {
  days: [string, DiaryEntry[]][]
  today: string
  past?: boolean
  canEdit: (entry: DiaryEntry) => boolean
  onRead: (entry: DiaryEntry) => void
  onEdit: (entry: DiaryEntry) => void
  onRemove: (entry: DiaryEntry) => void
}) {
  return (
    <div className="mt-3 flex flex-col gap-5">
      {days.map(([date, entries]) => (
        <div key={date}>
          <div className="font-mono text-label-sm text-on-surface-faint">
            {date === today ? 'Today' : formatServiceDay(date)}
          </div>
          <ul className="mt-2 flex flex-col gap-2">
            {entries.map((entry) => (
              <DiaryRow key={entry.id} entry={entry} today={today} past={past} {...row} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

/**
 * Everything the church has a date for.
 *
 * Birthdays and anniversaries used to be a panel on the dashboard — seen by
 * whoever happened to look that morning and gone by the afternoon — and
 * services lived on the planner. Neither answers "what is on in March", which
 * is the question a diary exists for. So: one month at a glance, one list
 * underneath, and the things somebody decides on can be added to it.
 */
export function EventsPage() {
  const { session } = useAuth()
  // Whose events somebody may add, change or remove is the church's to say
  // (Settings › Access & Privileges): a team's, or — "Everywhere" — any,
  // including the church's own, which belong to no team.
  const { can } = usePermissions()
  const everywhere = can('svc.events')
  // The services' own view, and starting one, are the Service Planner's
  // (its page level, and svc.manage): this page hosts them since the two
  // became one (ServicesView).
  const { canOpen } = usePageAccess()
  const plansServices = canOpen('/service-planner')
  const startsServices = plansServices && can('svc.manage')
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const today = todayIso()
  const keepPastDays = useDisplay().windows.diaryPastDays
  // An event is listed for as long as the page looks back, and no longer than it is kept.
  const pastDaysShown = Math.min(keepPastDays, useAppSettings().church_event_retention_days ?? Infinity)
  const now = new Date()

  const [cursor, setCursor] = useState({ year: now.getFullYear(), month: now.getMonth() })
  const [adding, setAdding] = useState(false)
  /** The day whose cell opened the form, when one did: a service started from there is on that day. */
  const [tapped, setTapped] = useState<string | null>(null)
  /**
   * The event being changed, or null when the form is adding a new one.
   *
   * One form for both: an edit that looked different from an add would be
   * a second place for the same eight fields to drift apart.
   */
  const [editing, setEditing] = useState<DiaryEvent | null>(null)
  /*
   * The event somebody has opened to read.
   *
   * A diary row is one line — a name, a chip, a time — because a list of
   * twenty of them has to be scannable. Everything else an event carries
   * (where it is, whose it is, what was written under "anything else") had
   * nowhere to be read, so it was typed in and never seen again.
   */
  const [reading, setReading] = useState<DiaryEvent | null>(null)
  /** The repeat being added, one id for as long as the form is open: a second press is the same repeat. */
  const newSeries = useRef<string | null>(null)

  const [title, setTitle] = useState('')
  /**
   * Event or Regular meeting (stored as 'event' | 'meeting', 0262): the
   * person adding it says which, first, and the form is the one for it.
   * Null while adding is the first step, where the two are offered.
   */
  const [category, setCategory] = useState<'event' | 'meeting' | null>(null)
  /** An Event that happens more than once: the repeat settings are shown. */
  const [moreThanOnce, setMoreThanOnce] = useState(false)
  const [date, setDate] = useState('')
  /** The last day, when it runs on. Null is the single-day majority. */
  const [endDate, setEndDate] = useState<string | null>(null)
  const [startTime, setStartTime] = useState('')
  /** When it finishes (0236) — on its last day, for a run. */
  const [endTime, setEndTime] = useState('')
  const [location, setLocation] = useState('')
  /** Its links (0240): a name to show and where each goes. */
  const [links, setLinks] = useState<{ label: string; url: string }[]>([])
  const [details, setDetails] = useState('')
  /** Which teams it is for (0237); none is all teams. */
  const [departmentIds, setDepartmentIds] = useState<string[]>([])
  /** How a new event repeats (0234), and its last date; '' for a one-off. */
  const [repeat, setRepeat] = useState<RepeatRule | ''>('')
  const [until, setUntil] = useState('')
  /** No end date (0235): a series row keeps it going, six months ahead. */
  const [noEnd, setNoEnd] = useState(false)
  /** A range picked under When for a repeat, taken as how long it repeats for. */
  const [rangeAsUntil, setRangeAsUntil] = useState(false)
  /** Changing one of a series or a day of a run: just it, it and every one after, or all of it (0263). */
  const [scope, setScope] = useState<'one' | 'following' | 'all'>('one')
  /** Which day of a run the form was opened from (0263); a run's own first day otherwise. */
  const [editingDay, setEditingDay] = useState<string | null>(null)
  /** And the day the card was opened from, so its Edit keeps it. */
  const [readingDay, setReadingDay] = useState<string | null>(null)
  /** A series event or a run somebody asked to remove: which ones, from which day. */
  const [removing, setRemoving] = useState<DiaryEvent | null>(null)
  const [removingDay, setRemovingDay] = useState<string | null>(null)

  const { ask, dialog } = useConfirmAction()
  /** An event over several days that is still one row (0263 splits it when a day is changed alone). */
  const isRun = (row: DiaryEvent) => !row.series_id && !!row.ends_on && row.ends_on > row.event_date
  /** The days of a run, split into a row each (0263): a 'daily' series, still one event. */
  const isSplitRun = (row: DiaryEvent) => !!row.series_id && row.repeat_rule === 'daily'
  /** Split a run into a row per day, once, and the days of it with their rows. */
  const splitRun = async (row: DiaryEvent): Promise<{ id: string; event_date: string }[]> => {
    let series = row.series_id ?? null
    if (isRun(row)) {
      const { data, error: splitError } = await supabase.rpc('event_run_split', { p_event: row.id })
      if (splitError) throw splitError
      series = data as string
    }
    const { data: days, error: readError } = await supabase
      .from('church_events')
      .select('id, event_date')
      .eq('series_id', series!)
      .order('event_date')
    if (readError) throw readError
    return (days ?? []) as { id: string; event_date: string }[]
  }
  // One day, an end at or before the start: the database refuses it (0236), so the form says so first.
  // Each typed address as it will be stored; a row with no address is dropped.
  const linksTyped = links.map((l) => ({ label: l.label.trim() || null, url: webAddress(l.url) }))
  const badLink = linksTyped.some((l) => l.url === false)
  const linksToSave = linksTyped.flatMap((l) => (typeof l.url === 'string' ? [{ label: l.label, url: l.url }] : []))
  const endsBeforeItStarts = !!startTime && !!endTime && !(endDate && endDate > date) && endTime <= startTime

  const peopleQuery = useQuery({ queryKey: ['diary-people'], queryFn: fetchPeople })
  const couplesQuery = useQuery({ queryKey: ['married-couples'], queryFn: fetchCouples })
  const servicesQuery = useQuery({ queryKey: ['services'], queryFn: fetchServices })
  const eventsQuery = useQuery({ queryKey: ['church-events'], queryFn: fetchEvents })
  // Series that go on with no end date (0235), still running.
  const openSeriesQuery = useQuery({
    queryKey: ['church-events', 'open-series'],
    queryFn: async () => {
      const { data, error } = await supabase.from('church_event_series').select('id').is('stopped_at', null)
      if (error) throw error
      return new Set((data ?? []).map((r: { id: string }) => r.id))
    },
  })
  const isOpenSeries = (seriesId: string | null | undefined) => !!seriesId && !!openSeriesQuery.data?.has(seriesId)
  const departmentsQuery = useQuery({ queryKey: ['departments'], queryFn: fetchDepartments })

  // Which teams this person may file an event under. Somebody who reaches
  // everywhere may use any, including none — a church event belongs to the church.
  const myTeams = useMemo(
    () => (departmentsQuery.data ?? []).filter((d) => can('svc.events', { departmentId: d.id })),
    [departmentsQuery.data, can],
  )
  const canAdd = everywhere || myTeams.length > 0
  // Changing one is for whoever may add events for every team on it (0237).
  const mayChange = (row: Pick<DiaryEvent, 'department_id' | 'department_ids'>) => {
    const ids = row.department_ids?.length ? row.department_ids : row.department_id ? [row.department_id] : []
    return ids.length === 0
      ? can('svc.events', { departmentId: null })
      : ids.every((departmentId) => can('svc.events', { departmentId }))
  }
  // Somebody who may not add for the whole church has to say whose it is.
  const noTeamChosen = !everywhere && departmentIds.length === 0

  const diary = useMemo(() => {
    const entries = buildDiary({
      people: peopleQuery.data ?? [],
      couples: couplesQuery.data ?? [],
      services: servicesQuery.data ?? [],
      events: eventsQuery.data ?? [],
      today,
      // The calendar dots the days something was on as well as the days
      // something is on: a month you can page back into that shows
      // nothing ever happened in it is a calendar lying by omission.
      includePast: true,
    })
    // A service's row opens its running order, for whoever may open one:
    // nobody else is offered a link to a page that would turn them away.
    if (plansServices) return entries
    return entries.map((e) => (e.kind === 'service' ? { ...e, href: undefined } : e))
  }, [peopleQuery.data, couplesQuery.data, servicesQuery.data, eventsQuery.data, today, plansServices])

  // One kind only, when somebody asks (?show=birthday): the calendar's
  // dots and both lists follow it, and the choice lives in the address so
  // a link to "the birthdays" opens on the birthdays.
  const [params, setParams] = useSearchParams()
  const showParam = params.get('show')
  // The address says ?show=meetings; inside, the category is 'repeating'.
  const asParam = (c: Category) => (c === 'repeating' ? 'meetings' : c)
  const fromParam = (p: string | null): Category | null =>
    p === 'meetings' ? 'repeating' : p && p in CATEGORY_LABEL && p !== 'repeating' ? (p as Category) : null
  const show = fromParam(showParam)
  // Services alone, for whoever plans them, is the planner's own view:
  // times, today and next, what finished this week, and New service.
  const servicesView = show === 'service' && plansServices
  /** Open the new-service form (it lives in the address, as it did on the planner), on the Services view. */
  const startService = (on?: string) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      next.set('show', 'service')
      next.set('new', '1')
      if (on) next.set('date', on)
      else next.delete('date')
      return next
    })
  // How much more than its first screen each list has been asked for, and for which kind (lib/showMore.ts).
  const [asked, setAsked] = useState<{ show: Category | null; upcoming: number; past: number }>({ show: null, upcoming: 0, past: 0 })
  const choose = (kind: Category | null) => {
    // Another kind is another list: it starts from its top, and so does this one when it is come back to.
    setAsked({ show: kind, upcoming: 0, past: 0 })
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (kind) next.set('show', asParam(kind))
        else next.delete('show')
        return next
      },
      { replace: true },
    )
  }
  /*
   * Finding one thing in a year of them: by what it is called, where or
   * when it is, or who added it. It narrows what the kind chosen above
   * already narrowed, and keeps the diary's order: a diary is read by date,
   * not by how well a name matched.
   */
  const [find, setFind] = useState('')
  const finding = tokensOf(find).length > 0
  const shown = useMemo(() => {
    const ofKind = show ? diary.filter((entry) => categoryOf(entry) === show) : diary
    if (!finding) return ofKind
    return ofKind.filter((entry) => matchScore(find, [{ text: entry.title, weight: 3 }, { text: entry.detail }, { text: entry.addedBy }]) !== null)
  }, [diary, show, find, finding])

  // Opened from somewhere else for one event (?event=<id>, the Dashboard's
  // View event): its card opens once it has loaded, and the address lets
  // go of it so closing the card and going back don't open it again.
  const askedFor = params.get('event')
  useEffect(() => {
    if (!askedFor || !eventsQuery.data) return
    const row = eventsQuery.data.find((ev) => ev.id === askedFor)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- opening what the address asked for, once
    if (row) setReading(row)
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('event')
        return next
      },
      { replace: true },
    )
  }, [askedFor, eventsQuery.data, setParams])

  const byDate = useMemo(() => {
    const map = new Map<string, DiaryEntry[]>()
    for (const entry of shown) map.set(entry.date, [...(map.get(entry.date) ?? []), entry])
    return map
  }, [shown])

  const days = useMemo(() => byDay(shown.filter((entry) => entry.date >= today)), [shown, today])

  /*
   * What has been, newest first.
   *
   * Drawn from the rows rather than from the diary above, because a run
   * that is over is one thing that happened and not seven: the diary
   * spreads it across every day it covered so the calendar can dot them,
   * and a list that did the same would read as seven identical events.
   */
  // Only events have a past here, so another kind on its own shows none.
  const pastDays = useMemo(
    () =>
      show && show !== 'event' && show !== 'repeating'
        ? []
        : byDay(
            pastDiaryEntries(eventsQuery.data ?? [], today, keepPastDays)
              .filter((e) => !show || categoryOf(e) === show)
              .filter((e) => !finding || matchScore(find, [{ text: e.title, weight: 3 }, { text: e.detail }, { text: e.addedBy }]) !== null),
          ).reverse(),
    [eventsQuery.data, today, keepPastDays, show, find, finding],
  )

  /*
   * A screen at a time (lib/showMore.ts). "Coming up" is a year of
   * birthdays, services and events — some hundred and ninety rows — and
   * the page ran to the length of all of them. Each list draws its first
   * few and the rest when asked.
   *
   * Kept with the kind it was asked for, so choosing another kind starts
   * that list from its top: "show more birthdays" is not an answer to
   * "show me the meetings".
   */
  const extra = asked.show === show ? asked : { show, upcoming: 0, past: 0 }
  // What was looked for is shown whole: "show more" is no answer to "where is it?".
  const upcoming = useMemo(() => firstDays(days, finding ? 10_000 : FIRST_PAGE + extra.upcoming), [days, extra.upcoming, finding])
  const past = useMemo(() => firstDays(pastDays, finding ? 10_000 : FIRST_PAGE + extra.past), [pastDays, extra.past, finding])
  const foundCount = days.reduce((n, [, entries]) => n + entries.length, 0) + pastDays.reduce((n, [, entries]) => n + entries.length, 0)

  const saveEvent = useMutation({
    mutationFn: async () => {
      const fields = {
        title: title.trim(),
        category: category ?? 'event',
        event_date: date,
        ends_on: endDate,
        start_time: startTime || null,
        end_time: endTime || null,
        location: location.trim() || null,
        links: linksToSave,
        details: details.trim() || null,
        department_id: departmentIds[0] ?? null,
        department_ids: departmentIds,
      }
      // `created_by` belongs to whoever put it in the diary and is not
      // rewritten by whoever corrects it later: the name on the row is a
      // fact about who decided, not about who last touched a field.
      const runDays = endDate && endDate > date ? Math.round((Date.parse(endDate) - Date.parse(date)) / 86_400_000) : 0
      const dayBefore = (iso: string) => new Date(Date.parse(iso) - 86_400_000).toISOString().slice(0, 10)
      // A save whose answer never came may have landed: what it made goes first, so the repeat is not in twice.
      const tried = newSeries.current
      const series = tried ?? crypto.randomUUID()
      if (tried) {
        const { error: rowsError } = await supabase.from('church_events').delete().eq('series_id', tried)
        if (rowsError) throw rowsError
        const { error: ruleError } = await supabase.from('church_event_series').delete().eq('id', tried)
        if (ruleError) throw ruleError
      }
      if (!editing && repeat) newSeries.current = series
      if (!editing && repeat && noEnd) {
        // No end date (0235): the series says what each time is, and the
        // database makes them six months ahead and keeps them that far.
        const { error: seriesError } = await supabase.from('church_event_series').insert({
          id: series,
          title: fields.title,
          category: fields.category,
          details: fields.details,
          start_time: fields.start_time,
          end_time: fields.end_time,
          location: fields.location,
          links: fields.links,
          department_id: fields.department_id,
          department_ids: fields.department_ids,
          created_by: session!.user.id,
          anchor_date: date,
          run_days: runDays,
          rule: repeat,
          generated_through: dayBefore(date),
        })
        if (seriesError) throw seriesError
        const { error: extendError } = await supabase.rpc('extend_event_series', { only_series: series })
        if (extendError) throw extendError
        return
      }
      if (!editing && repeat) {
        // One row a time it happens (0234), joined by the series.
        const rows = occurrences(date, repeat, until || defaultUntil(date, repeat)).map((d) => ({
          ...fields,
          ...shiftRun(date, endDate, d),
          series_id: series,
          repeat_rule: repeat,
          created_by: session!.user.id,
        }))
        const { error: writeError } = await supabase.from('church_events').insert(rows)
        if (writeError) throw writeError
        return
      }
      if (editing && isRun(editing) && scope !== 'all') {
        // A day of a run on its own (0263): the run becomes a row a day,
        // once, and the change lands on this day, or this day and after.
        const day = editingDay ?? editing.event_date
        const days = await splitRun(editing)
        if (scope === 'one') {
          const target = days.find((d) => d.event_date === day)
          if (!target) throw new Error('That day is not part of the event any more.')
          landed(await supabase.from('church_events').update(fields).eq('id', target.id).select('id'))
          return
        }
        const moved = Math.round((Date.parse(date) - Date.parse(day)) / 86_400_000)
        const { event_date: _d, ends_on: _e, ...same } = fields
        void _d
        void _e
        const results = await Promise.all(
          days
            .filter((d) => d.event_date >= day)
            .map((d) =>
              supabase
                .from('church_events')
                .update({ ...same, event_date: new Date(Date.parse(d.event_date) + moved * 86_400_000).toISOString().slice(0, 10), ends_on: null })
                .eq('id', d.id)
                .select('id'),
            ),
        )
        results.forEach((res) => landed(res, NOT_ALL))
        return
      }
      if (editing && editing.series_id && (scope === 'following' || scope === 'all')) {
        // This one and every one after it: the same words on each, and a
        // moved date moves them all by the same number of days.
        // Every one of them, for "every day of it" on a split run (0263).
        const later = (eventsQuery.data ?? []).filter(
          (ev) => ev.series_id === editing.series_id && (scope === 'all' || ev.event_date >= editing.event_date),
        )
        const moved = Math.round((Date.parse(date) - Date.parse(editing.event_date)) / 86_400_000)
        const { event_date: _d, ends_on: _e, ...same } = fields
        void _d
        void _e
        const results = await Promise.all(
          later.map((ev) => {
            const start = new Date(Date.parse(ev.event_date) + moved * 86_400_000).toISOString().slice(0, 10)
            const run = shiftRun(editing.event_date, endDate, start)
            return supabase.from('church_events').update({ ...same, ...run }).eq('id', ev.id).select('id')
          }),
        )
        results.forEach((res) => landed(res, NOT_ALL))
        const seriesId = editing.series_id
        if (isOpenSeries(seriesId)) {
          // What it makes from now on says the same.
          landed(
            await supabase
              .from('church_event_series')
              .update({ ...same, anchor_date: date, run_days: runDays })
              .eq('id', seriesId)
              .select('id'),
          )
        } else if (noEnd) {
          const lastMade = later.map((ev) => ev.event_date).sort().pop() ?? editing.event_date
          const shifted = new Date(Date.parse(lastMade) + moved * 86_400_000).toISOString().slice(0, 10)
          const { error: seriesError } = await supabase.from('church_event_series').insert({
            id: seriesId,
            ...same,
            created_by: session!.user.id,
            anchor_date: date,
            run_days: runDays,
            rule: editing.repeat_rule,
            generated_through: shifted,
          })
          // Already there: a save before this one landed and its answer was lost.
          if (seriesError && seriesError.code !== '23505') throw seriesError
        }
        if (isOpenSeries(seriesId) || noEnd) {
          const { error: extendError } = await supabase.rpc('extend_event_series', { only_series: seriesId })
          if (extendError) throw extendError
        }
        return
      }
      if (editing) {
        landed(await supabase.from('church_events').update(fields).eq('id', editing.id).select('id'))
        return
      }
      const { error: writeError } = await supabase.from('church_events').insert({ ...fields, created_by: session!.user.id })
      if (writeError) throw writeError
    },
    onSuccess: () => {
      closeForm()
      queryClient.invalidateQueries({ queryKey: ['church-events'] })
    },
  })

  const removeEvent = useMutation({
    mutationFn: async (
      target: string | { series: string; from: string } | { run: DiaryEvent; day: string; which: 'one' | 'following' | 'all' },
    ) => {
      if (typeof target !== 'string' && 'run' in target) {
        // A run of days (0263): all of it is the row or the series; a day,
        // or a day and after, splits it first and takes those days away.
        const { run, day, which } = target
        if (which === 'all') {
          const all = supabase.from('church_events').delete()
          landed(await (run.series_id ? all.eq('series_id', run.series_id) : all.eq('id', run.id)).select('id'))
          return
        }
        const days = (await splitRun(run)).filter((d) => (which === 'one' ? d.event_date === day : d.event_date >= day))
        landed(await supabase.from('church_events').delete().in('id', days.map((d) => d.id)).select('id'))
        return
      }
      // An open-ended one makes no more (0235): stopped first, so trying again after a failure finds the events still there.
      if (typeof target !== 'string' && isOpenSeries(target.series)) {
        landed(await supabase.from('church_event_series').update({ stopped_at: new Date().toISOString() }).eq('id', target.series).select('id'))
      }
      const gone = supabase.from('church_events').delete()
      // This one, or it and every one after it in the series.
      landed(await (typeof target === 'string' ? gone.eq('id', target) : gone.eq('series_id', target.series).gte('event_date', target.from)).select('id'))
    },
    onSuccess: () => setRemoving(null),
    // The question about a repeat stays open and says why itself; a single event's has closed by now.
    onError: (err: unknown) => {
      if (!removing) showToast(errorText(err, 'Could not remove that event.'), 'error', 6000)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['church-events'] }),
  })
  /** Close the question about which ones to remove, and what it last said went wrong. */
  const closeRemoving = () => {
    removeEvent.reset()
    setRemoving(null)
  }

  /*
   * A repeat with a range under When longer than the repeat itself — a
   * weekly meeting "from 5 Oct to 2 Nov" — means it repeats over that range,
   * not that each meeting lasts four weeks. So the range's end becomes the
   * Until and each time is one day; a weekend camp every month keeps its
   * two days.
   */
  function foldRange(from: string, to: string | null, rule: RepeatRule | '') {
    if (!rule || !rangeIsRepeatPeriod(from, to, rule)) return
    setUntil(to ?? '')
    setEndDate(null)
    setNoEnd(false)
    setRangeAsUntil(true)
  }

  function closeForm() {
    form.clear()
    if (saveEvent.isError) {
      saveEvent.reset()
      // Part of it may have been saved, or what was open may have gone.
      queryClient.invalidateQueries({ queryKey: ['church-events'] })
    }
    newSeries.current = null
    setAdding(false)
    setEditing(null)
    setTitle(''); setCategory(null); setDate(''); setEndDate(null); setStartTime(''); setEndTime('')
    setLocation(''); setLinks([]); setDetails(''); setDepartmentIds([])
    setRepeat(''); setUntil(''); setScope('one'); setEditingDay(null); setNoEnd(false); setRangeAsUntil(false)
    setMoreThanOnce(false)
  }

  // Opening the form with a day already chosen. Tapping the 14th is
  // somebody saying which day they mean; asking again in the form is the
  // app not listening.
  function openAdd(on?: string) {
    closeForm()
    setDate(on ?? today)
    setTapped(on ?? null)
    // Somebody who may only add their own team's events starts on their
    // team, not on "the whole church" they are not offered.
    if (!everywhere && myTeams[0]) setDepartmentIds([myTeams[0].id])
    setAdding(true)
  }

  /**
   * The first step's answer. A regular meeting repeats — weekly, unless
   * said otherwise — and goes on until somebody stops it, which is what a
   * Bible study does; an event is one date, or a run of them.
   */
  function pickKind(kind: 'event' | 'meeting') {
    setCategory(kind)
    setMoreThanOnce(false)
    setRangeAsUntil(false)
    if (kind === 'meeting') {
      setEndDate(null)
      setRepeat('weekly')
      setUntil(defaultUntil(date || today, 'weekly'))
      setNoEnd(true)
    } else {
      setRepeat('')
      setNoEnd(false)
    }
  }

  /** The same form, holding what the event already says. */
  function openEdit(row: DiaryEvent, day?: string) {
    setEditing(row)
    setEditingDay(day ?? row.event_date)
    // A run is changed whole unless somebody says otherwise; the dates
    // follow the choice (pickScope).
    setScope(isRun(row) ? 'all' : 'one')
    setTitle(row.title)
    setCategory(row.category ?? 'event')
    setDate(row.event_date)
    setEndDate(row.ends_on && row.ends_on > row.event_date ? row.ends_on : null)
    // "19:30:00" in the database; the time field wants "19:30".
    setStartTime(row.start_time ? row.start_time.slice(0, 5) : '')
    setEndTime(row.end_time ? row.end_time.slice(0, 5) : '')
    setLocation(row.location ?? '')
    setLinks(linksOf(row).map((l) => ({ label: l.label ?? '', url: l.url })))
    setDetails(row.details ?? '')
    setDepartmentIds(row.department_ids?.length ? row.department_ids : row.department_id ? [row.department_id] : [])
    setAdding(true)
  }

  /**
   * Which days a change is for. On a run that is still one row, the form's
   * dates and times follow the choice (0263): the whole run for every day,
   * the day itself for only this day — with the times that day actually
   * has — and from this day on for this day and the days after it.
   */
  function pickScope(next: 'one' | 'following' | 'all') {
    setScope(next)
    if (!editing || !isRun(editing)) return
    const day = editingDay ?? editing.event_date
    const hhmm = (t: string | null | undefined) => (t ? t.slice(0, 5) : '')
    if (next === 'all') {
      setDate(editing.event_date)
      setEndDate(editing.ends_on ?? null)
      setStartTime(hhmm(editing.start_time))
      setEndTime(hhmm(editing.end_time))
      return
    }
    setDate(day)
    setEndDate(null)
    setStartTime(day === editing.event_date ? hhmm(editing.start_time) : '')
    setEndTime(day === editing.ends_on ? hhmm(editing.end_time) : '')
  }

  const wrong: Fault<'title' | 'category' | 'when' | 'times' | 'links' | 'teams'>[] = []
  if (!title.trim()) wrong.push({ spot: 'title', text: 'Say what it is.' })
  if (!category) wrong.push({ spot: 'category', text: 'Choose whether it is an event or a regular meeting.' })
  if (!date) wrong.push({ spot: 'when', text: 'Choose the day.' })
  if (endsBeforeItStarts) wrong.push({ spot: 'times', text: 'It ends before it starts. Change one of the times.' })
  if (badLink) wrong.push({ spot: 'links', text: 'One of the links isn’t a web address. It should start with https://' })
  if (noTeamChosen) wrong.push({ spot: 'teams', text: 'Tick at least one team it is for.' })
  const form = usePutRight(wrong)

  function handleAdd(e: FormEvent) {
    e.preventDefault()
    if (form.check()) saveEvent.mutate()
    else saveEvent.reset()
  }

  /**
   * The row an entry came from.
   *
   * An event that runs over several days is one row drawn on each of them,
   * so its entry id carries the day as well: `event:<id>:<date>`. The id
   * in the middle is the row.
   */
  const eventIdOf = (entry: DiaryEntry) =>
    entry.kind === 'event' ? entry.id.split(':')[1] ?? null : null

  const mayEdit = (entry: DiaryEntry) => {
    const id = eventIdOf(entry)
    const row = id ? (eventsQuery.data ?? []).find((ev) => ev.id === id) : null
    if (!row) return false
    return mayChange(row)
  }

  /** The event row an entry was drawn from, when it was drawn from one. */
  const rowOf = (entry: DiaryEntry) => {
    const id = eventIdOf(entry)
    return id ? ((eventsQuery.data ?? []).find((ev) => ev.id === id) ?? null) : null
  }

  // What a row can do, in one object: the same four wherever it is drawn.
  const rowActions = {
    canEdit: mayEdit,
    onRead: (entry: DiaryEntry) => {
      const row = rowOf(entry)
      if (row) {
        setReading(row)
        setReadingDay(entry.date)
      }
    },
    onEdit: (entry: DiaryEntry) => {
      const row = rowOf(entry)
      if (row) openEdit(row, entry.date)
    },
    onRemove: (entry: DiaryEntry) => {
      const row = rowOf(entry)
      // One of a series, or a day of a run (0263): which ones is a question of its own.
      if (row && (row.series_id || isRun(row))) {
        setRemovingDay(entry.date)
        return setRemoving(row)
      }
      return ask({
        title: `Remove ${entry.title} from the diary?`,
        body: 'It disappears from the calendar for everybody.',
        confirmLabel: 'Remove',
        onConfirm: () => {
          const id = eventIdOf(entry)
          if (id) removeEvent.mutate(id)
        },
      })
    },
  }

  const weeks = monthGrid(cursor.year, cursor.month)
  const shiftMonth = (delta: number) =>
    setCursor(({ year, month }) => {
      const at = new Date(year, month + delta, 1)
      return { year: at.getFullYear(), month: at.getMonth() }
    })

  // The legend is the filter: each kind's dot and name, pressed to show
  // that kind alone, and Everything to show them all. Drawn under the
  // month, whichever view is showing it.
  const legend = (
          // The tour's "Planning a service" step points at these (lib/tour).
          <div role="group" aria-label="Show" data-tour="services" className="mt-4 flex flex-wrap gap-1.5">
            {([null, 'service', 'birthday', 'anniversary', 'event', 'repeating'] as (Category | null)[]).map((kind) => {
              const on = show === kind
              return (
                <button
                  key={kind ?? 'all'}
                  type="button"
                  aria-pressed={on}
                  onClick={() => choose(kind)}
                  className={`tap inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-label-md transition-colors duration-200 ${
                    on ? 'bg-primary text-on-primary' : 'bg-raised text-on-surface-variant hairline hover:text-on-surface'
                  }`}
                >
                  {/* White on the chosen chip: the Services dot is the chip's own blue and vanished, leaving a gap. */}
                  {kind && <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${on ? 'bg-on-primary' : KIND_TONE[kind].dot}`} />}
                  {kind ? PLURAL[kind] : 'Everything'}
                </button>
              )
            })}
          </div>
  )

  const isLoading = notRead(peopleQuery, servicesQuery, eventsQuery)
  const loadError = peopleQuery.error || servicesQuery.error || eventsQuery.error

  return (
    <div>
      {/* Not "what is coming up" any more: the page keeps what has been as
          well, and an eyebrow that said otherwise would be the page
          describing a version of itself that no longer exists. */}
      <PageHeader
        title="Calendar"
        description="Birthdays, anniversaries, services and everything else the church has a date for — in one diary."
        action={
          servicesView && startsServices ? (
            /* On the services, the one thing to add is a service. */
            <ActionButton onClick={() => startService()} glyph={<span aria-hidden="true">+</span>}>
              New service
            </ActionButton>
          ) : (
            (canAdd || startsServices) && (
              <ActionButton onClick={() => openAdd()} glyph={<span aria-hidden="true">+</span>}>
                Add to calendar
              </ActionButton>
            )
          )
        }
      />
      {/* The services say how long they are kept themselves (ServicesView). */}
      {!servicesView && <Lifespan page="events" className="mb-4" />}

      {servicesView ? (
        /* The services, as the planner showed them. It keeps the month this
           page is on, so pressing another filter does not lose the place. */
        <ServicesView cursor={cursor} onCursorChange={setCursor} legend={legend} />
      ) : (
      <QueryState isLoading={isLoading} error={loadError}>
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
                className={`bg-surface-lowest px-1 py-2 text-center font-mono text-label-sm ${
                  d === 'Sun' ? 'text-accent-blue-soft' : 'text-on-surface-variant'
                }`}
              >
                {d}
              </div>
            ))}
            {weeks.flat().map((cell) => {
              const onThisDay = byDate.get(cell.iso) ?? []
              return (
                <div
                  key={cell.iso}
                  className={`relative min-h-14 p-1 sm:min-h-20 ${cell.inMonth ? 'bg-surface-lowest' : 'bg-surface'}`}
                >
                  {/* Tapping a square adds an event on that day. A real
                      button behind the square rather than a handler on it,
                      so it can be tabbed to and says which day it means. */}
                  {(canAdd || startsServices) && (
                    <button
                      type="button"
                      onClick={() => openAdd(cell.iso)}
                      aria-label={`Add to the calendar on ${formatServiceDay(cell.iso)}`}
                      title={`Add to the calendar on ${formatServiceDay(cell.iso)}`}
                      className="absolute inset-0 z-0 rounded-sm transition-colors duration-200 hover:bg-surface-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
                    />
                  )}
                  <div
                    className={`pointer-events-none relative z-10 mx-auto flex h-6 w-6 items-center justify-center rounded-full font-mono text-label-sm ${
                      cell.iso === today ? 'bg-primary text-on-primary' : cell.inMonth ? 'text-on-surface-variant' : 'text-on-surface-faint'
                    }`}
                  >
                    {cell.day}
                  </div>
                  {/* A seventh of a phone cannot hold a name, so the calendar
                      says which days have something on and the list below
                      says what. One dot per kind, not per entry: five
                      birthdays are still "birthdays on this day". */}
                  <div className="pointer-events-none relative z-10 mt-1 flex flex-wrap justify-center gap-0.5">
                    {[...new Set(onThisDay.map(categoryOf))].map((kind) => (
                      <span
                        key={kind}
                        title={CATEGORY_LABEL[kind]}
                        className={`h-1.5 w-1.5 rounded-full ${KIND_TONE[kind].dot}`}
                      />
                    ))}
                  </div>
                </div>
              )
            })}
          </div>

          {legend}
        </section>

        {(diary.length > 1 || find) && (
          <SearchField
            className="mt-6"
            value={find}
            onChange={setFind}
            label="Find something in the diary"
            placeholder="Find something in the diary: a name, a place, a person"
            status={
              finding
                ? foundCount === 0
                  ? `Nothing ${show ? `among the ${PLURAL[show].toLowerCase()} ` : ''}matches “${find.trim()}”. Try fewer letters.`
                  : `${foundCount} found`
                : null
            }
          />
        )}

        {days.length === 0 && pastDays.length === 0 ? (
          finding ? null : (
          <p className="mt-6 text-body-sm text-on-surface-variant">
            {show ? `No ${PLURAL[show].toLowerCase()} coming up.` : 'Nothing in the diary yet.'}
          </p>
          )
        ) : (
          <>
            {days.length > 0 && (
              <section className="mt-8" aria-labelledby="coming-up">
                <h2 id="coming-up" className="scroll-mt-24 text-headline-md">Coming up</h2>
                <DiaryDays days={upcoming.shown} today={today} {...rowActions} />
                <ShowMore
                  left={upcoming.left}
                  expanded={extra.upcoming > 0}
                  onMore={() => setAsked({ ...extra, upcoming: extra.upcoming + NEXT_PAGE })}
                  onFewer={() => {
                    setAsked({ ...extra, upcoming: 0 })
                    // Back to the top of the list: the foot it was pressed at has just moved a long way up.
                    document.getElementById('coming-up')?.scrollIntoView?.({ block: 'start' })
                  }}
                  label={show ? `${PLURAL[show].toLowerCase()} coming up` : 'of what is coming up'}
                >
                  {upcoming.left > 0
                    ? `${moreWords(upcoming.left)} after ${formatServiceDay(upcoming.lastDay!)}`
                    : 'That is everything coming up.'}
                </ShowMore>
              </section>
            )}

            {/*
              What has already happened, newest first.
              An event is the only thing in this diary that leaves no other
              record — a birthday comes round again and a service has the
              planner — so dropping it on the stroke of midnight meant the
              church had no way to say what it had done.
            */}
            {pastDays.length > 0 && (
              /* Folded, like every page's finished services: the record
                 is a real question — "when was the last workday?" — but
                 never the one this page is opened for. */
              <FinishedServices
                label="Past events"
                count={pastDays.reduce((n, [, entries]) => n + entries.length, 0)}
                id="past-events"
                aside={
                  <span className="text-label-md text-on-surface-faint">
                    The last {daysWords(pastDaysShown)}, most recent first
                  </span>
                }
              >
                <DiaryDays days={past.shown} today={today} past {...rowActions} />
                <ShowMore
                  left={past.left}
                  expanded={extra.past > 0}
                  onMore={() => setAsked({ ...extra, past: extra.past + NEXT_PAGE })}
                  onFewer={() => {
                    setAsked({ ...extra, past: 0 })
                    document.getElementById('past-events')?.scrollIntoView?.({ block: 'start' })
                  }}
                  label="past events"
                >
                  {past.left > 0
                    ? `${moreWords(past.left)} before ${formatServiceDay(past.lastDay!)}`
                    : 'That is every past event kept.'}
                </ShowMore>
              </FinishedServices>
            )}
          </>
        )}
      </QueryState>
      )}

      {adding && !editing && category === null && (
        /*
         * First, which of the two it is. Asked before anything else and
         * with examples, because the rest of the form depends on it: a
         * regular meeting is asked which day and how often, an event its
         * date. One form with every field for both was where people
         * stopped to work out which word their thing was.
         */
        <Overlay onDismiss={closeForm} label="Add to the calendar">
          <div className="w-full max-w-lg rounded-[var(--radius-shell)] bg-surface-lowest p-6 shadow-[var(--shadow-lifted)] ring-1 ring-black/10 dark:ring-white/12">
            <h2 className="text-headline-md">Add to the calendar</h2>
            <p className="mt-1 text-body-sm text-on-surface-variant">What are you adding?</p>
            <div className="mt-5 flex flex-col gap-3">
              {(
                [
                  // A service is the planner's to start (svc.manage): offered first to whoever may, since it is the one with a running order behind it.
                  ...(startsServices
                    ? ([['service', 'Service', 'A service with a running order to plan.', 'Sunday’s English service, a youth service, a special service.']] as const)
                    : []),
                  ...(canAdd
                    ? ([
                        ['event', 'Event', 'A one-off, on a date or over a few days.', 'A conference, a baptism, a workday, a leaders’ meeting.'],
                        ['meeting', 'Regular meeting', 'Happens every week or every month.', 'Bible study, choir practice, a prayer meeting.'],
                      ] as const)
                    : []),
                ] as const
              ).map(([kind, name, what, examples], i) => (
                <button
                  key={kind}
                  type="button"
                  autoFocus={i === 0}
                  onClick={() => {
                    if (kind !== 'service') return pickKind(kind)
                    // A day that was tapped goes with it, as it would to an event.
                    // From the button at the top there is none, and the
                    // service form starts where it always has.
                    const on = tapped
                    closeForm()
                    startService(on ?? undefined)
                  }}
                  className="tap flex items-start gap-3 rounded-[var(--radius-card)] bg-surface-container p-4 text-left hairline transition-colors hover:bg-raised-strong"
                >
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${KIND_TONE[kind === 'meeting' ? 'repeating' : kind].dot}`}
                  />
                  <span className="min-w-0">
                    <span className="block text-headline-sm text-on-surface">{name}</span>
                    <span className="mt-0.5 block text-body-sm text-on-surface-variant">{what}</span>
                    <span className="mt-1 block text-label-md text-on-surface-faint">{examples}</span>
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={closeForm}
                className="rounded-full px-4 py-2.5 text-body-sm font-medium text-on-surface ring-1 ring-black/8 hover:ring-black/20 dark:ring-white/10"
              >
                Cancel
              </button>
            </div>
          </div>
        </Overlay>
      )}

      {adding && (editing || category !== null) && (
        <Overlay
          onDismiss={closeForm}
          label={editing ? 'Edit this event' : category === 'meeting' ? 'Add a regular meeting' : 'Add an event'}
        >
          <form
            onSubmit={handleAdd}
            className="max-h-full w-full max-w-lg overflow-y-auto rounded-[var(--radius-shell)] bg-surface-lowest p-6 shadow-[var(--shadow-lifted)] ring-1 ring-black/10 dark:ring-white/12"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id="add-event-title" className="text-headline-md">
                {editing ? 'Edit this event' : category === 'meeting' ? 'Add a regular meeting' : 'Add an event'}
              </h2>
              {/* Back to the first step, keeping what has been typed. */}
              {!editing && (
                <button
                  type="button"
                  onClick={() => setCategory(null)}
                  className="tap text-label-md text-accent-blue-soft hover:underline"
                >
                  Not {category === 'meeting' ? 'a regular meeting' : 'an event'}?
                </button>
              )}
            </div>
            <p className="mt-1 text-body-sm text-on-surface-variant">
              {editing
                ? 'Everybody it is for sees the change, wherever it appears in the diary.'
                : category === 'meeting'
                  ? 'Every one of them appears in the diary of everybody it is for, with your name on it.'
                  : 'It appears in the diary of everybody it is for, with your name on it.'}
            </p>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div ref={form.at('title')} className="flex flex-col gap-2 sm:col-span-2">
              <Field required label="What is it">
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={120}
                  placeholder={category === 'meeting' ? 'Bible study, choir practice, prayer meeting…' : 'Conference, baptism, workday…'}
                  autoFocus
                  className={`${inputClasses} ${form.of('title') ? 'field-error' : ''}`}
                  {...form.marked('title')}
                />
              </Field>
              <Reason id={form.reasonId('title')} text={form.of('title')} />
              </div>
              {/* Adding, the first step asked. Editing, it can be put
                  right here: which list it is found under (0262). */}
              {editing && (
                <FieldGroup required label="Event or regular meeting" className="sm:col-span-2">
                  <SegmentedControl
                    label="Event or regular meeting"
                    value={category}
                    onChange={setCategory}
                    options={[
                      { value: 'event', label: 'Event' },
                      { value: 'meeting', label: 'Regular meeting' },
                    ]}
                  />
                </FieldGroup>
              )}
              {!editing && category === 'meeting' ? (
                <>
                  {/* A regular meeting is one day at a time: when the
                      first one is, and how often after it. */}
                  <Field required label="The first one is on" className="sm:col-span-2">
                    <DateField
                      value={date || today}
                      onChange={(v) => {
                        if (!v) return
                        setDate(v)
                        if (repeat) setUntil(defaultUntil(v, repeat))
                      }}
                      label="The first one is on"
                    />
                  </Field>
                  <Field label="How often" className="sm:col-span-2">
                    <Select
                      value={repeat}
                      onChange={(v) => {
                        setRepeat(v as RepeatRule)
                        setUntil(defaultUntil(date || today, v as RepeatRule))
                      }}
                      options={repeatChoices(date || today).filter((choice) => choice.value !== '')}
                      aria-label="How often"
                    />
                  </Field>
                </>
              ) : (
                <>
                  {/* The app's own calendar rather than the browser's wheel:
                      a church diary is full of things that run over several
                      days, and the native field cannot say so. */}
                  <Field required label="When" className="sm:col-span-2">
                    <DateRangePicker
                      from={date || today}
                      to={endDate}
                      today={today}
                      label="When the event runs"
                      onChange={({ from, to }) => {
                        setDate(from)
                        setEndDate(to)
                        if (!editing) foldRange(from, to, repeat)
                      }}
                    />
                  </Field>
                  {/* An event is a one-off, nearly always. The few that
                      are not — a guest for three Sundays — say so here,
                      and only then is how it repeats asked (0234). Only
                      when adding: an existing one-off stays one. */}
                  {!editing && (
                    <label className="flex items-center gap-2 text-body-sm text-on-surface sm:col-span-2">
                      <input
                        type="checkbox"
                        checked={moreThanOnce}
                        onChange={(e) => {
                          const on = e.target.checked
                          setMoreThanOnce(on)
                          setRangeAsUntil(false)
                          if (on) {
                            setRepeat('weekly')
                            setUntil(defaultUntil(date || today, 'weekly'))
                            foldRange(date || today, endDate, 'weekly')
                          } else {
                            setRepeat('')
                            setNoEnd(false)
                          }
                        }}
                        className="h-4 w-4 accent-[var(--color-primary)]"
                      />
                      It happens more than once
                    </label>
                  )}
                  {!editing && moreThanOnce && (
                    <Field label="Repeats" className="sm:col-span-2">
                      <Select
                        value={repeat}
                        onChange={(v) => {
                          setRepeat(v as RepeatRule)
                          setUntil(defaultUntil(date || today, v as RepeatRule))
                          foldRange(date || today, endDate, v as RepeatRule)
                        }}
                        options={repeatChoices(date || today).filter((choice) => choice.value !== '')}
                        aria-label="Repeats"
                      />
                    </Field>
                  )}
                </>
              )}
              {!editing && repeat && (
                <FieldGroup label="Until" className="sm:col-span-2">
                  {rangeAsUntil && !noEnd && (
                    <p className="mb-1 text-label-md text-on-surface-variant">
                      The dates under When are taken as how long it repeats for: each one is a single day.
                    </p>
                  )}
                  <NoEndToggle checked={noEnd} onChange={setNoEnd} />
                  {noEnd ? (
                    <p className="mt-1 text-label-md text-on-surface-variant">
                      It goes on until you stop it. The next six months are in the diary, and it keeps that far ahead.
                    </p>
                  ) : (
                    <>
                      <DateField value={until} onChange={(v) => setUntil(v ?? '')} min={date || today} label="Repeats until" />
                      <p className="mt-1 text-label-md text-on-surface-variant">
                        {(() => {
                          const n = occurrences(date || today, repeat, until || defaultUntil(date || today, repeat)).length
                          return `${n} ${n === 1 ? 'time' : 'times'}, each its own in the diary.`
                        })()}
                      </p>
                    </>
                  )}
                </FieldGroup>
              )}
              {editing && (editing.series_id || isRun(editing)) && (
                <FieldGroup label="Change" className="sm:col-span-2">
                  <div role="radiogroup" aria-label="Which to change" className="flex flex-col gap-1.5 text-body-sm text-on-surface">
                    {/* A run of days (0263) says days, and can be changed
                        whole; a repeating series says ones. */}
                    {(isRun(editing) || isSplitRun(editing)
                      ? ([
                          ['one', `Only this day (${formatServiceDay(editingDay ?? editing.event_date)})`],
                          ['following', 'This day and the days after it'],
                          ['all', 'Every day of it'],
                        ] as const)
                      : ([
                          ['one', 'Only this one'],
                          ['following', 'This one and every one after it'],
                        ] as const)
                    ).map(([value, label]) => (
                      <label key={value} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="event-scope"
                          checked={scope === value}
                          onChange={() => pickScope(value)}
                          className="accent-[var(--color-primary)]"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                  {editing.series_id && !isSplitRun(editing) && scope === 'following' && !isOpenSeries(editing.series_id) && (
                    <div className="mt-2">
                      <NoEndToggle checked={noEnd} onChange={setNoEnd} label="And keep it going, with no end date" />
                    </div>
                  )}
                  {!!editing.series_id && isOpenSeries(editing.series_id) && (
                    <p className="mt-2 text-label-md text-on-surface-variant">
                      It has no end date. Changing this one and every one after it also changes the ones still to be made.
                    </p>
                  )}
                </FieldGroup>
              )}
              <div ref={form.at('times')}>
              <Field label="Start time (optional)">
                <TimeField value={startTime} onChange={setStartTime} label="Start time" clearable aria-invalid={!!form.of('times')} />
              </Field>
              </div>
              <Field label={endDate && endDate > date ? 'End time on the last day (optional)' : 'End time (optional)'}>
                <TimeField value={endTime} onChange={setEndTime} label="End time" clearable aria-invalid={!!form.of('times')} />
              </Field>
              {endsBeforeItStarts && (
                <p role={form.tried ? undefined : 'alert'} className="text-body-sm text-accent-red-soft sm:col-span-2">
                  It ends before it starts. Change one of the times.
                </p>
              )}
              <Field label="Where (optional)" className="sm:col-span-2">
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  maxLength={160}
                  placeholder="Main hall"
                  className={inputClasses}
                />
              </Field>
              <FieldGroup label="Links (optional)" className="sm:col-span-2">
                <div ref={form.at('links')}>
                  <LinkList links={links} onChange={setLinks} />
                </div>
                {badLink && (
                  <p role={form.tried ? undefined : 'alert'} className="text-body-sm text-accent-red-soft">
                    One of those isn’t a web address. It should start with https://
                  </p>
                )}
              </FieldGroup>
              <FieldGroup required={!everywhere} label="Who is it for" className="sm:col-span-2">
                <div ref={form.at('teams')}>
                <TeamChecklist
                  teams={myTeams}
                  // The teams it already has that this person can't change stay on it.
                  extra={departmentIds.filter((id) => !myTeams.some((d) => d.id === id))}
                  allNames={departmentsQuery.data ?? []}
                  chosen={departmentIds}
                  onChange={setDepartmentIds}
                  allTeams={everywhere}
                />
                </div>
                {/* Who sees it, too (0238). */}
                <p className={`text-label-md ${form.of('teams') ? 'font-medium text-accent-red-soft' : 'text-on-surface-variant'}`}>
                  {noTeamChosen
                    ? 'Tick at least one team.'
                    : departmentIds.length === 0
                      ? 'Everybody sees it.'
                      : 'Only people on the teams ticked see it, with their heads, whoever added it, the Owner, Admins, Overwatch and anybody who manages events for the whole church.'}
                </p>
              </FieldGroup>
              <Field label="Anything else (optional)" className="sm:col-span-2">
                <textarea
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  maxLength={1000}
                  rows={3}
                  className={`${inputClasses} resize-y`}
                />
              </Field>
            </div>

            <PutRight title={editing ? 'Not saved yet:' : 'Not added yet:'} faults={form.faults} onGo={form.goTo} className="mt-5" />
            {/* On the page it was behind this sheet, where nobody could see it. */}
            <Refused className="mt-5" text={saveEvent.error ? errorText(saveEvent.error, editing ? 'Could not save that change.' : 'Could not add that event.') : null} />
            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={closeForm}
                className="rounded-full px-4 py-2.5 text-body-sm font-medium text-on-surface ring-1 ring-black/8 hover:ring-black/20 dark:ring-white/10"
              >
                Cancel
              </button>
              <ActionButton
                type="submit"
                disabled={saveEvent.isPending}
                glyph={editing ? undefined : '+'}
              >
                {saveEvent.isPending
                  ? editing
                    ? 'Saving'
                    : 'Adding'
                  : editing
                    ? 'Save changes'
                    : 'Add to calendar'}
              </ActionButton>
            </div>
          </form>
        </Overlay>
      )}

      {/*
        An event, read rather than scanned.

        The row in the list is one line on purpose — twenty of them have to
        be scannable — so everything else an event carries had nowhere to
        be seen: where it is, whose it is, and whatever was typed under
        "anything else", which is usually the part that matters.
       */}
      {reading && (
        <Overlay closable={false} onDismiss={() => setReading(null)} label={reading.title}>
          <div className="max-h-full w-full max-w-md overflow-y-auto rounded-[var(--radius-shell)] bg-surface-lowest p-6 shadow-[var(--shadow-lifted)] ring-1 ring-black/10 dark:ring-white/12">
            <div className="flex flex-wrap items-center gap-2">
              {reading.department?.color && <TeamMark color={reading.department.color} />}
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-label-sm ${KIND_TONE[reading.category === 'meeting' ? 'repeating' : 'event'].chip}`}
              >
                {CATEGORY_LABEL[reading.category === 'meeting' ? 'repeating' : 'event']}
              </span>
            </div>
            <h2 id="event-detail-title" className="mt-2 text-headline-md">
              {reading.title}
            </h2>

            <dl className="mt-4 flex flex-col gap-3">
              <div>
                <dt className="font-mono text-label-sm text-on-surface-faint">
                  When
                </dt>
                <dd className="mt-0.5 text-body-md text-on-surface">
                  {formatRange(reading.event_date, reading.ends_on, today)}
                  {repeatWords(reading.event_date, reading.repeat_rule) && (
                    <span className="block text-label-md text-on-surface-variant">
                      {repeatWords(reading.event_date, reading.repeat_rule)}
                      {isOpenSeries(reading.series_id) && ', with no end date'}
                    </span>
                  )}
                  {reading.ends_on && reading.ends_on > reading.event_date && (
                    <span className="text-on-surface-variant">
                      {' '}
                      · {dayCount(reading.event_date, reading.ends_on)} days
                    </span>
                  )}
                  {diaryTimes(reading.start_time, reading.end_time) && (
                    <span className="text-on-surface-variant">
                      {' '}
                      · {reading.end_time ? diaryTimes(reading.start_time, reading.end_time) : `from ${diaryTime(reading.start_time)}`}
                    </span>
                  )}
                </dd>
              </div>

              {reading.location && (
                <div>
                  <dt className="font-mono text-label-sm text-on-surface-faint">
                    Where
                  </dt>
                  <dd className="mt-0.5 break-words text-body-md text-on-surface">
                    <LinkedText text={reading.location} />
                  </dd>
                </div>
              )}

              <div>
                <dt className="font-mono text-label-sm text-on-surface-faint">
                  {reading.teams && reading.teams.length > 1 && !reading.allTeams ? 'Teams' : 'Whose event'}
                </dt>
                <dd className="mt-0.5 text-body-md text-on-surface">
                  {teamsOf(reading) ?? 'Whole church'}
                </dd>
              </div>

              {reading.details && (
                <div>
                  <dt className="font-mono text-label-sm text-on-surface-faint">
                    Anything else
                  </dt>
                  {/* Kept as it was typed: people write these as a few
                      lines, and running them together is a different note. */}
                  <dd className="mt-0.5 whitespace-pre-wrap break-words text-body-md text-on-surface">
                    {/* A Zoom link or a sign-up form, tappable (lib/links). */}
                    <LinkedText text={reading.details} />
                  </dd>
                </div>
              )}

              {reading.creator && (
                <div>
                  <dt className="font-mono text-label-sm text-on-surface-faint">
                    Added by
                  </dt>
                  <dd className="mt-0.5 text-body-md text-on-surface-variant">
                    <Named text={`${reading.creator.first_name} ${reading.creator.last_name}`} />
                  </dd>
                </div>
              )}
            </dl>

            {linksOf(reading).length > 0 && (
              <div className="mt-5 flex flex-col gap-2">
                {linksOf(reading).map((link, i) => (
                  <a
                    key={`${link.url}-${i}`}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className={`flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-body-sm font-semibold transition-transform active:scale-[0.97] ${
                      i === 0 ? 'bg-primary text-on-primary' : 'bg-raised text-on-surface hairline'
                    }`}
                  >
                    {linkLabel(link)} <span aria-hidden="true">↗</span>
                  </a>
                ))}
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              {mayChange(reading) && (
                <button
                  type="button"
                  onClick={() => {
                    const row = reading
                    setReading(null)
                    openEdit(row, readingDay ?? undefined)
                  }}
                  className="rounded-full px-4 py-2.5 text-body-sm font-medium text-on-surface ring-1 ring-black/8 hover:ring-black/20 dark:ring-white/10"
                >
                  Edit
                </button>
              )}
              <ActionButton onClick={() => setReading(null)}>Close</ActionButton>
            </div>
          </div>
        </Overlay>
      )}

      {removing && (
        <Overlay onDismiss={closeRemoving} label={`Remove ${removing.title}?`}>
          <div className="w-full max-w-sm rounded-[var(--radius-card)] bg-surface-lowest p-6 shadow-[var(--shadow-lifted)]">
            <h2 className="text-headline-md">Remove {removing.title}?</h2>
            {isRun(removing) || isSplitRun(removing) ? (
              <>
                <p className="mt-1 text-body-sm text-on-surface-variant">
                  It runs over several days. Take away just {formatServiceDay(removingDay ?? removing.event_date)}, that day and the days after it, or all of it.
                </p>
                <div className="mt-5 flex flex-col gap-2">
                  {(
                    [
                      ['one', 'Only this day'],
                      ['following', 'This day and the days after it'],
                      ['all', 'All of it'],
                    ] as const
                  ).map(([which, label]) => (
                    <ActionButton
                      key={which}
                      tone="danger"
                      onClick={() => removeEvent.mutate({ run: removing, day: removingDay ?? removing.event_date, which })}
                      disabled={removeEvent.isPending}
                    >
                      {label}
                    </ActionButton>
                  ))}
                  <ActionButton tone="quiet" onClick={closeRemoving} disabled={removeEvent.isPending}>
                    Keep it
                  </ActionButton>
                </div>
              </>
            ) : (
            <>
            <p className="mt-1 text-body-sm text-on-surface-variant">
              It repeats. Take away just {formatServiceDay(removing.event_date)}, or this one and every one after it. Earlier ones stay.
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <ActionButton tone="danger" onClick={() => removeEvent.mutate(removing.id)} disabled={removeEvent.isPending}>
                Only this one
              </ActionButton>
              <ActionButton
                tone="danger"
                onClick={() => removeEvent.mutate({ series: removing.series_id!, from: removing.event_date })}
                disabled={removeEvent.isPending}
              >
                This one and every one after it
              </ActionButton>
              <ActionButton tone="quiet" onClick={closeRemoving} disabled={removeEvent.isPending}>
                Keep them
              </ActionButton>
            </div>
            </>
            )}
            <Refused className="mt-4" text={removeEvent.error ? errorText(removeEvent.error, 'Could not remove that event.') : null} />
          </div>
        </Overlay>
      )}
      {dialog}
    </div>
  )
}

/** "No end date" — a repeating event that goes on until somebody stops it (0235). */
function NoEndToggle({
  checked,
  onChange,
  label = 'No end date',
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label?: string
}) {
  return (
    <label className="mb-2 flex items-center gap-2 text-body-sm text-on-surface">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-[var(--color-primary)]"
      />
      {label}
    </label>
  )
}

/**
 * Who an event is for (0237): the whole church (no team), every team, or
 * any of them ticked. Whole church and All teams are offered only to
 * whoever may add events for the whole church; All teams is a shortcut
 * that ticks every team, and Whole church is ticked exactly when none is.
 */
function TeamChecklist({
  teams,
  extra,
  allNames,
  chosen,
  onChange,
  allTeams,
}: {
  teams: { id: string; name: string }[]
  extra: string[]
  allNames: { id: string; name: string }[]
  chosen: string[]
  onChange: (next: string[]) => void
  allTeams: boolean
}) {
  const toggle = (id: string) =>
    onChange(chosen.includes(id) ? chosen.filter((d) => d !== id) : [...chosen, id])
  const box = 'h-4 w-4 shrink-0 accent-[var(--color-primary)]'
  const everyTeam = teams.length > 1 && teams.every((d) => chosen.includes(d.id))
  return (
    <div className="flex flex-col gap-2">
      {allTeams && (
        <>
          <label className="flex items-center gap-2 text-body-sm font-medium text-on-surface">
            <input type="checkbox" checked={chosen.length === 0} onChange={() => onChange([])} className={box} />
            Whole church
          </label>
          {teams.length > 1 && (
            <label className="flex items-center gap-2 text-body-sm font-medium text-on-surface">
              <input
                type="checkbox"
                checked={everyTeam}
                onChange={() => onChange(everyTeam ? [] : teams.map((d) => d.id))}
                className={box}
              />
              All teams
            </label>
          )}
        </>
      )}
      <div className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2">
        {teams.map((d) => (
          <label key={d.id} className="flex min-w-0 items-center gap-2 text-body-sm text-on-surface">
            <input type="checkbox" checked={chosen.includes(d.id)} onChange={() => toggle(d.id)} className={box} />
            <span className="break-words">{d.name}</span>
          </label>
        ))}
        {extra.map((id) => (
          <label key={id} className="flex min-w-0 items-center gap-2 text-body-sm text-on-surface-variant">
            <input type="checkbox" checked disabled className={box} />
            <span className="break-words">{allNames.find((d) => d.id === id)?.name ?? 'Another team'}</span>
          </label>
        ))}
      </div>
    </div>
  )
}

/**
 * An event's links (0240): a name to show on its button and where it goes,
 * as many as it needs. A row with no address is left out when it is saved.
 */
function LinkList({
  links,
  onChange,
}: {
  links: { label: string; url: string }[]
  onChange: (next: { label: string; url: string }[]) => void
}) {
  const set = (i: number, part: Partial<{ label: string; url: string }>) =>
    onChange(links.map((l, j) => (j === i ? { ...l, ...part } : l)))
  return (
    <div className="flex flex-col gap-3">
      {links.map((l, i) => (
        <div key={i} role="group" aria-label={`Link ${i + 1}`} className="flex flex-col gap-2 rounded-[var(--radius-row)] p-3 hairline">
          <input
            value={l.label}
            onChange={(e) => set(i, { label: e.target.value })}
            aria-label={`Link ${i + 1} name`}
            placeholder="Name to show, e.g. Join on Zoom"
            maxLength={80}
            className={inputClasses}
          />
          <input
            value={l.url}
            onChange={(e) => set(i, { url: e.target.value })}
            aria-label={`Link ${i + 1} address`}
            // Not type="url": the browser would refuse a bare www. address
            // before the form's own check (webAddress) could give it https.
            type="text"
            inputMode="url"
            autoCapitalize="off"
            autoCorrect="off"
            placeholder="https://zoom.us/j/…"
            aria-invalid={webAddress(l.url) === false || undefined}
            className={inputClasses}
          />
          <button
            type="button"
            onClick={() => onChange(links.filter((_, j) => j !== i))}
            className="tap self-end text-label-md text-on-surface-faint hover:text-error hover:underline"
          >
            Remove this link
          </button>
        </div>
      ))}
      {links.length < 10 && (
        <button
          type="button"
          onClick={() => onChange([...links, { label: '', url: '' }])}
          className="tap self-start rounded-full px-4 text-label-md font-medium text-accent-blue-soft hairline hover:bg-raised"
        >
          + Add a link
        </button>
      )}
    </div>
  )
}
