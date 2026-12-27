import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ActionButton, Field, Overlay, inputClasses } from './Surface'
import { Named } from './Named'
import { QueryState } from './QueryState'
import { Refused } from './PutRight'
import { CHURCH_CARD_KEY, fetchCardPeople } from '../lib/churchCard'
import { nameMatches } from '../lib/families'

/** Choose who the card is going to, from the people on the card list (0447). */
export function CardNameSheet({ myId, onPick, onClose, busy, refused }: { myId: string; onPick: (id: string) => void; onClose: () => void; busy: boolean; refused: string | null }) {
  const [typed, setTyped] = useState('')
  const people = useQuery({ queryKey: [...CHURCH_CARD_KEY, 'people'], queryFn: fetchCardPeople })
  const others = (people.data ?? []).filter((p) => p.id !== myId)
  const shown = typed.trim() ? others.filter((p) => nameMatches(p.name, typed)) : others

  return (
    <Overlay label="Who are you giving it to?" align="sheet" onDismiss={onClose}>
      <div className="flex max-h-[92dvh] w-full flex-col rounded-t-[var(--radius-card)] bg-surface-lowest p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)] sm:max-w-md sm:rounded-[var(--radius-card)]">
        <h2 className="text-headline-md">Who are you giving it to?</h2>
        <p className="mt-1 text-body-sm text-on-surface-variant">You still have the card until they say yes on their own phone.</p>
        <Field label="Their name" className="mt-4">
          <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" placeholder="Start typing their name" className={inputClasses} />
        </Field>
        <div className="mt-3 min-h-0 flex-1 overflow-y-auto">
          <QueryState isLoading={people.isLoading} error={people.data ? null : people.error} isEmpty={others.length === 0} emptyMessage="Nobody else is on the card list yet.">
            {shown.length === 0 ? (
              <p role="status" className="text-body-sm text-on-surface-variant">
                Nobody on the card list matches “{typed.trim()}”. Whoever keeps the tracker can add them.
              </p>
            ) : (
              <ul className="flex flex-col gap-1">
                {shown.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onPick(p.id)}
                      className="tap w-full break-words rounded-[var(--radius-row)] bg-raised px-4 py-3 text-left text-body-md text-on-surface hover:bg-raised-strong disabled:opacity-50"
                    >
                      <Named text={p.name} id={p.id} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </QueryState>
        </div>
        <Refused text={refused} className="mt-3" />
        <div className="mt-4">
          <ActionButton tone="quiet" onClick={onClose}>
            Cancel
          </ActionButton>
        </div>
      </div>
    </Overlay>
  )
}
