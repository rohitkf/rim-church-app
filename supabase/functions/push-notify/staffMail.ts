/**
 * Emails about a claim that has been paid (0416) and a purchase request at
 * each step (0417), to the people the database names: the final approvers,
 * a team's Heads, the Secondary Approvers, the Purchasing Team, the Church
 * Office and the Pastors. The database writes each one whole — who it is
 * to, its subject, its lines and its files — so there is nothing to decide
 * here but how it looks.
 *
 * Kept apart from index.ts, and free of anything only Deno has, so the
 * app's tests can run it (frontend/src/lib/staffMail.test.ts).
 */

/** What the database wrote for one email. */
export interface StaffFacts {
  subject: string
  headline: string
  lines: [string, string][]
  button: string
  /** Where the button goes, on the app's own site. */
  path: string
  why: string
}

/** Where a file on one may be kept. Nothing else is read, whatever a row says. */
export const STAFF_BUCKETS = ['expense-receipts', 'purchase-files']

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Which of these emails a call is about: the database posts `{ mail: [ids] }`. Anything else is none. */
export function staffMailIdsFrom(body: unknown): string[] {
  if (typeof body !== 'object' || body === null) return []
  const { mail } = body as { mail?: unknown }
  if (!Array.isArray(mail)) return []
  return [...new Set(mail.filter((id): id is string => typeof id === 'string' && UUID.test(id)).map((id) => id.toLowerCase()))].slice(0, 200)
}

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** The email. `files` is how many are attached, `left` how many would not fit and are in the app, `pdf` whether the claim is with them. */
export function staffEmail(
  f: StaffFacts,
  site: string,
  church: string,
  { files = 0, left = 0, pdf = false }: { files?: number; left?: number; pdf?: boolean } = {},
): { subject: string; text: string; html: string } {
  const link = `${site.replace(/\/+$/, '')}${f.path.startsWith('/') ? f.path : '/'}`
  const attached = [
    pdf ? 'The whole claim is attached as a PDF, with its receipts.' : '',
    files > 0 ? (files === 1 ? 'One file is attached.' : `${files} files are attached.`) : '',
    left > 0 ? (left === 1 ? 'One more file was too big to attach and is in the app.' : `${left} more files were too big to attach and are in the app.`) : '',
  ]
    .filter(Boolean)
    .join(' ')
  const text = [f.headline, f.lines.map(([k, v]) => `${k}: ${v}`).join('\n'), attached, `${f.button}: ${link}`, f.why].filter(Boolean).join('\n\n')
  const cell = 'padding:6px 12px 6px 0;font:15px/1.45 system-ui,sans-serif;vertical-align:top'
  const html =
    `<div style="max-width:560px">` +
    `<p style="font:13px/1.4 system-ui,sans-serif;color:#666;margin:0 0 4px">${esc(church)}</p>` +
    `<p style="font:600 18px/1.4 system-ui,sans-serif;color:#111;margin:0 0 16px">${esc(f.headline)}</p>` +
    `<table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:0 0 16px">${f.lines
      .map(([k, v]) => `<tr><td style="${cell};color:#666">${esc(k)}</td><td style="${cell};color:#111;white-space:pre-line;word-break:break-word">${esc(v)}</td></tr>`)
      .join('')}</table>` +
    (attached ? `<p style="font:15px/1.5 system-ui,sans-serif;color:#333;margin:0 0 16px">${esc(attached)}</p>` : '') +
    `<p style="margin:0 0 20px"><a href="${esc(link)}" style="display:inline-block;background:#0b63ce;color:#fff;text-decoration:none;font:600 15px/1 system-ui,sans-serif;padding:12px 20px;border-radius:999px">${esc(f.button)}</a></p>` +
    `<p style="font:13px/1.5 system-ui,sans-serif;color:#666;margin:0">${esc(f.why)}</p>` +
    `</div>`
  // A subject is one line, whatever somebody typed into what is needed.
  return { subject: f.subject.replace(/\s+/g, ' ').trim(), text, html }
}
