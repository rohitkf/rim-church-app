/**
 * Who can do what, written down — and, area by area, chosen by the church.
 *
 * Every permission is enforced by Postgres on every query, which is why it
 * holds: a rule the database applies cannot be talked out of it by a
 * browser with devtools open. Until 0133 that meant every rule was a
 * policy and this file only described them.
 *
 * Now a row with a `key` is the church's to set. Its policy asks `may()`,
 * and `may()` reads the grid in Settings › Access & Privileges (see
 * lib/permissions.ts). Its `can` below is drawn from the catalog's
 * defaults; `withGrants` redraws it with what the church chose.
 *
 * A row without a key is still a policy, read off `pg_policies` on the
 * date in CHECKED_ON. It can drift — nothing makes a policy added next
 * spring update this file — and the page says so. Its area becomes
 * editable when a release converts it.
 */

import { PAGE_RULES, levelOf, standingMayOpen, type PageAccess, type Standing } from './pageAccess'
import { OVERWATCH_READS, overwatchOpens } from './overwatch'
import { PAGE_CAPABILITIES, PASTORS_OPEN } from './pageCells'
import {
  GRANT_ROLES,
  GRID_ROLES,
  hasCell,
  isFixed,
  isOverwatchOnly,
  reachOf,
  type CapabilityKey,
  type Overrides,
  type Reach,
} from './permissions'
import { ROLE_NAME } from './roleNames'

export const CHECKED_ON = '10 October 2026'

/** The standings a person can hold. Columns, left to right. */
export const ROLES = [
  {
    key: 'owner',
    label: ROLE_NAME.owner,
    blurb: 'The one account that cannot be removed, and the only one that can hand ownership on.',
  },
  { key: 'admin', label: ROLE_NAME.admin, blurb: 'Runs the church’s app. Everything below, everywhere.' },
  {
    key: 'overwatch',
    label: ROLE_NAME.overwatch,
    blurb:
      'Sees every team — rotas, availability, checklists, chats, debriefs and issues — on the pages Settings › Overwatch leaves open to it, and out of the box changes almost nothing: five things it does as itself, each only on a page open to it. Every other cell is No until the church changes it. Made from Volunteers.',
  },
  {
    key: 'pastor',
    label: ROLE_NAME.pastor,
    blurb:
      'Out of the box reads private prayer requests, asks people to pray, runs prayer lists, reads Registrations and Reception, verifies payments, and has a few rows more. Every other cell is No until the church changes it — and a No only means being a Pastor adds nothing there: they keep whatever their other roles give. Made from Volunteers.',
  },
  {
    key: 'head',
    label: ROLE_NAME.head,
    blurb: 'The Head of a team. Their own team only.',
  },
  {
    key: 'assistant',
    label: ROLE_NAME.assistant,
    blurb:
      'The Head’s deputy. Given the same as the Head out of the box, and their own column here since October 2026, so a church can set the two apart. Their own team only.',
  },
  {
    key: 'coordinator',
    label: ROLE_NAME.coordinator,
    blurb: 'Whoever the rota puts in Team Coordinator, for that service only. Not a standing rank.',
  },
  {
    key: 'member',
    label: ROLE_NAME.member,
    blurb: 'On at least one team — and a Church Member too, as everybody signed in is.',
  },
  {
    key: 'newcomer',
    label: ROLE_NAME.newcomer,
    blurb:
      'Signed in and on no team. They see the church’s shape — the services and the countdown, the diary, the set lists and the Giving page — and none of the teams’ own working: no rota, no register, no boards, no call times, no debriefs. A team head adding them makes them a Team Member; an Admin can also make them a Head or an Admin from Volunteers.',
  },
] as const

export type RoleKey = (typeof ROLES)[number]['key']

/** Yes, no, or yes-but-only-your-own. */
export type Allowed = 'yes' | 'no' | 'own' | 'team'

export interface Capability {
  action: string
  /**
   * The capability in the church's grid (lib/permissions.ts), when this
   * row is one. Its `can` is then the grid's, not a transcription.
   */
  key?: CapabilityKey
  /** Said out loud when the answer needs a sentence rather than a tick. */
  note?: string
  /**
   * The action in two or three words, for a grid too narrow for the
   * sentence — the team-by-team grids in Settings › Page by Page.
   */
  short?: string
  /**
   * The pages this row is about (routes, or lib/settingsCatalog's names
   * for the places that are not pages), when not the whole area's.
   */
  at?: string[]
  can: Record<RoleKey, Allowed>
  /**
   * The page whose "who can open it" setting decides this row (Settings ›
   * Access & Privileges › Pages). The grid above is the app's defaults;
   * `withPageAccess` redraws these rows with the church's own choices.
   */
  page?: string
}

export interface PermissionArea {
  area: string
  /**
   * The pages this area is about, as routes — or lib/settingsCatalog's
   * names for the places that are not pages. Settings › Page by Page
   * files each row under them; a row can say its own in `at`.
   */
  pages: string[]
  capabilities: Capability[]
  /**
   * Said when the area is deliberately not the grid's: who holds the keys
   * to the app, and the Owner's own mailbox. Changing these from the grid
   * would let somebody hand themselves the grid.
   */
  fixed?: string
  /**
   * Said when the area is set team by team (Settings › Page by Page): the
   * church's own cells for the team profiles are then only what a new
   * team starts with.
   */
  perTeam?: string
  /** Said once for the whole area, when every row would otherwise say it. */
  about?: string
}

const ALLOWED: Record<Reach, Allowed> = { none: 'no', own: 'own', team: 'team', all: 'yes' }

/**
 * A row the church sets: the Owner always, everybody else as the grid
 * says. Overwatch's cell is its own where the row has one (0214), else a
 * yes only where it reads the row's answer through its own pages; a
 * thing done as Overwatch is not the Owner's.
 */
const granted = (key: CapabilityKey, overrides: Overrides = {}): Record<RoleKey, Allowed> => ({
  owner: isOverwatchOnly(key) ? 'no' : 'yes',
  ...(Object.fromEntries(GRANT_ROLES.map((role) => [role, ALLOWED[reachOf(overrides, key, role)]])) as Record<
    Exclude<RoleKey, 'owner' | 'overwatch' | 'pastor'>,
    Allowed
  >),
  overwatch: hasCell(key, 'overwatch') ? ALLOWED[reachOf(overrides, key, 'overwatch')] : OVERWATCH_READS[key] ? 'yes' : 'no',
  // Prayer Requests opens to the Pastors whatever its level — not a cell.
  pastor: key === PASTORS_OPEN ? 'yes' : ALLOWED[reachOf(overrides, key, 'pastor')],
})

/** Each page with a choice of who may open it, as the grid's row (0215). */
const PAGE_ROW: Record<string, string> = {
  '/service-planner': 'Open the Service Planner',
  '/rota': 'Open the Team Rota',
  '/set-lists': 'Open Set Lists',
  '/debriefs': 'Open Debriefs',
  '/messages': 'Open the message board',
  '/updates': 'Open Church Updates',
  '/polls': 'Open Polls',
  '/events': 'Open the Calendar, the church diary',
  '/giving': 'Open Giving',
  '/departments': 'Open the Teams page',
  '/prayer': 'Open Prayer Requests',
  '/stage': 'Open Stage Layout',
  '/inventory': 'Open Inventory',
  '/availability': 'Open Availability',
  '/checklists': 'Open Checklists',
  '/team-chat': 'Open Team Chat',
  '/songs': 'Open the song library',
  '/volunteers': 'Open Volunteers',
  '/on-my-way': 'Open Arrivals',
  '/expenses': 'Open Expense Claims',
  '/purchases': 'Open Purchase Requests',
  '/staff-rota': 'Open the Church Staff Rota',
  '/church-card': 'Open the Church Card Tracker',
  '/church-feedback': 'Open Church Feedback',
  '/newcomers': 'Open Newcomers, to register people',
  '/newcomers-day': 'Open Newcomers by day',
  '/newcomers-list': 'Open the Newcomers list',
  '/calls': 'Open Call Requests',
  '/diary': 'Open the Pastor’s Diary',
}


const all = (over: Partial<Record<RoleKey, Allowed>> = {}): Record<RoleKey, Allowed> => ({
  owner: 'yes',
  admin: 'yes',
  head: 'no',
  // A fixed row is a policy, and the policies read Head and Assisting
  // Head as one (is_dept_head), so the deputy's column says what the
  // Head's does unless a row says otherwise.
  assistant: over.head ?? 'no',
  coordinator: 'no',
  member: 'no',
  // A new account can do none of it until somebody puts them on a team;
  // the handful of things they can see say so row by row.
  newcomer: 'no',
  // Overwatch and a Pastor are somebody signed in, as a Church Member is:
  // what one may do, they may. What Overwatch reads besides says so row
  // by row.
  overwatch: over.newcomer ?? 'no',
  pastor: over.newcomer ?? 'no',
  ...over,
})

export const PERMISSIONS: PermissionArea[] = [
  {
    area: 'Opening pages',
    pages: PAGE_CAPABILITIES.map((p) => p.path),
    about:
      'A page’s level in Settings › Page by Page is these cells, one for each rung: a Church Member’s, a Team Member’s, a Team Head’s and Assisting Head’s, an Admin’s. A Team Coordinator opens a page as the Team Member they are; Overwatch, what Settings › Overwatch leaves open. Give one page to a team or to somebody by name, whatever its level, from By team or By person. The Dashboard is not here: it is where everybody lands. Clock In, the Countdown, Registrations, Reception and Feedback each open by a row of their own, further down.',
    capabilities: PAGE_CAPABILITIES.map(({ path, capability }) => ({
      action: PAGE_ROW[path] ?? `Open ${path}`,
      key: capability,
      at: [path],
      short: 'Open the page',
      can: granted(capability),
      note: PAGE_RULES[path].note,
    })),
  },
  {
    area: 'Services & planning',
    pages: ['/service-planner', '/events'],
    capabilities: [
      {
        action: 'See services and the running order',
        at: ['/service-planner'],
        can: all({ head: 'yes', coordinator: 'yes', member: 'yes', newcomer: 'yes' }),
        note: 'The church’s own shape, open to anybody signed in — it is what the countdown on the dashboard counts to.',
      },
      {
        action: 'See the Countdown: the running order’s clock, large',
        key: 'countdown.view',
        at: ['/countdown'],
        short: 'See the Countdown',
        can: granted('countdown.view'),
        note: 'Opens the Countdown page. Each role is a choice; give it to a team (or only its Heads) or to one person under By team and By person.',
      },
      {
        action: 'Create, edit or delete a service',
        key: 'svc.manage',
        at: ['/service-planner'],
        short: 'Manage services',
        can: granted('svc.manage'),
        note: 'Ending a service early too, which can also be given on its own in Page by Page › Service Planner › Planner buttons.',
      },
      {
        action: 'Build and edit service templates',
        key: 'svc.templates',
        at: ['/service-planner'],
        short: 'Templates',
        can: granted('svc.templates'),
      },
      {
        action: 'Set session times and the run sheet',
        key: 'svc.sessions',
        at: ['/service-planner'],
        short: 'Run sheet',
        can: granted('svc.sessions'),
        note: 'Until the service has finished; afterwards it is a record. Its menu’s buttons — Session started, Add time, Skip and the rest — can also be given one by one to a team or a person, in Page by Page › Service Planner › Planner buttons.',
      },
      {
        action: 'Comment on a session',
        key: 'svc.comment',
        at: ['/service-planner'],
        short: 'Comment on sessions',
        can: granted('svc.comment'),
        note: 'A Pastor’s and an Admin’s out of the box. A comment is read by whoever wrote it and by whoever has the row below — never by the team. It cannot be edited, only deleted by whoever wrote it.',
      },
      {
        action: 'Read the comments on sessions',
        key: 'svc.comment_read',
        at: ['/service-planner'],
        short: 'Read session comments',
        can: granted('svc.comment_read'),
        note: 'The Admins’ out of the box, and the Owner’s always. Everybody reads their own comments without it.',
      },
      {
        action: 'Add a guest to a service',
        key: 'svc.guests',
        at: ['/service-planner'],
        short: 'Add guests',
        can: granted('svc.guests'),
        note: 'Guests are visible to everyone once added.',
      },
      {
        action: 'Set a service to repeat, or stop it repeating',
        key: 'svc.repeat',
        at: ['/service-planner'],
        short: 'Repeat services',
        can: granted('svc.repeat'),
        note: 'Each service a repeat makes is its own from then on: deleting one Sunday never touches the others.',
      },
      {
        action: 'See the church diary',
        at: ['/events'],
        page: '/events',
        can: all({ head: 'yes', coordinator: 'yes', member: 'yes', newcomer: 'yes' }),
      },
      {
        action: 'Add, edit or remove an event in the church diary',
        key: 'svc.events',
        at: ['/events'],
        short: 'Diary events',
        can: granted('svc.events'),
        note: '“Their team” is their own team’s events. A church-wide event belongs to no team, so it takes “Everywhere”.',
      },
      {
        action: 'Set a team’s call time',
        key: 'svc.call_times',
        at: ['/service-planner', '/checklists'],
        short: 'Call times',
        can: granted('svc.call_times'),
        note: 'Anybody on a team can read every team’s — knowing Worship is called at eight is how whoever opens up knows who to expect. Somebody on no team reads none of them.',
      },
    ],
  },
  {
    area: 'Team rota',
    pages: ['/rota'],
    capabilities: [
      {
        action: 'See the rota',
        page: '/rota',
        can: all({ head: 'yes', coordinator: 'yes', member: 'yes', overwatch: 'yes' }),
        note: 'Anybody on a team sees every team’s Sunday. It was open to anybody signed in until September 2026.',
      },
      {
        action: 'Assign somebody to a role',
        key: 'rota.assign',
        short: 'Assign roles',
        can: granted('rota.assign'),
        note: 'Moving or removing somebody too. A Coordinator’s “their team” is the team they coordinate, at that service only.',
      },
      {
        action: 'Tag an assignment — Shadow, and the church’s other tags',
        key: 'rota.tag',
        short: 'Tag roles',
        can: granted('rota.tag'),
        note: 'A tag is a label, not an exemption: a shadow is still that person’s one role at the service.',
      },
      {
        action: 'Choose the rota’s tags and the Coordinator’s colour',
        key: 'settings.rota',
        short: 'Rota settings',
        can: granted('settings.rota'),
        note: 'The Team Rota room in Settings. Admins out of the box.',
      },
      {
        action: 'Ask another team to release a volunteer',
        key: 'rota.release_ask',
        short: 'Ask a release',
        can: granted('rota.release_ask'),
        note: '“Their team” is the team that wants the person.',
      },
      {
        action: 'Approve or refuse a release request',
        key: 'rota.release_decide',
        short: 'Decide releases',
        can: granted('rota.release_decide'),
        note: '“Their team” is the team that has the person. Approving frees them.',
      },
      {
        action: 'Delete a release request outright',
        key: 'rota.release_delete',
        short: 'Delete releases',
        can: granted('rota.release_delete'),
        note: 'Anybody can still withdraw a request they sent.',
      },
    ],
  },
  {
    area: 'Teams & roles',
    pages: ['/departments'],
    capabilities: [
      {
        action: 'See teams, their roles and their checklists',
        can: all({ head: 'yes', coordinator: 'yes', member: 'yes', overwatch: 'yes' }),
        note: 'A Church Member does not see the Teams page out of the box: a team head adds them (0189). Settings › Page by page can open it to everyone.',
      },
      {
        action: 'Ask to join a team',
        key: 'team.request_join',
        short: 'Ask to join',
        can: granted('team.request_join'),
        note: 'The head of that team says yes or no. The database refuses anybody this says no to, button or not. A Church Member asks from the Teams page, so they need that page opened to them too (Settings › Page by page).',
      },
      {
        action: 'See who heads a team, and who assists',
        can: all({ head: 'yes', coordinator: 'yes', member: 'team', overwatch: 'yes' }),
        note: 'Your own teams. Until September 2026 only an Admin could see this, so the roster showed no Head at all to the people on it.',
      },
      {
        action: 'Create or delete a team',
        key: 'team.create',
        short: 'Create teams',
        can: granted('team.create'),
      },
      {
        action: 'Rename a team, set its colour or handbook',
        key: 'team.edit',
        short: 'Edit the team',
        can: granted('team.edit'),
      },
      {
        action: 'Add or remove team members',
        key: 'team.members',
        short: 'Members',
        can: granted('team.members'),
        note: 'Finding somebody by email address comes with it.',
      },
      {
        action: 'Add, rename or reorder roles',
        key: 'team.roles',
        short: 'Roles',
        can: granted('team.roles'),
      },
      {
        action: 'Group roles, and file roles into groups',
        key: 'team.groups',
        short: 'Role groups',
        can: granted('team.groups'),
      },
      {
        action: 'Write a role’s standing checklist',
        key: 'team.checklists',
        short: 'Checklists',
        can: granted('team.checklists'),
      },
      {
        action: 'See and answer requests to join a team',
        key: 'team.join',
        short: 'Join requests',
        can: granted('team.join'),
      },
    ],
  },
  {
    area: 'On the day',
    pages: ['/checklists'],
    capabilities: [
      {
        action: 'See your own checklist and tick it off',
        can: all({ head: 'own', coordinator: 'own', member: 'own' }),
        note: 'From your team’s call time on the day of the service until the service finishes — not before. The “After the service” half stays open for a while after the end (two hours unless Settings › Page by Page says otherwise), because that is when it is done. A box ticked at home says nothing about whether the thing was done. An Admin can put a service right either side of that.',
      },
      {
        action: 'Tick off and verify somebody else’s checklist',
        key: 'day.verify',
        short: 'Verify checklists',
        can: granted('day.verify'),
        note: 'A Coordinator’s “their team” is the team they coordinate, at that service. The same window applies: nobody ticks before the call time — except an Admin, who can put a service right either side of it. The Sign-off team signs every team off, whatever this says.',
      },
      {
        action: 'Tick a whole role’s checklist at once (Check all)',
        key: 'day.check_all',
        short: 'Check all',
        can: granted('day.check_all'),
        note: 'Ticks every item in the open half of a role’s list, up to the furthest box this person may sign — Sign-off for the Owner, Admins and Service Flow, Head/Coordinator for whoever may verify that team, Done otherwise. Nothing already ticked further is taken back, and nothing before the team’s call time. The Owner always may, and an Admin out of the box.',
      },
      {
        action: 'Mark a team ready for the service (the green light)',
        key: 'day.ready',
        short: 'Mark ready',
        can: granted('day.ready'),
        note: 'From the team’s call time on the day of the service — before then the switch is shown but held — until the service finishes. An Admin can change it at any time. Anybody on a team sees the lights.',
      },
      {
        action: 'Log a team’s headcount for a service — expected and actual',
        key: 'day.attendance',
        short: 'Headcount',
        can: granted('day.attendance'),
        note: 'Mark who turned up, under each team’s responses on Availability, and what the assistant records when asked to log attendance. It changes nobody’s answer.',
      },
      {
        action: 'Nudge somebody who has not finished',
        key: 'day.nudge',
        short: 'Nudge',
        can: granted('day.nudge'),
        note: '“Everywhere” can nudge every team at once.',
      },
    ],
  },
  {
    area: 'Availability',
    pages: ['/availability'],
    perTeam:
      'Set team by team, in Settings › Page by Page › Availability: who on each team may change answers and see the history. What is shown here is what a new team starts with.',
    capabilities: [
      {
        action: 'Answer your own availability',
        can: all({ owner: 'own', admin: 'own', head: 'own', coordinator: 'own', member: 'own' }),
        note: 'Until the service has finished. Afterwards the answer is a record, and nobody edits it.',
      },
      {
        action: 'See what a team has answered',
        can: all({ head: 'team', coordinator: 'team', overwatch: 'yes' }),
      },
      {
        action: 'Change somebody else’s answer',
        key: 'avail.edit_others',
        short: 'Change answers',
        can: granted('avail.edit_others'),
        note: 'For the phone call that says “put me down, I forgot”: change the answer somebody gave. Marking who turned up is Headcount, under On the day. Answering for somebody who has not answered, or taking an answer away, is the row below.',
      },
      {
        action: 'Ask to change your answer after it has closed',
        can: all({ owner: 'own', admin: 'own', head: 'own', coordinator: 'own', member: 'own' }),
        note: 'Your own team’s Head approves or refuses it.',
      },
      {
        action: 'Approve or refuse a late change',
        key: 'avail.late_decide',
        short: 'Late changes',
        can: granted('avail.late_decide'),
      },
      {
        action: 'Add or remove somebody else’s answer',
        key: 'avail.add_others',
        short: 'Add or remove answers',
        can: granted('avail.add_others'),
        note: 'Changing an answer that is already there is the row above.',
      },
      {
        action: 'Nudge whoever has not answered',
        key: 'avail.nudge',
        short: 'Nudge',
        can: granted('avail.nudge'),
      },
      {
        action: 'See the history of somebody’s answers',
        key: 'avail.history',
        short: 'History',
        can: granted('avail.history'),
        note: 'Every time an answer was given, changed or taken away — what it said, who did it and when. “Their own” is a person’s own answers. It is kept as long as the answer is.',
      },
    ],
  },
  {
    area: 'Inventory',
    pages: ['/inventory'],
    capabilities: [
      {
        action: 'See the register and its documents',
        page: '/inventory',
        can: all({ head: 'yes', coordinator: 'yes', member: 'yes', overwatch: 'yes' }),
        note: 'Any team’s, by anybody on a team. Somebody on no team sees none of it.',
      },
      {
        action: 'Add, edit or remove an item',
        key: 'inv.items',
        short: 'Items',
        can: granted('inv.items'),
        note: 'Its shelves and documents too.',
      },
      {
        action: 'Record stock movements and stock checks',
        key: 'inv.stock',
        short: 'Stock',
        can: granted('inv.stock'),
      },
      {
        action: 'Ask for something to be bought',
        key: 'inv.purchase_ask',
        short: 'Ask to buy',
        can: granted('inv.purchase_ask'),
        note: 'Add a wish to the team’s list, and turn it into a purchase request (0417). Anybody can withdraw their own until it has been answered.',
      },
      {
        action: 'Check the price of a purchase request, and turn a wish down',
        key: 'inv.purchase_decide',
        short: 'Decide purchases',
        can: granted('inv.purchase_decide'),
      },
    ],
  },
  {
    area: 'Messages, polls & updates',
    pages: ['/messages', '/team-chat', '/updates', '/polls', 'alerts'],
    capabilities: [
      {
        action: 'Read the message board',
        at: ['/messages'],
        page: '/messages',
        can: all({ head: 'yes', coordinator: 'yes', member: 'yes', overwatch: 'yes' }),
        note: 'The church-wide board, for anybody on a team.',
      },
      {
        action: 'Post to the message board',
        key: 'msg.board_post',
        at: ['/messages'],
        short: 'Post',
        can: granted('msg.board_post'),
        note: '“Their team” is a post attached to one of their own teams. A church-wide post takes “Everywhere”. Overwatch posts church-wide only, as themselves.',
      },
      {
        action: 'Delete anybody’s message board post, or clear the board',
        key: 'msg.board_moderate',
        at: ['/messages'],
        short: 'Moderate the board',
        can: granted('msg.board_moderate'),
        note: 'Anybody can delete their own post.',
      },
      {
        action: 'Read and post in a team’s chat',
        key: 'msg.chat',
        at: ['/team-chat'],
        short: 'Chat',
        can: granted('msg.chat'),
        note: 'Your own teams only. Overwatch reads every team’s chat either way; its cell is whether it may post in any of them, as itself.',
      },
      {
        action: 'Delete anybody’s post in a team’s chat',
        key: 'msg.chat_moderate',
        at: ['/team-chat'],
        short: 'Moderate the chat',
        can: granted('msg.chat_moderate'),
        note: 'Anybody can edit or delete their own. Only the author ever edits a post: what somebody wrote stays theirs.',
      },
      {
        action: 'Ask a poll question, and change or remove anybody’s',
        key: 'msg.polls',
        at: ['/polls'],
        short: 'Ask polls',
        can: granted('msg.polls'),
        note: '“Their team” asks their own team, whole or only its people at one service. Asking everyone, or people by name, takes “Everywhere”. Anybody can change or remove a poll they asked. Overwatch asks of any audience, and changes or removes only its own.',
      },
      {
        action: 'See and answer a poll',
        at: ['/polls'],
        page: '/polls',
        can: all({
          owner: 'own',
          admin: 'own',
          head: 'own',
          coordinator: 'own',
          member: 'own',
          newcomer: 'own',
          overwatch: 'yes',
        }),
        note: 'Only the polls addressed to you — everyone, a team you are on, you by name, or a service the rota has you on. An Admin and Overwatch can see every poll.',
      },
      {
        action: 'Read the church updates',
        at: ['/updates'],
        page: '/updates',
        can: all({ head: 'yes', coordinator: 'yes', member: 'yes', newcomer: 'yes' }),
      },
      {
        action: 'Post, pin, edit or delete a church update',
        key: 'msg.updates',
        at: ['/updates'],
        short: 'Post updates',
        can: granted('msg.updates'),
        note: 'Posting tells everybody, in the app and on their phone. Never by email.',
      },
      {
        action: 'Send an alert to a team that reaches phones',
        key: 'msg.alert_team',
        at: ['/team-chat'],
        short: 'Alert a team',
        can: granted('msg.alert_team'),
        note: 'The one thing that puts author-written text on somebody’s lock screen.',
      },
      {
        action: 'Send an alert to the whole church, several teams, or named people',
        key: 'msg.alert',
        at: ['alerts'],
        short: 'Alert the church',
        can: granted('msg.alert'),
        note: 'From Settings › Send an Alert, which also keeps the record of what was sent.',
      },
    ],
  },
  {
    area: 'Issues',
    pages: ['/issues'],
    capabilities: [
      {
        action: 'Raise an issue seen at a service',
        can: all({ head: 'yes', coordinator: 'yes', member: 'yes' }),
        note: 'For any team, under the service it was seen at, and only while that service is taking issues — from an hour before it starts until two hours after it ends (both in Settings › Page by Page). Heads, Assisting Heads and Admins can raise one at any time. Your name and the team you raise it as go on it, and the team it is for is told. Settings › Page by Page can open this to everyone signed in (Church Members too) or close it to Heads and Admins.',
      },
      {
        action: 'Raise an issue as Overwatch',
        key: 'issue.as_overwatch',
        short: 'Raise as Overwatch',
        can: granted('issue.as_overwatch'),
        note: 'Against any team, inside the same window everybody else raises in, filed as raised by Overwatch in a group of its own. The team is told. Overwatch never marks one resolved — that stays with the team.',
      },
      {
        action: 'See the issues',
        can: all({ head: 'yes', coordinator: 'yes', member: 'yes', overwatch: 'yes' }),
        note: 'Every team’s. Church Members see them only when Settings › Page by Page lets everyone raise one.',
      },
      {
        action: 'Mark an issue resolved, not resolved or persistent, with remarks — or reopen it',
        key: 'issue.mark',
        short: 'Mark issues',
        can: granted('issue.mark'),
        note: 'Their name and remarks show on it.',
      },
      {
        action: 'Delete anybody’s issue',
        key: 'issue.delete',
        short: 'Delete issues',
        can: granted('issue.delete'),
        note: 'Whoever raised one can take it back until it has been marked. Resolved issues are deleted on their own after the number of days in Settings › Page by Page.',
      },
    ],
  },
  {
    area: 'Songs',
    pages: ['/songs'],
    capabilities: [
      {
        action: 'See the song library',
        can: all({ head: 'yes', coordinator: 'yes', member: 'yes', newcomer: 'yes' }),
      },
      {
        action: 'Add, change and remove songs in the library',
        key: 'songs.edit',
        short: 'Add songs',
        can: granted('songs.edit'),
        note: 'Chosen team by team: out of the box the worship team, its Heads and the Admins. A song put on a set list goes into the library whoever adds it, so a song sung is never lost.',
      },
    ],
  },
  {
    area: 'Set lists',
    pages: ['/set-lists'],
    capabilities: [
      {
        action: 'See the set lists',
        can: all({ head: 'yes', coordinator: 'yes', member: 'yes', newcomer: 'yes' }),
      },
      {
        action: 'Write and change a set list',
        key: 'set.edit',
        short: 'Edit set lists',
        can: granted('set.edit'),
        note: '“Their team” is a worship team they are on.',
      },
    ],
  },
  {
    area: 'After the service',
    pages: ['/debriefs', '/'],
    capabilities: [
      {
        action: 'Read a team’s debrief',
        at: ['/debriefs'],
        page: '/debriefs',
        can: all({ head: 'yes', coordinator: 'yes', member: 'yes', overwatch: 'yes' }),
        note: 'Anybody on a team. It was readable by anybody signed in until 27 September 2026 (0109).',
      },
      {
        action: 'Write a team’s debrief, tick its points, and change any of them',
        key: 'debrief.manage',
        at: ['/debriefs'],
        short: 'Write the debrief',
        can: granted('debrief.manage'),
        note: 'At any time.',
      },
      {
        action: 'Add to a team’s debrief, and edit or remove their own points',
        key: 'debrief.contribute',
        at: ['/debriefs'],
        short: 'Add points',
        can: granted('debrief.contribute'),
        note: 'From when the service ends until the window in Settings › Page by Page closes. A point somebody else has ticked or assigned is not theirs to change.',
      },
      {
        action: 'Write Overwatch’s own debrief of a service',
        key: 'debrief.as_overwatch',
        at: ['/debriefs'],
        short: 'Overwatch’s debrief',
        can: granted('debrief.as_overwatch'),
        note: 'One Overwatch write-up per service, beside every team’s — the points anybody in Overwatch noticed, while the debrief window is open. It never writes a team’s.',
      },
      {
        action: 'See the activity feed',
        at: ['/'],
        can: all({ head: 'yes', coordinator: 'yes', member: 'yes', overwatch: 'yes' }),
        note: 'Who was assigned and taken off, as it happens — the rota a line at a time, so it is closed to the same people the rota is (0109).',
      },
    ],
  },
  {
    area: 'Giving',
    pages: ['/giving'],
    capabilities: [
      {
        action: 'See how to give — bank details and giving links',
        page: '/giving',
        can: all({ head: 'yes', coordinator: 'yes', member: 'yes', newcomer: 'yes' }),
        note: 'Every member. No payment passes through the app: a link opens the provider’s own page.',
      },
      {
        action: 'Change the Giving page',
        key: 'give.edit',
        short: 'Edit Giving',
        can: granted('give.edit'),
        note: 'In Settings › Giving.',
      },
    ],
  },
  {
    area: 'Expense claims',
    pages: ['/expenses'],
    capabilities: [
      {
        action: 'Raise an expense claim, for themselves or somebody on their team',
        key: 'claims.raise',
        short: 'Raise claims',
        can: granted('claims.raise'),
        note: 'Anybody on a team, Admins and Pastors out of the box (0343, 0416); the Owner always. A category may have approvers of its own who come first, any one of them (0421). Then the team’s Head or an Assisting Head approves it, without seeing the bank details, or whoever a final approver chooses when they are away. Somebody who only raises sees only the claims they raised. Somebody on their team the money is owed to is told at each step and never opens the page. Each claim carries the bank details to pay into; the sort code and account number are wiped 30 days after it is paid.',
      },
      {
        action: 'See every expense claim, ask a question about it, and mark it paid with proof',
        key: 'claims.handle',
        short: 'Handle claims',
        can: granted('claims.handle'),
        note: 'The accounts: an Admin out of the box, and whoever is given it by name or by team. Not approving, rejecting or closing, which are the final approvers’. Nobody deals with a claim they raised or are owed.',
      },
      {
        action: 'Give the final approval, reject and close expense claims, as well as everything handling them does',
        key: 'claims.decide',
        short: 'Decide claims',
        can: granted('claims.decide'),
        note: 'A Pastor and an Admin out of the box, and whoever is added by name on the page itself. These are the final approvers: a claim reaches them once its team has approved it, and whoever approved it for the team does not give the final approval. They choose who stands in when a Team Head is away, and are emailed the record once it is paid. A Pastor’s own claim is somebody else’s to approve.',
      },
    ],
  },
  {
    area: 'Purchase requests',
    pages: ['/purchases'],
    capabilities: [
      {
        action: 'Give purchase requests their second approval',
        key: 'buy.approve',
        short: 'Secondary Approver',
        can: granted('buy.approve'),
        note: 'The Secondary Approvers (0417): a Pastor and an Admin out of the box, and whoever is added by name on the page itself. One of them approves once the team’s Head has checked the price, never somebody who asked for it or checked it.',
      },
      {
        action: 'Buy what is approved, and add its receipt',
        key: 'buy.purchase',
        short: 'Purchasing Team',
        can: granted('buy.purchase'),
        note: 'The Purchasing Team, emailed as each request is approved. An Admin may do it too, and is emailed only when added by name.',
      },
      {
        action: 'Be told what has been bought, with its receipt',
        key: 'buy.office',
        short: 'Church Office',
        can: granted('buy.office'),
        note: 'The Church Office list, emailed once something is bought. They see what has been bought and nothing before that.',
      },
    ],
  },
  {
    area: 'Church staff',
    pages: ['/staff-rota'],
    capabilities: [
      {
        action: 'Keep the church staff’s rota and time sheets, and sign a week off',
        key: 'staff.manage',
        short: 'Keep the staff rota',
        can: granted('staff.manage'),
        note: 'A Pastor out of the box, and the Owner always (0418). An Admin’s starts at No, as the Owner asked. It shows everybody’s hours, holidays and sick days.',
      },
    ],
  },
  {
    area: 'Church card',
    pages: ['/church-card'],
    capabilities: [
      {
        action: 'Be given the church’s bank card, and see who has it now',
        key: 'card.hold',
        short: 'Church card list',
        can: granted('card.hold'),
        note: 'A Pastor and an Admin out of the box, and the Owner always (0447). Only the Owner, a Pastor and whoever the Owner chose add people, on the Church Card Tracker itself: nobody else sees the page.',
      },
      {
        action: 'Keep the church card tracker: the cards, the whole record, and who is on the card list',
        key: 'card.manage',
        short: 'Keep the card tracker',
        can: granted('card.manage'),
        note: 'A Pastor out of the box, and the Owner always (0447). An Admin’s starts at No, as the Owner asked. Only the Owner gives it. They add people to the card list, see everybody who has had the card and what was claimed on it, and are told when it is lost.',
      },
    ],
  },
  {
    area: 'Giving records',
    pages: ['/giving-records'],
    capabilities: [
      {
        action: 'Keep the giving records: every gift and giver, Gift Aid declarations, bank statements and claims to HMRC',
        key: 'giving.records',
        short: 'Keep the giving records',
        can: granted('giving.records'),
        note: 'A Pastor and an Admin out of the box (0364); give it to a treasurer by name. They see what everybody has given and the names and addresses behind Gift Aid, so it is for the few who keep the books. Everybody sees their own giving on the Giving page, and makes their own Gift Aid declaration there, without this.',
      },
    ],
  },
  {
    area: 'Guest pastors',
    pages: ['/guest-pastors'],
    capabilities: [
      {
        action: 'Keep the guest pastors directory: every visiting pastor, their guest forms, and the church’s notes, money and files on each visit',
        key: 'guests.pastors',
        short: 'Keep the guest pastors directory',
        can: granted('guests.pastors'),
        note: 'A Pastor and an Admin out of the box (0366). They add pastors and visits, email a pastor the link to the guest form (filled in with no account), and see what comes back: contact details, travel, where they stay, diet and access needs. It is personal, so it is for the few who host guests.',
      },
    ],
  },
  {
    area: 'Call requests',
    pages: ['/calls'],
    capabilities: [
      {
        action: 'Ask the Pastor to call them back',
        key: 'calls.ask',
        short: 'Ask for a call',
        can: granted('calls.ask'),
        note: 'Everybody out of the box (0353). They see only their own requests, and where each stands: waiting, who will call, called or closed. They can withdraw one while it is open, or delete one at any stage (0357), and have at most three open at once.',
      },
      {
        action: 'See every call request, be told the moment one comes, and deal with it',
        key: 'calls.take',
        short: 'Take calls',
        can: granted('calls.take'),
        note: 'A Pastor and an Admin out of the box (0357). I’ll call, Couldn’t reach, Called, or Close without calling (with a reason, which the person is told). A waiting request stays on their Dashboard until somebody says they will call. The Owner is told only when nobody else takes calls. Called needs a report from anybody who does not oversee calls (0383); they read the rest of a request’s history, never another person’s report. Finished requests are cleared after 90 days.',
      },
      {
        action: 'Hand a call request to somebody, read the reports, and close a request or ask for a follow-up',
        key: 'calls.oversee',
        short: 'Oversee calls',
        can: granted('calls.oversee'),
        note: 'A Pastor and an Admin out of the box (0383). They choose who rings each person, are told when a report comes in and have it on their Dashboard until it is dealt with (0385), read every report, and then close the request or send it back with what still needs doing. They also keep the list of categories, in Settings › Call Requests. A report is personal: it is read only by whoever wrote it and whoever holds this. Turn an Admin’s off to keep reports to the Pastor.',
      },
      {
        action: 'Be handed a call request: ring the person, and report back',
        key: 'calls.help',
        short: 'Make the calls they are handed',
        can: granted('calls.help'),
        note: 'A Pastor and an Admin out of the box (0383); give it to a role, a team or a person to let them be chosen. They see only the requests handed to them, with the number to ring. Couldn’t reach, or Called with a report; and with the person’s agreement, what they heard can be added as a private prayer request in that person’s name. They cannot close a request: the report goes to whoever oversees calls.',
      },
    ],
  },
  {
    area: 'Pastor’s Diary',
    pages: ['/diary'],
    capabilities: [
      {
        action: 'Keep a diary of their own: appointments, and when they are free or unavailable',
        key: 'diary.keep',
        short: 'Keep a diary',
        can: granted('diary.keep'),
        note: 'A Pastor and an Admin out of the box (0354). Each diary is read and changed only by its keeper and whoever has the row below — the Owner, and an Admin out of the box. The church’s services and events are shown beside it.',
      },
      {
        action: 'Open and change the diary of whoever keeps one',
        key: 'diary.others',
        short: 'Open others’ diaries',
        can: granted('diary.others'),
        note: 'An Admin out of the box, and the Owner (0357). They choose whose diary at the top of the page, and may add, change and delete; what they add shows who added it. Never the Owner’s own diary.',
      },
      {
        action: 'See when a diary’s keeper is free, and ask for a time to meet',
        key: 'diary.book',
        short: 'Ask for time in a diary',
        can: granted('diary.book'),
        note: 'Everybody out of the box (0362). They see only the time the keeper marked free — never what is in the diary — and ask for a meeting in it; the keeper says yes or no. One request waiting at a time, two meetings booked ahead at most.',
      },
    ],
  },
  {
    area: 'People',
    pages: ['/volunteers'],
    capabilities: [
      {
        action: 'See the roster — names, birthdays and anniversaries',
        can: all({ head: 'yes', coordinator: 'yes', member: 'yes', newcomer: 'yes' }),
        note: 'Birthdays are the day and month only — what Celebrations and the diary show. The year, and so the age, is the next row’s.',
      },
      {
        action: 'See how old people are — their whole date of birth',
        key: 'people.ages',
        short: 'See ages',
        can: granted('people.ages'),
        note: 'On team pages, Volunteers (“Age 34”), “Turns 40” on birthdays, and the volunteer export. Everybody always sees their own. Closed in the database itself (0256–0258), not just hidden on the page.',
      },
      {
        action: 'See who is under 18',
        key: 'people.minors',
        short: 'See under 18s',
        can: granted('people.minors'),
        note: 'An “Under 18” label beside the name on a team’s page and on Volunteers (0321). It shows that somebody is under 18 and nothing more: not their age or date of birth. Out of the box it is for Admins and the people who lead a team, not for everybody, because anybody can sign up.',
      },
      {
        action: 'See everybody’s email address, phone number and household',
        key: 'people.contacts',
        short: 'Contact details',
        can: granted('people.contacts'),
        note: 'Everybody always sees their own. Anybody else’s is the Owner’s and an Admin’s out of the box — closed in the database itself (0127), not just hidden on the page, and left out of an export by anybody without it. Marital status is closed the same way. Who to ring about somebody in an emergency, which everybody gives (0301), is kept with these and seen by the same people.',
      },
      {
        action: 'Edit your own profile',
        can: all({
          owner: 'own',
          admin: 'own',
          head: 'own',
          coordinator: 'own',
          member: 'own',
          newcomer: 'own',
        }),
      },
      {
        action: 'Edit somebody else’s profile',
        key: 'people.edit_others',
        short: 'Edit profiles',
        can: granted('people.edit_others'),
        note: 'Their picture too. Seeing contact details is the row above, and visa and DBS details the row below.',
      },
      {
        action: 'See everybody’s visa and DBS details, and mark a DBS verified',
        key: 'people.compliance',
        at: ['/dbs', '/volunteers'],
        short: 'Safeguarding details',
        can: granted('people.compliance'),
        note: 'Everybody always sees their own. Anybody else’s is the Owner’s, a Pastor’s and an Admin’s out of the box (0126, 0327), and not a Team Head’s. With it come the DBS Checks page and the DBS button on Volunteers: the certificate’s details, and marking them verified (0324). Nobody verifies their own, bar the Owner (0325).',
      },
      {
        action: 'Invite somebody to the app, and see who has been invited',
        key: 'people.invite',
        short: 'Invite',
        can: granted('people.invite'),
        note: '“Their team” invites to their own team. Inviting to no team at all needs any team they may invite to.',
      },
      {
        action: 'Clear old people records — accepted invitations, answered join requests',
        key: 'people.clear_records',
        short: 'Clear records',
        can: granted('people.clear_records'),
        note: 'They are kept until somebody clears them (0128). A request still waiting on a Head cannot be cleared.',
      },
      {
        action: 'Send the tour of the app to somebody, see who has set up what, and ask them to finish',
        key: 'people.onboard',
        short: 'Send the tour',
        can: granted('people.onboard'),
        note: '“Their team” sends it to people on their own team. The tour itself is cut by the standing of whoever receives it. The same people are listed with a tick for each thing set up — details filled in, tour, location, notifications, app installed (0276) — as ticks only, never the details themselves.',
      },
      {
        action: 'Remove somebody’s account',
        key: 'people.remove',
        short: 'Remove accounts',
        can: granted('people.remove'),
        note: 'Not while the account is an Admin’s: their Admin role is taken away first, or the Owner removes it. Nobody can remove the Owner.',
      },
      {
        action: 'Block somebody’s account, and unblock it',
        key: 'people.block',
        short: 'Block accounts',
        can: granted('people.block'),
        note: 'A blocked person can still sign in, and meets a page saying the account is blocked and to speak to an Admin; nothing of theirs is removed, and unblocking puts everything back (0279). Not while the account is an Admin’s: their Admin role is taken away first, or the Owner does it. Nobody can block the Owner.',
      },
      {
        action: 'Link two people as family, write in family who have no account, and undo either',
        key: 'people.family',
        at: ['/families', '/volunteers'],
        short: 'Link families',
        can: granted('people.family'),
        note: 'The Owner’s, a Pastor’s and an Admin’s out of the box (0327). Husband and wife, or a child and their parents, for any two accounts, from the Families page or the Family button on a person’s card (0319). Nobody is asked to confirm and both are told. Somebody not on the app is written in by hand, with a date of birth and a child’s school and year, until they join (0320). It shows who is linked and who is written in with those details, never a family’s address. Families can still link themselves from their own profiles, and that is where somebody links their own: linking yourself here is refused unless you can already see everybody’s contact details.',
      },
    ],
  },
  {
    area: 'Service Planner buttons',
    pages: ['/service-planner'],
    capabilities: [
      {
        action: 'Press “Session started”',
        key: 'planner.start',
        short: 'Session started',
        can: granted('planner.start'),
        note: 'Each button on its own, without renaming, reordering or deleting the plan. Whoever may plan the running order or run the service has every button already. By name or through a team: Page by Page › Service Planner, or By person.',
      },
      {
        action: 'Press “Not started”',
        key: 'planner.hold',
        short: 'Not started',
        can: granted('planner.hold'),
      },
      {
        action: 'Add time to a session',
        key: 'planner.add_time',
        short: 'Add time to a session',
        can: granted('planner.add_time'),
      },
      {
        action: 'Skip a session, and put it back',
        key: 'planner.skip',
        short: 'Skip a session, and put it b',
        can: granted('planner.skip'),
      },
      {
        action: 'Name a substitute for a session',
        key: 'planner.substitute',
        short: 'Name a substitute for a sess',
        can: granted('planner.substitute'),
      },
      {
        action: 'Name a translator for a session',
        key: 'planner.translator',
        short: 'Name a translator for a sess',
        can: granted('planner.translator'),
      },
      {
        action: 'Add a session below another',
        key: 'planner.add_below',
        short: 'Add a session below another',
        can: granted('planner.add_below'),
      },
      {
        action: 'Remove a session',
        key: 'planner.remove',
        short: 'Remove a session',
        can: granted('planner.remove'),
      },
      {
        action: 'End the service, and reopen it',
        key: 'planner.end',
        short: 'End the service, and reopen ',
        can: granted('planner.end'),
      },
    ],
  },
  {
    area: 'Registrations',
    pages: ['/registrations', '/door'],
    capabilities: [
      {
        action: 'Run registrations: all of the parts below, at once',
        key: 'reg.manage',
        short: 'Run registrations (all of it)',
        can: granted('reg.manage'),
        note: 'Everything on both pages except deleting an event and verifying a payment. The Owner always may, and an Admin out of the box; nobody else until the church says so. The public pages — the event’s own page and each ticket — need no account at all.',
      },
      {
        action: 'View registrations: the events, who registered, and the Excel export',
        key: 'reg.view',
        short: 'View & export',
        can: granted('reg.view'),
        note: 'Opens the Registrations page to read and export. They can also add a note to a registration and mark a message dealt with, and change nothing else.',
      },
      {
        action: 'Make and edit events: details, dates, tickets, promo codes, invite links, the picture; publish and close',
        key: 'reg.edit',
        short: 'Make & edit events',
        can: granted('reg.edit'),
        note: 'Opens the Registrations page. Does not take payments, refund or cancel.',
      },
      {
        action: 'Approve payments: mark received, waive, or ask again when nothing matches',
        key: 'reg.approve',
        short: 'Approve payments',
        can: granted('reg.approve'),
        note: 'Sends the “your ticket is confirmed” email. Includes taking payments at the door.',
      },
      {
        action: 'Verify payments: say a payment has arrived in the bank or PayPal',
        key: 'reg.verify',
        short: 'Verify payments',
        can: granted('reg.verify'),
        note: 'Puts the “Verified payment” tag on a registration, for the office and Reception to go by. Its own right: “Run registrations” does not include it. The Owner always may, and a Pastor and an Admin out of the box. Opens the Registrations page.',
      },
      {
        action: 'Correct an email address, and send the email again',
        key: 'reg.email',
        short: 'Correct email addresses',
        can: granted('reg.email'),
        note: 'For a ticket that bounced or never arrived: put the right address on the registration and its email goes again. Opens the Registrations page to read, because the list has to be seen to be corrected. “Run registrations” includes it, and so does “Sort out problems at Reception”.',
      },
      {
        action: 'Refunds: see where to send one, and mark it refunded',
        key: 'reg.refund',
        short: 'Refunds',
        can: granted('reg.refund'),
        note: 'The only right that sees the bank details a cash payer sends for a refund.',
      },
      {
        action: 'Cancel registrations and events, and delete an event once nothing is owed',
        key: 'reg.cancel',
        short: 'Cancel & delete',
        can: granted('reg.cancel'),
        note: 'Cancelling an event emails everyone and marks the paid orders as owing a refund. Deleting is this right’s and the Owner’s alone.',
      },
      {
        action: 'Check people in at Reception: scan tickets, find people, undo a check-in',
        key: 'reg.door',
        short: 'Check people in',
        can: granted('reg.door'),
        note: 'Opens Reception and nothing else. Give it to the welcome team for the day, or to named people.',
      },
      {
        action: 'See Reception, read only: who is here, who has paid',
        key: 'reg.door_view',
        short: 'See Reception (read only)',
        can: granted('reg.door_view'),
        note: 'Opens Reception to look: the counts and the list, with nothing to press. A Pastor has it out of the box.',
      },
      {
        action: 'Take payments at the door, and check people in',
        key: 'reg.door_pay',
        short: 'Take payments at the door',
        can: granted('reg.door_pay'),
        note: 'For whoever holds the cash box.',
      },
      {
        action: 'Register walk-ins at Reception, and check them in',
        key: 'reg.walk_in',
        short: 'Register walk-ins',
        can: granted('reg.walk_in'),
        note: 'A walk-in that pays then and there also needs “Take payments at the door”.',
      },
      {
        action: 'Sort out problems at Reception: correct an email, add a note, apply a promo code, waive a payment or put it back to not paid, cancel a registration or put one back',
        key: 'reg.door_fix',
        short: 'Sort out problems',
        can: granted('reg.door_fix'),
        note: 'For whatever a door meets that is not a check-in, a payment or a walk-in. Opens Reception. Does not verify a payment, mark a refund as sent, take a promo code off, or touch the event: those stay the office’s.',
      },
    ],
  },
  {
    area: 'Clock in',
    pages: ['/clock-in'],
    capabilities: [
      {
        action: 'See the Clock In page and every clock-in',
        key: 'clockin.view',
        short: 'See clock-ins',
        can: granted('clockin.view'),
        note: 'Names, times and where each person was. The Owner always does, an Admin out of the box, and Overwatch unless Settings › Overwatch closes the page to it. Anybody else by name or through a team: Settings › Clock in, or By person.',
      },
      {
        action: 'Approve or refuse a request to be clocked in',
        key: 'clockin.approve',
        short: 'Approve clock-in requests',
        can: granted('clockin.approve'),
        note: 'When a phone could not be placed at church. Approvers are told of each request. A team: Settings › Clock in, for its Heads or for everybody on it.',
      },
    ],
  },
  {
    area: 'Prayer',
    pages: ['/prayer'],
    capabilities: [
      {
        action: 'Read private prayer requests, and who wrote an anonymous one',
        key: 'prayer.pastoral',
        short: 'Read private requests',
        can: granted('prayer.pastoral'),
        note: 'And take any request down, ask people to pray and run prayer lists. The Owner always may, and the Pastors and Admins out of the box. By name or through a team: Settings › Prayer, or By person.',
      },
      {
        action: 'Ask people to pray for a request',
        key: 'prayer.assign',
        short: 'Ask people to pray',
        can: granted('prayer.assign'),
        note: 'On any request they can see. The Pastors and Admins may out of the box.',
      },
      {
        action: 'Run prayer lists',
        key: 'prayer.lists',
        short: 'Run prayer lists',
        can: granted('prayer.lists'),
        note: 'A list is a set of requests seen by the people and teams on it, for chain prayer. The Pastors and Admins may out of the box.',
      },
    ],
  },
  {
    area: 'Stage Layout',
    pages: ['/stage'],
    capabilities: [
      {
        action: 'See a stage layout, its comments and its history',
        can: all({ head: 'yes', coordinator: 'yes', member: 'yes', newcomer: 'yes' }),
        note: 'Follows the Stage Layout page’s rule in Page by Page: everyone signed in, unless the church narrows it.',
      },
      {
        action: 'Put new blocks on the stage',
        key: 'stage.add',
        short: 'Add to the stage',
        can: granted('stage.add'),
        note: 'Each switch on its own. To a team: Settings › Stage Layout; to anybody: By person. Once a service has finished its layout is a record. Anybody who may edit can ask for a template; an Admin approves.',
      },
      {
        action: 'Move, resize, rename and recolour blocks; put a person on one; apply a template',
        key: 'stage.edit',
        short: 'Edit the stage',
        can: granted('stage.edit'),
      },
      {
        action: 'Take blocks off, and clear the whole stage',
        key: 'stage.delete',
        short: 'Delete from the stage',
        can: granted('stage.delete'),
      },
      {
        action: 'Write under the stage, and pin a note to a block',
        key: 'stage.comment',
        short: 'Comment on the stage',
        can: granted('stage.comment'),
      },
      {
        action: 'Keep a layout as a template without asking; rename or delete templates',
        key: 'stage.templates',
        short: 'Keep templates',
        can: granted('stage.templates'),
      },
    ],
  },
  {
    area: 'Newcomers',
    pages: ['/newcomers', '/newcomers-day', '/newcomers-list'],
    about:
      'People new to the church fill in a form on a phone handed to them, or on their own from the church’s QR code. The form reads nothing about anybody. What they said about photographs is kept with the words they were shown.',
    capabilities: [
      {
        action: 'Register newcomers: open the page and start the form on your phone',
        key: 'newcomers.register',
        short: 'Register newcomers',
        can: granted('newcomers.register'),
        note: 'The Owner always, and an Admin out of the box (0460). It opens the Register tab and nothing of who has registered: somebody with only this sees no tabs.',
      },
      {
        action: 'See the newcomers of a day: who registered on one day, and move between the days',
        key: 'newcomers.day',
        short: 'See the newcomers of a day',
        can: granted('newcomers.day'),
        note: 'The Owner always, and an Admin and a Pastor out of the box (0461, 0462). It opens the By day tab: everything each person gave but a prayer request, one day at a time, with nothing to search, export or change. Whoever sees or keeps the whole list has this tab too.',
      },
      {
        action: 'See the newcomers list, search it and export it',
        key: 'newcomers.view',
        short: 'See the newcomers list',
        can: granted('newcomers.view'),
        note: 'The Owner always, and an Admin out of the box. Everybody’s name, phone, email, what they said about photographs and any prayer request.',
      },
      {
        action: 'Keep the newcomers list: change, remove and import people, and set what the form says',
        key: 'newcomers.manage',
        short: 'Keep the newcomers list',
        can: granted('newcomers.manage'),
        note: 'The Owner always, and an Admin out of the box. Includes the welcome words, the consent wording and the QR code link. Whoever keeps the list can also read it and start the form.',
      },
    ],
  },
  {
    area: 'Church feedback',
    pages: ['/church-feedback'],
    about:
      'What people say about the church, with their name or without. Your own is always yours: you see where it stands and the reply, and can take it back while it is still New. Who sent an anonymous one is the Owner’s alone to see, and cannot be given to anybody.',
    capabilities: [
      {
        action: 'Send feedback about the church',
        key: 'voice.send',
        short: 'Send church feedback',
        can: granted('voice.send'),
        note: 'Everybody with an account, out of the box (0459). They choose whether to put their name to it. It opens the Church Feedback page.',
      },
      {
        action: 'Read everybody’s church feedback, mark where it stands and reply',
        key: 'voice.manage',
        short: 'Read church feedback',
        can: granted('voice.manage'),
        note: 'The Owner always, and an Admin out of the box. An anonymous one says Anonymous to everybody but the Owner. Only the Owner can delete one that has been answered.',
      },
    ],
  },
  {
    area: 'Feedback',
    pages: ['/feedback'],
    about:
      'Your own feedback is always yours: you see where it stands and the reply, and can take it back while it is still New. The two rows here are who may send any, and who reads everybody’s.',
    capabilities: [
      {
        action: 'Send feedback about the app',
        key: 'feedback.send',
        short: 'Send feedback',
        can: granted('feedback.send'),
        note: 'A bug, an idea, an improvement, something confusing, praise. Anybody on a team out of the box. It opens the Feedback page; whoever reads the feedback is told.',
      },
      {
        action: 'Read everybody’s feedback, mark where it stands and reply',
        key: 'feedback.manage',
        short: 'Read feedback',
        can: granted('feedback.manage'),
        note: 'The Owner always, and an Admin out of the box. Anybody else sees only their own. The sender is told when the status or the reply changes.',
      },
      {
        action: 'Choose how long settled feedback is kept',
        key: 'settings.feedback',
        short: 'Feedback settings',
        can: granted('settings.feedback'),
        note: 'The Feedback room in Settings. Every Admin out of the box.',
      },
    ],
  },
  {
    area: 'Settings & the keys',
    pages: ['app'],
    about:
      'Who may open each room of Settings and change what is in it, who may change this grid, and who gives out roles. Every one is the church’s to set — a role’s cell here, or a team or a person by name. The Owner always may, whatever these say: that is how a wrong setting, this page included, gets put right. Only handing over ownership is not here — it is the Owner’s to give, and the person receiving it has to accept.',
    capabilities: [
      {
        action: 'Change who can do what — Access & Privileges',
        key: 'app.permissions',
        short: 'Permissions',
        can: granted('app.permissions'),
        note: 'Every Admin out of the box. Whoever holds this can give themselves anything else here, so give it as you would the keys.',
      },
      {
        action: 'See each page’s access and settings at the foot of the page',
        key: 'app.page_controls',
        short: 'Controls on each page',
        can: granted('app.page_controls'),
        note: 'The Owner alone until they give it, an Admin included (0457). It only shows the card: changing who may do what still takes Access & Privileges, and changing a setting still takes Page by Page.',
      },
      {
        action: 'Email an export to any address',
        key: 'app.email_exports',
        short: 'Email exports',
        can: granted('app.email_exports'),
        note: 'Every Admin out of the box, and the Owner always (0458). For the exports they can already make: it opens none of them. Ten addresses at a time, 30 emails a day, 10 MB a file.',
      },
      {
        action: 'Make somebody an Admin',
        key: 'people.admins',
        short: 'Make Admins',
        can: granted('people.admins'),
        note: 'From Volunteers. Every Admin out of the box.',
      },
      {
        action: 'Take Admin away from somebody else',
        key: 'people.unadmin',
        short: 'Remove Admins',
        can: granted('people.unadmin'),
        note: 'Every Admin out of the box. Set to No for Admins, only the Owner can. Once it is taken away, the account can be removed or blocked like anybody’s. Anybody can always give up their own; the Owner’s cannot be taken at all.',
      },
      {
        action: 'Make somebody a Head, an Assisting Head, Overwatch or a Pastor — or take it away',
        key: 'people.roles',
        short: 'Give roles',
        can: granted('people.roles'),
        note: 'From Volunteers and a team’s own page. Every Admin out of the box.',
      },
      {
        action: 'Change each page’s settings — Page by Page',
        key: 'settings.pages',
        short: 'Page settings',
        can: granted('settings.pages'),
        note: 'Every page’s clocks, what it keeps and what it shows, and who is given the Service Planner’s buttons. Who may open a page, and who may do anything else on it, are this grid’s and need the first row as well.',
      },
      {
        action: 'Change the church’s time zone and the bell — General',
        key: 'settings.general',
        short: 'General settings',
        can: granted('settings.general'),
      },
      {
        action: 'Arrange the menu — its groups, their names, and the order of pages',
        key: 'settings.menu',
        short: 'Menu',
        can: granted('settings.menu'),
        note: 'In Settings › Menu, for everybody at once. It only moves pages; who can open each one is unchanged.',
      },
      {
        action: 'Choose which pages Overwatch sees — Overwatch',
        key: 'settings.overwatch',
        short: 'Overwatch settings',
        can: granted('settings.overwatch'),
        note: 'What Overwatch may post or raise is chosen there too, without the first row.',
      },
      {
        action: 'Set up the stage’s areas and when layouts clear — Stage Layout',
        key: 'settings.stage',
        short: 'Stage settings',
        can: granted('settings.stage'),
        note: 'Which teams may draw is chosen there too, without the first row.',
      },
      {
        action: 'Set where church is and how clocking in works — Clock in',
        key: 'settings.clockin',
        short: 'Clock-in settings',
        can: granted('settings.clockin'),
        note: 'Which people and teams see the clock-ins, and which approve a request, are chosen there too, without the first row.',
      },
      {
        action: 'Choose who reads private prayer requests, asks people to pray and runs prayer lists — Prayer',
        key: 'settings.prayer',
        short: 'Prayer settings',
        can: granted('settings.prayer'),
        note: 'By name or by team, without the first row. Whoever holds this can add themselves, so give it as you would the requests. How long requests are kept is in Page by Page.',
      },
      {
        action: 'Change the app’s logo — App Logo',
        key: 'settings.logo',
        short: 'App logo',
        can: granted('settings.logo'),
        note: 'Every Admin out of the box.',
      },
      {
        action: 'Write notices for the whole app, and close it for maintenance — App Notices',
        key: 'settings.notices',
        short: 'App notices',
        can: granted('settings.notices'),
        note: 'Every Admin out of the box. Whoever holds it can always get in while the app is closed, to end the closure.',
      },
      {
        action: 'Use the app while it is closed for maintenance',
        key: 'app.open_when_closed',
        short: 'Open when closed',
        can: granted('app.open_when_closed'),
        note: 'Everybody else sees a page that says the app is closed and when it opens. The Owner is never shut out.',
      },
      {
        action: 'See what has gone wrong in the app, and be told — App Health',
        key: 'settings.health',
        short: 'App health',
        can: granted('settings.health'),
        note: 'Every Admin out of the box. Whoever holds it gets one line in the bell on a day something new has failed.',
      },
      {
        action: 'Set the Video tutorial link — Video Tutorial',
        key: 'settings.video',
        short: 'Video link',
        can: granted('settings.video'),
        note: 'Every Admin out of the box.',
      },
      {
        action: 'Erase the app’s data — Erase Data',
        key: 'settings.erase',
        short: 'Erase data',
        can: granted('settings.erase'),
        note: 'Every Admin out of the box, and it cannot be undone. It never removes the Owner’s own account, whoever presses it.',
      },
      {
        action: 'Hand over ownership',
        can: all({ admin: 'no' }),
        note: 'The Owner alone, and the person receiving it has to accept. Not a choice: it is the Owner’s own to give.',
      },
    ],
  },
]

/** The page standing each column is, for the purpose of opening pages. */
const COLUMN_STANDING: Record<Exclude<RoleKey, 'overwatch'>, Standing> = {
  owner: 'admin',
  admin: 'admin',
  // A Pastor opens what a Church Member does, and Prayer Requests always.
  pastor: 'church',
  head: 'lead',
  assistant: 'lead',
  coordinator: 'member',
  member: 'member',
  newcomer: 'church',
}

/**
 * The grid as this church has set it: every row tied to a page reads
 * "yes" for a standing the page is now open to, and "no" for one it is
 * closed to. A narrower answer that still holds ("own", "team") is kept,
 * because opening the page does not widen it. Overwatch opens what
 * Settings › Overwatch leaves open (`overwatchPages`), and whatever is
 * open to everyone signed in.
 */
export function withPageAccess(
  access: PageAccess,
  issuesScope?: string,
  overwatchPages: Record<string, boolean> = {},
): PermissionArea[] {
  return PERMISSIONS.map((area) => ({
    ...area,
    capabilities: area.capabilities.map((c) => {
      if (!c.page) return c
      const page = c.page
      const level = levelOf(page, access, issuesScope)
      const opens = (role: RoleKey) =>
        role === 'overwatch'
          ? level === 'everyone' || overwatchOpens(page, overwatchPages)
          : standingMayOpen(COLUMN_STANDING[role], level) || (role === 'pastor' && page === '/prayer')
      const can = Object.fromEntries(
        (Object.keys(c.can) as RoleKey[]).map((role) => {
          const open = opens(role)
          const was = c.can[role]
          return [role, !open ? 'no' : was === 'no' ? 'yes' : was]
        }),
      ) as Record<RoleKey, Allowed>
      return { ...c, can }
    }),
  }))
}

/**
 * The grid as this church has set it: every row the church sets reads
 * what it chose rather than the app's default.
 */
export function withGrants(areas: PermissionArea[], overrides: Overrides): PermissionArea[] {
  return areas.map((area) => ({
    ...area,
    capabilities: area.capabilities.map((c) => (c.key ? { ...c, can: granted(c.key, overrides) } : c)),
  }))
}

/** An area the church can set, rather than one still waiting for its release. */
export function isLiveArea(area: PermissionArea): boolean {
  return area.capabilities.some((c) => isEditable(c))
}

/** A row with at least one cell the church can change. */
export function isEditable(c: Capability): boolean {
  const key = c.key
  return !!key && GRID_ROLES.some((role) => !isFixed(key, role))
}
