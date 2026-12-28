import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { readDisplay, type Display } from './display'
import { z } from 'zod'
import { supabase } from './supabaseClient'

/**
 * The numbers that decide when things appear.
 *
 * Every one of these was a constant chosen once and hard-coded — a week of
 * services on the rota, six on the planner, doors open half an hour early,
 * an hour to put a finished service right. They are reasonable defaults and
 * they are not universal, so they live in one row an Admin can edit.
 *
 * The defaults below are exactly the values that used to be in the code, so
 * a church that never opens Settings sees the app it already had. They are
 * also the fallback while the row is still loading, which is why nothing
 * flickers between a made-up window and the real one.
 */
export const appSettingsSchema = z.object({
  rota_window_days: z.number().int().min(1).max(120),
  always_show_my_services: z.boolean(),
  planner_upcoming_limit: z.number().int().min(1).max(50),
  planner_upcoming_days: z.number().int().min(1).max(365).default(21),
  lead_in_minutes: z.number().int().min(0).max(240),
  run_out_minutes: z.number().int().min(0).max(240),
  edit_grace_minutes: z.number().int().min(0).max(10080),
  /** How long the "After the service" checklist stays open once it has ended (0115). */
  after_service_checklist_minutes: z.number().int().min(0).max(1440).default(120),
  /** Each person's stays open until its final approval, whatever the minutes (0452). */
  after_service_checklist_until_approved: z.boolean().default(true),
  after_service_checklist_opens_minutes: z.number().int().min(0).max(240).default(20),
  /** Who may raise an issue (0117): anybody on a team, everybody signed in, or Heads and Admins. */
  issues_raise_scope: z.enum(['everyone', 'team', 'leads']).default('team'),
  /** Days a resolved issue is kept after it was marked done. */
  issue_retention_days: z.number().int().min(1).max(365).default(14),
  issue_open_minutes_before: z.number().int().min(0).max(720).default(60),
  issue_close_minutes_after: z.number().int().min(0).max(1440).default(120),
  debrief_open_minutes_after: z.number().int().min(0).max(10080).default(720),
  /** Days a service's debrief minutes are kept, counted from the service. */
  debrief_retention_days: z.number().int().min(1).max(365),
  board_clear_dow: z.number().int().min(0).max(6),
  /*
   * The mark at the top of every page, as a path in the `branding`
   * bucket. Null means the app draws its own — see AppMark.
   *
   * It sits in this row with the clocks and windows because there is one
   * of it and it belongs to the church, not because it is the same kind
   * of setting: a trigger in the database keeps this column to the owner
   * while the rest stays open to any Admin.
   */
  logo_url: z.string().nullable(),
  /** The account menu's Video tutorial link (0233); the Owner's to set. Nothing shown when null. */
  video_tutorial_url: z.string().nullable().optional().default(null),
  /*
   * Where the church is, and when an answer is due.
   *
   * "23:59" is not a moment until somebody says where — and the database
   * enforces the same deadline (0092), so the page and the policy have to
   * read it off the same row or they will disagree by an hour twice a
   * year.
   */
  timezone: z.string(),
  availability_closes_time: z.string(),
  /**
   * How that deadline is said (0309): 'clock' is the night before, at the
   * time above; 'hours' is this many hours before the service's first
   * session. The database works it out the same way, from the same row.
   */
  availability_closes_mode: z.enum(['clock', 'hours']).default('clock'),
  availability_closes_hours: z.number().int().min(0).max(168).default(12),
  /**
   * The reminder and the head's notice follow the deadline (0310): whoever
   * has not answered is reminded this many hours before answers close (0:
   * never), and a team's heads are told how the team answered when they do.
   */
  availability_reminder_hours: z.number().int().min(0).max(168).default(24),
  availability_closed_notice: z.boolean().default(true),
  /** The Team Coordinator's row on the rota. Null is the night sky. */
  coordinator_color: z.string().nullable().default(null),
  /** Preferences only the screens read (0123); lib/display reads it. */
  display: z.unknown().default({}),
  /* How long things are kept, in days (0123). Null is for ever. */
  notification_retention_days: z.number().int().min(1).max(3650).nullable().default(null),
  team_chat_retention_days: z.number().int().min(1).max(3650).nullable().default(30),
  /*
   * The DEFAULT end for a new Church Update, and the DEFAULT clear for a
   * new poll after its deadline (0128). Each update and poll carries its
   * own time; these only fill the form.
   */
  church_update_retention_days: z.number().int().min(1).max(365).default(30),
  church_event_retention_days: z.number().int().min(1).max(3650).nullable().default(60),
  poll_retention_days: z.number().int().min(1).max(365).default(7),
  /** Who sees the names on an anonymous poll, besides the Owner (0172). */
  poll_voters_seen_by: z.enum(['owner', 'admins', 'leads']).default('owner'),
  /** How many of a poll's most-picked options are lifted and marked; 0 is off (0181). */
  poll_top_count: z.number().int().min(0).max(5).default(2),
  /** Who sees them marked: the asker and Admins, and the team's Heads, or everyone (0181). */
  poll_top_seen_by: z.enum(['askers', 'leads', 'everyone']).default('askers'),
  /** Who besides the asker and Admins edits or deletes: the poll's team Heads, or nobody (0181). */
  poll_managed_by: z.enum(['askers', 'leads']).default('leads'),
  /*
   * Overwatch (0187): which pages it may open (page → open; a page not
   * named is open), which lib/overwatch reads. What it may do is its
   * cells in the grid (0214).
   */
  overwatch_pages: z.record(z.string(), z.boolean()).catch({ volunteers: false }).default({ volunteers: false }),
  /*
   * Clock in (0191): how early it opens before somebody's call time (and
   * their reminder goes out), how near and how sure a phone must be, who
   * clocks in besides the rota, and how long it is all kept. lib/clockIn
   * reads them. Who sees the page and who approves are the grid's (0209,
   * 0213).
   */
  clock_in_lead_minutes: z.number().int().min(0).max(240).default(5),
  clock_in_radius_m: z.number().int().min(20).max(2000).default(100),
  clock_in_accuracy_m: z.number().int().min(5).max(1000).default(50),
  clock_in_include_yes: z.boolean().default(false),
  /** On my way (0337): people due in tell their team when they will arrive, and are asked at their call time. */
  clock_in_on_my_way: z.boolean().default(true),
  // How much of the account to pay into an expense claim email shows (0347).
  expense_claim_email_bank: z.enum(['none', 'last4', 'full']).default('last4'),
  /** Pence a mile for a journey on an expense claim (0403): HMRC's approved mileage rates out of the box. */
  mileage_car_pence: z.number().int().min(1).max(200).default(45),
  mileage_car_after_pence: z.number().int().min(1).max(200).default(25),
  /** Car miles in a tax year at the first rate, before the second. */
  mileage_car_after_miles: z.number().int().min(100).max(100000).default(10000),
  mileage_passenger_pence: z.number().int().min(0).max(50).default(5),
  mileage_motorcycle_pence: z.number().int().min(1).max(200).default(24),
  mileage_bicycle_pence: z.number().int().min(1).max(200).default(20),
  /** Four weeks out of the box (0280): what is kept is what the Clock In page can show. */
  clock_in_retention_days: z.number().int().min(1).max(365).default(28),
  /** This long after the call time or more is late: red, and at the top of the day's list (0280). */
  clock_in_late_minutes: z.number().int().min(1).max(240).default(30),
  prayer_closed_retention_days: z.number().int().min(1).max(365).default(30),
  /** Null: testimonies are kept until somebody removes them. */
  prayer_testimony_retention_days: z.number().int().min(1).max(3650).nullable().default(30),
  /** Done and Won't-do feedback, after it was settled (0124). Null is for ever. */
  feedback_retention_days: z.number().int().min(1).max(3650).nullable().default(14),
  /** Days after an event's last date before its orders' names, emails and phones are blanked (0245). Null is for ever. */
  registration_retention_days: z.number().int().min(1).max(3650).nullable().default(90),
  /** Each person's bell keeps their newest this many (0128). */
  notification_keep_count: z.number().int().min(5).max(50).default(10),
  /** The day the sent-alerts record clears, 00:00 UTC (0128). Null never. */
  alert_clear_dow: z.number().int().min(0).max(6).nullable().default(2),
  call_time_notice_dow: z.number().int().min(0).max(6).nullable().default(6),
  call_time_notice_time: z.string().default('20:00:00'),
  /** Days a service, and everything about it, is kept after its date (0128). */
  service_retention_days: z.number().int().min(7).max(365).default(14),
  /** Days a deleted claim, call request, diary entry, guest pastor or visit waits in Recently deleted (0373). */
  recycle_bin_days: z.number().int().min(1).max(365).default(30),
  /** Months a church card's record is kept (0448); null is for ever. Only the Owner changes it, on the card's own page. */
  church_card_keep_months: z.number().int().min(1).max(240).nullable().default(null),
  /** Other links a purchase request may carry, beside the one to buy from (0451). */
  purchase_links_max: z.number().int().min(1).max(30).default(10),
  /** Seconds a message at the bottom of the screen stays, at the least (0399). */
  toast_seconds: z.number().int().min(2).max(20).default(3),
  /** The day and hour stage layouts for held services clear, church time (0155). Null day never. */
  stage_clear_dow: z.number().int().min(0).max(6).nullable().default(2),
  stage_clear_hour: z.number().int().min(0).max(23).default(3),
})
export type AppSettings = z.infer<typeof appSettingsSchema>

export const DEFAULT_SETTINGS: AppSettings = {
  rota_window_days: 7,
  always_show_my_services: true,
  planner_upcoming_limit: 6,
  planner_upcoming_days: 21,
  lead_in_minutes: 30,
  run_out_minutes: 15,
  edit_grace_minutes: 60,
  after_service_checklist_minutes: 120,
  after_service_checklist_until_approved: true,
  after_service_checklist_opens_minutes: 20,
  issues_raise_scope: 'team',
  issue_retention_days: 14,
  issue_open_minutes_before: 60,
  issue_close_minutes_after: 120,
  debrief_open_minutes_after: 720,
  debrief_retention_days: 14,
  board_clear_dow: 2,
  logo_url: null,
  video_tutorial_url: null,
  timezone: 'Europe/London',
  availability_closes_time: '23:59:00',
  availability_closes_mode: 'clock',
  availability_closes_hours: 12,
  availability_reminder_hours: 24,
  availability_closed_notice: true,
  coordinator_color: null,
  display: {},
  notification_retention_days: null,
  team_chat_retention_days: 30,
  church_update_retention_days: 30,
  church_event_retention_days: 60,
  poll_retention_days: 7,
  poll_voters_seen_by: 'owner',
  poll_top_count: 2,
  poll_top_seen_by: 'askers',
  poll_managed_by: 'leads',
  overwatch_pages: { volunteers: false },
  clock_in_lead_minutes: 5,
  clock_in_radius_m: 100,
  clock_in_accuracy_m: 50,
  clock_in_include_yes: false,
  clock_in_on_my_way: true,
  expense_claim_email_bank: 'last4',
  mileage_car_pence: 45,
  mileage_car_after_pence: 25,
  mileage_car_after_miles: 10000,
  mileage_passenger_pence: 5,
  mileage_motorcycle_pence: 24,
  mileage_bicycle_pence: 20,
  clock_in_retention_days: 28,
  clock_in_late_minutes: 30,
  prayer_closed_retention_days: 30,
  prayer_testimony_retention_days: 30,
  feedback_retention_days: 14,
  registration_retention_days: 90,
  notification_keep_count: 10,
  alert_clear_dow: 2,
  call_time_notice_dow: 6,
  call_time_notice_time: '20:00:00',
  service_retention_days: 14,
  recycle_bin_days: 30,
  church_card_keep_months: null,
  purchase_links_max: 10,
  toast_seconds: 3,
  stage_clear_dow: 2,
  stage_clear_hour: 3,
}

export const SETTINGS_KEY = ['app-settings']

/**
 * Every column the schema knows, read in one go. It was a list kept by
 * hand beside the schema, and the two fell out of step: the stage clear
 * day and hour were in the schema and not the list, so the page always
 * read them as their defaults — a change saved, the page read it back as
 * the default, and its Save bar said "Not saved yet" for ever. Built from
 * the schema, a new setting cannot be left out.
 */
export const SETTINGS_COLUMNS = Object.keys(appSettingsSchema.shape).join(', ')

/**
 * Change some of the church's settings, and know that it happened. A
 * write row security refuses is not an error to Postgres — it changes
 * nothing and says so with no rows — so without asking for the row back
 * the page said "Saved" and nothing had. Every settings write goes here.
 */
export async function updateSettings(patch: Partial<AppSettings>): Promise<void> {
  const { data, error } = await supabase.from('app_settings').update(patch).eq('id', true).select('id')
  if (error) throw error
  if (!data || data.length === 0) throw new Error('That was not saved: changing these settings is not open to you.')
}

export async function fetchAppSettings(): Promise<AppSettings> {
  const { data, error } = await supabase
    .from('app_settings')
    .select(SETTINGS_COLUMNS)
    .maybeSingle()
  if (error) throw error
  // No row is not an error worth stopping a page for: the app has working
  // defaults, and a rota that will not draw is worse than one drawn to the
  // numbers it shipped with.
  return data ? appSettingsSchema.parse(data) : DEFAULT_SETTINGS
}

/**
 * Read anywhere. Cached for the session and never refetched on its own —
 * these change when an Admin changes them, which invalidates the key.
 */
export function useAppSettings(): AppSettings {
  return useAppSettingsState().settings
}

/**
 * The settings, and whether they are the church's yet or still the
 * defaults standing in. A page that would turn somebody away on a
 * setting waits for `settled`: the defaults are right for most churches,
 * and wrong for the one that has opened the rota to everybody.
 */
export function useAppSettingsState(): { settings: AppSettings; settled: boolean } {
  const query = useQuery({
    queryKey: SETTINGS_KEY,
    queryFn: fetchAppSettings,
    staleTime: 5 * 60_000,
  })
  return { settings: query.data ?? DEFAULT_SETTINGS, settled: query.isSuccess || query.isError }
}

/** The screens' preferences, every key filled in. */
export function useDisplay(): Display {
  const { display } = useAppSettings()
  return useMemo(() => readDisplay(display), [display])
}

/** Sunday first, the way both Postgres and JavaScript count. */
export const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]
