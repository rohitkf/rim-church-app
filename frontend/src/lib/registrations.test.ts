import { describe, expect, it } from 'vitest'
import { lifespanOf } from './lifespan'
import {
  buildRegistrationWorkbook,
  datesOf,
  draftFromEvent,
  draftProblems,
  emptyDraft,
  localIso,
  localParts,
  newDateDraft,
  newPromoDraft,
  newTicketTypeDraft,
  orderTotals,
  checkedInToday,
  registrationExportFileName,
  remainingOf,
  slugTyping,
  slugify,
  whenWords,
  type EventDraft,
  type OrderRow,
  type PublicTicketType,
  type RegistrationEventFull,
  doorEvents,
  todaysEvent,
  receiverName,
  type EventSummary,
  imagePosition,
} from './registrations'

/*
 * Registrations (0244): the creator's draft, checked and turned into rows;
 * the public page's own sums, which have to agree with the database's.
 */

/** A moment in the browser's own clock, so the tests hold in any timezone. */
const at = (y: number, m: number, d: number, h: number, min: number) => new Date(y, m - 1, d, h, min).toISOString()

const good = (): EventDraft => ({
  ...emptyDraft(),
  title: 'Pastors & Leaders Conference 2026',
  slug: 'pastors-leaders-conference-2026',
  sameTimes: true,
  start: '18:30',
  end: '21:00',
  dates: [{ ...newDateDraft(), date: '2026-11-21' }],
})

describe('the link made from a title', () => {
  it('is lower-case words joined by dashes, and nothing else', () => {
    expect(slugify('Pastors & Leaders Conference 2026')).toBe('pastors-leaders-conference-2026')
    expect(slugify('  Youth   Night!! ')).toBe('youth-night')
    expect(slugify('Café – Noël')).toBe('cafe-noel')
  })

  it('keeps a dash at the end while the link is still being typed', () => {
    expect(slugTyping('plc ')).toBe('plc-')
    expect(slugTyping('--Plc--26')).toBe('plc-26')
    expect(slugify('plc-')).toBe('plc')
  })

  it('stops at 80 characters without a dangling dash', () => {
    const long = slugify('a'.repeat(79) + ' b c')
    expect(long.length).toBeLessThanOrEqual(80)
    expect(long.endsWith('-')).toBe(false)
  })
})

describe('the two boxes and the moment they mean', () => {
  it('go there and back', () => {
    const iso = localIso('2026-11-21', '18:30')
    expect(iso).not.toBeNull()
    expect(localParts(iso)).toEqual({ date: '2026-11-21', time: '18:30' })
  })

  it('are nothing when either box is empty or wrong', () => {
    expect(localIso('', '18:30')).toBeNull()
    expect(localIso('2026-11-21', '')).toBeNull()
    expect(localIso('someday', '18:30')).toBeNull()
    expect(localParts(null)).toEqual({ date: '', time: '' })
    expect(localParts('not a date')).toEqual({ date: '', time: '' })
  })
})

describe('the dates a draft means', () => {
  it('gives every date the shared start and end', () => {
    const draft = { ...good(), dates: [{ ...newDateDraft(), date: '2026-11-21' }, { ...newDateDraft(), date: '2026-11-22', label: ' Day 2 ' }] }
    const dates = datesOf(draft)
    expect(dates).toEqual([
      { starts: at(2026, 11, 21, 18, 30), ends: at(2026, 11, 21, 21, 0), label: null },
      { starts: at(2026, 11, 22, 18, 30), ends: at(2026, 11, 22, 21, 0), label: 'Day 2' },
    ])
  })

  it('lets each date keep its own times, and end on another day', () => {
    const draft: EventDraft = {
      ...good(),
      sameTimes: false,
      dates: [{ ...newDateDraft(), date: '2026-12-31', start: '22:00', endDate: '2027-01-01', end: '00:30' }],
    }
    expect(datesOf(draft)).toEqual([{ starts: at(2026, 12, 31, 22, 0), ends: at(2027, 1, 1, 0, 30), label: null }])
  })

  it('says which date is wrong', () => {
    expect(datesOf({ ...good(), dates: [{ ...newDateDraft(), date: '' }] })).toBe('Date 1 needs a day and a start time.')
    expect(datesOf({ ...good(), start: '21:00', end: '18:30' })).toBe('Date 1 ends before it starts.')
    expect(datesOf({ ...good(), sameTimes: false, dates: [{ ...newDateDraft(), date: '2026-11-21', start: '18:30', end: 'late' }] })).toBe(
      'Date 1 has an end time that is not a time.',
    )
  })
})

describe('what stops a draft being saved', () => {
  it('is nothing for a complete one', () => {
    expect(draftProblems(good())).toEqual([])
  })

  it('starts each date with its own times, and a ticket type that already has an id', () => {
    const draft = emptyDraft()
    expect(draft.sameTimes).toBe(false)
    expect(draft.ticketTypes[0]).toMatchObject({ isNew: true, name: 'General admission' })
    expect(draft.ticketTypes[0].id).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('names the title, the link and the first date on a blank one', () => {
    const problems = draftProblems(emptyDraft())
    expect(problems).toContain('Give the event a title.')
    expect(problems).toContain('The link needs at least three letters or digits, joined by dashes.')
    expect(problems).toContain('Date 1 needs a day and a start time.')
  })

  it('checks each ticket type', () => {
    const draft = {
      ...good(),
      ticketTypes: [
        { ...newTicketTypeDraft(), name: '', kind: 'paid' as const, price: '' },
        { ...newTicketTypeDraft(), name: 'Give', kind: 'donation' as const, minDonation: 'five' },
        { ...newTicketTypeDraft(), name: 'Standard', quantity: 'lots' },
      ],
    }
    expect(draftProblems(draft)).toEqual([
      'Ticket 1 needs a name.',
      'Ticket 1 needs a price.',
      'Ticket 2: the least to give is not a price.',
      'Ticket 3: the quantity is not a number.',
    ])
  })

  it('holds a ticket to what the database will take', () => {
    const draft = {
      ...good(),
      ticketTypes: [
        { ...newTicketTypeDraft(), name: 'Gold', kind: 'paid' as const, price: '10000.01' },
        { ...newTicketTypeDraft(), name: 'Give', kind: 'donation' as const, minDonation: '20000' },
        { ...newTicketTypeDraft(), name: 'Standard', quantity: '100001' },
      ],
    }
    expect(draftProblems(draft)).toEqual([
      'Ticket 1: the price is £10,000 at most.',
      'Ticket 2: the least to give is £10,000 at most.',
      'Ticket 3: the quantity is 100,000 at most.',
    ])
  })

  it('asks for the day of an opening or closing time, and refuses closing before opening', () => {
    expect(draftProblems({ ...good(), opensAt: { date: '', time: '09:00' }, closesAt: { date: '', time: '17:00' } })).toEqual([
      'Registration opens at a time with no day. Add the day, or clear the time.',
      'Registration closes at a time with no day. Add the day, or clear the time.',
    ])
    expect(draftProblems({ ...good(), opensAt: { date: '2026-11-10', time: '' }, closesAt: { date: '2026-11-09', time: '' } })).toEqual(['Registration closes before it opens.'])
    // Open for one day: from its start to its end.
    expect(draftProblems({ ...good(), opensAt: { date: '2026-11-10', time: '' }, closesAt: { date: '2026-11-10', time: '' } })).toEqual([])
  })

  it('asks which tickets a limited code is for only while there is a paid one to tick', () => {
    const code = { ...newPromoDraft(), code: 'EARLY', value: '10', limited: true, ticketTypeIds: ['gone'] }
    expect(draftProblems({ ...good(), promoCodes: [code] })).toEqual([])
    const paid = { ...newTicketTypeDraft(), name: 'Lunch', kind: 'paid' as const, price: '5' }
    expect(draftProblems({ ...good(), ticketTypes: [paid], promoCodes: [code] })).toEqual(['Promo code 1: tick the tickets it is for, or choose every paid ticket.'])
  })

  it('checks each promo code', () => {
    const draft = {
      ...good(),
      promoCodes: [
        { ...newPromoDraft(), code: 'EARLY', value: '10' },
        { ...newPromoDraft(), code: 'early', value: '120' },
        { ...newPromoDraft(), code: 'X', kind: 'amount' as const, value: '5.00', maxUses: 'many' },
        { ...newPromoDraft(), code: 'COVER', value: '100', covered: '0' },
        { ...newPromoDraft(), code: 'COVERS', value: '100', covered: '2' },
      ],
    }
    expect(draftProblems(draft)).toEqual([
      'Promo code EARLY is listed twice.',
      'Promo code 2 needs a percentage from 1 to 100.',
      'Promo code 3 needs 2 to 30 letters, digits or dashes.',
      'Promo code 3: the number of uses is not a number.',
      'Promo code 4: tickets covered is a number from 1 to 100, or blank for every ticket.',
    ])
  })

  it('keeps the order size from 1 to 100, the most no fewer than the fewest', () => {
    expect(draftProblems({ ...good(), minPerOrder: '0' })).toEqual(['The fewest tickets per order must be from 1 to 100.'])
    expect(draftProblems({ ...good(), minPerOrder: '5', maxPerOrder: '2' })).toEqual(['The most tickets per order is fewer than the fewest.'])
  })

  it('wants https on a payment link', () => {
    expect(draftProblems({ ...good(), paymentLinks: [{ label: 'PayPal', url: 'paypal.me/rim' }] })).toEqual([
      'The payment link "PayPal" must start with https://',
    ])
    expect(draftProblems({ ...good(), paymentLinks: [{ label: 'PayPal', url: 'https://paypal.me/rim' }] })).toEqual([])
  })
})

describe('a saved event back as a draft', () => {
  const full = (): RegistrationEventFull => ({
    event: {
      id: 'e1',
      slug: 'plc-2026',
      title: 'Pastors & Leaders 2026',
      description: null,
      image_path: 'events/x.jpg',
      status: 'published',
      date_mode: 'choose',
      location_name: 'Church Hall',
      address: null,
      latitude: 51.45,
      longitude: -0.97,
      registration_opens_at: null,
      registration_closes_at: at(2026, 11, 20, 23, 59),
      min_per_order: 1,
      max_per_order: 6,
      payment_links: [],
      payment_accounts: [],
      payment_use_church_giving: true,
      payment_note: null,
      allow_pay_at_reception: false,
      add_to_diary: true,
      created_at: '2026-11-01T10:00:00Z',
      updated_at: '2026-11-01T10:00:00Z',
    },
    dates: [
      { id: 'd1', event_id: 'e1', starts_at: at(2026, 11, 21, 18, 30), ends_at: at(2026, 11, 21, 21, 0), label: null, sort_order: 0, diary_event_id: null },
      { id: 'd2', event_id: 'e1', starts_at: at(2026, 11, 22, 18, 30), ends_at: at(2026, 11, 22, 21, 0), label: 'Day 2', sort_order: 1, diary_event_id: null },
    ],
    ticketTypes: [
      { id: 't1', event_id: 'e1', name: 'With lunch', description: null, kind: 'paid', price_pence: 2050, min_donation_pence: null, quantity: 40, sort_order: 0 },
      { id: 't2', event_id: 'e1', name: 'Give', description: 'What you can', kind: 'donation', price_pence: 0, min_donation_pence: 500, quantity: null, sort_order: 1 },
    ],
    promoCodes: [{ id: 'p1', event_id: 'e1', code: 'EARLY', kind: 'amount', value: 500, ticket_type_ids: ['t1'], max_uses: null, uses: 2, active: true }],
  })

  it('keeps the words, sees the dates share their times, and writes prices as typed', () => {
    const draft = draftFromEvent(full())
    expect(draft).toMatchObject({
      title: 'Pastors & Leaders 2026',
      slug: 'plc-2026',
      slugTouched: true,
      imagePath: 'events/x.jpg',
      dateMode: 'choose',
      sameTimes: true,
      start: '18:30',
      end: '21:00',
      locationName: 'Church Hall',
      latitude: 51.45,
      closesAt: { date: '2026-11-20', time: '23:59' },
      opensAt: { date: '', time: '' },
      maxPerOrder: '6',
      allowPayAtReception: false,
      addToDiary: true,
    })
    expect(draft.dates).toEqual([
      { id: 'd1', date: '2026-11-21', start: '18:30', endDate: '', end: '21:00', label: '' },
      { id: 'd2', date: '2026-11-22', start: '18:30', endDate: '', end: '21:00', label: 'Day 2' },
    ])
    expect(draft.ticketTypes).toEqual([
      { id: 't1', isNew: false, name: 'With lunch', description: '', kind: 'paid', price: '20.50', minDonation: '', quantity: '40' },
      { id: 't2', isNew: false, name: 'Give', description: 'What you can', kind: 'donation', price: '', minDonation: '5.00', quantity: '' },
    ])
    expect(draft.promoCodes).toEqual([{ id: 'p1', code: 'EARLY', kind: 'amount', value: '5.00', ticketTypeIds: ['t1'], limited: true, maxUses: '', covered: '', active: true }])
    expect(draftProblems(draft)).toEqual([])
  })

  it('starts the picture in the middle unless the event says where its subject is (0248)', () => {
    expect(draftFromEvent(full()).imageFocus).toEqual({ x: 50, y: 50 })
    const f = full()
    f.event.image_focus_x = 20
    f.event.image_focus_y = 80
    expect(draftFromEvent(f).imageFocus).toEqual({ x: 20, y: 80 })
  })

  it('gives each date its own times when they differ', () => {
    const f = full()
    f.dates[1].starts_at = at(2026, 11, 22, 10, 0)
    const draft = draftFromEvent(f)
    expect(draft.sameTimes).toBe(false)
    expect(draft.dates[1]).toMatchObject({ start: '10:00', end: '21:00' })
  })
})

describe('what an order comes to', () => {
  const type = (over: Partial<PublicTicketType>): PublicTicketType => ({
    id: 't',
    name: 'T',
    description: null,
    kind: 'paid',
    price_pence: 2000,
    min_donation_pence: null,
    quantity: null,
    remaining: null,
    remaining_by_date: {},
    ...over,
  })
  const types = [type({ id: 'free', kind: 'free', price_pence: 0 }), type({ id: 'paid' }), type({ id: 'give', kind: 'donation', price_pence: 0 })]

  it('adds up free, paid and donation tickets', () => {
    expect(
      orderTotals(
        types,
        [
          { ticket_type_id: 'free', quantity: 2, attendee_names: [] },
          { ticket_type_id: 'paid', quantity: 1, attendee_names: [] },
          { ticket_type_id: 'give', quantity: 1, attendee_names: [], donation_pence: 750 },
        ],
        null,
      ),
    ).toEqual({ quantity: 4, subtotal: 2750, discount: 0, total: 2750 })
  })

  it('takes a percentage off the paid tickets only', () => {
    const lines = [
      { ticket_type_id: 'paid', quantity: 2, attendee_names: [] },
      { ticket_type_id: 'give', quantity: 1, attendee_names: [], donation_pence: 1000 },
    ]
    expect(orderTotals(types, lines, { ok: true, code: 'EARLY', kind: 'percent', value: 10, ticket_type_ids: [] })).toEqual({
      quantity: 3,
      subtotal: 5000,
      discount: 400,
      total: 4600,
    })
  })

  it('rounds a percentage the way the database does, to the nearest penny', () => {
    // 15% of £19.99 is £2.9985: the database's `::int` makes that £3.00, and so must the page.
    const odd = [{ ...types.find((t) => t.kind === 'paid')!, id: 'odd', price_pence: 1999 }]
    const lines = [{ ticket_type_id: 'odd', quantity: 1, attendee_names: [] }]
    expect(orderTotals(odd, lines, { ok: true, code: 'X', kind: 'percent', value: 15, ticket_type_ids: [] })).toMatchObject({ discount: 300, total: 1699 })
  })

  it('never takes more off than the tickets it covers cost', () => {
    const lines = [{ ticket_type_id: 'paid', quantity: 1, attendee_names: [] }]
    expect(orderTotals(types, lines, { ok: true, code: 'ALL', kind: 'amount', value: 5000, ticket_type_ids: [] })).toMatchObject({ discount: 2000, total: 0 })
    // A code for other tickets takes nothing off these.
    expect(orderTotals(types, lines, { ok: true, code: 'VIP', kind: 'amount', value: 500, ticket_type_ids: ['vip'] })).toMatchObject({ discount: 0, total: 2000 })
    expect(orderTotals(types, lines, { ok: false })).toMatchObject({ discount: 0 })
  })

  // The same numbers as the 0296 behaviour script, which asks the database.
  describe('a code that says how many tickets it covers (0296)', () => {
    const priced = [
      { ...types.find((t) => t.kind === 'paid')!, id: 'adult', price_pence: 2500 },
      { ...types.find((t) => t.kind === 'paid')!, id: 'child', price_pence: 1000 },
      { ...types.find((t) => t.kind === 'paid')!, id: 'odd', price_pence: 1999 },
    ]
    const code = (over: object) => ({ ok: true as const, code: 'X', kind: 'percent' as const, value: 100, ticket_type_ids: [] as string[], ...over })
    const line = (id: string, quantity: number) => ({ ticket_type_id: id, quantity, attendee_names: [] })

    it('takes it off that many tickets, the dearest first, and charges the rest in full', () => {
      expect(orderTotals(priced, [line('child', 1), line('adult', 3)], code({ tickets_covered: 1 }))).toEqual({ quantity: 4, subtotal: 8500, discount: 2500, total: 6000 })
      expect(orderTotals(priced, [line('adult', 1)], code({ tickets_covered: 1 }))).toMatchObject({ total: 0 })
    })

    it('covers every ticket when it says no number, or the database did not say', () => {
      const half = { value: 50 }
      expect(orderTotals(priced, [line('adult', 2), line('child', 1)], code({ ...half, tickets_covered: null }))).toMatchObject({ discount: 3000 })
      expect(orderTotals(priced, [line('adult', 2), line('child', 1)], code(half))).toMatchObject({ discount: 3000 })
    })

    it('rounds as ever, and never takes more than the covered tickets cost', () => {
      expect(orderTotals(priced, [line('odd', 3)], code({ value: 15, tickets_covered: 2 }))).toMatchObject({ discount: 600 })
      expect(orderTotals(priced, [line('child', 2)], code({ kind: 'amount', value: 5000, tickets_covered: 1 }))).toMatchObject({ discount: 1000, total: 1000 })
    })

    it('counts only the ticket types it is for', () => {
      expect(orderTotals(priced, [line('child', 2), line('adult', 2)], code({ value: 50, tickets_covered: 1, ticket_type_ids: ['adult'] }))).toMatchObject({ discount: 1250 })
    })
  })

  it('knows how many are left, per date when people pick one', () => {
    expect(remainingOf(type({ quantity: null }), 'all', null)).toBeNull()
    expect(remainingOf(type({ quantity: 10, remaining: 3 }), 'all', null)).toBe(3)
    expect(remainingOf(type({ quantity: 10, remaining_by_date: { d1: 4 } }), 'choose', 'd1')).toBe(4)
    expect(remainingOf(type({ quantity: 10, remaining_by_date: { d1: 4 } }), 'choose', 'd2')).toBe(10)
    expect(remainingOf(type({ quantity: 10, remaining_by_date: { d1: 4 } }), 'choose', null)).toBe(10)
  })
})

describe('when an event is, in words', () => {
  it('says the day once and both times', () => {
    const words = whenWords(at(2026, 11, 21, 18, 30), at(2026, 11, 21, 21, 0))
    expect(words).toMatch(/21/)
    expect(words).toMatch(/2026/)
    expect(words).toMatch(/6:30/)
    expect(words).toMatch(/9:00/)
    expect(words).toContain(' – ')
  })

  it('names the second day when it ends on one', () => {
    const words = whenWords(at(2026, 12, 31, 22, 0), at(2027, 1, 1, 0, 30))
    expect(words).toMatch(/31/)
    expect(words).toMatch(/\b1\b/)
    expect(words).toMatch(/12:30/)
  })

  it('is just the start when there is no end', () => {
    expect(whenWords(at(2026, 11, 21, 18, 30), null)).not.toContain('–')
  })
})

/* ------------------------------------------------------------------ */
/* Running the event (0245)                                            */
/* ------------------------------------------------------------------ */

const row = (over: Partial<OrderRow>): OrderRow => ({
  id: 'o1',
  code: 'ABCDEFGHJKMN',
  date_id: null,
  name: 'Ama Owusu',
  email: 'ama@example.org',
  phone: '07700 900123',
  quantity: 2,
  subtotal_pence: 4000,
  discount_pence: 400,
  total_pence: 3600,
  promo_code: 'EARLY',
  payment_status: 'awaiting',
  payment_method: null,
  status: 'confirmed',
  checked_in_at: null,
  notes: null,
  anonymised_at: null,
  created_at: '2026-11-02T10:00:00Z',
  tickets: [
    { ticket_type_id: 't1', attendee_name: 'Ama Owusu', unit_price_pence: 2000 },
    { ticket_type_id: 't1', attendee_name: 'Kofi Owusu', unit_price_pence: 2000 },
  ],
  ...over,
})

describe('where the picture is placed (0248)', () => {
  it('is the focal point as a CSS position, the middle when there is none, kept within the picture', () => {
    expect(imagePosition({ x: 20, y: 80 })).toBe('20% 80%')
    expect(imagePosition(null)).toBe('50% 50%')
    expect(imagePosition(undefined)).toBe('50% 50%')
    expect(imagePosition({ x: -5, y: 140 })).toBe('0% 100%')
    expect(imagePosition({ x: 33.4, y: 66.6 })).toBe('33% 67%')
  })
})

describe('what the door works (0247)', () => {
  const at2 = (y: number, m: number, d: number, h: number) => new Date(y, m - 1, d, h, 0).toISOString()
  const ev = (id: string, over: Partial<EventSummary>): EventSummary => ({
    id,
    slug: id,
    title: id,
    description: null,
    image_path: null,
    status: 'published',
    date_mode: 'all',
    location_name: null,
    address: null,
    latitude: null,
    longitude: null,
    registration_opens_at: null,
    registration_closes_at: null,
    min_per_order: 1,
    max_per_order: 10,
    payment_links: [],
    payment_accounts: [],
    payment_use_church_giving: true,
    payment_note: null,
    allow_pay_at_reception: true,
    add_to_diary: false,
    created_at: '2026-11-01T10:00:00Z',
    updated_at: '2026-11-01T10:00:00Z',
    orders: 0,
    tickets: 0,
    expected_pence: 0,
    received_pence: 0,
    waived_pence: 0,
    awaiting: 0,
    reported: 0,
    owed: 0,
    first_starts_at: null,
    last_ends_at: null,
    anonymised: false,
    ...over,
  })
  const now = new Date(2026, 10, 21, 10, 0)
  const events = [
    ev('next-week', { first_starts_at: at2(2026, 11, 28, 19), last_ends_at: at2(2026, 11, 28, 21) }),
    ev('tonight', { first_starts_at: at2(2026, 11, 21, 18), last_ends_at: at2(2026, 11, 21, 21) }),
    ev('two-days', { status: 'closed', first_starts_at: at2(2026, 11, 20, 18), last_ends_at: at2(2026, 11, 22, 21) }),
    ev('last-week', { first_starts_at: at2(2026, 11, 14, 18), last_ends_at: at2(2026, 11, 14, 21) }),
    ev('draft', { status: 'draft', first_starts_at: at2(2026, 11, 21, 18), last_ends_at: at2(2026, 11, 21, 21) }),
    ev('no-dates', {}),
  ]

  it('is every published or closed event whose last date has not passed, soonest first', () => {
    expect(doorEvents(events, now).map((e) => e.id)).toEqual(['two-days', 'tonight', 'next-week'])
  })

  it('knows which one is on today — a run of days included — and when none is', () => {
    expect(todaysEvent(events, now)?.id).toBe('two-days')
    expect(todaysEvent(events.filter((e) => e.id !== 'two-days'), now)?.id).toBe('tonight')
    expect(todaysEvent(events, new Date(2026, 10, 24, 10, 0))).toBeNull()
  })

  it('names who took the money, or nobody', () => {
    expect(receiverName({ receiver: { first_name: 'Rohit', last_name: 'F' } })).toBe('Rohit F')
    expect(receiverName({ receiver: { first_name: 'Rohit', last_name: null } })).toBe('Rohit')
    expect(receiverName({ receiver: null })).toBe('')
    expect(receiverName({})).toBe('')
  })
})

describe('the workbook for the accounts', () => {
  const full = (): RegistrationEventFull => ({
    event: {
      id: 'e1',
      slug: 'plc-2026',
      title: 'Pastors & Leaders 2026',
      description: null,
      image_path: null,
      status: 'closed',
      date_mode: 'all',
      location_name: null,
      address: null,
      latitude: null,
      longitude: null,
      registration_opens_at: null,
      registration_closes_at: null,
      min_per_order: 1,
      max_per_order: 10,
      payment_links: [],
      payment_accounts: [],
      payment_use_church_giving: true,
      payment_note: null,
      allow_pay_at_reception: true,
      add_to_diary: false,
      created_at: '2026-11-01T10:00:00Z',
      updated_at: '2026-11-01T10:00:00Z',
    },
    dates: [{ id: 'd1', event_id: 'e1', starts_at: at(2026, 11, 21, 18, 30), ends_at: null, label: null, sort_order: 0, diary_event_id: null }],
    ticketTypes: [
      { id: 't1', event_id: 'e1', name: 'With lunch', description: null, kind: 'paid', price_pence: 2000, min_donation_pence: null, quantity: 40, sort_order: 0 },
      { id: 't2', event_id: 'e1', name: 'Standard', description: null, kind: 'free', price_pence: 0, min_donation_pence: null, quantity: null, sort_order: 1 },
    ],
    promoCodes: [],
  })
  const orders = [
    row({ payment_method: 'bank', notes: 'Asked for a receipt' }),
    row({ id: 'o2', code: 'BCDEFGHJKMNP', name: 'Ben Joseph', quantity: 1, subtotal_pence: 0, discount_pence: 0, total_pence: 0, promo_code: null, payment_status: 'not_needed', tickets: [{ ticket_type_id: 't2', attendee_name: null, unit_price_pence: 0 }] }),
    row({ id: 'o3', code: 'CDEFGHJKMNPQ', name: 'Asha Mathew', status: 'cancelled', quantity: 1, subtotal_pence: 2000, discount_pence: 0, total_pence: 2000, promo_code: null, tickets: [{ ticket_type_id: 't1', attendee_name: null, unit_price_pence: 2000 }] }),
    // At the door (0247): no address, paid in cash to a named person, with a receipt reference from an earlier try.
    row({
      id: 'o4',
      code: 'DEFGHJKMNPQR',
      name: 'Walk In',
      email: null,
      phone: null,
      quantity: 1,
      subtotal_pence: 2000,
      discount_pence: 0,
      total_pence: 2000,
      promo_code: null,
      payment_status: 'received',
      payment_method: 'reception',
      source: 'walk_in',
      proof_reference: 'REF-99',
      received_at: at(2026, 11, 21, 18, 40),
      receiver: { first_name: 'Rohit', last_name: 'F' },
      checked_in_at: at(2026, 11, 21, 18, 40),
      tickets: [{ ticket_type_id: 't1', attendee_name: null, unit_price_pence: 2000 }],
    }),
  ]

  it('has every order, every ticket and the sums, money in pounds', () => {
    const [ordersSheet, ticketsSheet, summary] = buildRegistrationWorkbook(full(), orders)
    expect(ordersSheet.name).toBe('Orders')
    expect(ordersSheet.columns.map((c) => c.label)).toEqual([
      'Code', 'Name', 'Email', 'Email status', 'Phone', 'Date', 'Tickets', 'Subtotal (£)', 'Discount (£)', 'Promo code', 'Invitation', 'Total (£)', 'Payment', 'Paid by', 'Status', 'Checked in', 'Registered',
      'How', 'Received at', 'Received by', 'Receipt reference', 'Verified at', 'Verified by', 'Refund', 'Refunded at', 'Refunded by', 'Notes',
    ])
    expect(ordersSheet.rows[0].slice(0, 5)).toEqual(['ABCDEFGHJKMN', 'Ama Owusu', 'ama@example.org', 'Not emailed', '07700 900123'])
    expect(ordersSheet.rows[0].slice(6, 15)).toEqual([2, 40, 4, 'EARLY', '', 36, 'Awaiting payment', 'Bank transfer', 'Registered'])
    expect(ordersSheet.rows[0].slice(17, 27)).toEqual(['Online', '', '', '', '', '', '', '', '', 'Asked for a receipt'])
    expect(ordersSheet.rows[2][14]).toBe('Cancelled')
    // The walk-in: no address (so nothing to say about an email), how it came, who took the money and when.
    expect(ordersSheet.rows[3].slice(0, 5)).toEqual(['DEFGHJKMNPQR', 'Walk In', '', '', ''])
    expect(ordersSheet.rows[3].slice(12, 14)).toEqual(['Paid', 'At reception'])
    expect(ordersSheet.rows[3].slice(17, 21)).toEqual(['At the door', expect.stringMatching(/21.*2026.*6:40|2026.*21.*6:40/), 'Rohit F', 'REF-99'])

    expect(ticketsSheet.rows).toEqual([
      ['ABCDEFGHJKMN', 'Ama Owusu', 'With lunch', 'Ama Owusu', 20, 'All dates', 'Registered'],
      ['ABCDEFGHJKMN', 'Ama Owusu', 'With lunch', 'Kofi Owusu', 20, 'All dates', 'Registered'],
      ['BCDEFGHJKMNP', 'Ben Joseph', 'Standard', '', 0, 'All dates', 'Registered'],
      ['CDEFGHJKMNPQ', 'Asha Mathew', 'With lunch', '', 20, 'All dates', 'Cancelled'],
      ['DEFGHJKMNPQR', 'Walk In', 'With lunch', '', 20, 'All dates', 'Registered'],
    ])

    expect(summary.rows[0]).toEqual(['With lunch', 20, 3, 40, 60])
    expect(summary.rows[1]).toEqual(['Standard', 'Free', 1, 'No limit', 0])
    expect(summary.rows).toContainEqual(['Registered orders', 3, '', '', ''])
    expect(summary.rows).toContainEqual(['Tickets', 4, '', '', ''])
    expect(summary.rows).toContainEqual(['Cancelled orders', 1, '', '', ''])
    expect(summary.rows).toContainEqual(['Expected (£)', 56, '', '', ''])
    expect(summary.rows).toContainEqual(['Received (£)', 20, '', '', ''])
    expect(summary.rows).toContainEqual(['Waived (£)', 0, '', '', ''])
    expect(summary.rows).toContainEqual(['Still to come (£)', 36, '', '', ''])
  })

  it('adds a column a day, and each day’s count, for an event checked in on more than one day (0314)', () => {
    const fri = { on_date: '2026-11-20', checked_in_at: at(2026, 11, 20, 18, 15) }
    const sat = { on_date: '2026-11-21', checked_in_at: at(2026, 11, 21, 10, 2) }
    const both = row({ code: 'AAAAAAAAAAAA', name: 'Both Days', quantity: 2, checked_in_at: sat.checked_in_at, check_ins: [sat, fri] })
    const friday = row({ code: 'BBBBBBBBBBBB', name: 'Friday Only', quantity: 1, checked_in_at: fri.checked_in_at, check_ins: [fri] })
    const never = row({ code: 'CCCCCCCCCCCC', name: 'Never Came', checked_in_at: null, check_ins: [] })
    const [ordersSheet, , summary] = buildRegistrationWorkbook(full(), [both, friday, never])
    const labels = ordersSheet.columns.map((c) => c.label)
    const at0 = labels.indexOf('Checked in')
    // Straight after the latest check-in: one column for each day, the first first.
    expect(labels.slice(at0 + 1, at0 + 3).every((l) => l.startsWith('In: '))).toBe(true)
    expect(labels[at0 + 3]).toBe('Registered')
    expect(ordersSheet.rows[0].length).toBe(labels.length)
    // Both days for one, the first alone for another, neither for the third.
    expect(ordersSheet.rows[0].slice(at0 + 1, at0 + 3).every((v) => v !== '')).toBe(true)
    expect(ordersSheet.rows[1][at0 + 1]).not.toBe('')
    expect(ordersSheet.rows[1][at0 + 2]).toBe('')
    expect(ordersSheet.rows[2].slice(at0 + 1, at0 + 3)).toEqual(['', ''])
    const counts = summary.rows.filter((r) => String(r[0]).startsWith('Checked in: '))
    expect(counts.map((r) => [r[1], r[2]])).toEqual([
      [2, '3 people'],
      [1, '2 people'],
    ])
  })

  it('leaves the sheet as it was for an event checked in on one day', () => {
    const fri = { on_date: '2026-11-20', checked_in_at: at(2026, 11, 20, 18, 15) }
    const [ordersSheet, , summary] = buildRegistrationWorkbook(full(), [row({ checked_in_at: fri.checked_in_at, check_ins: [fri] })])
    expect(ordersSheet.columns.some((c) => c.label.startsWith('In: '))).toBe(false)
    // The one day is still counted in the sums.
    expect(summary.rows.filter((r) => String(r[0]).startsWith('Checked in: '))).toHaveLength(1)
  })

  it('says what became of each order’s email (0283)', () => {
    const sheet = (over: Parameters<typeof row>[0]) => buildRegistrationWorkbook(full(), [row(over)])[0].rows[0][3]
    expect(sheet({ email_status: 'delivered', email_sent_at: at(2026, 11, 3, 9, 0) })).toBe('Delivered')
    expect(sheet({ email_status: 'bounced', email_sent_at: at(2026, 11, 3, 9, 0) })).toBe('Bounced')
    expect(sheet({ email_status: 'suppressed' })).toBe('Bounced')
    expect(sheet({ email_status: 'failed' })).toBe('Not sent')
    expect(sheet({ email_status: 'sent' })).toBe('Sent')
    expect(sheet({ email_status: 'delayed' })).toBe('Delayed')
    expect(sheet({ email_status: null, email_sent_at: at(2026, 11, 3, 9, 0) })).toBe('Emailed (not tracked)')
    expect(sheet({ email: null, email_status: 'delivered' })).toBe('')
  })

  it('keeps a waived payment out of the money received, and out of what is expected', () => {
    // £20 let go is not £20 in the bank: it used to be added to "Received or waived".
    const sheets = buildRegistrationWorkbook(full(), [
      row({ id: 'a', total_pence: 2000, payment_status: 'received' }),
      row({ id: 'b', total_pence: 3000, payment_status: 'waived' }),
      row({ id: 'c', total_pence: 2500, payment_status: 'awaiting' }),
      row({ id: 'd', total_pence: 1500, payment_status: 'reported' }),
      row({ id: 'e', total_pence: 9900, payment_status: 'received', status: 'cancelled' }),
    ])
    const summary = sheets[2].rows
    expect(summary).toContainEqual(['Received (£)', 20, '', '', ''])
    expect(summary).toContainEqual(['Waived (£)', 30, '', '', ''])
    expect(summary).toContainEqual(['Still to come (£)', 40, '', '', ''])
    expect(summary).toContainEqual(['Expected (£)', 60, '', '', ''])
    expect(summary.map((r) => r[0])).not.toContain('Received or waived (£)')
  })

  it('names the invitation link an order came by (0295), and leaves the rest blank', () => {
    const cell = (over: Parameters<typeof row>[0], names?: Record<string, string>) => buildRegistrationWorkbook(full(), [row(over)], names)[0].rows[0][10]
    expect(cell({ invite_id: 'i1' }, { i1: 'Rim Youth WhatsApp' })).toBe('Rim Youth WhatsApp')
    // A link the page could not name (its list had not loaded, or it was deleted since) is still an invitation.
    expect(cell({ invite_id: 'i9' }, { i1: 'Rim Youth WhatsApp' })).toBe('Invitation')
    expect(cell({ invite_id: null })).toBe('')
    expect(cell({})).toBe('')
  })

  it('names the file after the event and the day', () => {
    expect(registrationExportFileName('plc-2026', new Date(2026, 10, 3, 9, 0))).toBe('registrations-plc-2026-2026-11-03.xlsx')
  })
})

describe('what the Registrations page says about keeping details', () => {
  it('reads the retention setting, and for ever', () => {
    expect(lifespanOf('registrations', { registration_retention_days: 90 })).toContain('blanked 90 days after its last date')
    expect(lifespanOf('registrations', { registration_retention_days: 14 })).toContain('blanked 2 weeks after')
    expect(lifespanOf('registrations', { registration_retention_days: null })).toContain('never blanked')
    expect(lifespanOf('registrations', {})).toContain('90 days')
  })
})

describe('a check-in is a day’s (0254)', () => {
  it('counts a check-in as today’s only on the same day', () => {
    const now = new Date(2026, 10, 21, 19, 0)
    expect(checkedInToday({ checked_in_at: new Date(2026, 10, 21, 18, 40).toISOString() }, now)).toBe(true)
    expect(checkedInToday({ checked_in_at: new Date(2026, 10, 20, 18, 40).toISOString() }, now)).toBe(false)
    expect(checkedInToday({ checked_in_at: null }, now)).toBe(false)
  })
})
