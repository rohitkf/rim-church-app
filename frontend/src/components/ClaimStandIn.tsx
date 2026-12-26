import { useState } from 'react'
import type { Suggestion } from '../lib/family'
import { firstApprover, mayChooseStandIn, waitsForTeam, type ClaimViewer, type ExpenseClaim } from '../lib/expenses'
import { useErrorText } from '../lib/useErrorText'
import { PersonPicker } from './PersonPicker'
import { ActionButton, inputClasses } from './Surface'
import { Named } from './Named'

const nameOf = (p: Suggestion) => `${p.first_name} ${p.last_name}`.trim()

/**
 * When the Team Head is away (0416). Whoever raised the claim says so, and
 * may suggest somebody: that only tells the final approvers. One of them
 * chooses who gives the first approval, so nobody picks their own approver.
 */
export function ClaimStandIn({
  claim,
  viewer,
  onAsk,
  onSet,
}: {
  claim: ExpenseClaim
  viewer: ClaimViewer
  onAsk: (reason: string, suggested: string | null) => Promise<void>
  onSet: (who: string | null) => Promise<void>
}) {
  const errorText = useErrorText()
  const [open, setOpen] = useState<'ask' | 'choose' | null>(null)
  const [reason, setReason] = useState('')
  const [person, setPerson] = useState<Suggestion | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const stage = claim.stage
  if (!stage || !waitsForTeam(claim)) return null

  const asked = stage.stand_in_status === 'asked'
  const chooses = mayChooseStandIn(claim, viewer)
  const asks = claim.raised_by === viewer.me && claim.status === 'raised' && !stage.stand_in_status && !viewer.isOwner
  if (!asked && !chooses && !asks) return null

  const run = async (work: Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await work
      setOpen(null)
      setPerson(null)
      setReason('')
    } catch (err) {
      setError(errorText(err, 'That did not go through.'))
    } finally {
      setBusy(false)
    }
  }
  const cancel = (
    <ActionButton
      tone="quiet"
      size="sm"
      disabled={busy}
      onClick={() => {
        setOpen(null)
        setPerson(null)
      }}
    >
      Cancel
    </ActionButton>
  )
  const chosen = person && (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-body-md text-on-surface">
      <Named text={nameOf(person)} id={person.id} />
      <button type="button" className="tap text-label-md text-accent-blue-soft hover:underline" onClick={() => setPerson(null)}>
        Choose somebody else
      </button>
    </p>
  )

  return (
    <section aria-label={`When ${firstApprover(claim)} is not available`} className={asked || open ? 'flex flex-col gap-3 rounded-[var(--radius-row)] bg-raised p-4' : 'flex flex-col gap-2'}>
      {asked && (
        <p className="break-words text-body-sm text-on-surface">
          <span className="font-medium"><Named text={claim.raised_by === viewer.me ? 'You said' : `${claim.raised_by_name} says`} /> {firstApprover(claim)} is not available:</span> {stage.stand_in_reason}
          {stage.stand_in_suggested_name && <span className="mt-1 block text-on-surface-variant">Suggested: <Named text={stage.stand_in_suggested_name} /></span>}
        </p>
      )}

      {open === 'ask' ? (
        <>
          <textarea
            autoFocus
            className={`${inputClasses} min-h-16 py-2.5`}
            value={reason}
            maxLength={500}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Like: both are away until the 14th"
            aria-label={`Why ${firstApprover(claim)} cannot approve it`}
          />
          {chosen || <PersonPicker label="Suggest who could approve it instead, if you like" placeholder="Suggest somebody, if you like" myId={viewer.me ?? undefined} onPick={setPerson} />}
          <p className="text-label-md text-on-surface-variant">The final approvers choose who approves it first. Your suggestion helps them; it does not decide it.</p>
          <div className="flex flex-wrap gap-2">
            <ActionButton size="sm" disabled={busy || !reason.trim()} onClick={() => void run(onAsk(reason.trim(), person?.id ?? null))}>
              Tell the final approvers
            </ActionButton>
            {cancel}
          </div>
        </>
      ) : open === 'choose' ? (
        <>
          {chosen || <PersonPicker label="Who approves it first" onPick={setPerson} />}
          <div className="flex flex-wrap gap-2">
            <ActionButton size="sm" disabled={busy || !person} onClick={() => void run(onSet(person!.id))}>
              Ask them to approve it first
            </ActionButton>
            {cancel}
          </div>
        </>
      ) : (
        <div className="flex flex-wrap gap-2">
          {chooses && asked && stage.stand_in_suggested && stage.stand_in_suggested !== viewer.me && (
            <ActionButton size="sm" disabled={busy} onClick={() => void run(onSet(stage.stand_in_suggested))}>
              Ask <Named text={stage.stand_in_suggested_name ?? 'them'} id={stage.stand_in_suggested} />
            </ActionButton>
          )}
          {chooses && (
            <ActionButton tone="quiet" size="sm" disabled={busy} onClick={() => setOpen('choose')}>
              {asked ? 'Choose somebody else' : 'Choose who stands in'}
            </ActionButton>
          )}
          {/* Then somebody else gives the final approval, bar the Owner, who may approve it for the team as it is. */}
          {chooses && asked && !viewer.isOwner && (
            <ActionButton tone="quiet" size="sm" disabled={busy} onClick={() => void run(onSet(viewer.me))}>
              I’ll approve it first
            </ActionButton>
          )}
          {chooses && stage.stand_in_status && (
            <ActionButton tone="quiet" size="sm" disabled={busy} onClick={() => void run(onSet(null))}>
              Leave it as it was
            </ActionButton>
          )}
          {asks && (
            <button type="button" className="tap text-label-md text-accent-blue-soft hover:underline" onClick={() => setOpen('ask')}>
              Is {firstApprover(claim)} not available?
            </button>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="rounded-[var(--radius-chip)] bg-error-container px-3 py-2 text-body-sm text-on-error-container">
          {error}
        </p>
      )}
    </section>
  )
}
