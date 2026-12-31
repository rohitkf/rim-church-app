import { useEffect, useRef, useState } from 'react'
import { PhoneField } from './PhoneField'
import { Reason } from './PutRight'
import { ActionButton } from './Surface'
import type { PhoneStates } from '../lib/newcomers'
import type { PhoneStatus } from '../lib/phone'

/**
 * A newcomer's phone number with its country, and a second one if they have it (0463). The Owner, 31 December 2026:
 * "for phone numbers add support for country code as well as necessary validations as well. Also add option to add
 * secondary number".
 *
 * Each is the app's own phone box (PhoneField): the country beside the number, checked against that country's numbers
 * as it is typed, and kept in the international form. The second is not there until "Add another number" is pressed,
 * so the form is no longer for whoever has one.
 *
 * `first` and `second` are only where the boxes start: what is typed lives in them. Give it a new `key` for a new
 * person. On the form (`whose="your"`) a number has to be a real one of its country. Whoever keeps the list
 * (`whose="their"`) may leave alone a number that was brought over as it was written: it is only held to its
 * country once they touch it.
 */
export function NewcomerPhones({
  first,
  second,
  whose,
  showErrors,
  missing,
  missingId,
  at,
  onChange,
  onStates,
}: {
  first: string
  second: string
  whose: 'your' | 'their'
  /** Say what is wrong with a box even if it was never visited: a form that was sent. */
  showErrors: boolean
  /** The words for a first number that was not given, once the form has been tried. */
  missing: string | null
  missingId: string
  /** For the form's list of what to put right, so it can go to each box. */
  at: { phone: (el: HTMLElement | null) => void; phone_2: (el: HTMLElement | null) => void }
  onChange: (patch: { phone?: string; phone_2?: string }) => void
  onStates: (states: PhoneStates) => void
}) {
  const [open, setOpen] = useState(!!second)
  const [status, setStatus] = useState<PhoneStates>({ phone: 'empty', phone_2: 'empty' })
  const [edited, setEdited] = useState({ phone: false, phone_2: false })
  const lenient = whose === 'their'
  // An old number nobody has touched is taken as it stands.
  const said = (which: 'phone' | 'phone_2'): PhoneStatus => (lenient && status[which] === 'invalid' && !edited[which] ? 'valid' : status[which])
  const firstSaid = said('phone')
  const secondSaid = open ? said('phone_2') : 'empty'

  const tell = useRef(onStates)
  useEffect(() => {
    tell.current = onStates
  })
  useEffect(() => {
    tell.current({ phone: firstSaid, phone_2: secondSaid })
  }, [firstSaid, secondSaid])

  // Nothing is offered by the phone itself: on a phone that is passed round that would be the last person's number, and
  // on a keeper's, their own.
  const other = whose === 'your' ? 'Another phone number' : 'A second phone number'
  return (
    <div className="flex flex-col gap-4">
      <div ref={at.phone} className="flex flex-col gap-1.5">
        <PhoneField
          value={first}
          required
          eyebrow
          label="Phone number"
          autoComplete="off"
          showError={showErrors && (!lenient || edited.phone)}
          onChange={(phone) => onChange({ phone })}
          onStatus={(phone) => setStatus((was) => ({ ...was, phone }))}
          onEdited={() => setEdited((was) => (was.phone ? was : { ...was, phone: true }))}
        />
        {firstSaid === 'empty' && <Reason id={missingId} text={missing} />}
        <p className="text-label-sm text-on-surface-faint">
          {whose === 'your' ? 'Not a UK number? Choose its country, or type it starting with + and the country code.' : 'Choose the number’s country, or type it starting with + and the country code.'}
        </p>
      </div>
      {open ? (
        <div ref={at.phone_2} className="flex flex-col gap-1.5">
          <PhoneField
            value={second}
            eyebrow
            label={other}
            countryLabel="Country code of the other number"
            autoComplete="off"
            showError={showErrors && (!lenient || edited.phone_2)}
            onChange={(phone_2) => onChange({ phone_2 })}
            onStatus={(phone_2) => setStatus((was) => ({ ...was, phone_2 }))}
            onEdited={() => setEdited((was) => (was.phone_2 ? was : { ...was, phone_2: true }))}
          />
          <div>
            <ActionButton
              tone="quiet"
              size="sm"
              onClick={() => {
                setOpen(false)
                setStatus((was) => ({ ...was, phone_2: 'empty' }))
                onChange({ phone_2: '' })
              }}
            >
              Take this number off
            </ActionButton>
          </div>
        </div>
      ) : (
        <div>
          <ActionButton tone="quiet" size="sm" onClick={() => setOpen(true)}>
            Add another number
          </ActionButton>
        </div>
      )}
    </div>
  )
}
