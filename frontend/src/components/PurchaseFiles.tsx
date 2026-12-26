import { useState } from 'react'
import { RECEIPT_ACCEPT, RECEIPT_MAX_BYTES, receiptKind, shortFileName } from '../lib/expenses'
import { FileButton } from './FileButton'
import { Refused } from './PutRight'

/** Photos, screenshots and PDFs for a purchase request, with what was chosen and a way to take each off. */
export function PurchaseFilePick({ files, onChange, label, disabled }: { files: File[]; onChange: (files: File[]) => void; label: string; disabled?: boolean }) {
  const [wrong, setWrong] = useState<string | null>(null)
  return (
    <div className="flex flex-col items-start gap-2">
      {files.length > 0 && (
        <ul className="flex max-w-full flex-wrap gap-2">
          {files.map((f, i) => (
            <li key={`${f.name}-${f.lastModified}-${f.size}`} className="flex max-w-full items-center gap-1 rounded-full bg-raised-strong py-1 pl-3 pr-1 text-label-md text-on-surface">
              <span className="min-w-0 truncate">{shortFileName(f.name)}</span>
              <button
                type="button"
                disabled={disabled}
                aria-label={`Take off ${f.name}`}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-on-surface-variant hover:bg-raised"
                onClick={() => onChange(files.filter((_, j) => j !== i))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <FileButton
        accept={RECEIPT_ACCEPT}
        multiple
        disabled={disabled}
        label={files.length ? 'Add another' : label}
        onFiles={(list) => {
          // A photo is made smaller on its way up; a PDF goes as it is.
          const why = (f: File) =>
            !receiptKind(f) ? `${f.name} is not a photo, a screenshot or a PDF.` : receiptKind(f) === 'pdf' && f.size > RECEIPT_MAX_BYTES ? `${f.name} is over 5 MB.` : null
          setWrong(list.map(why).filter(Boolean).join(' ') || null)
          onChange([...files, ...list.filter((f) => !why(f))])
        }}
      />
      <Refused text={wrong} />
    </div>
  )
}
