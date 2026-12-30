import { describe, expect, it } from 'vitest'
import { NAV_ITEMS } from './navItems'
import { applyNavLayout, defaultNavLayout, navLayoutSchema } from './navLayout'

/*
 * The church's saved menu, rewritten (0370).
 *
 * A saved menu outranks the app's own, so regrouping the menu in
 * lib/navItems alone would have changed nothing on anybody's screen: the
 * church's had to be rewritten to the same headings, in a migration. That
 * is a second copy of the arrangement, in SQL, and the repository already
 * knows what becomes of second copies. This reads the migration and holds
 * its list to the app's own, heading for heading and page for page.
 */

const migrations = import.meta.glob('../../../supabase/migrations/0370_*.sql', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const [sql] = Object.values(migrations)

const lifts = import.meta.glob('../../../supabase/migrations/0371_*.sql', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const [lift] = Object.values(lifts)

/** What 0371 then lifts out from under a heading, to stand above them all. */
const ABOVE = ['/countdown']

/**
 * Pages added since. No migration writes them in: applyNavLayout puts a page a saved menu has never heard of
 * at the end of its own heading, so that is where lib/navItems has them too.
 */
const ADDED = ['/staff-rota', '/purchases', '/church-card', '/church-feedback', '/newcomers', '/newcomers-day', '/newcomers-list']
const added = (name: string) => NAV_ITEMS.filter((i) => ADDED.includes(i.to) && i.group === name).map((i) => i.to)

/**
 * The arrangement the two migrations leave: 0370's list (the JSON between its
 * `$json$` marks), less what 0371 lifts above the headings.
 */
const arranged = () =>
  (JSON.parse(sql.slice(sql.indexOf('$json$') + 6, sql.lastIndexOf('$json$'))) as { name: string; items: string[] }[]).map((g) => ({
    name: g.name,
    items: g.items.filter((p) => !ABOVE.includes(p)),
  }))

describe('the saved menu the migration writes', () => {
  it('is the app’s own arrangement, heading for heading and page for page', () => {
    expect(arranged().map((g) => ({ ...g, items: [...g.items, ...added(g.name)] }))).toEqual(defaultNavLayout(NAV_ITEMS).groups)
  })

  it('reads as a saved menu, and draws the same menu the app would with none', () => {
    const saved = navLayoutSchema.parse({ top: ['/', '/events', ...ABOVE], groups: arranged() })
    const drawn = applyNavLayout(NAV_ITEMS, saved).map((i) => [i.to, i.group])
    expect(drawn).toEqual(NAV_ITEMS.map((i) => [i.to, i.group]))
  })

  it('has the Countdown lifted above the headings by the migration after it', () => {
    for (const path of ABOVE) expect(lift).toContain(`'${path}'`)
    expect(NAV_ITEMS.filter((i) => !i.group).map((i) => i.to)).toEqual(['/', '/events', ...ABOVE])
  })

  it('touches only a menu that still has the six old headings', () => {
    for (const old of ['Church Life', 'Communications', 'Leadership', 'People & Teams', 'Services', 'Serving']) expect(sql).toContain(`'${old}'`)
    // And leaves the church's own names for pages, and what it keeps above the headings, where they are.
    expect(sql).toContain("jsonb_set(layout, '{groups}', groups)")
  })
})
