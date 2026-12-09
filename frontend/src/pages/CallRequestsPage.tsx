import { useId, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import { QueryState } from '../components/QueryState'
import { ActionButton, ActionLink, Field, PageHeader, SectionTile, SegmentedControl, Tile, inputClasses } from '../components/Surface'
import { useConfirmAction } from '../components/ConfirmAction'
import { RecentlyDeleted } from '../components/RecentlyDeleted'
import { RECYCLE_BIN_KEY, daysWords, deletedWithUndo, useBinDays } from '../lib/recycleBin'
import { agoWords } from '../lib/appHealth'
import {
  CALL_REQUESTS_KEY,
  URGENCIES,
  URGENCY_LABEL,
  askForCall,
  callNeedsMe,
  dialable,
  fetchCallRequests,
  inCallOrder,
  isOpen,
  standingWords,
  stepsForCall,
  takeCallStep,
  tidyPhone,
  withdrawCall,
  deleteCallRequest,
  type CallButton,
  type CallRequest,
  type CallViewer,
  type Urgency,
} from '../lib/callRequests'
import { useNow } from '../lib/timeLeft'
import { showToast } from '../lib/toast'
import { useErrorText } from '../lib/useErrorText'
import { usePermissions } from '../lib/usePermissions'

type Show = 'open' | 'yours' | 'done'

const URGENCY_CHIP: Record<Urgency, string> = {
  now: 'bg-accent-red/15 text-accent-red-soft',
  today: 'bg-accent-orange/15 text-accent-orange-soft',
  week: 'bg-accent-blue/15 text-accent-blue-soft',
}
const STATUS_CHIP: Record<CallRequest['status'], { label: string; tone: string }> = {
  waiting: { label: 'Waiting', tone: 'bg-accent-blue/15 text-accent-blue-soft' },
  taken: { label: 'Will be called', tone: 'bg-accent-orange/15 text-accent-orange-soft' },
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
}
const NOTE_PROMPT: Record<CallButton['step'], string> = {
  take: '',
  called: 'A note for whoever takes calls, if you like. They see it; the person who asked does not.',
  tried: 'A note, if you like: left a voicemail…',
  close: 'Why it is closed without a call. They are told.',
}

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
  const viewer: CallViewer = useMemo(() => ({ me, takes, isOwner: isSuperAdmin }), [me, takes, isSuperAdmin])
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: CALL_REQUESTS_KEY, queryFn: fetchCallRequests, enabled: !!me })
  const now = useNow(true, 30_000).getTime()
  const [show, setShow] = useState<Show>('open')
  const [asking, setAsking] = useState(false)

  const all = query.data ?? []
  const mine = all.filter((r) => r.asked_by === me)
  const others = takes ? all.filter((r) => r.asked_by !== me) : []
  const open = inCallOrder(others.filter(isOpen))
  const yours = open.filter((r) => r.taken_by === me)
  const done = others.filter((r) => !isOpen(r))
  const listed = show === 'open' ? open : show === 'yours' ? yours : done
  const refresh = () => queryClient.invalidateQueries({ queryKey: CALL_REQUESTS_KEY })

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Call Requests"
        description={
          takes
            ? 'People asking the Pastor to call them back. Say you will call, then that it is done.'
            : 'Ask the Pastor to call you back, when you need to talk and cannot get through.'
        }
      />
      <QueryState isLoading={query.isLoading} error={query.error}>
        <div className="flex flex-col gap-8">
          {takes && (
            <section aria-label="Requests" className="flex flex-col gap-4">
              <h2 className="text-headline-sm text-on-surface">Requests</h2>
              <SegmentedControl
                kind="tab"
                label="Show"
                value={show}
                onChange={setShow}
                options={[
                  { value: 'open', label: `Open · ${open.length}` },
                  { value: 'yours', label: `You’ll call · ${yours.length}` },
                  { value: 'done', label: 'Finished' },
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
                        onStep={async (step, note) => {
                          await takeCallStep(r.id, step, note)
                          await refresh()
                          showToast({ take: 'They have been told you will call', called: 'Marked called', tried: 'They have been told you tried', close: 'Closed, and they have been told' }[step])
                        }}
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                <Tile>
                  <p className="text-body-md text-on-surface-variant">
                    {show === 'done' ? 'Nothing finished in the last 90 days.' : show === 'yours' ? 'Nobody is waiting on a call from you.' : 'Nothing waiting. You are told the moment somebody asks.'}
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
                  <h2 className="text-headline-sm text-on-surface">{takes ? 'Your own requests' : 'Your requests'}</h2>
                  <ActionButton tone={takes ? 'quiet' : 'primary'} onClick={() => setAsking(true)}>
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

/** One request, for whoever takes calls: who, the number to ring, what about, and the steps. */
function TakerCard({ request: r, viewer, now, onStep }: { request: CallRequest; viewer: CallViewer; now: number; onStep: (step: CallButton['step'], note: string | null) => Promise<void> }) {
  const errorText = useErrorText()
  const [writing, setWriting] = useState<CallButton | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const steps = stepsForCall(r, viewer)
  const run = async (b: CallButton, words: string | null) => {
    setBusy(true)
    setError(null)
    try {
      await onStep(b.step, words)
      setWriting(null)
      setNote('')
    } catch (err) {
      setError(errorText(err, 'That did not go through.'))
    } finally {
      setBusy(false)
    }
  }
  const mine = callNeedsMe(r, viewer) && r.taken_by === viewer.me
  return (
    <Tile as="article" tone={r.status === 'waiting' && r.urgency === 'now' ? 'warning' : 'plain'} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <p className="font-mono text-label-sm text-on-surface-faint">
            Request {r.number} · asked {agoWords(r.created_at, now)}
          </p>
          <p className="mt-1 break-words text-body-lg font-semibold text-on-surface">{r.asked_by_name}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {isOpen(r) ? <Chip className={URGENCY_CHIP[r.urgency]}>{URGENCY_LABEL[r.urgency]}</Chip> : <Chip className={STATUS_CHIP[r.status].tone}>{STATUS_CHIP[r.status].label}</Chip>}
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
        {r.best_times && <span>Best: {r.best_times}</span>}
      </div>
      {r.status === 'taken' && (
        <p className="text-body-sm text-on-surface-variant">
          {mine ? 'You said you will call' : `${r.taken_by_name ?? 'Somebody'} said they will call`}
          {r.taken_at && <> · {agoWords(r.taken_at, now)}</>}
        </p>
      )}
      {r.status === 'done' && !r.called && r.close_reason && <p className="text-body-sm text-on-surface-variant">Closed without a call: {r.close_reason}</p>}

      {writing ? (
        <div className="flex flex-col gap-2">
          <textarea
            autoFocus
            className={`${inputClasses} min-h-20 py-2.5`}
            value={note}
            maxLength={1000}
            onChange={(e) => setNote(e.target.value)}
            placeholder={NOTE_PROMPT[writing.step]}
            aria-label={NOTE_PROMPT[writing.step]}
          />
          <div className="flex flex-wrap gap-2">
            <ActionButton tone={writing.tone === 'danger' ? 'danger' : 'primary'} disabled={busy || (writing.note === 'required' && !note.trim())} onClick={() => void run(writing, note.trim() || null)}>
              {writing.label}
            </ActionButton>
            <ActionButton tone="quiet" disabled={busy} onClick={() => setWriting(null)}>
              Cancel
            </ActionButton>
          </div>
        </div>
      ) : (
        steps.length > 0 && (
          <div className="flex flex-wrap gap-2">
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
                {e.by_name && <> by {e.by_name}</>} · <span className="font-mono text-label-sm">{agoWords(e.at, now)}</span>
                {e.note && <p className="whitespace-pre-line break-words text-on-surface">{e.note}</p>}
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
  const errorText = useErrorText()
  const { ask, dialog } = useConfirmAction()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  return (
    <Tile as="article" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <p className="font-mono text-label-sm text-on-surface-faint">
          Asked {agoWords(r.created_at, now)} · {URGENCY_LABEL[r.urgency].toLowerCase()} · on {r.phone}
        </p>
        <Chip className={STATUS_CHIP[r.status].tone}>{STATUS_CHIP[r.status].label}</Chip>
      </div>
      <p className="whitespace-pre-line break-words text-body-md text-on-surface">{r.about}</p>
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

type Spot = 'phone' | 'about' | 'urgency'

/** Asking for a call: the number, what about, how soon, and when is best. Every problem said at once (AGENTS §5). */
function AskForm({ onSent, onCancel }: { onSent: () => Promise<void>; onCancel: () => void }) {
  const { profile } = useAuth()
  const errorText = useErrorText()
  const ids = useId()
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [about, setAbout] = useState('')
  const [urgency, setUrgency] = useState<Urgency | null>(null)
  const [bestTimes, setBestTimes] = useState('')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const spots = useRef<Partial<Record<Spot, HTMLDivElement | null>>>({})

  const tidy = tidyPhone(phone)
  const problems: { spot: Spot; text: string }[] = []
  if (!tidy) problems.push({ spot: 'phone', text: phone.trim() ? 'That is not a number that can be called: write it like 07700 900123.' : 'The number to call you on is missing.' })
  if (!about.trim()) problems.push({ spot: 'about', text: 'Say what it is about, even in a few words.' })
  if (!urgency) problems.push({ spot: 'urgency', text: 'Say how soon.' })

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
      await askForCall({ phone: tidy!, about: about.trim(), urgency: urgency!, bestTimes })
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
        <span className="text-label-md text-on-surface-variant" id={`${ids}-urgency`}>
          How soon
        </span>
        <SegmentedControl
          label="How soon"
          value={urgency}
          onChange={setUrgency}
          options={URGENCIES.map((u) => ({ value: u, label: URGENCY_LABEL[u] }))}
        />
        {under('urgency')}
      </div>
      <div ref={at('phone')} className="flex flex-col gap-2">
        <Field label="Number to call you on">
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
        <Field label="What it is about" hint="Only the Pastor, and whoever takes calls with him, sees this.">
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
      <Field label="Best times to call (if it matters)">
        <input className={inputClasses} value={bestTimes} maxLength={200} onChange={(e) => setBestTimes(e.target.value)} placeholder="After 6pm, or any time on Saturday" aria-label="Best times to call" />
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
