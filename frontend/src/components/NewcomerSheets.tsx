import { type FormEvent, type ReactNode, useState } from 'react'
import { DateField } from './DateTimeFields'
import { FileButton } from './FileButton'
import { NewcomerPhones } from './NewcomerPhones'
import { NewcomerQuestions } from './NewcomerQuestions'
import { PutRight, Reason, Refused } from './PutRight'
import { Select } from './Select'
import { ActionButton, Field, FieldGroup, Overlay, inputClasses } from './Surface'
import { YesNoSwitch } from './YesNoSwitch'
import { todayIso } from '../lib/monthGrid'
import {
  BLANK_ANSWERS,
  FRIEND,
  MOST,
  OTHER,
  answerFaults,
  answersOf,
  consentWord,
  fullName,
  heardChoices,
  heardLabel,
  importNewcomers,
  planImport,
  readImportFile,
  saveNewcomer,
  type AnswerSpot,
  type ImportPlan,
  type Newcomer,
  type NewcomerAnswers,
  type PhoneStates,
} from '../lib/newcomers'
import { READER_LOCALE } from '../lib/readerLocale'
import { showToast } from '../lib/toast'
import { useErrorText } from '../lib/useErrorText'
import { usePutRight, type Fault } from '../lib/usePutRight'

const SHEET =
  'flex max-h-[92dvh] w-full flex-col rounded-t-[var(--radius-card)] bg-surface-lowest p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)] sm:max-w-lg sm:rounded-[var(--radius-card)]'

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <Overlay label={title} align="sheet" onDismiss={onClose}>
      <div className={SHEET}>
        <h2 className="text-headline-md text-on-surface">{title}</h2>
        {children}
      </div>
    </Overlay>
  )
}

/**
 * Somebody typed onto the list by hand, or one already there put right (0460), for whoever keeps it. What they said
 * about photographs is theirs: it is shown and never changed from here.
 */
export function NewcomerSheet({ person, choices, onClose, onSaved }: { person: Newcomer | null; choices: readonly string[]; onClose: () => void; onSaved: () => Promise<unknown> }) {
  const errorText = useErrorText()
  const [a, setA] = useState<NewcomerAnswers>(() => (person ? answersOf(person) : { ...BLANK_ANSWERS, registered_on: todayIso() }))
  const [busy, setBusy] = useState(false)
  const [refused, setRefused] = useState<string | null>(null)
  const set = (patch: Partial<NewcomerAnswers>) => setA((was) => ({ ...was, ...patch }))
  const [phones, setPhones] = useState<PhoneStates>({ phone: 'empty', phone_2: 'empty' })
  const faults: Fault<AnswerSpot>[] = answerFaults(a, 'their', phones)
  if (!a.registered_on) faults.push({ spot: 'registered_on', text: 'Give the day they registered.' })
  const form = usePutRight(faults)
  // Whatever they have, even where the form no longer offers it.
  const offered = heardChoices(choices)
  const options = [{ value: '', label: 'Not said' }, ...[...offered, ...(a.heard_from && !offered.includes(a.heard_from) ? [a.heard_from] : [])].map((c) => ({ value: c, label: heardLabel(c) }))]

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (busy || !form.check()) return
    setBusy(true)
    setRefused(null)
    try {
      await saveNewcomer(person?.id ?? null, a)
      await onSaved()
      showToast(person ? 'Changes saved' : `${a.first_name.trim()} is on the list`)
      onClose()
    } catch (err) {
      setRefused(errorText(err, 'That was not saved. Try again.'))
      setBusy(false)
    }
  }

  return (
    <Sheet title={person ? `Change ${fullName(person)}` : 'Add somebody'} onClose={onClose}>
      <form noValidate onSubmit={(e) => void save(e)} className="mt-4 flex min-h-0 flex-1 flex-col">
        <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-1 pb-1">
          <div className="grid gap-4 sm:grid-cols-2">
            <div ref={form.at('first_name')} className="flex flex-col gap-2">
              <Field required label="First name">
                <input value={a.first_name} maxLength={MOST.first_name} onChange={(e) => set({ first_name: e.target.value })} className={`${inputClasses} ${form.of('first_name') ? 'field-error' : ''}`} {...form.marked('first_name')} />
              </Field>
              <Reason id={form.reasonId('first_name')} text={form.of('first_name')} />
            </div>
            <Field label="Last name">
              <input value={a.last_name} maxLength={MOST.last_name} onChange={(e) => set({ last_name: e.target.value })} className={inputClasses} />
            </Field>
          </div>
          <NewcomerPhones
            first={person?.phone ?? ''}
            second={person?.phone_2 ?? ''}
            whose="their"
            showErrors={form.tried}
            missing={form.of('phone')}
            missingId={form.reasonId('phone')}
            at={{ phone: form.at('phone'), phone_2: form.at('phone_2') }}
            onChange={set}
            onStates={setPhones}
          />
          <div ref={form.at('email')} className="flex flex-col gap-2">
            <Field label="Email address">
              <input type="email" value={a.email} maxLength={MOST.email} onChange={(e) => set({ email: e.target.value })} className={`${inputClasses} ${form.of('email') ? 'field-error' : ''}`} {...form.marked('email')} />
            </Field>
            <Reason id={form.reasonId('email')} text={form.of('email')} />
          </div>
          <div ref={form.at('registered_on')} className="flex flex-col gap-2">
            <FieldGroup required label="Day they registered">
              <DateField value={a.registered_on ?? ''} onChange={(registered_on) => set({ registered_on })} label="Day they registered" max={todayIso()} {...form.marked('registered_on')} />
            </FieldGroup>
            <Reason id={form.reasonId('registered_on')} text={form.of('registered_on')} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="How they heard about us">
              <Select value={a.heard_from} onChange={(heard_from) => set({ heard_from })} options={options} placeholder="Not said" />
            </Field>
            {a.heard_from === FRIEND && (
              <Field label="Who invited them">
                <input value={a.referrer} maxLength={MOST.referrer} onChange={(e) => set({ referrer: e.target.value })} className={inputClasses} />
              </Field>
            )}
            {a.heard_from === OTHER && (
              <Field label="How that was">
                <input value={a.other_details} maxLength={MOST.other_details} onChange={(e) => set({ other_details: e.target.value })} className={inputClasses} />
              </Field>
            )}
          </div>
          <Field label="Where they come from">
            <input value={a.location} maxLength={MOST.location} onChange={(e) => set({ location: e.target.value })} className={inputClasses} />
          </Field>
          <FieldGroup label="A member of another church">
            <YesNoSwitch label="A member of another church" value={a.other_church} onChange={(other_church) => set({ other_church })} />
          </FieldGroup>
          <NewcomerQuestions a={a} whose="their" onChange={set} />
          <Field label="Prayer request">
            <textarea value={a.prayer_request} maxLength={MOST.prayer_request} rows={3} onChange={(e) => set({ prayer_request: e.target.value })} className={`${inputClasses} min-h-20 py-2.5`} />
          </Field>
          <p className="text-body-sm text-on-surface-variant">
            Photo consent: <span className="font-medium text-on-surface">{consentWord(person ? person.photo_consent : null)}</span>.{' '}
            {person ? 'It is theirs to give, on the form, and cannot be changed here.' : 'Only they can give it, on the form.'}
          </p>
          <PutRight title="Before this is saved:" faults={form.faults} onGo={form.goTo} />
          <Refused text={refused} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <ActionButton type="submit" disabled={busy}>
            {busy ? 'Saving…' : person ? 'Save changes' : 'Add to the list'}
          </ActionButton>
          <ActionButton tone="quiet" disabled={busy} onClick={onClose}>
            Cancel
          </ActionButton>
        </div>
      </form>
    </Sheet>
  )
}

/** The most a file may be: the church's whole list so far is a twentieth of this. */
const MOST_BYTES = 5 * 1024 * 1024
const MOST_PEOPLE = 20000
const day = (iso: string) => (iso ? new Date(`${iso}T12:00:00`).toLocaleDateString(READER_LOCALE, { day: 'numeric', month: 'short', year: 'numeric' }) : 'today')
const people = (n: number) => `${n.toLocaleString()} ${n === 1 ? 'person' : 'people'}`

/**
 * A file of newcomers brought onto the list (0460): a CSV or a spreadsheet, such as the church's old site gave. It
 * says what it found before anything is kept, and somebody already on the list is left as they are, so the same file
 * twice adds nobody.
 */
export function NewcomerImportSheet({ onList, known, onClose, onDone }: { onList: readonly Newcomer[]; known: readonly string[]; onClose: () => void; onDone: () => Promise<unknown> }) {
  const errorText = useErrorText()
  const [file, setFile] = useState<string | null>(null)
  const [plan, setPlan] = useState<ImportPlan | null>(null)
  const [busy, setBusy] = useState(false)
  const [refused, setRefused] = useState<string | null>(null)

  const read = async (chosen: File | null) => {
    setPlan(null)
    setRefused(null)
    setFile(chosen?.name ?? null)
    if (!chosen) return
    if (chosen.size > MOST_BYTES) return setRefused('That file is over 5 MB. Split it into smaller files and bring them in one at a time.')
    setBusy(true)
    try {
      const found = planImport(await readImportFile(chosen), onList, known)
      if (!found.found.includes('first_name') || !found.found.includes('phone')) setRefused('This file has no First Name and Phone columns. Its first row should name its columns.')
      else if (found.rows.length > MOST_PEOPLE) setRefused('That is more than 20,000 people. Split it into smaller files and bring them in one at a time.')
      else setPlan(found)
    } catch {
      setRefused('That file could not be read. Save it as CSV or as Excel (.xlsx) and choose it again.')
    } finally {
      setBusy(false)
    }
  }

  const fresh = plan ? plan.rows.length - plan.already : 0
  const bring = async () => {
    if (!plan || busy) return
    setBusy(true)
    setRefused(null)
    try {
      const got = await importNewcomers(plan.rows)
      await onDone()
      showToast(got.added ? `${people(got.added)} added to the list${got.already ? `. ${got.already.toLocaleString()} were on it already.` : ''}` : 'Nobody was added: everybody in the file is on the list already.')
      onClose()
    } catch (err) {
      setRefused(errorText(err, 'The file was not brought in. Try again.'))
      setBusy(false)
    }
  }

  return (
    <Sheet title="Import newcomers" onClose={onClose}>
      <div className="mt-2 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto">
        <p className="text-body-sm text-on-surface-variant">
          Choose a CSV or Excel file. Its first row names its columns: First Name and Phone are needed. It also takes Date Of Registration, Last Name, Email, Heard From, Referrer, Other
          Details, Location, Member Of Another Church and Prayer Request.
        </p>
        <FileButton accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" label="Choose a file" chosen={file} disabled={busy} onFile={(f) => void read(f)} />
        {plan && (
          <div role="status" className="flex flex-col gap-3 rounded-[var(--radius-row)] bg-raised p-4 text-body-sm text-on-surface">
            <p className="text-body-md font-semibold">{fresh ? `${people(fresh)} to add` : 'Nobody to add'}</p>
            <ul className="flex flex-col gap-1 text-on-surface-variant">
              {plan.already > 0 && <li>{plan.already.toLocaleString()} already on the list: left as they are.</li>}
              {plan.repeated > 0 && <li>{plan.repeated.toLocaleString()} in the file twice: taken once.</li>}
              {plan.unreadable > 0 && <li>{plan.unreadable.toLocaleString()} with no first name or no phone number: not taken.</li>}
              {!plan.found.includes('registered_on') && <li>The file has no date column: everybody is given today.</li>}
            </ul>
            {plan.rows.length > 0 && (
              <div>
                <p className="text-label-md text-on-surface-variant">The first of them, as they were read:</p>
                <ul className="mt-1 flex flex-col gap-0.5">
                  {plan.rows.slice(0, 3).map((r, i) => (
                    <li key={i} className="[overflow-wrap:anywhere]">
                      <span className="font-medium">{[r.first_name, r.last_name].filter(Boolean).join(' ')}</span> · {r.phone} · {day(r.registered_on)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-on-surface-variant">Whoever is brought in from a file shows Photo consent as Not recorded.</p>
          </div>
        )}
        <Refused text={refused} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {plan && fresh > 0 && (
          <ActionButton disabled={busy} onClick={() => void bring()}>
            {busy ? 'Bringing them in…' : `Import ${people(fresh)}`}
          </ActionButton>
        )}
        <ActionButton tone="quiet" disabled={busy} onClick={onClose}>
          {plan && fresh === 0 ? 'Close' : 'Cancel'}
        </ActionButton>
      </div>
    </Sheet>
  )
}
