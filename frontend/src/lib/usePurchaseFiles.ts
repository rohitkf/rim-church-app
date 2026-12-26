import { useState } from 'react'
import { attachPurchaseFile, type PurchaseFileKind } from './purchases'

/** Files chosen and not up yet. Each leaves the list once it is on the request, so trying again never puts one there twice. */
export function usePurchaseFiles() {
  const [files, setFiles] = useState<File[]>([])
  /** Whether any went up from here: the request itself is read again a moment later. */
  const [sent, setSent] = useState(false)
  return {
    files,
    setFiles,
    sent,
    send: async (requestId: string, kind: PurchaseFileKind) => {
      for (const file of files) {
        await attachPurchaseFile(requestId, file, kind)
        setSent(true)
        setFiles((was) => was.filter((f) => f !== file))
      }
    },
  }
}
