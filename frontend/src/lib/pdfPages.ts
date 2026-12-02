import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

/**
 * A PDF's pages as pictures, for looking at in the app (0361): a claim's
 * PDF in its preview. A phone's browser will not show a PDF inside a page —
 * Android's not at all, an iPhone's only its first page — so each page is
 * painted to a canvas by pdf.js and shown as an image, the same on every
 * device.
 *
 * Its own module, loaded only when a preview is opened: pdf.js is large,
 * and nobody pays for it who does not look.
 */
GlobalWorkerOptions.workerSrc = workerUrl

/** Each page as a JPEG, `width` CSS pixels across at the screen's sharpness, in order. At most `max` pages. */
export async function pdfPagesAsImages(bytes: Uint8Array, width: number, max = 40): Promise<Blob[]> {
  // A copy: pdf.js takes the buffer to its worker, and the caller still wants the bytes to download.
  // isEvalSupported off: the app's script policy has no 'unsafe-eval', and fonts are drawn without it.
  const doc = await getDocument({ data: bytes.slice(), isEvalSupported: false }).promise
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  const out: Blob[] = []
  try {
    for (let n = 1; n <= Math.min(doc.numPages, max); n++) {
      const page = await doc.getPage(n)
      const base = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: (width / base.width) * ratio })
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(viewport.width)
      canvas.height = Math.round(viewport.height)
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('This browser would not give us a canvas to draw on.')
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      await page.render({ canvasContext: ctx, viewport }).promise
      out.push(await new Promise<Blob>((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error('A page could not be drawn.'))), 'image/jpeg', 0.9)))
      page.cleanup()
    }
  } finally {
    void doc.destroy()
  }
  return out
}
