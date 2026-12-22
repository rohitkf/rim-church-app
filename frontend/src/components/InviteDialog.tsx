import { type FormEvent, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { invokeEdgeFunction } from '../lib/edgeFunction'
import { ActionButton, Field, Overlay, inputClasses } from './Surface'
import { useErrorText } from '../lib/useErrorText'
import type { Department } from '../lib/types'
import { Select } from './Select'
import { nameProblem, tidyName } from '../lib/personName'
import { MailIcon } from './icons'

/**
 * Asking somebody to join.
 *
 * The sending happens in an edge function, because inviting a user needs the
 * service role key and that key must never reach a browser. This is the part
 * that can: an address, optionally a team, and a button.
 *
 * Deliberately honest about what it did. "Invite sent" when the mail is away;
 * the actual reason when it is not — an address that already has an account,
 * or the project's own email limit, which is the failure a church on a free
 * Supabase tier will meet first.
 */
export function InviteDialog({
  open,
  onClose,
  departments,
  fixedDepartmentId,
}: {
  open: boolean
  onClose: () => void
  /** Teams the inviter may invite into. Empty means "the church", for Admins. */
  departments?: Department[]
  /** On a team's own page there is nothing to choose. */
  fixedDepartmentId?: string
}) {
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const [email, setEmail] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [departmentId, setDepartmentId] = useState(fixedDepartmentId ?? '')
  /*
   * Core, or guest.
   *
   * Not a label: availability is counted against the core, and so is the
   * readiness ring, so a visiting sound engineer invited as core quietly
   * tells Audio it is a person down every Sunday they are not there.
   * Core stays the default, which is what everybody invited before today
   * became without being asked.
   */
  const [memberType, setMemberType] = useState<'core' | 'guest'>('core')
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState<string | null>(null)

  const invite = useMutation({
    mutationFn: async () => {
      // The function's own reason when it says no — "That address already
      // has an account" — rather than supabase-js's "non-2xx status code".
      await invokeEdgeFunction('invite', {
        email: email.trim(),
        department_id: departmentId || null,
        member_type: memberType,
        first_name: tidyName(firstName),
        last_name: tidyName(lastName),
      })
      return email.trim()
    },
    onSuccess: (address) => {
      setSent(address)
      setEmail('')
      setFirstName('')
      setLastName('')
      setError(null)
      queryClient.invalidateQueries({ queryKey: ['invitations'] })
    },
    onError: (err: unknown) => {
      setSent(null)
      setError(errorText(err, 'Could not send that invitation.'))
    },
  })

  if (!open) return null

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!email.trim().includes('@')) {
      setError("That doesn't look like an email address.")
      return
    }
    // The account is made with whatever is sent, and the database salvages
    // a bad name without a word (0306) — so it is said here.
    const wrong = nameProblem(firstName, 'First name') ?? nameProblem(lastName, 'Last name')
    if (wrong) {
      setError(wrong)
      return
    }
    invite.mutate()
  }

  return (
    <Overlay onDismiss={onClose} label="Invite somebody">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-[var(--radius-shell)] bg-surface-lowest p-6 shadow-[var(--shadow-lifted)] ring-1 ring-black/10 dark:ring-white/12"
      >
        <h2 id="invite-title" className="text-headline-md">
          Invite somebody
        </h2>
        <p className="mt-1 text-body-sm text-on-surface-variant">
          They get an email with a link to set a password and sign in. Nothing happens to their
          account until they follow it.
        </p>

        <div className="mt-5 flex flex-col gap-4">
          <Field required label="Their email">
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setSent(null)
              }}
              autoFocus
              placeholder="name@example.com"
              className={inputClasses}
            />
          </Field>

          {/* An invitation carries no name of its own, so somebody invited
              without one arrives as a blank row on the rota until they fill
              their profile in. Whoever is inviting knows the name — it costs
              them two boxes and saves the new person a chore on their first
              morning. Optional, because a name nobody is sure of is worse
              than none. */}
          <Field label="First name (optional)" hint="Saves them filling it in when they arrive.">
            <input
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              onBlur={() => setFirstName(tidyName(firstName))}
              maxLength={80}
              placeholder="Grace"
              className={inputClasses}
            />
          </Field>

          <Field label="Last name (optional)">
            <input
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              onBlur={() => setLastName(tidyName(lastName))}
              maxLength={80}
              placeholder="Mensah"
              className={inputClasses}
            />
          </Field>

          {/* The team is not a filing label. Until now it decided only which
              Head could see the invitation in their list, so an Admin who
              said "Media" here watched the person arrive on no team and had
              to add them by hand — having already answered the question at
              the only moment anybody asked it. Saying what it does now. */}
          {departments && departments.length > 0 && !fixedDepartmentId && (
            <Field
              label="Team (optional)"
              hint="They join it the first time they sign in — not before."
            >
              <Select
                value={departmentId}
                onChange={setDepartmentId}
                options={[
                  { value: '', label: 'No team yet' },
                  ...departments.map((d) => ({ value: d.id, label: d.name })),
                ]}
              />
            </Field>
          )}

          {/* Asked only when there is a team to join, because it is a fact
              about the membership rather than about the person. */}
          {(fixedDepartmentId || departmentId) && (
            <Field
              label="On the team as"
              hint="Core is somebody the team is short of when they cannot serve. A guest helps when they are about, and is not counted."
            >
              <Select
                value={memberType}
                onChange={(value) => setMemberType(value === 'guest' ? 'guest' : 'core')}
                aria-label="On the team as"
                options={[
                  { value: 'core', label: 'Core member' },
                  { value: 'guest', label: 'Guest' },
                ]}
              />
            </Field>
          )}
        </div>

        {error && (
          <p className="mt-4 rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
            {error}
          </p>
        )}
        {sent && (
          <p className="mt-4 rounded-[var(--radius-chip)] bg-[color-mix(in_oklab,var(--color-accent-green)_14%,transparent)] px-3 py-2 text-body-sm text-accent-green-soft">
            Invitation sent to {sent}.
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              setError(null)
              setSent(null)
              onClose()
            }}
            className="rounded-full px-4 py-2.5 text-body-sm font-medium text-on-surface ring-1 ring-black/8 hover:ring-black/20 dark:ring-white/10"
          >
            {sent ? 'Done' : 'Cancel'}
          </button>
          <ActionButton type="submit" disabled={invite.isPending || !email.trim()} glyph={<MailIcon aria-hidden="true" width={16} height={16} />}>
            {invite.isPending ? 'Sending' : 'Send invite'}
          </ActionButton>
        </div>
      </form>
    </Overlay>
  )
}
