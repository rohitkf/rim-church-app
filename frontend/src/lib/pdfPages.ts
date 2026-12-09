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
  // (pdf.js 6 draws fonts without eval at all, so the app's script policy, which has no
  // 'unsafe-eval', needs nothing said here; 4 had to be told isEvalSupported: false.)
  const loading = getDocument({ data: bytes.slice() })
  const doc = await loading.promise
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
      if (!canvas.getContext('2d')) throw new Error('This browser would not give us a canvas to draw on.')
      // On white: a page with no background of its own is paper, not the JPEG's black.
      await page.render({ canvas, viewport, background: '#ffffff' }).promise
      out.push(await new Promise<Blob>((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error('A page could not be drawn.'))), 'image/jpeg', 0.9)))
      page.cleanup()
    }
  } finally {
    // The document is let go by its loading task in pdf.js 6.
    void loading.destroy()
  }
  return out
}
