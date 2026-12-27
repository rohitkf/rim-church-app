import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ActionButton, Overlay } from './Surface'
import { QrCode } from './QrCode'
import { QueryState } from './QueryState'
import { Refused } from './PutRight'
import { useConfirmAction } from './ConfirmAction'
import { CHURCH_CARD_KEY, cardCodeText, myCardCode } from '../lib/churchCard'
import { useSaving } from '../lib/useSaving'

/** Somebody's own code (0447), for whoever has the card to scan. A copy gives nobody the card: its owner still says yes. */
export function CardCodeSheet({ myId, onClose }: { myId: string; onClose: () => void }) {
  const queryClient = useQueryClient()
  const key = [...CHURCH_CARD_KEY, 'code', myId]
  const code = useQuery({ queryKey: key, queryFn: () => myCardCode() })
  const saving = useSaving('A new code could not be made. Try again.')
  const { ask, dialog } = useConfirmAction()

  return (
    <Overlay label="My code" align="sheet" onDismiss={onClose}>
      <div className="w-full rounded-t-[var(--radius-card)] bg-surface-lowest p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)] sm:max-w-md sm:rounded-[var(--radius-card)]">
        <h2 className="text-headline-md">My code</h2>
        <p className="mt-1 text-body-sm text-on-surface-variant">Whoever has the card scans this to give it to you. Keep it open: you are asked to say yes here.</p>
        <div className="mt-4">
          <QueryState isLoading={code.isLoading} error={code.data ? null : code.error} isEmpty={false} emptyMessage="">
            {code.data && <QrCode text={cardCodeText(code.data)} label="My code for the church card" className="mx-auto aspect-square w-full max-w-72 overflow-hidden rounded-[var(--radius-chip)]" />}
          </QueryState>
        </div>
        <p className="mt-4 text-body-sm text-on-surface-variant">A copy of it is no use to anybody: you still have to say yes.</p>
        <Refused text={saving.error} className="mt-3" />
        <div className="mt-5 flex flex-wrap gap-2">
          <ActionButton onClick={onClose}>Done</ActionButton>
          <ActionButton
            tone="ghost"
            disabled={saving.busy || !code.data}
            onClick={() =>
              ask({
                title: 'Make a new code?',
                body: 'The one you have now stops working.',
                confirmLabel: 'Make a new code',
                onConfirm: () => void saving.run(async () => queryClient.setQueryData(key, await myCardCode(true)), () => {}),
              })
            }
          >
            Make a new code
          </ActionButton>
        </div>
        {dialog}
      </div>
    </Overlay>
  )
}
