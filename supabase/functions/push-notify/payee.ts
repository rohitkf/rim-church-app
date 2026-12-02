/**
 * Emails to a guest about their expense claim (0358): somebody who is not
 * in the app — a visiting preacher, a guest musician — whose claim carries
 * their address. One email a step that matters to them (sent, approved,
 * paid, not approved, withdrawn), each with the link to the plain status
 * page, which needs no account — where, since 0360, they check their
 * details and confirm them — and their copy of the claim as a PDF.
 *
 * Kept apart from index.ts, and free of anything only Deno has, so the
 * app's tests can run it (frontend/src/lib/payeeEmail.test.ts).
 */

/** What the database copied onto the email when the claim moved. */
export interface PayeeFacts {
  number: number
  payee: string
  raised_by: string
  amount: string
  what_for: string
  token: string
  account_last4: string
}

export type PayeeKind = 'sent' | 'approved' | 'paid' | 'not_approved' | 'withdrawn'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Which guest emails a call is about: the database posts `{ payee: [ids] }`. Anything else is none. */
export function payeeIdsFrom(body: unknown): string[] {
  if (typeof body !== 'object' || body === null) return []
  const { payee } = body as { payee?: unknown }
  if (!Array.isArray(payee)) return []
  const out = new Set<string>()
  for (const id of payee) {
    if (typeof id === 'string' && UUID.test(id)) out.add(id.toLowerCase())
    if (out.size === 200) break
  }
  return [...out]
}

/** The status page's address for a claim. */
export function statusLink(site: string, token: string): string {
  return `${site.replace(/\/+$/, '')}/claim/${encodeURIComponent(token)}`
}

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** What happened, in a line, and a word for the subject. */
function said(kind: PayeeKind, f: PayeeFacts): { headline: string; word: string; more: string } {
  const first = f.raised_by.split(' ')[0] || f.raised_by
  switch (kind) {
    case 'sent':
      return {
        headline: `${f.raised_by} has sent an expense claim for you.`,
        word: 'sent',
        more:
          'It is with the church to check and approve. Please check the name, the amount and your bank details on its page, and confirm them if they are right — or say if anything is wrong. It does not hold up the payment. You will be emailed when it is approved and when it is paid.',
      }
    case 'approved':
      return { headline: 'Your expense claim has been approved.', word: 'approved', more: 'It will be paid soon. You will be emailed when it is.' }
    case 'paid':
      return {
        headline: 'Your expense claim has been paid.',
        word: 'paid',
        more: `${f.amount} has been paid into the account ending ${f.account_last4}. It can take a working day or two to show.`,
      }
    case 'not_approved':
      return { headline: 'Your expense claim was not approved.', word: 'not approved', more: `${first} can tell you more.` }
    case 'withdrawn':
      return { headline: 'Your expense claim has been withdrawn.', word: 'withdrawn', more: `Nothing more will happen with it. ${first} can tell you more.` }
  }
}

/** The email: a subject that says which claim and where it stands, the facts, and the link (none once withdrawn). */
export function payeeEmail(kind: PayeeKind, f: PayeeFacts, site: string, church: string, pdf = false): { subject: string; text: string; html: string } {
  const { headline, word, more } = said(kind, f)
  const link = kind === 'withdrawn' ? null : statusLink(site, f.token)
  // On a new claim the page is where they check and confirm (0360); after that, where it stands.
  const button = kind === 'sent' ? 'Check and confirm your details' : 'See where it stands'
  const attached = !pdf ? '' : kind === 'paid' ? 'Your payment confirmation is attached as a PDF, for your records.' : 'A copy of the claim is attached as a PDF.'
  const why = `You are sent this because ${f.raised_by} gave this address for the claim. You do not need an account.`
  const lines: [string, string][] = [
    ['Claim', `${f.number}`],
    ['For', f.payee],
    ['Amount', f.amount],
    ['What for', f.what_for],
  ]
  const subject = `${church}: your expense claim for ${f.amount} — ${word}`
  const text = [
    `Dear ${f.payee},`,
    headline,
    more,
    lines.map(([k, v]) => `${k}: ${v}`).join('\n'),
    attached,
    link ? `${button}: ${link}` : '',
    why,
  ]
    .filter(Boolean)
    .join('\n\n')
  const cell = 'padding:6px 12px 6px 0;font:15px/1.45 system-ui,sans-serif;vertical-align:top'
  const html =
    `<div style="max-width:560px">` +
    `<p style="font:13px/1.4 system-ui,sans-serif;color:#666;margin:0 0 4px">${esc(church)} · Expense claim</p>` +
    `<p style="font:15px/1.5 system-ui,sans-serif;color:#333;margin:0 0 8px">Dear ${esc(f.payee)},</p>` +
    `<p style="font:600 18px/1.4 system-ui,sans-serif;color:#111;margin:0 0 8px">${esc(headline)}</p>` +
    `<p style="font:15px/1.5 system-ui,sans-serif;color:#333;margin:0 0 16px">${esc(more)}</p>` +
    `<table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:0 0 16px">${lines
      .map(([k, v]) => `<tr><td style="${cell};color:#666;white-space:nowrap">${esc(k)}</td><td style="${cell};color:#111">${esc(v)}</td></tr>`)
      .join('')}</table>` +
    (attached ? `<p style="font:15px/1.5 system-ui,sans-serif;color:#333;margin:0 0 16px">${esc(attached)}</p>` : '') +
    (link
      ? `<p style="margin:0 0 20px"><a href="${esc(link)}" style="display:inline-block;background:#0b63ce;color:#fff;text-decoration:none;font:600 15px/1 system-ui,sans-serif;padding:12px 20px;border-radius:999px">${esc(button)}</a></p>`
      : '') +
    `<p style="font:13px/1.5 system-ui,sans-serif;color:#666;margin:0">${esc(why)}</p>` +
    `</div>`
  return { subject, text, html }
}
