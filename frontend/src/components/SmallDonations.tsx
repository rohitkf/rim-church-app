import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ActionButton, Field, Panel, SegmentedControl, inputClasses } from './Surface'
import { FormSheet as Sheet } from './FormSheet'
import { DateField } from './DateTimeFields'
import { SwitchLine } from './SettingRows'
import { QueryState } from './QueryState'
import { notRead } from '../lib/notRead'
import { useConfirmAction } from './ConfirmAction'
import { ClaimSentSheet } from './GivingSheets'
import { useSaving } from '../lib/useSaving'
import { useErrorText } from '../lib/useErrorText'
import { showToast } from '../lib/toast'
import { parsePounds, pounds, poundsText } from '../lib/money'
import { GIVING_RECORDS_KEY, dayWords, isoDay, type TaxYear } from '../lib/givingRecords'
import {
  COLLECTION_KINDS,
  COLLECTION_STANDING_LABEL,
  DENOMINATIONS,
  KIND_LABEL,
  SMALL_DONATIONS_KEY,
  collectionStanding,
  countTotal,
  daysUntil,
  fetchSmallDonations,
  makeSmallClaim,
  markSmallClaimSent,
  readCounts,
  removeCollection,
  saveCollection,
  topUpOn,
  undoSmallClaim,
  type Collection,
  type CollectionKind,
  type CollectionStanding,
  type SmallClaim,
  type SmallYear,
} from '../lib/smallDonations'
import { Named } from './Named'

const today = () => isoDay(new Date())

const STANDING_TONE: Record<CollectionStanding, string> = {
  claimed: 'bg-accent-blue/15 text-accent-blue-soft',
  ready: 'bg-accent-green/15 text-accent-green-soft',
  to_bank: 'bg-accent-orange/15 text-accent-orange-soft',
}

const Chip = ({ className, children }: { className: string; children: string }) => (
  <span className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-label-sm ${className}`}>{children}</span>
)

/**
 * The Gift Aid Small Donations Scheme (0391), under Gift Aid on Giving
 * Records: the collections of one tax year, what of them can be claimed on
 * and why not more, and the claim. The database works the sums out
 * (`small_donations_year()`); this says them.
 */
export function SmallDonations({ year }: { year: TaxYear }) {
  const qc = useQueryClient()
  const errorText = useErrorText()
  const { ask, dialog } = useConfirmAction()
  const book = useQuery({ queryKey: [...SMALL_DONATIONS_KEY, year.start], queryFn: () => fetchSmallDonations(year) })
  const [editing, setEditing] = useState<Collection | 'new' | null>(null)
  const [sending, setSending] = useState<SmallClaim | null>(null)
  const [busy, setBusy] = useState(false)
  const refresh = () => void qc.invalidateQueries({ queryKey: GIVING_RECORDS_KEY })

  const act = async (work: () => Promise<unknown>, said: string) => {
    setBusy(true)
    try {
      await work()
      showToast(said)
      refresh()
    } catch (err) {
      showToast(errorText(err, 'That did not go through.'), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel title={`Small donations, ${year.label}`}>
      <p className="text-body-sm text-on-surface-variant">
        The Gift Aid Small Donations Scheme. The church can claim 25% on cash, and on contactless card gifts, of £30 or less, with no declaration from anybody: the plate on a
        Sunday. Record each collection here, with what HMRC asks to be kept.
      </p>
      <QueryState isLoading={notRead(book)} error={book.error}>
        {book.data && (
          <div className="mt-4 flex flex-col gap-5">
            <Sums y={book.data.year} today={today()} />
            <div className="flex flex-wrap gap-2">
              <ActionButton glyph="+" onClick={() => setEditing('new')}>
                Add a collection
              </ActionButton>
              <ActionButton
                tone="quiet"
                disabled={busy || book.data.year.claimable === 0}
                onClick={() => void act(() => makeSmallClaim(year.start), 'The claim is made. It is below, with the total to give HMRC.')}
              >
                Make the claim
              </ActionButton>
            </div>
            <section aria-label="Collections" className="flex flex-col gap-2">
              <h3 className="text-label-md text-on-surface-variant">Collections</h3>
              {book.data.collections.length === 0 ? (
                <p className="text-body-sm text-on-surface-variant">None recorded for {year.label} yet.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {book.data.collections.map((c) => {
                    const st = collectionStanding(c)
                    return (
                      <li key={c.id}>
                        <button
                          type="button"
                          onClick={() => setEditing(c)}
                          className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1 rounded-[var(--radius-card)] bg-surface-lowest px-4 py-3 text-left hairline hover:bg-raised"
                        >
                          <span className="min-w-0">
                            <span className="block break-words text-body-md font-semibold text-on-surface">
                              {dayWords(c.collected_on)} · {KIND_LABEL[c.kind]}
                            </span>
                            <span className="block break-words text-body-sm text-on-surface-variant">
                              {[c.event, c.place].filter(Boolean).join(' · ')}
                              {c.kind === 'cash' && (c.banked_on ? ` · paid in ${dayWords(c.banked_on)}` : ' · not paid in yet')}
                            </span>
                          </span>
                          <span className="flex flex-col items-end gap-1">
                            <span className="font-mono tabular text-body-md text-on-surface">{pounds(c.amount_pence)}</span>
                            <Chip className={STANDING_TONE[st]}>{COLLECTION_STANDING_LABEL[st]}</Chip>
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
            {book.data.claims.length > 0 && (
              <section aria-label="Small donations claims" className="flex flex-col gap-2">
                <h3 className="text-label-md text-on-surface-variant">Claims</h3>
                <ul className="flex flex-col gap-3">
                  {book.data.claims.map((c) => (
                    <li key={c.id} className="flex flex-col gap-2 rounded-[var(--radius-card)] bg-raised p-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-body-md font-semibold text-on-surface">
                          Small donations claim {c.number}: {pounds(c.total_pence)}
                        </p>
                        <Chip className={c.sent_on ? 'bg-accent-green/15 text-accent-green-soft' : 'bg-accent-orange/15 text-accent-orange-soft'}>
                          {c.sent_on ? 'Sent' : 'Not sent yet'}
                        </Chip>
                      </div>
                      <p className="text-body-sm text-on-surface-variant">
                        Top-up of {pounds(c.top_up_pence)} on {pounds(c.total_pence)}, from {c.collections} {c.collections === 1 ? 'collection' : 'collections'} of{' '}
                        {pounds(c.collected_pence)}.{c.limited_by === 'yearly' && ' Cut to the yearly limit.'}
                        {c.limited_by === 'matching' && ' Cut by the matching rule.'} Made by <Named text={c.made_by_name ?? 'somebody'} /> on {dayWords(c.made_at.slice(0, 10))}.
                        {c.sent_on && ` Sent ${dayWords(c.sent_on)}${c.hmrc_reference ? `, HMRC reference ${c.hmrc_reference}` : ''}.`}
                      </p>
                      {!c.sent_on && (
                        <>
                          <p className="text-body-sm text-on-surface">
                            In Charities Online, give {pounds(c.total_pence)} as the total of small donations for the tax year {year.label}; then mark the claim sent here.
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <ActionButton tone="quiet" size="sm" disabled={busy} onClick={() => setSending(c)}>
                              Mark it sent
                            </ActionButton>
                            <ActionButton
                              tone="danger-quiet"
                              size="sm"
                              disabled={busy}
                              onClick={() =>
                                ask({
                                  title: `Undo small donations claim ${c.number}?`,
                                  body: 'Its collections can be claimed on again, in another claim.',
                                  confirmLabel: 'Undo it',
                                  onConfirm: () => void act(() => undoSmallClaim(c.id), `Small donations claim ${c.number} is undone.`),
                                })
                              }
                            >
                              Undo
                            </ActionButton>
                          </div>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </QueryState>
      {editing && (
        <CollectionSheet
          collection={editing === 'new' ? null : editing}
          year={year}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            refresh()
          }}
        />
      )}
      {sending && (
        <ClaimSentSheet
          number={sending.number}
          onClose={() => setSending(null)}
          onSave={(on, reference) =>
            markSmallClaimSent(sending.id, on, reference).then(() => {
              showToast(`Small donations claim ${sending.number} is marked sent.`)
              refresh()
            })
          }
        />
      )}
      {dialog}
    </Panel>
  )
}

/** The year's figures, and in words why no more can be claimed. */
function Sums({ y, today }: { y: SmallYear; today: string }) {
  const left = daysUntil(today, y.claim_by)
  return (
    <div className="flex flex-col gap-3">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Collected', pounds(y.collected)],
          ['Can be claimed on', pounds(y.claimable)],
          ['Top-up to claim', pounds(topUpOn(y.claimable))],
          ['Already claimed on', pounds(y.claimed)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-[var(--radius-row)] bg-raised px-4 py-3">
            <dt className="text-label-md text-on-surface-variant">{label}</dt>
            <dd className="mt-1 font-mono tabular text-body-lg text-on-surface">{value}</dd>
          </div>
        ))}
      </dl>
      <ul className="flex flex-col gap-1.5 text-body-sm text-on-surface-variant">
        {y.waiting > 0 && <li>{pounds(y.waiting)} in cash is not paid into the bank yet. Open the collection and say when it was, and it can be claimed on.</li>}
        {y.ready > 0 && y.limited_by === 'matching' && (
          <li>
            Held back by the matching rule: a small donations claim can be no more than ten times the Gift Aid donations claimed on for the same tax year, which is{' '}
            {pounds(y.gift_aided)} so far. Make a Gift Aid claim on this year’s gifts above first.
          </li>
        )}
        {y.ready > 0 && y.limited_by === 'yearly' && (
          <li>
            Held to the yearly limit of {pounds(y.yearly_limit)} of small donations. A church with more than one building, or connected to other charities, can have a different
            limit: check HMRC’s guidance before claiming more.
          </li>
        )}
        <li>
          {left < 0
            ? `It is too late to claim for this tax year: HMRC took claims until ${dayWords(y.claim_by)}.`
            : `Claim by ${dayWords(y.claim_by)}: HMRC takes a small donations claim for two years after the tax year ends.`}
        </li>
      </ul>
    </div>
  )
}

/** A collection, added or changed: what HMRC asks to be kept of it. */
function CollectionSheet({ collection, year, onClose, onSaved }: { collection: Collection | null; year: TaxYear; onClose: () => void; onSaved: () => void }) {
  const [on, setOn] = useState(collection?.collected_on ?? (today() <= year.to ? today() : year.to))
  const [kind, setKind] = useState<CollectionKind>(collection?.kind ?? 'cash')
  const [amount, setAmount] = useState(poundsText(collection?.amount_pence))
  const [bankedOn, setBankedOn] = useState(collection?.banked_on ?? '')
  const [place, setPlace] = useState(collection?.place ?? 'At the church')
  const [event, setEvent] = useState(collection?.event ?? 'Sunday service')
  const [attendance, setAttendance] = useState(collection?.attendance == null ? '' : String(collection.attendance))
  const [countedBy, setCountedBy] = useState(collection?.counted_by ?? '')
  const [typed, setTyped] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(collection?.denominations ?? {}).map(([pence, many]) => [pence, String(many)])),
  )
  const [smallOnly, setSmallOnly] = useState(!!collection)
  const [note, setNote] = useState(collection?.note ?? '')
  const { busy, error, setError, run } = useSaving('The collection could not be saved.')
  const { ask, dialog } = useConfirmAction()
  const claimed = !!collection?.claim_id
  const counts = readCounts(typed)
  const counted = countTotal(counts)

  const save = () => {
    const pence = parsePounds(amount)
    if (!pence) return setError('Say how much was collected, in pounds and pence.')
    if (!on) return setError('Say which day it was collected.')
    if (kind === 'cash' && counted > 0 && counted !== pence) return setError(`The notes and coins counted come to ${pounds(counted)}, not ${pounds(pence)}. Put one of them right.`)
    if (attendance.trim() && !/^\d{1,6}$/.test(attendance.trim())) return setError('Say about how many people were there, as a number.')
    if (!smallOnly) return setError('Only gifts of £30 or less, with no Gift Aid declaration, count as small donations. Tick the box to say this is all of those.')
    void run(
      () =>
        saveCollection({
          id: collection?.id ?? null,
          on,
          kind,
          pence,
          bankedOn,
          place,
          event,
          attendance: attendance.trim() ? Number(attendance.trim()) : null,
          countedBy,
          counts: kind === 'cash' ? counts : {},
          smallOnly,
          note,
        }),
      onSaved,
    )
  }

  return (
    <Sheet
      title={collection ? `Collection ${collection.number}` : 'Add a collection'}
      onClose={onClose}
      onSubmit={claimed ? onClose : save}
      busy={busy}
      submitLabel={claimed ? 'Done' : collection ? 'Save the changes' : 'Add the collection'}
      error={error}
      extra={
        collection && !claimed ? (
          <ActionButton
            tone="ghost"
            size="sm"
            className="ml-auto"
            disabled={busy}
            onClick={() =>
              ask({
                title: `Remove this collection of ${pounds(collection.amount_pence)}?`,
                body: 'It is taken off the records.',
                confirmLabel: 'Remove it',
                onConfirm: () => void run(() => removeCollection(collection.id), onSaved),
              })
            }
          >
            Remove
          </ActionButton>
        ) : undefined
      }
    >
      {claimed && (
        <p className="rounded-[var(--radius-chip)] bg-raised px-3 py-2 text-body-sm text-on-surface-variant">
          This collection is in a small donations claim. Undo the claim to change it.
        </p>
      )}
      <SegmentedControl
        label="How it was given"
        value={kind}
        onChange={(k) => !claimed && setKind(k)}
        options={COLLECTION_KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field required label="Total (£)" hint={kind === 'cash' ? 'Only the gifts of £30 or less.' : 'Only the taps of £30 or less: the card reader’s report has them.'}>
          <input className={inputClasses} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="125.00" disabled={claimed} />
        </Field>
        <Field required label="Collected on">
          <DateField value={on} onChange={setOn} max={today()} aria-label="Collected on" disabled={claimed} />
        </Field>
      </div>
      {kind === 'cash' && (
        <>
          <Field label="Paid into the bank on" hint="HMRC counts cash once it is banked. Leave it empty until it is.">
            <DateField value={bankedOn} onChange={setBankedOn} min={on} max={today()} aria-label="Paid into the bank on" clearable disabled={claimed} />
          </Field>
          <details className="rounded-[var(--radius-chip)] bg-raised px-4 py-3" open={counted > 0}>
            <summary className="cursor-pointer text-body-sm text-on-surface">Count the notes and coins</summary>
            <p className="mt-2 text-label-md text-on-surface-variant">
              HMRC asks for how many of each note and coin. No £50 notes: one of those is a gift over £30, and is not a small donation.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {DENOMINATIONS.map((d) => (
                <Field key={d.pence} label={d.label}>
                  <input
                    className={inputClasses}
                    inputMode="numeric"
                    value={typed[String(d.pence)] ?? ''}
                    maxLength={6}
                    onChange={(e) => setTyped({ ...typed, [String(d.pence)]: e.target.value })}
                    aria-label={`How many ${d.label}`}
                    disabled={claimed}
                  />
                </Field>
              ))}
            </div>
            {counted > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <p className="text-body-sm text-on-surface">
                  Counted: <span className="font-mono tabular">{pounds(counted)}</span>
                </p>
                {!claimed && counted !== parsePounds(amount) && (
                  <ActionButton tone="quiet" size="sm" onClick={() => setAmount(poundsText(counted))}>
                    Use it as the total
                  </ActionButton>
                )}
              </div>
            )}
          </details>
        </>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="What it was">
          <input className={inputClasses} value={event} maxLength={80} onChange={(e) => setEvent(e.target.value)} placeholder="Sunday service" disabled={claimed} />
        </Field>
        <Field label="About how many were there">
          <input className={inputClasses} inputMode="numeric" value={attendance} maxLength={6} onChange={(e) => setAttendance(e.target.value)} disabled={claimed} />
        </Field>
      </div>
      <Field label="Where it was collected">
        <input className={inputClasses} value={place} maxLength={120} onChange={(e) => setPlace(e.target.value)} disabled={claimed} />
      </Field>
      {kind === 'cash' && (
        <Field label="Counted by" hint="HMRC suggests two people count it together.">
          <input className={inputClasses} value={countedBy} maxLength={120} onChange={(e) => setCountedBy(e.target.value)} disabled={claimed} />
        </Field>
      )}
      <Field label="Note">
        <input className={inputClasses} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} disabled={claimed} />
      </Field>
      <SwitchLine
        required
        checked={smallOnly}
        onChange={claimed ? () => undefined : setSmallOnly}
        label="Every gift in it was £30 or less, and none came with a Gift Aid declaration"
      />
      {dialog}
    </Sheet>
  )
}
