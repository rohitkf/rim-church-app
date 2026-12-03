import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import { ActionButton, Field, Panel, inputClasses } from './Surface'
import { Select } from './Select'
import { Switch } from './SettingRows'
import { useConfirmAction } from './ConfirmAction'
import { QueryState } from './QueryState'
import { CopyButton } from './CopyButton'
import { pounds } from '../lib/money'
import { showToast } from '../lib/toast'
import { useErrorText } from '../lib/useErrorText'
import { downloadFile } from '../lib/downloadFile'
import {
  GIVING_RECORDS_KEY,
  METHOD_LABEL,
  becomeGiver,
  cancelMine,
  dayWords,
  declareMine,
  fetchMyGiving,
  fetchWording,
  giftAidOn,
  isoDay,
  recentTaxYears,
  statementCsv,
  type MyGiving as Mine,
} from '../lib/givingRecords'

/**
 * Your own giving (0364), on the Giving page for everybody signed in: the
 * reference to put on a bank transfer so the church knows the gift is
 * yours, your Gift Aid declaration, and what the church has recorded from
 * you each tax year, to download. Nobody is put on the records for
 * opening the page: only by asking for a reference or making a declaration.
 */
export function MyGiving() {
  const { session } = useAuth()
  const me = session?.user.id ?? null
  const qc = useQueryClient()
  const mine = useQuery({ queryKey: [...GIVING_RECORDS_KEY, 'mine', me], queryFn: () => fetchMyGiving(me as string), enabled: !!me })
  const refresh = () => void qc.invalidateQueries({ queryKey: GIVING_RECORDS_KEY })
  if (!me) return null
  return (
    <QueryState isLoading={mine.isLoading} error={mine.error}>
      {mine.data && (
        <div className="mt-6 flex flex-col gap-6">
          <Reference mine={mine.data} onChanged={refresh} />
          <GiftAid mine={mine.data} onChanged={refresh} />
          {mine.data.giver && mine.data.gifts.length > 0 && <YourGifts mine={mine.data} />}
        </div>
      )}
    </QueryState>
  )
}

function Reference({ mine, onChanged }: { mine: Mine; onChanged: () => void }) {
  const errorText = useErrorText()
  const [busy, setBusy] = useState(false)
  return (
    <Panel title="Your giving reference">
      {mine.giver ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-headline-md text-on-surface">{mine.giver.reference}</p>
            <p className="mt-1 text-body-sm text-on-surface-variant">Put it as the reference on a bank transfer or standing order, so the church knows the gift is yours.</p>
          </div>
          <CopyButton value={mine.giver.reference} what="Reference" />
        </div>
      ) : (
        <div className="flex flex-col items-start gap-3">
          <p className="text-body-sm text-on-surface-variant">
            A reference of your own to put on a bank transfer lets the church record your gifts as yours, and claim Gift Aid on them if you make a declaration.
          </p>
          <ActionButton
            tone="accent-quiet"
            disabled={busy}
            onClick={() => {
              setBusy(true)
              becomeGiver()
                .then(onChanged)
                .catch((err: unknown) => showToast(errorText(err, 'Your reference could not be made.'), 'error'))
                .finally(() => setBusy(false))
            }}
          >
            Get my giving reference
          </ActionButton>
        </div>
      )}
    </Panel>
  )
}

function GiftAid({ mine, onChanged }: { mine: Mine; onChanged: () => void }) {
  const { profile } = useAuth()
  const errorText = useErrorText()
  const { ask, dialog } = useConfirmAction()
  const [open, setOpen] = useState(false)
  const [past, setPast] = useState(true)
  const [a, setA] = useState({
    title: mine.giver?.title ?? '',
    first: mine.giver?.first_name ?? profile?.first_name ?? '',
    last: mine.giver?.last_name ?? profile?.last_name ?? '',
    house: mine.giver?.house ?? '',
    postcode: mine.giver?.postcode ?? '',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const wording = useQuery({ queryKey: [...GIVING_RECORDS_KEY, 'wording', past], queryFn: () => fetchWording(past), enabled: open })
  const set = (k: keyof typeof a) => (e: { target: { value: string } }) => setA({ ...a, [k]: e.target.value })
  const d = mine.declaration

  if (d) {
    return (
      <Panel title="Gift Aid">
        <p className="text-body-md text-on-surface">You have a Gift Aid declaration. Thank you: the church can claim 25p from HMRC on every £1 you give.</p>
        <p className="mt-1 text-body-sm text-on-surface-variant">
          Made on {dayWords(d.made_on)}, covering gifts from {dayWords(d.covers_from)}. Tell the church if you move house, change your name, or stop paying enough UK tax.
        </p>
        <details className="mt-2 text-body-sm text-on-surface-variant">
          <summary className="cursor-pointer">What you agreed to</summary>
          <p className="mt-2">{d.wording}</p>
        </details>
        <div className="mt-4">
          <ActionButton
            tone="danger-quiet"
            size="sm"
            disabled={busy}
            onClick={() =>
              ask({
                title: 'Cancel your Gift Aid declaration?',
                body: 'Gift Aid is not claimed on what you give from today. What you gave before today still counts.',
                confirmLabel: 'Cancel it',
                cancelLabel: 'Keep it',
                onConfirm: () => {
                  setBusy(true)
                  cancelMine()
                    .then(() => {
                      showToast('Your declaration is cancelled.')
                      onChanged()
                    })
                    .catch((err: unknown) => showToast(errorText(err, 'It could not be cancelled.'), 'error'))
                    .finally(() => setBusy(false))
                },
              })
            }
          >
            Cancel my declaration
          </ActionButton>
        </div>
        {dialog}
      </Panel>
    )
  }

  return (
    <Panel title="Gift Aid">
      <p className="text-body-md text-on-surface">If you pay UK Income Tax, the church can claim an extra 25p from HMRC on every £1 you give. It costs you nothing.</p>
      {!open ? (
        <div className="mt-4">
          <ActionButton tone="accent-quiet" onClick={() => setOpen(true)}>
            Make a Gift Aid declaration
          </ActionButton>
        </div>
      ) : (
        <form
          className="mt-4 flex flex-col gap-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            if (!a.first.trim() || !a.last.trim()) return setError('HMRC needs your first and last name.')
            if (!a.house.trim() || !a.postcode.trim()) return setError('HMRC needs your house name or number and your postcode.')
            setBusy(true)
            setError(null)
            declareMine(a, past)
              .then(() => {
                showToast('Thank you. Your Gift Aid declaration is made.')
                onChanged()
              })
              .catch((err: unknown) => setError(errorText(err, 'Your declaration could not be made.')))
              .finally(() => setBusy(false))
          }}
        >
          <p className="text-body-sm text-on-surface-variant">HMRC asks for your name as it is on your tax records, and your home address’s house name or number and postcode.</p>
          <div className="grid grid-cols-[5rem_1fr] gap-3 sm:max-w-lg">
            <Field label="Title">
              <input className={inputClasses} value={a.title} maxLength={20} onChange={set('title')} placeholder="Mr" autoComplete="honorific-prefix" />
            </Field>
            <Field label="First name">
              <input className={inputClasses} value={a.first} maxLength={60} onChange={set('first')} autoComplete="given-name" />
            </Field>
          </div>
          <Field label="Last name" className="sm:max-w-lg">
            <input className={inputClasses} value={a.last} maxLength={60} onChange={set('last')} autoComplete="family-name" />
          </Field>
          <div className="grid grid-cols-2 gap-3 sm:max-w-lg">
            <Field label="House name or number">
              <input className={inputClasses} value={a.house} maxLength={60} onChange={set('house')} autoComplete="address-line1" />
            </Field>
            <Field label="Postcode">
              <input className={inputClasses} value={a.postcode} maxLength={10} onChange={set('postcode')} autoComplete="postal-code" autoCapitalize="characters" />
            </Field>
          </div>
          <Switch checked={past} onChange={setPast} label="Include what I gave in the past four years" />
          <blockquote className="rounded-[var(--radius-chip)] bg-raised px-4 py-3 text-body-sm text-on-surface">{wording.data ?? '…'}</blockquote>
          {error && (
            <p role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <ActionButton type="submit" disabled={busy || !wording.data}>
              {busy ? 'Saving…' : 'I agree: make my declaration'}
            </ActionButton>
            <ActionButton tone="quiet" onClick={() => setOpen(false)} disabled={busy}>
              Not now
            </ActionButton>
          </div>
        </form>
      )}
    </Panel>
  )
}

function YourGifts({ mine }: { mine: Mine }) {
  const [years] = useState(() => recentTaxYears(isoDay(new Date())))
  const [start, setStart] = useState(years[0].start)
  const year = years.find((y) => y.start === start) ?? years[0]
  const gifts = mine.gifts.filter((g) => g.given_on >= year.from && g.given_on <= year.to)
  const total = gifts.reduce((n, g) => n + g.amount_pence, 0)
  const aided = gifts.filter((g) => g.claim_id).reduce((n, g) => n + g.amount_pence, 0)
  const giver = mine.giver
  if (!giver) return null
  return (
    <Panel title="What you have given">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Field label="Tax year" className="w-40">
          <Select aria-label="Tax year" value={String(year.start)} onChange={(v) => setStart(Number(v))} options={years.map((y) => ({ value: String(y.start), label: y.label }))} />
        </Field>
        <ActionButton
          tone="quiet"
          size="sm"
          disabled={!gifts.length}
          onClick={() => downloadFile(new TextEncoder().encode(statementCsv(giver, mine.gifts, year)), `giving-${year.label}.csv`, 'text/csv')}
        >
          Download my statement
        </ActionButton>
      </div>
      <p className="mt-4 text-body-md text-on-surface">
        {gifts.length ? `${pounds(total)} in ${gifts.length} ${gifts.length === 1 ? 'gift' : 'gifts'}.` : `Nothing recorded for ${year.label}.`}
        {aided > 0 && ` Gift Aid of ${pounds(giftAidOn(aided))} has been claimed on it.`}
      </p>
      {gifts.length > 0 && (
        <ul className="mt-3 flex flex-col divide-y divide-outline-variant">
          {gifts.map((g) => (
            <li key={g.id} className="flex items-baseline justify-between gap-3 py-2 text-body-sm">
              <span className="text-on-surface-variant">
                {dayWords(g.given_on)} · {METHOD_LABEL[g.method]} · {g.fund}
              </span>
              <span className="font-mono tabular text-on-surface">{pounds(g.amount_pence)}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-label-sm text-on-surface-faint">What the church has recorded so far. Something missing? Ask whoever keeps the giving records.</p>
    </Panel>
  )
}
