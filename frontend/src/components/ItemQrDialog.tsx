import { useEffect, useState } from 'react'
import { Overlay } from './Surface'
import { qrModules } from '../lib/qrMatrix'
import { QrSvg } from './QrCode'
import { itemLabelText } from '../lib/qrLink'
import { LabelSheetDialog } from './LabelSheetDialog'
import type { InventoryItem } from '../lib/types'

/**
 * One item's QR code, on screen and on paper.
 *
 * The code carries the item's own label number and nothing else (0365):
 * no web address, so nothing on a sticker can go stale. It is scanned in
 * the app (Inventory, Scan) or typed into the search. The printed sticker
 * repeats the number, the brand, the product and the serial, because a
 * label that only works when the code scans is a label that stops working
 * the day it gets scuffed.
 */
export function ItemQrDialog({ item, onClose }: { item: InventoryItem; onClose: () => void }) {
  const [modules, setModules] = useState<boolean[][] | null>(null)
  const [printing, setPrinting] = useState(false)
  // The item's own label number — see lib/qrLink.
  const url = itemLabelText(item)

  useEffect(() => {
    let live = true
    void qrModules(url).then((m) => {
      if (live) setModules(m)
    })
    return () => {
      live = false
    }
  }, [url])

  return (
    <Overlay label={`QR code for ${item.name}`} align="sheet" onDismiss={onClose}>
      <div className="w-full rounded-t-[var(--radius-card)] bg-surface-lowest p-6 shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)] sm:max-w-md sm:rounded-[var(--radius-card)]">
        <h2 className="text-headline-md">{item.name}</h2>
        <p className="mt-1 font-mono text-label-sm text-on-surface-variant">
          {item.asset_tag ?? 'No asset tag'}
        </p>

        <div className="mt-5 flex justify-center">
          {modules ? (
            <QrSvg modules={modules} className="h-56 w-56 rounded-[var(--radius-chip)]" label="QR code for this item" />
          ) : (
            <div className="h-56 w-56 animate-pulse rounded-[var(--radius-chip)] bg-raised" />
          )}
        </div>

        <p className="mt-4 break-all text-center font-mono text-body-lg font-semibold text-on-surface">{url}</p>
        <p className="mt-2 text-center text-label-sm text-on-surface-variant">
          This item’s own number, which never changes. Scan the code in the app (Inventory, then Scan), or type the number into the search. It holds no web
          address, so it keeps working whatever happens to the app’s address.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="tap rounded-full hairline px-4 py-2.5 text-body-sm font-medium text-on-surface"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => setPrinting(true)}
            className="tap rounded-full bg-primary px-4 py-2.5 text-body-sm font-semibold text-on-primary hover:opacity-90"
          >
            Preview label
          </button>
        </div>
      </div>
      {printing && <LabelSheetDialog items={[item]} onClose={() => setPrinting(false)} />}
    </Overlay>
  )
}
