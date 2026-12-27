import { describe, expect, it } from 'vitest'
import appSource from '../App.tsx?raw'
import {
  FORM_PATH,
  claimsFor,
  formState,
  formUrl,
  moneyTotal,
  neverWent,
  pastorInitials,
  pastorName,
  summarise,
  visitDays,
  visitWhen,
  type GuestDirectory,
  type GuestMail,
  type GuestPastor,
  type GuestVisit,
} from './guestPastors'

const TODAY = '2026-12-03'
const pastor = (id: string, name: string, over: Partial<GuestPastor> = {}): GuestPastor => ({
  id,
  number: 1,
  title: 'Pastor',
  name,
  email: null,
  phone: null,
  more_phones: [],
  home_church: null,
  place: null,
  photo_path: null,
  notes: null,
  guest_id: null,
  created_at: '2026-01-01T00:00:00Z',
  pending: false,
  ...over,
})
const visit = (id: string, pastorId: string, from: string, to: string, over: Partial<GuestVisit> = {}): GuestVisit => ({
  id,
  pastor_id: pastorId,
  occasion: null,
  from_date: from,
  to_date: to,
  days_theirs: false,
  token: 'a'.repeat(32),
  answers: null,
  submitted_at: null,
  answered_at: null,
  notes: null,
  maybe_same_as: null,
  created_at: '2026-01-01T00:00:00Z',
  ...over,
})

/*
 * The email a pastor is sent says this address. Change it, or drop its
 * route, and links already sent open a page that is not there.
 */
describe('what an emailed link depends on', () => {
  it('keeps the form where the emails say it is', () => {
    expect(FORM_PATH).toBe('/guest-form')
    expect(formUrl('abc')).toBe('https://rim-church-app.vercel.app/guest-form/abc')
  })

  it('keeps a route at that path, outside the signed-in app', () => {
    expect(appSource).toContain(`path="${FORM_PATH}/:token"`)
  })
})

describe('a visit’s days', () => {
  it('is short enough for a card’s title', () => {
    expect(visitDays('2026-01-26', '2026-01-26')).toBe('26 Jan 2026')
    expect(visitDays('2026-01-26', '2026-01-28')).toBe('26 to 28 Jan 2026')
    expect(visitDays('2026-01-30', '2026-02-02')).toBe('30 Jan to 2 Feb 2026')
    expect(visitDays('2026-12-30', '2027-01-02')).toBe('30 Dec 2026 to 2 Jan 2027')
    // The pastor has been asked for the days and has not said (0368).
    expect(visitDays(null, null)).toBe('No days yet')
  })

  it('is to come, on now, or over', () => {
    expect(visitWhen({ from_date: '2026-12-05', to_date: '2026-12-07' }, TODAY)).toBe('coming')
    expect(visitWhen({ from_date: '2026-12-01', to_date: '2026-12-03' }, TODAY)).toBe('now')
    expect(visitWhen({ from_date: '2026-11-01', to_date: '2026-12-02' }, TODAY)).toBe('past')
    // No days yet: still to come, so its link is offered and its form awaited.
    expect(visitWhen({ from_date: null, to_date: null }, TODAY)).toBe('coming')
  })
})

describe('where a visit’s form stands', () => {
  const coming = visit('v1', 'p1', '2026-12-10', '2026-12-12')
  const mail = (kind: GuestMail['kind']): GuestMail => ({ id: 'm', visit_id: 'v1', kind, email: 'g@example.org', created_at: '2026-12-01T10:00:00Z', sent_at: null, failed: null })

  it('is not sent, then awaited, then received', () => {
    expect(formState(coming, [], TODAY)).toBe('not_sent')
    expect(formState(coming, [mail('invite')], TODAY)).toBe('waiting')
    expect(formState({ ...coming, answers: { full_name: 'G', signed_name: 'G' } }, [mail('invite')], TODAY)).toBe('received')
    // Unsigned, it is what the church filled in for them, whatever became of the account that did.
    expect(formState({ ...coming, answers: { full_name: 'G' }, answers_by: null }, [mail('invite')], TODAY)).toBe('entered')
  })

  it('is no form at all for a visit that is over without one', () => {
    expect(formState(visit('v1', 'p1', '2023-06-03', '2023-06-03'), [], TODAY)).toBe('none')
  })
})

describe('the money on a visit', () => {
  it('adds up what the church wrote down for that visit alone', () => {
    const money = [
      { id: 'a', visit_id: 'v1', kind: 'honorarium' as const, amount_pence: 15000, note: null, paid_on: null },
      { id: 'b', visit_id: 'v1', kind: 'travel' as const, amount_pence: 4250, note: null, paid_on: null },
      { id: 'c', visit_id: 'v2', kind: 'gift' as const, amount_pence: 999, note: null, paid_on: null },
    ]
    expect(moneyTotal(money, 'v1')).toBe(19250)
  })

  it('takes the claims raised for them within a fortnight either side', () => {
    const claim = (id: string, on: string) => ({ id, number: 1, amount_pence: 100, spent_on: on, what_for: 'x', status: 'paid' })
    const got = claimsFor({ from_date: '2026-06-05', to_date: '2026-06-07' }, [claim('before', '2026-05-22'), claim('during', '2026-06-06'), claim('after', '2026-06-21'), claim('early', '2026-05-21'), claim('late', '2026-06-22')])
    expect(got.map((c) => c.id)).toEqual(['before', 'during', 'after'])
    // A visit with no days yet has no fortnight to look in (0368).
    expect(claimsFor({ from_date: null, to_date: null }, [claim('any', '2026-06-06')])).toEqual([])
  })
})

/*
 * A visit the pastor dates (0368): added with no days, they say them on
 * the form. Until they do it is still to come, and still wants its form.
 */
describe('a visit with no days yet', () => {
  const asked = (id: string, pastorId: string, over: Partial<GuestVisit> = {}) => visit(id, pastorId, '', '', { from_date: null, to_date: null, days_theirs: true, ...over })

  it('is waiting on its form like any visit that is coming', () => {
    expect(formState(asked('v1', 'p1'), [], TODAY)).toBe('not_sent')
  })

  it('puts its pastor among those coming, after the ones whose days are known, and says the form is wanted', () => {
    const d: GuestDirectory = {
      pastors: [pastor('asked', 'Asked Pastor'), pastor('soon', 'Soon Pastor'), pastor('past', 'Past Pastor')],
      visits: [asked('a1', 'asked'), visit('s1', 'soon', '2026-12-10', '2026-12-12', { answers: { full_name: 'x' } }), visit('p1', 'past', '2025-01-01', '2025-01-02')],
    }
    const rows = summarise(d, TODAY)
    expect(rows.map((r) => r.pastor.id)).toEqual(['soon', 'asked', 'past'])
    expect(rows.find((r) => r.pastor.id === 'asked')).toMatchObject({ when: 'coming', needs: 'form' })
  })

  it('is the nearest only when no dated visit is ahead of it', () => {
    const d: GuestDirectory = { pastors: [pastor('p', 'P')], visits: [asked('a1', 'p'), visit('d1', 'p', '2027-01-10', '2027-01-12')] }
    expect(summarise(d, TODAY)[0].nearest?.id).toBe('d1')
  })
})

describe('the directory as a list', () => {
  const d = {
    pastors: [pastor('past', 'Old Visitor'), pastor('now', 'Here Today'), pastor('never', 'No Visits'), pastor('soon', 'Coming Soon'), pastor('later', 'Coming Later'), pastor('older', 'Older Visitor')],
    visits: [
      visit('v1', 'past', '2026-06-01', '2026-06-02', { answers: { full_name: 'x' } }),
      visit('v2', 'now', '2026-12-02', '2026-12-04', { answers: { full_name: 'x' } }),
      visit('v3', 'soon', '2026-12-10', '2026-12-12'),
      visit('v4', 'later', '2027-02-01', '2027-02-02', { answers: { full_name: 'x' }, maybe_same_as: 'past' }),
      visit('v5', 'older', '2023-06-03', '2023-06-03'),
      visit('v6', 'soon', '2024-01-01', '2024-01-02', { answers: { full_name: 'x' } }),
    ],
  }
  const rows = summarise(d, TODAY)

  it('puts whoever is here first, then who is coming soonest, then the rest by their last visit', () => {
    expect(rows.map((r) => r.pastor.id)).toEqual(['now', 'soon', 'later', 'past', 'older', 'never'])
  })

  it('counts visits and names the nearest: the one coming, not the one that was', () => {
    const soon = rows.find((r) => r.pastor.id === 'soon')!
    expect(soon.visits).toBe(2)
    expect(soon.nearest?.id).toBe('v3')
  })

  it('says what needs somebody: a form not back, or an entry that may be here twice', () => {
    expect(rows.find((r) => r.pastor.id === 'soon')!.needs).toBe('form')
    expect(rows.find((r) => r.pastor.id === 'later')!.needs).toBe('merge')
    // A visit long over with no form is not waiting on anybody.
    expect(rows.find((r) => r.pastor.id === 'older')!.needs).toBeNull()
  })
})

describe('names', () => {
  it('puts the title first, where there is one', () => {
    expect(pastorName({ title: 'Rev', name: 'Anna George' })).toBe('Rev Anna George')
    expect(pastorName({ title: null, name: 'Anna George' })).toBe('Anna George')
  })

  it('gives two letters for a pastor with no photo', () => {
    expect(pastorInitials('Gideon Clayton')).toBe('GC')
    expect(pastorInitials('Bartholomew Alexander Kunnumpurathu')).toBe('BK')
    expect(pastorInitials('Cher')).toBe('C')
  })
})

describe('an email that never went', () => {
  const mail = { id: 'm', visit_id: 'v', kind: 'invite', email: 'a@b.test', created_at: '2026-12-01T10:00:00Z', sent_at: null, failed: null } as GuestMail
  it('is said to have failed once the day it is tried again for is over, and not before', () => {
    expect(neverWent(mail, Date.parse('2026-12-02T09:59:00Z'))).toBe(false)
    expect(neverWent(mail, Date.parse('2026-12-02T10:01:00Z'))).toBe(true)
    expect(neverWent({ ...mail, sent_at: '2026-12-01T10:00:05Z' }, Date.parse('2026-12-09T10:00:00Z'))).toBe(false)
  })
})
