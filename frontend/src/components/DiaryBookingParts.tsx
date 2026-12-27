import { useState } from 'react'
import { ActionButton, Field, Overlay, SegmentedControl, Tile, inputClasses } from './Surface'
import { Select } from './Select'
import { useConfirmAction } from './ConfirmAction'
import {
  BOOKING_RULES,
  HOW_LABEL,
  MEETING_HOWS,
  STATUS_LABEL,
  cancelBooking,
  clearOf,
  decideBooking,
  lengthsFor,
  mayCancel,
  meetingWhen,
  otherTimes,
  queueLine,
  requestBooking,
  startsIn,
  type DiaryBooking,
  type FreeSlot,
  type MeetingHow,
  type QueuePlace,
  type TakenBlock,
} from '../lib/diaryBookings'
import { useErrorText } from '../lib/useErrorText'
import { READER_LOCALE } from '../lib/readerLocale'
import { Named } from './Named'

const dayName = (d: Date) => d.toLocaleDateString(READER_LOCALE, { weekday: 'long', day: 'numeric', month: 'long' })
const timeName = (d: Date) => d.toLocaleTimeString(READER_LOCALE, { hour: '2-digit', minute: '2-digit' })

const STATUS_CHIP: Record<DiaryBooking['status'], string> = {
  waiting: 'bg-accent-orange/15 text-accent-orange-soft',
  approved: 'bg-accent-green/15 text-accent-green-soft',
  declined: 'bg-accent-red/15 text-accent-red-soft',
  cancelled: 'bg-raised text-on-surface-variant',
  lapsed: 'bg-raised text-on-surface-variant',
}

/**
 * Asking for a meeting in free time (0362): when — inside the free slot it
 * was chosen in, from five minutes to two hours (0382) — what it is about,
 * and how. The keeper is told, and says yes or no.
 *
 * Where the time chosen runs into one somebody else is already waiting on,
 * it says so and offers up to three other times nobody has asked for. The
 * request can still be sent: it waits behind theirs.
 */
export function DiaryRequestSheet({
  keeperName,
  keeper,
  slot: initialSlot,
  start: initialStart,
  end: initialEnd,
  slots = [],
  taken = [],
  onDone,
  onClose,
}: {
  keeperName: string
  keeper: string
  slot: FreeSlot
  start: Date
  end: Date
  /** All the keeper's free time ahead, and what others have asked for in it: for the other times offered. */
  slots?: FreeSlot[]
  taken?: TakenBlock[]
  onDone: () => Promise<void>
  onClose: () => void
}) {
  const errorText = useErrorText()
  const [slot, setSlot] = useState(initialSlot)
  const [start, setStart] = useState(initialStart.getTime())
  // A time offered may start on the odd minutes (10:20, after somebody's 10:00 to 10:20): it is one of the choices then.
  const starts = [...new Set([...startsIn(slot).map((d) => d.getTime()), start])].sort((a, b) => a - b).map((t) => new Date(t))
  const longest = (slot.end.getTime() - start) / 60_000
  const lengths = lengthsFor(longest)
  const [minutes, setMinutes] = useState(() => Math.max(BOOKING_RULES.minMinutes, Math.min((initialEnd.getTime() - initialStart.getTime()) / 60_000, longest)))
  const length = lengths.includes(minutes) ? minutes : (lengths.filter((m) => m <= minutes).pop() ?? lengths[0] ?? BOOKING_RULES.minMinutes)
  const [about, setAbout] = useState('')
  const [how, setHow] = useState<MeetingHow>('in_person')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const end = new Date(start + length * 60_000)
  const askedFor = !clearOf(taken, new Date(start), end)
  const others = askedFor ? otherTimes(slots.length ? slots : [slot], taken, new Date(start), length) : []
  const aboutProblem = about.trim().length < 3 ? 'Say what it is about, in a few words.' : null

  const send = async () => {
    setTried(true)
    if (aboutProblem) return
    setBusy(true)
    setError(null)
    try {
      await requestBooking(keeper, new Date(start), end, about.trim(), how)
      await onDone()
    } catch (err) {
      setError(errorText(err, 'It could not be sent.'))
      setBusy(false)
    }
  }

  return (
    <Overlay label={`Ask ${keeperName} for a meeting`} align="sheet" onDismiss={onClose}>
      <form
        className="flex max-h-[92dvh] w-full flex-col rounded-t-[var(--radius-card)] bg-surface-lowest shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)] sm:max-w-lg sm:rounded-[var(--radius-card)]"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void send()
        }}
      >
        <div className="px-6 pt-6">
          <h2 className="text-headline-md">Ask {keeperName} for a meeting</h2>
          <p className="mt-1 text-body-sm text-on-surface-variant">
            {dayName(new Date(start))}. They are free {timeName(slot.start)}–{timeName(slot.end)}.
          </p>
        </div>
        <div className="mt-4 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 pb-2">
          <div className="grid grid-cols-2 gap-3">
            <Field label="From">
              <Select
                value={String(start)}
                onChange={(v) => setStart(Number(v))}
                options={starts.map((d) => ({ value: String(d.getTime()), label: timeName(d) }))}
                aria-label="From"
              />
            </Field>
            <Field label="For">
              <Select
                value={String(length)}
                onChange={(v) => setMinutes(Number(v))}
                options={lengths.map((m) => ({ value: String(m), label: m < 60 ? `${m} minutes` : m === 60 ? 'An hour' : `${m / 60} hours` }))}
                aria-label="For"
              />
            </Field>
          </div>
          <p className="-mt-2 font-mono text-label-md text-on-surface-variant">
            {timeName(new Date(start))}–{timeName(end)}
          </p>
          {askedFor && (
            <div role="status" className="flex flex-col gap-2 rounded-[var(--radius-chip)] bg-accent-orange/10 px-3 py-2.5">
              <p className="text-body-sm text-on-surface">
                Somebody else has already asked for this time. You can still ask for it: yours waits behind theirs, and if they are given it you are told.
              </p>
              {others.length > 0 && (
                <>
                  <p className="text-body-sm font-medium text-on-surface">Or choose a time nobody has asked for:</p>
                  <div className="flex flex-wrap gap-2">
                    {others.map((t) => (
                      <ActionButton
                        key={t.start.getTime()}
                        tone="quiet"
                        size="sm"
                        onClick={() => {
                          setSlot(t.slot)
                          setStart(t.start.getTime())
                          setMinutes(length)
                        }}
                      >
                        {meetingWhen(t.start, t.end)}
                      </ActionButton>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
          <SegmentedControl label="How" value={how} onChange={setHow} options={MEETING_HOWS.map((h) => ({ value: h, label: HOW_LABEL[h] }))} />
          <div className="flex flex-col gap-2">
            <Field required label="What it is about">
              <textarea
                className={`${inputClasses} min-h-20 py-2.5 ${tried && aboutProblem ? 'field-error' : ''}`}
                value={about}
                maxLength={500}
                onChange={(e) => setAbout(e.target.value)}
                placeholder="A few words, so they can prepare"
                aria-label="What it is about"
              />
            </Field>
            {tried && aboutProblem && <p className="text-label-md font-medium text-accent-red-soft">{aboutProblem}</p>}
          </div>
          <p className="text-body-sm text-on-surface-variant">
            {keeperName} is told, and says yes or no. Yes puts it in their diary, and you are told. You can have one request waiting at a time, and up to two meetings booked ahead.
          </p>
          {error && (
            <p role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
              {error}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 px-6 py-5">
          <ActionButton type="submit" disabled={busy}>
            {busy ? 'Sending…' : 'Ask for this time'}
          </ActionButton>
          <ActionButton tone="quiet" onClick={onClose} disabled={busy}>
            Cancel
          </ActionButton>
        </div>
      </form>
    </Overlay>
  )
}

/** A request for the keeper's time, answered: yes puts it in the diary; no, with a word if they like. */
export function DiaryAnswerSheet({ booking, onDone, onClose }: { booking: DiaryBooking; onDone: (said: string) => Promise<void>; onClose: () => void }) {
  const errorText = useErrorText()
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const start = new Date(booking.starts_at)
  const end = new Date(booking.ends_at)

  const answer = async (approve: boolean) => {
    setBusy(true)
    setError(null)
    try {
      await decideBooking(booking.id, approve, reply.trim() || null)
      await onDone(approve ? 'In the diary' : 'Declined')
    } catch (err) {
      setError(errorText(err, 'It could not be answered.'))
      setBusy(false)
    }
  }

  return (
    <Overlay label={`${booking.asked_by_name} asked to meet`} align="sheet" onDismiss={onClose}>
      <div className="flex max-h-[92dvh] w-full flex-col rounded-t-[var(--radius-card)] bg-surface-lowest shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)] sm:max-w-lg sm:rounded-[var(--radius-card)]">
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-6 pt-6">
          <h2 className="text-headline-md"><Named text={booking.asked_by_name} /> asked to meet</h2>
          <p className="font-mono text-label-md text-on-surface">{meetingWhen(start, end)}</p>
          <p className="text-body-sm text-on-surface-variant">{HOW_LABEL[booking.how]}</p>
          <p className="whitespace-pre-line break-words rounded-[var(--radius-row)] bg-raised p-3 text-body-md text-on-surface">{booking.about}</p>
          <Field label="A word back (if you like)">
            <textarea className={`${inputClasses} min-h-16 py-2.5`} value={reply} maxLength={500} onChange={(e) => setReply(e.target.value)} aria-label="A word back" />
          </Field>
          <p className="text-body-sm text-on-surface-variant">Yes puts it in the diary and blocks the time. Anybody else waiting on the same time is told it has gone.</p>
          {error && (
            <p role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
              {error}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 px-6 py-5">
          <ActionButton disabled={busy} onClick={() => void answer(true)}>
            Yes, meet them
          </ActionButton>
          <ActionButton tone="quiet" disabled={busy} onClick={() => void answer(false)}>
            Can’t
          </ActionButton>
        </div>
      </div>
    </Overlay>
  )
}

/**
 * The requests waiting on the keeper, in the order they were asked — the
 * queue each asker sees their place in (0381) — each opening its answer.
 * Nothing when none wait.
 */
export function DiaryRequestsWaiting({ bookings, onAnswer }: { bookings: DiaryBooking[]; onAnswer: (b: DiaryBooking) => void }) {
  const waiting = bookings.filter((b) => b.status === 'waiting').sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))
  if (waiting.length === 0) return null
  return (
    <Tile as="section" aria-label="Asking for your time" tone="warning" className="flex flex-col gap-3">
      <h2 className="text-headline-sm text-on-surface">
        {waiting.length === 1 ? 'One person is asking for your time' : `${waiting.length} people are asking for your time`}
      </h2>
      {waiting.length > 1 && <p className="-mt-2 text-body-sm text-on-surface-variant">In the order they asked. Each sees their place in the queue.</p>}
      <ul className="flex flex-col divide-y divide-outline-variant">
        {waiting.map((b) => (
          <li key={b.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
            <div className="min-w-0 flex-1 basis-56">
              <p className="text-body-md font-semibold text-on-surface"><Named text={b.asked_by_name} /></p>
              <p className="font-mono text-label-md text-on-surface-variant">{meetingWhen(new Date(b.starts_at), new Date(b.ends_at))}</p>
              <p className="line-clamp-2 break-words text-body-sm text-on-surface-variant">
                {HOW_LABEL[b.how]} · {b.about}
              </p>
            </div>
            <ActionButton size="sm" onClick={() => onAnswer(b)} aria-label={`Answer ${b.asked_by_name}`}>
              Answer
            </ActionButton>
          </li>
        ))}
      </ul>
    </Tile>
  )
}

/** Your own requests (0362): where each stands — a waiting one's place in the queue (0381) — what was said back, and Cancel while it can be. */
export function MyDiaryRequests({
  bookings,
  queue,
  now,
  onChanged,
}: {
  bookings: DiaryBooking[]
  queue?: Map<string, QueuePlace>
  now: Date
  onChanged: (said: string) => Promise<void>
}) {
  const errorText = useErrorText()
  const { ask, dialog } = useConfirmAction()
  const [error, setError] = useState<string | null>(null)
  // What is still to come, and the last month of what is not.
  const shown = bookings.filter((b) => new Date(b.ends_at) > new Date(now.getTime() - 30 * 86_400_000))
  if (shown.length === 0) return null
  return (
    <Tile as="section" aria-label="Your requests" className="flex flex-col gap-3">
      <h2 className="text-headline-sm text-on-surface">Your requests</h2>
      <ul className="flex flex-col divide-y divide-outline-variant">
        {shown.map((b) => {
          const start = new Date(b.starts_at)
          const end = new Date(b.ends_at)
          const place = b.status === 'waiting' ? queue?.get(b.id) : undefined
          const said = place ? queueLine(place) : null
          return (
            <li key={b.id} className="flex flex-wrap items-start gap-x-3 gap-y-2 py-2.5">
              <div className="min-w-0 flex-1 basis-56">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="text-body-md font-semibold text-on-surface">With <Named text={b.keeper_name} /></span>
                  <span className={`rounded-full px-2 py-0.5 font-mono text-label-sm ${STATUS_CHIP[b.status]}`}>{STATUS_LABEL[b.status]}</span>
                </p>
                <p className="font-mono text-label-md text-on-surface-variant">{meetingWhen(start, end)}</p>
                <p className="break-words text-body-sm text-on-surface-variant">
                  {HOW_LABEL[b.how]} · {b.about}
                </p>
                {said && (
                  <div className="mt-1">
                    <p className="text-body-sm font-medium text-on-surface">{said.line}</p>
                    {said.sameTime && <p className="text-body-sm text-on-surface-variant">{said.sameTime}</p>}
                  </div>
                )}
                {b.reply && <p className="mt-1 break-words text-body-sm text-on-surface">“{b.reply}”</p>}
              </div>
              {mayCancel(b, now) && (
                <ActionButton
                  tone="quiet"
                  size="sm"
                  aria-label={`Cancel the request for ${meetingWhen(start, end)}`}
                  onClick={() =>
                    ask({
                      title: b.status === 'approved' ? 'Cancel the meeting?' : 'Cancel the request?',
                      body: `${b.keeper_name} is told.${b.status === 'approved' ? ' It comes out of their diary.' : ''}`,
                      confirmLabel: 'Cancel it',
                      onConfirm: () => {
                        setError(null)
                        cancelBooking(b.id)
                          .then(() => onChanged('Cancelled'))
                          .catch((err: unknown) => setError(errorText(err, 'It could not be cancelled.')))
                      },
                    })
                  }
                >
                  Cancel
                </ActionButton>
              )}
            </li>
          )
        })}
      </ul>
      {error && (
        <p role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}
      {dialog}
    </Tile>
  )
}
