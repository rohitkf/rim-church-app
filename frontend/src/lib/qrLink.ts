/**
 * What an item's QR code says, and how a scanned one is read.
 *
 * Since 0365 a label says the item's own label number, "INV-000042", and
 * nothing else: given once by the database, never changed, never used
 * again. It used to say a web address with the item's id on the end, so a
 * phone's camera could open it — and so every sticker leaned on that
 * address lasting (the Owner, 3 December 2026: "robust. Not relying on the
 * URL or anything which could change anytime"). A number leans on nothing:
 * the app's scanner finds the item by it, somebody can type it into the
 * Inventory search off a scuffed sticker, and being a tenth of the length
 * the code itself is coarser and easier to read.
 *
 * Labels printed before that still work. The scanner reads their address
 * for the id inside it, wherever the address points, and the route they
 * name is kept (SCAN_PATH below).
 */

/** An item's label number as the database writes it: INV- and six digits or more. */
const LABEL_CODE = /^INV[\s-]?(\d{6,9})$/i

/** "inv 000042" as the database has it, "INV-000042"; null for anything else. */
export function labelCodeOf(text: string): string | null {
  const hit = text.trim().match(LABEL_CODE)
  return hit ? `INV-${hit[1]}` : null
}

/**
 * What goes in an item's QR code: its label number. An item read before
 * the number existed (an old copy of the app's data) falls back to the
 * address labels used to carry, which the scanner still reads.
 */
export function itemLabelText(item: { id: string; label_code?: string | null }): string {
  return item.label_code ?? itemScanUrl(item.id)
}

/**
 * What a scanned code names: an item by its label number, an item by its
 * id (a label printed before 0365, or an id typed in), or nothing of ours.
 */
export function scanOf(scanned: string): { code: string } | { id: string } | null {
  const code = labelCodeOf(scanned)
  if (code) return { code }
  const id = itemIdFromScan(scanned)
  return id ? { id } : null
}

/**
 * Where a label printed before 0365 lands — and, once printed, a promise.
 *
 * Every such label already stuck to a flight case says this path. Moving the
 * Inventory page, renaming it in Settings › Menu or adding a custom domain
 * changes nothing here, but changing this path or removing its route in
 * App.tsx would turn every printed label into a dead link, silently: the
 * label still scans, the phone opens a page that is not there. So it is
 * pinned by a test (qrLink.test.ts). If a page ever has to move, keep this
 * route as well and send it on.
 */
export const SCAN_PATH = '/inventory/scan'

/**
 * The address a label is printed with, whichever address it was printed from.
 *
 * It was the page's own origin, so a label printed from a preview
 * deployment, or from a laptop running the app locally, carried an
 * address that stops working when that preview goes. The project's own
 * vercel.app address is the one that lasts: it stays attached to the
 * project for as long as the project exists, custom domain or not.
 * `VITE_LABEL_ORIGIN` is there for the day the church wants another.
 */
export const LABEL_ORIGIN: string =
  (import.meta.env.VITE_LABEL_ORIGIN as string | undefined)?.trim() || 'https://rim-church-app.vercel.app'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * What an item's label said before 0365: the lasting address, the pinned
 * path, and the item's id. New labels say itemLabelText() instead.
 */
export function itemScanUrl(itemId: string, origin: string = LABEL_ORIGIN): string {
  return `${origin.replace(/\/+$/, '')}${SCAN_PATH}/${itemId}`
}

/**
 * The item id inside a scanned string, or null if it is not one of ours.
 *
 * Deliberately forgiving about where the code came from — a label printed
 * against a preview deployment still identifies the same item — but strict
 * about the shape, so a stray QR code on a cable box is ignored rather
 * than sending someone to a blank page.
 */
export function itemIdFromScan(scanned: string): string | null {
  const text = scanned.trim()
  if (!text) return null
  if (UUID.test(text)) return text

  const marker = `${SCAN_PATH}/`
  const at = text.indexOf(marker)
  if (at === -1) return null

  const rest = text.slice(at + marker.length)
  const id = rest.split(/[?#/]/)[0]
  return UUID.test(id) ? id : null
}
