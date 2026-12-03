import type { ReactNode } from 'react'
import { ActionButton, Overlay } from './Surface'

/**
 * The frame a form in a sheet shares (Giving Records, Guest Pastors): a title,
 * the fields, what went wrong, and the buttons. Up from the bottom on a
 * phone, a card in the middle on anything wider.
 */
export function FormSheet({
  title,
  onClose,
  onSubmit,
  busy,
  submitLabel,
  error,
  children,
  extra,
}: {
  title: string
  onClose: () => void
  onSubmit: () => void
  busy: boolean
  submitLabel: string
  error: string | null
  children: ReactNode
  extra?: ReactNode
}) {
  return (
    <Overlay label={title} align="sheet" onDismiss={onClose}>
      <form
        className="flex max-h-[92dvh] w-full flex-col rounded-t-[var(--radius-card)] bg-surface-lowest shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)] sm:max-w-lg sm:rounded-[var(--radius-card)]"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit()
        }}
      >
        <h2 className="px-6 pt-6 text-headline-md">{title}</h2>
        <div className="mt-4 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 pb-2">
          {children}
          {error && (
            <p role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
              {error}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 px-6 py-5">
          <ActionButton type="submit" disabled={busy}>
            {busy ? 'Saving…' : submitLabel}
          </ActionButton>
          <ActionButton tone="quiet" onClick={onClose} disabled={busy}>
            Cancel
          </ActionButton>
          {extra}
        </div>
      </form>
    </Overlay>
  )
}
