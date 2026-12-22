import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ActionButton, Field, inputClasses } from './Surface'
import { DateField } from './DateTimeFields'
import { Select } from './Select'
import { FormSheet } from './FormSheet'
import { PhoneField } from './PhoneField'
import { MorePhones } from './MorePhones'
import type { PhoneStatus } from '../lib/phone'
import { useSaving } from '../lib/useSaving'
import { parsePounds, poundsText } from '../lib/money'
import {
  GUEST_PASTORS_KEY,
  MONEY_KINDS,
  MONEY_LABEL,
  PLAN_FIELDS,
  fetchServicesAround,
  pastorName,
  saveMoney,
  savePastor,
  savePlan,
  saveTalk,
  saveVisit,
  todayIso,
  visitDays,
  type GuestMoney,
  type GuestPastor,
  type GuestPlan,
  type GuestTalk,
  type GuestVisit,
  type MoneyKind,
} from '../lib/guestPastors'

/** One of two ways to do something, with a line under it saying what it means. */
const choiceRow = 'flex min-h-11 items-start gap-3 rounded-[var(--radius-chip)] bg-raised px-3 py-2.5 text-body-md'

/**
 * A guest pastor, added or changed. Adding somebody whose email or phone
 * is already in the directory opens the one that is there; a name alone
 * asks which it is before making a second.
 */
export function PastorSheet({
  pastor,
  everybody,
  onClose,
  onSaved,
}: {
  pastor: GuestPastor | null
  /** The directory, to name the entries a new one might be. */
  everybody: GuestPastor[]
  onClose: () => void
  /** The entry saved, made or found, and how it was found if it was already there. */
  onSaved: (id: string, found?: 'email' | 'phone') => void
}) {
  const [d, setD] = useState({
    title: pastor?.title ?? '',
    name: pastor?.name ?? '',
    email: pastor?.email ?? '',
    phone: pastor?.phone ?? '',
    more_phones: pastor?.more_phones ?? [],
    home_church: pastor?.home_church ?? '',
    place: pastor?.place ?? '',
    notes: pastor?.notes ?? '',
  })
  const set = (k: keyof typeof d) => (e: { target: { value: string } }) => setD((was) => ({ ...was, [k]: e.target.value }))
  const [phoneStatus, setPhoneStatus] = useState<PhoneStatus>('empty')
  const [startOthers] = useState(() => pastor?.more_phones ?? [])
  const [otherPhoneWrong, setOtherPhoneWrong] = useState(false)
  const [tried, setTried] = useState(false)
  const [asking, setAsking] = useState<string[] | null>(null)
  const { busy, error, setError, run } = useSaving('The pastor could not be saved.')

  const save = (anyway: boolean) => {
    setTried(true)
    if (d.name.trim().length < 2) return setError('A guest pastor needs a name.')
    if (phoneStatus === 'invalid') return setError('That phone number does not look right for the country chosen.')
    if (otherPhoneWrong) return setError('One of the other phone numbers does not look right for its country.')
    let answer: Awaited<ReturnType<typeof savePastor>> | null = null
    void run(
      async () => {
        answer = await savePastor({ id: pastor?.id ?? null, ...d }, anyway)
      },
      () => {
        if (!answer) return
        if ('ask' in answer) return setAsking(answer.ask)
        onSaved(answer.id, answer.found)
      },
    )
  }

  const maybe = (asking ?? []).flatMap((id) => everybody.filter((p) => p.id === id))

  return (
    <FormSheet title={pastor ? pastorName(pastor) : 'Add a guest pastor'} onClose={onClose} onSubmit={() => save(false)} busy={busy} submitLabel={pastor ? 'Save the changes' : 'Add to the directory'} error={error}>
      {maybe.length > 0 && (
        <section aria-label="Already in the directory?" className="flex flex-col gap-3 rounded-[var(--radius-chip)] bg-raised p-4">
          <p className="text-body-md font-semibold text-on-surface">Is this somebody already in the directory?</p>
          <ul className="flex flex-col gap-2">
            {maybe.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0 text-body-sm text-on-surface-variant">
                  <span className="block break-words font-medium text-on-surface">{pastorName(p)}</span>
                  {[p.home_church, p.place].filter(Boolean).join(', ') || 'No home church written down'}
                </span>
                <ActionButton tone="accent-quiet" size="sm" onClick={() => onSaved(p.id)}>
                  Yes, open them
                </ActionButton>
              </li>
            ))}
          </ul>
          <div>
            <ActionButton tone="quiet" size="sm" disabled={busy} onClick={() => save(true)}>
              No, somebody else: add them
            </ActionButton>
          </div>
        </section>
      )}
      <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3">
        <Field label="Title">
          <input className={inputClasses} value={d.title} maxLength={30} onChange={set('title')} placeholder="Pastor" />
        </Field>
        <Field required label="Name">
          <input className={inputClasses} value={d.name} maxLength={120} onChange={set('name')} autoComplete="off" />
        </Field>
      </div>
      <Field label="Email" hint="Where their form link is sent.">
        <input className={inputClasses} type="email" value={d.email} maxLength={254} onChange={set('email')} autoComplete="off" />
      </Field>
      {/* Any country (0367): a guest pastor is as likely from Kochi as from Leicester. Saved with its country code. */}
      <PhoneField value={pastor?.phone ?? ''} onChange={(e164) => setD((was) => ({ ...was, phone: e164 }))} onStatus={setPhoneStatus} showError={tried} normalise label="Phone" autoComplete="off" />
      <MorePhones value={startOthers} onChange={(list) => setD((was) => ({ ...was, more_phones: list }))} onWrong={setOtherPhoneWrong} showErrors={tried} theirs={false} />
      <Field label="Home church or organisation">
        <input className={inputClasses} value={d.home_church} maxLength={160} onChange={set('home_church')} />
      </Field>
      <Field label="Place" hint="The town and country they come from.">
        <input className={inputClasses} value={d.place} maxLength={160} onChange={set('place')} />
      </Field>
      <Field label="Our notes" hint="For whoever keeps the directory. The pastor never sees them.">
        <textarea className={inputClasses} rows={3} value={d.notes} maxLength={4000} onChange={set('notes')} />
      </Field>
    </FormSheet>
  )
}

/** A visit, planned or changed: what for, and its first and last day. */
export function VisitSheet({ pastor, visit, onClose, onSaved }: { pastor: GuestPastor; visit: GuestVisit | null; onClose: () => void; onSaved: (id: string) => void }) {
  const [occasion, setOccasion] = useState(visit?.occasion ?? '')
  const [from, setFrom] = useState(visit?.from_date ?? '')
  const [to, setTo] = useState(visit?.to_date ?? '')
  const [notes, setNotes] = useState(visit?.notes ?? '')
  // Whose the days are to say (0368): ours, typed here; or theirs, on the form we send them.
  const [asking, setAsking] = useState(visit?.days_theirs ?? false)
  // A visit the church has dated cannot go back to asking: a new visit asks.
  const mayAsk = !visit || visit.days_theirs
  const { busy, error, setError, run } = useSaving('The visit could not be saved.')

  const save = () => {
    let id = ''
    if (asking) {
      void run(
        async () => {
          id = await saveVisit({ id: visit?.id ?? null, pastor: pastor.id, occasion, from: null, to: null, notes, ask: true })
        },
        () => onSaved(id),
      )
      return
    }
    if (!from) return setError('Say the first day of the visit.')
    const last = to || from
    if (last < from) return setError('The last day is before the first.')
    void run(
      async () => {
        id = await saveVisit({ id: visit?.id ?? null, pastor: pastor.id, occasion, from, to: last, notes })
      },
      () => onSaved(id),
    )
  }

  return (
    <FormSheet title={visit ? 'The visit' : `A visit by ${pastorName(pastor)}`} onClose={onClose} onSubmit={save} busy={busy} submitLabel={visit ? 'Save the changes' : 'Add the visit'} error={error}>
      {!visit && (
        <p className="text-body-sm text-on-surface-variant">
          A visit that is still to come gets a form link to send them. One that has been can be added too, to keep the record.
        </p>
      )}
      <Field label="What for" hint="Anniversary weekend, a conference, Sunday morning…">
        <input className={inputClasses} value={occasion} maxLength={120} onChange={(e) => setOccasion(e.target.value)} />
      </Field>
      {mayAsk && (
        <div role="radiogroup" aria-label="The days of the visit" className="flex flex-col gap-2">
          <span className="text-body-sm font-medium text-on-surface">The days of the visit</span>
          <label className={choiceRow}>
            <input type="radio" name="visit-days" className="mt-1" checked={!asking} onChange={() => setAsking(false)} />
            <span>
              <span className="block font-medium text-on-surface">We know the days</span>
              <span className="block text-body-sm text-on-surface-variant">Set the first and the last day here.</span>
            </span>
          </label>
          <label className={choiceRow}>
            <input type="radio" name="visit-days" className="mt-1" checked={asking} onChange={() => setAsking(true)} />
            <span>
              <span className="block font-medium text-on-surface">Ask them</span>
              <span className="block text-body-sm text-on-surface-variant">Send them the form. They say when they arrive and leave, and the visit takes those days.</span>
            </span>
          </label>
        </div>
      )}
      {asking && (
        <p className="rounded-[var(--radius-chip)] bg-raised px-4 py-3 text-body-sm text-on-surface">
          {visit?.from_date && visit.to_date
            ? `They gave ${visitDays(visit.from_date, visit.to_date)}. If they change the days on the form, the visit follows. Choose “We know the days” to fix them yourself.`
            : visit
              ? 'They have not given the days yet. Email them the link from this visit’s card, or copy it.'
              : 'Once it is added, open the visit’s card and email them the link, or copy it. The link works for six months.'}
        </p>
      )}
      <div className={asking ? 'hidden' : 'grid gap-3 sm:grid-cols-2'}>
        <Field required label="First day">
          <DateField
            value={from}
            onChange={(next) => {
              setFrom(next)
              if (!to || to < next) setTo(next)
            }}
            aria-label="First day"
          />
        </Field>
        <Field label="Last day">
          <DateField value={to} onChange={setTo} min={from || undefined} aria-label="Last day" />
        </Field>
      </div>
      <Field label="Our notes on this visit" hint="For whoever keeps the directory. The pastor never sees them.">
        <textarea className={inputClasses} rows={4} value={notes} maxLength={4000} onChange={(e) => setNotes(e.target.value)} />
      </Field>
    </FormSheet>
  )
}

/** Taking a line off a visit: at the far end of its sheet's buttons, so it is never the nearest thing to press. */
function RemoveButton({ busy, onRemove }: { busy: boolean; onRemove: () => void }) {
  return (
    <ActionButton tone="ghost" size="sm" className="ml-auto" disabled={busy} onClick={onRemove}>
      Take it off the visit
    </ActionButton>
  )
}

/** A service they spoke at: picked from the calendar round the visit, or written by its day and name. */
export function TalkSheet({ visit, talk, onRemove, onClose, onSaved }: { visit: GuestVisit; talk: GuestTalk | null; onRemove?: () => Promise<unknown>; onClose: () => void; onSaved: () => void }) {
  // A visit with no days yet (0368) has no calendar to look round: today stands in.
  const [around] = useState(() => ({ from: visit.from_date ?? todayIso(), to: visit.to_date ?? todayIso() }))
  const services = useQuery({ queryKey: [...GUEST_PASTORS_KEY, 'services', around.from, around.to], queryFn: () => fetchServicesAround(around.from, around.to) })
  const [service, setService] = useState(talk?.service_id ?? '')
  const [on, setOn] = useState(talk?.on_date ?? around.from)
  const [name, setName] = useState(talk?.service_name ?? '')
  const [topic, setTopic] = useState(talk?.topic ?? '')
  const { busy, error, setError, run } = useSaving('That could not be saved.')
  const listed = services.data ?? []
  const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

  const save = () => {
    if (!service && (!on || !name.trim())) return setError('Say which day and which service.')
    void run(() => saveTalk({ id: talk?.id ?? null, visit: visit.id, service: service || null, on: service ? null : on, name: service ? '' : name, topic }), onSaved)
  }

  return (
    <FormSheet
      title={talk ? 'A service they spoke at' : 'Add a service they spoke at'}
      onClose={onClose}
      onSubmit={save}
      busy={busy}
      submitLabel={talk ? 'Save the changes' : 'Add it'}
      error={error}
      extra={onRemove && <RemoveButton busy={busy} onRemove={() => void run(onRemove, onSaved)} />}
    >
      {listed.length > 0 && (
        <Field label="From the calendar" hint="The services on the days of the visit.">
          <Select
            aria-label="From the calendar"
            value={service}
            onChange={setService}
            options={[{ value: '', label: 'Not on the calendar: write it below' }, ...listed.map((s) => ({ value: s.id, label: `${day(s.date)} · ${s.service_type}` }))]}
          />
        </Field>
      )}
      {!service && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field required label="Day">
            <DateField value={on} onChange={setOn} aria-label="Day" />
          </Field>
          <Field required label="Service">
            <input className={inputClasses} value={name} maxLength={120} onChange={(e) => setName(e.target.value)} placeholder="Sunday Service" />
          </Field>
        </div>
      )}
      <Field label="What they spoke on" hint="The title or the passage, if you want it kept.">
        <input className={inputClasses} value={topic} maxLength={300} onChange={(e) => setTopic(e.target.value)} />
      </Field>
    </FormSheet>
  )
}

/** Money given for a visit that did not go through an expense claim: an honorarium in cash, a hotel on the church's card. */
export function MoneySheet({ visit, money, onRemove, onClose, onSaved }: { visit: GuestVisit; money: GuestMoney | null; onRemove?: () => Promise<unknown>; onClose: () => void; onSaved: () => void }) {
  const [kind, setKind] = useState<MoneyKind>(money?.kind ?? 'honorarium')
  const [amount, setAmount] = useState(poundsText(money?.amount_pence))
  const [paidOn, setPaidOn] = useState(money?.paid_on ?? '')
  const [note, setNote] = useState(money?.note ?? '')
  const { busy, error, setError, run } = useSaving('That could not be saved.')

  const save = () => {
    const pence = parsePounds(amount)
    if (!pence) return setError('Say how much, in pounds and pence.')
    void run(() => saveMoney({ id: money?.id ?? null, visit: visit.id, kind, pence, note, paidOn: paidOn || null }), onSaved)
  }

  return (
    <FormSheet
      title={money ? 'Money for this visit' : 'Add money for this visit'}
      onClose={onClose}
      onSubmit={save}
      busy={busy}
      submitLabel={money ? 'Save the changes' : 'Add it'}
      error={error}
      extra={onRemove && <RemoveButton busy={busy} onRemove={() => void run(onRemove, onSaved)} />}
    >
      <p className="text-body-sm text-on-surface-variant">For what did not go through an expense claim. Claims raised for them on the guest list show on the visit by themselves.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="What it was">
          <Select aria-label="What it was" value={kind} onChange={(k) => setKind(k as MoneyKind)} options={MONEY_KINDS.map((k) => ({ value: k, label: MONEY_LABEL[k] }))} />
        </Field>
        <Field required label="Amount (£)">
          <input className={inputClasses} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="150.00" />
        </Field>
      </div>
      <Field label="Paid on">
        <DateField value={paidOn} onChange={setPaidOn} max={todayIso()} clearable aria-label="Paid on" />
      </Field>
      <Field label="Note">
        <input className={inputClasses} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder="In cash, by the treasurer" />
      </Field>
    </FormSheet>
  )
}

/**
 * What the church has arranged for a visit (0384): where they stay, who to
 * call, travel and pickup, meals, anything else planned, and a note. The
 * pastor sees it on their link, under the services they speak at. Every
 * part is optional; a part left empty is not shown to them.
 */
export function PlanSheet({ pastor, visit, onClose, onSaved }: { pastor: GuestPastor; visit: GuestVisit; onClose: () => void; onSaved: () => void }) {
  const [plan, setPlan] = useState<GuestPlan>(visit.plan ?? {})
  const { busy, error, run } = useSaving('That could not be saved.')
  return (
    <FormSheet title="What you have arranged" onClose={onClose} onSubmit={() => void run(() => savePlan(visit.id, plan), onSaved)} busy={busy} submitLabel="Save" error={error}>
      <p className="text-body-sm text-on-surface-variant">
        {pastorName(pastor)} sees this on their link, with the services they speak at. Fill in what you have; leave the rest empty. Your own notes on the visit stay yours.
      </p>
      {PLAN_FIELDS.map((f) => (
        <Field key={f.key} label={f.label}>
          {f.lines ? (
            <textarea
              className={`${inputClasses} min-h-20 py-2.5`}
              value={plan[f.key] ?? ''}
              maxLength={f.max}
              placeholder={f.hint}
              aria-label={f.label}
              onChange={(e) => setPlan((was) => ({ ...was, [f.key]: e.target.value }))}
            />
          ) : (
            <input
              className={inputClasses}
              value={plan[f.key] ?? ''}
              maxLength={f.max}
              placeholder={f.hint}
              aria-label={f.label}
              inputMode={f.key === 'contact_phone' ? 'tel' : undefined}
              onChange={(e) => setPlan((was) => ({ ...was, [f.key]: e.target.value }))}
            />
          )}
        </Field>
      ))}
    </FormSheet>
  )
}

