/**
 * Send Web Push messages for a batch of notification rows.
 *
 * Called by the database when a transaction that wrote to
 * `public.notifications` commits (0291), with the ids of everything it
 * wrote, so the same rows that light the bell in the app also reach the
 * phones of people who have it shut. One call for forty people, not
 * forty: it asks the database once what is going where (`push_batch`,
 * 0290) and sends a few at a time.
 *
 * Deploy:
 *   supabase functions deploy push-notify        (two files: this and batch.ts)
 *   supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:you@example.org
 * The database finds this function through two secrets in Vault,
 * `push_notify_url` and `push_notify_key`; migration 0291 says how they
 * are given on a new database. There is no webhook in the dashboard to
 * make any more.
 *
 * It answers when it has finished, and what it answers is what happened:
 * `{ sent, removed, failed }`. A push a phone's push service refused is
 * also written to App Health (`push_note_failures`), which until 0290
 * nothing could see.
 */
import webpush from 'npm:web-push@3.6.7'
import { createClient } from 'jsr:@supabase/supabase-js@2.119.0'
import { byDevice, endpointIsSane, failureLine, idsFrom, inPool, isGone, reasonFor, type Waiting } from './batch.ts'
import { PDFDocument, StandardFonts, rgb } from 'npm:pdf-lib@1.17.1'
import { payeeEmail, payeeIdsFrom, statusLink, type PayeeFacts, type PayeeKind } from './payee.ts'
import { guestEmail, guestIdsFrom, type GuestFacts, type GuestMailKind } from './guestPastor.ts'
import { STAFF_BUCKETS, staffEmail, staffMailIdsFrom, type StaffFacts } from './staffMail.ts'
import { claimPdf, claimPdfName, type PdfFacts, type PdfReader, type PdfReceipt } from './claimPdf.ts'

// Kept in step with frontend/src/lib/notificationLink.ts. Two copies is the
// price of the sender living in Deno and the app in the browser; a type
// missing here still sends, it just lands on the dashboard.
//
// It has already drifted once — `team_poll` was added to the app and not to
// this list, so a poll would have buzzed a phone and then dropped whoever
// tapped it on the dashboard rather than in the room the question was asked
// in. Anything added to the app's list belongs here too. It drifted a
// second time (rota_dropout and the two availability-change types), so
// frontend/src/lib/notificationLink.test.ts now reads this file and fails
// the build when the two disagree.
const NOTIFICATIONS: Record<string, { label: string; href: string }> = {
  message: { label: 'New message board post', href: '/messages' },
  team_chat: { label: 'New message in your team chat', href: '/team-chat' },
  rota_release_request: { label: 'A team has asked to borrow one of your volunteers', href: '/rota' },
  rota_release_approved: { label: 'Your rota release request was approved', href: '/rota' },
  rota_release_denied: { label: 'Your rota release request was denied', href: '/rota' },
  team_join_requested: { label: 'Someone has asked to join your team', href: '/departments' },
  team_join_approved: { label: 'You have been added to a team', href: '/departments' },
  team_join_declined: { label: 'Your request to join a team was declined', href: '/departments' },
  availability_reminder: { label: 'Can you serve? Your team is waiting on you', href: '/availability' },
  checklist_reminder: { label: 'Your service checklist still has something on it', href: '/checklists' },
  team_alert: { label: 'A message from your team', href: '/team-chat' },
  announcement: { label: 'A message from the church', href: '/' },
  team_poll: { label: 'There is a poll for you', href: '/polls' },
  church_update: { label: 'News from the church', href: '/updates' },
  service_issue: { label: 'An issue has been raised for your team', href: '/issues' },
  feedback_received: { label: 'New feedback about the app', href: '/feedback' },
  feedback_answered: { label: 'Your feedback has an answer', href: '/feedback' },
  church_feedback_received: { label: 'New church feedback', href: '/church-feedback' },
  church_feedback_answered: { label: 'Your church feedback has an answer', href: '/church-feedback' },
  family_link_request: { label: 'Somebody has added you to their family', href: '/' },
  family_link_answered: { label: 'Your family request was answered', href: '/settings/profile' },
  tour_pushed: { label: 'A tour of the app is waiting for you', href: '/' },
  stage_template_request: { label: 'Somebody wants to keep a stage layout as a template', href: '/settings/stage' },
  stage_template_decided: { label: 'Your stage template request was answered', href: '/stage' },
  stage_move_request: { label: 'Somebody wants to move a locked block on a stage layout', href: '/stage' },
  stage_move_decided: { label: 'Your request to move a block was answered', href: '/stage' },
  mention: { label: 'Someone mentioned you', href: '/messages' },
  team_mention: { label: 'Someone mentioned you in your team chat', href: '/team-chat' },
  rota_dropout: { label: 'Somebody has dropped off your rota', href: '/rota' },
  availability_change_request: {
    label: 'Somebody is asking to change their answer',
    href: '/availability',
  },
  availability_change_decision: {
    label: 'Your request to change your answer was answered',
    href: '/availability',
  },
  availability_closed: { label: 'Answers have closed for a service', href: '/availability' },
  clock_in_reminder: { label: 'Clock in when you arrive', href: '/' },
  clock_in_request: { label: 'Somebody is asking to be clocked in', href: '/' },
  clock_in_decided: { label: 'Your request to be clocked in was answered', href: '/' },
  on_my_way_ask: { label: 'Tell your team when you will be there', href: '/' },
  on_my_way_change: { label: 'Somebody on your team has said whether they are coming', href: '/' },
  session_assigned: { label: 'You are on a session of a service', href: '/' },
  session_description: { label: 'There is a description for you about your session', href: '/' },
  celebration_wish: { label: 'Somebody wished you a happy day', href: '/' },
  expense_claim: { label: 'An expense claim', href: '/expenses' },
  purchase_request: { label: 'A purchase request', href: '/purchases' },
  church_card: { label: 'About the church card', href: '/church-card' },
  call_request: { label: 'Somebody asked the Pastor to call them', href: '/calls' },
  diary_booking: { label: 'About a meeting in the Pastor’s diary', href: '/diary' },
  guest_pastor: { label: 'A guest pastor has sent their form', href: '/guest-pastors' },
  prayer_private: { label: 'A private prayer request has come in', href: '/prayer?tab=inbox' },
  prayer_assigned: { label: 'You have been asked to pray for somebody', href: '/prayer?tab=assigned' },
  prayer_listed: { label: 'A request was added to a prayer list you are on', href: '/prayer?tab=lists' },
  prayer_update: { label: 'An update on a request you are praying for', href: '/prayer' },
  prayer_answered: { label: 'A prayer you were praying for has been answered', href: '/prayer?tab=testimonies' },
  location_prompt: { label: 'Please allow location for the app', href: '/location' },
  setup_prompt: { label: 'A few things are left to set up in the app', href: '/' },
  registration_sold_out: { label: 'A ticket type has sold out', href: '/registrations' },
  registration_message: { label: 'Somebody asked for help with an event', href: '/registrations' },
  call_time: { label: 'When your team is due in', href: '/rota' },
  health_note: { label: 'Something in the app has failed', href: '/settings/health' },
  ownership_offered: { label: 'You have been offered ownership of the app', href: '/volunteers' },
  ownership_accepted: { label: 'Your offer of ownership was accepted', href: '/volunteers' },
  ownership_declined: { label: 'Your offer of ownership was declined', href: '/volunteers' },
}

/*
 * What a person may turn off for themselves (`push_preferences`, 0185) is
 * the database's to apply now: `push_batch()` leaves out a board post or a
 * team chat line for whoever has switched that kind off, and everything
 * for a blocked account (0279). Every other kind always pushes, and so
 * does a kind nobody has listed: a new notification is far more likely to
 * matter than not, and silence would be the harder failure to notice.
 */

/** How many devices are being sent to at once. */
const SENDS_AT_ONCE = 16

/** How long one push service gets before it is counted as not answering. One that hangs must not hold the batch. */
const SEND_TIMEOUT_MS = 10_000

const VAPID_PUBLIC_KEY = Deno.env.get('VAPID_PUBLIC_KEY')
const VAPID_PRIVATE_KEY = Deno.env.get('VAPID_PRIVATE_KEY')
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:admin@example.org'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  // The service role, because reaching someone's devices means reading rows
  // that belong to them — which is exactly what RLS forbids the client.
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

Deno.serve(async (req) => {
  // Only the database may ask for a push.
  //
  // `verify_jwt` is not enough on its own: it accepts any JWT this project
  // signed, and the anon key is one of those — it ships in the frontend
  // bundle for anyone to read. Without this check, somebody with devtools
  // open could post a user_id and a line of their own text and have it
  // appear on that person's lock screen, wearing the church's name. The
  // ids are not secret either; every signed-in person can read `profiles`,
  // because that is what a roster is.
  //
  // The database already sends the service-role key, so requiring it
  // costs nothing and closes the door.
  //
  // Asking "is this string equal to our service key" turned out to be the
  // wrong question, and it cost a 403 on the very first webhook: a project
  // can hold two service-role credentials at once — the legacy JWT, which
  // is what the dashboard's "add auth header with service key" button
  // pastes into a webhook, and the newer `sb_secret_...` key, which is what
  // the edge runtime hands back for SUPABASE_SERVICE_ROLE_KEY. Both are the
  // service role. Neither equals the other.
  //
  // So the question is what the credential *says*, not what it matches —
  // but only where somebody has checked that it is telling the truth.
  // `verify_jwt` validates the Authorization bearer against the project
  // secret before this runs, so a role claim read from *that* header is
  // the platform's word; the anon key gets through the same door — it is
  // a valid JWT — which is the whole reason for this check, and it says
  // `anon`. The `apikey` header is not verified by anything, so a claim
  // read from it would be the caller's word: it is accepted only when it
  // *is* the secret key, verbatim, which is how an `sb_secret_...` key has
  // to travel (it is not a JWT and Authorization rejects it).
  const bearer = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  const apikey = req.headers.get('apikey') ?? ''
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  const isServiceKey = (c: string) => serviceKey !== '' && c !== '' && c === serviceKey
  const fromDatabase =
    isServiceKey(bearer) || isServiceKey(apikey) || (bearer !== '' && jwtRole(bearer) === 'service_role')
  if (!fromDatabase) {
    // One thing a signed-in person may ask for (0360): a claim's PDF, as
    // they may see it — expense_claim_pdf_facts() decides, for whoever the
    // token says they are. Nothing else is open to them here.
    if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
    if (bearer !== '' && jwtRole(bearer) === 'authenticated') {
      const asked = await req.json().catch(() => null)
      const claim = (asked as { pdf?: unknown } | null)?.pdf
      if (typeof claim === 'string' && UUID.test(claim)) return await downloadPdf(bearer, claim)
    }
    return new Response(JSON.stringify({ error: 'Not allowed.' }), {
      status: 403,
      headers: { ...CORS, 'Content-Type': 'application/json' },
    })
  }

  const body = await req.json().catch(() => null)
  // What was read for the last call may have changed since: a receipt or a proof added.
  receiptsRead.clear()
  // A guest's claim emails (0358): their own call, `{ payee: [ids] }`, from the claim's triggers.
  const payee = payeeIdsFrom(body)
  if (payee.length > 0) {
    const sent = await emailPayees(payee)
    return new Response(JSON.stringify({ payee: sent }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }
  // A guest pastor's emails (0366): the link to their form, a reminder, a thank-you. `{ guest_pastor: [ids] }`.
  const guestMail = guestIdsFrom(body)
  if (guestMail.length > 0) {
    const sent = await emailGuestPastors(guestMail)
    return new Response(JSON.stringify({ guest_pastor: sent }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }
  // A paid claim's record (0416) and a purchase request at each step (0417), to whoever it is with: `{ mail: [ids] }`.
  const staffMail = staffMailIdsFrom(body)
  if (staffMail.length > 0) {
    const sent = await emailStaff(staffMail)
    return new Response(JSON.stringify({ mail: sent }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }
  const ids = idsFrom(body)
  if (ids.length === 0) return new Response('ignored', { status: 200 })

  // Expense claims go by email as well, to the addresses each person listed
  // (0345) — whether or not they have a phone to push to.
  const emailed = await emailClaims(ids)

  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
    // Nothing to sign with. Say so plainly rather than failing per device.
    return new Response(JSON.stringify({ sent: 0, emailed, reason: 'no VAPID keys configured' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  }
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY)

  // One question for the whole batch: each notification still there, with
  // the devices it goes to. Whoever has turned that kind off, and whoever
  // is blocked, is already left out.
  const { data, error } = await supabase.rpc('push_batch', { p_ids: ids })
  if (error) return new Response(error.message, { status: 500 })
  const waiting = (data ?? []) as Waiting[]

  const payloads = new Map(waiting.map((row) => [row.id, payloadFor(row)]))

  let sent = 0
  const dead: string[] = []
  const failed: Record<string, number> = {}

  await inPool(byDevice(waiting), SENDS_AT_ONCE, async ({ device, rows }) => {
    // An address that is not a push service's is never called (0331): the
    // row stays for somebody to look at, and App Health says so.
    if (!endpointIsSane(device.endpoint)) {
      failed['endpoint refused'] = (failed['endpoint refused'] ?? 0) + rows.length
      return
    }
    for (const row of rows) {
      try {
        await webpush.sendNotification(
          { endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } },
          payloads.get(row.id)!,
          { timeout: SEND_TIMEOUT_MS },
        )
        sent += 1
      } catch (err) {
        // 404/410 mean the browser threw the subscription away. The row
        // goes, and nothing more is sent to it. Anything else is
        // transient or ours to put right: the row stays and App Health
        // is told.
        if (isGone(err)) {
          dead.push(device.id)
          return
        }
        const reason = reasonFor(err)
        failed[reason] = (failed[reason] ?? 0) + 1
      }
    }
  })

  if (dead.length > 0) {
    await supabase.from('push_subscriptions').delete().in('id', dead)
  }

  const failures = Object.values(failed).reduce((sum, n) => sum + n, 0)
  const line = failureLine(failed, sent + failures)
  if (line) {
    // Best effort: a database that cannot take the note has bigger news
    // than this, and the pushes that did go have gone.
    await supabase.rpc('push_note_failures', { p_detail: line }).then(
      () => undefined,
      () => undefined,
    )
  }

  return new Response(JSON.stringify({ sent, removed: dead.length, failed: failures, emailed }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
})

interface ClaimFile {
  id: string
  /** Where it is kept, when it is not a claim's receipt. */
  bucket?: string
  path: string
  name: string
  mime: string
  bytes: number
}

interface ClaimEmail {
  notification_id: string
  emails: string[]
  body: string | null
  reference_id: string | null
  claim_number: number | null
  /** Whose notification it is, and the claim's receipts they have not been emailed yet (0347). */
  user_id?: string
  files?: ClaimFile[]
  /** The claim's own details, for whoever may read it: the email is set out from these. */
  claim?: ClaimDetails | null
}

interface ClaimDetails {
  number: number
  status: string
  amount: string
  raised_by: string
  owed_to: string
  owed_is_guest: boolean
  for_somebody: boolean
  /** The church's own card paid (0413): nobody is owed it. */
  church_card?: boolean
  /** Whoever paid does not want it back (0434): `church_card` is true on it as well. */
  self_sponsored?: boolean
  team: string | null
  spent_on: string
  what_for: string
  raised_on: string
  receipts: number
  /** Item by item (0403); a claim of one thing bought reads as the claim itself. */
  items?: { kind: string; label: string; spent_on: string; amount: string; rate_note: string | null }[]
  reject_reason: string | null
  /** As much of the account to pay into as the church lets an email show (0347); nothing for anybody who does not deal with claims. */
  bank?: { name: string; last4: string; sort_code?: string | null; account_number?: string | null } | null
}

/** Where a claim stands, as the subject line says it. */
const CLAIM_STANDS: Record<string, string> = {
  raised: 'waiting for approval',
  checked: 'checked, ready to approve',
  question: 'a question to answer',
  approved: 'approved, ready to pay',
  rejected: 'not approved',
  paid: 'paid',
  closed: 'closed',
}

/** 2026-11-27 as "27 November 2026". */
function longDate(iso: string): string {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

/**
 * One claims email, set out: a subject that says which claim, how much,
 * whose and where it stands; then what happened, the claim's details line
 * by line, what is attached, and the way in. Without details (a test, or
 * somebody told of a claim they may not read) it is the words and the link.
 */
function claimEmail(row: ClaimEmail, link: string, about: string): { subject: string; text: string; html: string } {
  const words = row.body || 'Something about an expense claim needs you.'
  const c = row.claim
  // What the church card paid is approved and done with: there is nothing to pay.
  const stands = c ? (c.church_card && c.status === 'approved' ? 'approved' : (CLAIM_STANDS[c.status] ?? c.status)) : ''
  const why = 'You are sent this because the claim is yours or is with you now, or because you asked for expense claim emails. Choose the addresses on the Expense Claims page.'
  const lines: [string, string][] = c
    ? [
        ['Claim', `${c.number}`],
        ['Amount', c.amount],
        ['Status', stands.replace(/^./, (l) => l.toUpperCase())],
        ['Raised by', `${c.raised_by} on ${longDate(c.raised_on)}`],
        ...(c.church_card ? ([['Paid with', `${c.self_sponsored ? `Self sponsored by ${c.raised_by}` : 'The church card'}: nothing to pay back`]] as [string, string][]) : []),
        ...(c.for_somebody ? ([['Owed to', `${c.owed_to}${c.owed_is_guest ? ' (a guest)' : ''}`]] as [string, string][]) : []),
        ...(c.team ? ([['Team', c.team]] as [string, string][]) : []),
        // A claim of several things, or a journey, is set out item by item (0403).
        ...((c.items ?? []).length > 1 || (c.items ?? []).some((i) => i.kind === 'journey')
          ? (c.items ?? []).map(
              (i, n) =>
                [
                  `Item ${n + 1}`,
                  `${i.kind === 'journey' ? 'Mileage, ' : ''}${i.label} · ${longDate(i.spent_on)} · ${i.amount}${i.rate_note ? ` (${i.rate_note})` : ''}`,
                ] as [string, string],
            )
          : ([
              ['Spent on', longDate(c.spent_on)],
              ['What for', c.what_for],
            ] as [string, string][])),
        ...(c.status === 'rejected' && c.reject_reason ? ([['Reason', c.reject_reason]] as [string, string][]) : []),
        ['Receipts', c.receipts === 0 ? 'None attached to the claim' : `${c.receipts} on the claim`],
        ...(c.bank
          ? ([
              [
                'Pay into',
                c.bank.sort_code && c.bank.account_number
                  ? `${c.bank.name} · sort code ${c.bank.sort_code.replace(/^(\d\d)(\d\d)(\d\d)$/, '$1-$2-$3')} · account ${c.bank.account_number}`
                  : `${c.bank.name} · account ending ${c.bank.last4}`,
              ],
            ] as [string, string][])
          : []),
      ]
    : []
  // What the email leaves out, said plainly, so nobody goes looking for it here.
  const full = !!(c?.bank?.sort_code && c.bank.account_number)
  const kept = full || c?.church_card ? '' : c?.bank ? 'The sort code and full account number are on the claim in the app.' : 'Bank details are not sent by email; they are on the claim in the app.'
  const subject = c
    ? `Expense claim ${c.number}: ${c.amount} from ${c.raised_by} — ${stands}`
    : `Expense claims · ${CHURCH_NAME}`
  const text = [
    words,
    lines.length ? lines.map(([k, v]) => `${k}: ${v}`).join('\n') : '',
    about,
    `Open Expense Claims: ${link}`,
    kept,
    why,
  ]
    .filter(Boolean)
    .join('\n\n')
  const cell = 'padding:6px 12px 6px 0;font:15px/1.45 system-ui,sans-serif;vertical-align:top'
  const html =
    `<div style="max-width:560px">` +
    `<p style="font:13px/1.4 system-ui,sans-serif;color:#666;margin:0 0 4px">${esc(CHURCH_NAME)} · Expense claims</p>` +
    `<p style="font:600 18px/1.4 system-ui,sans-serif;color:#111;margin:0 0 16px">${esc(words)}</p>` +
    (lines.length
      ? `<table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:0 0 16px">${lines
          .map(([k, v]) => `<tr><td style="${cell};color:#666;white-space:nowrap">${esc(k)}</td><td style="${cell};color:#111">${esc(v)}</td></tr>`)
          .join('')}</table>`
      : '') +
    (about ? `<p style="font:15px/1.5 system-ui,sans-serif;color:#333;margin:0 0 16px">${esc(about)}</p>` : '') +
    `<p style="margin:0 0 20px"><a href="${esc(link)}" style="display:inline-block;background:#0b63ce;color:#fff;text-decoration:none;font:600 15px/1 system-ui,sans-serif;padding:12px 20px;border-radius:999px">Open Expense Claims</a></p>` +
    (kept ? `<p style="font:13px/1.5 system-ui,sans-serif;color:#666;margin:0 0 6px">${esc(kept)}</p>` : '') +
    `<p style="font:13px/1.5 system-ui,sans-serif;color:#666;margin:0">${esc(why)}</p>` +
    `</div>`
  return { subject, text, html }
}

/** All the receipts on one email may weigh this much; the rest are named and left in the app. */
const ATTACH_LIMIT_BYTES = 10 * 1024 * 1024

/** Bytes as the base64 an email attachment travels in, a piece at a time so a large file does not overflow the call stack. */
function base64Of(bytes: Uint8Array): string {
  let text = ''
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(text)
}

/**
 * The receipts to attach to one email: read from the private bucket as the
 * service role, oldest first, until the limit. Answers what was attached
 * and how many were left out, for being too large together or unreadable.
 */
async function attachmentsFor(files: ClaimFile[]): Promise<{ attached: { id: string; filename: string; content: string }[]; left: number }> {
  const attached: { id: string; filename: string; content: string }[] = []
  let weight = 0
  let left = 0
  for (const file of files) {
    if (weight + file.bytes > ATTACH_LIMIT_BYTES) {
      left += 1
      continue
    }
    const { data, error } = await supabase.storage.from(file.bucket ?? 'expense-receipts').download(file.path)
    if (error || !data) {
      console.error('could not read a receipt to attach', file.path, error?.message)
      left += 1
      continue
    }
    const bytes = new Uint8Array(await data.arrayBuffer())
    if (weight + bytes.length > ATTACH_LIMIT_BYTES) {
      left += 1
      continue
    }
    weight += bytes.length
    // A photo is kept as a smaller JPEG whatever it was called: name it by what it is now.
    const kept = file.path.split('.').pop() ?? ''
    const stem = (file.name || 'receipt').replace(/\.[A-Za-z0-9]{1,5}$/, '')
    attached.push({ id: file.id, filename: kept ? `${stem}.${kept}` : file.name || 'receipt', content: base64Of(bytes) })
  }
  return { attached, left }
}

/** An email as Resend takes it. */
type Mail = { from: string; to: string[]; subject: string; text: string; html: string; attachments?: { filename: string; content: string }[] }

/**
 * One email through Resend. Told to slow down, or not answered, it waits and asks again, three times in all: nobody
 * else will send this one. `id` is the row it is for: Resend keeps it for a day, so the same email asked for twice goes once.
 */
async function sendMail(key: string, id: string, mail: Mail): Promise<{ ok: boolean; detail: string | null }> {
  let detail = 'not sent'
  for (let tries = 1; tries <= 3; tries += 1) {
    let wait = tries * 1000
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': id },
        body: JSON.stringify(mail),
        signal: AbortSignal.timeout(20_000),
      })
      if (res.ok) return { ok: true, detail: null }
      const said = await res.text().catch(() => '')
      // It went already, and only its attachment was drawn afresh since.
      if (res.status === 409 && said.includes('invalid_idempotent_request')) return { ok: true, detail: null }
      detail = `resend ${res.status}: ${said.slice(0, 200)}`
      if (res.status !== 429 && res.status !== 409 && res.status < 500) break
      wait = Math.min(Number(res.headers.get('retry-after')) || tries, 5) * 1000
    } catch (err) {
      detail = `could not reach resend: ${String(err).slice(0, 200)}`
    }
    if (tries < 3) await new Promise((r) => setTimeout(r, wait))
  }
  console.error('an email was not sent', id, detail)
  return { ok: false, detail }
}

/** A read that failed sends nothing, and would otherwise be heard of by nobody: App Health is told. */
async function couldNotRead(what: string, why: string) {
  console.error('could not read the emails to send', what, why)
  await supabase.rpc('push_note_failures', { p_detail: `${what} could not be read from the database, so none were sent this time: ${why}` }).then(() => undefined, () => undefined)
}

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/**
 * Email the expense claim notifications among these to the addresses
 * their people listed (0345), or whoever the claim is with now (0429) or raised it (0430): what the bell says, and a link to the page,
 * with the claim's receipts attached — each once to each person, on the
 * first email after it exists (0347). Of the account to pay into, as much
 * as the church has said an email may show, and only to whoever deals with
 * claims. Sent through
 * the Resend account the tickets use (RESEND_API_KEY, REGISTRATION_FROM);
 * without those it sends nothing and App Health says so. Answers how many
 * emails went.
 */
async function emailClaims(ids: string[]): Promise<number> {
  const { data, error } = await supabase.rpc('expense_claim_emails_for', { p_ids: ids })
  if (error) await couldNotRead('Expense claim emails', error.message)
  if (error || !data?.length) return 0
  const key = Deno.env.get('RESEND_API_KEY')
  const from = Deno.env.get('REGISTRATION_FROM')
  if (!key || !from) {
    await supabase.rpc('push_note_failures', { p_detail: 'Expense claim emails could not go: the email service is not set up (RESEND_API_KEY, REGISTRATION_FROM).' }).then(() => undefined, () => undefined)
    return 0
  }
  const site = (Deno.env.get('SITE_URL') ?? 'https://rim-church-app.vercel.app').replace(/\/+$/, '')
  let sent = 0
  let failed = 0
  for (const row of data as ClaimEmail[]) {
    const { attached, left } = await attachmentsFor(row.files ?? [])
    // The claim itself, as a PDF, for whoever may read it (0360): as much of the account as an email may show them.
    const pdf = row.claim && row.reference_id && row.user_id ? await pdfFor(row.reference_id, row.user_id, 'email', 'church') : null
    const about = [
      pdf ? 'The claim is attached as a PDF.' : '',
      attached.length > 0 ? `${attached.length === 1 ? 'The receipt is' : `${attached.length} receipts are`} attached to this email.` : '',
      left > 0 ? `${left === 1 ? 'One more receipt is' : `${left} more receipts are`} on the claim in the app.` : '',
    ]
      .filter(Boolean)
      .join(' ')
    const link = `${site}/expenses${row.claim && row.reference_id ? `?claim=${row.reference_id}` : ''}`
    const mail = claimEmail(row, link, about)
    const attachments = [...(pdf ? [pdf] : []), ...attached.map((a) => ({ filename: a.filename, content: a.content }))]
    const { ok } = await sendMail(key, `claim-mail/${row.notification_id}`, {
      from,
      to: row.emails,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      ...(attachments.length ? { attachments } : {}),
    })
    if (!ok) {
      failed += 1
      continue
    }
    sent += 1
    // Each receipt once to each person: say which have gone, so the next email does not carry them again.
    if (attached.length > 0 && row.user_id) {
      await supabase.rpc('expense_claim_files_emailed', { p_user: row.user_id, p_files: attached.map((a) => a.id) }).then(() => undefined, () => undefined)
    }
  }
  if (failed > 0) {
    await supabase.rpc('push_note_failures', { p_detail: `${failed} expense claim ${failed === 1 ? 'email' : 'emails'} could not be sent.` }).then(() => undefined, () => undefined)
  }
  return sent
}

const CHURCH_NAME = 'Rehoboth International Ministries'

/**
 * Email a guest where their claim stands (0358): each row is one email the
 * claim's triggers wrote, with what it says copied in. Each is marked sent,
 * or failed with why; a failure is written to App Health too.
 */
async function emailPayees(ids: string[]): Promise<number> {
  const { data, error } = await supabase.rpc('expense_claim_payee_news_for', { p_ids: ids })
  if (error) await couldNotRead('Emails to guests about their claims', error.message)
  if (error || !data?.length) return 0
  const key = Deno.env.get('RESEND_API_KEY')
  const from = Deno.env.get('REGISTRATION_FROM')
  if (!key || !from) {
    await supabase.rpc('push_note_failures', { p_detail: 'A guest\'s claim email could not go: the email service is not set up (RESEND_API_KEY, REGISTRATION_FROM).' }).then(() => undefined, () => undefined)
    return 0
  }
  const site = Deno.env.get('SITE_URL') ?? 'https://rim-church-app.vercel.app'
  let sent = 0
  let failed = 0
  for (const row of data as { id: string; claim_id: string | null; kind: PayeeKind; email: string; facts: PayeeFacts }[]) {
    // Their copy of the claim when it is sent and approved; once paid, their payment confirmation (0360).
    const pdf = row.claim_id && ['sent', 'approved', 'paid'].includes(row.kind) ? await pdfFor(row.claim_id, null, 'guest', 'guest', site) : null
    const mail = payeeEmail(row.kind, row.facts, site, CHURCH_NAME, pdf !== null)
    const { ok, detail } = await sendMail(key, `payee-mail/${row.id}`, { from, to: [row.email], subject: mail.subject, text: mail.text, html: mail.html, ...(pdf ? { attachments: [pdf] } : {}) })
    await supabase.rpc('expense_claim_payee_news_done', { p_id: row.id, p_ok: ok, p_detail: detail }).then(() => undefined, () => undefined)
    if (ok) sent += 1
    else failed += 1
  }
  if (failed > 0) {
    await supabase.rpc('push_note_failures', { p_detail: `${failed} ${failed === 1 ? 'email' : 'emails'} to a guest about their claim could not be sent.` }).then(() => undefined, () => undefined)
  }
  return sent
}

/**
 * Email the approvers, the buyers and the Church Office (0416, 0417): each
 * row is one email the database wrote whole, with the files that go on it.
 * Each is marked sent, or failed with why; a failure is in App Health too.
 */
async function emailStaff(ids: string[]): Promise<number> {
  const { data, error } = await supabase.rpc('staff_mail_for', { p_ids: ids })
  if (error) await couldNotRead('Emails about claims and purchases', error.message)
  if (error || !data?.length) return 0
  const key = Deno.env.get('RESEND_API_KEY')
  const from = Deno.env.get('REGISTRATION_FROM')
  if (!key || !from) {
    await supabase.rpc('push_note_failures', { p_detail: 'Emails about claims and purchases could not go: the email service is not set up (RESEND_API_KEY, REGISTRATION_FROM).' }).then(() => undefined, () => undefined)
    return 0
  }
  const site = Deno.env.get('SITE_URL') ?? 'https://rim-church-app.vercel.app'
  let sent = 0
  let failed = 0
  // One step writes the same files to everybody it tells: they are read once.
  const read = new Map<string, ReturnType<typeof attachmentsFor>>()
  for (const row of data as { id: string; kind: string; to_user: string | null; email: string; claim_id: string | null; facts: StaffFacts; files: ClaimFile[] | null }[]) {
    const wanted = (row.files ?? []).filter((f) => STAFF_BUCKETS.includes(f.bucket ?? ''))
    const same = wanted.map((f) => f.path).join('|')
    if (!read.has(same)) read.set(same, attachmentsFor(wanted))
    const { attached, left } = await read.get(same)!
    // The claim itself, with its receipts, as this person may see it.
    const pdf = row.claim_id && row.to_user ? await pdfFor(row.claim_id, row.to_user, 'email', 'church') : null
    const mail = staffEmail(row.facts, site, CHURCH_NAME, { files: attached.length, left, pdf: pdf !== null })
    const attachments = [...(pdf ? [pdf] : []), ...attached.map((a) => ({ filename: a.filename, content: a.content }))]
    const { ok, detail } = await sendMail(key, `staff-mail/${row.id}`, { from, to: [row.email], subject: mail.subject, text: mail.text, html: mail.html, ...(attachments.length ? { attachments } : {}) })
    await supabase.rpc('staff_mail_done', { p_id: row.id, p_ok: ok, p_detail: detail }).then(() => undefined, () => undefined)
    if (ok) sent += 1
    else failed += 1
  }
  if (failed > 0) {
    await supabase.rpc('push_note_failures', { p_detail: `${failed} ${failed === 1 ? 'email' : 'emails'} about claims and purchases could not be sent.` }).then(() => undefined, () => undefined)
  }
  return sent
}

/**
 * Email a guest pastor about their visit (0366): each row is one email the
 * database queued, with what it says copied in. Each is marked sent, or
 * failed with why; a failure is written to App Health too.
 */
async function emailGuestPastors(ids: string[]): Promise<number> {
  const { data, error } = await supabase.rpc('guest_pastor_mail_for', { p_ids: ids })
  if (error) await couldNotRead('Emails to guest pastors', error.message)
  if (error || !data?.length) return 0
  const key = Deno.env.get('RESEND_API_KEY')
  const from = Deno.env.get('REGISTRATION_FROM')
  if (!key || !from) {
    await supabase.rpc('push_note_failures', { p_detail: 'An email to a guest pastor could not go: the email service is not set up (RESEND_API_KEY, REGISTRATION_FROM).' }).then(() => undefined, () => undefined)
    return 0
  }
  const site = Deno.env.get('SITE_URL') ?? 'https://rim-church-app.vercel.app'
  let sent = 0
  let failed = 0
  for (const row of data as { id: string; kind: GuestMailKind; email: string; facts: GuestFacts }[]) {
    const mail = guestEmail(row.kind, row.facts, site, CHURCH_NAME)
    const { ok, detail } = await sendMail(key, `guest-pastor-mail/${row.id}`, { from, to: [row.email], subject: mail.subject, text: mail.text, html: mail.html })
    await supabase.rpc('guest_pastor_mail_done', { p_id: row.id, p_ok: ok, p_detail: detail }).then(() => undefined, () => undefined)
    if (ok) sent += 1
    else failed += 1
  }
  if (failed > 0) {
    await supabase.rpc('push_note_failures', { p_detail: `${failed} ${failed === 1 ? 'email' : 'emails'} to a guest pastor could not be sent.` }).then(() => undefined, () => undefined)
  }
  return sent
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Draw a claim for one reader, as the facts the database gives that reader. None if they may not read it, or it cannot be drawn. */
/** All the receipts one PDF may carry, together; any past it are named as on the claim in the app. */
const PDF_RECEIPTS_LIMIT_BYTES = 12 * 1024 * 1024

/** A claim's receipt files, read once a call however many PDFs of it are drawn (one per person emailed). */
const receiptsRead = new Map<string, Promise<{ receipts: PdfReceipt[]; left: number }>>()
function receiptsOf(claim: string): Promise<{ receipts: PdfReceipt[]; left: number }> {
  let read = receiptsRead.get(claim)
  if (!read) {
    read = (async () => {
      const { data, error } = await supabase.rpc('expense_claim_pdf_files', { p_claim: claim })
      if (error || !data) return { receipts: [], left: 0 }
      const receipts: PdfReceipt[] = []
      let weight = 0
      let left = 0
      for (const file of data as { name: string; path: string; mime: string; bytes: number }[]) {
        if (weight + (file.bytes ?? 0) > PDF_RECEIPTS_LIMIT_BYTES) {
          left += 1
          continue
        }
        const got = await supabase.storage.from('expense-receipts').download(file.path)
        if (got.error || !got.data) {
          console.error('could not read a receipt for a PDF', file.path, got.error?.message)
          continue
        }
        const bytes = new Uint8Array(await got.data.arrayBuffer())
        weight += bytes.length
        receipts.push({ name: file.name, mime: file.mime, bytes })
      }
      return { receipts, left }
    })()
    receiptsRead.set(claim, read)
  }
  return read
}

/**
 * Draw a claim for one reader, as the facts the database gives that reader, with its receipts (0361) —
 * asked for only once the facts say the reader may see the claim. None if they may not, or it cannot be
 * drawn; a PDF that cannot take its receipts is drawn without them rather than not at all.
 */
async function drawClaim(claim: string, reader: string | null, mode: 'download' | 'email' | 'guest', as: PdfReader, site?: string): Promise<{ facts: PdfFacts; bytes: Uint8Array } | null> {
  const { data, error } = await supabase.rpc('expense_claim_pdf_facts', { p_claim: claim, p_for: reader, p_mode: mode })
  if (error || !data) return null
  const facts = data as PdfFacts
  const link = as === 'guest' && facts.link && site ? statusLink(site, facts.link) : null
  const lib = { PDFDocument, StandardFonts, rgb }
  const options = { church: CHURCH_NAME, reader: as, made: new Date(), link }
  try {
    const { receipts, left } = await receiptsOf(claim)
    return { facts, bytes: await claimPdf(lib, facts, { ...options, receipts, receiptsLeft: left }) }
  } catch (err) {
    console.error('could not draw a claim PDF with its receipts', claim, err)
  }
  try {
    return { facts, bytes: await claimPdf(lib, facts, options) }
  } catch (err) {
    console.error('could not draw a claim PDF', claim, err)
    return null
  }
}

/** A claim's PDF as an email attachment. */
async function pdfFor(claim: string, reader: string | null, mode: 'email' | 'guest', as: PdfReader, site?: string): Promise<{ filename: string; content: string } | null> {
  const drawn = await drawClaim(claim, reader, mode, as, site)
  return drawn ? { filename: claimPdfName(drawn.facts, as), content: base64Of(drawn.bytes) } : null
}

/** Download PDF, in the app: whoever the token says, the claim as they may see it there — or nothing. */
async function downloadPdf(token: string, claim: string): Promise<Response> {
  const { data, error } = await supabase.auth.getUser(token)
  const drawn = error || !data.user ? null : await drawClaim(claim, data.user.id, 'download', 'church')
  if (!drawn) {
    return new Response(JSON.stringify({ error: 'That claim cannot be downloaded.' }), { status: 404, headers: { ...CORS, 'Content-Type': 'application/json' } })
  }
  return new Response(new Blob([drawn.bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }), {
    status: 200,
    headers: {
      ...CORS,
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${claimPdfName(drawn.facts, 'church')}"`,
      'Cache-Control': 'no-store',
    },
  })
}

/** What a phone is sent for one notification: the words, where a tap goes, and what it replaces. */
function payloadFor(row: Waiting): string {
  const known = NOTIFICATIONS[row.type]
  return JSON.stringify({
    title: 'Rehoboth International Ministries',
    // An alert someone wrote says what they wrote, and so do a board post
    // and a team chat line ("Name: what they said", 0185) — text written
    // for the people who can already read it there.
    body: row.body || known?.label || 'Something needs you in the app.',
    href: deepLink(row.type, row.reference_id) ?? known?.href ?? '/',
    // One on the lock screen per kind — per team's room for a chat — the
    // newest replacing the last, as the bell does.
    tag: row.type === 'team_chat' && row.reference_id ? `team_chat:${row.reference_id}` : row.type,
  })
}

/**
 * The `role` a JWT claims, or null if the thing is not a JWT at all.
 *
 * Only the payload is read. That is safe for the Authorization bearer and
 * for nothing else — `verify_jwt` has checked that header's signature by
 * the time this runs, so an unsigned token claiming to be the service role
 * never reaches the function body on it. Never call this on `apikey`.
 */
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

/**
 * Where a notification of this kind actually goes, when the row carries
 * enough to be specific about it. The same exceptions the app makes.
 */
function deepLink(type: string, referenceId: string | null | undefined): string | null {
  if (!referenceId) return null
  if (type === 'team_join_approved') return `/departments/${referenceId}`
  if (type === 'team_chat') return `/team-chat?team=${referenceId}`
  if (type === 'team_alert' || type === 'team_mention') return `/team-chat?message=${referenceId}`
  // A poll's and an update's reference is the thing itself, so the link
  // opens the page at it.
  if (type === 'team_poll') return `/polls?poll=${referenceId}`
  if (type === 'church_update') return `/updates?update=${referenceId}`
  // Shut until pressed (0422): the link opens the one it is about.
  if (type === 'expense_claim') return `/expenses?claim=${referenceId}`
  if (type === 'purchase_request') return `/purchases?request=${referenceId}`
  if (type === 'service_issue') return `/issues?issue=${referenceId}`
  if (type === 'church_feedback_received' || type === 'church_feedback_answered') return `/church-feedback?feedback=${referenceId}`
  if (type === 'feedback_received' || type === 'feedback_answered') return `/feedback?feedback=${referenceId}`
  if (type === 'registration_sold_out') return `/registrations/${referenceId}`
  if (type === 'registration_message') return `/registrations/${referenceId}#messages`
  if (type === 'guest_pastor') return `/guest-pastors/${referenceId}`
  return null
}
