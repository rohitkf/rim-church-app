import { z } from 'zod'
import { supabase } from './supabaseClient'
import { shortServiceDay } from './sunday'
import { untilText } from './expiry'
import { notificationHref } from './notificationLink'
import type { CapabilityKey } from './permissions'

/**
 * What is waiting on me, for the dashboard's reminders.
 *
 * The bell tells you once; a reminder stays until the thing is done. The
 * database works out the list from the things themselves
 * (my_open_requests, 0178), so a reminder goes the moment it is answered.
 *
 * A new kind of request is one branch in that function and one entry in
 * REMINDER_KINDS below: what it is called, the page it belongs to, where
 * it goes, and what the button says. The banner itself (components/ReminderBanner) knows nothing
 * about any of them.
 */

export const REMINDERS_KEY = ['my-requests']

const requestSchema = z.object({
  kind: z.string(),
  ref_id: z.string().nullable(),
  title: z.string(),
  detail: z.string().nullable(),
  on_date: z.string().nullable(),
  due_at: z.string().nullable(),
  created_at: z.string().nullable(),
})
export type OpenRequest = z.infer<typeof requestSchema>

export async function fetchOpenRequests(): Promise<OpenRequest[]> {
  const { data, error } = await supabase.rpc('my_open_requests')
  if (error) throw error
  return z.array(requestSchema).parse(data ?? [])
}

/** One reminder, ready to show: everything the banner needs and nothing else. */
export interface Reminder {
  key: string
  kind: string
  refId: string | null
  /** The page it belongs to, which is what the card sorts it under. */
  page: string
  eyebrow: string
  title: string
  detail?: string
  /** The day it is about, short ("Sun 25 Oct") — shown as a tag, not buried in the detail. */
  day?: string
  /** The teams it is asked for, each a tag of its own. */
  teams?: string[]
  href?: string
  actionLabel?: string
  tone: 'accent' | 'warning'
  /** Done by opening it, as with a mention: opening marks this kind of notification read. */
  readsOnOpen?: string
  /** What it takes to be asked this (KindEntry). */
  takes?: KindEntry['takes']
  answers?: KindEntry['answers']
  /** Soonest due first; nothing due sorts last. */
  dueMs: number
}

type KindEntry = {
  /** The page it belongs to, as the menu has it. */
  page: string
  eyebrow: string
  action: string
  href: (r: OpenRequest) => string
  detail: (r: OpenRequest, now: number) => string | undefined
  day?: (r: OpenRequest) => string | undefined
  teams?: (r: OpenRequest) => string[]
  readsOnOpen?: string
  /** What it takes to be asked this, for View as: the rows are the real person's own. 'leads' is a Head or an Assisting Head of a team. */
  takes?: 'leads' | 'admin' | CapabilityKey
  /** Ways to be done with it without going there: a button each, and what is said once it is pressed. */
  answers?: { label: string; said: string; run: (refId: string) => Promise<void> }[]
}

/**
 * The teams still waiting on an answer. Somebody on two teams who has
 * answered for one is asked only for the other, so the reminder names
 * exactly the ones left — as tags, beside the day, because which day and
 * which team is what tells one "Can you serve?" from the next.
 */
function teamsLeft(teams: string | null): string[] {
  return (teams ?? '').split(', ').filter(Boolean)
}

const claim = (eyebrow: string, action = 'Open', takes?: KindEntry['takes']): KindEntry => ({
  page: '/expenses',
  eyebrow,
  action,
  takes,
  href: (r) => (r.ref_id ? `/expenses?claim=${r.ref_id}` : '/expenses'),
  detail: (r) => r.detail ?? undefined,
})
const purchase = (eyebrow: string, action = 'Open', takes?: KindEntry['takes']): KindEntry => ({
  ...claim(eyebrow, action, takes),
  page: '/purchases',
  href: (r) => (r.ref_id ? `/purchases?request=${r.ref_id}` : '/purchases'),
})

/** Something one person asked and this one answers, dealt with on its own page. */
const ask = (page: string, eyebrow: string, takes?: KindEntry['takes']): KindEntry => ({
  page,
  eyebrow,
  action: 'Open',
  takes,
  href: () => page,
  detail: (r) => r.detail ?? undefined,
  day: (r) => (r.on_date ? shortServiceDay(r.on_date) : undefined),
})

const answerInventory = (later: boolean) => async (requestId: string) => {
  const { error } = await supabase.rpc('purchase_inventory_answer', { p_request: requestId, p_later: later })
  if (error) throw error
}

/** What the card is for (0449), before what to do about it. */
const cardFor = (r: OpenRequest, then: string) => (r.detail ? `For: ${r.detail}. ${then}` : then)

export const REMINDER_KINDS: Record<string, KindEntry> = {
  // Claims and purchase requests (0422), each for whoever has to take its next step, until it is taken.
  claim_question: claim('A question about your claim', 'Answer'),
  claim_needs: claim('Your claim needs something'),
  claim_first: claim('A claim to approve', 'Open', 'leads'),
  claim_stand_in: claim('Somebody to stand in on a claim', 'Choose', 'claims.decide'),
  claim_approve: claim('A claim to approve', 'Open', 'claims.decide'),
  claim_pay: claim('A claim to pay', 'Open', 'claims.handle'),
  claim_close: claim('A claim to close', 'Open', 'claims.decide'),
  purchase_question: purchase('A question about a purchase request', 'Answer'),
  purchase_back: purchase('A purchase request sent back to you'),
  purchase_check: purchase('A price to check', 'Open', 'leads'),
  purchase_approve: purchase('A purchase to approve', 'Open', 'buy.approve'),
  purchase_buy: purchase('Something to buy', 'Open', 'buy.purchase'),
  // Bought, and not in the inventory (0423). Later is for whoever pressed it; Dismiss is for the whole team.
  purchase_inventory: {
    ...purchase('Bought. Does it go in the inventory?', 'Open', 'leads'),
    answers: [
      { label: 'Remind me later', said: 'You will be reminded in a week', run: answerInventory(true) },
      { label: 'Dismiss', said: 'Dismissed for the whole team. The request can still put it in the inventory.', run: answerInventory(false) },
    ],
  },
  // The church card (0447), until it is answered: one being given to you, or one somebody says is with them.
  card_offer: { page: '/church-card', eyebrow: 'The church card', action: 'Answer', takes: 'card.hold', href: () => '/church-card', detail: (r) => cardFor(r, 'Say yes once it is in your hand') },
  card_claim: { page: '/church-card', eyebrow: 'The church card', action: 'Answer', takes: 'card.hold', href: () => '/church-card', detail: (r) => cardFor(r, 'It is still in your name. Is that right?') },
  poll: {
    page: '/polls',
    eyebrow: 'A poll for you',
    action: 'Answer',
    href: (r) => (r.ref_id ? `/polls?poll=${r.ref_id}` : '/polls'),
    detail: (r, now) => (r.due_at ? `Closes ${untilText(r.due_at, now)}` : 'Open until you answer'),
  },
  availability: {
    page: '/availability',
    eyebrow: 'Can you serve?',
    action: 'Give availability',
    href: () => '/availability',
    detail: (r, now) => (r.due_at ? `Answers close ${untilText(r.due_at, now)}` : undefined),
    day: (r) => (r.on_date ? shortServiceDay(r.on_date) : undefined),
    teams: (r) => teamsLeft(r.detail),
  },
  // Call Requests (0353): waiting on whoever takes calls until somebody says they will call,
  // and then on whoever said so until it is done.
  call_request: {
    page: '/calls',
    eyebrow: 'Asked for a call',
    takes: 'calls.take',
    action: 'Open',
    href: () => '/calls',
    detail: (r) => r.detail ?? undefined,
  },
  call_promised: {
    page: '/calls',
    // Said by them, or handed to them by whoever oversees calls (0383): either way it is theirs to make.
    eyebrow: 'A call for you to make',
    action: 'Open',
    href: () => '/calls',
    detail: (r) => r.detail ?? undefined,
  },
  // A report on a call, in and waiting to be read (0385): for whoever oversees calls, until they close
  // the request or send it back. The detail says who called; the report itself is on the page.
  call_report: {
    page: '/calls',
    eyebrow: 'A call report to read',
    takes: 'calls.oversee',
    action: 'Read it',
    href: () => '/calls',
    detail: (r) => r.detail ?? undefined,
  },
  // Your own Gift Aid declaration, a year on from when it was made or last said to be right (0390):
  // HMRC asks a charity to remind donors regularly that they must have paid enough tax. It goes when
  // you say it is still right, change your details, or cancel it, all on Giving.
  gift_aid_check: {
    page: '/giving',
    eyebrow: 'Once a year, on Giving',
    action: 'Check it',
    href: () => '/giving',
    detail: (r) => r.detail ?? undefined,
  },
  // Gifts that givers have told the church about and nobody has confirmed (0395): one line for whoever
  // keeps the giving records, however many wait. The detail says how many; they are dealt with on
  // Giving Records, above the gifts.
  gift_report: {
    page: '/giving-records',
    eyebrow: 'Gifts to confirm',
    takes: 'giving.records',
    action: 'Open',
    href: () => '/giving-records',
    detail: (r) => r.detail ?? undefined,
  },
  mention: {
    page: '/messages',
    eyebrow: 'You were mentioned',
    action: 'Open',
    href: (r) => notificationHref('mention', r.ref_id),
    detail: () => undefined,
    readsOnOpen: 'mention',
  },
  // The same, in a team's chat (0443).
  team_mention: {
    page: '/team-chat',
    eyebrow: 'You were mentioned in your team chat',
    action: 'Open',
    href: (r) => notificationHref('team_mention', r.ref_id),
    detail: () => undefined,
    readsOnOpen: 'team_mention',
  },
  // What one person asks and another answers (0455), for whoever may answer it and until somebody has.
  late_answer: {
    ...ask('/availability', 'An answer to change after the deadline', 'avail.late_decide'),
    href: (r) => `/availability?service=${r.ref_id}`,
  },
  release_request: {
    ...ask('/rota', 'Another team asks for somebody', 'rota.release_decide'),
    href: (r) => `/rota?service=${r.ref_id}`,
  },
  join_request: ask('/departments', 'Somebody to let onto a team', 'team.join'),
  // These two are answered where they stand: the card draws their own buttons (ReminderBanner's PANELS).
  clock_in_request: ask('/clock-in', 'Somebody to clock in', 'clockin.approve'),
  family_request: ask('/families', 'Is this your family?'),
  // Approvers may differ by diary, which the grid does not say, so a preview is not narrowed here.
  diary_request: ask('/diary', 'Time asked for in the diary'),
  stage_move: { ...ask('/stage', 'A locked block to move', 'admin'), href: (r) => `/stage/${r.ref_id}` },
  stage_template: { ...ask('/stage', 'A template to approve', 'settings.stage'), href: () => '/settings/stage' },
  owner_offer: ask('/volunteers', 'You are offered ownership'),
  guest_pastor: ask('/guest-pastors', 'A guest pastor to approve', 'guests.pastors'),
  // One line an event, however many wait: they are dealt with in its list.
  reg_payment: { ...ask('/registrations', 'Payments to check', 'reg.approve'), href: (r) => `/registrations/${r.ref_id}` },
  reg_refund: { ...ask('/registrations', 'Refunds to pay', 'reg.refund'), href: (r) => `/registrations/${r.ref_id}` },
  dbs_check: ask('/dbs', 'DBS details to check', 'people.compliance'),
}

/**
 * The open requests once I have answered for one team at one service.
 *
 * The dashboard keeps its last copy of the list, and that copy is what
 * shows the moment it is opened again — before the fresh one arrives, and
 * for as long as that takes on a slow phone. So an answer takes its team
 * off the cached request at once: the service's reminder goes when no
 * team is left on it, and the server's own list follows behind.
 */
export function withoutAnswered(rows: OpenRequest[], serviceId: string, teamName: string): OpenRequest[] {
  const out: OpenRequest[] = []
  for (const r of rows) {
    if (r.kind !== 'availability' || r.ref_id !== serviceId) {
      out.push(r)
      continue
    }
    const left = (r.detail ?? '').split(', ').filter((t) => t && t !== teamName)
    if (left.length > 0) out.push({ ...r, detail: left.join(', ') })
  }
  return out
}

/** The rows as reminders, soonest due first; a kind the app does not know is left out. */
export function toReminders(rows: OpenRequest[], now: number): Reminder[] {
  const out: Reminder[] = []
  for (const r of rows) {
    const k = REMINDER_KINDS[r.kind]
    if (!k) continue
    const dueMs = r.due_at ? new Date(r.due_at).getTime() : Number.POSITIVE_INFINITY
    out.push({
      // When it was asked as well: two people can ask about one service.
      key: `${r.kind}:${r.ref_id ?? r.title}:${r.created_at ?? ''}`,
      kind: r.kind,
      page: k.page,
      eyebrow: k.eyebrow,
      refId: r.ref_id,
      title: r.title,
      detail: k.detail(r, now),
      day: k.day?.(r),
      teams: k.teams?.(r),
      href: k.href(r),
      actionLabel: k.action,
      // Due within a day is the one worth colouring.
      tone: dueMs - now < 24 * 3_600_000 ? 'warning' : 'accent',
      readsOnOpen: k.readsOnOpen,
      takes: k.takes,
      answers: k.answers,
      dueMs,
    })
  }
  return out.sort((a, b) => a.dueMs - b.dueMs)
}

/**
 * The reminders under the page each belongs to (the Owner, 29 December 2026:
 * "so that purchase request approvals or availability change after time
 * requests doesn't all get mixed up"). The page with the soonest thing on
 * it is first, and each page's own keep their order.
 */
export function remindersByPage(reminders: Reminder[]): { page: string; items: Reminder[] }[] {
  const pages = new Map<string, Reminder[]>()
  for (const r of reminders) pages.set(r.page, [...(pages.get(r.page) ?? []), r])
  return [...pages].map(([page, items]) => ({ page, items }))
}

const WAITING_SHUT = 'rim.waiting.shut'

/** Whether the Dashboard's "Waiting on you" is open on this device: it is, until somebody shuts it. */
export function readWaitingOpen(): boolean {
  try {
    return window.localStorage.getItem(WAITING_SHUT) === null
  } catch {
    return true
  }
}

export function writeWaitingOpen(open: boolean): void {
  try {
    if (open) window.localStorage.removeItem(WAITING_SHUT)
    else window.localStorage.setItem(WAITING_SHUT, '1')
  } catch {
    // It still holds for this visit.
  }
}
