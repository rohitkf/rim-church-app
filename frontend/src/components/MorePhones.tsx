import { useEffect, useRef, useState } from 'react'
import { ActionButton } from './Surface'
import { PhoneField } from './PhoneField'
import { Select } from './Select'
import type { PhoneStatus } from '../lib/phone'
import { MORE_PHONES_MOST, PHONE_KINDS, PHONE_KIND_LABEL, type MorePhone, type PhoneKind } from '../lib/guestForm'

/**
 * A guest pastor's other numbers (0369): besides the one the paper form has
 * a line for, up to two more, each said to be what it is — a mobile, a
 * WhatsApp number, an office, a home. For somebody coming from abroad the
 * number that is rung and the number that is messaged are often not the
 * same one.
 *
 * Nothing is here until "Add another number" is pressed, so the form still
 * reads as the paper does for whoever has one number. Each is the app's
 * own phone box, so any country goes in and it is kept with its code.
 *
 * `value` is only where it starts: what is typed lives here, as it does in
 * PhoneField. The list handed back holds a row whose number is still
 * empty; whoever sends it leaves those out (tidyAnswers, the database).
 */

interface Row extends MorePhone {
  key: number
  status: PhoneStatus
}

export function MorePhones({ value, onChange, onWrong, showErrors, theirs }: {
  value: MorePhone[]
  onChange: (list: MorePhone[]) => void
  /** One of the boxes holds something that is not a number of its country. */
  onWrong: (wrong: boolean) => void
  /** Say what is wrong with a box even if it was never visited: a form that was sent. */
  showErrors: boolean
  /** The pastor's own hand on the form, or the church's for them: what the browser may offer to fill in. */
  theirs: boolean
}) {
  const next = useRef(value.length)
  const [rows, setRows] = useState<Row[]>(() => value.slice(0, MORE_PHONES_MOST).map((v, i) => ({ ...v, key: i, status: 'empty' })))
  const wrong = rows.some((r) => r.status === 'invalid')

  const callbacks = useRef({ onChange, onWrong })
  useEffect(() => {
    callbacks.current = { onChange, onWrong }
  })
  useEffect(() => {
    callbacks.current.onWrong(wrong)
  }, [wrong])

  /** Change the rows, and tell whoever holds the answers what the list now is. */
  const change = (to: (was: Row[]) => Row[], tell = true) => {
    const now = to(rows)
    setRows(now)
    if (tell) onChange(now.map(({ label, number }) => ({ label, number })))
  }

  return (
    <div className="flex flex-col gap-3">
      {rows.map((row) => {
        const kind = PHONE_KIND_LABEL[row.label]
        return (
          <div key={row.key} role="group" aria-label={`${kind} number`} className="flex flex-col gap-3 rounded-[var(--radius-chip)] p-3 hairline">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:max-w-56">
                <span className="text-body-sm text-on-surface-variant">What this number is</span>
                <Select
                  aria-label="What this number is"
                  value={row.label}
                  onChange={(label) => change((was) => was.map((r) => (r.key === row.key ? { ...r, label: label as PhoneKind } : r)))}
                  options={PHONE_KINDS.map((k) => ({ value: k, label: PHONE_KIND_LABEL[k] }))}
                />
              </div>
              <ActionButton tone="ghost" size="sm" aria-label={`Take the ${kind} number off`} onClick={() => change((was) => was.filter((r) => r.key !== row.key))}>
                Take it off
              </ActionButton>
            </div>
            <PhoneField
              value={row.number}
              // Told only of a number that is one, or of an empty box: a half-typed one never replaces a good one.
              onChange={(e164) => change((was) => was.map((r) => (r.key === row.key ? { ...r, number: e164 } : r)))}
              // The box says how it stands when it is first drawn, which is not somebody changing the list.
              onStatus={(status) => setRows((was) => was.map((r) => (r.key === row.key ? { ...r, status } : r)))}
              showError={showErrors}
              normalise
              label={`${kind} number`}
              countryLabel={`Country of the ${kind} number`}
              autoComplete={theirs ? 'tel-national' : 'off'}
            />
          </div>
        )
      })}
      {rows.length < MORE_PHONES_MOST && (
        <div className="flex flex-col gap-1.5">
          <div>
            <ActionButton
              tone="quiet"
              size="sm"
              glyph="+"
              onClick={() => {
                const key = next.current++
                // A second number is most often the one they message on.
                const taken = rows.map((r) => r.label)
                const label = PHONE_KINDS.find((k) => k !== 'mobile' && !taken.includes(k)) ?? 'other'
                change((was) => [...was, { key, label, number: '', status: 'empty' }], false)
              }}
            >
              Add another number
            </ActionButton>
          </div>
          <span className="text-label-sm text-on-surface-faint">
            {rows.length === 0 ? 'If there is another: a WhatsApp number, an office or a home line. Two more at most.' : 'One more can be added.'}
          </span>
        </div>
      )}
    </div>
  )
}
