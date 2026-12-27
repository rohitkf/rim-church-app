import { useId, useRef, useState } from 'react'
import { ActionButton, Field, Overlay, SegmentedControl, inputClasses } from './Surface'
import { DateField, TimeField } from './DateTimeFields'
import { Switch } from './SettingRows'
import { Select } from './Select'
import { useConfirmAction } from './ConfirmAction'
import {
  DIARY_KINDS,
  DIARY_REPEATS,
  KIND_LABEL,
  changeRepeat,
  dayStart,
  deleteDiaryEntry,
  draftOf,
  draftOn,
  draftTimes,
  firstDayOf,
  repeatLabel,
  restoreRepeat,
  saveDiaryEntry,
  type DiaryDraft,
  type PastorDiaryEntry,
  type RepeatScope,
} from '../lib/pastorDiary'
import { useErrorText } from '../lib/useErrorText'
import { daysWords, useBinDays } from '../lib/recycleBin'
import { READER_LOCALE } from '../lib/readerLocale'

type Spot = 'title' | 'date' | 'times' | 'repeat'

/** What each kind means, under the choice: so "Free" is not mistaken for "nothing on". */
const KIND_MEANS: Record<(typeof DIARY_KINDS)[number], string> = {
  available: 'Free to meet: people can ask for a time in it.',
  unavailable: 'Not to be disturbed: nobody can ask for a time in it.',
  appointment: 'Something on: a visit, a meeting.',
}

const longDay = (iso: string) => dayStart(iso).toLocaleDateString(READER_LOCALE, { weekday: 'long', day: 'numeric', month: 'long' })

/**
 * Adding to the diary, or changing what is there (0362): a sheet over the
 * week, already filled in with the time dragged or the day pressed. What it
 * is first — Free, Unavailable or an Appointment — then when, how it
 * repeats, and where. Every problem said at once (AGENTS §5).
 *
 * One of a repeat (0375) asks which ones first, as the Church Calendar
 * does: only this one, this one and every one after it, or every one of
 * them. Save and Delete both do what was chosen there.
 */
export function DiaryEntrySheet({
  draft,
  editing,
  day = null,
  keeper,
  onDone,
  onClose,
  onDeleted,
  bookedBy,
}: {
  /** Where a new one starts: the time dragged, or the day pressed. */
  draft: DiaryDraft
  editing: PastorDiaryEntry | null
  /** Which day of a repeating entry was pressed (0375): what "only this one" means. */
  day?: string | null
  /** Whose diary it goes in: the keeper's own, or theirs by whoever opens it (0356). */
  keeper: string
  /** Saved, or part of a repeat taken out: what to say, and how to undo it when it can be. */
  onDone: (said: string, undo?: () => Promise<void>) => Promise<void>
  onClose: () => void
  /** Deleted (0359): the page says so, with Undo. */
  onDeleted: (id: string) => Promise<void>
  /** A meeting somebody booked (0362): who, so deleting it says it cancels their meeting. */
  bookedBy?: string | null
}) {
  const binDays = useBinDays()
  const errorText = useErrorText()
  const ids = useId()
  const { ask, dialog } = useConfirmAction()
  // One of a repeat: which ones the change is for. It starts at the one pressed, as the Church Calendar does.
  const one = editing && editing.repeat_weekly_until && day ? { entry: editing, day, first: day === firstDayOf(editing) } : null
  const [scope, setScope] = useState<RepeatScope>('one')
  const [d, setD] = useState<DiaryDraft>(() => (editing ? (one ? draftOn(editing, one.day) : draftOf(editing)) : draft))
  // Every one of them is the entry from its first day; the other two are from the day pressed. What was typed stays.
  const pickScope = (to: RepeatScope) => {
    if (!one) return
    const days = to === 'all' ? draftOf(one.entry) : draftOn(one.entry, one.day)
    setScope(to)
    setD((now) => ({ ...now, date: days.date, endDate: days.endDate }))
  }
  const single = !!one && scope === 'one'
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const spots = useRef<Partial<Record<Spot, HTMLDivElement | null>>>({})
  const set = <K extends keyof DiaryDraft>(k: K, v: DiaryDraft[K]) => setD((now) => ({ ...now, [k]: v }))

  const problems: { spot: Spot; text: string }[] = []
  if (d.kind === 'appointment' && !d.title.trim()) problems.push({ spot: 'title', text: 'Say what the appointment is.' })
  if (!d.date) problems.push({ spot: 'date', text: 'Choose the day.' })
  else if (!draftTimes(d)) problems.push({ spot: 'times', text: d.allDay ? 'The last day cannot be before the first.' : 'The end has to be after the start.' })
  if (!single && d.repeat !== 'none' && !d.repeatForever && (!d.repeatUntil || d.repeatUntil < d.date)) problems.push({ spot: 'repeat', text: 'Choose the last day it repeats, after the first.' })

  const of = (spot: Spot) => (tried ? (problems.find((p) => p.spot === spot) ?? null) : null)
  const errorId = (spot: Spot) => `${ids}-${spot}-error`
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

  const save = async () => {
    setTried(true)
    if (problems.length > 0) {
      goTo(problems[0].spot)
      return
    }
    setBusy(true)
    setError(null)
    try {
      // From its first day on is the whole entry, so that is written as the entry itself.
      if (one && (scope === 'one' || (scope === 'following' && !one.first))) await changeRepeat(one.entry, one.day, scope, d)
      else await saveDiaryEntry(d, editing?.id, keeper)
      await onDone(editing ? 'Changed' : `${KIND_LABEL[d.kind] === 'Free' ? 'Free time' : KIND_LABEL[d.kind]} added`)
    } catch (err) {
      setError(errorText(err, 'It could not be saved.'))
      setBusy(false)
    }
  }

  const title = editing ? `Change ${editing.title}` : 'Add to the diary'

  return (
    <Overlay label={title} align="sheet" onDismiss={onClose}>
      <form
        className="flex max-h-[92dvh] w-full flex-col rounded-t-[var(--radius-card)] bg-surface-lowest shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)] sm:max-w-lg sm:rounded-[var(--radius-card)]"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
      >
        <h2 className="px-6 pt-6 text-headline-md">{title}</h2>
        <div className="mt-4 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 pb-2">
          {one && (
            <div className="flex flex-col gap-1.5">
              <span className="text-label-md text-on-surface-variant">It repeats. Which ones?</span>
              <div role="radiogroup" aria-label="Which ones" className="flex flex-col gap-1.5 text-body-sm text-on-surface">
                {(
                  [
                    ['one', `Only this one (${longDay(one.day)})`],
                    ['following', 'This one and every one after it'],
                    // From the first one, "every one after it" is already all of them.
                    ...(one.first ? [] : ([['all', 'Every one of them']] as const)),
                  ] as const
                ).map(([value, label]) => (
                  <label key={value} className="flex min-h-9 items-center gap-2">
                    <input type="radio" name={`${ids}-scope`} checked={scope === value} onChange={() => pickScope(value)} className="accent-[var(--color-primary)]" />
                    {label}
                  </label>
                ))}
              </div>
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <SegmentedControl label="What it is" value={d.kind} onChange={(k) => set('kind', k)} options={DIARY_KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))} />
            <p className="text-body-sm text-on-surface-variant">{KIND_MEANS[d.kind]}</p>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-body-md text-on-surface">All day</span>
            <Switch checked={d.allDay} onChange={(on) => set('allDay', on)} label="All day" />
          </div>
          {/* Two days sit side by side; a day and its two times do not: beside the day, "07:00 AM" was cut short. */}
          <div className={`grid gap-4 ${d.allDay ? 'sm:grid-cols-2' : ''}`}>
            <div ref={at('date')} className="flex flex-col gap-2">
              <Field required label={d.allDay ? 'From' : 'Day'}>
                <DateField
                  value={d.date}
                  onChange={(v) => setD((now) => ({ ...now, date: v, endDate: now.endDate < v ? v : now.endDate }))}
                  clearable={false}
                  aria-label={d.allDay ? 'From' : 'Day'}
                />
              </Field>
              {under('date')}
            </div>
            {d.allDay ? (
              <div ref={at('times')} className="flex flex-col gap-2">
                <Field required label="To">
                  <DateField value={d.endDate} onChange={(v) => set('endDate', v)} clearable={false} aria-label="To" />
                </Field>
                {under('times')}
              </div>
            ) : (
              <div ref={at('times')} className="flex flex-col gap-2">
                <div className="grid grid-cols-2 gap-2">
                  <Field required label="Starts">
                    <TimeField value={d.startTime} onChange={(v) => set('startTime', v)} aria-label="Starts" />
                  </Field>
                  <Field required label="Ends">
                    <TimeField value={d.endTime} onChange={(v) => set('endTime', v)} aria-label="Ends" />
                  </Field>
                </div>
                {under('times')}
              </div>
            )}
          </div>
          {single ? (
            <p className="text-body-sm text-on-surface-variant">Only this day changes. The others stay as they are.</p>
          ) : (
          <div ref={at('repeat')} className="grid gap-4 sm:grid-cols-2">
            <Field label="Repeats">
              <Select
                value={d.repeat}
                onChange={(v) => set('repeat', v as DiaryDraft['repeat'])}
                options={DIARY_REPEATS.map((r) => ({ value: r, label: repeatLabel(r, d.date) }))}
                aria-label="Repeats"
              />
            </Field>
            {d.repeat !== 'none' && (
              <Field label="Stops repeating">
                <Select
                  value={d.repeatForever ? 'never' : 'date'}
                  onChange={(v) => set('repeatForever', v === 'never')}
                  options={[
                    { value: 'date', label: 'On a date' },
                    { value: 'never', label: 'Never: no end date' },
                  ]}
                  aria-label="Stops repeating"
                />
              </Field>
            )}
            {d.repeat !== 'none' && !d.repeatForever && (
              <Field required label="Until">
                <DateField value={d.repeatUntil} onChange={(v) => set('repeatUntil', v)} clearable={false} aria-label="Until" />
              </Field>
            )}
            <div className="sm:col-span-2">{under('repeat')}</div>
          </div>
          )}
          <div ref={at('title')} className="flex flex-col gap-2">
            <Field required={d.kind === 'appointment'} label={d.kind === 'appointment' ? 'What' : 'What (if you like)'}>
              <input
                className={`${inputClasses} ${of('title') ? 'field-error' : ''}`}
                value={d.title}
                maxLength={120}
                onChange={(e) => set('title', e.target.value)}
                placeholder={d.kind === 'appointment' ? 'Hospital visit, Mr and Mrs Okafor' : d.kind === 'unavailable' ? 'Day off' : 'Office hours'}
                aria-label="What"
                {...(of('title') ? { 'aria-invalid': true, 'aria-describedby': errorId('title') } : {})}
              />
            </Field>
            {under('title')}
          </div>
          <Field label="Where (if it matters)">
            <input className={inputClasses} value={d.place} maxLength={120} onChange={(e) => set('place', e.target.value)} aria-label="Where" />
          </Field>
          <Field label="Notes, for you">
            <textarea className={`${inputClasses} min-h-16 py-2.5`} value={d.notes} maxLength={2000} onChange={(e) => set('notes', e.target.value)} aria-label="Notes" />
          </Field>
          {tried && problems.length > 0 && (
            <div role="alert" aria-label="What to put right" className="rounded-[var(--radius-chip)] bg-error-container px-3.5 py-3 text-body-sm text-on-error-container">
              <p className="font-semibold">Not saved yet:</p>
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
        </div>
        <div className="flex flex-wrap items-center gap-2 px-6 py-5">
          <ActionButton type="submit" disabled={busy}>
            {busy ? 'Saving…' : editing ? 'Save the changes' : 'Add to the diary'}
          </ActionButton>
          <ActionButton tone="quiet" onClick={onClose} disabled={busy}>
            Cancel
          </ActionButton>
          {editing && (
            <ActionButton
              tone="ghost"
              size="sm"
              className="ml-auto"
              disabled={busy}
              onClick={() => {
                const failed = (err: unknown) => {
                  setError(errorText(err, 'It could not be deleted.'))
                  setBusy(false)
                }
                // Part of a repeat: taken out of it, with nothing deleted, so Undo puts the repeat back as it was.
                if (one && (scope === 'one' || (scope === 'following' && !one.first))) {
                  const only = scope === 'one'
                  ask({
                    title: only ? `Take ${longDay(one.day)} out of ${one.entry.title}?` : `End ${one.entry.title} before ${longDay(one.day)}?`,
                    body: only ? 'Only that day goes. The others stay as they are.' : 'That day and every one after it go. Earlier ones stay.',
                    confirmLabel: only ? 'Take it out' : 'End it there',
                    onConfirm: () => {
                      setBusy(true)
                      changeRepeat(one.entry, one.day, scope, null)
                        .then(() => onDone(only ? 'Taken out' : 'Ended', () => restoreRepeat(one.entry)))
                        .catch(failed)
                    },
                  })
                  return
                }
                ask({
                  title: `Delete ${editing.title}?`,
                  body: bookedBy
                    ? `It is a meeting ${bookedBy} booked: they are told it is cancelled. It can be put back from Recently deleted for ${daysWords(binDays)}, and they are then told it is on after all.`
                    : `${editing.repeat_weekly_until ? 'Every time it repeats is taken out of the diary.' : 'It is taken out of the diary.'} It can be put back from Recently deleted for ${daysWords(binDays)}.`,
                  confirmLabel: 'Delete it',
                  onConfirm: () => {
                    setBusy(true)
                    deleteDiaryEntry(editing.id)
                      .then(() => onDeleted(editing.id))
                      .catch(failed)
                  },
                })
              }}
            >
              Delete
            </ActionButton>
          )}
        </div>
        {dialog}
      </form>
    </Overlay>
  )
}
