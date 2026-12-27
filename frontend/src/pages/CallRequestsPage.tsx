import { useId, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import { QueryState } from '../components/QueryState'
import { notRead } from '../lib/notRead'
import { ActionButton, ActionLink, Field, PageHeader, SectionTile, SegmentedControl, Steps, Tile, inputClasses } from '../components/Surface'
import { useConfirmAction } from '../components/ConfirmAction'
import { Select } from '../components/Select'
import { RecentlyDeleted } from '../components/RecentlyDeleted'
import { CallSlotsField, CallSlotsShown } from '../components/CallSlots'
import { churchToday, slotProblem, slotsToSend, type SlotDraft } from '../lib/callSlots'
import { useAppSettings } from '../lib/appSettings'
import { RECYCLE_BIN_KEY, daysWords, deletedWithUndo, useBinDays } from '../lib/recycleBin'
import { agoWords } from '../lib/appHealth'
import {
  CALL_ASSIGNABLE_KEY,
  CALL_CATEGORIES_KEY,
  CALL_REQUESTS_KEY,
  URGENCIES,
  URGENCY_LABEL,
  askForCall,
  assignCall,
  callNeedsMe,
  callStages,
  dialable,
  fetchAssignable,
  fetchCallCategories,
  fetchCallRequests,
  inCallOrder,
  isOpen,
  mayRemind,
  remindCall,
  remindWaitMinutes,
  reportOf,
  standingWords,
  stepsForCall,
  takeCallStep,
  tidyPhone,
  trackingOf,
  withdrawCall,
  deleteCallRequest,
  type CallButton,
  type CallCategory,
  type CallRequest,
  type CallViewer,
  type Urgency,
} from '../lib/callRequests'
import { useNow } from '../lib/timeLeft'
import { showToast } from '../lib/toast'
import { useErrorText } from '../lib/useErrorText'
import { usePermissions } from '../lib/usePermissions'
import { Named } from '../components/Named'

type Show = 'open' | 'yours' | 'others' | 'reports' | 'done'

const URGENCY_CHIP: Record<Urgency, string> = {
  now: 'bg-accent-red/15 text-accent-red-soft',
  today: 'bg-accent-orange/15 text-accent-orange-soft',
  week: 'bg-accent-blue/15 text-accent-blue-soft',
}
const STATUS_CHIP: Record<CallRequest['status'], { label: string; tone: string }> = {
  waiting: { label: 'Waiting', tone: 'bg-accent-blue/15 text-accent-blue-soft' },
  taken: { label: 'Will be called', tone: 'bg-accent-orange/15 text-accent-orange-soft' },
  // Whoever asked is told they were called; that a report waits on the Pastor is not theirs to know.
  reported: { label: 'Called', tone: 'bg-accent-green/15 text-accent-green-soft' },
  done: { label: 'Done', tone: 'bg-accent-green/15 text-accent-green-soft' },
  withdrawn: { label: 'Withdrawn', tone: 'bg-raised-strong text-on-surface-variant' },
}
const EVENT_WORD: Record<string, string> = {
  asked: 'Asked',
  taken: 'Said they will call',
  tried: 'Could not get through',
  called: 'Called',
  closed: 'Closed without a call',
  withdrawn: 'Withdrawn',
  assigned: 'Handed over',
  unassigned: 'Taken back',
  follow_up: 'Asked for a follow-up',
  reminded: 'Reminded',
  finished: 'Closed after the report',
}
const NOTE_PROMPT: Record<CallButton['step'], string> = {
  take: '',
  called: 'A note on the call, if you like. The person who asked does not see it.',
  tried: 'A note, if you like: left a voicemail…',
  close: 'Why it is closed without a call. They are told.',
  finish: 'A word back to whoever called, if you like.',
  follow_up: 'What still needs doing. Whoever called is told.',
}
/** The report, from anybody who does not oversee calls: asked for, and read by the Pastor. */
const REPORT_PROMPT = 'Your report: what was said, and how they are. The Pastor reads it; the person who asked does not.'

const Chip = ({ className, children }: { className: string; children: string }) => (
  <span className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-label-sm ${className}`}>{children}</span>
)

/**
 * Call Requests (0353): somebody asks the Pastor to call them back, at a
 * time he cannot pick up, so it is not missed. Two pages in one, by who is
 * looking: whoever takes calls sees every open request, the most urgent
 * first, with a button to ring the number and the steps that deal with it;
 * anybody may ask, and sees where their own requests stand.
 */
export function CallRequestsPage() {
  const { session, isSuperAdmin } = useAuth()
  const me = session?.user.id ?? null
  const { can } = usePermissions()
  const asks = can('calls.ask')
  const takes = can('calls.take')
  const oversees = can('calls.oversee')
  const helps = can('calls.help')
  const viewer: CallViewer = useMemo(() => ({ me, takes, isOwner: isSuperAdmin, oversees, helps }), [me, takes, isSuperAdmin, oversees, helps])
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: CALL_REQUESTS_KEY, queryFn: fetchCallRequests, enabled: !!me })
  const categories = useQuery({ queryKey: CALL_CATEGORIES_KEY, queryFn: fetchCallCategories, enabled: !!me })
  const assignable = useQuery({ queryKey: CALL_ASSIGNABLE_KEY, queryFn: fetchAssignable, enabled: !!me && oversees })
  const now = useNow(true, 30_000).getTime()
  // Every request for whoever takes or oversees calls; only what they were handed for anybody else (row security).
  const all = query.data ?? []
  const mine = all.filter((r) => r.asked_by === me)
  // Nobody deals with their own request, except the Owner, who may do
  // everything (the database agrees, 0383): theirs is in the lists above
  // as well as under their own, so every step is where the others are.
  const others = all.filter((r) => r.asked_by !== me || isSuperAdmin)
  const everyRequest = takes || oversees
  const staff = everyRequest || others.length > 0
  const [chosen, setShow] = useState<Show | null>(null)
  const [asking, setAsking] = useState(false)

  const open = inCallOrder(others.filter(isOpen))
  const yours = open.filter((r) => r.taken_by === me)
  // With somebody else, and not called yet (0393): what whoever oversees calls keeps an eye on, and may remind them of.
  const withOthers = open.filter((r) => r.status === 'taken' && r.taken_by !== me)
  // Called, with the report in: for whoever oversees calls to close, and for whoever wrote one to see where it stands.
  const reports = others.filter((r) => r.status === 'reported')
  const done = others.filter((r) => !isOpen(r) && r.status !== 'reported')
  const show: Show = chosen ?? (everyRequest ? 'open' : 'yours')
  const listed = show === 'open' ? open : show === 'yours' ? yours : show === 'others' ? withOthers : show === 'reports' ? reports : done
  const refresh = () => queryClient.invalidateQueries({ queryKey: CALL_REQUESTS_KEY })

  return (
    <div className="max-w-3xl">
      <PageHeader
        title="Call Requests"
        description={
          oversees
            ? 'People asking the Pastor to call them back. Call, or hand a request to somebody; read their report, then close it.'
            : staff
              ? 'People asking the Pastor to call them back. Ring, then say how it went.'
              : 'Ask the Pastor to call you back, when you need to talk and cannot get through.'
        }
      />
      <QueryState isLoading={notRead(query)} error={query.error}>
        <div className="flex flex-col gap-8">
          {staff && (
            <section aria-label="Requests" className="flex flex-col gap-4">
              <h2 className="text-headline-sm text-on-surface">Requests</h2>
              <SegmentedControl
                kind="tab"
                label="Show"
                value={show}
                onChange={setShow}
                // Five for whoever oversees calls: three to a row on a phone, where five do not fit in one.
                threeAcross={oversees}
                options={[
                  ...(everyRequest ? [{ value: 'open' as const, label: `Open · ${open.length}` }] : []),
                  { value: 'yours' as const, label: `You’ll call · ${yours.length}` },
                  ...(oversees ? [{ value: 'others' as const, label: `Others · ${withOthers.length}`, title: 'Requests that are with somebody else to call' }] : []),
                  ...(oversees || reports.length > 0 ? [{ value: 'reports' as const, label: `Reports · ${reports.length}` }] : []),
                  { value: 'done' as const, label: 'Finished' },
                ]}
              />
              {listed.length > 0 ? (
                <ul className="flex flex-col gap-3">
                  {listed.map((r) => (
                    <li key={r.id}>
                      <TakerCard
                        request={r}
                        viewer={viewer}
                        now={now}
                        assignable={assignable.data ?? []}
                        onAssign={async (person) => {
                          await assignCall(r.id, person)
                          await refresh()
                          showToast(person ? 'Handed over, and they have been told' : 'Back to waiting')
                        }}
                        onRemind={async () => {
                          await remindCall(r.id)
                          await refresh()
                          showToast(`${r.taken_by_name ?? 'They'} ${r.taken_by_name ? 'has' : 'have'} been reminded`)
                        }}
                        onStep={async (step, note, prayer) => {
                          await takeCallStep(r.id, step, note, prayer)
                          await refresh()
                          showToast(
                            {
                              take: 'They have been told you will call',
                              called: oversees ? 'Marked called' : 'Report sent to the Pastor',
                              tried: 'They have been told you tried',
                              close: 'Closed, and they have been told',
                              finish: 'Closed',
                              follow_up: 'Sent back, and whoever called has been told',
                            }[step],
                          )
                        }}
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                <Tile>
                  <p className="text-body-md text-on-surface-variant">
                    {show === 'done'
                      ? 'Nothing finished in the last 90 days.'
                      : show === 'yours'
                        ? 'Nobody is waiting on a call from you.'
                        : show === 'others'
                          ? 'Nobody else has a call to make.'
                        : show === 'reports'
                          ? oversees
                            ? 'No reports waiting to be read.'
                            : 'None of your reports is waiting on the Pastor.'
                          : 'Nothing waiting. You are told the moment somebody asks.'}
                  </p>
                </Tile>
              )}
              <p className="text-body-sm text-on-surface-variant">A request is cleared 90 days after it is finished.</p>
            </section>
          )}

          {asks && me && (
            <section aria-label="Your requests" className="flex flex-col gap-4">
              {asking ? (
                <SectionTile title="Ask for a call">
                  <AskForm
                    categories={(categories.data ?? []).filter((c) => !c.hidden)}
                    onCancel={() => setAsking(false)}
                    onSent={async () => {
                      setAsking(false)
                      await refresh()
                      showToast('Sent. The Pastor has been told.', 'success', 3200)
                    }}
                  />
                </SectionTile>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-headline-sm text-on-surface">{staff ? 'Your own requests' : 'Your requests'}</h2>
                  <ActionButton tone={staff ? 'quiet' : 'primary'} onClick={() => setAsking(true)}>
                    Ask for a call
                  </ActionButton>
                </div>
              )}
              {mine.length > 0 ? (
                <ul className="flex flex-col gap-3">
                  {mine.map((r) => (
                    <li key={r.id}>
                      <AskerCard
                        request={r}
                        now={now}
                        onDelete={async () => {
                          await deleteCallRequest(r.id)
                          await refresh()
                          deletedWithUndo('Deleted', 'call_request', r.id, async () => {
                            await Promise.all([refresh(), queryClient.invalidateQueries({ queryKey: RECYCLE_BIN_KEY })])
                          })
                          void queryClient.invalidateQueries({ queryKey: RECYCLE_BIN_KEY })
                        }}
                        onWithdraw={async () => {
                          await withdrawCall(r.id)
                          await refresh()
                          showToast('Withdrawn')
                        }}
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                !asking && <p className="text-body-md text-on-surface-variant">You have not asked for a call.</p>
              )}
            </section>
          )}
          <RecentlyDeleted kind="call_request" noun="request" onPutBack={refresh} />
        </div>
      </QueryState>
    </div>
  )
}

/** "Kofi", from "Kofi Helper": who a button is about, short enough for a button. */
const firstName = (name: string | null) => name?.trim().split(/\s+/)[0] || 'them'

/** One request, for whoever deals with it: who, the number to ring, what about, who is to call, the report, and the steps. */
function TakerCard({
  request: r,
  viewer,
  now,
  assignable,
  onAssign,
  onRemind,
  onStep,
}: {
  request: CallRequest
  viewer: CallViewer
  now: number
  /** Who it can be handed to; empty for anybody who does not oversee calls. */
  assignable: { id: string; name: string }[]
  onAssign: (person: string | null) => Promise<void>
  /** Remind whoever has it (0393). */
  onRemind: () => Promise<void>
  onStep: (step: CallButton['step'], note: string | null, prayer: string | null) => Promise<void>
}) {
  const errorText = useErrorText()
  const ids = useId()
  const [writing, setWriting] = useState<CallButton | null>(null)
  const [note, setNote] = useState('')
  const [pray, setPray] = useState(false)
  const [prayer, setPrayer] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const steps = stepsForCall(r, viewer)
  const { timezone: timeZone } = useAppSettings()
  const guard = async (work: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await work()
      setWriting(null)
      setNote('')
      setPray(false)
      setPrayer('')
    } catch (err) {
      setError(errorText(err, 'That did not go through.'))
    } finally {
      setBusy(false)
    }
  }
  const run = (b: CallButton, words: string | null, toPray: string | null = null) => guard(() => onStep(b.step, words, toPray))
  const mine = callNeedsMe(r, viewer) && r.taken_by === viewer.me
  const report = reportOf(r)
  // The report, where Called asks for one: its own wording, and the prayer request beside it.
  const reporting = writing?.step === 'called'
  const prompt = writing ? (reporting && writing.note === 'required' ? REPORT_PROMPT : NOTE_PROMPT[writing.step]) : ''
  const missing = !!writing && ((writing.note === 'required' && !note.trim()) || (reporting && pray && !prayer.trim()))
  // Handing it to somebody: whoever oversees calls, while it is still to be called, and never their own request.
  const mayAssign = !!viewer.oversees && isOpen(r) && (r.asked_by !== viewer.me || viewer.isOwner)
  const people = assignable.filter((p) => p.id !== r.asked_by)
  // Where it stands on its way to a report read and the request closed, and how it is going with whoever has it (0393).
  const stages = r.status === 'taken' || r.status === 'reported' ? callStages(r) : null
  const tracking = trackingOf(r)
  const reminds = mayRemind(r, viewer)
  const remindWait = reminds ? remindWaitMinutes(tracking, now) : 0
  const going = tracking
    ? [
        tracking.followUp !== null ? `sent back for a follow-up${tracking.since ? ` ${agoWords(tracking.since, now)}` : ''}` : null,
        tracking.tries > 0 ? `tried ${tracking.tries === 1 ? 'once' : `${tracking.tries} times`}${tracking.lastTried ? `, last ${agoWords(tracking.lastTried, now)}` : ''}` : mine ? null : 'no word from them yet',
        tracking.reminders > 0 ? `reminded ${tracking.reminders === 1 ? '' : `${tracking.reminders} times, last `}${tracking.lastReminded ? agoWords(tracking.lastReminded, now) : ''}`.trim() : null,
      ].filter(Boolean)
    : []
  return (
    <Tile as="article" tone={r.status === 'waiting' && r.urgency === 'now' ? 'warning' : 'plain'} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <p className="font-mono text-label-sm text-on-surface-faint">
            Request {r.number} · asked {agoWords(r.created_at, now)}
          </p>
          <p className="mt-1 break-words text-body-lg font-semibold text-on-surface"><Named text={r.asked_by_name} /></p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {r.category && <Chip className="bg-raised-strong text-on-surface-variant">{r.category.name}</Chip>}
          {isOpen(r) ? (
            <Chip className={URGENCY_CHIP[r.urgency]}>{URGENCY_LABEL[r.urgency]}</Chip>
          ) : r.status === 'reported' ? (
            <Chip className="bg-accent-orange/15 text-accent-orange-soft">Report in</Chip>
          ) : (
            <Chip className={STATUS_CHIP[r.status].tone}>{STATUS_CHIP[r.status].label}</Chip>
          )}
        </div>
      </div>
      <p className="whitespace-pre-line break-words text-body-md text-on-surface">{r.about}</p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-body-sm text-on-surface-variant">
        {isOpen(r) && (
          <ActionLink tone="accent-quiet" size="sm" href={`tel:${dialable(r.phone)}`}>
            Call {r.phone}
          </ActionLink>
        )}
        {!isOpen(r) && <span className="font-mono">{r.phone}</span>}
      </div>
      <CallSlotsShown slots={r.best_slots} words={r.best_times} now={now} timeZone={timeZone} live={isOpen(r)} />
      {stages && <Steps steps={stages} label={`Where ${r.asked_by_name}’s request stands`} className="py-1" />}
      {r.status === 'taken' && (
        <p className="text-body-sm text-on-surface-variant">
          <Named text={mine ? 'You are to call' : `${r.taken_by_name ?? 'Somebody'} is to call`} />
          {r.assigned_by_name && <> · handed over by <Named text={r.assigned_by_name} /></>}
          {r.taken_at && <> · {agoWords(r.taken_at, now)}</>}
        </p>
      )}
      {going.length > 0 && (
        <p aria-label="How it is going" className="-mt-2 text-body-sm text-on-surface-variant first-letter:uppercase">
          {going.join(' · ')}
        </p>
      )}
      {tracking?.followUp && <p className="-mt-2 whitespace-pre-line break-words text-body-sm text-on-surface">Still to do: {tracking.followUp}</p>}
      {r.status === 'reported' && (
        <p className="text-body-sm text-on-surface-variant">
          Called by <Named text={r.taken_by_name ?? 'somebody'} />
          {r.reported_at && <> · {agoWords(r.reported_at, now)}</>}
          {!viewer.oversees && <> · waiting for the Pastor to read the report</>}
        </p>
      )}
      {report && r.status !== 'waiting' && r.status !== 'taken' && (
        <div className="rounded-[var(--radius-row)] bg-raised px-4 py-3">
          <p className="text-label-md text-on-surface-variant">Report{report.by_name && <Named text={` by ${report.by_name}`} />}</p>
          <p className="mt-1 whitespace-pre-line break-words text-body-md text-on-surface">{report.note}</p>
        </div>
      )}
      {r.status === 'done' && !r.called && r.close_reason && <p className="text-body-sm text-on-surface-variant">Closed without a call: {r.close_reason}</p>}

      {mayAssign && !writing && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-label-md text-on-surface-variant" id={`${ids}-hand`}>
            {r.taken_by ? 'Hand to somebody else' : 'Hand to'}
          </span>
          <Select
            value=""
            placeholder="Choose who calls"
            disabled={busy}
            search={people.length > 8}
            onChange={(v) => void guard(() => onAssign(v === 'nobody' ? null : v))}
            options={[
              ...people.filter((p) => p.id !== r.taken_by).map((p) => ({ value: p.id, label: p.name || 'Somebody' })),
              ...(r.taken_by ? [{ value: 'nobody', label: 'Nobody: back to waiting' }] : []),
            ]}
            aria-label={`Hand ${r.asked_by_name}’s request to`}
          />
        </div>
      )}

      {writing ? (
        <div className="flex flex-col gap-3">
          <textarea
            autoFocus
            className={`${inputClasses} min-h-20 py-2.5`}
            value={note}
            maxLength={1000}
            onChange={(e) => setNote(e.target.value)}
            placeholder={prompt}
            aria-label={prompt}
          />
          {reporting && (
            <>
              <label className="flex cursor-pointer items-start gap-3 text-body-sm text-on-surface">
                <input type="checkbox" checked={pray} onChange={(e) => setPray(e.target.checked)} disabled={busy} className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Add a private prayer request for {r.asked_by_name}. They agreed to it. The pastors, the Admins and the Owner can read it, and anybody they ask to pray for it; {r.asked_by_name} sees it among their own.
                </span>
              </label>
              {pray && (
                <textarea
                  className={`${inputClasses} min-h-20 py-2.5`}
                  value={prayer}
                  maxLength={2000}
                  onChange={(e) => setPrayer(e.target.value)}
                  placeholder="What to pray for, as they would put it"
                  aria-label="What to pray for"
                />
              )}
            </>
          )}
          <div className="flex flex-wrap gap-2">
            <ActionButton tone={writing.tone === 'danger' ? 'danger' : 'primary'} disabled={busy || missing} onClick={() => void run(writing, note.trim() || null, reporting && pray ? prayer.trim() : null)}>
              {reporting && writing.note === 'required' ? 'Send the report' : writing.label}
            </ActionButton>
            <ActionButton tone="quiet" disabled={busy} onClick={() => setWriting(null)}>
              Cancel
            </ActionButton>
          </div>
        </div>
      ) : (
        (steps.length > 0 || reminds) && (
          // On a phone each button stretches to fill its row, so three or four actions make
          // full rows instead of a ragged edge; a long name takes a row of its own.
          <div className="flex flex-wrap items-center gap-2 max-sm:[&>button]:grow">
            {steps.map((s) => (
              <ActionButton
                key={s.step}
                tone={s.tone === 'danger' ? 'danger-quiet' : s.tone}
                disabled={busy}
                onClick={() => {
                  if (s.note === 'none') void run(s, null)
                  else {
                    setWriting(s)
                    setNote('')
                  }
                }}
              >
                {s.label}
              </ActionButton>
            ))}
            {reminds && (
              <>
                <ActionButton tone="quiet" disabled={busy || remindWait > 0} onClick={() => void guard(onRemind)}>
                  Remind {firstName(r.taken_by_name)}
                </ActionButton>
                {remindWait > 0 && (
                  <span className="basis-full text-label-md text-on-surface-variant">
                    Another reminder can go in {remindWait} min.
                  </span>
                )}
              </>
            )}
          </div>
        )
      )}
      {error && (
        <p role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}
      {r.events.length > 0 && (
        <details className="text-body-sm">
          <summary className="tap w-fit cursor-pointer text-label-md text-on-surface-variant hover:text-on-surface">History</summary>
          <ol className="mt-2 flex flex-col gap-1.5 border-l border-outline-variant pl-3">
            {r.events.map((e) => (
              <li key={e.id} className="text-on-surface-variant">
                <span className="text-on-surface">{EVENT_WORD[e.kind] ?? e.kind}</span>
                {/* A handing over is "to" somebody, and that name is its note. */}
                {(e.kind === 'assigned' || e.kind === 'unassigned') && e.note && <> {e.kind === 'assigned' ? 'to' : 'from'} <Named text={e.note} /></>}
                {/* A reminder is of somebody, and that name is its note. */}
                {e.kind === 'reminded' && e.note && <> <Named text={e.note} /></>}
                {e.by_name && <> by <Named text={e.by_name} /></>} · <span className="font-mono text-label-sm">{agoWords(e.at, now)}</span>
                {e.note && e.kind !== 'assigned' && e.kind !== 'unassigned' && e.kind !== 'reminded' && <p className="whitespace-pre-line break-words text-on-surface">{e.note}</p>}
              </li>
            ))}
          </ol>
        </details>
      )}
    </Tile>
  )
}

/** One of your own requests: where it stands, and withdrawing it while it is open. */
function AskerCard({ request: r, now, onWithdraw, onDelete }: { request: CallRequest; now: number; onWithdraw: () => Promise<void>; onDelete: () => Promise<void> }) {
  const binDays = useBinDays()
  const { timezone: timeZone } = useAppSettings()
  const errorText = useErrorText()
  const { ask, dialog } = useConfirmAction()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <Tile as="article" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <p className="font-mono text-label-sm text-on-surface-faint">
          Asked {agoWords(r.created_at, now)} · {URGENCY_LABEL[r.urgency].toLowerCase()}
          {r.category && <> · {r.category.name}</>} · on {r.phone}
        </p>
        <Chip className={STATUS_CHIP[r.status].tone}>{STATUS_CHIP[r.status].label}</Chip>
      </div>
      <p className="whitespace-pre-line break-words text-body-md text-on-surface">{r.about}</p>
      {/* What they said about when, as whoever rings reads it. Not whether now is one of the times: that is the caller's to know. */}
      <CallSlotsShown slots={r.best_slots} words={r.best_times} now={now} timeZone={timeZone} live={false} />
      <p className="text-body-sm text-on-surface-variant">{standingWords(r)}</p>
      {/* Filled, so each starts where the words above it do: as unfilled buttons their
          words began a button's padding in, under nothing. */}
      <div className="flex flex-wrap gap-2">
        {isOpen(r) && (
          <ActionButton
            tone="quiet"
            size="sm"
            disabled={busy}
            onClick={() =>
              ask({
                title: 'Withdraw this request?',
                body: 'Whoever was going to call you is told there is no need.',
                confirmLabel: 'Withdraw it',
                onConfirm: () => {
                  setBusy(true)
                  setError(null)
                  onWithdraw()
                    .catch((err: unknown) => setError(errorText(err, 'It could not be withdrawn.')))
                    .finally(() => setBusy(false))
                },
              })
            }
          >
            Withdraw
          </ActionButton>
        )}
        {/* Gone for good, at any stage (0357): withdrawing keeps it on record, deleting does not. */}
        <ActionButton
          tone="danger-quiet"
          size="sm"
          disabled={busy}
          onClick={() =>
            ask({
              title: 'Delete this request?',
              body: isOpen(r)
                ? `Whoever was going to call you is told there is no need. It goes to Recently deleted, where you can put it back for ${daysWords(binDays)}.`
                : `It goes to Recently deleted, where you can put it back for ${daysWords(binDays)}. Then it is gone for good.`,
              confirmLabel: 'Delete it',
              onConfirm: () => {
                setBusy(true)
                setError(null)
                onDelete()
                  .catch((err: unknown) => setError(errorText(err, 'It could not be deleted.')))
                  .finally(() => setBusy(false))
              },
            })
          }
        >
          Delete
        </ActionButton>
      </div>
      {error && (
        <p role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}
      {dialog}
    </Tile>
  )
}

type Spot = 'category' | 'phone' | 'about' | 'urgency' | 'times'

/** Asking for a call: the number, what about, how soon, and when is best. Every problem said at once (AGENTS §5). */
function AskForm({ categories, onSent, onCancel }: { categories: CallCategory[]; onSent: () => Promise<void>; onCancel: () => void }) {
  const { profile } = useAuth()
  const errorText = useErrorText()
  const ids = useId()
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [about, setAbout] = useState('')
  const [urgency, setUrgency] = useState<Urgency | null>(null)
  const [category, setCategory] = useState('')
  const [bestTimes, setBestTimes] = useState('')
  const [times, setTimes] = useState<SlotDraft[]>([])
  const { timezone } = useAppSettings()
  // Read once, when the form opens: the first date that can be chosen.
  const [today] = useState(() => churchToday(new Date(), timezone))
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const spots = useRef<Partial<Record<Spot, HTMLDivElement | null>>>({})

  const tidy = tidyPhone(phone)
  const problems: { spot: Spot; text: string }[] = []
  // In the order they stand on the page: the first is where the form goes, and what is read out.
  if (!urgency) problems.push({ spot: 'urgency', text: 'Say how soon.' })
  // The church's list (0383). Where it offers nothing, nothing is asked.
  if (categories.length > 0 && !category) problems.push({ spot: 'category', text: 'Choose what kind of call it is.' })
  if (!tidy) problems.push({ spot: 'phone', text: phone.trim() ? 'That is not a number that can be called: write it like 07700 900123.' : 'The number to call you on is missing.' })
  if (!about.trim()) problems.push({ spot: 'about', text: 'Say what it is about, even in a few words.' })
  // A time added and left half said (0386): finished or taken off before it is sent.
  const unfinished = times.findIndex((t) => slotProblem(t, today) !== null)
  if (unfinished >= 0) problems.push({ spot: 'times', text: `Time ${unfinished + 1} to call is not finished: finish it, or take it off.` })

  const of = (spot: Spot) => (tried ? (problems.find((p) => p.spot === spot) ?? null) : null)
  const errorId = (spot: Spot) => `${ids}-${spot}-error`
  const marked = (spot: Spot) => (of(spot) ? { 'aria-invalid': true as const, 'aria-describedby': errorId(spot) } : {})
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

  const send = async () => {
    setTried(true)
    if (problems.length > 0) {
      goTo(problems[0].spot)
      return
    }
    setBusy(true)
    setError(null)
    try {
      await askForCall({ phone: tidy!, about: about.trim(), urgency: urgency!, bestTimes, category: category || null, slots: slotsToSend(times) })
      await onSent()
    } catch (err) {
      setError(errorText(err, 'The request could not be sent.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void send()
      }}
    >
      <div ref={at('urgency')} className="flex flex-col gap-2">
        <span className="required-mark text-label-md text-on-surface-variant" id={`${ids}-urgency`}>
          How soon
        </span>
        <div className={`rounded-[var(--radius-chip)] ${of('urgency') ? 'field-error' : ''}`}>
          <SegmentedControl
            label="How soon"
            value={urgency}
            onChange={setUrgency}
            options={URGENCIES.map((u) => ({ value: u, label: URGENCY_LABEL[u] }))}
            aria-required
            {...marked('urgency')}
          />
        </div>
        {under('urgency')}
      </div>
      {categories.length > 0 && (
        <div ref={at('category')} className="flex flex-col gap-2">
          <Field required label="What kind of call">
            <Select
              value={category}
              onChange={setCategory}
              placeholder="Choose one"
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
              aria-label="What kind of call"
              {...marked('category')}
            />
          </Field>
          {under('category')}
        </div>
      )}
      <div ref={at('phone')} className="flex flex-col gap-2">
        <Field required label="Number to call you on">
          <input
            className={`${inputClasses} ${of('phone') ? 'field-error' : ''}`}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            maxLength={30}
            onChange={(e) => setPhone(e.target.value)}
            onBlur={() => tidy && setPhone(tidy)}
            placeholder="07700 900123"
            aria-label="Number to call you on"
            {...marked('phone')}
          />
        </Field>
        {under('phone')}
      </div>
      <div ref={at('about')} className="flex flex-col gap-2">
        <Field required label="What it is about" hint="Only the Pastor, and whoever takes calls with him, sees this.">
          <textarea
            className={`${inputClasses} min-h-24 py-2.5 ${of('about') ? 'field-error' : ''}`}
            value={about}
            maxLength={500}
            onChange={(e) => setAbout(e.target.value)}
            aria-label="What it is about"
            {...marked('about')}
          />
        </Field>
        {under('about')}
      </div>
      <div ref={at('times')} className="flex flex-col gap-2">
        <span className="text-label-md text-on-surface-variant">Best times to call (if it matters)</span>
        <CallSlotsField rows={times} onChange={setTimes} today={today} showErrors={tried} />
      </div>
      <Field label={times.length > 0 ? 'Anything else about when' : 'Or say it in your own words'}>
        <input className={inputClasses} value={bestTimes} maxLength={200} onChange={(e) => setBestTimes(e.target.value)} placeholder="After 6pm, or not during the school run" aria-label="Best times to call, in your own words" />
      </Field>
      {tried && problems.length > 0 && (
        <div role="alert" aria-label="What to put right" className="rounded-[var(--radius-chip)] bg-error-container px-3.5 py-3 text-body-sm text-on-error-container">
          <p className="font-semibold">Not sent yet:</p>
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
      <div className="flex flex-wrap gap-2">
        <ActionButton type="submit" disabled={busy}>
          {busy ? 'Sending…' : 'Send the request'}
        </ActionButton>
        <ActionButton tone="quiet" onClick={onCancel} disabled={busy}>
          Cancel
        </ActionButton>
      </div>
    </form>
  )
}
