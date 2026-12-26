import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { ActionButton, Field, FieldGroup, SegmentedControl, inputClasses } from './Surface'
import { FormSheet } from './FormSheet'
import { TimeField } from './DateTimeFields'
import { PutRight, Reason } from './PutRight'
import { useConfirmAction } from './ConfirmAction'
import { usePutRight } from '../lib/usePutRight'
import { useErrorText } from '../lib/useErrorText'
import { formatServiceDay } from '../lib/sunday'
import { KIND_LABEL, asPlanned, draftOf, removeShift, saveShift, shiftProblems, type ShiftDraft, type ShiftKind, type ShiftSpot, type StaffMember, type StaffShift } from '../lib/staffRota'
import { Named } from './Named'

/** One day of one person: what they are down for, and what they worked. */
export function StaffShiftEditor({
  person,
  day,
  shift,
  others,
  onClose,
  onSaved,
  onAnother,
}: {
  person: StaffMember
  day: string
  /** Null to put something down where there is nothing yet. */
  shift: StaffShift | null
  /** What else they have down that day. */
  others: StaffShift[]
  onClose: () => void
  onSaved: (said: string) => void
  /** A second shift on the same day: a morning, and an evening meeting. */
  onAnother: () => void
}) {
  const errorText = useErrorText()
  const [d, setD] = useState(() => draftOf(person.id, day, shift))
  const set = (change: Partial<ShiftDraft>) => setD((was) => ({ ...was, ...change }))
  const form = usePutRight(shiftProblems(d, others))
  const { ask, dialog } = useConfirmAction()
  const save = useMutation({
    mutationFn: async (job: { work: () => Promise<void>; said: string }) => {
      await job.work()
      return job.said
    },
    onSuccess: onSaved,
  })
  const keep = (draft: ShiftDraft) => save.mutate({ work: () => saveShift(draft), said: 'Saved' })
  const work = d.kind === 'work'

  const time = (spot: 'starts' | 'ends' | 'worked_starts' | 'worked_ends', label: string, name: string) => (
    <div ref={form.at(spot)} className="flex min-w-0 flex-col gap-1.5">
      <Field label={label} required={spot === 'starts' || spot === 'ends' || !!(d.worked_starts || d.worked_ends)}>
        <TimeField value={d[spot]} onChange={(v) => set({ [spot]: v })} clearable={spot.startsWith('worked')} label={name} aria-label={name} {...form.marked(spot)} />
      </Field>
      <Reason id={form.reasonId(spot)} text={form.of(spot)} />
    </div>
  )
  const rest = (spot: ShiftSpot & ('rest' | 'worked_rest'), name: string) => (
    <div ref={form.at(spot)} className="flex min-w-0 flex-col gap-1.5">
      <Field label="Break (minutes)">
        <input className={`${inputClasses} ${form.of(spot) ? 'field-error' : ''}`} inputMode="numeric" maxLength={3} placeholder="0" value={d[spot]} onChange={(e) => set({ [spot]: e.target.value })} aria-label={name} {...form.marked(spot)} />
      </Field>
      <Reason id={form.reasonId(spot)} text={form.of(spot)} />
    </div>
  )

  return (
    <FormSheet
      title={formatServiceDay(day)}
      onClose={onClose}
      onSubmit={() => {
        if (form.check()) keep(d)
      }}
      busy={save.isPending}
      submitLabel="Save"
      error={save.error ? errorText(save.error, 'That could not be saved. If the week has just been signed off, take the sign-off back first.') : null}
      extra={
        shift && (
          <ActionButton
            tone="ghost"
            size="sm"
            className="ml-auto"
            disabled={save.isPending}
            onClick={() =>
              ask({
                title: 'Take this off the rota?',
                body: shift.worked_starts ? 'What was worked goes with it.' : undefined,
                confirmLabel: 'Take off',
                onConfirm: () => save.mutate({ work: () => removeShift(shift.id), said: 'Taken off the rota' }),
              })
            }
          >
            Take off
          </ActionButton>
        )
      }
    >
      <p className="text-body-md font-semibold text-on-surface [overflow-wrap:anywhere]"><Named text={person.name} /></p>
      <SegmentedControl
        label="What the day is"
        value={d.kind}
        onChange={(kind) => set({ kind })}
        options={(Object.keys(KIND_LABEL) as ShiftKind[]).map((k) => ({ value: k, label: KIND_LABEL[k] }))}
      />
      {work && (
        <FieldGroup label="The plan">
          <div className="grid gap-3 min-[400px]:grid-cols-2">
            {time('starts', 'Starts', 'Planned start')}
            {time('ends', 'Ends', 'Planned end')}
            {rest('rest', 'Planned break in minutes')}
          </div>
        </FieldGroup>
      )}
      <Field label="Note">
        <input className={inputClasses} value={d.note} maxLength={300} onChange={(e) => set({ note: e.target.value })} />
      </Field>
      {work && (
        <FieldGroup label="What was worked">
          <div>
            <ActionButton
              tone="success-quiet"
              disabled={save.isPending}
              onClick={() => {
                const done = asPlanned(d)
                setD(done)
                if (shiftProblems(done, others).length === 0) keep(done)
                else form.check()
              }}
            >
              Worked as planned
            </ActionButton>
          </div>
          <div className="grid gap-3 min-[400px]:grid-cols-2">
            {time('worked_starts', 'Started', 'Started work')}
            {time('worked_ends', 'Finished', 'Finished work')}
            {rest('worked_rest', 'Break taken in minutes')}
          </div>
        </FieldGroup>
      )}
      {/* Not while something here is unsaved: another shift opens in this one's place. */}
      {shift && work && JSON.stringify(d) === JSON.stringify(draftOf(person.id, day, shift)) && (
        <div>
          <ActionButton tone="ghost" size="sm" className="-ml-3.5" glyph="+" disabled={save.isPending} onClick={onAnother}>
            Add another shift this day
          </ActionButton>
        </div>
      )}
      <PutRight title="Not saved yet:" faults={form.faults} onGo={form.goTo} />
      {dialog}
    </FormSheet>
  )
}
