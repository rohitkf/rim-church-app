import { describe, expect, it } from 'vitest'
import { PERMISSIONS } from './permissionMatrix'
import { NAV_ITEMS } from './navItems'
import { accessSearch, exceptionsOn, openedBy, pageEntries } from './accessIndex'

const entries = pageEntries(PERMISSIONS)
const entry = (path: string) => entries.find((e) => e.path === path)!

describe('every page, with everything that decides it', () => {
  it('lists every page in the menu, in menu order', () => {
    expect(entries.map((e) => e.path)).toEqual(NAV_ITEMS.map((n) => n.to))
  })

  it('gives a page its opening row and the things done on it', () => {
    const expenses = entry('/expenses')
    expect(expenses.actions.map((a) => a.key)).toEqual(expect.arrayContaining(['claims.raise', 'claims.handle', 'claims.decide']))
    const rota = entry('/rota')
    expect(rota.opener?.key).toBeTruthy()
    expect(rota.actions.length).toBeGreaterThan(0)
  })

  it('never lists the same row twice on a page', () => {
    for (const e of entries) {
      const ids = e.actions.map((a) => a.key ?? a.action)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('finds a home page for every row the church can change', () => {
    const placed = new Set(entries.flatMap((e) => [e.opener?.key, ...e.actions.map((a) => a.key)]).filter(Boolean))
    const editable = PERMISSIONS.filter((a) => a.area !== 'Opening pages' && a.area !== 'Settings & the keys')
      .flatMap((a) => a.capabilities.filter((c) => c.key && (c.at ?? a.pages).some((p) => p.startsWith('/') && NAV_ITEMS.some((n) => n.to === p))))
      .map((c) => c.key)
    for (const key of editable) expect(placed.has(key)).toBe(true)
  })

  it('says who opens a page from its opening row, leaving out the Owner', () => {
    const rota = entry('/rota')
    expect(openedBy(rota)).not.toContain('owner')
  })
})

describe('teams and people with rules of their own', () => {
  it('counts the teams and people whose rules touch a page', () => {
    const expenses = entry('/expenses')
    const counts = exceptionsOn(
      expenses,
      { t1: { 'claims.raise': { member: 'all' } }, t2: { 'rota.edit': { member: 'all' } } } as never,
      [
        { capability: 'claims.decide', userId: 'u1', departmentId: null, reach: 'all' },
        { capability: 'claims.handle', userId: null, departmentId: 't3', reach: 'all' },
        { capability: 'rota.edit', userId: 'u2', departmentId: null, reach: 'all' },
      ],
    )
    expect(counts).toEqual({ teams: 2, people: 1 })
  })
})

describe('one box that finds it all', () => {
  it('finds a page by its name, first', () => {
    expect(accessSearch('expense', { entries })[0].target).toEqual({ kind: 'page', path: '/expenses' })
  })

  it('finds an action by its words and opens it on its page', () => {
    const hit = accessSearch('approve claim', { entries }).find((h) => h.target.kind === 'action')!
    expect(hit.target).toMatchObject({ kind: 'action', path: '/expenses' })
  })

  it('finds roles, teams and people, forgiving a slip', () => {
    const hits = accessSearch('pastr', {
      entries,
      teams: [{ id: 't1', name: 'Pastoral care' }],
      people: [{ id: 'p1', first_name: 'Paul', last_name: 'Pastor' }],
    })
    const kinds = hits.map((h) => h.target.kind)
    expect(kinds).toEqual(expect.arrayContaining(['role', 'team', 'person']))
  })

  it('finds nothing for nothing typed', () => {
    expect(accessSearch('  ', { entries })).toEqual([])
  })
})
