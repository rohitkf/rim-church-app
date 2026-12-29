import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import { MyGiftReports } from './GiftReports'
import { ActionButton, Field, Panel, inputClasses } from './Surface'
import { Select } from './Select'
import { SwitchLine } from './SettingRows'
import { useConfirmAction } from './ConfirmAction'
import { QueryState } from './QueryState'
import { notRead } from '../lib/notRead'
import { CopyButton } from './CopyButton'
import { pounds } from '../lib/money'
import { showToast } from '../lib/toast'
import { useErrorText } from '../lib/useErrorText'
import { downloadFile } from '../lib/downloadFile'
import {
  CHECK_MONTHS_MEMBER,
  GIVING_RECORDS_KEY,
  METHOD_LABEL,
  RESIDENCES,
  RESIDENCE_LABEL,
  addressProblem,
  becomeGiver,
  cancelMine,
  cancelVoids,
  checkDue,
  confirmMine,
  dayWords,
  declareMine,
  fetchWording,
  giftAidOn,
  inForce,
  isoDay,
  recentTaxYears,
  statementCsv,
  type AddressParts,
  type MyGiving as Mine,
  type Residence,
} from '../lib/givingRecords'
import { useMyGiving } from '../lib/useMyGiving'

/**
 * Your giving reference, first on the Giving page (the Owner, 29 December
 * 2026: "move the reference code to very top and make it explicit to use
 * that as reference when sending tithe and offerings").
 */
export function MyGivingReference() {
  const qc = useQueryClient()
  const { me, mine } = useMyGiving()
  if (!me) return null
  return (
    <div className="mb-6">
      <QueryState isLoading={notRead(mine)} error={mine.error}>
        {mine.data && <Reference mine={mine.data} onChanged={() => void qc.invalidateQueries({ queryKey: GIVING_RECORDS_KEY })} />}
      </QueryState>
    </div>
  )
}

/**
 * Your own giving (0364), on the Giving page for everybody signed in, under
 * the ways to give: your Gift Aid declaration, and what the church has
 * recorded from you each tax year, to download. Nobody is put on the
 * records for opening the page: only by asking for a reference or making a
 * declaration.
 */
export function MyGiving() {
  const qc = useQueryClient()
  const { me, mine } = useMyGiving()
  const refresh = () => void qc.invalidateQueries({ queryKey: GIVING_RECORDS_KEY })
  if (!me) return null
  return (
    <QueryState isLoading={notRead(mine)} error={mine.error}>
      {mine.data && (
        <div className="mt-6 flex flex-col gap-6">
          <GiftAid mine={mine.data} onChanged={refresh} />
          {/* 0395. Always there, for somebody on the records or not: telling the church about a gift puts them on. */}
          <MyGiftReports giverId={mine.data.giver?.id ?? null} />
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
    <Panel title={mine.giver ? 'Use this reference for your tithes and offerings' : 'Get your reference before you give'}>
      {mine.giver ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-headline-md text-on-surface [overflow-wrap:anywhere]">{mine.giver.reference}</p>
            <p className="mt-1 text-body-sm text-on-surface-variant">
              Every time you send a tithe or an offering by bank transfer or standing order, type this as the payment reference. It is how the church knows the gift is yours.
            </p>
          </div>
          <CopyButton value={mine.giver.reference} what="Reference" />
        </div>
      ) : (
        <div className="flex flex-col items-start gap-3">
          <p className="text-body-sm text-on-surface-variant">
            Type it as the payment reference every time you send a tithe or an offering by bank transfer or standing order. It is how the church knows the gift is yours, and can claim Gift Aid on it if you make a declaration.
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

/** HMRC's own notes from its model declaration form, said where the declaration is made and where it is kept. */
const HIGHER_RATE_NOTE =
  'If you pay Income Tax at the higher or additional rate, the extra relief is yours to claim: include your Gift Aid donations on your Self Assessment tax return, or ask HMRC to adjust your tax code.'
const NOTIFY_NOTE = 'Tell the church if you want to cancel this declaration, change your name or home address, or no longer pay enough tax on your income or capital gains.'

function GiftAid({ mine, onChanged }: { mine: Mine; onChanged: () => void }) {
  const { profile } = useAuth()
  const errorText = useErrorText()
  const { ask, dialog } = useConfirmAction()
  const [open, setOpen] = useState(false)
  const [past, setPast] = useState(true)
  const [today] = useState(() => isoDay(new Date()))
  const [a, setA] = useState<AddressParts>({
    title: mine.giver?.title ?? '',
    first: mine.giver?.first_name ?? profile?.first_name ?? '',
    last: mine.giver?.last_name ?? profile?.last_name ?? '',
    house: mine.giver?.house ?? '',
    postcode: mine.giver?.postcode ?? '',
    residence: mine.giver?.residence ?? 'uk',
    address: mine.giver?.address ?? '',
    country: mine.giver?.country ?? '',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const d = mine.declaration
  const nonUk = a.residence !== 'uk'
  // Under a declaration that stands, a new address needs no new one, unless the home has moved into
  // or out of the UK: then the old words no longer say where they live, and a new one is made (0390).
  const moved = !!d && ((mine.giver?.residence ?? 'uk') === 'uk') !== (a.residence === 'uk')
  const agreeing = !d || moved
  const wording = useQuery({
    queryKey: [...GIVING_RECORDS_KEY, 'wording', agreeing && !moved ? past : false, nonUk],
    queryFn: () => fetchWording(moved ? false : past, nonUk),
    enabled: open && agreeing,
  })
  const set = (k: keyof AddressParts) => (e: { target: { value: string } }) => setA({ ...a, [k]: e.target.value })

  const send = () => {
    const problem = addressProblem(a)
    if (problem) return setError(problem)
    setBusy(true)
    setError(null)
    declareMine(a, moved ? false : past)
      .then(() => {
        showToast(!d ? 'Thank you. Your Gift Aid declaration is made.' : moved ? 'Thank you. Your new declaration is made.' : 'Your details are up to date.')
        setOpen(false)
        onChanged()
      })
      .catch((err: unknown) => setError(errorText(err, d ? 'Your details could not be saved.' : 'Your declaration could not be made.')))
      .finally(() => setBusy(false))
  }

  const form = (
    <form
      className="mt-4 flex flex-col gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        send()
      }}
    >
      <p className="text-body-sm text-on-surface-variant">
        Gift Aid is claimed from the tax you pay in the current tax year. HMRC asks for your name as it is on your tax records, and your home address, which is how it knows you
        as a UK taxpayer.
      </p>
      <div className="grid grid-cols-[5rem_1fr] gap-3 sm:max-w-lg">
        <Field label="Title">
          <input className={inputClasses} value={a.title} maxLength={20} onChange={set('title')} placeholder="Mr" autoComplete="honorific-prefix" />
        </Field>
        <Field required label="First name">
          <input className={inputClasses} value={a.first} maxLength={60} onChange={set('first')} autoComplete="given-name" />
        </Field>
      </div>
      <Field required label="Last name" className="sm:max-w-lg">
        <input className={inputClasses} value={a.last} maxLength={60} onChange={set('last')} autoComplete="family-name" />
      </Field>
      <Field
        label="Where your home is"
        className="sm:max-w-lg"
        hint={nonUk ? 'You can still Gift Aid if you pay UK Income Tax or Capital Gains Tax. Your declaration will say you are a non-UK donor.' : undefined}
      >
        <Select
          aria-label="Where your home is"
          value={a.residence}
          onChange={(v) => setA({ ...a, residence: v as Residence })}
          options={RESIDENCES.map((r) => ({ value: r, label: RESIDENCE_LABEL[r] }))}
        />
      </Field>
      {a.residence === 'uk' ? (
        <div className="grid gap-3 sm:max-w-lg sm:grid-cols-2">
          <Field required label="House name or number">
            <input className={inputClasses} value={a.house} maxLength={60} onChange={set('house')} autoComplete="address-line1" />
          </Field>
          <Field required label="Postcode">
            <input className={inputClasses} value={a.postcode} maxLength={10} onChange={set('postcode')} autoComplete="postal-code" autoCapitalize="characters" />
          </Field>
        </div>
      ) : (
        <>
          <Field required label="House name or number" className="sm:max-w-lg">
            <input className={inputClasses} value={a.house} maxLength={60} onChange={set('house')} autoComplete="address-line1" />
          </Field>
          <Field required label="Rest of your address" className="sm:max-w-lg" hint="Street, town or city, and region. HMRC asks for it in full for a home outside the UK.">
            <input className={inputClasses} value={a.address} maxLength={300} onChange={set('address')} autoComplete="street-address" />
          </Field>
          {a.residence === 'abroad' ? (
            <div className="grid gap-3 sm:max-w-lg sm:grid-cols-2">
              <Field label="Postal or ZIP code">
                <input className={inputClasses} value={a.postcode} maxLength={10} onChange={set('postcode')} autoComplete="postal-code" />
              </Field>
              <Field required label="Country">
                <input className={inputClasses} value={a.country} maxLength={60} onChange={set('country')} autoComplete="country-name" />
              </Field>
            </div>
          ) : (
            <p className="text-label-md text-on-surface-variant">No postcode is asked for: HMRC does not take one for the Channel Islands or the Isle of Man.</p>
          )}
        </>
      )}
      {agreeing ? (
        <>
          {moved ? (
            <p className="text-body-sm text-on-surface">
              Your home has moved {a.residence === 'uk' ? 'into' : 'out of'} the UK, so a new declaration is made from today. The one you have still covers what you gave before today.
            </p>
          ) : (
            <SwitchLine checked={past} onChange={setPast} label="Include what I gave in the past four years" />
          )}
          <blockquote className="rounded-[var(--radius-chip)] bg-raised px-4 py-3 text-body-sm text-on-surface">{wording.data ?? '…'}</blockquote>
          <p className="text-label-md text-on-surface-variant">{NOTIFY_NOTE}</p>
          <p className="text-label-md text-on-surface-variant">{HIGHER_RATE_NOTE}</p>
        </>
      ) : (
        <p className="text-body-sm text-on-surface-variant">Your declaration stays as it is: a new name or address needs no new one.</p>
      )}
      {error && (
        <p role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <ActionButton type="submit" disabled={busy || (agreeing && !wording.data)}>
          {busy ? 'Saving…' : !d ? 'I agree: make my declaration' : moved ? 'I agree: make a new one' : 'Save my details'}
        </ActionButton>
        <ActionButton tone="quiet" onClick={() => setOpen(false)} disabled={busy}>
          Not now
        </ActionButton>
      </div>
    </form>
  )

  if (d) {
    const due = checkDue(d, today, CHECK_MONTHS_MEMBER)
    const confirm = () => {
      setBusy(true)
      confirmMine()
        .then(() => {
          showToast('Thank you. Your declaration is confirmed.')
          onChanged()
        })
        .catch((err: unknown) => showToast(errorText(err, 'It could not be confirmed.'), 'error'))
        .finally(() => setBusy(false))
    }
    return (
      <Panel title="Gift Aid">
        <p className="text-body-md text-on-surface">You have a Gift Aid declaration. Thank you: the church can claim 25p from HMRC on every £1 you give.</p>
        <p className="mt-1 text-body-sm text-on-surface-variant">
          Made on {dayWords(d.made_on)}, covering gifts from {dayWords(d.covers_from)}.{d.confirmed_on && ` You last said it was still right on ${dayWords(d.confirmed_on)}.`}
        </p>
        {!inForce(d) && (
          <p className="mt-2 text-body-sm text-on-surface">
            You made it out loud. HMRC counts it once the church has sent you a written record of it, which whoever keeps the giving records will do.
          </p>
        )}
        {/* 0390. HMRC asks a charity to remind donors regularly that they must have paid enough tax. */}
        {due && !open && (
          <div role="group" aria-label="Is your declaration still right?" className="mt-4 flex flex-col items-start gap-3 rounded-[var(--radius-row)] bg-raised px-4 py-3">
            <p className="text-body-sm text-on-surface">
              Is it still right? Each tax year you pay at least as much Income Tax or Capital Gains Tax as the Gift Aid claimed on your gifts, and your name and home address are the
              same.
            </p>
            <div className="flex flex-wrap gap-2">
              <ActionButton size="sm" disabled={busy} onClick={confirm}>
                Yes, still right
              </ActionButton>
              <ActionButton tone="quiet" size="sm" disabled={busy} onClick={() => setOpen(true)}>
                My details have changed
              </ActionButton>
            </div>
          </div>
        )}
        {open ? (
          form
        ) : (
          <>
            <p className="mt-3 text-label-md text-on-surface-variant">{NOTIFY_NOTE}</p>
            <p className="mt-2 text-label-md text-on-surface-variant">{HIGHER_RATE_NOTE}</p>
            <details className="mt-2 text-body-sm text-on-surface-variant">
              <summary className="cursor-pointer">What you agreed to</summary>
              <p className="mt-2">{d.wording}</p>
            </details>
            <div className="mt-4 flex flex-wrap gap-2">
              {!due && (
                <ActionButton tone="quiet" size="sm" disabled={busy} onClick={() => setOpen(true)}>
                  Change my name or address
                </ActionButton>
              )}
              <ActionButton
                tone="danger-quiet"
                size="sm"
                disabled={busy}
                onClick={() =>
                  ask({
                    title: 'Cancel your Gift Aid declaration?',
                    body: cancelVoids(d, today)
                      ? 'It is as if you had never made it: Gift Aid is not claimed on any gift it covers.'
                      : 'Gift Aid is not claimed on what you give from today. What you gave before today still counts.',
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
          </>
        )}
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
        form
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
      <p className="mt-3 text-body-sm text-on-surface-variant">
        This is what the church has recorded so far. Put your giving reference on a bank transfer and it is matched to you. Something missing? Tell the church about it above.
      </p>
    </Panel>
  )
}
