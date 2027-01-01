import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from './appSettings'
import { levelsFrom } from './pageCells'
import { pageOpening, type PageWho } from './pageOpening'
import { decide, type CapabilityKey, type Holder, type Overrides, type Where } from './permissions'

/*
 * A page in the grid opens by the grid's own answer (0274) — decide(), the
 * same may() can_open_page() asks — so a page kept to the Admins, or to
 * the Owner, is closed to whoever that leaves out. Each answer here is the
 * one the local database gave for the same cells.
 */

const base: Holder = { myId: 'me', owner: false, admin: false, ledTeams: [], memberTeams: [] }
const people = {
  owner: { ...base, owner: true, admin: true },
  admin: { ...base, admin: true },
  head: { ...base, ledTeams: ['t'], headTeams: ['t'], assistTeams: [], memberTeams: ['t'] },
  member: { ...base, memberTeams: ['t'] },
  church: base,
  // A Pastor on no team: what the role alone opens (0214).
  pastor: { ...base, pastor: true },
  overwatch: { ...base, overwatch: true },
} satisfies Record<string, Holder>

function opens(who: keyof typeof people, path: string, overrides: Overrides, settings = DEFAULT_SETTINGS) {
  const holder = people[who]
  const asked: PageWho = {
    myId: 'me',
    standing: holder.admin ? 'admin' : holder.ledTeams.length ? 'lead' : holder.memberTeams.length ? 'member' : 'church',
    isAdmin: holder.admin,
    isOwner: holder.owner,
    isOverwatch: who === 'overwatch',
    isPastor: false,
    teamIds: holder.memberTeams,
    clockInViewer: false,
    prayerCarer: false,
    opens: (cap: CapabilityKey, where?: Where) => decide(overrides, holder, cap, where),
  }
  return pageOpening(path, asked, settings, levelsFrom(overrides)).open
}

const everyone = ['owner', 'admin', 'head', 'member', 'church'] as const
const who = (path: string, overrides: Overrides) => everyone.filter((p) => opens(p, path, overrides))

describe('claims, purchases and the staff rota (0416 to 0418)', () => {
  it('open to everybody on a team, though asking for a purchase is only for their own team', () => {
    expect(who('/expenses', {})).toEqual(['owner', 'admin', 'head', 'member'])
    expect(who('/purchases', {})).toEqual(['owner', 'admin', 'head', 'member'])
  })

  it('open Purchase Requests to Overwatch by its switch (0425), and claims and the staff rota only by their own rights', () => {
    expect(opens('overwatch', '/purchases', {})).toBe(true)
    expect(opens('overwatch', '/purchases', {}, { ...DEFAULT_SETTINGS, overwatch_pages: { purchases: false } })).toBe(false)
    expect(opens('overwatch', '/expenses', {})).toBe(false)
    expect(opens('overwatch', '/expenses', { 'claims.handle': { overwatch: 'all' } })).toBe(true)
    expect(opens('overwatch', '/staff-rota', {})).toBe(false)
  })

  it('keep Newcomers to the Owner and an Admin, each tab by its own right (0460)', () => {
    expect(who('/newcomers', {})).toEqual(['owner', 'admin'])
    // The list's own roles, and a Pastor, who is no part of who(): see below.
    expect(who('/newcomers-list', {})).toEqual(['owner', 'admin'])
    // Somebody given only the form opens the page that starts it, and not the list.
    expect(who('/newcomers', { 'newcomers.register': { member: 'all' } })).toEqual(['owner', 'admin', 'head', 'member'])
    expect(who('/newcomers-list', { 'newcomers.register': { member: 'all' } })).toEqual(['owner', 'admin'])
    expect(opens('pastor', '/newcomers-list', { 'newcomers.view': { pastor: 'all' } })).toBe(true)
    expect(opens('pastor', '/newcomers', { 'newcomers.view': { pastor: 'all' } })).toBe(false)
    // One day's registrations (0461): by its own right, or by either that reads the whole list. It opens nothing else.
    expect(who('/newcomers-day', {})).toEqual(['owner', 'admin'])
    // A Pastor has the day out of the box (0462) and the whole list (0466), and not the form; the Owner can take either away.
    expect(opens('pastor', '/newcomers-day', {})).toBe(true)
    expect(opens('pastor', '/newcomers', {})).toBe(false)
    expect(opens('pastor', '/newcomers-list', {})).toBe(true)
    expect(opens('pastor', '/newcomers-list', { 'newcomers.view': { pastor: 'none' } })).toBe(false)
    // With the list taken away the day is still theirs by its own right.
    expect(opens('pastor', '/newcomers-day', { 'newcomers.view': { pastor: 'none' } })).toBe(true)
    // A team given the form (0466, the Volunteer team) is a grant and no rule of the grid: nobody's standing opens it.
    expect(opens('member', '/newcomers', {})).toBe(false)
    expect(opens('overwatch', '/newcomers-day', {})).toBe(false)
    // The day alone taken away leaves it open by the list (0466); both taken away shuts it.
    expect(opens('pastor', '/newcomers-day', { 'newcomers.day': { pastor: 'none' } })).toBe(true)
    expect(opens('pastor', '/newcomers-day', { 'newcomers.day': { pastor: 'none' }, 'newcomers.view': { pastor: 'none' } })).toBe(false)
    expect(who('/newcomers-day', { 'newcomers.day': { member: 'all' } })).toEqual(['owner', 'admin', 'head', 'member'])
    expect(who('/newcomers-list', { 'newcomers.day': { member: 'all' } })).toEqual(['owner', 'admin'])
    expect(who('/newcomers', { 'newcomers.day': { member: 'all' } })).toEqual(['owner', 'admin'])
    expect(opens('pastor', '/newcomers-day', { 'newcomers.view': { pastor: 'all' } })).toBe(true)
    expect(opens('member', '/newcomers-day', { 'newcomers.register': { member: 'all' } })).toBe(false)
    // Whoever keeps the list has both: the form's wording is set on the first.
    expect(opens('pastor', '/newcomers', { 'newcomers.manage': { pastor: 'all' } })).toBe(true)
    expect(opens('admin', '/newcomers-list', { 'newcomers.view': { admin: 'none' }, 'newcomers.manage': { admin: 'none' } })).toBe(false)
  })

  it('keep the church card to the Owner, an Admin and a Pastor until somebody is added to its list (0447)', () => {
    expect(who('/church-card', {})).toEqual(['owner', 'admin'])
    expect(opens('pastor', '/church-card', {})).toBe(true)
    expect(opens('overwatch', '/church-card', {})).toBe(false)
    expect(who('/church-card', { 'card.hold': { member: 'all' } })).toEqual(['owner', 'admin', 'head', 'member'])
    expect(opens('admin', '/church-card', { 'card.hold': { admin: 'none' } })).toBe(false)
  })

  it('keep the staff rota to the Owner and a Pastor until the Owner gives it', () => {
    // 0418 saves an Admin's cell as No, on the Owner's word.
    const saved: Overrides = { 'staff.manage': { admin: 'none' } }
    expect(who('/staff-rota', saved)).toEqual(['owner'])
    expect(opens('pastor', '/staff-rota', saved)).toBe(true)
  })
})

describe('a page kept to the Admins, or to the Owner (0274)', () => {
  it('opens as it always did while nothing is changed', () => {
    expect(who('/inventory', {})).toEqual(['owner', 'admin', 'head', 'member'])
    expect(who('/giving', {})).toEqual(['owner', 'admin', 'head', 'member', 'church'])
  })

  it('kept to the Admins, closes to Heads and their teams', () => {
    const admins: Overrides = { 'page.inventory': { member: 'none', head: 'none', assistant: 'none' } }
    expect(who('/inventory', admins)).toEqual(['owner', 'admin'])
  })

  it('kept to the Owner, closes to the Admins too — and to nobody else’s other pages', () => {
    const owner: Overrides = { 'page.inventory': { member: 'none', head: 'none', assistant: 'none', admin: 'none' } }
    expect(who('/inventory', owner)).toEqual(['owner'])
    expect(who('/giving', owner)).toEqual(['owner', 'admin', 'head', 'member', 'church'])
  })

  it('closed to the Admins alone, still opens to the teams it is open to', () => {
    expect(who('/inventory', { 'page.inventory': { admin: 'none' } })).toEqual(['owner', 'head', 'member'])
  })

  it('still opens to somebody given the page by name', () => {
    const owner: Overrides = { 'page.inventory': { member: 'none', head: 'none', assistant: 'none', admin: 'none' } }
    const given: Holder = { ...base, grants: [{ capability: 'page.inventory', userId: 'me', departmentId: null, reach: 'all' }] }
    expect(decide(owner, given, 'page.inventory')).toBe(true)
  })

  it('opens Clock In by its cell, an Admin’s included (0275)', () => {
    // opens() here is decide() on the page's own capability; Clock In asks clockin.view.
    const ask = (p: (typeof everyone)[number], overrides: Overrides) =>
      pageOpening(
        '/clock-in',
        {
          myId: 'me',
          standing: people[p].admin ? 'admin' : 'church',
          isAdmin: people[p].admin,
          isOwner: people[p].owner,
          isOverwatch: false,
          isPastor: false,
          teamIds: [],
          clockInViewer: decide(overrides, people[p], 'clockin.view'),
          prayerCarer: false,
        },
        DEFAULT_SETTINGS,
        {},
      ).open
    expect(everyone.filter((p) => ask(p, {}))).toEqual(['owner', 'admin'])
    expect(everyone.filter((p) => ask(p, { 'clockin.view': { admin: 'none' } }))).toEqual(['owner'])
    expect(everyone.filter((p) => ask(p, { 'clockin.view': { admin: 'none', head: 'all' } }))).toEqual(['owner', 'head'])
  })

  it('opens the Dashboard to everybody: it has no cells, and no level to change', () => {
    expect(who('/', {})).toEqual(['owner', 'admin', 'head', 'member', 'church'])
  })
})

describe('the pages that had one level and no choice (0277)', () => {
  it('open as they always did while nothing is changed', () => {
    // Volunteers starts as the Admins' alone; the three team pages as anybody's on a team; Songs as everybody's.
    expect(who('/volunteers', {})).toEqual(['owner', 'admin'])
    for (const path of ['/availability', '/checklists', '/team-chat']) expect(who(path, {}), path).toEqual(['owner', 'admin', 'head', 'member'])
    expect(who('/songs', {})).toEqual(['owner', 'admin', 'head', 'member', 'church'])
  })

  it('open Volunteers to Heads, or to one team’s members, as the church says', () => {
    expect(who('/volunteers', { 'page.volunteers': { head: 'all', assistant: 'all' } })).toEqual(['owner', 'admin', 'head'])
    expect(who('/volunteers', { 'page.volunteers': { admin: 'none' } })).toEqual(['owner'])
  })

  it('keep a team page to its Heads, and Songs to teams', () => {
    expect(who('/availability', { 'page.availability': { member: 'none' } })).toEqual(['owner', 'admin', 'head'])
    expect(who('/songs', { 'page.songs': { newcomer: 'none' } })).toEqual(['owner', 'admin', 'head', 'member'])
  })

  it('let the four pages a Team Member always opened be kept from them too', () => {
    for (const [path, cap] of [['/rota', 'page.rota'], ['/polls', 'page.polls'], ['/departments', 'page.departments']] as const) {
      expect(who(path, { [cap]: { member: 'none', newcomer: 'none' } }), path).toEqual(['owner', 'admin', 'head'])
      expect(who(path, { [cap]: { member: 'none', newcomer: 'none', head: 'none', assistant: 'none', admin: 'none' } }), path).toEqual(['owner'])
    }
  })

  it('opens Feedback by its own rows: whoever may send it, and whoever reads everybody’s', () => {
    // Anybody on a team out of the box; a Church Member is not.
    expect(who('/feedback', {})).toEqual(['owner', 'admin', 'head', 'member'])
    expect(who('/feedback', { 'feedback.send': { newcomer: 'all' } })).toEqual(['owner', 'admin', 'head', 'member', 'church'])
    expect(who('/feedback', { 'feedback.send': { member: 'none', head: 'none', assistant: 'none' } })).toEqual(['owner', 'admin'])
    // Closed to send, but given the reading of it: still opens.
    expect(who('/feedback', { 'feedback.send': { admin: 'none' }, 'feedback.manage': { admin: 'all' } })).toContain('admin')
  })

  it('opens Church Feedback to everybody, on a team or not, until sending it is taken from them (0459)', () => {
    expect(who('/church-feedback', {})).toEqual([...everyone])
    expect(opens('pastor', '/church-feedback', {})).toBe(true)
    expect(opens('overwatch', '/church-feedback', {})).toBe(true)
    expect(who('/church-feedback', { 'voice.send': { newcomer: 'none' } })).toEqual(['owner', 'admin', 'head', 'member'])
    // Closed to send, but given the reading of it: still opens. An Admin reads it out of the box.
    expect(who('/church-feedback', { 'voice.send': { newcomer: 'none', member: 'none', head: 'none', assistant: 'none', admin: 'none' } })).toEqual(['owner', 'admin'])
    expect(who('/church-feedback', { 'voice.send': { member: 'none' }, 'voice.manage': { member: 'all' } })).toContain('member')
  })
})

/*
 * Families (0326) and DBS Checks (0324): each page is one right, so it
 * opens to whoever holds that right and to nobody by level.
 */
describe('the pages that open by one right', () => {
  const withPastor = (path: string, overrides: Overrides) => ([...everyone, 'pastor'] as const).filter((p) => opens(p, path, overrides))

  // The Owner, November 2026: the Owner's and a Pastor's (0327); since 0361 an Admin starts with
  // everything too, and the Owner takes it away where it should not be.
  it('opens Families to the Owner, an Admin and a Pastor out of the box, and to whoever else is given it', () => {
    expect(withPastor('/families', {})).toEqual(['owner', 'admin', 'pastor'])
    expect(withPastor('/families', { 'people.family': { pastor: 'none', admin: 'none' } })).toEqual(['owner'])
    expect(withPastor('/families', { 'people.family': { admin: 'none' } })).toEqual(['owner', 'pastor'])
    expect(withPastor('/families', { 'people.family': { head: 'all' } })).toEqual(['owner', 'admin', 'head', 'pastor'])
  })

  it('opens DBS Checks to the Owner, an Admin and a Pastor out of the box, and to whoever else is given it', () => {
    expect(withPastor('/dbs', {})).toEqual(['owner', 'admin', 'pastor'])
    expect(withPastor('/dbs', { 'people.compliance': { pastor: 'none', admin: 'none' } })).toEqual(['owner'])
    expect(withPastor('/dbs', { 'people.compliance': { admin: 'none' } })).toEqual(['owner', 'pastor'])
  })

  it('opens neither by a page’s level, nor by the other page’s right', () => {
    expect(withPastor('/dbs', { 'people.family': { admin: 'all' }, 'people.compliance': { pastor: 'none', admin: 'none' } })).toEqual(['owner'])
    expect(withPastor('/families', { 'people.compliance': { member: 'all' }, 'people.family': { pastor: 'none', admin: 'none' } })).toEqual(['owner'])
    expect(who('/families', { 'people.family': { admin: 'none' } })).toEqual(['owner'])
    expect(who('/dbs', { 'people.compliance': { admin: 'none' } })).toEqual(['owner'])
  })
})

/*
 * The guest pastors directory (0366) opens by its right, and so does one
 * pastor's own page under it: the first build sent an Admin opening a
 * pastor back to the Dashboard, because only the list's address was asked.
 */
describe('Guest Pastors, and one pastor’s page under it', () => {
  it('opens to the Owner and an Admin out of the box, and to nobody else', () => {
    expect(who('/guest-pastors', {})).toEqual(['owner', 'admin'])
    expect(who('/guest-pastors/3f2b1a90-1c4d-4a7e-9b31-8a2d6e5f0c11', {})).toEqual(['owner', 'admin'])
    expect(opens('pastor', '/guest-pastors/3f2b1a90-1c4d-4a7e-9b31-8a2d6e5f0c11', {})).toBe(true)
  })

  it('closes both to an Admin the Owner has taken it from', () => {
    const taken: Overrides = { 'guests.pastors': { admin: 'none' } }
    expect(who('/guest-pastors', taken)).toEqual(['owner'])
    expect(who('/guest-pastors/3f2b1a90-1c4d-4a7e-9b31-8a2d6e5f0c11', taken)).toEqual(['owner'])
  })
})

/*
 * Somebody named to give the final approval (0410) opens Checklists on no
 * team at all (0411) — and nothing else by it. can_open_page() answered the
 * same on production for a person on no team: Checklists yes, Team Rota no.
 */
describe('somebody named to give the final approval', () => {
  const church: PageWho = {
    myId: 'me',
    standing: 'church',
    isAdmin: false,
    isOwner: false,
    isOverwatch: false,
    isPastor: false,
    teamIds: [],
    clockInViewer: false,
    prayerCarer: false,
    opens: (cap: CapabilityKey) => decide({}, base, cap),
  }
  const at = (path: string, who: PageWho) => pageOpening(path, who, DEFAULT_SETTINGS, levelsFrom({})).open

  it('opens Checklists, which a Church Member otherwise never does', () => {
    expect(at('/checklists', church)).toBe(false)
    expect(at('/checklists', { ...church, finalApprover: true })).toBe(true)
  })

  it('opens Purchase Requests to somebody named on one, and nothing else', () => {
    expect(at('/purchases', church)).toBe(false)
    expect(at('/purchases', { ...church, namedOnPurchase: true })).toBe(true)
    expect(at('/expenses', { ...church, namedOnPurchase: true })).toBe(at('/expenses', church))
  })

  it('opens nothing else by it', () => {
    for (const path of ['/rota', '/availability', '/departments/x', '/service-planner', '/clock-in']) {
      expect(at(path, { ...church, finalApprover: true })).toBe(at(path, church))
    }
  })
})
