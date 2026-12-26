import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthContext'
import {
  FINAL_APPROVERS_KEY,
  approverName,
  fetchFinalApprovers,
  removeFinalApprover,
  saveFinalApprover,
  type ApproverRights,
  type FinalApprover,
} from '../lib/finalApprovers'
import { showToast } from '../lib/toast'
import { useErrorText } from '../lib/useErrorText'
import { PersonPicker } from './PersonPicker'
import { ActionButton } from './Surface'
import { ChevronRightIcon } from './icons'
import { Named } from './Named'

/** What somebody newly named starts with: the after-service part, which is what the Owner asked for. */
const STARTS_WITH: ApproverRights = { signs_pre: false, signs_during: false, signs_post: true, may_undo: false }

const RIGHTS: { key: keyof ApproverRights; label: string; part: boolean }[] = [
  { key: 'signs_pre', label: 'Before the service', part: true },
  { key: 'signs_during', label: 'During the service', part: true },
  { key: 'signs_post', label: 'After the service', part: true },
  { key: 'may_undo', label: 'May undo an approval', part: false },
]

/**
 * People named to give the final approval on checklists, beside the team
 * that signs them off (0410).
 *
 * The Owner, 21 December 2026: "I choose which team can do the final
 * approval. But allow to add people as well and what permissions they
 * have". So this sits under that choice: a name box to add somebody, and
 * for each person the parts of a checklist they sign and whether they may
 * take an approval back. The list shows names only; each person's options
 * unfold on a tap (the Owner, the same day: "show the names only and the
 * extra menu or options collapsed by default"). Every tick saves as it is pressed. For whoever may
 * choose the sign-off team (`team.edit` at Everywhere, 0412), as the
 * database holds it.
 */
export function FinalApproversCard() {
  const { session } = useAuth()
  const errorText = useErrorText()
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  // The name box keeps what was typed; a new key empties it after a pick.
  const [pickerKey, setPickerKey] = useState(0)
  // Whose options are unfolded. Nobody's to begin with; somebody just named
  // opens, because the next thing to do is say what they may do.
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set())
  const toggleOpen = (id: string) =>
    setOpened((was) => {
      const now = new Set(was)
      if (!now.delete(id)) now.add(id)
      return now
    })

  const query = useQuery({ queryKey: [...FINAL_APPROVERS_KEY, 'all'], queryFn: fetchFinalApprovers })
  const people = query.data ?? []
  const settle = () => queryClient.invalidateQueries({ queryKey: FINAL_APPROVERS_KEY })

  const save = useMutation({
    mutationFn: ({ userId, rights }: { userId: string; rights: ApproverRights; added?: string }) => saveFinalApprover(userId, rights),
    onSuccess: (_d, { added, userId }) => {
      setError(null)
      if (!added) return
      showToast(`${added} can now give the final approval`)
      setOpened((was) => new Set(was).add(userId))
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not save that.')),
    onSettled: settle,
  })
  const remove = useMutation({
    mutationFn: (a: FinalApprover) => removeFinalApprover(a.user_id),
    onSuccess: (_d, a) => {
      setError(null)
      showToast(`${approverName(a)} no longer gives the final approval`)
    },
    onError: (err: unknown) => setError(errorText(err, 'Could not take them off.')),
    onSettled: settle,
  })
  const busy = save.isPending || remove.isPending

  function toggle(a: FinalApprover, key: keyof ApproverRights) {
    const rights: ApproverRights = { signs_pre: a.signs_pre, signs_during: a.signs_during, signs_post: a.signs_post, may_undo: a.may_undo }
    rights[key] = !rights[key]
    save.mutate({ userId: a.user_id, rights })
  }

  return (
    <section aria-labelledby="final-approvers-title" className="mt-6 border-t border-border-subtle pt-5">
      <h3 id="final-approvers-title" className="text-body-sm font-semibold text-on-surface">
        People who can also give the final approval
      </h3>
      <p className="mt-1 max-w-[65ch] text-label-md text-on-surface-variant">
        Beside the team above. Add a person, then open their name to tick which part of a checklist they sign and whether they may take an
        approval back. They see every team's checklist, and need not be on a team.
      </p>

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-error-container px-3.5 py-2.5 text-body-sm text-on-error-container">
          {error}
        </p>
      )}

      {query.isError ? (
        <p className="mt-3 text-body-sm text-on-surface-variant">Could not load who is named. Reload the page to try again.</p>
      ) : people.length === 0 ? (
        !query.isLoading && <p className="mt-3 text-body-sm text-on-surface-variant">Nobody is named yet. The team above signs alone.</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2" aria-label="People named to give the final approval">
          {people.map((a) => {
            const parts = [a.signs_pre, a.signs_during, a.signs_post].filter(Boolean).length
            const open = opened.has(a.user_id)
            return (
              <li key={a.user_id} className="rounded-[var(--radius-row)] bg-raised hairline">
                {/* The list is names: what each may do folds away until
                    it is asked for (the Owner, 21 December 2026). */}
                <button
                  type="button"
                  onClick={() => toggleOpen(a.user_id)}
                  aria-expanded={open}
                  aria-controls={`final-approver-${a.user_id}`}
                  className="flex min-h-11 w-full items-center justify-between gap-3 rounded-[var(--radius-row)] px-4 py-2.5 text-left"
                >
                  <span className="min-w-0 break-words text-body-sm font-medium text-on-surface"><Named text={approverName(a)} id={a.user_id} /></span>
                  <ChevronRightIcon
                    aria-hidden="true"
                    width={16}
                    height={16}
                    className={`shrink-0 text-on-surface-variant transition-transform ${open ? 'rotate-90' : ''}`}
                  />
                </button>
                {open && (
                  <div id={`final-approver-${a.user_id}`} className="border-t border-border-subtle px-4 pb-3 pt-2.5">
                    <div className="grid grid-cols-1 gap-y-1 sm:flex sm:flex-wrap sm:gap-x-6">
                      {RIGHTS.map((r) => {
                        // Somebody named signs at least one part: the last one stays ticked.
                        const last = r.part && a[r.key] && parts === 1
                        return (
                          <label key={r.key} className="flex items-center gap-2.5 text-body-sm text-on-surface">
                            <input type="checkbox" checked={a[r.key]} disabled={busy || last} onChange={() => toggle(a, r.key)} />
                            <span>{r.label}</span>
                          </label>
                        )
                      })}
                    </div>
                    {parts === 1 && (
                      <p className="mt-1.5 text-label-sm text-on-surface-faint">They sign at least one part. To take the last one away, remove them.</p>
                    )}
                    <div className="mt-2.5">
                      <ActionButton tone="quiet" size="sm" disabled={busy} onClick={() => remove.mutate(a)} aria-label={`Remove ${approverName(a)}`}>
                        Remove
                      </ActionButton>
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-4 max-w-md">
        <p className="mb-1.5 text-label-md font-medium text-on-surface-variant">Add a person</p>
        <PersonPicker
          key={pickerKey}
          label="Add a person who can give the final approval"
          myId={session?.user.id}
          onPick={(p) => {
            setPickerKey((k) => k + 1)
            const name = `${p.first_name} ${p.last_name}`.trim()
            if (people.some((a) => a.user_id === p.id)) {
              showToast(`${name} is already named`)
              return
            }
            save.mutate({ userId: p.id, rights: STARTS_WITH, added: name })
          }}
        />
      </div>
    </section>
  )
}
