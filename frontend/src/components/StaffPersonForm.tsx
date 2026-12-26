import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { ActionButton, Field, FieldGroup, inputClasses } from './Surface'
import { FormSheet } from './FormSheet'
import { PersonPicker } from './PersonPicker'
import { PutRight, Reason } from './PutRight'
import { useConfirmAction } from './ConfirmAction'
import { nameProblem, tidyName } from '../lib/personName'
import { usePutRight, type Fault } from '../lib/usePutRight'
import { useErrorText } from '../lib/useErrorText'
import { parseWeeklyHours, saveStaffMember, setStaffActive, type StaffMember } from '../lib/staffRota'

/** Somebody on the church's staff: from the app, or written in by name. */
export function StaffPersonForm({ person, everybody, onClose, onSaved }: { person: StaffMember | null; everybody: StaffMember[]; onClose: () => void; onSaved: (said: string) => void }) {
  const errorText = useErrorText()
  // Null until somebody is chosen or written in.
  const [who, setWho] = useState<{ user_id: string | null; name: string } | null>(person)
  const [job, setJob] = useState(person?.job_title ?? '')
  const [hours, setHours] = useState(person?.weekly_hours?.toString() ?? '')
  const weekly = parseWeeklyHours(hours)
  const { ask, dialog } = useConfirmAction()

  const already = who?.user_id ? everybody.find((m) => m.user_id === who.user_id && m.id !== person?.id) : undefined
  const nameWrong = !who
    ? 'Choose somebody, or write their name in.'
    : already
      ? `${already.name} ${already.active ? 'is on the list already' : 'was on the list before: put them back under No longer on the list'}.`
      : who.name.trim()
        ? nameProblem(who.name)
        : 'Give their name.'
  const wrong: Fault<'name' | 'hours'>[] = []
  if (nameWrong) wrong.push({ spot: 'name', text: nameWrong })
  if (weekly === undefined) wrong.push({ spot: 'hours', text: 'Weekly hours are a number up to 100, such as 37.5.' })
  const form = usePutRight(wrong)

  const save = useMutation({
    mutationFn: async (work: { run: () => Promise<void>; said: string }) => {
      await work.run()
      return work.said
    },
    onSuccess: onSaved,
  })

  return (
    <FormSheet
      title={person ? 'Their details' : 'Add to the staff'}
      onClose={onClose}
      onSubmit={() => {
        if (!form.check() || !who || weekly === undefined) return
        save.mutate({
          run: () => saveStaffMember(person?.id ?? null, { user_id: who.user_id, name: who.name, job_title: job, weekly_hours: weekly }),
          said: person ? 'Saved' : 'Added to the staff',
        })
      }}
      busy={save.isPending}
      submitLabel={person ? 'Save' : 'Add'}
      error={save.error ? errorText(save.error, 'That could not be saved.') : null}
      extra={
        person?.active && (
          <ActionButton
            tone="ghost"
            size="sm"
            className="ml-auto"
            disabled={save.isPending}
            onClick={() =>
              ask({
                title: 'Take them off the staff list?',
                body: 'The hours already down for them are kept, and they can be put back.',
                confirmLabel: 'Take off',
                onConfirm: () => save.mutate({ run: () => setStaffActive(person.id, false), said: 'Taken off the list' }),
              })
            }
          >
            Take off the list
          </ActionButton>
        )
      }
    >
      <div ref={form.at('name')} className="flex flex-col gap-1.5">
        {who ? (
          <Field required label="Name" hint={who.user_id ? 'On the app.' : 'Written in by name.'}>
            <input
              className={`${inputClasses} ${form.of('name') ? 'field-error' : ''}`}
              value={who.name}
              maxLength={120}
              onChange={(e) => setWho({ ...who, name: e.target.value })}
              onBlur={() => setWho({ ...who, name: tidyName(who.name) })}
              {...form.marked('name')}
            />
          </Field>
        ) : (
          <FieldGroup required label="Name">
            <PersonPicker
              label="Name"
              onPick={(p) => setWho({ user_id: p.id, name: `${p.first_name} ${p.last_name}`.trim() })}
              onWriteIn={(typed) => setWho({ user_id: null, name: tidyName(typed).slice(0, 120) })}
            />
          </FieldGroup>
        )}
        <Reason id={form.reasonId('name')} text={form.of('name')} />
        {who && !person && (
          <div>
            <ActionButton tone="ghost" size="sm" className="-ml-3.5" onClick={() => setWho(null)}>
              Choose somebody else
            </ActionButton>
          </div>
        )}
      </div>
      <Field label="Job title">
        <input className={inputClasses} value={job} maxLength={120} placeholder="Church administrator" onChange={(e) => setJob(e.target.value)} />
      </Field>
      <div ref={form.at('hours')} className="flex flex-col gap-1.5">
        <Field label="Contracted hours a week" hint="Leave it empty for somebody with no set hours.">
          <input className={`${inputClasses} ${form.of('hours') ? 'field-error' : ''}`} inputMode="decimal" value={hours} maxLength={6} placeholder="37.5" onChange={(e) => setHours(e.target.value)} {...form.marked('hours')} />
        </Field>
        <Reason id={form.reasonId('hours')} text={form.of('hours')} />
      </div>
      <PutRight title="Not saved yet:" faults={form.faults} onGo={form.goTo} />
      {dialog}
    </FormSheet>
  )
}
