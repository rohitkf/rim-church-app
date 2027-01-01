/**
 * Which tables are worth watching, and what goes stale when they change.
 *
 * The app fetched everything once, when a page mounted, and then sat
 * still. A head assigning somebody to Camera 2 saw it; the person being
 * assigned did not, until they refreshed or came back to the tab. On a
 * Sunday morning that is the difference between a rota and a rumour: the
 * running order moves, a session is skipped, twenty minutes are granted —
 * and every screen except the one that did it is describing a service
 * that has stopped happening.
 *
 * Four things were already live (the activity feed, the bell, team chat
 * and the board) because each was written with its own subscription. This
 * is the rest of it, said once: table on the left, the queries that were
 * reading it on the right. Since 0202 the activity feed and team chat are
 * here too; only the bell keeps a channel of its own, because it shows the
 * notification itself.
 *
 * Every table here has a `<table>_live` trigger (0202) that says the
 * table changed. `liveTriggers.test.ts` checks the two lists agree.
 *
 * Keys are prefixes. TanStack matches them from the front, so `['rota']`
 * covers `['rota', serviceId]` and every other id under it, which is what
 * makes a list like this maintainable — a new query under an existing
 * prefix is live the day it is written, without touching this file.
 *
 * The mapping is deliberately generous. Invalidating a query nobody is
 * looking at costs nothing: TanStack refetches only what is mounted and
 * marks the rest stale for whenever it is next needed. Missing one costs
 * somebody a wrong answer.
 */

export interface LiveTable {
  table: string
  /** Query key prefixes to invalidate when a row changes. */
  keys: string[]
}

export const LIVE_TABLES: LiveTable[] = [
  /* ---- the Sunday itself ------------------------------------------ */
  {
    table: 'services',
    keys: [
      'services',
      // A service dated before today that is still on (lib/useServiceDay): ending it, or moving its day, is seen at once.
      'services-still-on',
      // The kinds of service somebody can be permanent at (0282).
      'service-kinds',
      'my-requests',
      'service',
      'my-rota-services',
      'dashboard-service-starts',
      'planner-index-sessions',
      'finished-service-sessions',
      'search-index',
    ],
  },
  {
    // An ask to change an answer after the deadline, and the head's
    // answer to it — two screens that have to agree.
    table: 'availability_change_requests',
    keys: ['availability-requests', 'availability', 'rota', 'my-requests'],
  },
  {
    // Who is taking each session. Its own table since a session can be
    // shared, so a name going on one is a row here rather than a change
    // to the session itself.
    table: 'service_session_assignees',
    // And the sessions somebody is on, on their own Dashboard (0339): put on one, they see it there.
    keys: ['service-sessions', 'rota-service-sessions', 'finished-service-sessions', 'my-sessions', 'session-person-notes'],
  },
  {
    // A note for one person about a session they are on (0339). The message
    // says the table moved and nothing of what was written; the refetch goes
    // through the read rule, which is that person and whoever could write it.
    table: 'session_person_notes',
    keys: ['my-sessions', 'session-person-notes'],
  },
  {
    // What a Pastor said about a session (0308): whoever may read it sees
    // it arrive without refreshing. The message says the table moved and
    // nothing of what was said; the refetch goes through the read policy.
    table: 'service_session_comments',
    keys: ['session-comments'],
  },
  {
    // The one that moves while people are watching: start it, skip it,
    // grant it ten minutes, and every following session shifts.
    table: 'service_sessions',
    keys: [
      'service-sessions',
      'rota-service-sessions',
      'planner-index-sessions',
      'finished-service-sessions',
      'dashboard-service-starts',
      'availability-service-starts',
      'service',
      // A session moved or skipped is news to whoever is on it (0339).
      'my-sessions',
    ],
  },
  { table: 'guests', keys: ['guests'] },
  { table: 'set_list_items', keys: ['set-list-items'] },
  { table: 'church_events', keys: ['church-events'] },
  /* ---- registrations (0244): the Owner's screens, as orders come in ---- */
  { table: 'registration_events', keys: ['registrations'] },
  { table: 'registration_event_dates', keys: ['registrations'] },
  { table: 'registration_event_agenda', keys: ['registrations'] },
  { table: 'registration_ticket_types', keys: ['registrations'] },
  { table: 'registration_promo_codes', keys: ['registrations'] },
  { table: 'registration_invites', keys: ['registrations'] },
  { table: 'registration_orders', keys: ['registrations', 'my-requests'] },
  { table: 'service_templates', keys: ['service-templates'] },
  { table: 'service_series', keys: ['service-series'] },
  { table: 'service_template_sessions', keys: ['service-templates'] },
  // The church's sessions to pick from (0402), offered in the planner and the template editor.
  { table: 'session_kinds', keys: ['session-kinds'] },
  // What a template says to do in each session (0341): read on a Dashboard and in the running order.
  // Today's wishes (0342): a count on the Dashboard moves as people wish. The message says the table moved, nothing more.
  { table: 'celebration_wishes', keys: ['celebration-wishes'] },
  // Expense claims (0343): a step, an answer or a receipt shows on everybody's page who reads it.
  { table: 'expense_claims', keys: ['expense-claims', 'my-requests'] },
  { table: 'expense_claim_files', keys: ['expense-claims'] },
  { table: 'expense_claim_events', keys: ['expense-claims'] },
  { table: 'expense_claim_items', keys: ['expense-claims'] },
  { table: 'purchase_request_files', keys: ['purchase-requests'] },
  { table: 'purchase_request_events', keys: ['purchase-requests', 'my-requests'] },
  // The church card (0447): whoever is being given it is asked at once, and so is whoever is waiting for their answer.
  { table: 'church_cards', keys: ['church-card'] },
  { table: 'church_card_offers', keys: ['church-card', 'my-requests'] },
  { table: 'church_card_events', keys: ['church-card'] },
  { table: 'church_staff', keys: ['staff-rota'] },
  { table: 'staff_shifts', keys: ['staff-rota'] },
  { table: 'staff_weeks', keys: ['staff-rota'] },
  // Call Requests (0353): a request asked or taken shows at once; the Dashboard's reminders read them too.
  { table: 'call_requests', keys: ['call-requests', 'my-requests'] },
  { table: 'call_request_events', keys: ['call-requests'] },
  { table: 'call_categories', keys: ['call-requests'] },
  // The Pastor's Diary (0354), on the phone and the computer alike.
  { table: 'diary_entries', keys: ['pastor-diary'] },
  // Meetings asked for in it (0362): the asker's screen and the keeper's.
  { table: 'diary_bookings', keys: ['pastor-diary', 'my-requests'] },
  // The guest pastors directory (0366).
  { table: 'guest_pastors', keys: ['guest-pastors', 'my-requests'] },
  { table: 'guest_pastor_visits', keys: ['guest-pastors'] },
  { table: 'guest_pastor_talks', keys: ['guest-pastors'] },
  { table: 'guest_pastor_money', keys: ['guest-pastors'] },
  { table: 'guest_pastor_files', keys: ['guest-pastors'] },
  { table: 'guest_pastor_mail', keys: ['guest-pastors'] },
  // Giving records and Gift Aid (0364): the keepers' page, and a member's own on the Giving page.
  { table: 'givers', keys: ['giving-records'] },
  { table: 'gift_aid_declarations', keys: ['giving-records'] },
  { table: 'gift_aid_claims', keys: ['giving-records'] },
  { table: 'gifts', keys: ['giving-records'] },
  // The small donations scheme (0391): collections and the claims on them, under Gift Aid on Giving Records.
  { table: 'giving_collections', keys: ['giving-records'] },
  // What a giver says they gave (0395): the keeper's list, and the giver's own.
  { table: 'gift_reports', keys: ['giving-records'] },
  { table: 'giving_small_claims', keys: ['giving-records'] },
  // The church's claim categories (0352): its name and whether a receipt is expected show on every claim.
  { table: 'expense_claim_categories', keys: ['expense-claims'] },
  { table: 'expense_claim_email_to', keys: ['expense-claim-emails'] },
  { table: 'expense_claim_file_emails', keys: ['expense-claims'] },
  { table: 'service_template_descriptions', keys: ['service-templates', 'my-sessions', 'session-person-notes'] },
  // Which of a template's sessions take their leaders from a rota (0376): the template editor, and the planner's own choice.
  { table: 'service_template_follows', keys: ['service-templates'] },
  // Which teams' rotas a service shows at the foot of its running order (0406).
  { table: 'service_rota_teams', keys: ['service-rotas'] },

  /* ---- who is on, and whether they have done it ------------------- */
  {
    table: 'rota_assignments',
    keys: [
      'rota',
      // Put on a team's rota, the sessions that team is in are on their Dashboard (0376).
      'my-sessions',
      // And the rotas a service shows under its running order (0406).
      'service-rotas',
      'rota-assignments',
      'dashboard-rota',
      'dashboard-rosters',
      'my-rota-services',
      'checklist-assignments',
      'rota-progress',
      'service-flow-assignment',
      'team-coordinator',
      'search-index',
      'person-access',
    ],
  },
  { table: 'rota_release_requests', keys: ['rota-requests', 'my-requests'] },
  { table: 'rota_checklist_progress', keys: ['rota-progress', 'dashboard-rosters'] },
  { table: 'checklist_items', keys: ['checklist-items', 'dashboard-rosters'] },
  { table: 'checklists', keys: ['checklist-id', 'checklist-items'] },
  {
    table: 'availability',
    keys: ['availability', 'availability-members', 'dashboard-rosters', 'rota-members', 'my-requests'],
  },
  { table: 'attendance', keys: ['dashboard-rosters', 'availability'] },
  { table: 'department_call_times', keys: ['call-times'] },

  /* ---- teams and the people on them ------------------------------- */
  {
    table: 'department_members',
    keys: [
      'department-members',
      // Who can be made permanent on a role (0282).
      'team-people',
      'my-requests',
      'department-members-sensitive',
      'department-core-members',
      'own-memberships',
      'team-headcounts',
      'volunteer-memberships',
      'rota-members',
      'team-board-roster',
      'dashboard-rosters',
      'volunteers',
      'person-access',
    ],
  },
  { table: 'departments', keys: ['departments', 'department', 'own-memberships', 'search-index', 'my-requests'] },
  // The names teams are kept under (0456).
  { table: 'team_groups', keys: ['team-groups'] },
  { table: 'department_roles', keys: ['department-roles', 'team-coordinator'] },
  // Who is permanent on a role (0282); the rota follows by its own table.
  { table: 'department_role_permanents', keys: ['role-permanents'] },
  { table: 'department_role_checklist_items', keys: ['role-checklist-items'] },
  { table: 'department_role_groups', keys: ['role-groups'] },
  { table: 'team_join_requests', keys: ['join-requests', 'my-requests'] },
  {
    // A privilege granted or taken away changes what the page is even
    // allowed to show, so this one matters more than most.
    table: 'user_roles',
    keys: ['user-roles', 'all-user-roles', 'department-grants', 'own-memberships', 'volunteers', 'person-access'],
  },
  {
    table: 'profiles',
    keys: [
      'volunteers',
      // Who is under 18 follows a date of birth (0321).
      'minors',
      // Everybody by name, for the Families and DBS pages (0326).
      'people-names',
      'profile-options',
      'mentionable-people',
      'announcement-people',
      'celebration-people',
      'diary-people',
      'rota-members',
      'search-index',
    ],
  },
  { table: 'invitations', keys: ['invitations'] },
  { table: 'ownership_transfers', keys: ['ownership-transfer', 'my-requests'] },

  /* ---- the store cupboard ----------------------------------------- */
  { table: 'inventory_items', keys: ['inventory-items', 'inventory-all', 'scanned-item'] },
  { table: 'inventory_categories', keys: ['inventory-categories'] },
  { table: 'inventory_events', keys: ['inventory-events'] },
  { table: 'inventory_documents', keys: ['inventory-documents'] },
  { table: 'purchase_requests', keys: ['purchase-requests', 'my-requests'] },

  /* ---- settings everyone reads ------------------------------------ */
  { table: 'app_settings', keys: ['app-settings', 'nav-layout', 'church-look', 'my-requests'] },
  // A notice posted, changed or ended, and with it whether the app is closed (0278).
  { table: 'app_notices', keys: ['app-notices', 'my-standing'] },
  // An account blocked or unblocked (0279): the People page for whoever is
  // looking at it, and where the person themselves stands.
  { table: 'account_blocks', keys: ['account-blocks', 'my-standing'] },
  { table: 'rota_tags', keys: ['rota-tags', 'rota'] },
  { table: 'rota_assignment_tags', keys: ['rota', 'rota-assignments', 'checklist-assignments'] },
  { table: 'service_team_readiness', keys: ['team-readiness'] },
  { table: 'giving_page', keys: ['giving'] },
  { table: 'giving_links', keys: ['giving'] },
  { table: 'giving_bank_accounts', keys: ['giving'] },
  { table: 'announcements', keys: ['announcements-sent', 'pending-alerts'] },
  { table: 'church_updates', keys: ['church-updates'] },
  // Raised, marked done, reopened: the list moves on every phone at once.
  { table: 'service_issues', keys: ['issues'] },
  // Sent, answered, taken back: the Admins' list moves as it happens.
  { table: 'app_feedback', keys: ['feedback'] },
  { table: 'church_feedback', keys: ['church-feedback'] },
  // Somebody registers, is put right or removed, and what the form says (0460).
  { table: 'newcomers', keys: ['newcomers'] },
  { table: 'newcomer_form', keys: ['newcomer-form'] },
  /* ---- clock in (0191–0194, published in 0199) ---------------------- */
  // A clock-in lands, is put right or approved: the page, the Dashboard's
  // button and its "still to arrive" move on every screen at once.
  {
    table: 'clock_ins',
    keys: ['clock-ins', 'clock-in-teams', 'clock-in-still-out', 'clock-in-arrivals', 'my-clock-in', 'availability', 'dashboard-rosters'],
  },
  { table: 'clock_in_history', keys: ['clock-in-history'] },
  { table: 'clock_in_requests', keys: ['clock-in-requests', 'my-clock-in', 'clock-in-still-out', 'my-requests'] },
  { table: 'clock_in_place', keys: ['clock-in-place', 'my-clock-in'] },
  // Prayer's tables are not here: nobody may read them row by row, so they
  // are live by a broadcast of their own (lib/usePrayerLive, 0199).
  /* ---- the stage (0155) ---------------------------------------------- */
  { table: 'stage_layouts', keys: ['stage'] },
  { table: 'stage_blocks', keys: ['stage'] },
  { table: 'stage_comments', keys: ['stage'] },
  { table: 'stage_layout_log', keys: ['stage'] },
  { table: 'stage_templates', keys: ['stage'] },
  { table: 'stage_template_requests', keys: ['stage', 'my-requests'] },
  { table: 'stage_areas', keys: ['stage'] },
  { table: 'stage_move_requests', keys: ['stage', 'my-requests'] },
  // A poll, its options and every answer: the bars move as people vote.
  { table: 'team_polls', keys: ['polls', 'my-requests'] },
  { table: 'team_poll_options', keys: ['polls'] },
  { table: 'team_poll_votes', keys: ['polls', 'my-requests'] },
  // A poll answered in the person's own words (0407).
  { table: 'team_poll_answers', keys: ['polls', 'my-requests'] },
  // A note under an option that asks for a detail (0409).
  { table: 'team_poll_option_notes', keys: ['polls'] },

  /* ---- people named to give the final approval (0410) ----------- */
  // Named, changed or taken off: their Checklists page and the Teams page's list follow.
  { table: 'checklist_final_approvers', keys: ['final-approvers'] },

  /* ---- guests on a team, and what they answered (0166, 0167) ------ */
  {
    table: 'department_guests',
    keys: ['department-guests', 'rota-team-guests', 'availability-team-guests', 'rota', 'availability', 'search-index'],
  },
  { table: 'guest_availability', keys: ['availability', 'rota', 'dashboard-rosters'] },
  { table: 'guest_availability_history', keys: ['availability'] },
  {
    table: 'guest_rota_assignments',
    keys: ['rota', 'rota-assignments', 'dashboard-rota', 'dashboard-rosters', 'checklist-assignments', 'rota-progress', 'service-rotas'],
  },
  { table: 'availability_history', keys: ['availability'] },

  /* ---- families, the permission grid, the tour (0149, 0162, 0153) -- */
  { table: 'households', keys: ['family'] },
  // Two people in one household, married: the Dashboard's anniversaries.
  { table: 'household_members', keys: ['family', 'married-couples'] },
  { table: 'family_link_requests', keys: ['family', 'my-requests'] },
  // The details behind a DBS yes, and whether somebody has checked them (0324).
  { table: 'dbs_details', keys: ['dbs', 'dbs-rows', 'dbs-standings', 'my-requests'] },
  // A rule changed in Settings reaches every open page: what a Head may
  // do, and what a page even shows, follows the grid.
  { table: 'role_permissions', keys: ['role-permissions'] },
  { table: 'department_permissions', keys: ['role-permissions'] },
  { table: 'permission_grants', keys: ['role-permissions', 'person-access', 'stage'] },
  { table: 'permission_blocks', keys: ['role-permissions', 'person-access', 'stage'] },
  { table: 'onboarding', keys: ['onboarding', 'onboarding-people'] },

  /* ---- the message board and debriefs ------------------------------ */
  // Both were in the publication all along; nothing on screen was
  // listening, so a post or a debrief item showed up only on a reload.
  { table: 'messages', keys: ['messages', 'search-written'] },
  { table: 'service_debriefs', keys: ['service-debriefs'] },
  { table: 'service_debrief_items', keys: ['service-debriefs'] },

  /* ---- the Dashboard's reminders ----------------------------------- */
  // my_open_requests (0183) reads the tables above that carry
  // 'my-requests', and this one. The bell keeps its own channel for new
  // notifications; this is for the reminder that goes when one is read or
  // answered.
  { table: 'notifications', keys: ['my-requests'] },

  /* ---- the activity feed and team chat ------------------------------ */
  // Each had its own subscription, filtered to one service or one team.
  // The broadcast says only which table moved (0202), so every open feed
  // and room checks itself; each is one small query.
  { table: 'activity', keys: ['activity'] },
  { table: 'team_messages', keys: ['team-messages'] },
]

/** Every key a change to `table` makes stale. Empty for one we don't watch. */
export function keysFor(table: string): string[] {
  return LIVE_TABLES.find((t) => t.table === table)?.keys ?? []
}
