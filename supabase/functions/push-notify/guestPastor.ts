/**
 * Emails to a guest pastor about a visit (0366): the link to the church's
 * form, which needs no account; a reminder of it; and a thank-you once it
 * comes back, with the link again so they can change it. Whoever keeps the
 * directory presses the button for the first two; the third follows their
 * own sending of the form.
 *
 * Kept apart from index.ts, and free of anything only Deno has, so the
 * app's tests can run it (frontend/src/lib/guestPastorEmail.test.ts).
 */

/** What the database copied onto the email when it was asked for. */
export interface GuestFacts {
  /** "Pastor Godlee Cherian" */
  name: string
  occasion: string | null
  from: string
  to: string
  token: string
  /** Who at the church sent it; null for the thank-you. */
  by: string | null
  /** They have filled the form in for an earlier visit. */
  returning: boolean
}

export type GuestMailKind = 'invite' | 'reminder' | 'received'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Which guest pastor emails a call is about: the database posts `{ guest_pastor: [ids] }`. Anything else is none. */
export function guestIdsFrom(body: unknown): string[] {
  if (typeof body !== 'object' || body === null) return []
  const { guest_pastor } = body as { guest_pastor?: unknown }
  if (!Array.isArray(guest_pastor)) return []
  const out = new Set<string>()
  for (const id of guest_pastor) {
    if (typeof id === 'string' && UUID.test(id)) out.add(id.toLowerCase())
    if (out.size === 200) break
  }
  return [...out]
}

/** The form's address for a visit. */
export function guestFormLink(site: string, token: string): string {
  return `${site.replace(/\/+$/, '')}/guest-form/${encodeURIComponent(token)}`
}

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "5 to 7 June 2027", "30 May to 2 June 2027", "5 June 2027": the days of a visit, as a sentence has them. */
export function visitDays(from: string, to: string): string {
  const [fy, fm, fd] = from.slice(0, 10).split('-').map(Number)
  const [ty, tm, td] = to.slice(0, 10).split('-').map(Number)
  const last = `${td} ${MONTHS[tm - 1]} ${ty}`
  if (from.slice(0, 10) === to.slice(0, 10)) return last
  if (fy === ty && fm === tm) return `${fd} to ${last}`
  if (fy === ty) return `${fd} ${MONTHS[fm - 1]} to ${last}`
  return `${fd} ${MONTHS[fm - 1]} ${fy} to ${last}`
}

/** The email: what it is about in the subject, a few plain lines, and the link. */
export function guestEmail(kind: GuestMailKind, f: GuestFacts, site: string, church: string): { subject: string; text: string; html: string } {
  const link = guestFormLink(site, f.token)
  const days = visitDays(f.from, f.to)
  const what = f.occasion ? `${f.occasion}, ${days}` : days
  const said =
    kind === 'received'
      ? {
          subject: `${church}: thank you, we have your details`,
          headline: 'Thank you. We have your details.',
          more: `They are with the people preparing for your visit (${what}). If anything changes — a flight, a time, something you need — use the same link to change it, up to the end of your visit.`,
          button: 'Change my details',
        }
      : kind === 'reminder'
        ? {
            subject: `${church}: a reminder about your visit, ${days}`,
            headline: 'A gentle reminder about your visit.',
            more: `We are looking forward to having you with us (${what}). When you have a few minutes, please fill in the short form below, so that we can arrange your travel, where you stay and your meals.`,
            button: 'Fill in the form',
          }
        : {
            subject: `${church}: your visit, ${days}`,
            headline: 'We are looking forward to having you with us.',
            more:
              `So that we can host you well (${what}), please fill in the short form below: when you arrive and leave, how you are travelling, where you would like to stay, what you eat, and anything else you need.` +
              (f.returning ? ' What you told us last time is already filled in; please check it and change what is different.' : ''),
            button: 'Fill in the form',
          }
  const why =
    kind === 'received'
      ? 'You are sent this because you filled in the church’s guest form. You do not need an account.'
      : `You are sent this because ${f.by ?? 'the church'} at ${church} is arranging your visit. You do not need an account, and the link is yours alone: please do not pass it on.`
  const text = [`Dear ${f.name},`, said.headline, said.more, `${said.button}: ${link}`, why].join('\n\n')
  const html =
    `<div style="max-width:560px">` +
    `<p style="font:13px/1.4 system-ui,sans-serif;color:#666;margin:0 0 4px">${esc(church)} · Your visit</p>` +
    `<p style="font:15px/1.5 system-ui,sans-serif;color:#333;margin:0 0 8px">Dear ${esc(f.name)},</p>` +
    `<p style="font:600 18px/1.4 system-ui,sans-serif;color:#111;margin:0 0 8px">${esc(said.headline)}</p>` +
    `<p style="font:15px/1.5 system-ui,sans-serif;color:#333;margin:0 0 16px">${esc(said.more)}</p>` +
    `<p style="margin:0 0 20px"><a href="${esc(link)}" style="display:inline-block;background:#0b63ce;color:#fff;text-decoration:none;font:600 15px/1 system-ui,sans-serif;padding:12px 20px;border-radius:999px">${esc(said.button)}</a></p>` +
    `<p style="font:13px/1.5 system-ui,sans-serif;color:#666;margin:0">${esc(why)}</p>` +
    `</div>`
  return { subject: said.subject, text, html }
}
