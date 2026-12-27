# Configuring the app from Settings

What an Admin can change, where it is stored, and what enforces it. This is the
design note for migration 0123 and the Settings rooms built on it. Keep it
current when a new setting is added.

## The principle

Everything a church might reasonably disagree with us about is a setting, not
a constant. But a setting has to be **honest about what it does**. There are
two kinds, and the Settings pages say which one each control is:

| Kind | Stored in | Who obeys it | Example |
|---|---|---|---|
| **A rule** | a typed `app_settings` column, with a check constraint | the database — RLS policies and nightly jobs read it | who may read the message board; how long chat is kept |
| **A preference for the screens** | `app_settings.display` (jsonb, validated by `lib/display.ts`) | only the app's pages | how many service days the Dashboard lists; whether Finished starts open |

A rule changed in Settings changes what the API returns. A display preference
changes only what is drawn. The Access room marks every page **Enforced by the
database** or **Hides the page**, so nobody mistakes the second for the first.

Admins (and the Owner) can always open everything. No setting can lock an Admin
out of a page, because an Admin is how a wrong setting gets put right.

## 1. Profiles and pages — the grid's `page.*` rows

Four profiles, the same four "View as" previews:

| Level | Who |
|---|---|
| `everyone` | anybody signed in — a Church Member and up |
| `team` | on at least one team (member, Head or Assisting Head) |
| `leads` | Head or Assisting Head of any team |
| `admins` | Admins and the Owner only |

Each page with a choice is a row of the permission grid since 0215,
`page.<key>` (a hyphen becomes an underscore), and its level is its cells, one
for each rung: a Church Member's (open to everyone), a Team Member's (open to
teams), a Team Head's and Assisting Head's (kept to Heads) and an Admin's (kept
to the Admins; closed there too, the Owner alone — 0274). A Team Coordinator
opens a page as the Team Member they are. Since 0277 every page but the
Dashboard has a choice: each one below also offers **admins** and **owner**,
which the table leaves out. Page by Page still offers levels and writes the
cells; `can_open_page()` asks `may()`, so a grant of `page.<key>` opens a page
to one person or a whole team whatever its level. Until 0215 the levels were
`app_settings.page_access` (a page key to the lowest level that may open it),
dropped in 0217. Each page allows only the levels the database can actually
honour (`PAGE_RULES` in `lib/pageAccess.ts`, mirrored by the `page.*` cells):

| Page | Default | Choices | Enforced by |
|---|---|---|---|
| Dashboard | everyone | not a choice | — (where everybody lands) |
| Service Planner | everyone | everyone · team · leads | the page (services also feed the Dashboard) |
| Availability | team | team · leads (0277) | the page (you answer for a team, so never a Church Member's) |
| Team Rota | team | everyone · team · leads (0277) | the database (`rota_assignments`, call times, readiness) — opening it is a widening only, because other team pages read the same rows |
| Checklists | team | team · leads (0277) | the page |
| Set Lists | everyone | everyone · team · leads | the page |
| Debriefs | team | team · leads | the database (`service_debriefs`, items) |
| Issues | — | set by "Who can raise one", under Issues in Page by Page | the database (`may_raise_issue`) |
| Messages | team | everyone · team · leads | the database (`messages`) |
| Team Chat | team | team · leads (0277) | the page (each room is per team, in the database) |
| Church Updates | everyone | everyone · team · leads | the database (`church_updates`) |
| Polls | everyone | everyone · team · leads (0277) | the database (`team_polls` and its options and votes; on an anonymous poll the answer rows reach only their own voter and whoever `poll_voters_seen_by` names — the Owner always, 0172) |
| Events | everyone | everyone · team · leads | the database (`church_events`) |
| Giving | everyone | everyone · team · leads | the database (the three giving tables and the `giving` bucket) |
| Teams | team | everyone · team · leads (0277) | the page |
| Volunteers | admins | team · leads · admins · owner (0277) | the page, and the reads it needs: who holds which role and who is on which team follow `can_open_page(…, 'volunteers')`. Each thing done on it is its own row (`people.*`) |
| Songs | everyone | everyone · team · leads (0277) | the page |
| Feedback | — | by its own rows (0277): `feedback.send` (anybody on a team out of the box) and `feedback.manage` (the Owner alone out of the box) | the database (`submit_feedback`, `mark_feedback`, `app_feedback`'s read policy) |
| Inventory | team | team · leads | the database (the four inventory tables and the `inventory-docs` bucket) |
| Stage Layout | everyone | everyone · team · leads | the database (layouts, blocks, comments, log). Who may *draw* is the grid's `stage.*` rows, given to teams from Settings › Stage Layout (`stage_may()` asks `may()`, 0212) |

SQL: `page_level(text)`, `is_a_lead(uuid)`, `can_open_page(uuid, text)`. The
affected SELECT policies call `can_open_page` through a sub-select so it is
evaluated once per query, not once per row. With every key at its default,
each rewritten policy returns exactly the rows it returned before (dry-run in
0123's notes).

On the screen: `NAV_ITEMS` entries carry a `page` key instead of
`teamOnly`/`adminOnly`; the menu, the dock, the search and the route guard
(`PageRoute`, which replaces `TeamOnlyRoute`) all ask `canOpenPage()`.

### A team's own rules — `department_permissions` (0162)

The grid (`permission_catalog` × `role_permissions`) is the church's: one
answer per profile for every team. A team can be given rules of its own:
`department_permissions (department_id, role_key, capability, reach)` holds
only the cells a team set differently. `may(uid, cap, dept, …)` reads
`permission_reach(role, cap, dept)` — the team's cell for `dept` if it set one
the catalog still offers, otherwise the church's. Only the profiles whose
"team" is a particular team can have one (head, assistant, coordinator,
member), only for a capability the catalog offers that profile at `team`, and
no wider than the team (`none`, `own`, `team`): "everywhere" stays the
church's. `set_permissions()` takes the same change with a `department`; a
null `reach` gives the cell back to the church. `restore_permission_defaults()`
clears the teams' rules with the church's.

Head and Assisting Head are two profiles since 0162 (`head`, `assistant`).
The assistant's catalog copies the head's line for line, and the church's own
changes to the head's cells were copied across on apply, so nothing changed
for anybody until the two are set apart. The fixed rows (policies that read
`is_dept_head()`) still treat the two as one; the grid says so.

## 2. How long things are kept — retention columns

The church's rules since 0128–0132. A job does every deleting:
`apply_retention()` nightly at 03:00 UTC, `clear_message_board_if_due()` and
`clear_sent_alerts_if_due()` at 00:00 UTC, the debrief and issue jobs at 02:30
and 02:45, `expire_timed_posts()` hourly at :05, and `prune_platform_logs()`
on Tuesdays at 03:30.

| What | Rule | Setting (default) |
|---|---|---|
| Services, and everything about them (running order, rota, availability, ticks, set list, readiness, debrief, every issue, polls about the service) | deleted N days after the service date | `service_retention_days` (14) |
| Debrief minutes | N days after the service — never longer than the service | `debrief_retention_days` (14) |
| Resolved issues | N days after being marked — never longer than the service | `issue_retention_days` (14) |
| Bell notifications | each person keeps their newest N read rows; unread rows stay until read, up to a ceiling of 5×N (never under 50), and only one board-post notice per person (trigger on insert, and nightly) | `notification_keep_count` (10) |
| …and optionally by age | older than N days | `notification_retention_days` (for ever) |
| Team chat | each post N days after it was written | `team_chat_retention_days` (30) |
| Message board + activity feed | weekly, on the clear day | `board_clear_dow` (Tuesday) |
| Sent-alerts record | weekly, on its own day; null never | `alert_clear_dow` (Tuesday) |
| Church Updates | at each update's own `ends_at` — required; pinned too | `church_update_retention_days` = the form's default end (30) |
| Polls | at each poll's own `clears_at`, never before its deadline | `poll_retention_days` = the form's default, after the deadline (7) |
| Settled feedback | N days after Done / Won't do | `feedback_retention_days` (14) |
| Registrations: the name, email, phone, attendee names and notes on every order of an event | blanked N days after the event's last date (`registration_anonymise()`, nightly at 03:35); null never. Somebody still owed a refund is left until it is marked as sent. The order, its code and its sums stay until the event is deleted | `registration_retention_days` (90) |
| Stage layouts of services already held, with their comments and log | weekly, on a day and hour in church time (`clear_stage_layouts_if_due()`, hourly at :10); null day never. Templates stay. | `stage_clear_dow` (Tuesday), `stage_clear_hour` (03:00) |
| Supabase's own logs (`supabase_functions.hooks`, `cron.job_run_details`) | a week | fixed |
| Errors people's devices reported (`client_errors`), and timed jobs and pushes that failed (`health_events`) — Settings › App Health | thirty days after each was last seen (`delete_old_health_records()`, nightly at 03:40) | fixed |
| The keys of saves already carried out, with their answers (`request_keys`), so the same save sent again is answered and not repeated | an hour (`delete_old_request_keys()`, hourly at :47) | fixed |

An update past its end and a poll past its clear time are hidden by their
select policies at once; the hourly job frees the rows. `alert_retention_days`
is retired (kept null, unread).

Kept until somebody deletes them: inventory, invitations (an Admin can remove
an accepted one's record), join requests (an Admin can clear answered ones),
guests, events, uploaded files, and setup.

Upload limits, per file, enforced by the buckets and checked by the
uploaders (`lib/uploadLimits.ts`): logo 2 MB, Giving QR 2 MB, handbook
10 MB, inventory document 5 MB, profile photo 2 MB.

Each has its sentence in `lib/lifespan.ts`, so the page that loses things says
so; the Finished services heading on every service page counts down to the
oldest one going (`ServiceSections`).

## 3. Display preferences — `app_settings.display`

One jsonb object; every key optional, every key has a default in
`DISPLAY_DEFAULTS`, unknown keys are ignored, so an old app and a new row (or
the reverse) never break each other.

| Key | Default | What it changes |
|---|---|---|
| `dashboard.serviceDays` | 1 | how many service days ahead the Dashboard lists |
| `dashboard.openNext` | `auto` | the next service's card: `auto` (open on the day), `always`, `never` |
| `dashboard.show.*` | all on | Today's events, Teams ready, Readiness, Availability, Turnout, Activity |
| `lists.upcomingOpen` | false | Upcoming services start open, on every service page |
| `lists.finishedOpen` | false | Finished services start open (a page still opens it when something in it can be written to) |
| `windows.setListDays` | 21 | how far ahead Set Lists looks |
| `windows.debriefAheadDays` | 21 | how far ahead Debriefs lists services |
| `windows.availabilityDays` | 21 | how far ahead Availability asks |
| `windows.diaryPastDays` | 365 | how far back Events keeps past events on screen |
| `windows.invitationStaleDays` | 14 | when an unanswered invitation reads as stale |

## 4. Where it lives in Settings

| Room | Holds |
|---|---|
| Page by Page | one section per page of the app, in the menu's order (Serving as its three tabs; the bell, Send an alert and the app itself last): the page's own settings from the catalog (`lib/settingsCatalog`, filed by `affects`), links to the rooms with its own controls, who can open it, **Team by team** — a card per team, folded to what each of its profiles may do here, open to a grid of the page's rules against Head · Assisting Head · Coordinator · Team Member, each cell the team's own choice or "As the church" (0162) — and the church-wide rule every team follows unless it sets its own. One Save for settings, opening rules and permissions; `#rota` opens a page's section. *Copy one team's rules to another*, at the foot, makes one team's own rules another's on every page at once — as a draft, with what saving would do. Every clock in §2 and everything in §3 is here, under its pages; *The app itself* also lists what is kept on purpose and the upload limits. (Timings, Data & Retention and Dashboard & Lists were rooms of their own until they folded in here; their addresses land on it.) |
| Access & Privileges | **By role** (the whole grid a profile at a time; Compare all shows the rows the church sets, the rows the app sets folded; before Save, here and in Page by Page, *What saving would do* names who each pending change lets do more and who less — `lib/changePreview.ts`, asking every person what By person asks of one; *Start from a preset* drafts the whole grid for the five team-facing profiles as Strict — never more than the defaults — Balanced — the defaults — or Open — never less — leaving Admins, Overwatch, Pastors, page opening and teams' own rules alone, `lib/presets.ts`) · **By person** (one person's pages, actions and grants, each with its reason; one thing more given by name, for good or until a day — a grant with an end date ends on its own, 0218; opened on somebody by `?tab=person&person=<id>`, as Volunteers and History link) · **By team** (who is on a team, what its Heads and people may do on it page by page — the church's rule or the team's own, each page linking to where it is changed — and what the team has been given, where a team is given one thing more, for everybody on it or its Heads alone, for good or until a day, or has it taken back — and, before Give, *What saving would do* for that grant, as By person and the Clock in, Prayer and Stage Layout rooms show it too, `lib/grantPreview.ts`) · **Pages** (to look at, not to set: who can open each, with a preview of each profile's menu; each page's *Change* opens its section of Page by Page, where the choice is made) · **History** (every change to the grid, a team's own rules or a grant, newest first, with who made it — `permission_changes`, written by triggers since 0216; searched by name, team or action and narrowed to one kind; *Put it back* says the rule before a change again, which is a change of its own, logged) |
| Stage Layout | which teams may add · edit · delete · comment · keep templates (grants of the grid's `stage.*` rows, 0212); the **areas** every service's workspace is made of (`stage_areas`: name, size, edge labels, order — Stage and Audience to begin with, stacked top to bottom); template requests waiting for an Admin; the template library (the whole workspace, with each block's corners and picture, 0160); the clear day and hour. Locking a block (Admin/Owner only) and answering asks to move one happen on the stage page itself; a locked block is nobody's to change until it is unlocked, the Admin's included, and a template or a clear over one is refused (0157, 0159) |
| Team Rota · Giving · Menu | unchanged |

Each room saves only its own columns (`useSettingsDraft(keys)`), so two Admins
in two rooms can never undo each other's changes — the bug the old whole-row
save had to dodge for `coordinator_color`.

### Who may open each room, and change what is in it (0277)

Every room is a row in the permission grid, under **Settings & the keys** in
Access & Privileges, so it can be given to a role, to a team or to one person.
Each starts where it was fixed: the church's rooms with every Admin, four with
nobody but the Owner — who always may, whatever the grid says.

| Room | Permission | Out of the box | What the database guards |
|---|---|---|---|
| Access & Privileges | `app.permissions` | Admins | `set_permissions()`, `set_permission_grants()`, `set_permission_blocks()`, the History log |
| Page by Page | `settings.pages` | Admins | every column of `app_settings` not named below; grants of `planner.*` |
| General | `settings.general` | Admins | `timezone`, `notification_keep_count`, `notification_retention_days` |
| Menu | `settings.menu` | Admins | `nav_layout` |
| Overwatch | `settings.overwatch` | Admins | `overwatch_pages`; Overwatch's five own cells |
| Team Rota | `settings.rota` | Admins | `coordinator_color`, `rota_tags` |
| Stage Layout | `settings.stage` | Admins | `stage_clear_*`, `stage_areas`, template requests; grants of `stage.*` |
| Clock in | `settings.clockin` | Admins | `clock_in_*`, `clock_in_place`; grants of `clockin.*` |
| Prayer | `settings.prayer` | Admins | `prayer_*`; grants of `prayer.*` |
| Giving | `give.edit` | Admins | the three giving tables |
| Send an Alert | `msg.alert` | Admins | `send_announcement()` |
| Onboarding | `people.onboard` | Admins | `may_onboard()` |
| App Logo | `settings.logo` | the Owner | `logo_url`, the `branding` bucket |
| Video Tutorial | `settings.video` | the Owner | `video_tutorial_url` |
| Feedback | `settings.feedback` | the Owner | `feedback_retention_days` |
| App Health | `settings.health` | the Owner | reads `client_errors`, `health_events` and `health_overview()`; may put rows away; is who `health_daily_note()` tells |
| Erase Data | `settings.erase` | the Owner | `admin_reset_data()` — which never removes the Owner's account |

`app_setting_rooms(column)` is the column-to-room map; the
`app_settings_guard_rooms` trigger checks every changed column against it. A
room that lists rights by team and by person gives out its own
(`permission_room()`), so a room given to somebody is a room they can run.
Profile, Appearance and Notifications are your own and have no row.
