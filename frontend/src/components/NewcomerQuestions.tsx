import { Select } from './Select'
import { Field, FieldGroup, SegmentedControl } from './Surface'
import { YesNoSwitch } from './YesNoSwitch'
import { AGE_GROUPS, CONTACT_WAYS, SERVICES, type NewcomerAnswers } from '../lib/newcomers'

/**
 * The questions the Owner added to the form on 31 December 2026 (0464): "I like questions: 1, 2, 4. And if it's not
 * their first time, give options ENGLISH SERVICE or MALAYALAM SERVICE to choose either to mention which service they
 * attended. (Like the yes and no buttons)".
 *
 * Whether this is their first visit, and the service they come to if it is not; their age group; whether they came
 * with children; whether the church may contact them, and how. None has to be answered. The same questions, in
 * whoever's words, on the form a newcomer fills in (`whose="your"`) and on the sheet of whoever keeps the list
 * (`whose="their"`).
 *
 * The second half of a question is only there while the first half asks for it, and what was chosen in it is not sent
 * once it is gone (`tidyAnswers`).
 */
export function NewcomerQuestions({ a, whose, onChange }: { a: NewcomerAnswers; whose: 'your' | 'their'; onChange: (patch: Partial<NewcomerAnswers>) => void }) {
  const mine = whose === 'your'
  const words = mine
    ? { visit: 'Is this your first visit?', service: 'Which service do you come to?', age: 'Your age group', none: 'Choose one', children: 'Did you come with children?', contact: 'May we contact you?', by: 'How would you like us to contact you?' }
    : { visit: 'Their first visit', service: 'The service they come to', age: 'Age group', none: 'Not said', children: 'Came with children', contact: 'May be contacted', by: 'How to contact them' }
  return (
    <>
      <FieldGroup label={words.visit}>
        <YesNoSwitch label={words.visit} value={a.first_visit} onChange={(first_visit) => onChange({ first_visit })} />
      </FieldGroup>
      {a.first_visit === false && (
        <FieldGroup label={words.service}>
          <SegmentedControl
            label={words.service}
            kind="pressed"
            value={a.attends_service || null}
            onChange={(attends_service) => onChange({ attends_service })}
            options={SERVICES.map((s) => ({ value: s.value as string, label: s.label }))}
            className="max-w-md"
          />
        </FieldGroup>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={words.age}>
          <Select value={a.age_group} onChange={(age_group) => onChange({ age_group })} options={AGE_GROUPS.map((g) => ({ value: g.value as string, label: g.label }))} placeholder={words.none} />
        </Field>
        <FieldGroup label={words.children}>
          <YesNoSwitch label={words.children} value={a.with_children} onChange={(with_children) => onChange({ with_children })} />
        </FieldGroup>
      </div>
      <FieldGroup label={words.contact}>
        <YesNoSwitch label={words.contact} value={a.contact_ok} onChange={(contact_ok) => onChange({ contact_ok })} />
      </FieldGroup>
      {a.contact_ok === true && (
        <FieldGroup label={words.by}>
          <SegmentedControl
            label={words.by}
            kind="pressed"
            value={a.contact_by || null}
            onChange={(contact_by) => onChange({ contact_by })}
            options={CONTACT_WAYS.map((w) => ({ value: w.value as string, label: w.label }))}
            className="max-w-md"
          />
        </FieldGroup>
      )}
    </>
  )
}
