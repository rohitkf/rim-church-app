import { DEFAULT_SETTINGS, WEEKDAY_NAMES, type AppSettings } from './appSettings'
import { CELEBRATION_WEEKS_MAX, DASHBOARD_PANELS, DISPLAY_DEFAULTS, SESSIONS_COLOURS, SESSIONS_PARTS, readDisplay, type Display, type SessionsColour } from './display'
import { NAV_ITEMS } from './navItems'

/**
 * Every plain setting the church can change, written down once.
 *
 * Each entry says what it is called, what it does in a line and in full,
 * which pages move when it moves, and how to read and write it on the
 * settings row. Page by Page draws its rows from here, showing each page
 * the settings that are its own, and so does Stage layout — so a setting
 * cannot be worded one way in one room and another in the next, or be in
 * one and missing from the other.
 *
 * A setting with controls of its own (the rota's tags, the Giving links,
 * which teams may draw the stage) is not here: those rooms are linked to
 * from the page, not redrawn on it.
 */

/** A working copy of some of the settings row — a room's own columns. */
export type Draft = Partial<AppSettings>
export type Patch = Partial<AppSettings>

/**
 * A page a setting moves: a route (`/rota`), or one of the places that is
 * not a page in the menu — the bell, Send an alert, the app itself, or
 * every page that lists services.
 */
export type PageRef = string

/** Settings › General: set once for the whole church (the time zone, the bell). */
export const GENERAL_ROOM = '/settings/general'
/** Settings › Feedback: the Owner's own mailbox. */
export const FEEDBACK_ROOM = '/settings/feedback'
export const BELL = 'bell'
export const ALERTS = 'alerts'
export const APP = 'app'
export const SERVICE_PAGES_REF = 'service-pages'

/** The pages that list services under Today, Next, Upcoming and Finished. */
export const SERVICE_PAGES = ['/service-planner', '/availability', '/rota', '/checklists', '/set-lists', '/debriefs']

const SPECIAL_NAMES: Record<string, string> = {
  [BELL]: 'Notifications',
  [ALERTS]: 'Send an Alert',
  [APP]: 'The app itself',
  [SERVICE_PAGES_REF]: 'Services',
}

/** A page's name as the menu says it. */
export function pageName(ref: PageRef): string {
  if (SPECIAL_NAMES[ref]) return SPECIAL_NAMES[ref]
  return NAV_ITEMS.find((i) => i.to === ref)?.label ?? ref
}

/**
 * Whether a setting that names `ref` is one of this page's. Each setting
 * has one home (the Settings redesign, November 2026): the ones every
 * service page shares live in "Services" and nowhere else, and each
 * service page points there (lib/pageSettings PAGE_ROOMS) rather than
 * drawing the same control again.
 */
export function affectsPage(ref: PageRef, page: string): boolean {
  return ref === page
}

interface Base {
  id: string
  label: string
  /** One line, always on show. */
  summary: string
  /** The whole story, for whoever opens "How this works". */
  help: string
  affects: PageRef[]
  /**
   * The Settings room that holds it, when that is not Page by Page: the
   * church's own (General) and the Owner's (Feedback). `affects` still says
   * which page it moves; the page points to the room instead of drawing it.
   */
  room?: string
  /** The columns this entry reads and writes — one, or `display`. */
  keys: readonly (keyof AppSettings)[]
  /** Shown only while this holds: the hour under a day that is not Never. */
  when?: (d: Draft) => boolean
}

interface Dial extends Base {
  kind: 'dial'
  unit: 'minutes' | 'hours' | 'days' | 'weeks' | 'seconds' | 'notifications' | 'entries' | 'metres' | 'pence' | 'miles' | 'links'
  /** What 0 reads as, when 0 means something of its own ("Today only"). */
  zeroText?: string
  min: number
  max: number
  /** Where the ruler stops, when the real ceiling is absurd to drag to. */
  dialMax?: number
  dialStep?: number
  majorEvery?: number
  get: (d: Draft) => number
  put: (d: Draft, value: number) => Patch
  fallback: number
}

/** A number of days, or null for "keep for ever". */
interface Forever extends Base {
  kind: 'forever'
  get: (d: Draft) => number | null
  put: (d: Draft, value: number | null) => Patch
  fallback: number | null
}

interface Toggle extends Base {
  kind: 'switch'
  /** A bare row — label, hint and switch — for a list of several alike. */
  compact?: boolean
  /** What the switch itself is called, when not the row's label. */
  controlLabel?: string
  get: (d: Draft) => boolean
  put: (d: Draft, value: boolean) => Patch
  fallback: boolean
}

interface Choice extends Base {
  kind: 'choice'
  /** `swatch` is a choice of colour, drawn as the colours themselves: each option's value names the colour. */
  style: 'select' | 'segmented' | 'swatch'
  options: { value: string; label: string }[]
  ariaLabel: string
  get: (d: Draft) => string
  put: (d: Draft, value: string) => Patch
  fallback: string
  /** The default as a person would say it, when not the option's own label. */
  fallbackText?: string
}

interface Time extends Base {
  kind: 'time'
  ariaLabel: string
  /** "HH:MM". */
  get: (d: Draft) => string
  put: (d: Draft, value: string) => Patch
  fallback: string
}

interface Timezone extends Base {
  kind: 'timezone'
  get: (d: Draft) => string
  put: (d: Draft, value: string) => Patch
  fallback: string
}

export type SettingEntry = Dial | Forever | Toggle | Choice | Time | Timezone

/** A setting that is one column: read it, or the default while it is not loaded. */
const column = <K extends keyof AppSettings>(key: K) => ({
  id: key,
  keys: [key] as const,
  get: (d: Draft): AppSettings[K] => (d[key] !== undefined ? (d[key] as AppSettings[K]) : DEFAULT_SETTINGS[key]),
  put: (_d: Draft, value: AppSettings[K]): Patch => ({ [key]: value }),
  fallback: DEFAULT_SETTINGS[key],
})

/** A setting kept inside the `display` object (lib/display). */
const display = <T,>(id: string, read: (display: Display) => T, write: (display: Display, value: T) => Display, fallback: T) => ({
  id,
  keys: ['display'] as const,
  get: (d: Draft): T => read(readDisplay(d.display)),
  put: (d: Draft, value: T): Patch => ({ display: write(readDisplay(d.display), value) }),
  fallback,
})

const weekdayOptions = WEEKDAY_NAMES.map((name, dow) => ({ value: String(dow), label: name }))
const neverOrWeekday = [{ value: 'never', label: 'Never' }, ...weekdayOptions]
const hourOptions = Array.from({ length: 24 }, (_, h) => ({ value: String(h), label: `${String(h).padStart(2, '0')}:00` }))

/** A day of the week, or Never, kept as a nullable number. */
const weekday = <K extends 'board_clear_dow' | 'alert_clear_dow' | 'stage_clear_dow' | 'call_time_notice_dow'>(key: K) => {
  const c = column(key)
  return {
    id: c.id,
    keys: c.keys,
    get: (d: Draft) => {
      const v = c.get(d) as number | null
      return v === null ? 'never' : String(v)
    },
    put: (_d: Draft, v: string): Patch => ({ [key]: v === 'never' ? null : Number(v) }),
    fallback: c.fallback === null ? 'never' : String(c.fallback),
    fallbackText: c.fallback === null ? 'Never' : WEEKDAY_NAMES[c.fallback as number],
  }
}

const wideDays = { min: 1, max: 365, majorEvery: 7 }

export const SETTINGS_CATALOG: SettingEntry[] = [
  /* ---- Planning ahead ---- */
  {
    ...column('rota_window_days'),
    kind: 'dial',
    label: 'Days ahead',
    summary: 'How far ahead the rota, availability and checklists list services.',
    help: 'Every service dated within this many days of today is listed — not the next few services, which on a busy Sunday would be spent on one day and hide the week after. Two rules ride along and cannot be turned off: if nothing falls inside the window the nearest day that has a service is shown instead, so the page is never blank; and a service that has finished stops holding the window open, so the moment today’s service ends, next Sunday’s is already there.',
    affects: [SERVICE_PAGES_REF],
    min: 1,
    max: 120,
    dialMax: 60,
    majorEvery: 7,
    unit: 'days',
  },
  {
    ...column('planner_upcoming_days'),
    kind: 'dial',
    label: 'Upcoming services shown for',
    summary: 'How far ahead the Service Planner lists services.',
    help: 'The Upcoming list shows every service dated within this many days of today. Today’s services and the next service day always show, however far away; the calendar above still shows every month, so a service planned further ahead is a tap away there.',
    affects: ['/service-planner'],
    min: 1,
    max: 365,
    dialMax: 120,
    majorEvery: 7,
    unit: 'days',
  },
  {
    ...weekday('call_time_notice_dow'),
    kind: 'choice',
    style: 'select',
    label: 'Call times are sent to each team every',
    summary: 'A push to everybody on a team saying when they are due in.',
    help: 'On this day, at the time below, everybody on a team — its roster, its Head and Assisting Heads — gets one message per service day in the week ahead naming each of their teams and when it is called: "Call times for Sunday 1 November: Worship 08:00, Media 07:00." A call time set or changed for a day still to come goes to that team at once, whatever this says.',
    affects: ['/rota'],
    ariaLabel: 'Day the call times are sent',
    options: [...weekdayOptions, { value: 'never', label: 'Never' }],
  },
  {
    ...column('call_time_notice_time'),
    kind: 'time',
    label: 'Call times are sent at',
    summary: 'On the day above, in the church’s own time.',
    help: 'The week’s call times go out at this time on the day above, in the church’s time zone. They go once a week, even if this is changed after they have gone.',
    affects: ['/rota'],
    ariaLabel: 'Time the call times are sent',
    get: (d) => column('call_time_notice_time').get(d).slice(0, 5),
    put: (_d, v) => ({ call_time_notice_time: `${v}:00` }),
    fallback: DEFAULT_SETTINGS.call_time_notice_time.slice(0, 5),
  },
  {
    ...column('always_show_my_services'),
    kind: 'switch',
    label: 'Always show a service somebody is rostered on',
    summary: 'Even if it is further out than the days ahead.',
    help: 'A safety net over the window above: if somebody is assigned to a service further out than the window, that service is added to their rota anyway, in date order. Nobody else’s page changes. Turn this off and a volunteer can be given a role on a service they cannot see, and will not know to tell you.',
    affects: ['/rota'],
  },

  /* ---- On the day ---- */
  {
    ...column('lead_in_minutes'),
    kind: 'dial',
    label: 'Doors open before',
    summary: 'A service reads as “on now” this long before it starts.',
    help: 'A service starts wearing the “on now” badge this long before its first session, so the rota highlights the right service while teams are setting up. Both ends are read from the running order, so a service with no running order planned is never “on now”.',
    affects: [SERVICE_PAGES_REF],
    min: 0,
    max: 240,
    unit: 'minutes',
  },
  {
    ...column('run_out_minutes'),
    kind: 'dial',
    label: 'Still on after',
    summary: 'And it keeps reading as “on now” this long after it ends.',
    help: 'It keeps the badge this long after the last session ends, so it does not blink out mid-handshake. Set it to 0 for the badge to go the second the service does.',
    affects: [SERVICE_PAGES_REF],
    min: 0,
    max: 240,
    unit: 'minutes',
  },

  /* ---- After the service ---- */
  {
    ...column('edit_grace_minutes'),
    kind: 'dial',
    label: 'Editing stays open for',
    summary: 'How long a finished service can still be corrected.',
    help: 'How long after a service ends its record stays open for correction. The clock starts when End service was pressed, or, if nobody pressed it, at the planned end of the last session. When it runs out the database itself starts refusing changes to the running order, the ticks and sign-offs of the checklists before and during the service, availability answers, and rota assignments for that service — so this is a real lock, not a hidden button. An hour is “walk off the stage and fix what you noticed”; a day suits a team that does its paperwork on Monday.',
    affects: [SERVICE_PAGES_REF],
    min: 0,
    max: 10080,
    // A week in minutes is a real ceiling and a ridiculous drag, so the
    // ruler covers the day that anybody actually picks from and typing
    // covers the rest.
    dialMax: 1440,
    dialStep: 15,
    majorEvery: 4,
    unit: 'minutes',
  },
  {
    ...column('after_service_checklist_opens_minutes'),
    kind: 'dial',
    label: 'After-the-service checklist opens',
    summary: 'Before the service ends — not before anything can be packed away.',
    help: 'The “After the service” half of every checklist can only be ticked from this long before the service ends. Until then its boxes are locked and the page counts down to when they open. The end is when End service was pressed, or, if nobody pressed it, the planned end of the last session — so pressing End service early opens it at once. A service with no running order and nobody pressing End service has no end to count back from, so the half stays shut. The database enforces it, Admins included.',
    affects: ['/checklists'],
    min: 0,
    max: 240,
    dialMax: 120,
    dialStep: 5,
    majorEvery: 3,
    unit: 'minutes',
  },
  {
    ...column('after_service_checklist_until_approved'),
    kind: 'switch',
    label: 'After-the-service checklist waits for its final approval',
    summary: 'It stays open after the service until every line is signed off.',
    help: 'On, each person’s “After the service” list stays open however long ago the service ended, and closes by itself once every line on it has its third box, the sign-off. Whoever may take a sign-off back still can, and that opens it again. The service stays on the Checklists page, under Finished services, until it is deleted, for a month at most. Off, the list closes after the time set below, signed off or not. The database enforces it.',
    affects: ['/checklists'],
  },
  {
    ...column('after_service_checklist_minutes'),
    kind: 'dial',
    label: 'After-the-service checklist stays open for',
    summary: 'Time to pack away and lock up, then the list closes.',
    help: 'The “After the service” half of every checklist is work done once the service is over — packing away, locking up — so it stays open this long after the service ends, then closes. While the switch above is on, this is only for a list with nothing on it that has to be signed off. The clock starts when End service was pressed, or, if nobody pressed it, at the planned end of the last session. The halves before and during the service close when editing does: see “Editing stays open for”. The database enforces it, so it is a real lock.',
    affects: ['/checklists'],
    min: 0,
    max: 1440,
    dialMax: 360,
    dialStep: 15,
    majorEvery: 4,
    unit: 'minutes',
  },
  {
    ...column('debrief_open_minutes_after'),
    kind: 'dial',
    label: 'Teams can write their debrief for',
    summary: 'While the morning is still fresh. Heads and Admins can write any time.',
    help: 'How long after a service ends anybody on a team can add to their own team’s debrief. The clock starts when End service was pressed, or, if nobody pressed it, at the planned end of the last session. Before the service ends and after this runs out, only the team’s Head or Assisting Head, and Admins, can write in it. The database enforces it.',
    affects: ['/debriefs'],
    min: 0,
    max: 10080,
    dialMax: 1440,
    dialStep: 30,
    majorEvery: 4,
    unit: 'minutes',
  },

  /* ---- Issues ---- */
  {
    ...column('issues_raise_scope'),
    kind: 'choice',
    style: 'select',
    label: 'Who can raise one',
    summary: 'Anybody on a team can always see them.',
    help: '“Everyone signed in” lets Church Members raise one too, and see the page. The team an issue is for marks it done. The database enforces the choice, so it is a real rule.',
    affects: ['/issues'],
    ariaLabel: 'Who can raise an issue',
    options: [
      { value: 'team', label: 'Anyone on a team' },
      { value: 'everyone', label: 'Everyone signed in' },
      { value: 'leads', label: 'Heads and Admins only' },
    ],
    put: (_d, v) => ({ issues_raise_scope: v as AppSettings['issues_raise_scope'] }),
  },
  {
    ...column('issue_open_minutes_before'),
    kind: 'dial',
    label: 'Raising opens before the service',
    summary: 'While teams are setting up and finding what is broken.',
    help: 'How long before a service’s first session starts people can begin raising issues for it. The database refuses an issue raised earlier. Heads, Assisting Heads and Admins can raise one at any time.',
    affects: ['/issues'],
    min: 0,
    max: 720,
    dialMax: 240,
    dialStep: 15,
    majorEvery: 4,
    unit: 'minutes',
  },
  {
    ...column('issue_close_minutes_after'),
    kind: 'dial',
    label: 'Raising closes after the service',
    summary: 'After this, new issues for that service are refused.',
    help: 'How long after a service ends people can still raise an issue for it. The clock starts when End service was pressed, or, if nobody pressed it, at the planned end of the last session. After that the database refuses new issues for that service; the ones already raised stay.',
    affects: ['/issues'],
    min: 0,
    max: 1440,
    dialMax: 360,
    dialStep: 15,
    majorEvery: 4,
    unit: 'minutes',
  },

  /* ---- Availability: when an answer is due, and on whose clock ---- */
  {
    // Which of the two ways the deadline is said (0309). One or the other:
    // the control under it is the one that belongs to the choice made.
    ...column('availability_closes_mode'),
    // A choice hands back a string; only the two it offers can come.
    put: (_d, v) => ({ availability_closes_mode: v === 'hours' ? 'hours' : 'clock' }),
    kind: 'choice',
    style: 'segmented',
    label: 'Answers close',
    summary: 'At a time the night before, or a number of hours before the service begins.',
    help: 'The deadline for saying whether you can serve. “The night before” is one time for every service, on its eve: Sunday’s answers are due on Saturday night, whenever on Sunday the service is. “Hours before the service” counts back from when each service begins — its first session — so an evening service closes later than a morning one, and the deadline can be two hours ahead or two days. Either way, after it only an Admin or the team’s head can change an answer, and the database refuses anybody else.',
    affects: ['/availability'],
    ariaLabel: 'How the deadline for answers is set',
    options: [
      { value: 'clock', label: 'The night before' },
      { value: 'hours', label: 'Hours before the service' },
    ],
    fallbackText: 'The night before',
  },
  {
    ...column('availability_closes_time'),
    kind: 'time',
    label: 'Closes the night before, at',
    summary: 'Sunday’s answers are due on Saturday night.',
    help: 'Answers for a Sunday service are due the Saturday night; a Saturday service closes on the Friday. After this only an Admin or the team’s head can change an answer — and if somebody marks themselves unavailable before it, the role they were on goes back to unassigned and both heads are told.',
    affects: ['/availability'],
    ariaLabel: 'Time availability closes',
    get: (d) => column('availability_closes_time').get(d).slice(0, 5),
    put: (_d, v) => ({ availability_closes_time: `${v}:00` }),
    fallback: DEFAULT_SETTINGS.availability_closes_time.slice(0, 5),
    when: (d) => column('availability_closes_mode').get(d) !== 'hours',
  },
  {
    ...column('availability_closes_hours'),
    kind: 'dial',
    unit: 'hours',
    label: 'Closes this long before the service begins',
    summary: 'Counted back from the start of the service’s first session.',
    help: 'A service begins when its first session does, so moving that time on the Service Planner moves the deadline with it. A service with no running order yet has no beginning to count from: until it has one, its answers close the night before, at the time kept for that. After the deadline only an Admin or the team’s head can change an answer — and if somebody marks themselves unavailable before it, the role they were on goes back to unassigned and both heads are told.',
    affects: ['/availability'],
    // 0 is a deadline too: answers are taken until the service begins.
    zeroText: 'When it begins',
    min: 0,
    max: 168,
    dialMax: 72,
    majorEvery: 12,
    when: (d) => column('availability_closes_mode').get(d) === 'hours',
  },
  {
    ...column('availability_reminder_hours'),
    kind: 'dial',
    unit: 'hours',
    label: 'Remind whoever has not answered',
    summary: 'This long before answers close, for every service.',
    help: 'Everybody on a team’s roster who has not said whether they can serve gets one message, this long before answers close for that service, saying which team is waiting and when answers close. It follows the deadline, however that is set and whatever day the service is on. Nobody is woken: a reminder that would fall between 21:00 and 08:00 goes at 20:00 the evening before. Each person is reminded once for a service. Never turns it off; a Head can still remind people by hand from the tracker.',
    affects: ['/availability'],
    zeroText: 'Never',
    min: 0,
    max: 168,
    dialMax: 72,
    majorEvery: 12,
  },
  {
    ...column('availability_closed_notice'),
    kind: 'switch',
    label: 'Tell the heads when answers close',
    summary: 'How their team answered, and who did not.',
    help: 'When answers close for a service, each team’s Head and Assisting Heads get one message: how many said yes, maybe and no, and the names of whoever never answered. A Head of several teams gets one message with a line for each. If answers close in the night it waits until 08:00. Off, nobody is told and the tracker on Availability is where to look.',
    affects: ['/availability'],
  },
  {
    ...column('timezone'),
    kind: 'timezone',
    label: 'The church’s time zone',
    summary: 'Every deadline and call time is on this clock. Summer time looks after itself.',
    help: 'An IANA name, like Europe/London. The availability deadline, the week’s call times and the nightly clear-outs all read it. The database refuses one it has never heard of rather than storing a typo that would break the deadline.',
    affects: ['/availability'],
    room: GENERAL_ROOM,
  },

  /* ---- The Dashboard ---- */
  {
    ...display(
      'display.dashboard.serviceDays',
      (v) => String(v.dashboard.serviceDays),
      (v, n) => ({ ...v, dashboard: { ...v.dashboard, serviceDays: Number(n) } }),
      String(DISPLAY_DEFAULTS.dashboard.serviceDays),
    ),
    kind: 'choice',
    style: 'segmented',
    label: 'Service days to list',
    summary: 'The next one, or the next few.',
    help: 'The Dashboard lists every service on the next service day. Set it higher to list the following service days too, each with its own countdown.',
    affects: ['/'],
    ariaLabel: 'Service days to list',
    options: ['1', '2', '3', '4'].map((n) => ({ value: n, label: n })),
  },
  {
    ...display<string>(
      'display.dashboard.openNext',
      (v) => v.dashboard.openNext,
      (v, next) => ({ ...v, dashboard: { ...v.dashboard, openNext: next as Display['dashboard']['openNext'] } }),
      DISPLAY_DEFAULTS.dashboard.openNext,
    ),
    kind: 'choice',
    style: 'segmented',
    label: 'The next service’s card',
    summary: 'Opened up, or folded to one line.',
    help: '“On the day” opens it on the morning itself and keeps it folded to its countdown before then. “Open” always shows the readiness, teams and activity; “Folded” always waits to be tapped.',
    affects: ['/'],
    ariaLabel: 'The next service’s card',
    options: [
      { value: 'auto', label: 'On the day' },
      { value: 'always', label: 'Open' },
      { value: 'never', label: 'Folded' },
    ],
  },
  ...DASHBOARD_PANELS.map(
    (panel): SettingEntry => ({
      ...display(
        `display.dashboard.show.${panel.key}`,
        (v) => v.dashboard.show[panel.key],
        (v, on) => ({ ...v, dashboard: { ...v.dashboard, show: { ...v.dashboard.show, [panel.key]: on } } }),
        true,
      ),
      kind: 'switch',
      compact: true,
      label: panel.label,
      controlLabel: `Show ${panel.label}`,
      summary: panel.hint,
      help: 'On the Dashboard. Off only hides the panel; the page it summarises is unchanged.',
      affects: ['/'],
    }),
  ),
  ...(
    [
      ['during', 'Count “During the service”'],
      ['after', 'Count “After the service”'],
    ] as const
  ).map(
    ([part, label]): SettingEntry => ({
      ...display(
        `display.dashboard.counts.${part}`,
        (v) => v.dashboard.counts[part],
        (v, on) => ({ ...v, dashboard: { ...v.dashboard, counts: { ...v.dashboard.counts, [part]: on } } }),
        DISPLAY_DEFAULTS.dashboard.counts[part],
      ),
      kind: 'switch',
      label,
      summary: 'In the Dashboard’s checklist percentages, beside “Before the service”.',
      help: 'The readiness ring, each team’s bar and the On track or Behind label on the Dashboard always count the “Before the service” part of every checklist. On, this part is counted in them as well. It changes the numbers on the Dashboard only: the Checklists page, its reminders and who may tick what stay as they are.',
      affects: ['/'],
    }),
  ),

  /* ---- "Your sessions", first on a Dashboard ---- */
  {
    ...display<string>(
      'display.sessions.colour',
      (v) => v.sessions.colour,
      (v, colour) => ({ ...v, sessions: { ...v.sessions, colour: colour as SessionsColour } }),
      DISPLAY_DEFAULTS.sessions.colour,
    ),
    kind: 'choice',
    style: 'swatch',
    label: 'Colour of “Your sessions”',
    summary: 'The colour behind the card that tells somebody which sessions they are on.',
    help: 'Somebody put on a session sees “Your sessions” first on their Dashboard, service by service. This is the colour behind that card and behind each service’s heading in it, for everybody. Plain is no colour at all. It changes nothing about who sees the card or what it says.',
    affects: ['/'],
    ariaLabel: 'Colour of the Your sessions card',
    options: SESSIONS_COLOURS.map((c) => ({ value: c.value, label: c.label })),
  },
  ...SESSIONS_PARTS.map(
    (part): SettingEntry => ({
      ...display(
        `display.sessions.show.${part.key}`,
        (v) => v.sessions.show[part.key],
        (v, on) => ({ ...v, sessions: { ...v.sessions, show: { ...v.sessions.show, [part.key]: on } } }),
        true,
      ),
      kind: 'switch',
      compact: true,
      label: part.label,
      controlLabel: `Show ${part.label.toLowerCase()} on Your sessions`,
      summary: part.hint,
      help: 'On each session in “Your sessions”, first on the Dashboard of whoever is on it. Off only leaves it off the card; the running order still has it.',
      affects: ['/'],
    }),
  ),

  /* ---- Each person's own call times on the Dashboard ---- */
  {
    ...display(
      'display.callTimes.show',
      (v) => v.callTimes.show,
      (v, on) => ({ ...v, callTimes: { ...v.callTimes, show: on } }),
      DISPLAY_DEFAULTS.callTimes.show,
    ),
    kind: 'switch',
    label: 'Your call time',
    controlLabel: 'Show each person their call time on the Dashboard',
    summary: 'When each person is due in, for the teams they are on.',
    help: 'A card near the top of the Dashboard with the time the person is called for: today’s, if there is a service today, otherwise the next service day’s — never the ones after. Once today’s last service has ended, the next service day’s takes its place. Teams called at the same time share one line. It is not there at all for somebody on no team, or when nothing is coming up. Every team’s call time is on the Team Rota, whatever this says.',
    affects: ['/'],
  },
  {
    ...display(
      'display.callTimes.days',
      (v) => v.callTimes.days,
      (v, n) => ({ ...v, callTimes: { ...v.callTimes, days: n } }),
      DISPLAY_DEFAULTS.callTimes.days,
    ),
    kind: 'dial',
    label: 'Appears',
    summary: 'Before the service day. 0 is on the day only.',
    help: 'The card shows the next service day’s call time from this many days before it. At 7 a Sunday’s call time is there from the Monday; at 1 it appears the day before; at 0 only on the morning itself. Only the next service day is ever shown, however far this looks.',
    affects: ['/'],
    min: 0,
    max: 30,
    dialMax: 14,
    majorEvery: 7,
    unit: 'days',
    zeroText: 'On the day only',
    when: (d) => readDisplay(d.display).callTimes.show,
  },
  {
    ...display(
      'display.callTimes.stayMinutes',
      (v) => v.callTimes.stayMinutes,
      (v, n) => ({ ...v, callTimes: { ...v.callTimes, stayMinutes: n } }),
      DISPLAY_DEFAULTS.callTimes.stayMinutes,
    ),
    kind: 'dial',
    label: 'Goes away',
    summary: 'After the call time. 0 is at the call time itself.',
    help: 'The call time leaves the card this many minutes after it has passed, and the card goes with it; the next service day’s appears when “The next one appears” below says. At 0 it is gone the moment the team is due; set it higher to keep it in front of somebody who is running late.',
    affects: ['/'],
    min: 0,
    max: 240,
    dialMax: 60,
    majorEvery: 15,
    unit: 'minutes',
    zeroText: 'At the call time',
    when: (d) => readDisplay(d.display).callTimes.show,
  },
  {
    ...display<string>(
      'display.callTimes.next',
      (v) => v.callTimes.next,
      (v, next) => ({ ...v, callTimes: { ...v.callTimes, next: next as Display['callTimes']['next'] } }),
      DISPLAY_DEFAULTS.callTimes.next,
    ),
    kind: 'choice',
    style: 'segmented',
    label: 'The next one appears',
    summary: 'After the day’s last service, or not until the next day.',
    help: 'Once a call time has passed the card is gone while the day’s services are still to come or under way. “After the last service” brings the next service day’s call time up as soon as the day’s last service has ended — by its running order, or End service. “The next day” keeps the card away until midnight. A service with no running order has no end to pass, so its day hands over at midnight either way.',
    affects: ['/'],
    ariaLabel: 'When the next call time appears on the Dashboard',
    options: [
      { value: 'after', label: 'After the last service' },
      { value: 'day', label: 'The next day' },
    ],
    when: (d) => readDisplay(d.display).callTimes.show,
  },
  {
    ...display<string>(
      'display.callTimes.who',
      (v) => v.callTimes.who,
      (v, who) => ({ ...v, callTimes: { ...v.callTimes, who: who as Display['callTimes']['who'] } }),
      DISPLAY_DEFAULTS.callTimes.who,
    ),
    kind: 'choice',
    style: 'segmented',
    label: 'Who it is for',
    summary: 'Everybody on the team, or only who is serving that day.',
    help: '“The whole team” shows a team’s call time to everybody on its roster and to its Head and Assisting Heads, the same people the weekly call-time message goes to. “On the rota” shows it only to somebody the Team Rota has put on a role that day, so a person who is not serving this week is not told when to arrive.',
    affects: ['/'],
    ariaLabel: 'Who sees their call time on the Dashboard',
    options: [
      { value: 'team', label: 'The whole team' },
      { value: 'rota', label: 'On the rota' },
    ],
    when: (d) => readDisplay(d.display).callTimes.show,
  },
  {
    ...display(
      'display.callTimes.countdown',
      (v) => v.callTimes.countdown,
      (v, on) => ({ ...v, callTimes: { ...v.callTimes, countdown: on } }),
      DISPLAY_DEFAULTS.callTimes.countdown,
    ),
    kind: 'switch',
    compact: true,
    label: 'Countdown',
    controlLabel: 'Show a countdown to each call time',
    summary: 'A running clock beside the time.',
    help: 'Off, the card gives the time and the day alone.',
    affects: ['/'],
    when: (d) => readDisplay(d.display).callTimes.show,
  },

  /* ---- Birthdays and anniversaries on the Dashboard ---- */
  {
    ...display(
      'display.celebrations.show',
      (v) => v.celebrations.show,
      (v, on) => ({ ...v, celebrations: { ...v.celebrations, show: on } }),
      DISPLAY_DEFAULTS.celebrations.show,
    ),
    kind: 'switch',
    label: 'Birthdays & anniversaries',
    controlLabel: 'Show birthdays and anniversaries on the Dashboard',
    summary: 'Who is celebrating, from people’s profiles.',
    help: 'A card on the Dashboard listing the birthdays and wedding anniversaries coming up, today’s first. It is not there at all when nobody has one in the window. The dates come from each person’s profile; the Calendar shows them too, whatever this says.',
    affects: ['/'],
  },
  {
    ...display<string>(
      'display.celebrations.place',
      (v) => v.celebrations.place,
      (v, place) => ({ ...v, celebrations: { ...v.celebrations, place: place as Display['celebrations']['place'] } }),
      DISPLAY_DEFAULTS.celebrations.place,
    ),
    kind: 'choice',
    style: 'segmented',
    label: 'Where it sits',
    summary: 'Above the services, or below them.',
    help: 'Above, it is among the first things anybody sees, under the day’s events. Below, the services come first and the card waits under them.',
    affects: ['/'],
    ariaLabel: 'Where birthdays and anniversaries sit',
    options: [
      { value: 'above', label: 'Above services' },
      { value: 'below', label: 'Below services' },
    ],
    when: (d) => readDisplay(d.display).celebrations.show,
  },
  {
    ...display(
      'display.celebrations.weeks',
      (v) => v.celebrations.weeks,
      (v, n) => ({ ...v, celebrations: { ...v.celebrations, weeks: n } }),
      DISPLAY_DEFAULTS.celebrations.weeks,
    ),
    kind: 'dial',
    label: 'Weeks shown',
    summary: '1 is this week. 0 is today only.',
    help: 'How many weeks of birthdays and anniversaries are listed, soonest first. One week is this week: up to the day before the next service day, so next Sunday’s birthday waits for that Sunday. Each week more adds seven days. At 0 the card shows only today’s, and is gone on a day with none. “Lists at most” still decides how many names are shown before the rest is a count.',
    affects: ['/'],
    min: 0,
    max: CELEBRATION_WEEKS_MAX,
    majorEvery: 1,
    unit: 'weeks',
    zeroText: 'Today only',
    when: (d) => readDisplay(d.display).celebrations.show,
  },
  {
    ...display(
      'display.celebrations.birthdays',
      (v) => v.celebrations.birthdays,
      (v, on) => ({ ...v, celebrations: { ...v.celebrations, birthdays: on } }),
      DISPLAY_DEFAULTS.celebrations.birthdays,
    ),
    kind: 'switch',
    compact: true,
    label: 'Birthdays',
    controlLabel: 'List birthdays',
    summary: 'From each person’s date of birth.',
    help: 'Off, the card lists anniversaries alone.',
    affects: ['/'],
    when: (d) => readDisplay(d.display).celebrations.show,
  },
  {
    ...display(
      'display.celebrations.anniversaries',
      (v) => v.celebrations.anniversaries,
      (v, on) => ({ ...v, celebrations: { ...v.celebrations, anniversaries: on } }),
      DISPLAY_DEFAULTS.celebrations.anniversaries,
    ),
    kind: 'switch',
    compact: true,
    label: 'Wedding anniversaries',
    controlLabel: 'List wedding anniversaries',
    summary: 'A married couple once, with both names.',
    help: 'Off, the card lists birthdays alone.',
    affects: ['/'],
    when: (d) => readDisplay(d.display).celebrations.show,
  },
  {
    ...display(
      'display.celebrations.ages',
      (v) => v.celebrations.ages,
      (v, on) => ({ ...v, celebrations: { ...v.celebrations, ages: on } }),
      DISPLAY_DEFAULTS.celebrations.ages,
    ),
    kind: 'switch',
    compact: true,
    label: 'Ages and years married',
    controlLabel: 'Show ages and years married',
    summary: '“Turns 40” to the Owner and Admins; “25 years” to everybody.',
    help: 'Off, the card gives the name and the day and nothing about how many years. On, everybody sees how long a couple has been married, and only the Owner and Admins see how old somebody is turning. Only where the year was filled in; a date saved without one never shows a number.',
    affects: ['/'],
    when: (d) => readDisplay(d.display).celebrations.show,
  },
  {
    ...display(
      'display.celebrations.float',
      (v) => v.celebrations.float,
      (v, on) => ({ ...v, celebrations: { ...v.celebrations, float: on } }),
      DISPLAY_DEFAULTS.celebrations.float,
    ),
    kind: 'switch',
    compact: true,
    label: 'Balloons and hearts',
    controlLabel: 'Show balloons and hearts rising behind birthdays and anniversaries',
    summary: '🎈 and 🎂 rising behind the birthdays, ❣️ behind the anniversaries.',
    help: 'Faint, behind the names, for as long as the card is on the Dashboard. Nobody whose phone is set to reduce motion sees them move. Off, the card is as it was.',
    affects: ['/'],
    when: (d) => readDisplay(d.display).celebrations.show,
  },
  {
    ...display(
      'display.celebrations.limit',
      (v) => v.celebrations.limit,
      (v, n) => ({ ...v, celebrations: { ...v.celebrations, limit: n } }),
      DISPLAY_DEFAULTS.celebrations.limit,
    ),
    kind: 'dial',
    label: 'Lists at most',
    summary: 'The rest is a count, and a link to the Calendar.',
    help: 'How many are listed on the card, soonest first. Beyond that the card says how many more there are and links to the Calendar, which has every one.',
    affects: ['/'],
    min: 1,
    max: 20,
    majorEvery: 5,
    unit: 'entries',
    when: (d) => readDisplay(d.display).celebrations.show,
  },

  /* ---- Every page that lists services ---- */
  {
    ...display(
      'display.lists.upcomingOpen',
      (v) => v.lists.upcomingOpen,
      (v, on) => ({ ...v, lists: { ...v.lists, upcomingOpen: on } }),
      DISPLAY_DEFAULTS.lists.upcomingOpen,
    ),
    kind: 'switch',
    label: 'Upcoming services start open',
    summary: 'Otherwise folded under their heading.',
    help: 'On the planner, the rota, availability, checklists, set lists and debriefs. Folded, a page leads with what is today and next; open, everything ahead is laid out at once.',
    affects: [SERVICE_PAGES_REF],
  },
  {
    ...display(
      'display.lists.finishedOpen',
      (v) => v.lists.finishedOpen,
      (v, on) => ({ ...v, lists: { ...v.lists, finishedOpen: on } }),
      DISPLAY_DEFAULTS.lists.finishedOpen,
    ),
    kind: 'switch',
    label: 'Finished services start open',
    summary: 'A page still opens it when something in it can be written to.',
    help: 'Finished services are a record, so they arrive folded. A page opens them by itself while something there can still be written — a checklist’s after-half, last night’s debrief — whatever this says.',
    affects: [SERVICE_PAGES_REF],
  },

  /* ---- How far pages look ---- */
  {
    ...display(
      'display.windows.availabilityDays',
      (v) => v.windows.availabilityDays,
      (v, n) => ({ ...v, windows: { ...v.windows, availabilityDays: n } }),
      DISPLAY_DEFAULTS.windows.availabilityDays,
    ),
    kind: 'dial',
    label: 'Availability asks this far ahead',
    summary: 'At least the rota’s own window, whatever this says.',
    help: 'How far ahead people are asked whether they can serve. It never asks less far ahead than the rota lists, so nobody is put on a service they were not asked about.',
    affects: ['/availability'],
    min: 1,
    max: 120,
    majorEvery: 7,
    unit: 'days',
  },
  {
    ...display(
      'display.windows.setListDays',
      (v) => v.windows.setListDays,
      (v, n) => ({ ...v, windows: { ...v.windows, setListDays: n } }),
      DISPLAY_DEFAULTS.windows.setListDays,
    ),
    kind: 'dial',
    label: 'Set Lists looks ahead',
    summary: 'The services whose songs are listed.',
    help: 'Services within this many days get a set list on the page, today’s first.',
    affects: ['/set-lists'],
    min: 1,
    max: 120,
    majorEvery: 7,
    unit: 'days',
  },
  {
    ...display(
      'display.windows.debriefAheadDays',
      (v) => v.windows.debriefAheadDays,
      (v, n) => ({ ...v, windows: { ...v.windows, debriefAheadDays: n } }),
      DISPLAY_DEFAULTS.windows.debriefAheadDays,
    ),
    kind: 'dial',
    label: 'Debriefs lists services ahead',
    summary: 'So a team can see which debriefs are coming.',
    help: 'Services within this many days are listed on Debriefs under Next and Upcoming. A debrief only opens for writing once its service has ended.',
    affects: ['/debriefs'],
    min: 1,
    max: 120,
    majorEvery: 7,
    unit: 'days',
  },
  {
    ...display(
      'display.windows.diaryPastDays',
      (v) => v.windows.diaryPastDays,
      (v, n) => ({ ...v, windows: { ...v.windows, diaryPastDays: n } }),
      DISPLAY_DEFAULTS.windows.diaryPastDays,
    ),
    kind: 'dial',
    label: 'The Calendar keeps past events for',
    summary: 'How far back the diary’s Past events go on screen.',
    help: 'Only what is drawn. How long the events themselves are kept is the next setting.',
    affects: ['/events'],
    min: 1,
    max: 3650,
    dialMax: 730,
    majorEvery: 30,
    unit: 'days',
  },
  {
    ...display(
      'display.windows.invitationStaleDays',
      (v) => v.windows.invitationStaleDays,
      (v, n) => ({ ...v, windows: { ...v.windows, invitationStaleDays: n } }),
      DISPLAY_DEFAULTS.windows.invitationStaleDays,
    ),
    kind: 'dial',
    label: 'An invitation is stale after',
    summary: 'When an unanswered one is marked as gone quiet.',
    help: 'An invitation nobody has accepted is marked stale after this many days, so it can be chased or sent again.',
    affects: ['/volunteers'],
    min: 1,
    max: 365,
    dialMax: 120,
    majorEvery: 7,
    unit: 'days',
  },

  /* ---- What is kept, and for how long ---- */
  {
    ...weekday('board_clear_dow'),
    kind: 'choice',
    style: 'select',
    label: 'The message board clears every',
    summary: 'Every post, and the activity feed with it.',
    help: 'At 00:00 UTC on this day, the message board empties — every post, plus the bell notifications pointing at them, so the bell never points at something that is gone — and the dashboard’s activity feed clears with it. The planner’s Finished list resets on the same clock, so nobody has to learn two different weeks.',
    affects: ['/messages'],
    ariaLabel: 'Day the board clears',
    options: weekdayOptions,
    fallbackText: `${WEEKDAY_NAMES[DEFAULT_SETTINGS.board_clear_dow]}, two days after Sunday`,
  },
  {
    ...column('team_chat_retention_days'),
    kind: 'forever',
    label: 'Team chat is kept for',
    summary: 'Each post goes this long after it was written.',
    help: 'Every post older than this, in every team’s chat, is deleted each night — alerts and mentions included. A chat never empties all at once: each post has its own clock.',
    affects: ['/team-chat'],
  },
  {
    ...column('church_event_retention_days'),
    kind: 'forever',
    label: 'Church events are kept for',
    summary: 'Each event goes this long after its last day.',
    help: 'Every night, an event whose last day was longer ago than this is deleted. Birthdays, anniversaries and services in the diary are not events and are not touched by this.',
    affects: ['/events'],
  },
  {
    ...column('church_update_retention_days'),
    kind: 'dial',
    label: 'A new Church Update ends after',
    summary: 'What the end time starts at when an Admin posts.',
    help: 'Every update has an end time, set when it is posted — the form starts it this far ahead, and the Admin can change it. At its end time the update is gone for everybody, pinned or not.',
    affects: ['/updates'],
    ...wideDays,
    unit: 'days',
  },
  {
    ...column('poll_retention_days'),
    kind: 'dial',
    label: 'A poll clears',
    summary: 'This long after its deadline, unless the asker picks a time.',
    help: 'Every poll has a clear time. The form starts it this long after the poll’s deadline — or after it was posted, if it has no deadline. At its clear time the poll is deleted with every answer.',
    affects: ['/polls'],
    ...wideDays,
    unit: 'days',
  },
  {
    ...column('poll_voters_seen_by'),
    kind: 'choice',
    style: 'select',
    label: 'Who sees the names on an anonymous poll',
    summary: 'The Owner always does. Everybody else sees the counts.',
    help: 'A poll is anonymous unless whoever asks it says otherwise. On an anonymous poll everybody sees the counts and their own answer, and the Owner sees every name. Choose whether Admins, or Admins and the Head and Assisting Head of the team the poll is for, see the names too. On a named poll everybody it is for sees who picked what. The database enforces the choice, so it is a real rule.',
    affects: ['/polls'],
    ariaLabel: 'Who sees the names on an anonymous poll',
    options: [
      { value: 'owner', label: 'Only the Owner' },
      { value: 'admins', label: 'The Owner and Admins' },
      { value: 'leads', label: 'The Owner, Admins and the team’s Heads' },
    ],
    put: (_d, v) => ({ poll_voters_seen_by: v as AppSettings['poll_voters_seen_by'] }),
  },
  {
    ...column('poll_top_count'),
    kind: 'choice',
    style: 'select',
    label: 'Most-picked options shown at the top',
    summary: 'Lifted to the top of the poll and marked Top.',
    help: 'On a poll with more options than this, the ones with the most answers move to the top of the card and are marked Top. Options tied at the cut-off are all marked. An option nobody has picked never is. Off shows every poll in the order it was asked.',
    affects: ['/polls'],
    ariaLabel: 'Most-picked options shown at the top',
    options: [
      { value: '0', label: 'Off' },
      { value: '1', label: 'The top 1' },
      { value: '2', label: 'The top 2' },
      { value: '3', label: 'The top 3' },
      { value: '4', label: 'The top 4' },
      { value: '5', label: 'The top 5' },
    ],
    get: (d) => String(d.poll_top_count ?? DEFAULT_SETTINGS.poll_top_count),
    put: (_d, v) => ({ poll_top_count: Number(v) }),
    fallback: String(DEFAULT_SETTINGS.poll_top_count),
  },
  {
    ...column('poll_top_seen_by'),
    kind: 'choice',
    style: 'select',
    label: 'Who sees the top options',
    summary: 'Everybody else sees the options in the order they were asked.',
    help: 'Whoever asked a poll, and the Admins (the Owner among them), always see its most-picked options lifted and marked. Choose whether the Head and Assisting Head of the team the poll is for see it too, or everybody it is for. The counts themselves are on every card either way.',
    affects: ['/polls'],
    ariaLabel: 'Who sees the top options',
    when: (d) => (d.poll_top_count ?? DEFAULT_SETTINGS.poll_top_count) > 0,
    options: [
      { value: 'askers', label: 'Whoever asked, and Admins' },
      { value: 'leads', label: 'Whoever asked, Admins and the team’s Heads' },
      { value: 'everyone', label: 'Everybody the poll is for' },
    ],
    put: (_d, v) => ({ poll_top_seen_by: v as AppSettings['poll_top_seen_by'] }),
  },
  {
    ...column('poll_managed_by'),
    kind: 'choice',
    style: 'select',
    label: 'Who may edit or delete a poll',
    summary: 'Whoever asked it and the Admins always may.',
    help: 'Whoever asked a poll, and the Admins (the Owner among them), may always change or delete it. Choose whether the Head and Assisting Head of the poll’s own team may too — a poll for the team, or for the team’s people at a service. A poll for everyone or for named people has no team, so only its asker and the Admins manage it. The database enforces the choice.',
    affects: ['/polls'],
    ariaLabel: 'Who may edit or delete a poll',
    options: [
      { value: 'askers', label: 'Whoever asked, and Admins' },
      { value: 'leads', label: 'Whoever asked, Admins and the team’s Heads' },
    ],
    put: (_d, v) => ({ poll_managed_by: v as AppSettings['poll_managed_by'] }),
  },
  {
    ...column('service_retention_days'),
    kind: 'dial',
    label: 'Services are kept for',
    summary: 'Then the service and everything about it is deleted.',
    help: 'Counted from the service date. When it is up, the service goes with its running order, rota, availability answers, checklist ticks, set list, team readiness, debrief, every issue (resolved or not) and any poll about it. Upcoming services are never touched.',
    affects: [SERVICE_PAGES_REF],
    min: 7,
    max: 365,
    majorEvery: 7,
    unit: 'days',
  },
  {
    ...column('debrief_retention_days'),
    kind: 'dial',
    label: 'Debrief minutes are kept for',
    summary: 'Never longer than the service itself.',
    help: 'Counted from the service date, so every team’s minutes for one Sunday go together. A service that is deleted takes its debrief with it, so a number longer than “Services are kept for” makes no difference.',
    affects: ['/debriefs'],
    ...wideDays,
    unit: 'days',
  },
  {
    ...column('issue_retention_days'),
    kind: 'dial',
    label: 'Resolved issues are kept for',
    summary: 'Never longer than the service itself.',
    help: 'Once a Head marks an issue resolved, it stays this many days so everyone can see it was dealt with. Issues that are not resolved stay until an Admin deletes them or their service is deleted. The same number is how far back the Issues page’s Finished list goes.',
    affects: ['/issues'],
    ...wideDays,
    unit: 'days',
  },
  {
    ...column('notification_keep_count'),
    kind: 'dial',
    label: 'Each person’s bell keeps',
    summary: 'Their newest ones. Older ones they have read are deleted as new ones arrive.',
    help: 'When a notification arrives and somebody already has this many, their oldest read ones are deleted. Unread ones stay until there are five times this many, and never fewer than 50. The things they point at are not touched.',
    affects: [BELL],
    room: GENERAL_ROOM,
    min: 5,
    max: 50,
    majorEvery: 5,
    unit: 'notifications',
  },
  {
    // How long a message at the bottom of the screen stays (0399). The Owner, 12 December 2026:
    // "can we control how long the toaster should be visible for ? If not add that in settings".
    ...column('toast_seconds'),
    kind: 'dial',
    label: 'A message stays for',
    summary: 'The short messages at the bottom of the screen, like “Saved”.',
    help: 'How long a message stays before it goes on its own. The ring on each one counts this down. A message with Undo on it, or one that says something went wrong, keeps its own longer time when that is longer. Anybody can send one away sooner by sliding it off or pressing its ring, and it waits while a finger is on it.',
    affects: [APP],
    room: GENERAL_ROOM,
    min: 2,
    max: 20,
    majorEvery: 5,
    unit: 'seconds',
  },
  {
    // One number for everything Recently deleted holds (0373): a claim, a call
    // request, a diary entry, a guest pastor, a visit. The Owner: "Add 30 day
    // recovery (can be customised in settings)".
    ...column('recycle_bin_days'),
    kind: 'dial',
    label: 'Deleted things can be put back for',
    summary: 'Then they are gone for good. An expense claim, a call request, a diary entry, a guest pastor or a visit.',
    help: 'Each of those, when it is deleted, waits under Recently deleted on its own page, where whoever may can put it back as it was. After this many days a job in the night removes it for good. Its files go the next time somebody who looks after that page opens it. Making the number smaller takes effect that night: anything already older than the new number goes then.',
    affects: [APP],
    room: GENERAL_ROOM,
    min: 1,
    max: 365,
    dialMax: 90,
    majorEvery: 30,
    unit: 'days',
  },
  {
    ...column('notification_retention_days'),
    kind: 'forever',
    label: 'Bell notifications are also cleared after',
    summary: 'On top of the per-person limit above.',
    help: 'Any notification older than this is deleted each night, read or unread, even if the person has fewer than their limit. “For ever” leaves it to the limit alone.',
    affects: [BELL],
    room: GENERAL_ROOM,
  },
  {
    ...weekday('alert_clear_dow'),
    kind: 'choice',
    style: 'select',
    label: 'The record of sent alerts clears every',
    summary: 'The list under Send an alert of what went out.',
    help: 'At 00:00 UTC on this day, the list of alerts that were sent — who sent which, to whom — is deleted. It does not reach into anybody’s bell.',
    affects: [ALERTS],
    ariaLabel: 'Day the sent-alerts record clears',
    options: [...weekdayOptions, { value: 'never', label: 'Never' }],
  },
  {
    ...column('feedback_retention_days'),
    kind: 'forever',
    label: 'Settled feedback is kept for',
    summary: 'Done and Won’t do only — open feedback always stays.',
    help: 'Feedback the Owner has marked Done or Won’t do is deleted this long after it was settled, with its reply. Anything New or Looking into it is never cleared on a clock.',
    affects: ['/feedback'],
    room: FEEDBACK_ROOM,
  },

  /* ---- Stage layouts ---- */
  {
    ...weekday('stage_clear_dow'),
    kind: 'choice',
    style: 'select',
    label: 'Layouts clear every',
    summary: 'The day the stages of held services are wiped.',
    help: 'On this day, at the hour below, every stage layout whose service date has passed is deleted with its comments and its history. Layouts for services still to come are never touched, and templates never are. Never leaves them to go with their service on the Services clock.',
    affects: ['/stage'],
    ariaLabel: 'Day stage layouts clear',
    options: neverOrWeekday,
  },
  {
    ...column('stage_clear_hour'),
    kind: 'choice',
    style: 'select',
    label: 'At',
    summary: 'The hour, in the church’s time zone.',
    help: 'The job runs once an hour and acts in this one. Early morning keeps it clear of anybody still drawing late on the day before.',
    affects: ['/stage'],
    ariaLabel: 'Hour stage layouts clear',
    options: hourOptions,
    get: (d) => String(column('stage_clear_hour').get(d)),
    put: (_d, v) => ({ stage_clear_hour: Number(v) }),
    fallback: String(DEFAULT_SETTINGS.stage_clear_hour),
    fallbackText: `${String(DEFAULT_SETTINGS.stage_clear_hour).padStart(2, '0')}:00`,
    when: (d) => column('stage_clear_dow').get(d) !== null,
  },

  /* ---- Clock in (0191) ---- */
  {
    ...column('clock_in_lead_minutes'),
    kind: 'dial',
    label: 'Clock-in opens',
    summary: 'Before somebody’s call time — and their reminder goes out then too.',
    help: 'This many minutes before somebody’s earliest call time of the day, the big Clock in button appears on their Dashboard and their phone is sent a reminder. The two always go together. It stays open until the day’s last service has ended.',
    affects: ['/clock-in'],
    min: 0,
    max: 240,
    dialMax: 60,
    majorEvery: 5,
    unit: 'minutes',
  },
  {
    ...column('clock_in_radius_m'),
    kind: 'dial',
    label: 'Counts as at church within',
    summary: 'Of the pin on the Clock In page.',
    help: 'A phone further than this from the church’s pin is told it is too far and is not clocked in. About 100 m covers a church and its car park; a bigger site, or one in a dense town centre, may need more.',
    affects: ['/clock-in'],
    min: 20,
    max: 2000,
    dialMax: 500,
    dialStep: 10,
    majorEvery: 50,
    unit: 'metres',
  },
  {
    ...column('clock_in_accuracy_m'),
    kind: 'dial',
    label: 'A reading must be accurate to',
    summary: 'Either way. A rougher one is not trusted.',
    help: 'Every position a phone gives comes with how sure it is. A reading rougher than this is refused, and the person is told to turn on Precise Location or step outside for a moment: a rough one could put somebody in the car park inside, or somebody inside out of range.',
    affects: ['/clock-in'],
    min: 5,
    max: 1000,
    dialMax: 200,
    dialStep: 5,
    majorEvery: 25,
    unit: 'metres',
  },
  {
    ...column('clock_in_include_yes'),
    kind: 'switch',
    label: 'People who said Yes clock in too',
    summary: 'Not only those the rota gave a role.',
    help: 'Out of the box only people the Team Rota put on a role that day clock in. On, anybody who said Yes on Availability for one of the day’s services does too, with their team’s call time.',
    affects: ['/clock-in'],
  },
  {
    ...column('expense_claim_email_bank'),
    kind: 'choice',
    style: 'select',
    label: 'Bank details in claim emails',
    summary: 'How much of the account to pay into an email shows.',
    help: 'Emails about an expense claim go to the addresses each person lists on the Expense Claims page. This says how much of the bank account they show to whoever deals with claims. Whoever raised the claim sees no more than the name and last four digits, in the PDF that comes with their email. “Name and last four digits” is enough to recognise the account. “Full details” puts the sort code and account number in the email, so a claim can be paid without opening the app; they then sit in every inbox the email reaches, and are not wiped from there 30 days after the claim is paid or turned down, as they are in the app. “Nothing” leaves the account out for everybody.',
    affects: ['/expenses'],
    ariaLabel: 'Bank details in claim emails',
    put: (_d, v) => ({ expense_claim_email_bank: v as AppSettings['expense_claim_email_bank'] }),
    options: [
      { value: 'last4', label: 'Name and last four digits' },
      { value: 'full', label: 'Full details' },
      { value: 'none', label: 'Nothing' },
    ],
  },
  // What a journey on an expense claim is paid by the mile (0403). The Owner, 17 December 2026:
  // "go ahead with HMRC rates". HMRC's approved mileage rates out of the box: a charity may pay a
  // volunteer up to these without it counting as income.
  {
    ...column('mileage_car_pence'),
    kind: 'dial',
    label: 'Mileage by car or van',
    summary: 'Pence a mile, up to the yearly miles below.',
    help: 'What a journey by car or van on an expense claim is paid, a mile. HMRC’s approved rate is 45p, and a church can pay a volunteer up to it without it counting as their income; more than that can be taxable for them. A claim already sent keeps the amount it was worked out at.',
    affects: ['/expenses'],
    min: 1,
    max: 200,
    dialMax: 100,
    majorEvery: 10,
    unit: 'pence',
  },
  {
    ...column('mileage_car_after_miles'),
    kind: 'dial',
    label: 'Car miles a year at that rate',
    summary: 'In a tax year, 6 April to 5 April.',
    help: 'Once somebody has claimed this many car miles in a tax year, the rest of the year is paid at the lower rate below. HMRC’s figure is 10,000. The app counts each person’s car journeys on claims that were not turned down, and splits a journey that crosses the line.',
    affects: ['/expenses'],
    // A whole number of steps, so the dial lands on 10,000.
    min: 500,
    max: 100000,
    dialMax: 20000,
    dialStep: 500,
    majorEvery: 5000,
    unit: 'miles',
  },
  {
    ...column('mileage_car_after_pence'),
    kind: 'dial',
    label: 'Mileage after that',
    summary: 'Pence a mile by car or van, for the rest of the tax year.',
    help: 'What a car or van journey is paid a mile once somebody has claimed the yearly miles above. HMRC’s approved rate is 25p.',
    affects: ['/expenses'],
    min: 1,
    max: 200,
    dialMax: 100,
    majorEvery: 10,
    unit: 'pence',
  },
  {
    ...column('mileage_passenger_pence'),
    kind: 'dial',
    label: 'Each passenger',
    summary: 'Pence a mile, on top, for each passenger on church business.',
    help: 'Added to a car or van journey for each passenger who was on church business too. HMRC’s approved rate is 5p a mile. 0 pays nothing for passengers.',
    affects: ['/expenses'],
    min: 0,
    max: 50,
    dialMax: 20,
    majorEvery: 5,
    unit: 'pence',
  },
  {
    ...column('mileage_motorcycle_pence'),
    kind: 'dial',
    label: 'Mileage by motorcycle',
    summary: 'Pence a mile.',
    help: 'What a journey by motorcycle is paid a mile, whatever the miles in the year. HMRC’s approved rate is 24p.',
    affects: ['/expenses'],
    min: 1,
    max: 200,
    dialMax: 100,
    majorEvery: 10,
    unit: 'pence',
  },
  {
    ...column('mileage_bicycle_pence'),
    kind: 'dial',
    label: 'Mileage by bicycle',
    summary: 'Pence a mile.',
    help: 'What a journey by bicycle is paid a mile, whatever the miles in the year. HMRC’s approved rate is 20p.',
    affects: ['/expenses'],
    min: 1,
    max: 200,
    dialMax: 100,
    majorEvery: 10,
    unit: 'pence',
  },
  // The Owner, 28 December 2026: "Max 10 links allowed for now. Can change it later in settings" (0451).
  {
    ...column('purchase_links_max'),
    kind: 'dial',
    label: 'Other links on a purchase request',
    summary: 'How many may be added beside the link to buy it from.',
    help: 'Whoever asks for something can add other shops or models for the person checking the price to look at. This is the most one request can carry. Made smaller, a request that already has more keeps them, and can only lose some.',
    affects: ['/purchases'],
    min: 1,
    max: 30,
    majorEvery: 5,
    unit: 'links',
  },
  {
    ...column('clock_in_on_my_way'),
    kind: 'switch',
    label: 'On my way',
    summary: 'People due in tell their team when they will arrive.',
    help: 'On, anybody due in on a service day can say “On my way” from the Dashboard, with roughly how many minutes they will be, or that they cannot make it. Their own team, its Heads and whoever sees the Clock In page read it beside their name: here, about when, or no word. At their call time, anybody on the rota who has not clocked in and has said nothing is asked once on their phone. The app keeps the time they give and never where they are, and clears it overnight. Off, nobody is asked and the card is not shown.',
    affects: ['/clock-in'],
  },
  {
    ...column('clock_in_late_minutes'),
    kind: 'dial',
    label: 'Counts as late',
    summary: 'After somebody’s call time. Shown in red, at the top of the day’s list.',
    help: 'A clock-in this many minutes or more after the person’s call time is late. On the Clock In page it is in red and comes first in its team’s list, the latest at the top, and it is what “late” counts in each person’s record of the weeks kept. Somebody whose call time is not known is never counted late.',
    affects: ['/clock-in'],
    min: 1,
    max: 240,
    dialMax: 60,
    majorEvery: 5,
    unit: 'minutes',
  },
  {
    ...column('clock_in_retention_days'),
    kind: 'dial',
    label: 'Clock-ins are kept for',
    summary: 'Then deleted: the time, the position, the address and its history. 28 days is four weeks.',
    help: 'Each day’s clock-ins, where people were and the street address, and every correction, are deleted this many days after the day. It is also how far back the Clock In page’s record of each person’s arrivals goes: 28 days is four weeks. Where somebody was is personal data: keep it no longer than it is useful.',
    affects: ['/clock-in'],
    ...wideDays,
    unit: 'days',
  },
  {
    ...column('prayer_closed_retention_days'),
    kind: 'dial',
    label: 'Closed prayer requests are kept for',
    summary: 'Then deleted, with their updates and who prayed.',
    help: 'A request its author closed as no longer needed is deleted this many days after it was closed. Until then they can reopen it.',
    affects: ['/prayer'],
    ...wideDays,
    unit: 'days',
  },
  {
    ...column('prayer_testimony_retention_days'),
    kind: 'forever',
    label: 'Testimonies are kept for',
    summary: 'Counted from when the request was marked answered.',
    help: 'An answered request — a testimony — is deleted this many days after it was marked answered, with its updates and who prayed. Keep them for ever to build up a record of what God has done.',
    affects: ['/prayer'],
  },
  {
    ...column('registration_retention_days'),
    kind: 'forever',
    label: 'Registration details are kept for',
    summary: 'Then names, emails and phone numbers are blanked; the orders and their sums stay.',
    help: 'Counted from an event’s last date. After that many days the name, email, phone number and attendee names on every order of that event are blanked, so nobody’s details sit in the app longer than the event needs them. The orders, their codes, what was paid and the event’s totals stay until the event is deleted — export to Excel first if the accounts need the names. Keep for ever to leave the details as they are.',
    affects: ['/registrations'],
  },
]

const BY_ID = new Map(SETTINGS_CATALOG.map((e) => [e.id, e]))

/** An entry by its id, which is its column or its `display` path. */
export function settingEntry(id: string): SettingEntry {
  const entry = BY_ID.get(id)
  if (!entry) throw new Error(`No such setting: ${id}`)
  return entry
}

/** The settings that are this page's own, in the catalog's order. */
export function settingsForPage(page: string): SettingEntry[] {
  return SETTINGS_CATALOG.filter((e) => !e.room && e.affects.some((ref) => affectsPage(ref, page)))
}

/** The settings a room of its own holds, in the catalog's order. */
export function settingsForRoom(room: string): SettingEntry[] {
  return SETTINGS_CATALOG.filter((e) => e.room === room)
}

/** The columns a set of entries reads and writes, each once. */
export function columnsOf(entries: readonly SettingEntry[]): (keyof AppSettings)[] {
  return [...new Set(entries.flatMap((e) => e.keys))]
}
