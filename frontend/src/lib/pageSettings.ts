import type { ComponentType, SVGProps } from 'react'
import { BellIcon, CalendarIcon, MegaphoneIcon, SettingsIcon } from '../components/icons'
import { NAV_ITEMS } from './navItems'
import { type Capability, type PermissionArea } from './permissionMatrix'
import { ALERTS, APP, BELL, FEEDBACK_ROOM, GENERAL_ROOM, SERVICE_PAGES, SERVICE_PAGES_REF, affectsPage } from './settingsCatalog'
import { TEAM_ROLES, isTeamSettable } from './permissions'
import { maySee, sectionFor, type SettingsStanding } from './settingsSections'

/**
 * Settings › Page by Page: the pages, in the order of the menu, and what
 * each one owns.
 *
 * A page's section gathers the settings that move it (lib/settingsCatalog,
 * by `affects`), the rules about it (lib/permissionMatrix, by an area's
 * `pages` or a row's own `at`), who may open it (lib/pageAccess), and the
 * rooms that hold its own controls. Three places that are not pages in the
 * menu come last — the bell, Send an alert, and the app itself — so that
 * nothing the church can set is left out.
 */

export interface SettingsPage {
  to: string
  label: string
  /** The heading it sits under: the menu's group, or "Everywhere" for the three that are not pages. */
  group: string
  icon: ComponentType<SVGProps<SVGSVGElement>>
}

export const SETTINGS_PAGES: SettingsPage[] = [
  ...NAV_ITEMS.map((item): SettingsPage => ({ to: item.to, label: item.label, group: item.group ?? 'Home', icon: item.icon })),
  // What every service page shares, once (the Settings redesign): days
  // ahead, when a service is on, how long editing stays open, what is kept.
  { to: SERVICE_PAGES_REF, label: 'Services', group: 'Everywhere', icon: CalendarIcon },
  { to: BELL, label: 'Notifications', group: 'Everywhere', icon: BellIcon },
  { to: ALERTS, label: 'Send an Alert', group: 'Everywhere', icon: MegaphoneIcon },
  { to: APP, label: 'The app itself', group: 'Everywhere', icon: SettingsIcon },
]

/** A page's anchor: `#rota`, `#service-planner`, `#dashboard`. */
export function pageSlug(to: string): string {
  if (to === '/') return 'dashboard'
  return to.replace(/^\//, '')
}

/** The page an anchor names, if any. */
export function pageForSlug(slug: string): SettingsPage | undefined {
  return SETTINGS_PAGES.find((p) => pageSlug(p.to) === slug)
}

/** The page an address is, or is under: a team's own page is Teams. None in Settings, which is where the rest is. */
export function pageAt(pathname: string): SettingsPage | undefined {
  const at = pathname.replace(/\/+$/, '') || '/'
  return SETTINGS_PAGES.find((p) => p.to === at || (p.to.startsWith('/') && p.to !== '/' && at.startsWith(`${p.to}/`)))
}

/** Whether a row is about this page: its own `at`, else its area's pages. */
function rowIsAbout(area: PermissionArea, c: Capability, to: string): boolean {
  return (c.at ?? area.pages).some((ref) => affectsPage(ref, to))
}

/** The areas, trimmed to the rows about this page; an area with none is dropped. */
export function capabilitiesFor(areas: PermissionArea[], to: string): PermissionArea[] {
  return areas
    .map((area) => ({ ...area, capabilities: area.capabilities.filter((c) => rowIsAbout(area, c, to)) }))
    .filter((area) => area.capabilities.length > 0)
}

/** The rows a team can set for itself: one with a cell for one of its own profiles. */
export function teamRows(areas: PermissionArea[]): Capability[] {
  return areas.flatMap((a) => a.capabilities).filter((c) => !!c.key && TEAM_ROLES.some((role) => isTeamSettable(c.key!, role)))
}

/**
 * The rooms with a page's own controls — the ones that are more than a
 * row (the rota's tags, the Giving links, which teams may draw the stage).
 */
const SHARED_SERVICES = {
  to: '/settings/pages#service-pages',
  label: 'Page by Page › Services',
  blurb: 'Shared by every service page: days ahead, when a service is on, how long editing stays open, how long services are kept.',
}

/** `ownerOnly`: a room only the Owner can open, so nobody else is shown a door that will not. */
export const PAGE_ROOMS: Record<string, { to: string; label: string; blurb: string; ownerOnly?: boolean }[]> = {
  // Each service page points to the settings they share, rather than
  // drawing the same control six times.
  ...Object.fromEntries(SERVICE_PAGES.map((to) => [to, [SHARED_SERVICES]])),
  '/availability': [SHARED_SERVICES, { to: GENERAL_ROOM, label: 'General', blurb: 'The church’s time zone, which the deadline is on.' }],
  '/issues': [SHARED_SERVICES],
  '/rota': [SHARED_SERVICES, { to: '/settings/rota', label: 'Team Rota', blurb: 'Role tags, and how the Team Coordinator stands out.' }],
  '/clock-in': [{ to: '/settings/clock-in', label: 'Clock In', blurb: 'When it opens, how near counts, who sees it, who approves, and whose phone allows location.' }],
  '/prayer': [{ to: '/settings/prayer', label: 'Prayer', blurb: 'Who reads private requests, asks people to pray, and runs prayer lists.' }],
  '/calls': [{ to: '/settings/calls', label: 'Call Requests', blurb: 'What a call can be about, and who a call can be handed to.' }],
  '/': [
    { to: '/settings/pages#clock-in', label: 'Page by Page › Clock In', blurb: 'When clock-in opens, which the dashboard’s card follows.' },
    { to: '/settings/pages#messages', label: 'Page by Page › Messages', blurb: 'When the board clears, which the dashboard’s panel follows.' },
  ],
  '/giving': [{ to: '/settings/giving', label: 'Giving', blurb: 'Links, a QR code and bank details.' }],
  '/door': [{ to: '/settings/reception', label: 'Reception', blurb: 'Lock and unlock it, who works the door and what each may press.' }],
  '/stage': [{ to: '/settings/stage', label: 'Stage Layout', blurb: 'Which teams may draw, the areas, and the template library.' }],
  '/volunteers': [{ to: '/settings/onboarding', label: 'Onboarding', blurb: 'Who has set up what — details, tour, location, notifications — and asking the rest.' }],
  [BELL]: [{ to: GENERAL_ROOM, label: 'General', blurb: 'How many notifications each person’s bell keeps, and for how long.' }],
  '/feedback': [{ to: FEEDBACK_ROOM, label: 'Feedback', blurb: 'How long settled feedback is kept. The Owner’s alone.', ownerOnly: true }],
  [ALERTS]: [{ to: '/settings/alerts', label: 'Send an Alert', blurb: 'Send one, and the record of what went out.' }],
  [APP]: [
    { to: GENERAL_ROOM, label: 'General', blurb: 'How long a deleted claim, call request, diary entry, guest pastor or visit can be put back.' },
    { to: '/settings/menu', label: 'Menu', blurb: 'How the More menu is arranged, for everybody.' },
    { to: '/settings/access', label: 'Access & Privileges', blurb: 'The same rules, a role at a time — and every page’s opening rule in one list.' },
  ],
}

/** The rooms about a page that this person could open: a pointer to a room is drawn only for them. */
export function roomsFor(to: string, standing: SettingsStanding) {
  return (PAGE_ROOMS[to] ?? []).filter((r) => {
    const room = sectionFor(r.to.split('#')[0])
    return !room || maySee(room, standing)
  })
}
