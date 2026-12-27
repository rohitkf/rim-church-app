import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { QueryState } from '../components/QueryState'
import { notRead } from '../lib/notRead'
import { ActionButton, PageHeader, Tile } from '../components/Surface'
import { ChevronLeftIcon, ChevronRightIcon } from '../components/icons'
import { RecentlyDeleted } from '../components/RecentlyDeleted'
import { Select } from '../components/Select'
import { DiaryWeekGrid, type GridAllDay, type GridBlock } from '../components/DiaryWeekGrid'
import { DiaryEntrySheet } from '../components/DiaryEntrySheet'
import { DiaryAnswerSheet, DiaryRequestSheet, DiaryRequestsWaiting, MyDiaryRequests } from '../components/DiaryBookingParts'
import { RECYCLE_BIN_KEY, UNDO_MS, deletedWithUndo } from '../lib/recycleBin'
import { useAuth } from '../auth/AuthContext'
import { usePermissions } from '../lib/usePermissions'
import { buildDiary } from '../lib/churchDiary'
import { fetchEvents } from '../lib/churchEvents'
import { fetchServices } from '../lib/queries'
import {
  KIND_LABEL,
  PASTOR_DIARY_KEY,
  fetchDiaryKeepers,
  fetchPastorDiary,
  fetchWriterNames,
  localIso,
  newDraft,
  nextHourOn,
  nextUp,
  occurrencesBetween,
  plusDays,
  standingNow,
  weekOf,
  type DiaryDraft,
  type Occurrence,
  type PastorDiaryEntry,
} from '../lib/pastorDiary'
import {
  BOOKING_RULES,
  DIARY_BOOKINGS_KEY,
  HOW_LABEL,
  fetchBookable,
  fetchFreeSlots,
  fetchKeeperBookings,
  fetchMyBookings,
  fetchMyQueue,
  fetchTaken,
  meetingFrom,
  type DiaryBooking,
  type FreeSlot,
} from '../lib/diaryBookings'
import { useNow } from '../lib/timeLeft'
import { showToast } from '../lib/toast'
import { READER_LOCALE } from '../lib/readerLocale'

const dayName = (d: Date) => d.toLocaleDateString(READER_LOCALE, { weekday: 'short', day: 'numeric', month: 'short' })
const timeName = (d: Date) => d.toLocaleTimeString(READER_LOCALE, { hour: '2-digit', minute: '2-digit' })

/** The week shown, and the arrows either side of it. */
function WeekNav({ week, setWeek, now, earliest, latest }: { week: Date; setWeek: (d: Date) => void; now: Date; earliest?: Date; latest?: Date }) {
  const thisWeek = localIso(week) === localIso(weekOf(now))
  const before = plusDays(week, -7)
  const after = plusDays(week, 7)
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <ActionButton
          tone="quiet"
          size="sm"
          aria-label="The week before"
          disabled={!!earliest && before < weekOf(earliest)}
          onClick={() => setWeek(before)}
          glyph={<ChevronLeftIcon width={16} height={16} />}
        >
          {''}
        </ActionButton>
        <h2 className="text-headline-sm text-on-surface">{thisWeek ? 'This week' : `${dayName(week)} – ${dayName(plusDays(week, 6))}`}</h2>
        <ActionButton
          tone="quiet"
          size="sm"
          aria-label="The week after"
          disabled={!!latest && after > latest}
          onClick={() => setWeek(after)}
          glyph={<ChevronRightIcon width={16} height={16} />}
        >
          {''}
        </ActionButton>
      </div>
      {!thisWeek && (
        <ActionButton tone="ghost" size="sm" className="max-sm:-ml-3.5" onClick={() => setWeek(weekOf(new Date()))}>
          Back to this week
        </ActionButton>
      )}
    </div>
  )
}

/** The church's services and events, in the grid's whole-day row. */
function useChurchDays(todayIso: string): GridAllDay[] {
  const services = useQuery({ queryKey: ['services'], queryFn: fetchServices })
  const events = useQuery({ queryKey: ['church-events'], queryFn: fetchEvents })
  return useMemo(() => {
    const all = buildDiary({ people: [], services: services.data ?? [], events: events.data ?? [], today: todayIso, includePast: true })
    return all
      .filter((e) => e.kind === 'service' || e.kind === 'event')
      .map((e) => ({ key: `church-${e.kind}-${e.id}-${e.date}`, day: e.date, title: e.detail ? `${e.title} · ${e.detail}` : e.title, tone: 'church' as const }))
  }, [services.data, events.data, todayIso])
}

/**
 * The Pastor's Diary (0354, 0362). For whoever keeps a diary, and whoever
 * opens theirs (an Admin, the Owner): the week as hours down and days
 * across — drag down a day, or press and hold on a phone, to add free time,
 * time away or an appointment there — with the requests for their time to
 * answer. For everybody else: the keeper's free time, and nothing else of
 * the diary, to ask for a meeting in (BookTime).
 */
export function PastorDiaryPage() {
  const { can } = usePermissions()
  const keeps = can('diary.keep')
  const seesOthers = can('diary.others')
  if (!keeps && !seesOthers) return can('diary.book') ? <BookTime /> : <PageHeader title="Pastor’s Diary" description="Nothing here is open to you." />
  return <KeeperDiary keeps={keeps} seesOthers={seesOthers} />
}

function KeeperDiary({ keeps, seesOthers }: { keeps: boolean; seesOthers: boolean }) {
  const queryClient = useQueryClient()
  const now = useNow(true, 60_000)
  const [week, setWeek] = useState(() => weekOf(new Date()))
  const [sheet, setSheet] = useState<{ draft: DiaryDraft; editing: PastorDiaryEntry | null; day: string | null } | null>(null)
  const [answering, setAnswering] = useState<DiaryBooking | null>(null)
  const { session, isSuperAdmin, ownerId } = useAuth()
  const me = session?.user.id ?? ''

  // The Owner and an Admin keep the Pastor's diary with them (0356, 0357): whose diary, out of everybody who keeps one.
  const keepers = useQuery({ queryKey: [...PASTOR_DIARY_KEY, 'keepers'], queryFn: fetchDiaryKeepers, enabled: seesOthers })
  const [chosen, setChosen] = useState<string | null>(null)
  const keeper = seesOthers ? (chosen ?? keepers.data?.[0]?.id ?? (keeps ? me : '')) : me
  const keeperName = keeper === me ? null : (keepers.data?.find((k) => k.id === keeper)?.name ?? null)

  const diary = useQuery({ queryKey: [...PASTOR_DIARY_KEY, keeper], queryFn: () => fetchPastorDiary(keeper), enabled: !!keeper })
  const bookings = useQuery({ queryKey: [...DIARY_BOOKINGS_KEY, 'keeper', keeper], queryFn: () => fetchKeeperBookings(keeper), enabled: !!keeper })
  // Whoever else wrote in this diary, by name: "Added by Ada Admin".
  const writerIds = useMemo(
    () => [...new Set((diary.data ?? []).map((e) => e.added_by).filter((id): id is string => !!id && id !== keeper && id !== me && id !== ownerId))].sort(),
    [diary.data, keeper, me, ownerId],
  )
  const writers = useQuery({ queryKey: [...PASTOR_DIARY_KEY, 'writers', writerIds], queryFn: () => fetchWriterNames(writerIds), enabled: writerIds.length > 0 })
  const writtenBy = (id: string | null | undefined): string | null =>
    !id || id === keeper ? null : id === me ? 'you' : id === ownerId ? 'the Owner' : (writers.data?.[id] ?? 'somebody else')

  const todayIso = localIso(now)
  const church = useChurchDays(todayIso)
  const days = Array.from({ length: 7 }, (_, i) => plusDays(week, i))
  const entries = useMemo(() => diary.data ?? [], [diary.data])
  const inWeek = useMemo(() => occurrencesBetween(entries, week, plusDays(week, 7)), [entries, week])
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const today = useMemo(() => occurrencesBetween(entries, new Date(todayStart), plusDays(new Date(todayStart), 2)), [entries, todayStart])
  const current = standingNow(today, now)
  const next = current ? null : nextUp(today, now)
  const refresh = () => queryClient.invalidateQueries({ queryKey: PASTOR_DIARY_KEY })
  // A meeting somebody booked, by its diary entry: so the grid can say who.
  const bookedFor = new Map((bookings.data ?? []).filter((b) => b.status === 'approved' && b.entry_id).map((b) => [b.entry_id!, b]))

  const open = (draft: DiaryDraft, editing: PastorDiaryEntry | null = null, day: string | null = null) => setSheet({ draft, editing, day })
  // Which day of it was pressed goes with it (0375): one of a repeat can be changed by itself.
  const openEntry = (o: Occurrence) => open(newDraft(new Date(o.entry.starts_at), new Date(o.entry.ends_at)), o.entry, o.day)

  const blocks: GridBlock[] = [
    ...inWeek
      .filter((o) => !o.entry.all_day)
      .map((o) => {
        const booked = bookedFor.get(o.entry.id)
        const by = writtenBy(o.entry.added_by)
        return {
          key: o.key,
          start: o.start,
          end: o.end,
          tone: o.entry.kind,
          title: o.entry.kind === 'appointment' || o.entry.title !== KIND_LABEL[o.entry.kind] ? o.entry.title : KIND_LABEL[o.entry.kind],
          sub: booked ? `Booked by ${booked.asked_by_name}` : (o.entry.place ?? (by ? `Added by ${by}` : undefined)),
          onOpen: () => openEntry(o),
        } satisfies GridBlock
      }),
    ...(bookings.data ?? [])
      .filter((b) => b.status === 'waiting')
      .map((b) => ({
        key: `ask-${b.id}`,
        start: new Date(b.starts_at),
        end: new Date(b.ends_at),
        tone: 'waiting' as const,
        title: `${b.asked_by_name} asks`,
        sub: HOW_LABEL[b.how],
        onOpen: () => setAnswering(b),
      })),
  ]
  const allDay: GridAllDay[] = [
    ...inWeek
      .filter((o) => o.entry.all_day)
      .flatMap((o) =>
        days
          .filter((d) => o.start < plusDays(d, 1) && o.end > d)
          .map((d) => ({ key: `${o.key}-${localIso(d)}`, day: localIso(d), title: o.entry.title, tone: o.entry.kind, onOpen: () => openEntry(o) })),
      ),
    ...church,
  ]

  return (
    <div className="max-w-5xl">
      <PageHeader
        title="Pastor’s Diary"
        description={
          keeperName
            ? `${keeperName}’s diary. Only they, the Owner and the Admins see it; what you add says you added it. Others see only when they are free, to ask for a time.`
            : !keeper
              ? 'Nobody keeps a diary yet. It is a Pastor’s out of the box, or whoever Access & Privileges gives “Keep a diary”.'
              : isSuperAdmin
                ? 'Your own diary. Mark when you are free and people can ask for a time; nobody sees anything else of it.'
                : 'Your own diary. Mark when you are free and people can ask for a time in it; only you, the Owner and the Admins see the rest.'
        }
      />
      {seesOthers && (keepers.data?.length ?? 0) > (keeps ? 0 : 1) && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <span className="text-label-md text-on-surface-variant">Whose diary</span>
          <Select
            value={keeper}
            onChange={(v) => {
              setChosen(v)
              setSheet(null)
            }}
            options={[...(keepers.data ?? []).map((k) => ({ value: k.id, label: k.name || 'Somebody' })), ...(keeps ? [{ value: me, label: 'My own' }] : [])]}
            aria-label="Whose diary"
          />
        </div>
      )}
      {keeper && (
        <QueryState isLoading={notRead(diary)} error={diary.error}>
          <div className="flex flex-col gap-5">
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
              <ActionButton
                onClick={() => {
                  const { start, end } = nextHourOn(todayIso, now)
                  open(newDraft(start, end))
                }}
              >
                Add to the diary
              </ActionButton>
            </Tile>

            <DiaryRequestsWaiting bookings={bookings.data ?? []} onAnswer={setAnswering} />

            <WeekNav week={week} setWeek={setWeek} now={now} />
            <p className="-mt-2 text-body-sm text-on-surface-variant">
              Drag down a day to add free time, time away or an appointment — on a phone, press and hold first, then drag. Press anything in the diary to change it.
            </p>
            <DiaryWeekGrid
              days={days}
              blocks={blocks}
              allDay={allDay}
              now={now}
              label={keeperName ? `${keeperName}’s week` : 'Your week'}
              focusDay={days.some((d) => localIso(d) === todayIso) ? todayIso : undefined}
              onSelect={(start, end) => open(newDraft(start, end))}
              onDay={(iso) => {
                const { start, end } = nextHourOn(iso, now)
                open(newDraft(start, end))
              }}
            />
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-label-md text-on-surface-variant" aria-label="What the colours mean">
              <li><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-accent-green" />Free: people can ask for a time</li>
              <li><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-accent-red" />Unavailable</li>
              <li><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm bg-accent-blue" />Appointment or meeting</li>
              <li><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-sm border-2 border-dashed border-accent-orange" />Somebody asking</li>
            </ul>
            <RecentlyDeleted kind="diary_entry" noun="entry" plural="entries" onPutBack={refresh} />
          </div>
        </QueryState>
      )}
      {sheet && (
        <DiaryEntrySheet
          key={sheet.editing ? `${sheet.editing.id}:${sheet.day ?? ''}` : `${sheet.draft.date}-${sheet.draft.startTime}`}
          draft={sheet.draft}
          editing={sheet.editing}
          day={sheet.day}
          keeper={keeper}
          bookedBy={sheet.editing ? (bookedFor.get(sheet.editing.id)?.asked_by_name ?? null) : null}
          onClose={() => setSheet(null)}
          onDone={async (said, undo) => {
            setSheet(null)
            await refresh()
            if (!undo) return void showToast(said)
            // Part of a repeat taken out (0375): nothing went to Recently deleted, so Undo is here.
            showToast(said, 'success', UNDO_MS, {
              label: 'Undo',
              run: () =>
                void undo()
                  .then(refresh)
                  .then(() => showToast('Put back'))
                  .catch(() => showToast('It could not be put back. Open the entry and change when it repeats.', 'error', 6000)),
            })
          }}
          onDeleted={async (id) => {
            setSheet(null)
            await refresh()
            // Into Recently deleted (0359): Undo puts it straight back.
            deletedWithUndo('Deleted', 'diary_entry', id, async () => {
              await Promise.all([refresh(), queryClient.invalidateQueries({ queryKey: RECYCLE_BIN_KEY })])
            })
            void queryClient.invalidateQueries({ queryKey: RECYCLE_BIN_KEY })
          }}
        />
      )}
      {answering && (
        <DiaryAnswerSheet
          booking={answering}
          onClose={() => setAnswering(null)}
          onDone={async (said) => {
            setAnswering(null)
            await refresh()
            showToast(said)
          }}
        />
      )}
    </div>
  )
}

/**
 * Asking for time in the Pastor's diary (0362): the keeper's free time, a
 * week at a time — never anything else of the diary — and your own
 * requests. Tap the free time (or drag in it) to ask for a meeting there.
 */
function BookTime() {
  const queryClient = useQueryClient()
  const now = useNow(true, 60_000)
  const { session } = useAuth()
  const me = session?.user.id ?? ''
  const [week, setWeek] = useState(() => weekOf(new Date()))
  const [asking, setAsking] = useState<{ slot: FreeSlot; start: Date; end: Date } | null>(null)
  const bookable = useQuery({ queryKey: [...DIARY_BOOKINGS_KEY, 'bookable'], queryFn: fetchBookable })
  const [chosen, setChosen] = useState<string | null>(null)
  const keeper = chosen ?? bookable.data?.[0]?.id ?? ''
  const keeperName = bookable.data?.find((k) => k.id === keeper)?.name || 'the Pastor'
  const weekEnd = plusDays(week, 7)
  // All the free time there is to ask for (the database gives two hours to six weeks ahead whatever is asked), read
  // once: a week's worth is drawn, and the rest is where another time is offered from.
  const ahead = useQuery({ queryKey: [...DIARY_BOOKINGS_KEY, 'free', keeper], queryFn: () => fetchFreeSlots(keeper, new Date(), plusDays(new Date(), BOOKING_RULES.weeksAhead * 7 + 1)), enabled: !!keeper })
  const slots = { ...ahead, data: ahead.data?.filter((s) => s.start < weekEnd && s.end > week) }
  // What other people have asked for or been given (0382): when, never who.
  const taken = useQuery({ queryKey: [...DIARY_BOOKINGS_KEY, 'taken', keeper], queryFn: () => fetchTaken(keeper, new Date(), plusDays(new Date(), BOOKING_RULES.weeksAhead * 7 + 1)), enabled: !!keeper })
  const mine = useQuery({ queryKey: [...DIARY_BOOKINGS_KEY, 'mine', me], queryFn: () => fetchMyBookings(me), enabled: !!me })
  // Places in the queue, only while something of yours waits; live with diary_bookings (lib/liveTables).
  const anyWaiting = (mine.data ?? []).some((b) => b.status === 'waiting')
  const queue = useQuery({ queryKey: [...DIARY_BOOKINGS_KEY, 'queue', me], queryFn: fetchMyQueue, enabled: !!me && anyWaiting })
  const days = Array.from({ length: 7 }, (_, i) => plusDays(week, i))
  const refresh = () => queryClient.invalidateQueries({ queryKey: DIARY_BOOKINGS_KEY })

  const blocks: GridBlock[] = [
    ...(slots.data ?? []).map((s, i) => ({ key: `free-${i}`, start: s.start, end: s.end, tone: 'free' as const, title: 'Free' })),
    ...(mine.data ?? [])
      .filter((b) => b.keeper_id === keeper && (b.status === 'waiting' || b.status === 'approved'))
      .map((b) => ({
        key: `mine-${b.id}`,
        start: new Date(b.starts_at),
        end: new Date(b.ends_at),
        tone: b.status === 'waiting' ? ('waiting' as const) : ('booked' as const),
        title: b.status === 'waiting' ? 'You asked' : 'Your meeting',
        sub: HOW_LABEL[b.how],
      })),
    ...(taken.data ?? [])
      .filter((t) => t.start < weekEnd && t.end > week)
      .map((t, i) => ({
        key: `other-${i}`,
        start: t.start,
        end: t.end,
        tone: t.state === 'waiting' ? ('asked' as const) : ('taken' as const),
        title: t.state === 'waiting' ? 'Asked' : 'Taken',
        sub: 'by somebody else',
      })),
  ]

  return (
    <div className="max-w-5xl">
      <PageHeader
        title="Pastor’s Diary"
        description={`See when ${keeperName} is free, and ask for a time to meet. They say yes or no; a yes puts it in their diary, and you are told.`}
      />
      <QueryState isLoading={notRead(bookable)} error={bookable.error}>
        {(bookable.data?.length ?? 0) === 0 ? (
          <div className="flex flex-col gap-5">
            <Tile className="flex flex-col gap-2">
              <p className="text-body-md text-on-surface">Nobody has free time to ask for just now.</p>
              <p className="text-body-sm text-on-surface-variant">
                When the Pastor marks time free, it shows here. If it can’t wait, <Link to="/calls" className="font-medium text-primary underline-offset-2 hover:underline">ask for a call</Link>.
              </p>
            </Tile>
            <MyDiaryRequests bookings={mine.data ?? []} queue={queue.data} now={now} onChanged={async (said) => { await refresh(); showToast(said) }} />
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {(bookable.data?.length ?? 0) > 1 && (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-label-md text-on-surface-variant">Whose diary</span>
                <Select value={keeper} onChange={setChosen} options={(bookable.data ?? []).map((k) => ({ value: k.id, label: k.name || 'Somebody' }))} aria-label="Whose diary" />
              </div>
            )}
            <MyDiaryRequests bookings={mine.data ?? []} queue={queue.data} now={now} onChanged={async (said) => { await refresh(); showToast(said) }} />
            <WeekNav week={week} setWeek={setWeek} now={now} earliest={now} latest={plusDays(now, BOOKING_RULES.weeksAhead * 7)} />
            <p className="-mt-2 text-body-sm text-on-surface-variant">
              Tap a time in the green to ask for it — or drag down it for longer; on a phone, press and hold first. From five minutes to two hours, at least two hours ahead.
            </p>
            {(taken.data?.length ?? 0) > 0 && (
              <p className="-mt-3 text-body-sm text-on-surface-variant">Grey is somebody else’s: dashed is time they have asked for, solid is time they were given.</p>
            )}
            <DiaryWeekGrid
              days={days}
              blocks={blocks}
              now={now}
              label={`When ${keeperName} is free`}
              focusDay={slots.data?.[0] ? localIso(slots.data[0].start) : undefined}
              onSelect={(start, end) => {
                const meeting = meetingFrom(slots.data ?? [], start, end)
                if (meeting) setAsking(meeting)
                else showToast('Choose a time in the green: that is when they are free.', 'error', 4000)
              }}
            />
            {!notRead(slots) && (slots.data?.length ?? 0) === 0 && <p className="text-body-sm text-on-surface-variant">No free time this week. Try the week after.</p>}
          </div>
        )}
      </QueryState>
      {asking && (
        <DiaryRequestSheet
          keeper={keeper}
          keeperName={keeperName}
          slot={asking.slot}
          start={asking.start}
          end={asking.end}
          slots={ahead.data ?? []}
          taken={taken.data ?? []}
          onClose={() => setAsking(null)}
          onDone={async () => {
            setAsking(null)
            await refresh()
            showToast(`Asked. ${keeperName} is told.`)
          }}
        />
      )}
    </div>
  )
}
