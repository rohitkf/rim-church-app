import { describe, expect, it } from 'vitest'
import { defaultNavLabel } from './navNames'
import { REMINDER_KINDS, remindersByPage, toReminders, withoutAnswered, type OpenRequest } from './reminders'

const now = new Date('2026-10-23T12:00:00Z').getTime()
const row = (over: Partial<OpenRequest>): OpenRequest => ({
  kind: 'poll',
  ref_id: 'p1',
  title: 'Which Sunday suits the picnic?',
  detail: null,
  on_date: null,
  due_at: null,
  created_at: '2026-10-22T12:00:00Z',
  ...over,
})

describe('under the page each belongs to (0455)', () => {
  const kinds = (list: Partial<OpenRequest>[]) => remindersByPage(toReminders(list.map(row), now)).map((g) => [g.page, g.items.map((r) => r.kind)])

  it('keeps purchases, claims and late answers apart, the soonest due page first', () => {
    expect(
      kinds([
        { kind: 'purchase_approve', ref_id: 'b1' },
        { kind: 'late_answer', ref_id: 's1' },
        { kind: 'claim_pay', ref_id: 'c1' },
        { kind: 'purchase_buy', ref_id: 'b2' },
        { kind: 'availability', ref_id: 's2', due_at: '2026-10-24T12:00:00Z' },
      ]),
    ).toEqual([
      ['/availability', ['availability', 'late_answer']],
      ['/purchases', ['purchase_approve', 'purchase_buy']],
      ['/expenses', ['claim_pay']],
    ])
  })

  it('leads each request to where it is answered', () => {
    const to = (kind: string) => toReminders([row({ kind, ref_id: 'x1' })], now)[0].href
    expect([to('late_answer'), to('release_request'), to('stage_move'), to('stage_template'), to('reg_payment'), to('reg_refund')]).toEqual([
      '/availability?service=x1',
      '/rota?service=x1',
      '/stage/x1',
      '/settings/stage',
      '/registrations/x1',
      '/registrations/x1',
    ])
    expect([to('join_request'), to('diary_request'), to('guest_pastor'), to('dbs_check'), to('owner_offer')]).toEqual(['/departments', '/diary', '/guest-pastors', '/dbs', '/volunteers'])
  })

  it('tells two people asking about one service apart', () => {
    const [a, b] = toReminders([row({ kind: 'late_answer', ref_id: 's1' }), row({ kind: 'late_answer', ref_id: 's1', created_at: '2026-10-22T13:00:00Z' })], now)
    expect(a.key).not.toBe(b.key)
  })

  it('has a page in the menu for every kind, so no heading is made up', () => {
    for (const [kind, k] of Object.entries(REMINDER_KINDS)) expect(defaultNavLabel(k.page), kind).toBeTruthy()
  })
})

describe('what the dashboard reminds somebody of (0178)', () => {
  it('turns each kind into words and a deep link', () => {
    const [poll, avail, mention] = toReminders(
      [
        row({ kind: 'poll', ref_id: 'p1', due_at: '2026-10-25T12:00:00Z' }),
        row({ kind: 'availability', ref_id: 's1', title: 'English Service', detail: 'Media', on_date: '2026-10-25', due_at: '2026-10-26T12:00:00Z' }),
        row({ kind: 'mention', ref_id: 'm1', title: 'Can you bring the cables?' }),
      ],
      now,
    )
    expect(poll).toMatchObject({ eyebrow: 'A poll for you', href: '/polls?poll=p1', actionLabel: 'Answer', detail: 'Closes in 2 days' })
    expect(avail).toMatchObject({ eyebrow: 'Can you serve?', href: '/availability', title: 'English Service' })
    // The day and the team are tags of their own, not words in the small print.
    expect(avail.day).toMatch(/25/)
    expect(avail.teams).toEqual(['Media'])
    expect(avail.detail).toBe('Answers close in 3 days')
    const [two] = toReminders([row({ kind: 'availability', ref_id: 's2', detail: 'Audio, Media, Worship', on_date: '2026-10-25' })], now)
    expect(two.teams).toEqual(['Audio', 'Media', 'Worship'])
    expect(two.detail).toBeUndefined()
    expect(mention).toMatchObject({ eyebrow: 'You were mentioned', readsOnOpen: 'mention' })
    expect(toReminders([row({ kind: 'team_mention', ref_id: 'm2', title: 'Cables?' })], now)[0]).toMatchObject({ href: '/team-chat?message=m2', readsOnOpen: 'team_mention' })
  })

  it('puts the soonest due first and colours what is due within a day', () => {
    const list = toReminders(
      [
        row({ ref_id: 'later', due_at: '2026-10-30T12:00:00Z' }),
        row({ ref_id: 'none', due_at: null }),
        row({ ref_id: 'soon', due_at: '2026-10-23T18:00:00Z' }),
      ],
      now,
    )
    expect(list.map((r) => r.refId)).toEqual(['soon', 'later', 'none'])
    expect(list.map((r) => r.tone)).toEqual(['warning', 'accent', 'accent'])
  })

  it('leaves out a kind the app does not know yet', () => {
    expect(toReminders([row({ kind: 'something_new' })], now)).toEqual([])
  })
})

/*
 * Answering takes the reminder off the dashboard at once, rather than
 * leaving the cached "Give availability" up until the next fetch lands.
 */
describe('withoutAnswered', () => {
  const ask = (ref: string, teams: string): OpenRequest => ({
    kind: 'availability',
    ref_id: ref,
    title: 'English Service',
    detail: teams,
    on_date: '2026-11-15',
    due_at: null,
    created_at: null,
  })
  const poll: OpenRequest = { ...ask('s1', ''), kind: 'poll', detail: null }

  it('drops the service once its only team is answered', () => {
    expect(withoutAnswered([ask('s1', 'Media')], 's1', 'Media')).toEqual([])
  })

  it('keeps it for the teams still to answer', () => {
    expect(withoutAnswered([ask('s1', 'Audio, Media')], 's1', 'Media')).toEqual([ask('s1', 'Audio')])
  })

  it('leaves other services and other kinds alone', () => {
    const rows = [ask('s2', 'Media'), poll]
    expect(withoutAnswered(rows, 's1', 'Media')).toEqual(rows)
  })
})

describe('the church card, waiting for an answer (0449)', () => {
  it('says what it is for, and only what to do when no reason came with it', () => {
    const said = (over: Partial<OpenRequest>) => toReminders([row({ kind: 'card_offer', title: 'Grace is giving you the church card', ...over })], now)[0].detail
    expect(said({ detail: 'Milk' })).toBe('For: Milk. Say yes once it is in your hand')
    expect(said({ detail: null })).toBe('Say yes once it is in your hand')
    expect(said({ kind: 'card_claim', detail: 'Milk' })).toBe('For: Milk. It is still in your name. Is that right?')
  })
})

describe('a call report waiting to be read (0385)', () => {
  it('is a reminder for whoever oversees calls, naming who was called and who called', () => {
    const [r] = toReminders([row({ kind: 'call_report', ref_id: 'r1', title: 'Mia Member', detail: 'Kofi Helper called them and wrote a report' })], now)
    expect(r).toMatchObject({ eyebrow: 'A call report to read', title: 'Mia Member', detail: 'Kofi Helper called them and wrote a report', href: '/calls', actionLabel: 'Read it' })
  })
})

describe('the yearly Gift Aid check (0390)', () => {
  it('is a reminder that opens Giving, where it is answered', () => {
    const [r] = toReminders(
      [row({ kind: 'gift_aid_check', ref_id: 'd1', title: 'Your Gift Aid declaration', detail: 'Is it still right? You pay enough UK tax, and your name and address are the same' })],
      now,
    )
    expect(r).toMatchObject({ eyebrow: 'Once a year, on Giving', title: 'Your Gift Aid declaration', href: '/giving', actionLabel: 'Check it' })
    expect(r.detail).toContain('Is it still right?')
  })
})
