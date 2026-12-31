import { useId, useState } from 'react'
import { ActionButton, Eyebrow, inputClasses, type ButtonTone } from './Surface'

/** As the database keeps it (decline_reason(), 0465). */
export const MOST_REASON = 300

/**
 * A no, with room for why (0465). The Owner, 31 December 2026: "for team join requests, or any other scenario where
 * we decline it, let's have ability to give reason as well".
 *
 * One button to begin with, under the name its page already gave it ("Decline", "Deny", "Not me"). Pressing it opens
 * a line to say why and the same button again, which is the one that sends the no: so a no still takes two presses
 * and nothing else, and a reason is whoever answers's to give or leave out. Back puts it away with nothing sent.
 *
 * It takes the whole width of the row it is in once it is open, so the other answer beside it stays where it was.
 * What is typed is given to `onDecline` trimmed; the database tidies it again and tells whoever asked.
 */
export function DeclineWithReason({
  label = 'Decline',
  who = 'They',
  busy = false,
  tone = 'quiet',
  'aria-label': ariaLabel,
  onDecline,
}: {
  /** The button's own word for a no on this page. */
  label?: string
  /** Who reads the reason, to begin the line under the box: "They", "Whoever asked". */
  who?: string
  busy?: boolean
  tone?: ButtonTone
  /** Where the button's word alone does not say what is declined: one of a list of things. */
  'aria-label'?: string
  onDecline: (reason: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const box = useId()

  if (!open) {
    return (
      <ActionButton size="sm" tone={tone} disabled={busy} onClick={() => setOpen(true)} aria-label={ariaLabel}>
        {label}
      </ActionButton>
    )
  }
  const send = () => onDecline(reason.trim())
  return (
    <div className="flex w-full min-w-0 basis-full flex-col gap-2 sm:min-w-72">
      <label htmlFor={box}>
        <Eyebrow>Why not?</Eyebrow>
      </label>
      <input
        id={box}
        value={reason}
        maxLength={MOST_REASON}
        autoFocus
        autoComplete="off"
        onChange={(e) => setReason(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            if (!busy) send()
          }
        }}
        aria-describedby={`${box}-hint`}
        className={inputClasses}
      />
      <p id={`${box}-hint`} className="text-label-sm text-on-surface-faint">
        {who} will see this. You can leave it empty.
      </p>
      <div className="flex flex-wrap gap-2">
        <ActionButton size="sm" tone="danger-quiet" disabled={busy} onClick={send} aria-label={busy ? undefined : ariaLabel}>
          {busy ? 'Sending…' : label}
        </ActionButton>
        <ActionButton
          size="sm"
          tone="ghost"
          disabled={busy}
          onClick={() => {
            setOpen(false)
            setReason('')
          }}
        >
          Back
        </ActionButton>
      </div>
    </div>
  )
}
