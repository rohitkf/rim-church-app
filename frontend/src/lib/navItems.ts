import type { DockItem } from '../components/DockNav'
import {
  FamilyTreeIcon,
  PulpitIcon,
  CoinsIcon,
  ReceiptIcon,
  PhoneIcon,
  DiaryIcon,
  ShieldIcon,
  BoxIcon,
  UserCheckIcon,
  FeedbackIcon,
  GiftHeartIcon,
  BankCardIcon,
  ChurchFeedbackIcon,
  UserPlusIcon,
  CalendarIcon,
  ChecklistIcon,
  HandIcon,
  NotebookIcon,
  CartIcon,
  ClipboardUserIcon,
  MusicIcon,
  ListIcon,
  MapPinIcon,
  PrayIcon,
  GridIcon,
  IdCardIcon,
  ChatTeamIcon,
  MegaphoneIcon,
  PollIcon,
  WarningIcon,
  MessageIcon,
  StageIcon,
  TimerIcon,
  UsersIcon,
} from '../components/icons'

/**
 * A destination. Who it is offered to is lib/pageAccess's (the church's
 * choice); where it sits is lib/navLayout's.
 */
export type NavItem = DockItem & {
  /**
   * The page this one is reached from. The services are planned from the
   * Calendar (November 2026), so the planner is not a second entry in the
   * menu beside it. It stays in this list because it is still a page: it
   * has a rule for who may open it, a room in Settings and a name the
   * church can change. Somebody the Calendar is closed to keeps it in
   * their menu, or they would have no way in.
   */
  within?: string
  /**
   * Reached from that page as a tab beside it: the two are one entry in
   * the menu and a strip of tabs across the top of each (PageTabs). Team Chat
   * beside Messages, Songs beside Set Lists. Without it, `within` means
   * the host has its own way in (the Calendar's Services chip).
   */
  tab?: true
  /**
   * What the menu calls this page while it holds tabs: "People" for
   * Volunteers with DBS Checks beside it. Left out where the
   * page's own name already covers what is inside (Set Lists, with Songs).
   */
  family?: string
  /**
   * What its tab says, where the page's own name is too long for a strip of three on a phone: "By day" for
   * Newcomers by day. The page keeps its whole name everywhere else, and a name the church gives it wins.
   */
  tabLabel?: string
}

/**
 * Where the church's own name for a menu entry that holds tabs is kept:
 * beside its names for pages, in the saved menu's `labels` (lib/navLayout),
 * under a key no address can be. A page's name is what its tab and its
 * heading say; the entry's name is what the menu says for the two or three
 * together, so they are two names and the church can change either.
 */
export const entryNameKey = (host: string) => `family:${host}`

/** A page and the pages reached from inside it, the page itself first, in the app's own order. */
function familyOf<T extends NavItem>(items: readonly T[], host: string): T[] {
  return [...items.filter((i) => i.to === host), ...items.filter((i) => i.within === host)]
}

/**
 * What goes in one person's menu: the pages they may open, with a page
 * and the pages reached from inside it as one entry. The entry is the
 * first of them this person may open, it covers the rest (so the menu
 * still shows where they are), and it takes the entry's name: the
 * church's (`names`, Settings › Menu) where it has given one, otherwise
 * the family's, otherwise the page's own. Somebody who may open only one
 * of them sees that page as itself.
 */
export function menuItems<T extends NavItem>(items: T[], canOpen: (path: string) => boolean, names: Record<string, string> = {}): T[] {
  const hosts = [...new Set(items.flatMap((i) => (i.within ? [i.within] : [])))]
  const dropped = new Set<string>()
  const leads = new Map<string, { covers: string[]; label?: string }>()
  for (const host of hosts) {
    const open = familyOf(items, host).filter((i) => canOpen(i.to))
    if (open.length < 2) continue
    const [lead, ...rest] = open
    for (const r of rest) dropped.add(r.to)
    leads.set(lead.to, { covers: rest.map((r) => r.to), label: names[entryNameKey(host)] ?? items.find((i) => i.to === host)?.family })
  }
  return items
    .filter((i) => canOpen(i.to) && !dropped.has(i.to))
    .map((i) => {
      const lead = leads.get(i.to)
      if (lead) return { ...i, covers: lead.covers, label: lead.label ?? i.label }
      // An entry of one page that still has a name of its own: Debriefs,
      // under "After the Service" (3 December 2026).
      if (i.family && !hosts.includes(i.to)) return { ...i, label: names[entryNameKey(i.to)] ?? i.family }
      return i
    })
}

/**
 * The tabs across the top of `pathname`, for this person: the page and
 * the ones beside it that they may open, in the app's order, under the
 * names the church has given them. None when the page has no tabs, when
 * only one is open to them (nothing to switch between), or on a page
 * further in (one team's inventory, one event).
 */
export function pageTabs(
  pathname: string,
  canOpen: (path: string) => boolean,
  names: Record<string, string> = {},
  items: readonly NavItem[] = NAV_ITEMS,
): { name: string; tabs: { to: string; label: string }[] } | null {
  const here = items.find((i) => i.to === pathname)
  if (!here) return null
  const host = here.tab && here.within ? here.within : here.to
  const family = familyOf(items, host).filter((i) => i.to === host || i.tab)
  if (family.length < 2) return null
  const open = family.filter((i) => canOpen(i.to))
  if (open.length < 2) return null
  const hostItem = family[0]
  return {
    name: names[entryNameKey(hostItem.to)] ?? hostItem.family ?? names[hostItem.to] ?? hostItem.label,
    tabs: open.map((i) => ({ to: i.to, label: names[i.to] ?? i.tabLabel ?? i.label })),
  }
}

/*
 * The destinations, under seven headings that each say one thing.
 *
 * They used to be in the order they were built, which is nobody's order,
 * and then under headings that had grown by accretion: "Sunday" held ten
 * pages, from saying whether you can serve to the stage plan, and a page
 * added later landed wherever its default heading happened to be. The
 * Owner asked for groups with proper names and every page under the one
 * it belongs to, and then for the pages that showed the same people or
 * the same services to be one page with tabs (November 2026).
 *
 * A month on the headings had drifted again. "Church Life" held praying,
 * the Pastor's diary and expense claims; "People & Teams" held the teams
 * and a cupboard while the people were under "Leadership"; "Leadership"
 * held seven things with nothing in common but who opens them; money was
 * in three places; and "Serving" sat beside "Services", two words a glance
 * does not tell apart. The Owner, 4 December 2026: "revisit the menu and
 * rearrange and group them wisely. Create new group names if needed. But
 * i want things to be properly grouped together and named". So a heading
 * now says what its pages are ABOUT, and who may open a page is left to
 * the page's own rule:
 *
 *   Above the headings: the Dashboard, then the Calendar, where the
 *     services are and the running order it is all pointing at, then
 *     the Countdown, the service's clock.
 *   Teams & Rota: your own part, in the order it reaches you (say whether
 *     you can serve, see who was put on, tick what is yours), then what is
 *     looked up: the teams, and what they keep.
 *   Services: what a service is made of and what was said about it. Its
 *     songs, where everything stands, what went wrong, and afterwards.
 *   Communications: what the church is saying, then the teams, then the
 *     questions put to people, and last what people say about the app.
 *   Pastoral Care: asking for prayer, asking for a call, and time with
 *     the Pastor.
 *   Giving & Finance: every page about money. Giving, for everybody;
 *     claiming money back; and the books.
 *   Attendance: who is on the way, and who has arrived.
 *   People & Guests: who the church's people are, how they are related,
 *     who comes to minister, who signs up for its events, and the hours
 *     its staff work.
 *
 * The last two, and the books, are what only the Pastor, the Admins and
 * the Owner open out of the box. For a day they were one "Leadership"
 * heading (3 December 2026); they are under what they are about now, and
 * they still come last, so everybody else's menu is the first five
 * headings and theirs has two more at the foot.
 *
 * A page with `within` and `tab` is drawn as a tab beside the page it
 * names, and the two are one entry in the menu: Songs beside Set Lists, DBS Checks
 * beside Volunteers ("People"), Team Chat beside Messages ("Chat"),
 * Reception beside Registrations. Each is still its own page, with its
 * own address and its own rule for who may open it, so putting one back
 * in the menu is taking those two words off its line.
 *
 * The heading names are the ones the church's own saved menu uses too
 * (0370 rewrote it to these), so a page added to the app later lands
 * under the same heading in both (lib/navLayout's applyNavLayout places
 * an unknown page by this name). A new page takes one of the seven.
 *
 * The dock's phone window slides along this list (lib/dockWindow), so the
 * order is not only a menu but the path along it: from Availability the
 * next step right is the rota built from it, and the one after is the
 * checklist for the morning. Getting it wrong costs a tap every time.
 */
export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: GridIcon },
  // The services are planned from the Calendar (November 2026), which
  // has taken the planner's place as the second thing in the menu.
  // Called Calendar since November 2026: it holds services, birthdays and
  // anniversaries as well, and "Events" was one of the five things on it.
  { to: '/events', label: 'Calendar', icon: CalendarIcon },
  // The service's clock, large, for whoever keeps the time. Above the headings and under
  // its own name, where the church had it: it went under Services when the menu was given
  // headings, and then behind an entry called "During the Service" (3 December 2026), and
  // the Owner had asked for neither: "Who asked you to move the countdown page. I want it
  // still outside" (4 December 2026). It is one tap from anywhere while a service is on.
  { to: '/countdown', label: 'Countdown', icon: TimerIcon },

  // Your own part, in the order it happens to you: say whether you can
  // serve, see who was put on, tick off what is yours on the day. Three
  // pages, each in the menu under its own name. For a month they were one
  // "Serving" entry with a tab each; the church asked for them back as
  // pages of their own (November 2026), and lib/navLayout's MOVED puts a
  // menu saved in between right.
  { to: '/availability', label: 'Availability', icon: HandIcon, group: 'Teams & Rota' },
  { to: '/rota', label: 'Team Rota', icon: ClipboardUserIcon, group: 'Teams & Rota' },
  { to: '/checklists', label: 'Checklists', icon: ChecklistIcon, group: 'Teams & Rota' },
  // Looked up rather than lived in: the teams, and the cupboard they draw on.
  { to: '/departments', label: 'Teams', icon: UsersIcon, group: 'Teams & Rota' },
  { to: '/inventory', label: 'Inventory', icon: BoxIcon, group: 'Teams & Rota' },

  // What a service is made of. The planner's own entry is kept for
  // somebody the Calendar is closed to (`within`); everybody else reaches
  // the services from the Calendar.
  { to: '/service-planner', label: 'Service Planner', icon: CalendarIcon, group: 'Services', within: '/events' },
  { to: '/set-lists', label: 'Set Lists', icon: MusicIcon, group: 'Services' },
  // Every song the church sings, kept for good (0241, 0243): where the
  // set list's song box finds them, so it is a tab beside the set lists.
  { to: '/songs', label: 'Songs', icon: ListIcon, group: 'Services', within: '/set-lists', tab: true },
  // Where everything stands on the morning, drawn once for everybody.
  { to: '/stage', label: 'Stage Layout', icon: StageIcon, group: 'Services' },
  // The service as it happens: what somebody noticed that a team has to
  // put right. Teams always see the issues; everybody does once App
  // settings let everybody raise one.
  //
  // In the menu under its OWN name, and so are the debriefs. For two days
  // the entries were called "During the Service" and "After the Service"
  // (0363): the Owner had said where the two pages should go, and that was
  // read as what to call them. The Owner then drew the menu (4 December
  // 2026), with both names struck through and the pages' own written in.
  // The church calls this one "Service Related Issues" (its saved menu).
  { to: '/issues', label: 'Issues', icon: WarningIcon, group: 'Services' },
  // And what was said about it afterwards, which is the last step of a
  // Sunday rather than a thing looked up.
  { to: '/debriefs', label: 'Debriefs', icon: NotebookIcon, group: 'Services' },

  // For everybody, Church Members included: what the church is saying.
  { to: '/updates', label: 'Church Updates', icon: MegaphoneIcon, group: 'Communications' },
  // The teams talking: every team's board, and your own team's room.
  // Nothing in either belongs to somebody who is not on a team yet, so
  // neither is offered until they are.
  { to: '/messages', label: 'Messages', icon: MessageIcon, group: 'Communications', family: 'Chat' },
  { to: '/team-chat', label: 'Team Chat', icon: ChatTeamIcon, group: 'Communications', within: '/messages', tab: true },
  // What the church is asking.
  { to: '/polls', label: 'Polls', icon: PollIcon, group: 'Communications' },
  // Telling the people who run the app what to fix: after the rest,
  // because it is talk about the app rather than in it.
  { to: '/feedback', label: 'Feedback', icon: FeedbackIcon, group: 'Communications' },
  // What people think of the church itself (0459), with a name or without. Last, as a saved
  // menu that has never heard of it has it.
  { to: '/church-feedback', label: 'Church Feedback', icon: ChurchFeedbackIcon, group: 'Communications' },

  // Asking for prayer, praying for each other, and what God has done (0197).
  { to: '/prayer', label: 'Prayer Requests', icon: PrayIcon, group: 'Pastoral Care' },
  // Asking the Pastor to call (0353), beside asking for prayer.
  { to: '/calls', label: 'Call Requests', icon: PhoneIcon, group: 'Pastoral Care' },
  // The Pastor's Diary (0354): its own entry, beside Call Requests. It was a tab
  // beside the Calendar, and the Owner could not find it there (2 December 2026).
  { to: '/diary', label: 'Pastor’s Diary', icon: DiaryIcon, group: 'Pastoral Care' },

  // Every page about money, in one place: it was in three. How to give and
  // what you have given, for everybody; then money spent for the church and
  // asked back (0343), for anybody on a team (0416) and whoever deals with
  // claims; then what was given, by whom, and the Gift Aid on it (0364), for
  // whoever keeps the church's books.
  { to: '/giving', label: 'Giving', icon: GiftHeartIcon, group: 'Giving & Finance' },
  { to: '/expenses', label: 'Expense Claims', icon: ReceiptIcon, group: 'Giving & Finance' },
  // A tab beside Giving for whoever keeps the books (the Owner, 10 December 2026: "Let's have giving
  // records as a 2nd tab in giving page"): one entry in the menu, and everybody else sees Giving alone.
  { to: '/giving-records', label: 'Giving Records', icon: CoinsIcon, group: 'Giving & Finance', within: '/giving', tab: true },
  // What a team asks to be bought, approved in steps (0417).
  { to: '/purchases', label: 'Purchase Requests', icon: CartIcon, group: 'Giving & Finance' },
  // Who has the church's bank card (0447).
  { to: '/church-card', label: 'Church Card Tracker', icon: BankCardIcon, group: 'Giving & Finance' },

  // Who is coming and who is here, for whoever watches the door on the day.
  //
  // Every team's arrivals (0338): who is here, on the way, or not coming.
  // "On my way" is what a volunteer presses on the Dashboard; the page that
  // lists everybody who pressed it is called by what it shows (4 December 2026).
  { to: '/on-my-way', label: 'Arrivals', icon: TimerIcon, group: 'Attendance' },
  // Who has arrived, and when: the watchers' page, not the volunteers'
  // (they clock in from the Dashboard).
  { to: '/clock-in', label: 'Clock In', icon: MapPinIcon, group: 'Attendance' },
  // People new to the church (0460): starting their form on a phone, and beside it the list of everybody who
  // has registered, for whoever keeps it. Under who came, since People & Guests has its five. Between them, one day's
  // registrations for whoever is given that and no more (0461). Three tabs share a phone's width, so each says less
  // than its page is called (`tabLabel`).
  { to: '/newcomers', label: 'Register newcomers', tabLabel: 'Register', icon: UserPlusIcon, group: 'Attendance', family: 'Newcomers' },
  { to: '/newcomers-day', label: 'Newcomers by day', tabLabel: 'By day', icon: CalendarIcon, group: 'Attendance', within: '/newcomers', tab: true },
  { to: '/newcomers-list', label: 'Newcomers list', tabLabel: 'Full list', icon: ListIcon, group: 'Attendance', within: '/newcomers', tab: true },

  // The church's people and its guests, for whoever keeps their records.
  //
  // Two lists of the same people: what they may do, and where their DBS stands.
  { to: '/volunteers', label: 'Volunteers', icon: IdCardIcon, group: 'People & Guests', family: 'People' },
  // Who is linked to whom, drawn as a graph, and linking more (0326): whoever may link families.
  // An entry of its own, straight after People (the Owner, 3 December 2026): it was a tab
  // beside Volunteers and DBS Checks, and a page about families is not looked for under a list of roles.
  { to: '/families', label: 'Families', icon: FamilyTreeIcon, group: 'People & Guests' },
  // Everybody's DBS and marking one verified (0324): the Owner's, and whoever is given it.
  { to: '/dbs', label: 'DBS Checks', icon: ShieldIcon, group: 'People & Guests', within: '/volunteers', tab: true },
  // Every pastor who has come to minister, and a record of each visit (0366): whoever keeps the directory.
  { to: '/guest-pastors', label: 'Guest Pastors', icon: PulpitIcon, group: 'People & Guests' },
  // Events anybody can sign up for from a link (0244): the Owner's, and
  // whoever the grid gives "Run registrations".
  { to: '/registrations', label: 'Registrations', icon: UserCheckIcon, group: 'People & Guests' },
  // Reception (0247): the door of those events, for whoever works it. A
  // tab beside them; somebody who only works the door has it on its own.
  { to: '/door', label: 'Reception', icon: IdCardIcon, group: 'People & Guests', within: '/registrations', tab: true },
  // The church's own staff, and their hours (0418): a Pastor's and the Owner's.
  { to: '/staff-rota', label: 'Staff Rota', icon: TimerIcon, group: 'People & Guests' },
]
