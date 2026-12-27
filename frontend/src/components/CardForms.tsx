import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { DateField, TimeField } from './DateTimeFields'
import { FormSheet } from './FormSheet'
import { PersonPicker } from './PersonPicker'
import { PutRight, Reason } from './PutRight'
import { Select } from './Select'
import { ActionButton, Field, FieldGroup, inputClasses } from './Surface'
import { useAppSettings } from '../lib/appSettings'
import { churchToday } from '../lib/callSlots'
import { CHURCH_CARD_KEY, cardTime, correctCard, fetchCardPeople, inSafeWords, rememberHolder, saveCard, type ChurchCard } from '../lib/churchCard'
import { churchInstant } from '../lib/clockIn'
import { usePutRight, type Fault } from '../lib/usePutRight'
import { useNow } from '../lib/useNow'
import { useSaving } from '../lib/useSaving'

const SAFE = 'safe'

/** The safe, or somebody on the card list. */
function useHolders(safeName: string) {
  const people = useQuery({ queryKey: [...CHURCH_CARD_KEY, 'people'], queryFn: fetchCardPeople })
  return [{ value: SAFE, label: inSafeWords(safeName) }, ...(people.data ?? []).map((p) => ({ value: p.id, label: p.name }))]
}

/** A day and a time on the church's clock, as one moment; null until both are given. */
function moment(day: string, time: string, timeZone: string): Date | null {
  return day && time ? churchInstant(day, time, timeZone) : null
}

/** A new card, with who has it now as the first line of its record; or a card's details (0447). */
export function CardForm({ card, onClose, onSaved }: { card: ChurchCard | null; onClose: () => void; onSaved: (said: string) => void }) {
  const timeZone = useAppSettings().timezone
  const [name, setName] = useState(card?.name ?? 'Church card')
  const [lastFour, setLastFour] = useState(card?.last_four ?? '')
  const [nameOnCard, setNameOnCard] = useState(card?.name_on_card ?? '')
  const [safeName, setSafeName] = useState(card?.safe_name ?? 'The office safe')
  const [who, setWho] = useState('')
  const [day, setDay] = useState('')
  const [time, setTime] = useState('')
  const today = churchToday(new Date(useNow()), timeZone)
  const holders = useHolders(safeName.trim() || 'The office safe')
  const saving = useSaving('The card could not be saved. Try again.')
  const since = moment(day, time, timeZone)

  const faults: Fault<'name' | 'four' | 'who' | 'since'>[] = []
  if (!name.trim()) faults.push({ spot: 'name', text: 'Give the card a name.' })
  if (!/^\d{4}$/.test(lastFour)) faults.push({ spot: 'four', text: 'Give the last four digits, and no more.' })
  if (!card && !who) faults.push({ spot: 'who', text: 'Say who has it now.' })
  if (!card && !!day !== !!time) faults.push({ spot: 'since', text: 'Give both the day and the time, or neither.' })
  // The clock as it is when the button is pressed is the database's to check; this is the day.
  if (!card && day > today) faults.push({ spot: 'since', text: 'That day is still to come.' })
  const form = usePutRight(faults)

  return (
    <FormSheet
      title={card ? `Change ${card.name}` : 'Add a card'}
      submitLabel={card ? 'Save' : 'Add the card'}
      busy={saving.busy}
      error={saving.error}
      onClose={onClose}
      onSubmit={() => {
        if (!form.check()) return
        void saving.run(
          () => saveCard(card?.id ?? null, { name, lastFour, nameOnCard, safeName, inSafe: who === SAFE, holder: who === SAFE || !who ? null : who, since }),
          () => onSaved(card ? 'Card saved' : 'Card added'),
        )
      }}
    >
      <div ref={form.at('name')}>
        <Field label="What you call it" required>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} {...form.marked('name')} className={inputClasses} />
        </Field>
        <Reason id={form.reasonId('name')} text={form.of('name')} className="mt-1.5" />
      </div>
      <div ref={form.at('four')}>
        <Field label="Last four digits" required hint="Never the whole number: the app has no use for it.">
          <input value={lastFour} onChange={(e) => setLastFour(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" autoComplete="off" {...form.marked('four')} className={inputClasses} />
        </Field>
        <Reason id={form.reasonId('four')} text={form.of('four')} className="mt-1.5" />
      </div>
      <Field label="Name on the card">
        <input value={nameOnCard} onChange={(e) => setNameOnCard(e.target.value)} maxLength={80} autoComplete="off" className={inputClasses} />
      </Field>
      <Field label="Where it is kept when nobody has it">
        <input value={safeName} onChange={(e) => setSafeName(e.target.value)} maxLength={60} className={inputClasses} />
      </Field>
      {!card && (
        <>
          <div ref={form.at('who')}>
            <FieldGroup label="Who has it now" required>
              <Select value={who} onChange={setWho} options={holders} placeholder="Choose" aria-label="Who has it now" {...form.marked('who')} />
            </FieldGroup>
            <Reason id={form.reasonId('who')} text={form.of('who')} className="mt-1.5" />
            <p className="mt-1.5 text-label-md text-on-surface-variant">Somebody missing? Add them under “Who can use the card” first.</p>
          </div>
          <div ref={form.at('since')}>
            <FieldGroup label="Since when, if you know">
              <div className="grid grid-cols-2 gap-2">
                <DateField value={day} onChange={setDay} max={today} clearable placeholder="Date" aria-label="Since what day" />
                <TimeField value={time} onChange={setTime} clearable placeholder="Time" aria-label="Since what time" />
              </div>
            </FieldGroup>
            <Reason id={form.reasonId('since')} text={form.of('since')} className="mt-1.5" />
          </div>
        </>
      )}
      <PutRight title={card ? 'Before it can be saved:' : 'Before the card can be added:'} faults={form.faults} onGo={form.goTo} />
    </FormSheet>
  )
}

/** The tracker is wrong: say who has the card, and why (0447). */
export function CardCorrectForm({ card, onClose, onSaved }: { card: ChurchCard; onClose: () => void; onSaved: (said: string) => void }) {
  const [who, setWho] = useState('')
  const [why, setWhy] = useState('')
  const holders = useHolders(card.safe_name).filter((h) => h.value !== (card.in_safe ? SAFE : card.holder_id))
  const saving = useSaving('It could not be put right. Try again.')
  const faults: Fault<'who' | 'why'>[] = []
  if (!who) faults.push({ spot: 'who', text: 'Say who has it.' })
  if (!why.trim()) faults.push({ spot: 'why', text: 'Say why it is being put right.' })
  const form = usePutRight(faults)

  return (
    <FormSheet
      title="Put it right"
      submitLabel="Put it right"
      busy={saving.busy}
      error={saving.error}
      onClose={onClose}
      onSubmit={() => {
        if (form.check()) void saving.run(() => correctCard(card.id, who === SAFE, who === SAFE ? null : who, why.trim()), () => onSaved('Put right'))
      }}
    >
      <p className="text-body-sm text-on-surface-variant">
        The tracker says {card.in_safe ? `the card is ${inSafeWords(card.holder_name).replace(/^In/, 'in')}` : `${card.holder_name} has it`}. This adds a line that says otherwise. Nothing is taken out, and both people are told.
      </p>
      <div ref={form.at('who')}>
        <FieldGroup label="Who really has it" required>
          <Select value={who} onChange={setWho} options={holders} placeholder="Choose" aria-label="Who really has it" {...form.marked('who')} />
        </FieldGroup>
        <Reason id={form.reasonId('who')} text={form.of('who')} className="mt-1.5" />
      </div>
      <div ref={form.at('why')}>
        <Field label="Why" required>
          <textarea value={why} onChange={(e) => setWhy(e.target.value)} rows={3} maxLength={500} {...form.marked('why')} className={inputClasses} />
        </Field>
        <Reason id={form.reasonId('why')} text={form.of('why')} className="mt-1.5" />
      </div>
      <PutRight title="Before it can be put right:" faults={form.faults} onGo={form.goTo} />
    </FormSheet>
  )
}

/** Somebody who had the card before the app kept count (0447), marked as written from memory. */
export function CardRememberForm({ card, onClose, onSaved }: { card: ChurchCard; onClose: () => void; onSaved: (said: string) => void }) {
  const timeZone = useAppSettings().timezone
  const [who, setWho] = useState<{ inSafe: boolean; id: string | null; name: string } | null>(null)
  const [day, setDay] = useState('')
  const [time, setTime] = useState('')
  const [note, setNote] = useState('')
  const at = moment(day, time || '12:00', timeZone)
  const saving = useSaving('It could not be added. Try again.')
  const faults: Fault<'who' | 'when'>[] = []
  if (!who) faults.push({ spot: 'who', text: 'Say who had it.' })
  if (!at) faults.push({ spot: 'when', text: 'Say from what day.' })
  else if (at.getTime() >= Date.parse(card.held_since)) faults.push({ spot: 'when', text: `Choose a time before ${cardTime(card.held_since, timeZone)}, when it came to ${card.holder_name}.` })
  const form = usePutRight(faults)

  return (
    <FormSheet
      title="Add an earlier handover"
      submitLabel="Add it"
      busy={saving.busy}
      error={saving.error}
      onClose={onClose}
      onSubmit={() => {
        if (form.check() && who && at) void saving.run(() => rememberHolder(card.id, at, who, note), () => onSaved('Added to the record'))
      }}
    >
      <p className="text-body-sm text-on-surface-variant">For who had the card before it was tracked here. The record says it was written in from memory.</p>
      <div ref={form.at('who')}>
        <FieldGroup label="Who had it" required>
          {who ? (
            <div className="flex items-center justify-between gap-3 rounded-[var(--radius-row)] bg-raised px-4 py-3">
              <span className="min-w-0 break-words text-body-md text-on-surface">{who.name}</span>
              <ActionButton size="sm" tone="quiet" onClick={() => setWho(null)}>
                Change
              </ActionButton>
            </div>
          ) : (
            <>
              <PersonPicker label="Who had it" onPick={(p) => setWho({ inSafe: false, id: p.id, name: `${p.first_name} ${p.last_name}` })} onWriteIn={(name) => setWho({ inSafe: false, id: null, name })} />
              <ActionButton size="sm" tone="quiet" className="self-start" onClick={() => setWho({ inSafe: true, id: null, name: card.safe_name })}>
                It was in the safe
              </ActionButton>
            </>
          )}
        </FieldGroup>
        <Reason id={form.reasonId('who')} text={form.of('who')} className="mt-1.5" />
      </div>
      <div ref={form.at('when')}>
        <FieldGroup label="From when (the time only if you know it)" required>
          <div className="grid grid-cols-2 gap-2">
            <DateField value={day} onChange={setDay} max={churchToday(new Date(card.held_since), timeZone)} placeholder="Date" aria-label="From what day" {...form.marked('when')} />
            <TimeField value={time} onChange={setTime} clearable placeholder="Time" aria-label="From what time" />
          </div>
        </FieldGroup>
        <Reason id={form.reasonId('when')} text={form.of('when')} className="mt-1.5" />
      </div>
      <Field label="Note">
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} className={inputClasses} />
      </Field>
      <PutRight title="Before it can be added:" faults={form.faults} onGo={form.goTo} />
    </FormSheet>
  )
}
