import { useId, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { QueryState } from '../components/QueryState'
import { ActionButton, Field, PageHeader, SectionTile, SegmentedControl, Tile, inputClasses } from '../components/Surface'
import { DateField, TimeField } from '../components/DateTimeFields'
import { Switch } from '../components/SettingRows'
import { ChevronLeftIcon, ChevronRightIcon } from '../components/icons'
import { useConfirmAction } from '../components/ConfirmAction'
import { RecentlyDeleted } from '../components/RecentlyDeleted'
import { RECYCLE_BIN_KEY, deletedWithUndo } from '../lib/recycleBin'
import { Select } from '../components/Select'
import { useAuth } from '../auth/AuthContext'
import { usePermissions } from '../lib/usePermissions'
import { buildDiary, type DiaryEntry } from '../lib/churchDiary'
import { fetchEvents } from '../lib/churchEvents'
import { fetchServices } from '../lib/queries'
import {
  DIARY_KINDS,
  KIND_LABEL,
  PASTOR_DIARY_KEY,
  deleteDiaryEntry,
  fetchDiaryKeepers,
  fetchWriterNames,
  draftOf,
  draftTimes,
  fetchPastorDiary,
  localIso,
  occurrencesBetween,
  onDay,
  plusDays,
  saveDiaryEntry,
  standingNow,
  nextUp,
  timesOf,
  weekOf,
  type DiaryDraft,
  type DiaryKindOwn,
  type Occurrence,
  type PastorDiaryEntry,
} from '../lib/pastorDiary'
import { useNow } from '../lib/timeLeft'
import { showToast } from '../lib/toast'
import { useErrorText } from '../lib/useErrorText'

const KIND_LOOK: Record<DiaryKindOwn, { bar: string; chip: string }> = {
  appointment: { bar: 'border-l-accent-blue', chip: 'bg-accent-blue/15 text-accent-blue-soft' },
  unavailable: { bar: 'border-l-accent-red', chip: 'bg-accent-red/15 text-accent-red-soft' },
  available: { bar: 'border-l-accent-green', chip: 'bg-accent-green/15 text-accent-green-soft' },
}

const dayName = (d: Date) => d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
const timeName = (d: Date) => d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })

/**
 * The Pastor's Diary (0354): a diary of one's own, which nobody else
 * reads — appointments, and when one is unavailable or free — a week at a
 * time, with the church's services and events beside it. A tab beside the
 * Calendar for whoever keeps one.
 */
export function PastorDiaryPage() {
  const queryClient = useQueryClient()
  const now = useNow(true, 60_000)
  const [week, setWeek] = useState(() => weekOf(new Date()))
  const [editing, setEditing] = useState<PastorDiaryEntry | 'new' | null>(null)
  const [newDay, setNewDay] = useState<string | null>(null)
  const { session, isSuperAdmin, ownerId } = useAuth()
  const { can } = usePermissions()
  const me = session?.user.id ?? ''
  const keeps = can('diary.keep')
  // The Owner and an Admin keep the Pastor's diary with them (0356, 0357): whose diary, out of everybody who keeps one.
  const seesOthers = can('diary.others')

  const keepers = useQuery({ queryKey: [...PASTOR_DIARY_KEY, 'keepers'], queryFn: fetchDiaryKeepers, enabled: seesOthers })
  const [chosen, setChosen] = useState<string | null>(null)
  const keeper = seesOthers ? (chosen ?? keepers.data?.[0]?.id ?? (keeps ? me : '')) : me
  const keeperName = keeper === me ? null : (keepers.data?.find((k) => k.id === keeper)?.name ?? null)

  const diary = useQuery({ queryKey: [...PASTOR_DIARY_KEY, keeper], queryFn: () => fetchPastorDiary(keeper), enabled: !!keeper })
  // Whoever else wrote in this diary, by name: "Added by Ada Admin".
  const writerIds = useMemo(
    () => [...new Set((diary.data ?? []).map((e) => e.added_by).filter((id): id is string => !!id && id !== keeper && id !== me && id !== ownerId))].sort(),
    [diary.data, keeper, me, ownerId],
  )
  const writers = useQuery({ queryKey: [...PASTOR_DIARY_KEY, 'writers', writerIds], queryFn: () => fetchWriterNames(writerIds), enabled: writerIds.length > 0 })
  const writtenBy = (id: string | null | undefined): string | null =>
    !id || id === keeper ? null : id === me ? 'you' : id === ownerId ? 'the Owner' : (writers.data?.[id] ?? 'somebody else')
  const services = useQuery({ queryKey: ['services'], queryFn: fetchServices })
  const events = useQuery({ queryKey: ['church-events'], queryFn: fetchEvents })

  const todayIso = localIso(now)
  const weekEnd = plusDays(week, 7)
  const days = Array.from({ length: 7 }, (_, i) => plusDays(week, i))
  const entries = useMemo(() => diary.data ?? [], [diary.data])
  const inWeek = useMemo(() => occurrencesBetween(entries, week, weekEnd), [entries, week, weekEnd])
  const today = useMemo(() => occurrencesBetween(entries, plusDays(new Date(now.getFullYear(), now.getMonth(), now.getDate()), 0), plusDays(new Date(now.getFullYear(), now.getMonth(), now.getDate()), 2)), [entries, now])
  const current = standingNow(today, now)
  const next = current ? null : nextUp(today, now)
  // The church's own: services and events, from where they already are (lib/churchDiary).
  const church = useMemo(() => {
    const all = buildDiary({ people: [], services: services.data ?? [], events: events.data ?? [], today: todayIso, includePast: true })
    return all.filter((e) => e.kind === 'service' || e.kind === 'event')
  }, [services.data, events.data, todayIso])
  const churchOn = (iso: string): DiaryEntry[] => church.filter((e) => e.date === iso)
  const refresh = () => queryClient.invalidateQueries({ queryKey: PASTOR_DIARY_KEY })
  const thisWeek = localIso(week) === localIso(weekOf(now))

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Pastor’s Diary"
        description={
          keeperName
            ? `${keeperName}’s diary: appointments, and when they are free or unavailable. Only they, the Owner and the Admins see it; what you add says you added it.`
            : !keeper
              ? 'Nobody keeps a diary yet. It is a Pastor’s out of the box, or whoever Access & Privileges gives “Keep a diary”.'
              : isSuperAdmin
                ? 'Your own diary. Nobody else sees it.'
                : 'Your own diary: appointments, and when you are free or unavailable. Only you, the Owner and the Admins see it.'
        }
      />
      {seesOthers && (keepers.data?.length ?? 0) > (keeps ? 0 : 1) && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <span className="text-label-md text-on-surface-variant">Whose diary</span>
          <Select
            value={keeper}
            onChange={(v) => {
              setChosen(v)
              setEditing(null)
            }}
            options={[...(keepers.data ?? []).map((k) => ({ value: k.id, label: k.name || 'Somebody' })), ...(keeps ? [{ value: me, label: 'My own' }] : [])]}
            aria-label="Whose diary"
          />
        </div>
      )}
      {/* An Admin with nobody's diary to open, and none of their own: the header says so, and there is nothing to add to. */}
      {keeper && (
      <QueryState isLoading={diary.isLoading} error={diary.error}>
        <div className="flex flex-col gap-6">
          <Tile className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-body-md text-on-surface">
              <span className="text-on-surface-variant">Now: </span>
              {current ? (
                <>
                  <span className="font-semibold">{current.entry.kind === 'appointment' ? current.entry.title : KIND_LABEL[current.entry.kind]}</span>
                  {current.entry.kind !== 'appointment' && current.entry.title !== KIND_LABEL[current.entry.kind] && <> ({current.entry.title})</>}
                  {' '}until {current.end.toDateString() === now.toDateString() ? timeName(current.end) : `${dayName(current.end)} ${current.entry.all_day ? '' : timeName(current.end)}`.trim()}
                </>
              ) : (
                <>
                  <span className="font-semibold">Nothing on</span>
                  {next && (
                    <span className="text-on-surface-variant">
                      {' '}· next, {next.entry.kind === 'appointment' ? next.entry.title : KIND_LABEL[next.entry.kind].toLowerCase()}{' '}
                      {next.start.toDateString() === now.toDateString() ? `at ${timeName(next.start)}` : `${dayName(next.start)}${next.entry.all_day ? '' : ` ${timeName(next.start)}`}`}
                    </span>
                  )}
                </>
              )}
            </p>
            {editing === null && (
              <ActionButton
                onClick={() => {
                  setNewDay(null)
                  setEditing('new')
                }}
              >
                Add to the diary
              </ActionButton>
            )}
          </Tile>

          {editing !== null && (
            <SectionTile title={editing === 'new' ? 'Add to the diary' : `Change ${editing.title}`}>
              <EntryForm
                key={editing === 'new' ? `new-${newDay}` : editing.id}
                editing={editing === 'new' ? null : editing}
                keeper={keeper}
                day={newDay ?? (thisWeek ? todayIso : localIso(week))}
                onDone={async (said) => {
                  setEditing(null)
                  await refresh()
                  showToast(said)
                }}
                onCancel={() => setEditing(null)}
                onDeleted={async (id) => {
                  setEditing(null)
                  await refresh()
                  // Into Recently deleted (0359): Undo puts it straight back.
                  deletedWithUndo('Deleted', 'diary_entry', id, async () => {
                    await Promise.all([refresh(), queryClient.invalidateQueries({ queryKey: RECYCLE_BIN_KEY })])
                  })
                  void queryClient.invalidateQueries({ queryKey: RECYCLE_BIN_KEY })
                }}
              />
            </SectionTile>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ActionButton tone="quiet" size="sm" aria-label="The week before" onClick={() => setWeek(plusDays(week, -7))} glyph={<ChevronLeftIcon width={16} height={16} />}>
                {''}
              </ActionButton>
              <h2 className="text-headline-sm text-on-surface">
                {thisWeek ? 'This week' : `${dayName(week)} – ${dayName(plusDays(week, 6))}`}
              </h2>
              <ActionButton tone="quiet" size="sm" aria-label="The week after" onClick={() => setWeek(plusDays(week, 7))} glyph={<ChevronRightIcon width={16} height={16} />}>
                {''}
              </ActionButton>
            </div>
            {!thisWeek && (
              <ActionButton tone="ghost" size="sm" onClick={() => setWeek(weekOf(new Date()))}>
                Back to this week
              </ActionButton>
            )}
          </div>

          <ol className="flex flex-col gap-3">
            {days.map((d) => {
              const iso = localIso(d)
              const mine = onDay(inWeek, iso)
              const theirs = churchOn(iso)
              const isToday = iso === todayIso
              return (
                <li key={iso}>
                  <Tile as="section" aria-label={dayName(d)} className={`flex flex-col gap-2 ${isToday ? 'ring-2 ring-primary/40' : ''}`}>
                    <div className="flex items-center justify-between gap-3">
                      <h3 className={`text-body-md font-semibold ${isToday ? 'text-primary' : 'text-on-surface'}`}>
                        {dayName(d)}
                        {isToday && <span className="ml-2 font-mono text-label-sm text-on-surface-variant">Today</span>}
                      </h3>
                      <ActionButton
                        tone="ghost"
                        size="sm"
                        aria-label={`Add to ${dayName(d)}`}
                        onClick={() => {
                          setNewDay(iso)
                          setEditing('new')
                          window.scrollTo?.({ top: 0, behavior: 'smooth' })
                        }}
                      >
                        Add
                      </ActionButton>
                    </div>
                    {mine.length === 0 && theirs.length === 0 && <p className="text-body-sm text-on-surface-faint">Nothing in the diary.</p>}
                    {mine.length > 0 && (
                      <ul className="flex flex-col gap-1.5">
                        {mine.map((o) => (
                          <li key={o.key}>
                            <OwnLine occurrence={o} onOpen={() => setEditing(o.entry)} addedBy={writtenBy(o.entry.added_by)} />
                          </li>
                        ))}
                      </ul>
                    )}
                    {theirs.length > 0 && (
                      <ul className="flex flex-col gap-1" aria-label="At church">
                        {theirs.map((e) => (
                          <li key={`${e.kind}-${e.id}`} className="flex flex-wrap items-baseline gap-x-2 text-body-sm text-on-surface-variant">
                            <span className="font-mono text-label-sm text-on-surface-faint">Church</span>
                            <span className="text-on-surface">{e.title}</span>
                            {e.detail && <span>{e.detail}</span>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </Tile>
                </li>
              )
            })}
          </ol>
          <RecentlyDeleted kind="diary_entry" noun="entry" onPutBack={refresh} />
        </div>
      </QueryState>
      )}
    </div>
  )
}

/** One of your own on a day: its time, what it is, and where; pressed to change it. */
function OwnLine({ occurrence: o, onOpen, addedBy }: { occurrence: Occurrence; onOpen: () => void; addedBy: string | null }) {
  const look = KIND_LOOK[o.entry.kind]
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`tap flex w-full flex-col gap-0.5 rounded-[var(--radius-chip)] border-l-4 bg-raised px-3 py-2 text-left hover:bg-raised-strong ${look.bar}`}
      aria-label={`${o.entry.title}, ${timesOf(o)}. Change it`}
    >
      <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="font-mono text-label-md text-on-surface-variant">{timesOf(o)}</span>
        {o.entry.kind !== 'appointment' && <span className={`rounded-full px-2 py-0.5 font-mono text-label-sm ${look.chip}`}>{KIND_LABEL[o.entry.kind]}</span>}
      </span>
      <span className="min-w-0 break-words text-body-md text-on-surface">{o.entry.title}</span>
      {(o.entry.place || o.entry.repeat_weekly_until) && (
        <span className="text-body-sm text-on-surface-variant">
          {o.entry.place}
          {o.entry.place && o.entry.repeat_weekly_until && ' · '}
          {o.entry.repeat_weekly_until && `Every week until ${new Date(`${o.entry.repeat_weekly_until}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`}
        </span>
      )}
      {addedBy && <span className="text-label-sm text-on-surface-faint">Added by {addedBy}</span>}
    </button>
  )
}

type Spot = 'title' | 'date' | 'times' | 'repeat'

/** Adding or changing an entry. Every problem said at once (AGENTS §5). */
function EntryForm({
  editing,
  keeper,
  day,
  onDone,
  onCancel,
  onDeleted,
}: {
  editing: PastorDiaryEntry | null
  /** Whose diary it goes in: the keeper's own, or theirs by the Owner (0356). */
  keeper: string
  day: string
  onDone: (said: string) => Promise<void>
  onCancel: () => void
  /** Deleted (0359): the page says so, with Undo. */
  onDeleted: (id: string) => Promise<void>
}) {
  const errorText = useErrorText()
  const ids = useId()
  const { ask, dialog } = useConfirmAction()
  const [d, setD] = useState<DiaryDraft>(() =>
    editing ? draftOf(editing) : { kind: 'appointment', title: '', date: day, endDate: day, allDay: false, startTime: '10:00', endTime: '11:00', place: '', notes: '', repeatUntil: '' },
  )
  const [repeats, setRepeats] = useState(!!editing?.repeat_weekly_until)
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const spots = useRef<Partial<Record<Spot, HTMLDivElement | null>>>({})
  const set = <K extends keyof DiaryDraft>(k: K, v: DiaryDraft[K]) => setD((now) => ({ ...now, [k]: v }))

  const problems: { spot: Spot; text: string }[] = []
  if (d.kind === 'appointment' && !d.title.trim()) problems.push({ spot: 'title', text: 'Say what the appointment is.' })
  if (!d.date) problems.push({ spot: 'date', text: 'Choose the day.' })
  else if (!draftTimes(d)) problems.push({ spot: 'times', text: d.allDay ? 'The last day cannot be before the first.' : 'The end has to be after the start.' })
  if (repeats && (!d.repeatUntil || d.repeatUntil < d.date)) problems.push({ spot: 'repeat', text: 'Choose the last week it repeats, after the first day.' })

  const of = (spot: Spot) => (tried ? (problems.find((p) => p.spot === spot) ?? null) : null)
  const errorId = (spot: Spot) => `${ids}-${spot}-error`
  const under = (spot: Spot) => {
    const p = of(spot)
    return p ? (
      <p id={errorId(spot)} className="text-label-md font-medium text-accent-red-soft">
        {p.text}
      </p>
    ) : null
  }
  const at = (spot: Spot) => (el: HTMLDivElement | null) => void (spots.current[spot] = el)
  const goTo = (spot: Spot) => {
    const box = spots.current[spot]
    box?.querySelector<HTMLElement>('input, textarea, button')?.focus({ preventScroll: true })
    box?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
  }

  const save = async () => {
    setTried(true)
    if (problems.length > 0) {
      goTo(problems[0].spot)
      return
    }
    setBusy(true)
    setError(null)
    try {
      await saveDiaryEntry({ ...d, repeatUntil: repeats ? d.repeatUntil : '' }, editing?.id, keeper)
      await onDone(editing ? 'Changed' : 'Added to the diary')
    } catch (err) {
      setError(errorText(err, 'It could not be saved.'))
      setBusy(false)
    }
  }

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void save()
      }}
    >
      <SegmentedControl label="What it is" value={d.kind} onChange={(k) => set('kind', k)} options={DIARY_KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))} />
      <div ref={at('title')} className="flex flex-col gap-2">
        <Field label={d.kind === 'appointment' ? 'What' : 'What (if you like)'}>
          <input
            className={`${inputClasses} ${of('title') ? 'field-error' : ''}`}
            value={d.title}
            maxLength={120}
            onChange={(e) => set('title', e.target.value)}
            placeholder={d.kind === 'appointment' ? 'Hospital visit, Mr and Mrs Okafor' : d.kind === 'unavailable' ? 'Day off' : 'Office hours'}
            aria-label="What"
            {...(of('title') ? { 'aria-invalid': true, 'aria-describedby': errorId('title') } : {})}
          />
        </Field>
        {under('title')}
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-body-md text-on-surface">All day</span>
        <Switch checked={d.allDay} onChange={(on) => set('allDay', on)} label="All day" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div ref={at('date')} className="flex flex-col gap-2">
          <Field label={d.allDay ? 'From' : 'Day'}>
            <DateField
              value={d.date}
              onChange={(v) => setD((now) => ({ ...now, date: v, endDate: now.endDate < v ? v : now.endDate }))}
              clearable={false}
              aria-label={d.allDay ? 'From' : 'Day'}
            />
          </Field>
          {under('date')}
        </div>
        {d.allDay ? (
          <div ref={at('times')} className="flex flex-col gap-2">
            <Field label="To">
              <DateField value={d.endDate} onChange={(v) => set('endDate', v)} clearable={false} aria-label="To" />
            </Field>
            {under('times')}
          </div>
        ) : (
          <div ref={at('times')} className="flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-2">
              <Field label="Starts">
                <TimeField value={d.startTime} onChange={(v) => set('startTime', v)} aria-label="Starts" />
              </Field>
              <Field label="Ends">
                <TimeField value={d.endTime} onChange={(v) => set('endTime', v)} aria-label="Ends" />
              </Field>
            </div>
            {under('times')}
          </div>
        )}
      </div>
      <Field label="Where (if it matters)">
        <input className={inputClasses} value={d.place} maxLength={120} onChange={(e) => set('place', e.target.value)} aria-label="Where" />
      </Field>
      <Field label="Notes, for you">
        <textarea className={`${inputClasses} min-h-16 py-2.5`} value={d.notes} maxLength={2000} onChange={(e) => set('notes', e.target.value)} aria-label="Notes" />
      </Field>
      <div ref={at('repeat')} className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <span className="text-body-md text-on-surface">Every week</span>
          <Switch checked={repeats} onChange={setRepeats} label="Every week" />
        </div>
        {repeats && (
          <Field label="Until">
            <DateField value={d.repeatUntil} onChange={(v) => set('repeatUntil', v)} clearable={false} aria-label="Until" />
          </Field>
        )}
        {under('repeat')}
      </div>
      {tried && problems.length > 0 && (
        <div role="alert" aria-label="What to put right" className="rounded-[var(--radius-chip)] bg-error-container px-3.5 py-3 text-body-sm text-on-error-container">
          <p className="font-semibold">Not saved yet:</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            {problems.map((p) => (
              <li key={p.spot}>
                <button type="button" onClick={() => goTo(p.spot)} className="block text-left font-medium underline underline-offset-2">
                  {p.text}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {error && (
        <p role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <ActionButton type="submit" disabled={busy}>
          {busy ? 'Saving…' : editing ? 'Save the changes' : 'Add to the diary'}
        </ActionButton>
        <ActionButton tone="quiet" onClick={onCancel} disabled={busy}>
          Cancel
        </ActionButton>
        {editing && (
          <ActionButton
            tone="ghost"
            size="sm"
            className="ml-auto"
            disabled={busy}
            onClick={() =>
              ask({
                title: `Delete ${editing.title}?`,
                body: `${editing.repeat_weekly_until ? 'Every week of it is taken out of the diary.' : 'It is taken out of the diary.'} It can be put back from Recently deleted for 30 days.`,
                confirmLabel: 'Delete it',
                onConfirm: () => {
                  setBusy(true)
                  deleteDiaryEntry(editing.id)
                    .then(() => onDeleted(editing.id))
                    .catch((err: unknown) => {
                      setError(errorText(err, 'It could not be deleted.'))
                      setBusy(false)
                    })
                },
              })
            }
          >
            Delete
          </ActionButton>
        )}
      </div>
      {dialog}
    </form>
  )
}
