import { useCallback, useRef, useState } from 'react'
import { ActionButton, Overlay } from './Surface'
import { Refused } from './PutRight'
import { cardCodeOf } from '../lib/churchCard'
import { useQrCamera } from '../lib/qrCamera'

/** Point the camera at the other person's code to give them the card (0447). It stays open until one is taken. */
export function CardScanSheet({ onCode, onByName, onClose, refused }: { onCode: (code: string) => Promise<boolean>; onByName: () => void; onClose: () => void; refused: string | null }) {
  const video = useRef<HTMLVideoElement | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  // The same code stays in front of the camera after it has been refused: once is enough to be told.
  const last = useRef('')

  const onText = useCallback(
    (text: string) => {
      if (text === last.current) return
      last.current = text
      const code = cardCodeOf(text)
      if (!code) return setNote('That is not somebody’s card code. Ask them to press “Show my code” on this page.')
      setNote(null)
      setSending(true)
      void onCode(code).then((taken) => {
        if (!taken) setSending(false)
      })
    },
    [onCode],
  )
  const phase = useQrCamera(video, onText, !sending)

  return (
    <Overlay label="Scan their code" align="sheet" onDismiss={onClose}>
      <div className="w-full rounded-t-[var(--radius-card)] bg-surface-lowest p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)] sm:max-w-md sm:rounded-[var(--radius-card)]">
        <h2 className="text-headline-md">Scan their code</h2>
        <p className="mt-1 text-body-sm text-on-surface-variant">Ask them to open this page and press “Show my code”.</p>
        <div className="relative mt-4 aspect-square w-full overflow-hidden rounded-[var(--radius-chip)] bg-black">
          <video ref={video} playsInline muted className="h-full w-full object-cover" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-8 rounded-[var(--radius-chip)] shadow-[0_0_0_2px_rgba(255,255,255,0.65)]" />
          {(phase !== 'scanning' || sending) && (
            <p role="status" className="absolute inset-0 flex items-center justify-center bg-black/60 px-6 text-center text-body-sm text-white/90">
              {sending
                ? 'Sending…'
                : phase === 'starting'
                  ? 'Starting the camera…'
                  : phase === 'denied'
                    ? 'The camera was refused. Allow it for this site, or search for their name instead.'
                    : 'This browser will not give the page a camera. Search for their name instead.'}
            </p>
          )}
        </div>
        {note && (
          <p role="status" className="mt-3 text-body-sm text-accent-orange-soft">
            {note}
          </p>
        )}
        <Refused text={refused} className="mt-3" />
        <div className="mt-5 flex flex-wrap gap-2">
          <ActionButton tone="quiet" onClick={onByName}>
            Search by name
          </ActionButton>
          <ActionButton tone="ghost" onClick={onClose}>
            Cancel
          </ActionButton>
        </div>
      </div>
    </Overlay>
  )
}
