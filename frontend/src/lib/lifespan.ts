import { hoursWords } from './availabilityDeadline'
import type { AppSettings } from './appSettings'
import { nextBoardClearTime } from './boardClear'
import { READER_LOCALE } from './readerLocale'

/**
 * How long each page's contents last, said once.
 *
 * Several things in the app go away on a clock — the message board and
 * the activity feed on the clear day, debrief minutes after a set number
 * of days, a checklist's halves at the end of a service — and until now a
 * page said so only sometimes, in its own words, with the day sometimes
 * written into the sentence rather than read from App settings. So when a
 * setting changed, the page went on telling people the old rule.
 *
 * Every sentence is built here from the settings the database also reads,
 * so a page cannot promise a different day than the job that clears it.
 */

type Settings = Pick<
  AppSettings,
  | 'board_clear_dow'
  | 'debrief_retention_days'
  | 'issue_retention_days'
  | 'issue_open_minutes_before'
  | 'issue_close_minutes_after'
  | 'debrief_open_minutes_after'
  | 'edit_grace_minutes'
  | 'after_service_checklist_minutes'
  | 'after_service_checklist_opens_minutes'
  | 'after_service_checklist_until_approved'
  | 'availability_closes_time'
  | 'availability_closes_mode'
  | 'availability_closes_hours'
  | 'team_chat_retention_days'
  | 'church_update_retention_days'
  | 'church_event_retention_days'
  | 'poll_retention_days'
  | 'feedback_retention_days'
  | 'registration_retention_days'
  | 'service_retention_days'
  | 'notification_keep_count'
  | 'alert_clear_dow'
  | 'stage_clear_dow'
  | 'stage_clear_hour'
> & {
  /** How far either side of today Set Lists looks (a display preference). */
  set_list_days: number
}

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/**
 * The shipped values, for any field a partial settings row leaves out —
 * the sentence should fall back to what the database defaults to, not to
 * "undefined days".
 */
const FALLBACK: Settings = {
  board_clear_dow: 2,
  debrief_retention_days: 14,
  issue_retention_days: 14,
  issue_open_minutes_before: 60,
  issue_close_minutes_after: 120,
  debrief_open_minutes_after: 720,
  edit_grace_minutes: 60,
  after_service_checklist_minutes: 120,
  after_service_checklist_opens_minutes: 20,
  after_service_checklist_until_approved: true,
  availability_closes_time: '23:59:00',
  availability_closes_mode: 'clock',
  availability_closes_hours: 12,
  team_chat_retention_days: 30,
  church_update_retention_days: 30,
  church_event_retention_days: 60,
  poll_retention_days: 7,
  feedback_retention_days: 14,
  registration_retention_days: 90,
  service_retention_days: 14,
  notification_keep_count: 10,
  alert_clear_dow: 2,
  stage_clear_dow: 2,
  stage_clear_hour: 3,
  set_list_days: 21,
}

/** 120 → "2 hours", 90 → "1 hour 30 minutes", 0 → "no time at all". */
export function formatMinutes(minutes: number): string {
  if (minutes <= 0) return 'no time at all'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  const hours = h === 0 ? '' : `${h} ${h === 1 ? 'hour' : 'hours'}`
  const mins = m === 0 ? '' : `${m} ${m === 1 ? 'minute' : 'minutes'}`
  return [hours, mins].filter(Boolean).join(' ')
}

/** The clear moment in the reader's own clock: "Tuesday at 01:00". */
export function boardClearsAt(settings: Pick<Settings, 'board_clear_dow'>, now = new Date()): string {
  const at = nextBoardClearTime(now, settings.board_clear_dow)
  const time = at.toLocaleTimeString(READER_LOCALE, { hour: '2-digit', minute: '2-digit' })
  const day = at.toLocaleDateString(READER_LOCALE, { weekday: 'long' })
  return `${day} at ${time}`
}

export type LifespanPage =
  | 'messages'
  | 'activity'
  | 'debriefs'
  | 'checklists'
  | 'availability'
  | 'rota'
  | 'planner'
  | 'set-lists'
  | 'polls'
  | 'updates'
  | 'team-chat'
  | 'issues'
  | 'feedback'
  | 'notifications'
  | 'alerts'
  | 'stage'
  | 'events'
  | 'registrations'

export function lifespanOf(page: LifespanPage, given: Partial<Settings>, now = new Date()): string {
  const s: Settings = { ...FALLBACK }
  const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`
  const span = (n: number) => (n % 7 === 0 ? `${n / 7} ${n === 7 ? 'week' : 'weeks'}` : days(n))
  for (const key of Object.keys(FALLBACK) as (keyof Settings)[]) {
    if (given[key] !== undefined && given[key] !== null) (s as Record<string, unknown>)[key] = given[key]
  }
  // For these, null is a choice ("never", "for ever"), not a gap to fill.
  for (const key of ['alert_clear_dow', 'stage_clear_dow', 'team_chat_retention_days', 'feedback_retention_days', 'church_event_retention_days', 'registration_retention_days'] as const) {
    if (given[key] === null) (s as Record<string, unknown>)[key] = null
  }
  // A service takes its debrief, issues, rota and the rest with it, so no
  // clock tied to a service can outlast the service.
  const kept = s.service_retention_days
  const afterService = `deleted with its service ${span(kept)} after the service date`
  const clearDay = WEEKDAYS[s.board_clear_dow]
  const grace = formatMinutes(s.edit_grace_minutes)
  switch (page) {
    case 'messages':
      return `Every post is deleted each ${boardClearsAt(s, now)}, along with its notifications.`
    case 'activity':
      return `The activity feed clears each ${clearDay}, with the message board.`
    case 'debriefs':
      return `A team can write its debrief for ${formatMinutes(s.debrief_open_minutes_after)} after the service ends (Heads and Admins, any time). Minutes are deleted ${span(Math.min(s.debrief_retention_days, kept))} after their service.`
    case 'checklists':
      return `“Before the service” closes when the service ends; “After the service” opens ${formatMinutes(s.after_service_checklist_opens_minutes)} before the end and stays open ${s.after_service_checklist_until_approved ? 'until every line is signed off' : `${formatMinutes(s.after_service_checklist_minutes)} after it`}. Ticks are ${afterService}.`
    case 'availability':
      return `${s.availability_closes_mode === 'hours' ? (s.availability_closes_hours === 0 ? 'Answers close when each service begins' : `Answers close ${hoursWords(s.availability_closes_hours)} before each service begins`) : `Answers close at ${s.availability_closes_time.slice(0, 5)} the night before each service`}. They, and the log of every change to them, are ${afterService}.`
    case 'rota':
      return `A service’s rota locks ${grace} after it ends, and is ${afterService}.`
    case 'planner':
      return `Finished services leave this list each ${clearDay}. A running order locks ${grace} after its service ends. Every service — running order, rota, availability, debrief, issues and all — is deleted ${span(kept)} after its date.`
    case 'set-lists':
      return `Shows ${span(s.set_list_days)} either side of today. A set list locks when its service finishes, and is ${afterService}. Every song is kept for good in the song library, which the song box suggests from.`
    case 'polls':
      return `Answers lock at a poll’s deadline, if it has one. Every poll is deleted at its own clear time — ${span(s.poll_retention_days)} after its deadline unless whoever asked chose otherwise.`
    case 'updates':
      return `Every update ends at its own time and is deleted then, pinned or not. A new one ends ${span(s.church_update_retention_days)} after it is posted unless the Admin picks another time.`
    case 'team-chat':
      return s.team_chat_retention_days === null
        ? 'Nothing here clears on its own — messages stay until they are deleted.'
        : `Messages are deleted ${days(s.team_chat_retention_days)} after they are posted.`
    case 'events':
      return s.church_event_retention_days === null
        ? 'Church events stay until they are deleted. Birthdays, anniversaries and services come and go with their own records.'
        : `A church event is deleted ${days(s.church_event_retention_days)} after its last day. Birthdays, anniversaries and services come and go with their own records.`
    case 'registrations':
      return s.registration_retention_days === null
        ? 'An event and everybody registered on it stay until the event is deleted; names, emails and phone numbers are never blanked.'
        : `Names, emails, phone numbers and attendee names on an event’s registrations are blanked ${span(s.registration_retention_days)} after its last date, and who its invite links were for with them. Somebody still owed a refund keeps theirs until it is marked as sent. The orders, their codes and the sums stay until the event is deleted — export to Excel first if the accounts need the names.`
    case 'feedback':
      return s.feedback_retention_days === null
        ? 'Feedback stays until it is taken back or an Admin clears it.'
        : `Feedback marked Done or Won’t do is deleted ${days(s.feedback_retention_days)} after it was settled; anything still open stays.`
    case 'issues':
      return `Issues can be raised from ${formatMinutes(s.issue_open_minutes_before)} before a service starts until ${formatMinutes(s.issue_close_minutes_after)} after it ends (Heads and Admins, any time). A resolved issue is deleted ${span(Math.min(s.issue_retention_days, kept))} after a Head marks it. Every issue, resolved or not, is ${afterService}; an Admin can delete one sooner.`
    case 'notifications':
      return `Your bell keeps your newest ${s.notification_keep_count}; older ones are deleted as new ones arrive.`
    case 'alerts':
      return s.alert_clear_dow === null
        ? 'The record of sent alerts is kept until it is cleared by hand.'
        : `The record of sent alerts clears every ${WEEKDAYS[s.alert_clear_dow]} at 00:00 UTC.`
    case 'stage':
      return s.stage_clear_dow === null
        ? `A layout locks when its service finishes, and is ${afterService}. Templates stay.`
        : `A layout locks when its service finishes. Every ${WEEKDAYS[s.stage_clear_dow]} at ${String(s.stage_clear_hour).padStart(2, '0')}:00 the layouts of services already held are deleted, with their comments and history; one is ${afterService} in any case. Templates stay.`
  }
}
