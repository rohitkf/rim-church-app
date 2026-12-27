/**
 * The ticket, by email (0247).
 *
 * Six things. Two are for people who never sign in:
 *
 *   { kind: 'confirm', code }         the ticket just made, to its own address
 *   { kind: 'resend', slug, email }   every live ticket that address holds for
 *                                     that event — "I have lost my ticket"
 *
 * and four are for the church — the caller has to be signed in and hold
 * the right for it (registration_can, 0251), or the answer is no; and for
 * the three about one ticket, somebody given Reception for some events
 * only (0313) has to have been given that ticket's event:
 *
 *   { kind: 'paid', code }            the payment is in: "your ticket is confirmed"
 *   { kind: 'unmatched', code }       nothing matches: "we could not find your payment"
 *   { kind: 'again', code }           the ticket as it stands, once more — after the
 *                                     church corrects an address, or because the
 *                                     first one never arrived (0283)
 *   { kind: 'event_cancelled', event_id }  the event is off: everyone on it, with their refund.
 *                                     Asked again, it writes only to whoever has not been told
 *                                     yet, and it answers how many could not be sent (0438)
 *
 * One more is the database's own, with the service key: { kind: 'sweep' }
 * removes the receipts and pictures nothing points at, every night (0438).
 * Nobody signed in can ask for it, and it sends nothing.
 *
 * Nothing here is ever sent about a registration whose details have been
 * cleared: the address on it is a placeholder.
 *
 * Nothing here takes an address from the caller and sends to it: a confirm
 * goes to the address on the order, and a resend goes to the address asked
 * about, with the tickets *it* holds, or nothing. So the most anybody can do
 * with the anon key is make somebody's own tickets reach them again — and
 * not more than once every ten minutes, which `email_sent_at` keeps (a
 * ticket that has never been emailed is not held back by another that
 * has: quiet.ts). The
 * answer to a resend is the same whether or not an address has a
 * registration, so the list of who is coming cannot be read out of it.
 * That was written here before it was true: a resend answered
 * `sent: false` for an address with no ticket and `sent: true, count: 2`
 * for one with two, and a security review read the list out of it
 * (November 2026, N4). The Owner chose the same answer always, so a resend
 * now says `{ ok: true }` and nothing else, whether it found tickets, sent
 * them, held them for the quiet period, or could not send. The church's kinds
 * are not held to the quiet period: a confirmation a minute after a
 * registration is the point of them.
 *
 * What becomes of each email is kept (0283). Every email gets a reference
 * of its own, sent to Resend as the tag `rim_ref` and written on its orders
 * *before* the email is sent (registration_email_begin), so that whatever
 * Resend says about it — to the registration-email-status function, which
 * reads the same tag — finds the order already holding it. Afterwards
 * registration_email_end stamps the order, or says why Resend refused.
 *
 * One code, two meanings: until a paid order is paid the email calls it a
 * registration, to show at reception to pay; once it is paid, a ticket,
 * to show at the door. An order with no address (a walk-in) gets nothing.
 *
 * Sent through Resend, from REGISTRATION_FROM, with RESEND_API_KEY. Without
 * those two secrets it says so and sends nothing; the ticket page is the
 * ticket either way, the email only carries its link.
 */
import { createClient, type SupabaseClient } from 'jsr:@supabase/supabase-js@2.119.0'
import { heldByQuiet, QUIET_MINUTES, toldSince } from './quiet.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const CHURCH = 'Rehoboth International Ministries'
/** The tag an email's reference travels in; registration-email-status/news.ts reads the same one. */
const REF_TAG = 'rim_ref'

type Kind = 'confirm' | 'resend' | 'paid' | 'unmatched' | 'again' | 'event_cancelled'

interface Ticket {
  attendee_name: string | null
  unit_price_pence: number
  type: { name: string } | null
}
interface EventDate {
  starts_at: string
  ends_at: string | null
  label: string | null
  sort_order: number
}
interface Order {
  id: string
  code: string
  name: string
  email: string | null
  quantity: number
  total_pence: number
  payment_status: string
  payment_method: string | null
  proof_reference: string | null
  refund_status: string | null
  status: string
  email_sent_at: string | null
  anonymised_at: string | null
  tickets: Ticket[]
  date: EventDate | null
  event: {
    id: string
    slug: string
    title: string
    status: string
    location_name: string | null
    address: string | null
    payment_note: string | null
    allow_pay_at_reception: boolean
    attendance: string | null
    join_url: string | null
    join_details: string | null
    cancelled_at: string | null
    cancel_note: string | null
    dates: EventDate[]
  }
}

const ORDER_SELECT =
  'id, code, name, email, quantity, total_pence, payment_status, payment_method, proof_reference, refund_status, status, email_sent_at, anonymised_at, ' +
  'tickets:registration_order_tickets(attendee_name, unit_price_pence, type:registration_ticket_types(name)), ' +
  'date:registration_event_dates(starts_at, ends_at, label, sort_order), ' +
  'event:registration_events(id, slug, title, status, location_name, address, payment_note, allow_pay_at_reception, attendance, join_url, join_details, cancelled_at, cancel_note, dates:registration_event_dates(starts_at, ends_at, label, sort_order))'

const pounds = (pence: number) => `£${(pence / 100).toFixed(2)}`
const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const isPaid = (o: Order) => o.payment_status === 'not_needed' || o.payment_status === 'received' || o.payment_status === 'waived'

/** "Sat 21 Nov 2026, 6:30 pm – 9:00 pm", in the church's own clock. */
function whenWords(d: EventDate, tz: string): string {
  const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: tz })
  const time = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', timeZone: tz })
  const start = `${day(d.starts_at)}, ${time(d.starts_at)}`
  if (!d.ends_at) return start
  const sameDay = day(d.starts_at) === day(d.ends_at)
  return sameDay ? `${start} – ${time(d.ends_at)}` : `${start} – ${day(d.ends_at)}, ${time(d.ends_at)}`
}

const PAYMENT_WORDS: Record<string, string> = {
  not_needed: 'Nothing to pay',
  awaiting: 'Awaiting payment',
  reported: 'Receipt sent — being checked',
  received: 'Paid',
  waived: 'Paid (waived)',
}

/** What the email opens with, by kind and by whether the money is in. */
function opening(kind: Kind, orders: Order[]): { subject: string; lead: string } {
  const first = orders[0]
  const ev = first.event
  const many = orders.length > 1
  const allPaid = orders.every(isPaid)
  if (kind === 'paid') {
    return {
      subject: `Your ticket is confirmed: ${ev.title}`,
      lead: `Thank you — your payment of ${pounds(first.total_pence)} has been received. Here is your ticket.`,
    }
  }
  // Once the event is off, every email about it says so — a ticket asked
  // for again after the cancellation is not "your ticket for the door".
  if (kind === 'event_cancelled' || ev.cancelled_at) {
    return {
      subject: `Cancelled: ${ev.title}`,
      lead: `We are sorry — ${ev.title} has been cancelled.${ev.cancel_note ? ` ${ev.cancel_note}` : ''}`,
    }
  }
  if (kind === 'unmatched') {
    const ref = first.proof_reference ? ` (reference ${first.proof_reference})` : ''
    return {
      subject: `About your payment for ${ev.title}`,
      lead:
        `We could not find a payment matching your registration${ref}. If you did pay, open your registration below and send the receipt again, with the reference your bank or the payment page shows. ` +
        `If not, you can pay from the same page${ev.allow_pay_at_reception ? ', or at reception on the day' : ''}. Your place is still held.`,
    }
  }
  if (allPaid) {
    return {
      subject: many ? `Your tickets for ${ev.title}` : `Your ticket: ${ev.title}`,
      lead: many ? `Here are your tickets for ${ev.title}.` : `You are registered for ${ev.title}. Here is your ticket.`,
    }
  }
  // Still to pay. "Your registration" under a QR code was read as a ticket
  // (the Owner, November 2026), so the subject and the first line say what
  // is owed and that there is no ticket yet. A receipt already sent and
  // being checked is not chased for money again.
  const owing = orders.filter((o) => o.payment_status === 'awaiting')
  if (owing.length === 0) {
    return {
      subject: many ? `Your registrations for ${ev.title}` : `Your registration: ${ev.title}`,
      lead: many
        ? `Here are your registrations for ${ev.title}. Your payment is being checked; each becomes a ticket once it is matched.`
        : `You are registered for ${ev.title}. Your payment is being checked; this becomes your ticket once it is matched.`,
    }
  }
  const owed = pounds(owing.reduce((sum, o) => sum + o.total_pence, 0))
  return {
    subject: `Payment needed: ${ev.title}`,
    lead:
      `You are registered for ${ev.title}, but you do not have a ticket yet. Pay ${owed} to get your ticket` +
      `${many ? 's' : ''} — how to pay is on your registration page, below${ev.allow_pay_at_reception ? ', or you can pay at reception on the day' : ''}. Your place is held until then.`,
  }
}

function ticketEmail(asked: Kind, orders: Order[], siteUrl: string, tz: string): { subject: string; text: string; html: string } {
  const first = orders[0]
  const ev = first.event
  // A cancelled event's email reads as the cancellation whatever was asked for.
  const kind: Kind = ev.cancelled_at ? 'event_cancelled' : asked
  const { subject, lead } = opening(kind, orders)
  const dates = (o: Order) => (o.date ? [o.date] : [...ev.dates].sort((a, b) => a.sort_order - b.sort_order))
  const where = [ev.location_name, ev.address].filter(Boolean).join('\n')

  const blocks = orders.map((o) => {
    const link = `${siteUrl}/ticket/${o.code}`
    const paid = isPaid(o)
    const noun = paid ? 'ticket' : 'registration'
    const lines = o.tickets.map((t) => `${t.type?.name ?? 'Ticket'}${t.attendee_name ? ` · ${t.attendee_name}` : ''} · ${t.unit_price_pence ? pounds(t.unit_price_pence) : 'Free'}`)
    const pay =
      o.total_pence > 0
        ? `Total ${pounds(o.total_pence)} · ${PAYMENT_WORDS[o.payment_status] ?? o.payment_status}` +
          (o.payment_status === 'awaiting'
            ? `\nHow to pay is on your registration page, with ${o.code} as the reference — then send the receipt from there${ev.allow_pay_at_reception ? ', or pay at reception' : ''}.`
            : '')
        : ''
    const cash = !o.payment_method || o.payment_method === 'reception'
    const refund =
      o.refund_status === 'owed'
        ? cash
          ? `Your ${pounds(o.total_pence)} will be refunded. You paid at reception, so please open your ticket and send the bank details to refund it to.`
          : `Your ${pounds(o.total_pence)} will be refunded ${o.payment_method === 'paypal' ? 'through PayPal' : 'to the account you paid from'}, usually within 5–7 working days of being sent; there is nothing you need to do. ` +
            'If it has not come back by then, or you would rather have it in another account, open your ticket and send the bank details to use instead.'
        : ''
    const online = ev.attendance && ev.attendance !== 'in_person'
    // The way in to an online event, only once nothing is left to pay.
    const join = kind !== 'event_cancelled' && online && paid && ev.join_url ? `Join online: ${ev.join_url}${ev.join_details ? `\n${ev.join_details}` : ''}` : ''
    const show =
      kind === 'event_cancelled'
        ? refund || 'There is nothing for you to do.'
        : paid
          ? ev.attendance === 'online'
            ? 'The link to join is on your ticket.'
            : 'Show the QR code on it at the door.'
          : o.payment_status === 'awaiting'
            ? `This is not a ticket yet: ${pounds(o.total_pence)} is still to pay.${ev.allow_pay_at_reception ? ' Paying at reception? Show the code on it there.' : ''}`
            : 'This is not a ticket yet: it becomes one once your payment is matched.'
    const text = [
      `${o.quantity} ${o.quantity === 1 ? 'ticket' : 'tickets'} for ${o.name}`,
      ...lines,
      kind === 'event_cancelled' ? '' : pay,
      join,
      `${paid ? 'Ticket' : 'Registration'} code: ${o.code}`,
      `Your ${noun}: ${link}`,
      show,
    ]
      .filter(Boolean)
      .join('\n')
    const html = `
      <p style="margin:16px 0 4px;font-weight:600">${o.quantity} ${o.quantity === 1 ? 'ticket' : 'tickets'} for ${escape(o.name)}</p>
      <ul style="margin:0 0 8px;padding-left:18px">${lines.map((l) => `<li>${escape(l)}</li>`).join('')}</ul>
      ${pay && kind !== 'event_cancelled' ? `<p style="margin:0 0 8px">${escape(pay).replace(/\n/g, '<br>')}</p>` : ''}
      ${join ? `<p style="margin:0 0 8px"><a href="${escape(ev.join_url!)}" style="color:#0a66ff;font-weight:600">Join online</a>${ev.join_details ? `<br>${escape(ev.join_details).replace(/\n/g, '<br>')}` : ''}</p>` : ''}
      <p style="margin:0 0 8px;font-family:monospace">${paid ? 'Ticket' : 'Registration'} code: ${o.code}</p>
      <p style="margin:12px 0"><a href="${link}" style="display:inline-block;background:#0a66ff;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:600">Open your ${noun}</a></p>
      <p style="margin:0 0 16px;color:#555;font-size:14px">${escape(show)} The link is your ${noun} — keep this email.</p>`
    return { text, html }
  })

  const whenText = dates(first).map((d) => `${whenWords(d, tz)}${d.label ? ` · ${d.label}` : ''}`).join('\n')
  const text = [
    `Hello ${first.name},`,
    '',
    lead,
    '',
    'When:',
    whenText,
    where ? `\nWhere:\n${where}` : '',
    ev.payment_note && kind !== 'paid' ? `\n${ev.payment_note}` : '',
    '',
    ...blocks.map((b) => b.text + '\n'),
    `— ${CHURCH}`,
  ]
    .filter((l) => l !== null)
    .join('\n')
  const html = `<!doctype html><html><body style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#14143a;line-height:1.45;max-width:560px;margin:0 auto;padding:24px 16px">
    <p style="margin:0 0 12px">Hello ${escape(first.name)},</p>
    <p style="margin:0 0 16px">${escape(lead).replace(escape(ev.title), `<strong>${escape(ev.title)}</strong>`)}</p>
    <p style="margin:0 0 4px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#777">When</p>
    <p style="margin:0 0 12px">${escape(whenText).replace(/\n/g, '<br>')}</p>
    ${where ? `<p style="margin:0 0 4px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#777">Where</p><p style="margin:0 0 12px">${escape(where).replace(/\n/g, '<br>')}</p>` : ''}
    ${ev.payment_note && kind !== 'paid' ? `<p style="margin:0 0 12px;color:#555">${escape(ev.payment_note).replace(/\n/g, '<br>')}</p>` : ''}
    ${blocks.map((b) => b.html).join('<hr style="border:0;border-top:1px solid #e5e5ee;margin:8px 0">')}
    <p style="margin:24px 0 0;color:#777;font-size:13px">— ${CHURCH}</p>
  </body></html>`
  return { subject, text, html }
}

type Admin = SupabaseClient

/** The role a token carries. The gateway has checked its signature before this runs (verify_jwt). */
function jwtRole(token: string): string | null {
  const parts = token.split('.')
  if (parts.length !== 3) return null
  try {
    const pad = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const claims = JSON.parse(atob(pad + '='.repeat((4 - (pad.length % 4)) % 4)))
    return typeof claims?.role === 'string' ? claims.role : null
  } catch {
    return null
  }
}

/** Take away the files nothing points at: only the Storage API can, so the database asks for it here. */
async function sweepFiles(admin: Admin): Promise<Response> {
  const { data, error } = await admin.rpc('registration_files_unused')
  if (error) {
    console.error('could not list the files to remove', error.message)
    return json({ ok: false, reason: 'failed' }, 500)
  }
  const files = (data ?? []) as { bucket: string; name: string }[]
  let removed = 0
  for (const bucket of new Set(files.map((f) => f.bucket))) {
    const gone = await admin.storage.from(bucket).remove(files.filter((f) => f.bucket === bucket).map((f) => f.name))
    if (gone.error) console.error('could not remove files', bucket, gone.error.message)
    else removed += gone.data?.length ?? 0
  }
  return json({ ok: true, removed })
}

/** Why Resend would not take an email, in a line the office can read. */
function refusal(status: number, body: string): string {
  let said = ''
  try {
    said = String((JSON.parse(body) as { message?: unknown }).message ?? '')
  } catch {
    said = body
  }
  return `Resend refused it (${status})${said ? `: ${said}` : ''}`.slice(0, 300)
}

/**
 * One email, with its story kept (0283): the orders take the email's
 * reference first, Resend carries it as a tag, and the orders are stamped
 * or told why not. Answers whether Resend took it. Keeping the story never
 * stops the email: if the database will not take a note, it still goes.
 */
async function sendTracked(
  admin: Admin,
  apiKey: string,
  from: string,
  to: string,
  mail: { subject: string; text: string; html: string },
  orderIds: string[],
): Promise<boolean> {
  const ref = crypto.randomUUID()
  const begun = await admin.rpc('registration_email_begin', { p_orders: orderIds, p_ref: ref })
  if (begun.error) console.error('could not note the email before sending', begun.error.message)
  let error: string | null = null
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject: mail.subject, text: mail.text, html: mail.html, tags: [{ name: REF_TAG, value: ref }] }),
    })
    if (!res.ok) {
      const detail = await res.text().catch(() => '')
      console.error('resend refused', res.status, detail.slice(0, 300))
      error = refusal(res.status, detail)
    }
  } catch (err) {
    console.error('could not reach resend', err)
    error = 'Could not reach the email service.'
  }
  const ended = await admin.rpc('registration_email_end', { p_ref: ref, p_error: error })
  if (ended.error) {
    console.error('could not note how the email went', ended.error.message)
    // The quiet ten minutes go by this stamp; keep it even if the story is lost.
    if (!error) await admin.from('registration_orders').update({ email_sent_at: new Date().toISOString() }).in('id', orderIds)
  }
  return error === null
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405)

  const apiKey = Deno.env.get('RESEND_API_KEY')
  const from = Deno.env.get('REGISTRATION_FROM')
  const siteUrl = (Deno.env.get('SITE_URL') ?? 'https://rim-church-app.vercel.app').replace(/\/+$/, '')

  let payload: { kind?: string; code?: string; slug?: string; email?: string }
  try {
    payload = await req.json()
  } catch {
    return json({ error: 'Expected a JSON body.' }, 400)
  }

  // The service role: these rows belong to nobody who signs in.
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey)

  if (payload.kind === 'sweep') {
    const bearer = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
    if (!bearer || (bearer !== serviceKey && jwtRole(bearer) !== 'service_role')) return json({ error: 'Not allowed.' }, 403)
    return await sweepFiles(admin)
  }

  if (!apiKey || !from) return json({ ok: false, reason: 'not configured' })
  const { data: settings } = await admin.from('app_settings').select('timezone').limit(1).maybeSingle()
  const tz = (settings as { timezone?: string } | null)?.timezone ?? 'Europe/London'

  const kind = payload.kind as Kind | undefined
  let orders: Order[] = []
  if (kind === 'confirm' || kind === 'paid' || kind === 'unmatched' || kind === 'again') {
    // Whoever is asking for the church, when somebody is: asked again below, about the event.
    let asking: string | null = null
    if (kind !== 'confirm') {
      // The church's word, from somebody allowed to give it.
      const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
      const { data: who } = token ? await admin.auth.getUser(token) : { data: { user: null } }
      if (!who?.user) return json({ error: 'Sign in first.' }, 401)
      // "Your ticket is confirmed" follows taking the money; "we could not match it" follows approving (0251);
      // the ticket once more follows correcting an address (0283).
      const what = kind === 'paid' ? 'take_payment' : kind === 'again' ? 'email' : 'approve'
      const { data: allowed, error: mayError } = await admin.rpc('registration_can', { uid: who.user.id, what })
      if (mayError) return json({ error: 'Could not check who is asking.' }, 500)
      if (!allowed) return json({ error: 'Sending this is not one of your rights.' }, 403)
      asking = who.user.id
    }
    const code = (payload.code ?? '').trim().toUpperCase()
    if (!/^[A-Z0-9]{12}$/.test(code)) return json({ error: 'That is not a ticket code.' }, 400)
    const { data, error } = await admin.from('registration_orders').select(ORDER_SELECT).eq('code', code).maybeSingle()
    if (error) return json({ error: 'Could not read that ticket.' }, 500)
    if (data) {
      const found = data as unknown as Order
      // Reception for some events only (0313): the right says what they may do, this says
      // where. Somebody kept to the conference does not have the camp's tickets sent again.
      if (asking && found.event?.id) {
        const { data: open, error: openError } = await admin.rpc('registration_event_open', { uid: asking, ev: found.event.id })
        if (openError) return json({ error: 'Could not check who is asking.' }, 500)
        if (!open) return json({ error: 'That event is not one you work Reception for.' }, 403)
      }
      orders = [found]
    }
  } else if (kind === 'event_cancelled') {
    // Everyone on a cancelled event, one email to each address.
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
    const { data: who } = token ? await admin.auth.getUser(token) : { data: { user: null } }
    if (!who?.user) return json({ error: 'Sign in first.' }, 401)
    const { data: allowed } = await admin.rpc('registration_can', { uid: who.user.id, what: 'cancel' })
    if (!allowed) return json({ error: 'Cancelling events is not one of your rights.' }, 403)
    const eventId = (payload as { event_id?: string }).event_id ?? ''
    // The Data API hands back a thousand at most, so a big event is read a page at a time.
    const read: Order[] = []
    for (let start = 0; ; start += 1000) {
      const { data, error } = await admin
        .from('registration_orders')
        .select(ORDER_SELECT)
        .eq('event_id', eventId)
        .not('email', 'is', null)
        .is('anonymised_at', null)
        .order('created_at', { ascending: true })
        .order('id')
        .range(start, start + 999)
      if (error) return json({ error: 'Could not read the registrations.' }, 500)
      read.push(...((data ?? []) as unknown as Order[]))
      if ((data ?? []).length < 1000) break
    }
    const all = read.filter((o) => o.event?.cancelled_at && (o.status === 'confirmed' || o.refund_status === 'owed'))
    const byAddress = new Map<string, Order[]>()
    for (const o of all) {
      const key = o.email!.toLowerCase()
      byAddress.set(key, [...(byAddress.get(key) ?? []), o])
    }
    let sentCount = 0
    let failed = 0
    for (const group of byAddress.values()) {
      if (toldSince(group, group[0].event.cancelled_at!)) continue
      // Stamped before the send, in one statement: of two runs at once, one writes to an address and the other passes it over.
      const { data: took, error: tookError } = await admin
        .from('registration_orders')
        .update({ email_sent_at: new Date().toISOString() })
        .in('id', group.map((o) => o.id))
        .or(`email_sent_at.is.null,email_sent_at.lt.${new Date(group[0].event.cancelled_at!).toISOString()}`)
        .select('id')
      if (!tookError && !took?.length) continue
      const mail = ticketEmail('event_cancelled', group, siteUrl, tz)
      if (!tookError && (await sendTracked(admin, apiKey, from, group[0].email!, mail, group.map((o) => o.id)))) sentCount += 1
      else {
        failed += 1
        // It did not go, so the stamp is given back and the next press writes to them.
        const mine = new Set((took ?? []).map((r) => (r as { id: string }).id))
        for (const o of group.filter((o) => mine.has(o.id))) await admin.from('registration_orders').update({ email_sent_at: o.email_sent_at }).eq('id', o.id)
      }
    }
    return json({ ok: true, sent: sentCount > 0, count: sentCount, failed })
  } else if (kind === 'resend') {
    const slug = (payload.slug ?? '').trim().toLowerCase()
    const email = (payload.email ?? '').trim().toLowerCase()
    if (!slug || !email.includes('@') || email.length > 254) return json({ error: "That doesn't look like an email address." }, 400)
    const { data: ev } = await admin.from('registration_events').select('id').eq('slug', slug).maybeSingle()
    if (ev) {
      const { data, error } = await admin
        .from('registration_orders')
        .select(ORDER_SELECT)
        .eq('event_id', (ev as { id: string }).id)
        .eq('status', 'confirmed')
        .ilike('email', email.replace(/[\\%_]/g, (c) => `\\${c}`))
        .order('created_at', { ascending: true })
      if (error) return json({ error: 'Could not look that up.' }, 500)
      orders = (data ?? []) as unknown as Order[]
    }
  } else {
    return json({ error: 'Unknown kind.' }, 400)
  }

  // A resend is asked about an address by anybody at all, so what happened
  // is not theirs to be told: one answer, whatever was found or sent.
  // Every other kind is asked by somebody who holds the order's code or
  // the church's rights, and is told how it went.
  const said = (body: Record<string, unknown>) => (kind === 'resend' ? json({ ok: true }) : json(body))

  // Nothing to send (no live order, or no address to send to), or — for
  // the attendee's own kinds — sent a moment ago: the same quiet answer.
  orders = orders.filter((o) => o.status === 'confirmed' && o.event && o.email && !o.anonymised_at)
  let claimed: string[] = []
  if (orders.length === 0) return said({ ok: true, sent: false })
  if (kind === 'confirm' || kind === 'resend') {
    // Held only when every ticket here was emailed in the last ten minutes:
    // one that never has been is sent, whatever went to the address before (quiet.ts).
    if (heldByQuiet(orders, Date.now())) return said({ ok: true, sent: false })
    // Take the quiet period before the send, in one statement, so two asks
    // that arrive together cannot both pass the check above (0331): whoever
    // stamps the tickets first sends, and the other finds them stamped.
    const quietFrom = new Date(Date.now() - QUIET_MINUTES * 60_000).toISOString()
    const { data: took, error: tookError } = await admin
      .from('registration_orders')
      .update({ email_sent_at: new Date().toISOString() })
      .in('id', orders.map((o) => o.id))
      .or(`email_sent_at.is.null,email_sent_at.lte.${quietFrom}`)
      .select('id')
    if (tookError) return said({ ok: false, reason: 'not sent' })
    if (!took || took.length === 0) return said({ ok: true, sent: false })
    claimed = took.map((r) => (r as { id: string }).id)
  }

  const to = orders[0].email!
  const mail = ticketEmail(kind, orders, siteUrl, tz)
  const sent = await sendTracked(admin, apiKey, from, to, mail, orders.map((o) => o.id))
  if (!sent) {
    // It did not go, so the quiet period it took is given back.
    for (const o of orders.filter((o) => claimed.includes(o.id))) {
      await admin.from('registration_orders').update({ email_sent_at: o.email_sent_at }).eq('id', o.id)
    }
    return said({ ok: false, reason: 'not sent' })
  }
  return said({ ok: true, sent: true, count: orders.length })
})
