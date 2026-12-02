import { useEffect, useRef, useState } from 'react'
import { ActionButton, Overlay } from './Surface'
import { claimPdfFileName, fetchClaimPdf } from '../lib/expenses'
import { downloadFile } from '../lib/downloadFile'
import { useErrorText } from '../lib/useErrorText'

/**
 * A claim's PDF, looked at in the app before it is downloaded (0361): the
 * same document the claims emails carry and Download PDF saves — its
 * details, who checked, approved and paid it, the account, the declaration,
 * its history, and every receipt on a page of its own. Each page is shown
 * as a picture, so it looks the same on a phone as on a computer.
 */
export function ClaimPdfPreview({ claimId, number, onClose }: { claimId: string; number: number; onClose: () => void }) {
  const errorText = useErrorText()
  const box = useRef<HTMLDivElement>(null)
  const [bytes, setBytes] = useState<Uint8Array | null>(null)
  const [pages, setPages] = useState<string[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    const urls: string[] = []
    void (async () => {
      try {
        const pdf = await fetchClaimPdf(claimId)
        if (!live) return
        setBytes(pdf)
        const width = Math.max(280, Math.min(box.current?.clientWidth ?? 600, 900))
        const { pdfPagesAsImages } = await import('../lib/pdfPages')
        const images = await pdfPagesAsImages(pdf, width)
        if (!live) return
        for (const b of images) urls.push(URL.createObjectURL(b))
        setPages(urls)
      } catch (err) {
        if (live) setError(errorText(err, 'The PDF could not be shown. Try again in a moment.'))
      }
    })()
    return () => {
      live = false
      for (const u of urls) URL.revokeObjectURL(u)
    }
  }, [claimId, errorText])

  return (
    <Overlay label={`Expense claim ${number} as a PDF`} align="sheet" onDismiss={onClose}>
      <div className="flex max-h-[92dvh] w-full flex-col rounded-t-[var(--radius-card)] bg-surface-lowest shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)] sm:max-w-3xl sm:rounded-[var(--radius-card)]">
        <div className="px-6 pt-6">
          <h2 className="text-headline-md">Expense claim {number}</h2>
          <p className="mt-1 text-body-sm text-on-surface-variant">
            {pages ? `${pages.length} ${pages.length === 1 ? 'page' : 'pages'}, as it is emailed and downloaded.` : 'The PDF, as it is emailed and downloaded.'}
          </p>
        </div>

        <div ref={box} className="mt-4 min-h-0 flex-1 overflow-y-auto px-6">
          {error ? (
            <p role="alert" className="rounded-xl bg-error-container px-3.5 py-2.5 text-body-sm text-on-error-container">
              {error}
            </p>
          ) : pages ? (
            <ol className="flex flex-col gap-4 pb-2" aria-label="Pages">
              {pages.map((src, i) => (
                <li key={src}>
                  <img
                    src={src}
                    alt={`Page ${i + 1} of ${pages.length}`}
                    className="mx-auto w-full rounded-[var(--radius-chip)] shadow-[var(--shadow-ambient)] ring-1 ring-black/10"
                  />
                </li>
              ))}
            </ol>
          ) : (
            <div role="status" aria-label="Drawing the PDF" className="mx-auto aspect-[595/842] w-full animate-pulse rounded-[var(--radius-chip)] bg-raised" />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 px-6 py-5">
          <ActionButton disabled={!bytes} onClick={() => bytes && downloadFile(bytes, claimPdfFileName(number), 'application/pdf')}>
            Download PDF
          </ActionButton>
        </div>
      </div>
    </Overlay>
  )
}
