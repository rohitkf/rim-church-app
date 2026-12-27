import { useState } from 'react'
import { FormSheet } from './FormSheet'
import { PutRight, Reason } from './PutRight'
import { Field, inputClasses } from './Surface'
import { usePutRight } from '../lib/usePutRight'

/**
 * What the card is for (0448), asked each time it comes into somebody's name. The Owner: "keep it mandatory in order to
 * finish the transfer of card ownership". The other person reads it before they say yes, and the record keeps it.
 */
export function CardReasonSheet({ title, body, label, submitLabel, busy, refused, onSubmit, onClose }: { title: string; body: string; label: string; submitLabel: string; busy: boolean; refused: string | null; onSubmit: (reason: string) => void; onClose: () => void }) {
  const [reason, setReason] = useState('')
  // A full stop alone is nothing to the database either.
  const form = usePutRight(/[^\s.]/.test(reason) ? [] : [{ spot: 'reason' as const, text: 'Say what the card is for.' }])

  return (
    <FormSheet title={title} submitLabel={submitLabel} busy={busy} error={refused} onClose={onClose} onSubmit={() => form.check() && onSubmit(reason.trim())}>
      <p className="text-body-sm text-on-surface-variant">{body}</p>
      <div ref={form.at('reason')}>
        <Field label={label} required>
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} maxLength={200} placeholder="Food for Sunday lunch" {...form.marked('reason')} className={inputClasses} />
        </Field>
        <Reason id={form.reasonId('reason')} text={form.of('reason')} className="mt-1.5" />
      </div>
      <PutRight title="Before you go on:" faults={form.faults} onGo={form.goTo} />
    </FormSheet>
  )
}
