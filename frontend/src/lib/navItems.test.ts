import { describe, expect, it } from 'vitest'
import { NAV_ITEMS, entryNameKey, menuItems, pageTabs } from './navItems'
import { PAGE_RULES } from './pageAccess'
import { applyNavLayout, defaultNavLayout } from './navLayout'

/*
 * One entry for the services, not two.
 *
 * The Service Planner's list and the Calendar showed the same services on
 * two pages a tap apart (the Owner, November 2026: "seems like
 * duplication"). The services are planned from the Calendar now, so the
 * planner is in the menu only for somebody the Calendar is closed to.
 */

const open = (...paths: string[]) => (path: string) => paths.includes(path)
const everything = () => true
const paths = (canOpen: (path: string) => boolean) => menuItems(NAV_ITEMS, canOpen).map((i) => i.to)
/**
 * The menu as it was while Families was a tab beside Volunteers and DBS
 * Checks. No entry holds three pages today, and what three do together
 * (who leads when the first is closed) is still the mechanism's to get right.
 */
const THREE_TOGETHER = NAV_ITEMS.map((i) => (i.to === '/families' ? { ...i, within: '/volunteers', tab: true as const } : i))

describe('the menu for one person', () => {
  it('has the Calendar and not the planner beside it, for somebody who may open both', () => {
    const menu = paths(everything)
    expect(menu).toContain('/events')
    expect(menu).not.toContain('/service-planner')
  })

  it('lights the Calendar on the planner’s pages, which are reached from it', () => {
    const calendar = menuItems(NAV_ITEMS, everything).find((i) => i.to === '/events')
    // The Pastor's Diary was a tab beside it (0354) until the Owner could not find it there; it has its own entry now.
    expect(calendar?.covers).toEqual(['/service-planner'])
  })

  it('keeps the planner for somebody the Calendar is closed to, or they would have no way in', () => {
    const menu = paths(open('/', '/service-planner'))
    expect(menu).toEqual(['/', '/service-planner'])
  })

  it('covers nothing for somebody the planner is closed to', () => {
    const menu = menuItems(NAV_ITEMS, open('/', '/events'))
    expect(menu.map((i) => i.to)).toEqual(['/', '/events'])
    expect(menu[1].covers).toBeUndefined()
  })

  it('leaves out what is closed, as it always did', () => {
    expect(paths(open('/'))).toEqual(['/'])
  })

  it('puts the Calendar second by default, where the planner was', () => {
    expect(paths(everything).slice(0, 2)).toEqual(['/', '/events'])
  })
})

describe('a page reached from inside another', () => {
  it('names a page that exists and has a rule of its own', () => {
    for (const item of NAV_ITEMS.filter((i) => i.within)) {
      expect(NAV_ITEMS.some((i) => i.to === item.within), item.to).toBe(true)
      expect(PAGE_RULES[item.to], item.to).toBeTruthy()
    }
  })
})

/*
 * Groups with proper names, and every page under the one it belongs to
 * (the Owner, November 2026). "Sunday" had grown to ten pages and two
 * pages added later sat above every heading, under none.
 *
 * And again on 4 December 2026: "revisit the menu and rearrange and group
 * them wisely. Create new group names if needed. But i want things to be
 * properly grouped together and named". A heading now says what its pages
 * are about; who may open a page is the page's own rule, not its heading.
 */
describe('the menu’s headings', () => {
  const HEADINGS = ['Teams & Rota', 'Services', 'Communications', 'Pastoral Care', 'Giving & Finance', 'Attendance', 'People & Guests']

  it('are these seven, in this order, each in one run', () => {
    const runs: string[] = []
    for (const item of NAV_ITEMS) {
      if (item.group && runs[runs.length - 1] !== item.group) runs.push(item.group)
    }
    // A heading that came round twice would draw twice in the menu.
    expect(runs).toEqual(HEADINGS)
  })

  // The Countdown is above the headings under its own name, where the church had it. It had
  // gone under Services and then behind "During the Service", and the Owner had asked for
  // neither: "Who asked you to move the countdown page. I want it still outside" (4 December 2026).
  it('leave only the Dashboard, the Calendar and the Countdown above them', () => {
    expect(NAV_ITEMS.filter((i) => !i.group).map((i) => i.to)).toEqual(['/', '/events', '/countdown'])
    // And those three come first, or a heading would be drawn above them.
    expect(NAV_ITEMS.slice(0, 3).every((i) => !i.group)).toBe(true)
  })

  // "During the Service" and "After the Service" were the names of two entries for two days (0363).
  // The Owner drew the menu with both struck through and the pages' own names written in.
  it('call the issues and the debriefs by their own names, and the church’s where it has one', () => {
    // The church's saved menu gives the issues their name; the app's own is the page's.
    const named = applyNavLayout(NAV_ITEMS, { ...defaultNavLayout(NAV_ITEMS), labels: { '/issues': 'Service Related Issues' } })
    const menu = menuItems(named, everything)
    expect(menu.find((i) => i.to === '/issues')).toMatchObject({ label: 'Service Related Issues', group: 'Services' })
    expect(menu.find((i) => i.to === '/debriefs')).toMatchObject({ label: 'Debriefs', group: 'Services' })
    const names = menu.map((i) => i.label)
    expect(names).not.toContain('During the Service')
    expect(names).not.toContain('After the Service')
    expect(NAV_ITEMS.some((i) => i.family === 'During the Service' || i.family === 'After the Service')).toBe(false)
  })

  it('show the Countdown as itself: its own entry, its own name, no tabs', () => {
    const countdown = menuItems(NAV_ITEMS, everything).find((i) => i.to === '/countdown')
    expect(countdown).toMatchObject({ label: 'Countdown' })
    expect(countdown?.group).toBeUndefined()
    expect(countdown?.covers).toBeUndefined()
    expect(pageTabs('/countdown', everything)).toBeNull()
    expect(pageTabs('/issues', everything)).toBeNull()
  })

  // "Leadership" held seven with nothing in common but who opened them (3 December 2026).
  // Grouped by what they are about, the longest heading is five.
  it('hold more than one entry each, and none more than five, for somebody who may open everything', () => {
    const menu = menuItems(NAV_ITEMS, everything)
    for (const heading of HEADINGS) {
      const entries = menu.filter((i) => i.group === heading)
      expect(entries.length, heading).toBeGreaterThan(1)
      expect(entries.length, heading).toBeLessThanOrEqual(5)
    }
  })

  it('put each entry where somebody would look for it', () => {
    const menu = menuItems(NAV_ITEMS, everything)
    const under = (heading: string) => menu.filter((i) => i.group === heading).map((i) => i.label)
    // Your own part first, in the order it reaches you; then what is looked up.
    expect(under('Teams & Rota')).toEqual(['Availability', 'Team Rota', 'Checklists', 'Teams', 'Inventory'])
    // Each page under its own name, as the Owner drew the menu (4 December 2026).
    expect(under('Services')).toEqual(['Set Lists', 'Stage Layout', 'Issues', 'Debriefs'])
    expect(under('Communications')).toEqual(['Church Updates', 'Chat', 'Polls', 'Feedback', 'Church Feedback'])
    expect(under('Pastoral Care')).toEqual(['Prayer Requests', 'Call Requests', 'Pastor’s Diary'])
    // Every page about money in one place: it was in three. Giving Records is a tab of Giving
    // since 10 December 2026, so it is not an entry of its own.
    expect(under('Giving & Finance')).toEqual(['Giving', 'Expense Claims', 'Purchase Requests', 'Church Card Tracker'])
    expect(under('Attendance')).toEqual(['Arrivals', 'Clock In', 'Newcomers'])
    expect(under('People & Guests')).toEqual(['People', 'Families', 'Guest Pastors', 'Registrations', 'Staff Rota'])
  })

  // The Owner, 10 December 2026: "Let's have giving records as a 2nd tab in giving page."
  it('have Giving Records as the second tab of Giving, for whoever may open both', () => {
    const all = () => true
    expect(menuItems(NAV_ITEMS, all).find((i) => i.to === '/giving')).toMatchObject({ label: 'Giving', covers: ['/giving-records'] })
    expect(menuItems(NAV_ITEMS, all).some((i) => i.to === '/giving-records')).toBe(false)
    for (const at of ['/giving', '/giving-records']) expect(pageTabs(at, all)?.tabs.map((t) => t.label), at).toEqual(['Giving', 'Giving Records'])
    // A member opens Giving and not the books: no strip, and nothing to say there is another page.
    const member = (path: string) => path !== '/giving-records'
    expect(pageTabs('/giving', member)).toBeNull()
    expect(menuItems(NAV_ITEMS, member).find((i) => i.to === '/giving')).not.toHaveProperty('covers')
  })

  it('leave nothing under a heading the menu no longer has', () => {
    const old = ['Serving', 'Church Life', 'People & Teams', 'Leadership']
    expect(NAV_ITEMS.filter((i) => i.group && old.includes(i.group)).map((i) => i.to)).toEqual([])
  })

  // What only the Pastor, the Admins and the Owner open out of the box comes last, so
  // everybody else's menu is the same headings with nothing missing from the middle.
  it('end with the headings that are wholly the leaders’', () => {
    const leaders = ['/on-my-way', '/clock-in', '/newcomers', '/newcomers-day', '/newcomers-list', '/volunteers', '/families', '/dbs', '/guest-pastors', '/registrations', '/door', '/staff-rota']
    const tail = NAV_ITEMS.slice(-leaders.length).map((i) => i.to)
    expect([...tail].sort()).toEqual([...leaders].sort())
  })
})

/*
 * Pages that are one entry, with tabs (the Owner, November 2026: "do all
 * 6"). Each is still its own page behind its own rule, so the menu and
 * the strip are both worked out per person.
 */
describe('pages that are one entry in the menu', () => {
  const entry = (canOpen: (path: string) => boolean, to: string) => menuItems(NAV_ITEMS, canOpen).find((i) => i.to === to)

  it('are one entry under the family’s name, lit on every page inside it', () => {
    expect(entry(everything, '/volunteers')).toMatchObject({ label: 'People', covers: ['/dbs'] })
    expect(entry(everything, '/messages')).toMatchObject({ label: 'Chat', covers: ['/team-chat'] })
    for (const inside of ['/dbs', '/team-chat', '/songs', '/door']) expect(entry(everything, inside), inside).toBeUndefined()
  })

  it('leave Families an entry of its own, straight after People', () => {
    // A tab beside Volunteers until the Owner asked for it in the menu (3 December 2026).
    expect(entry(everything, '/families')).toMatchObject({ label: 'Families', group: 'People & Guests' })
    expect(entry(everything, '/families')?.covers).toBeUndefined()
    const menu = paths(everything)
    expect(menu[menu.indexOf('/volunteers') + 1]).toBe('/families')
    expect(pageTabs('/families', everything)).toBeNull()
  })

  it('keep the page’s own name where that already says what is inside', () => {
    expect(entry(everything, '/set-lists')).toMatchObject({ label: 'Set Lists', covers: ['/songs'] })
    expect(entry(everything, '/registrations')).toMatchObject({ label: 'Registrations', covers: ['/door'] })
  })

  it('are that page under its own name for somebody who may open only one of them', () => {
    const doorOnly = open('/', '/door')
    expect(entry(doorOnly, '/door')).toMatchObject({ label: 'Reception' })
    expect(entry(doorOnly, '/door')?.covers).toBeUndefined()
    const admin = (path: string) => path !== '/families' && path !== '/dbs'
    expect(entry(admin, '/volunteers')).toMatchObject({ label: 'Volunteers' })
    expect(entry(admin, '/volunteers')?.covers).toBeUndefined()
  })

  it('start from the first page that is open when the one they are reached from is not', () => {
    // Somebody with two of three pages and not the one they hang from: still one entry, not two.
    const pastor = (path: string) => path !== '/volunteers'
    const found = (to: string) => menuItems(THREE_TOGETHER, pastor).find((i) => i.to === to)
    expect(found('/families')).toMatchObject({ label: 'People', covers: ['/dbs'] })
    expect(found('/dbs')).toBeUndefined()
  })

  it('keep the name the church gave a page where the family has none of its own', () => {
    const renamed = NAV_ITEMS.map((i) => (i.to === '/set-lists' ? { ...i, label: 'Worship Sets' } : i))
    expect(menuItems(renamed, everything).find((i) => i.to === '/set-lists')?.label).toBe('Worship Sets')
  })
})

/*
 * The entry's own name (the Owner, November 2026: "make those renamable").
 * People, Chat and After the Service were the app's words; the church can
 * now give its own in Settings › Menu, kept beside its names for pages.
 */
describe('the church’s own name for an entry that holds tabs', () => {
  const names = { [entryNameKey('/volunteers')]: 'Members', [entryNameKey('/set-lists')]: 'Worship', '/volunteers': 'Roles' }
  const entry = (to: string) => menuItems(NAV_ITEMS, everything, names).find((i) => i.to === to)

  it('is what the menu says, in place of the app’s', () => {
    expect(entry('/volunteers')?.label).toBe('Members')
    // An entry the app gave no name of its own can be given one too.
    expect(entry('/set-lists')?.label).toBe('Worship')
    // One the church has not named keeps the app's.
    expect(entry('/messages')?.label).toBe('Chat')
  })

  it('is what the strip of tabs is called, and leaves each tab its page’s name', () => {
    const found = pageTabs('/dbs', everything, names)
    expect(found?.name).toBe('Members')
    expect(found?.tabs.map((t) => t.label)).toEqual(['Roles', 'DBS Checks'])
  })

  it('goes with the entry whichever page leads it', () => {
    const pastor = (path: string) => path !== '/volunteers'
    expect(menuItems(THREE_TOGETHER, pastor, names).find((i) => i.to === '/families')?.label).toBe('Members')
  })

  it('is not used for somebody who may open only one of the pages', () => {
    const admin = (path: string) => path !== '/families' && path !== '/dbs'
    expect(menuItems(NAV_ITEMS, admin, names).find((i) => i.to === '/volunteers')?.label).toBe('Volunteers')
  })

  it('is kept under a key no address can be', () => {
    expect(entryNameKey('/volunteers')).toBe('family:/volunteers')
    expect(NAV_ITEMS.some((i) => i.to.startsWith('family:'))).toBe(false)
  })
})

describe('the tabs across a page', () => {
  it('are the page and the ones beside it, in the app’s order, under the church’s names', () => {
    const names = { '/songs': 'Songs Database' }
    expect(pageTabs('/songs', everything, names)).toEqual({
      name: 'Set Lists',
      tabs: [
        { to: '/set-lists', label: 'Set Lists' },
        { to: '/songs', label: 'Songs Database' },
      ],
    })
    expect(pageTabs('/volunteers', everything)?.tabs.map((t) => t.to)).toEqual(['/volunteers', '/dbs'])
    // No family name: the strip is called what the church calls the page it is on.
    expect(pageTabs('/songs', everything, { '/set-lists': 'Worship Sets' })?.name).toBe('Worship Sets')
  })

  it('leave out a tab that is closed to this person', () => {
    const pastor = (path: string) => path !== '/volunteers'
    expect(pageTabs('/families', pastor, {}, THREE_TOGETHER)?.tabs.map((t) => t.to)).toEqual(['/families', '/dbs'])
  })

  it('are not drawn with one page left, or none', () => {
    expect(pageTabs('/door', open('/door'))).toBeNull()
    expect(pageTabs('/debriefs', open('/debriefs'))).toBeNull()
  })

  it('are not drawn on a page with no tabs, a page further in, or the planner under the Calendar', () => {
    expect(pageTabs('/rota', everything)).toBeNull()
    expect(pageTabs('/registrations/abc', everything)).toBeNull()
    // Reached from the Calendar's Services chip, not from a tab.
    expect(pageTabs('/service-planner', everything)).toBeNull()
    // Nor on the Calendar, since the Pastor's Diary has its own entry in the menu.
    expect(pageTabs('/events', everything)).toBeNull()
    expect(pageTabs('/diary', everything)).toBeNull()
  })

  it('name only pages that exist, each with a rule of its own', () => {
    for (const item of NAV_ITEMS.filter((i) => i.tab)) {
      expect(item.within, item.to).toBeTruthy()
      expect(PAGE_RULES[item.to], item.to).toBeTruthy()
      // One level only: a tab is not itself a page with tabs.
      expect(NAV_ITEMS.find((i) => i.to === item.within)?.within, item.to).toBeUndefined()
    }
    // A family name is for a page with tabs: never a second name for a page on its own.
    for (const item of NAV_ITEMS.filter((i) => i.family)) {
      expect(NAV_ITEMS.some((i) => i.within === item.to && i.tab), item.to).toBe(true)
    }
  })
})
