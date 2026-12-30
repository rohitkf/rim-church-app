import { describe, expect, it } from 'vitest'
// page_level()'s defaults, as they stand since 0277 gave the last pages a
// choice. Which levels each page offers is its page.* cells since 0215 —
// pageCells.test.ts and permissionCatalog.test.ts hold those to
// PAGE_RULES and to the database.
// 0338 restated it with the On my way page among the Admins'.
import levels from '../../../supabase/migrations/0338_the_on_my_way_page.sql?raw'
import {
  PAGE_RULES,
  compactAccess,
  levelOf,
  mayOpen,
  ruleFor,
  standingOf,
  type AccessLevel,
} from './pageAccess'
import { NAV_ITEMS } from './navItems'


/** The defaults page_level() falls back on, read out of the SQL. */
function sqlDefaults(): { everyone: string[]; admins: string[] } {
  const body = levels.slice(levels.indexOf('function public.page_level'))
  const block = body.slice(0, body.indexOf("else 'team'"))
  const at = (level: string) => [...block.matchAll(new RegExp(`when '([a-z-]+)'\\s+then '${level}'`, 'g'))].map((m) => m[1])
  return { everyone: at('everyone'), admins: at('admins') }
}

describe('the page rules', () => {
  it('falls back on the same defaults as the database', () => {
    const everyone = sqlDefaults().everyone.sort()
    const fromApp = Object.values(PAGE_RULES)
      .filter((r) => r.key && r.default === 'everyone')
      .map((r) => r.key!)
      .sort()
    expect(fromApp).toEqual(everyone)
    // Two pages start as the Admins' (0277, 0338); every other is a team's.
    const admins = sqlDefaults().admins
    expect(admins).toEqual(['volunteers', 'on-my-way'])
    for (const r of Object.values(PAGE_RULES)) {
      if (r.key && r.default !== 'everyone') expect(r.default, r.key).toBe(admins.includes(r.key) ? 'admins' : 'team')
    }
  })

  it('has a rule for every page in the menu', () => {
    for (const item of NAV_ITEMS) expect(ruleFor(item.to), item.to).not.toBeNull()
  })

  it('never offers a default that is not one of its own choices', () => {
    for (const [path, rule] of Object.entries(PAGE_RULES)) expect(rule.choices, path).toContain(rule.default)
  })

  it('gives a fixed page exactly one choice, and a reason', () => {
    for (const [path, rule] of Object.entries(PAGE_RULES)) {
      if (rule.enforcement === 'fixed') {
        expect(rule.choices, path).toHaveLength(1)
        expect(rule.key, path).toBeUndefined()
      }
      expect(rule.note.length, path).toBeGreaterThan(10)
    }
  })
})

describe('who may open what', () => {
  it('reproduces the app as it was, at every default', () => {
    // The pages the old flags kept to teams, and the one kept to Admins.
    const teamOnly = ['/availability', '/rota', '/checklists', '/debriefs', '/messages', '/team-chat', '/inventory']
    for (const path of teamOnly) {
      expect(mayOpen(path, 'church', {}), path).toBe(false)
      expect(mayOpen(path, 'member', {}), path).toBe(true)
    }
    for (const path of ['/', '/service-planner', '/set-lists', '/updates', '/polls', '/events', '/giving']) {
      expect(mayOpen(path, 'church', {}), path).toBe(true)
    }
    // Teams is the one that moved (0189): a head adds a Church Member,
    // who no longer sees the page to ask to join from.
    expect(mayOpen('/departments', 'church', {})).toBe(false)
    expect(mayOpen('/departments', 'member', {})).toBe(true)
    expect(mayOpen('/departments', 'church', { departments: 'everyone' })).toBe(true)
    expect(mayOpen('/volunteers', 'lead', {})).toBe(false)
    expect(mayOpen('/volunteers', 'admin', {})).toBe(true)
  })

  it('follows the church’s choice, both wider and narrower', () => {
    const access = { rota: 'everyone', inventory: 'leads', giving: 'team' } as const
    expect(mayOpen('/rota', 'church', access)).toBe(true)
    expect(mayOpen('/inventory', 'member', access)).toBe(false)
    expect(mayOpen('/inventory', 'lead', access)).toBe(true)
    expect(mayOpen('/giving', 'church', access)).toBe(false)
  })

  it('covers a page’s own sub-pages', () => {
    const access = { inventory: 'leads' } as const
    expect(mayOpen('/inventory/abc', 'member', access)).toBe(false)
    expect(mayOpen('/inventory/scan/xyz', 'lead', access)).toBe(true)
    expect(mayOpen('/service-planner/templates', 'church', {})).toBe(true)
  })

  it('never lets a setting lock an Admin out', () => {
    for (const path of Object.keys(PAGE_RULES)) {
      // DBS Checks (0324) and Families (0326) are not closed by a setting: each is the
      // Owner's and a Pastor's (0327) until its right is given, which is not a level. Expense
      // Claims (0343) opens by its three rights, an Admin's out of the box.
      if (PAGE_RULES[path].default === 'owner') continue
      expect(mayOpen(path, 'admin', { inventory: 'leads', messages: 'leads' }), path).toBe(true)
    }
    // Call Requests (0353), the Pastor's Diary (0354), Giving Records (0364) Guest Pastors (0366) and Church Feedback (0459) open by their own rights in the same way.
    expect(Object.keys(PAGE_RULES).filter((p) => PAGE_RULES[p].default === 'owner')).toEqual(['/families', '/expenses', '/purchases', '/staff-rota', '/church-card', '/giving-records', '/guest-pastors', '/calls', '/diary', '/dbs', '/newcomers', '/newcomers-day', '/newcomers-list', '/church-feedback'])
  })

  it('ignores a stored choice the page does not offer, rather than trusting it', () => {
    // The database refuses these too; this is for a row edited by hand.
    expect(levelOf('/inventory', { inventory: 'everyone' as AccessLevel })).toBe('team')
    expect(levelOf('/availability', { availability: 'everyone' as AccessLevel })).toBe('team')
  })

  it('opens Issues to everybody exactly when everybody may raise one', () => {
    expect(mayOpen('/issues', 'church', {}, 'team')).toBe(false)
    expect(mayOpen('/issues', 'church', {}, 'everyone')).toBe(true)
    expect(mayOpen('/issues', 'member', {}, 'leads')).toBe(true)
  })

  it('reads a person’s standing most senior first', () => {
    expect(standingOf({ isAdmin: true, isLead: true, onATeam: true })).toBe('admin')
    expect(standingOf({ isAdmin: false, isLead: true, onATeam: true })).toBe('lead')
    expect(standingOf({ isAdmin: false, isLead: false, onATeam: true })).toBe('member')
    expect(standingOf({ isAdmin: false, isLead: false, onATeam: false })).toBe('church')
  })
})

describe('what gets saved', () => {
  it('stores only what differs from the app’s own defaults', () => {
    expect(compactAccess({ rota: 'team', messages: 'leads', giving: 'everyone' })).toEqual({ messages: 'leads' })
  })

  it('drops a choice the page does not offer', () => {
    expect(compactAccess({ inventory: 'everyone' as AccessLevel, debriefs: 'leads' })).toEqual({ debriefs: 'leads' })
  })
})
