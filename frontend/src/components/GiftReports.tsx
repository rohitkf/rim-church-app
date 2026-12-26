import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ActionButton, Field, Panel, Tile, inputClasses } from './Surface'
import { FormSheet } from './FormSheet'
import { Select } from './Select'
import { DateField } from './DateTimeFields'
import { parsePounds, pounds, poundsText } from '../lib/money'
import { agoWords } from '../lib/appHealth'
import { showToast } from '../lib/toast'
import { useErrorText } from '../lib/useErrorText'
import { COMMON_FUNDS, GIFT_METHODS, GIVING_RECORDS_KEY, METHOD_LABEL, dayWords, giverName, isoDay, type GiftMethod, type Giver } from '../lib/givingRecords'
import {
  GIFT_REPORTS_KEY,
  REPORT_STATE_WORDS,
  confirmGiftReport,
  declineGiftReport,
  fetchMyGiftReports,
  fetchWaitingReports,
  likelyGifts,
  reportGift,
  tieGiftReport,
  withdrawGiftReport,
  type GiftReport,
  type ReportState,
} from '../lib/giftReports'
import { Named } from './Named'

const STATE_TONE: Record<ReportState, string> = {
  waiting: 'bg-accent-orange/15 text-accent-orange-soft',
  confirmed: 'bg-accent-green/15 text-accent-green-soft',
  declined: 'bg-accent-red/15 text-accent-red-soft',
  withdrawn: 'bg-raised-strong text-on-surface-variant',
}
const Chip = ({ className, children }: { className: string; children: string }) => (
  <span className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-label-sm ${className}`}>{children}</span>
)
const methodOptions = GIFT_METHODS.map((m) => ({ value: m, label: METHOD_LABEL[m] }))

/**
 * Tell the church about a gift: how much, the day, how, and what for. With
 * `via` it is the question asked on coming back from a giving link ("Did
 * you give through PayPal?"), and saying no is one press.
 */
export function TellTheChurchSheet({ via, onClose, onSaved }: { via: string | null; onClose: () => void; onSaved: () => void }) {
  const errorText = useErrorText()
  const [today] = useState(() => isoDay(new Date()))
  const [amount, setAmount] = useState('')
  const [on, setOn] = useState(today)
  const [method, setMethod] = useState<GiftMethod>(via ? 'card' : 'bank')
  const [fund, setFund] = useState('Offering')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const send = async () => {
    const pence = parsePounds(amount)
    if (!pence) return setError('Say how much you gave, in pounds: 20 or 20.00.')
    if (!fund.trim()) return setError('Say what it was for: Tithe, Offering, or your own words.')
    setBusy(true)
    setError(null)
    try {
      await reportGift({ pence, on, method, fund: fund.trim(), via, note })
      onSaved()
    } catch (e) {
      setError(errorText(e, 'That did not go through.'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <FormSheet
      title={via ? `Did you give through ${via}?` : 'Tell the church about a gift'}
      onClose={onClose}
      onSubmit={() => void send()}
      busy={busy}
      submitLabel="Tell the church"
      error={error}
      extra={
        via ? (
          <ActionButton tone="ghost" size="sm" className="ml-auto" disabled={busy} onClick={onClose}>
            I did not give
          </ActionButton>
        ) : undefined
      }
    >
      <p className="text-body-sm text-on-surface-variant">
        {via ? `${via} does not tell the app what was paid, so the church asks you. ` : 'A link or a bank transfer does not tell the app by itself. '}
        Say what you gave and it is matched to you. It shows as yours once whoever keeps the giving records has seen the money and confirmed it.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field required label="How much (£)">
          <input className={inputClasses} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="20.00" autoFocus />
        </Field>
        <Field required label="Given on">
          <DateField value={on} onChange={setOn} max={today} aria-label="Given on" />
        </Field>
      </div>
      <Field label="How you gave it">
        <Select aria-label="How you gave it" value={method} onChange={(m) => setMethod(m as GiftMethod)} options={methodOptions} />
      </Field>
      <Field required label="What it was for">
        <input className={inputClasses} list="report-funds" value={fund} maxLength={40} onChange={(e) => setFund(e.target.value)} />
        <datalist id="report-funds">
          {COMMON_FUNDS.map((f) => (
            <option key={f} value={f} />
          ))}
        </datalist>
      </Field>
      <Field label="A note, if you like">
        <input className={inputClasses} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder="Anything that helps find it" />
      </Field>
    </FormSheet>
  )
}

const reportLine = (r: GiftReport) => `${dayWords(r.given_on)} · ${METHOD_LABEL[r.method]}${r.via ? ` (${r.via})` : ''} · ${r.fund}`

/**
 * A member's own corner of this: the button to tell the church about a
 * gift, and where each thing they have told it stands. Confirmed ones are
 * not listed here once they are gifts: they are in "What you have given".
 */
export function MyGiftReports({ giverId }: { giverId: string | null }) {
  const errorText = useErrorText()
  const qc = useQueryClient()
  const [telling, setTelling] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const reports = useQuery({ queryKey: [...GIFT_REPORTS_KEY, 'mine', giverId], queryFn: () => fetchMyGiftReports(giverId as string), enabled: !!giverId })
  const refresh = () => void qc.invalidateQueries({ queryKey: GIVING_RECORDS_KEY })
  // Waiting, and what was not found: the two the giver may have something to do about.
  const shown = (reports.data ?? []).filter((r) => r.status === 'waiting' || r.status === 'declined')
  const withdraw = async (id: string) => {
    setError(null)
    try {
      await withdrawGiftReport(id)
      refresh()
      showToast('Withdrawn')
    } catch (e) {
      setError(errorText(e, 'That did not go through.'))
    }
  }
  return (
    <Panel title="Given something?">
      <p className="text-body-md text-on-surface">
        Giving through a link or by bank transfer does not show here by itself. Tell the church what you gave, and it is matched to you once whoever keeps the giving records has confirmed it.
      </p>
      <div className="mt-3">
        <ActionButton tone="quiet" onClick={() => setTelling(true)}>
          Tell the church about a gift
        </ActionButton>
      </div>
      {shown.length > 0 && (
        <ul aria-label="What you have told the church" className="mt-4 flex flex-col divide-y divide-outline-variant">
          {shown.map((r) => (
            <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 py-3">
              <span className="font-mono tabular text-body-md text-on-surface">{pounds(r.amount_pence)}</span>
              <Chip className={STATE_TONE[r.status]}>{REPORT_STATE_WORDS[r.status]}</Chip>
              <span className="col-span-2 min-w-0 text-body-sm text-on-surface-variant">{reportLine(r)}</span>
              {r.status === 'declined' && r.reason && <span className="col-span-2 min-w-0 break-words text-body-sm text-on-surface">The church says: {r.reason}</span>}
              {r.status === 'waiting' && (
                <span className="col-span-2">
                  <ActionButton tone="quiet" size="sm" onClick={() => void withdraw(r.id)}>
                    Withdraw
                  </ActionButton>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="mt-3 text-body-sm text-accent-red-soft">
          {error}
        </p>
      )}
      {telling && (
        <TellTheChurchSheet
          via={null}
          onClose={() => setTelling(false)}
          onSaved={() => {
            setTelling(false)
            refresh()
            showToast('Thank you. The church has been told.', 'success', 3200)
          }}
        />
      )}
    </Panel>
  )
}

/**
 * For whoever keeps the records: what givers have told the church and
 * nobody has confirmed yet, the oldest first. Confirm makes the gift, at
 * what the money really was; "It is this one" ties the report to a gift
 * the bank statement already brought in; Not found turns it down, with a
 * reason the giver reads. Drawn only while something waits.
 */
export function ReportsToConfirm({ givers, onChanged }: { givers: Giver[]; onChanged: () => void }) {
  const waiting = useQuery({ queryKey: [...GIFT_REPORTS_KEY, 'waiting'], queryFn: fetchWaitingReports })
  const byId = useMemo(() => new Map(givers.map((g) => [g.id, g])), [givers])
  const [now] = useState(() => Date.now())
  const w = waiting.data
  if (!w || w.reports.length === 0) return null
  return (
    <Tile as="section" aria-label="Gifts to confirm" tone="warning" className="mb-6 flex flex-col gap-3">
      <h2 className="text-headline-sm text-on-surface">{w.reports.length === 1 ? 'One gift to confirm' : `${w.reports.length} gifts to confirm`}</h2>
      <p className="-mt-2 text-body-sm text-on-surface-variant">
        Givers told the church about these. None is on the records yet: check each against PayPal or the bank, then confirm it, or say it was not found.
      </p>
      <ul className="flex flex-col divide-y divide-outline-variant">
        {w.reports.map((r) => (
          <ReportRow key={r.id} report={r} giver={byId.get(r.giver_id) ?? null} likely={likelyGifts(r, w)} now={now} onDone={onChanged} />
        ))}
      </ul>
    </Tile>
  )
}

function ReportRow({ report: r, giver, likely, now, onDone }: { report: GiftReport; giver: Giver | null; likely: ReturnType<typeof likelyGifts>; now: number; onDone: () => void }) {
  const errorText = useErrorText()
  const [today] = useState(() => isoDay(new Date()))
  const [mode, setMode] = useState<'confirm' | 'decline' | null>(null)
  const [amount, setAmount] = useState(poundsText(r.amount_pence))
  const [on, setOn] = useState(r.given_on)
  const [method, setMethod] = useState<GiftMethod>(r.method)
  const [fund, setFund] = useState(r.fund)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const name = giver ? giverName(giver) : 'Somebody'
  const run = async (work: () => Promise<unknown>, said: string) => {
    setBusy(true)
    setError(null)
    try {
      await work()
      showToast(said)
      onDone()
    } catch (e) {
      setError(errorText(e, 'That did not go through.'))
    } finally {
      setBusy(false)
    }
  }
  const confirm = () => {
    const pence = parsePounds(amount)
    if (!pence) return setError('Say how much came in, in pounds.')
    void run(() => confirmGiftReport(r.id, { pence, on, method, fund: fund.trim() || r.fund }), `Added to ${name}’s gifts`)
  }
  return (
    <li aria-label={`${name}, ${pounds(r.amount_pence)}`} className="flex flex-col gap-2 py-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3">
        <span className="min-w-0 break-words text-body-md font-semibold text-on-surface"><Named text={name} /></span>
        <span className="font-mono tabular text-body-md text-on-surface">{pounds(r.amount_pence)}</span>
        <span className="col-span-2 min-w-0 text-body-sm text-on-surface-variant">
          {reportLine(r)} · said {agoWords(r.created_at, now)}
          {giver && <> · <span className="font-mono">{giver.reference}</span></>}
        </span>
        {r.note && <span className="col-span-2 min-w-0 break-words text-body-sm text-on-surface">“{r.note}”</span>}
      </div>
      {likely.length > 0 && mode === null && (
        <div className="flex flex-col gap-2 rounded-[var(--radius-row)] bg-raised px-3 py-2.5">
          <p className="text-body-sm text-on-surface">Already on the records, it looks like:</p>
          {likely.slice(0, 2).map((g) => (
            <div key={g.id} className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-body-sm text-on-surface-variant">
                {dayWords(g.given_on)} · {pounds(g.amount_pence)} · {METHOD_LABEL[g.method]} · {g.fund}
              </span>
              <ActionButton tone="quiet" size="sm" disabled={busy} onClick={() => void run(() => tieGiftReport(r.id, g.id), 'Tied to the gift already recorded')}>
                It is this one
              </ActionButton>
            </div>
          ))}
        </div>
      )}
      {mode === 'confirm' && (
        <div className="flex flex-col gap-3 rounded-[var(--radius-row)] bg-raised px-3 py-3">
          <p className="text-body-sm text-on-surface-variant">Put right anything that differs from what came in. This makes the gift.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field required label="Amount (£)">
              <input className={inputClasses} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Field>
            <Field required label="Given on">
              <DateField value={on} onChange={setOn} max={today} aria-label="Given on" />
            </Field>
            <Field label="How it came">
              <Select aria-label="How it came" value={method} onChange={(m) => setMethod(m as GiftMethod)} options={methodOptions} />
            </Field>
            <Field label="What it was for">
              <input className={inputClasses} value={fund} maxLength={40} onChange={(e) => setFund(e.target.value)} />
            </Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <ActionButton disabled={busy} onClick={confirm}>
              Add the gift
            </ActionButton>
            <ActionButton tone="quiet" disabled={busy} onClick={() => setMode(null)}>
              Cancel
            </ActionButton>
          </div>
        </div>
      )}
      {mode === 'decline' && (
        <div className="flex flex-col gap-3 rounded-[var(--radius-row)] bg-raised px-3 py-3">
          <Field required label="Why it was not found">
            <input className={inputClasses} value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} placeholder="Nothing came in on that day. Could it have been a different amount?" autoFocus />
          </Field>
          <p className="-mt-1 text-label-md text-on-surface-variant">{name} reads this on their Giving page.</p>
          <div className="flex flex-wrap gap-2">
            <ActionButton tone="danger" disabled={busy || !reason.trim()} onClick={() => void run(() => declineGiftReport(r.id, reason.trim()), 'Turned down, with why')}>
              Say it was not found
            </ActionButton>
            <ActionButton tone="quiet" disabled={busy} onClick={() => setMode(null)}>
              Cancel
            </ActionButton>
          </div>
        </div>
      )}
      {mode === null && (
        <div className="flex flex-wrap gap-2">
          <ActionButton size="sm" disabled={busy} onClick={() => setMode('confirm')}>
            Confirm
          </ActionButton>
          <ActionButton tone="quiet" size="sm" disabled={busy} onClick={() => setMode('decline')}>
            Not found
          </ActionButton>
        </div>
      )}
      {error && (
        <p role="alert" className="text-body-sm text-accent-red-soft">
          {error}
        </p>
      )}
    </li>
  )
}
