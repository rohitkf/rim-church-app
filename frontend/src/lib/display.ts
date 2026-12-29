import { z } from 'zod'

/**
 * Preferences only the screens read — how much a page lists, what starts
 * open — kept as one object on the settings row (`app_settings.display`,
 * 0123).
 *
 * Every key is optional and every key falls back on its own: a value this
 * version does not understand, or one somebody stored by hand, costs that
 * one preference its setting and nothing else. A newer app reading an
 * older row, or the reverse, never breaks a page.
 *
 * Nothing here is a rule. A Church Member who cannot open the rota is
 * kept out by the database (lib/pageAccess); a Dashboard that lists two
 * service days instead of one is only drawing more.
 */

export const DASHBOARD_PANELS = [
  { key: 'todayEvents', label: 'Today’s events', hint: 'Anything in the diary for today, above the services.' },
  { key: 'weather', label: 'Weather', hint: 'Now and the week ahead where each person is, in a tile at the top. With location off, it is the church’s town.' },
  { key: 'teamsReady', label: 'Teams ready', hint: 'A light for each team on the service, and how far it is through its checklist.' },
  { key: 'readiness', label: 'Checklist readiness', hint: 'The ring, and how far each stage has got.' },
  { key: 'availability', label: 'Who can serve', hint: 'Answers so far, and who is still to say.' },
  { key: 'turnout', label: 'Turnout by team', hint: 'Each team’s roster against its answers.' },
  { key: 'activity', label: 'Activity', hint: 'What has just been ticked and changed.' },
] as const

export type DashboardPanel = (typeof DASHBOARD_PANELS)[number]['key']

/** The most weeks of birthdays and anniversaries the Dashboard can be asked for. */
export const CELEBRATION_WEEKS_MAX = 8

/** Birthdays and anniversaries on the Dashboard: whether, where, and how much. */
export type Celebrations = {
  show: boolean
  /** Above the services or below them. */
  place: 'above' | 'below'
  /**
   * How many weeks; 0 is today only, 1 is this week, up to the day before
   * the next service day. It was a number of days that the card then cut
   * to this week whatever it said, so nobody could show more than one
   * (the Owner, 12 December 2026: "can i control how many weeks").
   */
  weeks: number
  birthdays: boolean
  anniversaries: boolean
  /** "Turns 40", "25 years" — off, it is the name and the day alone. */
  ages: boolean
  /** How many are listed before the rest is a count. */
  limit: number
  /** Balloons and cakes rising behind the birthdays, hearts behind the anniversaries. */
  float: boolean
}

/** Each person's own call times on the Dashboard: whether, from when, until when, and for whom. */
export type CallTimesCard = {
  show: boolean
  /** How many days before a service day it appears; 0 is the day itself. */
  days: number
  /** Minutes after a call time that it stays; 0 goes at the call time. */
  stayMinutes: number
  /** Everybody on the team, or only whoever the rota put on that day. */
  who: 'team' | 'rota'
  /** A running clock beside each time. */
  countdown: boolean
  /** When the next service day's call time takes over: once today's last service has ended, or not until the next day. */
  next: 'after' | 'day'
}

/**
 * The colour behind "Your sessions" on the Dashboard. The Owner asked for
 * "a setting to control colors for the background for this leading card"
 * (28 November 2026). A short list of the app's own accents, each legible
 * behind the card in both themes, and Plain for none: the choice is
 * curated, never a native colour picker (DESIGN.md).
 */
export const SESSIONS_COLOURS = [
  { value: 'blue', label: 'Blue' },
  { value: 'indigo', label: 'Indigo' },
  { value: 'teal', label: 'Teal' },
  { value: 'green', label: 'Green' },
  { value: 'orange', label: 'Orange' },
  { value: 'plain', label: 'Plain' },
] as const
export type SessionsColour = (typeof SESSIONS_COLOURS)[number]['value']

/**
 * What "Your sessions" says about each session, beyond what it is and when.
 * The Owner: "Can be configured in settings what all we can show or hide"
 * (28 November 2026). Each is on out of the box.
 */
export const SESSIONS_PARTS = [
  { key: 'whatToDo', label: 'What to do', hint: 'Written for the person, or said in the service’s template.' },
  { key: 'note', label: 'The session’s note', hint: 'The note on the running order, for everyone who reads it.' },
  { key: 'others', label: 'Who else is on it', hint: 'Whoever else leads it, stands in or translates.' },
  { key: 'length', label: 'How long it runs', hint: 'The session’s length, beside its day.' },
  { key: 'link', label: 'Open the running order', hint: 'A link to the service, for whoever may open the planner.' },
] as const
export type SessionsPart = (typeof SESSIONS_PARTS)[number]['key']

export type Display = {
  dashboard: {
    serviceDays: number
    openNext: 'auto' | 'always' | 'never'
    show: Record<DashboardPanel, boolean>
    /** The parts of a checklist its percentages count beside "Before the service" (lib/readiness). */
    counts: { during: boolean; after: boolean }
  }
  callTimes: CallTimesCard
  celebrations: Celebrations
  /** "Your sessions", the first card on a Dashboard: the colour behind it. */
  sessions: { colour: SessionsColour; show: Record<SessionsPart, boolean> }
  lists: { upcomingOpen: boolean; finishedOpen: boolean }
  windows: {
    setListDays: number
    debriefAheadDays: number
    availabilityDays: number
    diaryPastDays: number
    invitationStaleDays: number
  }
}

export const DISPLAY_DEFAULTS: Display = {
  dashboard: {
    serviceDays: 1,
    openNext: 'auto',
    show: Object.fromEntries(DASHBOARD_PANELS.map((p) => [p.key, true])) as Record<DashboardPanel, boolean>,
    counts: { during: false, after: false },
  },
  callTimes: { show: true, days: 7, stayMinutes: 0, who: 'team', countdown: true, next: 'after' },
  celebrations: {
    show: true,
    place: 'above',
    weeks: 1,
    birthdays: true,
    anniversaries: true,
    ages: true,
    limit: 6,
    float: true,
  },
  sessions: { colour: 'blue', show: Object.fromEntries(SESSIONS_PARTS.map((p) => [p.key, true])) as Record<SessionsPart, boolean> },
  lists: { upcomingOpen: false, finishedOpen: false },
  windows: {
    setListDays: 21,
    debriefAheadDays: 21,
    availabilityDays: 21,
    diaryPastDays: 365,
    invitationStaleDays: 14,
  },
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/**
 * Whatever is stored, as a complete Display: each section, and each key in
 * it, either the stored value (when it is a valid one) or its default.
 */
export function readDisplay(stored: unknown): Display {
  const raw = isObject(stored) ? stored : {}
  const section = <K extends keyof Display>(key: K): Record<string, unknown> =>
    isObject(raw[key]) ? (raw[key] as Record<string, unknown>) : {}

  const dash = section('dashboard')
  const show = isObject(dash.show) ? dash.show : {}
  const counts = isObject(dash.counts) ? dash.counts : {}
  const pick = <T,>(schema: z.ZodType<T>, value: unknown, fallback: T): T => {
    const result = schema.safeParse(value)
    return result.success && value !== undefined ? result.data : fallback
  }
  const d = DISPLAY_DEFAULTS
  const lists = section('lists')
  const windows = section('windows')
  const cel = section('celebrations')
  const call = section('callTimes')
  const sess = section('sessions')
  const num = (max: number) => z.number().int().min(1).max(max)

  return {
    dashboard: {
      serviceDays: pick(num(4), dash.serviceDays, d.dashboard.serviceDays),
      openNext: pick(z.enum(['auto', 'always', 'never']), dash.openNext, d.dashboard.openNext),
      show: Object.fromEntries(
        DASHBOARD_PANELS.map((p) => [p.key, pick(z.boolean(), show[p.key], true)]),
      ) as Record<DashboardPanel, boolean>,
      counts: {
        during: pick(z.boolean(), counts.during, d.dashboard.counts.during),
        after: pick(z.boolean(), counts.after, d.dashboard.counts.after),
      },
    },
    callTimes: {
      show: pick(z.boolean(), call.show, d.callTimes.show),
      days: pick(z.number().int().min(0).max(30), call.days, d.callTimes.days),
      stayMinutes: pick(z.number().int().min(0).max(240), call.stayMinutes, d.callTimes.stayMinutes),
      who: pick(z.enum(['team', 'rota']), call.who, d.callTimes.who),
      countdown: pick(z.boolean(), call.countdown, d.callTimes.countdown),
      next: pick(z.enum(['after', 'day']), call.next, d.callTimes.next),
    },
    celebrations: {
      show: pick(z.boolean(), cel.show, d.celebrations.show),
      place: pick(z.enum(['above', 'below']), cel.place, d.celebrations.place),
      // Kept as days before 12 December 2026, and never shown past this week: so any number of days is
      // one week, and none is today only. What a church saw does not change until it chooses.
      weeks: pick(z.number().int().min(0).max(CELEBRATION_WEEKS_MAX), cel.weeks, cel.days === 0 ? 0 : d.celebrations.weeks),
      birthdays: pick(z.boolean(), cel.birthdays, d.celebrations.birthdays),
      anniversaries: pick(z.boolean(), cel.anniversaries, d.celebrations.anniversaries),
      ages: pick(z.boolean(), cel.ages, d.celebrations.ages),
      limit: pick(num(20), cel.limit, d.celebrations.limit),
      float: pick(z.boolean(), cel.float, d.celebrations.float),
    },
    sessions: {
      colour: pick(z.enum(SESSIONS_COLOURS.map((c) => c.value) as [SessionsColour, ...SessionsColour[]]), sess.colour, d.sessions.colour),
      show: Object.fromEntries(
        SESSIONS_PARTS.map((p) => [p.key, pick(z.boolean(), isObject(sess.show) ? sess.show[p.key] : undefined, true)]),
      ) as Record<SessionsPart, boolean>,
    },
    lists: {
      upcomingOpen: pick(z.boolean(), lists.upcomingOpen, d.lists.upcomingOpen),
      finishedOpen: pick(z.boolean(), lists.finishedOpen, d.lists.finishedOpen),
    },
    windows: {
      setListDays: pick(num(120), windows.setListDays, d.windows.setListDays),
      debriefAheadDays: pick(num(120), windows.debriefAheadDays, d.windows.debriefAheadDays),
      availabilityDays: pick(num(120), windows.availabilityDays, d.windows.availabilityDays),
      diaryPastDays: pick(num(3650), windows.diaryPastDays, d.windows.diaryPastDays),
      invitationStaleDays: pick(num(365), windows.invitationStaleDays, d.windows.invitationStaleDays),
    },
  }
}
