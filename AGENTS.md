# AGENTS.md

Instructions for anyone — person or coding agent — working in this
repository. `CLAUDE.md` points here rather than repeating it: one copy, so
there is nowhere for a second, wrong copy to live.

Keep this file current in the same pull request that changes what it says.

---

## 1. Branches

- Work on **`develop`**. Only `develop`.
- **Never create a branch.** No feature branches, no `claude/*`, no scratch
  branches. If one seems necessary, ask first.
- **Never push to `main`.** It is protected and it moves only by a pull
  request from `develop`.
- **When the work is implemented and verified, open the pull request to
  `main` — every time, without being asked.** "Verified" means the four
  commands in §2 are clean and, for anything a person sees, `/verify` has
  been run on the built app. The PR merges itself once CI is green and
  Vercel deploys it, so say that in the PR body, what was and was not
  checked, and which migrations or functions it depends on. Then watch it
  to merged and deployed. If a PR from `develop` is already open, new
  commits ride it; do not open a second.
- Opening the PR is pre-approved. So is **applying a migration to
  production**: the Owner has given standing permission (November 2026),
  on the condition that it has passed the local CI database (§7) and a
  dry run on production first. So is **deploying an edge function**: the
  Owner gave standing permission on 20 November 2026 ("whatever
  deployments are there, don't ask me. You have full right to deploy it
  anytime you're ready"), which replaced a rule that each deploy needed
  its own yes. The condition is ours, not the Owner's: `deno check` is
  clean on what is deployed, the committed file is what goes up, and the
  smoke test in §7 is run straight after. Say in the report what was
  deployed and its new version. **Sending anything to real people still
  needs the Owner's explicit yes, every time** — an email, a push, an
  alert: that permission was about deployments and was not widened to
  this. Setting function secrets needs a yes too.
- **But not before the database is ready.** The PR merges itself and
  deploys, so a frontend that needs a migration or a redeployed function
  must not be put up for merge until that migration is applied (with the
  user's yes) and that function deployed. The other order shipped Stage
  Layout to every phone as *"Could not find the table
  'public.stage_layouts'"* (October 2026). Push to `develop`, get the yes,
  apply, **then** open the PR — and say in it that the migration is
  already live.
- A merged pull request is finished. Follow-up work is a new PR.
- **Dependabot's pull requests are the one kind not from `develop`**
  (`.github/dependabot.yml`: npm, pip and the workflows' actions, weekly,
  into `develop`). Nothing merges them by itself, so they wait to be
  read — **and every session reads them: list the open pull requests
  before starting on what was asked, and take any of Dependabot's that
  are open as part of that session's work** (the Owner's standing
  instruction, November 2026; merging them into `develop` is
  pre-approved, like opening the release). None open is the usual
  answer and takes one call; say which it was in the report. Read what
  moved, see the checks green, merge into `develop`, and the update
  reaches the congregation with the next release through §2's gates like
  anything else. One that cannot be taken — a major version that fails
  its trial, an update that breaks a gate — is not left silently open:
  say what it is and why it is still there. What reading them has meant
  in practice (the first batch, November 2026):
  - *Merge the branches into `develop` locally* (`git fetch origin
    <branch> && git merge FETCH_HEAD`), run the gates on the lot, push;
    GitHub then shows each pull request as merged. Two npm updates
    conflict in `package-lock.json`: take `develop`'s two files, make the
    one change in `package.json`, and let npm rewrite the lock (`npm
    install --package-lock-only`, with the npm CI has — a lock written by
    a newer npm can be refused by `npm ci` there).
  - *A green check is not the whole reading.* The workflow that merges
    releases (`auto-merge.yml`) and the timed ones are not run by a pull
    request, so an update to an action they use is read in its release
    notes and then run by hand on `main`. The Docker image is built in CI
    only when its own files or the frontend's packages change.
  - *A major version is tried, not assumed*: TypeScript 7 and vitest 5
    were each installed in a throwaway copy and put through the gates —
    and TypeScript through a deliberate type error, to see it still
    refuses one — before they were taken.
  - *`@types/node` follows the Node the project runs* (22), so its major
    updates are ignored in `dependabot.yml` and moved by hand with Node. A *security* update, if the Owner has turned those on, is opened
  against `main` whatever that file says; auto-merge refuses any pull
  request into `main` that is not from `develop`, so it waits to be read
  as well — retarget it to `develop`, or take the same version by hand.
- **A release that adds or changes a workflow's `schedule:` is merged by
  a person** — `do-not-merge` on it, wait for green, merge it —
  **and is not finished until a run whose event is `schedule` has been
  seen.** None ever has been in this repository (§8): the three timed
  workflows run only when somebody starts them.

## 2. Commands

Run from `frontend/`. All four must be clean before you push:

```bash
npx tsc --noEmit -p tsconfig.app.json    # the app
npx tsc --noEmit -p tsconfig.node.json   # vite.config.ts and build/
npx vitest run                           # ~4000 tests, all must pass
npm run build                            # catches what tsc alone misses
```

CI (`.github/workflows/ci.yml`) runs the same checks, split for speed:
`frontend` (lint + build), `frontend tests (1/4)`…`(4/4)` (vitest
`--shard`), `migrations` (every migration on Postgres 17, what production
runs), `documentation` (its own checks and its build), and four only when their own files (or CI itself) change —
`backend`, `docker` (also when the frontend's packages move: the image
installs and builds them), `dependencies` (`npm audit --audit-level=high`,
when `package.json` or the lockfile moves) and `functions` (`deno check`
on every edge function, when one changes). `changes` works that out, and a
skipped job counts as green for auto-merge. On a pull request into `main`
only, `database` asks production which migration it has reached
(`/api/health`) and **fails when the release needs a later one**
(`SCHEMA_NEEDS`): apply the migration, then re-run that job, and the
pull request merges. It passes with a warning when production cannot be
asked — a production that is down must not hold up its own fix. Keep the job names:
auto-merge and any required check read them. A newer push cancels the
older run of the same event and ref.

The audit is on a change to the packages, not on every pull request, on
purpose: an advisory published overnight must not turn an unrelated fix
red. Advisories published *after* a package came in are found by
`.github/workflows/dependency-audit.yml`, weekly, on `main`; when it is
not clean it opens one issue assigned to the Owner
(`.github/actions/tell-owner`: one issue per problem, opened when it
starts, closed by itself when it ends — use it for anything else a
workflow has to tell somebody).

`npm run lint` (oxlint) exits 0 with **52** standing warnings (count them:
`npm run lint 2>&1 | grep -c ': warning '`). Do not add to them; do not fix
unrelated ones in a PR about something else. (It was 46 until November
2026. Twenty more came with oxlint 1.91, which saw more of the same
two things in code that was already there — `purity` and `immutability`,
ten each — not with anything written since; oxlint 1.92 then took nine
of the `immutability` ones back, 14 to 5, every other rule unmoved and
nothing new; oxlint 1.94 took one `purity` back, 12 to 11, 57 to 56,
every other rule unmoved; and the search's rewrite removed the one
`set-state-in-effect` it had, 11 to 10, 56 to 55. A newer linter can move the number again; when it does,
compare the count by rule before and after, as was done both times, and
write the new number here.) The two that new code trips
most: exporting a helper from a component file (`only-export-components` —
put it in `lib/`), and `Date.now()` during render (`purity` — use a clock
hook such as `useNow` in `lib/timeLeft.ts`).

Run these one after another in a single shell, with absolute paths. Two
shell calls at once share one working directory and trample each other:
a gate run beside another command once reported 1,212 failing tests and
"tsconfig.app.json does not exist" for a clean tree.

Backend (`backend/`, FastAPI, AI assistant only): `pytest`.

Single test file: `npx vitest run src/path/to/file.test.tsx`.

**A test that fails one run in many holds every merge it lands in**, and
passes here twelve times running. Two have been found, both in November
2026, both by CI and neither by the machine that wrote them:

- *It asserted before an effect had run* (`RouteErrorPage.test.tsx`). What
  a component does in an effect is waited for — `await waitFor(…)` — never
  read on the line after `render`.
- *Its answer turned on the clock* (`AppHealthCard.test.tsx`). Two rows
  each made "thirty minutes ago" are the same instant on a fast machine
  and a millisecond apart on a slow one, and anything sorted by time then
  comes out either way round. When a test's answer depends on the order
  of two times, say both times outright.

The second kind can be hunted. Add a second setup file that replaces
`Date.now` — once so that it never returns the same millisecond twice,
once so that it never moves — and run the whole suite under each; a test
that passes one way and fails the other depends on the clock. Both runs
were clean when this was written.

---

## 3. What this app is, in its own words

A church runs Sunday services. Volunteers are on **teams**; each team fills
**roles** at a **service**; who does what is the **rota**; each role has a
**checklist** to work through on the day.

**Vocabulary that differs between the database and the screen** — this is
the thing most likely to waste your time:

| In the database | On the screen |
|---|---|
| `departments` | **Teams**; `kind` says a service team or a church team (0421) |
| `department_members` | who is on a team — `core` or `guest` |
| `permission_roles`, `permission_catalog`, `role_permissions`, `department_permissions` | who may do what: six profiles (Admin, Team Head, Assisting Head — its own column since 0162 — Team Coordinator, Team Member, Church Member), and since 0214 two church-wide standings with a few cells of their own — Overwatch (its five, below) and Pastor (the three prayer rows, fixed at Everywhere; since 0268 a cell on every other row too, No or Everywhere, No out of the box bar the three registrations cells of 0267 — all but `PASTOR_LOCKED` in `lib/permissions.ts`; `may()` reads it as a tier like an Admin's). Since 0269 every cell that can honestly be the church's is: what was a fixed No (a Church Member's and a Team Coordinator's on most rows) is a choice of No or Everywhere, No out of the box, and a No-or-team choice offers Everywhere too. Since 0270 Overwatch has a cell on every row as well, read by `may()` as a Pastor's is — never its five own cells (`OVERWATCH_OWN`), which stay `overwatch_may()`'s. What stays fixed, because a cell there would lie or hand over the keys: `app.permissions`, the two `*.as_overwatch` rows, `page.*` on the pages a Team Member always opens (Team Rota, Polls, Teams, Prayer Requests — elsewhere, since 0274, a page can be kept to the Admins or to the Owner: its Admin, Team Head and Assisting Head cells are a choice starting at Yes, `can_open_page()` asks `may()` without passing an Admin first, and the app opens a page in the grid by `decide()`, not by standing), (until 0275, an Admin's Yes on Clock In and Stage Layout — now a choice starting at Yes: `may_see_clock_ins()`, `may_approve_clock_ins()` and `stage_may()` ask `may()` alone, and the Clock In page opens by `clockin.view`, never by standing; what is not a row in the grid stays an Admin's by standing — where church is, correcting a clock-in, approving a block move), a Pastor's three prayer rows, and for Overwatch what it already reads through its room (`overwatchLocked`) — what each can be given, the church's own choices, and one team's own choices (0162: no wider than the team; `may(uid, cap, dept)` reads the team's cell for `dept` first). Settings › Page by Page (a page at a time, team by team), or Access & Privileges: **By page** first (December 2026, `components/AccessByPage`, `lib/accessIndex`: every menu page with its opening row and every row whose `at` or area names it, each role's cell beside it, teams and people with their own counted), then by role, by person, by team, a preview of who opens what, and History. **One search box above every tab** (`AccessSearch`, `accessSearch()`) finds a page, an action, a role, a team or a person and opens it where it is set, through the address (`?tab=page&page=/expenses&cap=claims.decide`, `?tab=rules&role=pastor`, `?tab=team&team=`, `?tab=person&person=`). `accessIndex.test.ts` fails when a row the church can change has no page to be found under. |
| `permission_grants` (0208) | one thing more: a capability for a person by name, or for everybody on a team (roster, Head, Assisting Heads), on their teams or everywhere. `may()` asks it last, so it only adds; only what the grid could give a non-Admin profile, never the keys to the app (`permission_grant_is_valid`). May end on a date (`expires_at`, 0218): `may()` passes an ended one by, the app filters it out on read, and `delete_expired_permission_grants()` removes its row nightly. Written by `set_permission_grants()` (`until` on a change sets or clears the date; a change that leaves it out keeps a live date); Access & Privileges › By person, By team |
| `department_guests` | the guest roll's people on a team, `core` or `guest`, until they sign up: linking a guest to an account (`guests.became_member`) moves their rows into `department_members` (0161). Their availability answers are given for them and kept apart in `guest_availability` (+ `guest_availability_history`, 0166), and their rota roles in `guest_rota_assignments` (0167: one role per service, never Team Coordinator, no checklist or tags; the rota page reads both, keyed `guest:<id>` — lib/guestRota). Both move onto the account at sign-up, and since 0293 so do the sessions they were taking (`service_session_assignees`: each guest row becomes the account's, or goes where the account is already on that session — a person is on a session once; `guest_sessions_move_to_account()`, quiet in the activity feed); reminders, readiness, polls, checklists and late-answer asks read `rota_assignments`/`availability` and so count account holders only |
| `settings.*`, `app.permissions`, `people.roles` / `people.admins` / `people.unadmin`, `feedback.send` / `feedback.manage`, `people.contacts` / `people.compliance`, `page.availability` / `page.checklists` / `page.team_chat` / `page.songs` / `page.volunteers` (0277) | **nothing in Settings is fixed** (the Owner's instruction, November 2026). Every room of Settings is a row in the grid — `settings.general`, `.menu`, `.pages`, `.rota`, `.stage`, `.clockin`, `.prayer`, `.overwatch` (Admins out of the box) and `.logo`, `.video`, `.feedback`, `.erase` (nobody but the Owner out of the box) — so a room opens to a role's cell, or to a team or a person given it by name (`lib/settingsSections.ts`: `capability`, and `also` for rooms that hold the grid's rules too). The settings row is guarded column by column: `app_setting_rooms(col)` names the rooms a column belongs to, the `app_settings_guard_rooms` trigger refuses a changed column whose room the caller does not hold, and a column not named there is Page by Page's. The grid itself (`app.permissions`) is a choice in every cell — every Admin out of the box; the Owner always passes `may()`, so nothing here can lock the Owner out. Roles: `people.roles` gives and takes Head, Assisting Head, Overwatch, Pastor and Service Flow Coordinator rows of `user_roles`, `people.admins` makes an Admin, `people.unadmin` takes Admin from somebody else (anybody may still give up their own; the Owner's cannot be taken). Feedback: `feedback.send` (anybody on a team out of the box; it opens /feedback) and `feedback.manage` (reads and answers everybody's; told of new feedback). `people.contacts` (everybody's email, phone, households: `people_contacts()`) and `people.compliance` (everybody's `profile_sensitive`) were the Owner's alone. **A room gives out its own rights**: `permission_room(cap)` maps `clockin.*`, `prayer.*`, `stage.*` and `planner.*` to their room, and `set_permission_grants()` lets the room's holder give those (and only those) without the grid; `set_permissions()` lets the Overwatch room's holder set Overwatch's five own cells. Rooms draw each section for whoever may change it (`mine` / `givesRights` in the cards). Every page but the Dashboard has a level since 0277 — the four a Team Member always opened (Team Rota, Polls, Teams, Prayer Requests) can be kept to Heads, Admins or the Owner, and Availability, Checklists, Team Chat, Songs and Volunteers have rows of their own; Clock In, the Countdown, Registrations, Reception and Feedback open by their own rows (`enforcement: 'permission'`, `by`), Issues follows who may raise one (`'follows'`). **Still fixed, because a choice would be untrue**: handing over ownership, the Owner's own Admin role, the Dashboard (where everybody lands), a Team Coordinator's and — on pages that need a team — a Church Member's cell on a page's row, the two things done as Overwatch, and your own things. `admin_reset_data()` never deletes the Owner's account, whoever runs it |
| `permission_changes` (0216) | who changed which rule: a row for every insert, change or delete in `role_permissions`, `department_permissions` and `permission_grants`, written by the `log_permission_change()` trigger with `auth.uid()` (none when the app itself did it, in a migration); team and person kept as bare ids so a row outlives them; a grant's end date before and after (0218). Read by whoever may change the grid; Access & Privileges › History |
| `user_roles.role_type` | `admin`, `department_head`, `assisting_head`, `service_flow_coordinator`, `overwatch`, `pastor` |
| `role_type = 'overwatch'` (0186, 0187) | **Overwatch** — sees every team as an Admin does (`can_view_department_content` / `may_read_team` say yes, and the reads that ask other things have an `*_overwatch_read` policy beside theirs), changes almost nothing: `may()` gives it nothing. It may do five things, each its cell in the grid's Overwatch column (0214: `msg.board_post`, `msg.chat`, `msg.polls`, and its own `issue.as_overwatch` and `debrief.as_overwatch`, which nobody else may be given) read by `overwatch_may()` — never by `may()`, because each is done as Overwatch, church-wide on the board, as themselves, on a page open to it. Until 0214 they were `app_settings.overwatch_*` switches, dropped in 0217. It opens the pages `app_settings.overwatch_pages` leaves open (page → open; Volunteers starts closed) through `can_open_page` / `overwatch_sees()`. Its issues carry `raised_as_overwatch`; its debrief is the one with `department_id` null (one per service, `unique nulls not distinct`). Given from Volunteers (Admins), set in Settings › Overwatch (its pages, and the same five cells) or its column in Access & Privileges. On screen `seesAllTeams` (Admin or Overwatch) is for what is drawn only — never for what may be changed. Contacts, compliance and households stay the Owner's |
| `services` → `service_sessions` | a service and its running order; **Not ended** (`services.end_held_at`, 0292) is the last session's "Not started": it has no next session to hold it on, so the hold is the service's — while it is set and the end has not been called, the planner keeps the last session on past its time and counts its overrun (`serviceClock(..., { endHeld })`), Countdown says the service has not ended, and End service clears it and gives the closing session its over. It is a mark for the people running the service and changes no rule: when a service counts as ended is still `service_ended_at()` / `service_has_finished()`. Written by whoever may end the service (`svc.manage`, or the `planner.end` button, whose guard lets it write `ended_at` and `end_held_at` and nothing else). Countdown has **two sections** (the Owner, November 2026): the sessions' clock, and under it the service's — how long until the next service starts (`lib/serviceStart.ts`: `nextServiceToStart` is the earliest service that has not begun, so before today's first it is that one and once it is running it is whichever comes after; a service with no running order has no start and is passed over; `startFace` puts whole days in front, 6d 14:22:31). The page reads today's services and the ones after for that. Its section is blue and never red: nothing runs late there. **Sessions in a row taken by the same people are one clock there** (the Owner, November 2026: "2 or more sessions one after another by same person" show "the combined time in countdown page instead of that session's countdown") — `lib/combinedClock.ts` takes `serviceClock`'s answer and counts on to the session after the run, or the end; "the same people" is the set taking it (`peopleOn`: not substitutes, not translators, order ignored, and never nobody), a skipped session is passed over, a "Not started" inside the run is not an overrun, and the colour goes by the whole run. Countdown page only: the planner's rail and the Dashboard's glimpse keep `serviceClock` session by session, so the page's read of sessions names `assignees`. The sessions' number goes past zero with a **minus** (`countdownFace`, −2:17) and everywhere else an overrun keeps its plus (`clockFace`: the planner's rail, the Dashboard's glimpse) — the Owner's instruction, for that page only; it is coloured by `clockTone()` — green, amber for the last quarter of the session or five minutes, red for the last tenth or one minute and past zero — always with a line of words under it; a service can carry one link and its name (`link`, `link_label`, 0289 — `lib/serviceLink.ts`), set in the planner by whoever may plan it and shown there and on its Dashboard card |
| `planner.*` (0184, 0211) | the planner's **buttons given to a team or a person** — capabilities `planner.start` `planner.hold` `planner.add_time` `planner.skip` `planner.substitute` `planner.translator` (0318) `planner.add_below` `planner.remove` `planner.end`, held through the grid or a grant (0208); until 0211 they were `app_settings.planner_controls`, dropped in 0217. Whoever has `svc.sessions` (or `svc.manage`, for End service) has them all; these only add. Edited in Settings › Page by Page › Service Planner (`PlannerControlsCard`, saved as grants); read by `planner_control(variadic text[])` — `may()` for each — in the policies, and by `usePlannerControls` to draw the menu. A guard trigger on `service_sessions` and on `services` refuses any column outside what the holder's buttons write (a holder of Add time cannot rename a session) |
| `my_sessions()`, `session_person_notes`, `session_person_note_set()`, `may_write_session_person()`, `lib/mySessions`, `lib/sessionPersonNotes`, `components/MySessionsCard`, `components/SessionPersonNotes` (0339) | **your sessions, and a note for the person on one.** The Dashboard's first card tells somebody which sessions they are on in services still to come (taking it, standing in, translating), from the moment they are put on until the session is over; `my_sessions()` answers for the caller alone, whatever the Service Planner page is open to. **A note for one person is not the session's note** (0316, for everybody) **nor a comment** (0308, a Pastor's to whoever runs the church): it is the planner's word to that one person, hung on their `service_session_assignees` row so it goes when they come off the session. It has its own table because everybody signed in reads the assignees table; **never add it there as a column**. Read: the person it is for (`for_user`) and whoever could write it. Write: only through `session_person_note_set()`, for whoever may put that person on the session (`svc.sessions`, or the substitute's or translator's button for a row of that kind). Refused for a guest's row: only an account has a Dashboard to read it on. In the planner it is a session's ⋯ › *Describe what … should do*, a "For Grace" box under the session's own note; never on the Preview or the exported sheet. **It is a description, not a line** (0340, the Owner the same day: "like a description kinda thing"): its line breaks are kept, up to 2,000 characters, tidied the same way on both sides (`tidyPersonNote`, `session_person_note_set`); the table and column kept their names. **The card is the very first thing on the Dashboard and asks nothing about teams.** **Both are a message to people** (0340): `session_assignee_is_told()` tells an account once when it is put on a session (not for oneself, a guest, a skipped session or a finished service, and not again within half an hour), and takes the unread message away if they come off; `session_person_note_set()` tells them a description was written or changed, **never what it says** (a phone shows a notification on its lock screen). |
| `service_template_descriptions`, `save_service_template_described()`, `service_template_descriptions_for()`, `service_template_of()`, `services.template_id`, `description_tidied()`, `lib/templateDescriptions` (0341) | **what to do in a session, said once in the template.** The Owner: "I hope that we can add it in the template too so that we don't need to add it everytime". A template says, session by session, what whoever takes it should do; `my_sessions()` hands a person their own description first (`session_person_notes`) and the template's otherwise, with `my_note_from` saying which. **Nothing is copied**: it is looked up when read, by the service's template and the session's name (`session_key`, lower case and trimmed), so a change in the template reaches every service still to come at once and a session renamed in one service reads nothing. **Keyed by name, not by the template session's id**: `save_service_template()` deletes and writes a template's sessions again on every save, so their ids do not last. **That function is not restated**: `save_service_template_described()` goes round it in the same transaction and keeps `description` from each session handed in; the template editor calls only the new one. A service made by a repeat finds its template through its series; one made once carries `services.template_id`, set by the form that makes it (one made before 0341 has none and reads nothing). For whoever takes the session or stands in, **not a translator**. Its own table and not a column on `service_template_sessions`, which everybody signed in reads: read by `svc.templates`; whoever plans a service gets its sessions' descriptions from `service_template_descriptions_for()`, and the running order shows them as "From the template" above the per-person boxes. **Saving is a message to people**: whoever is already on such a session in a service still to come is told once, for their soonest, that there is something to read (never what it says; not whoever saved it; not somebody with a description of their own; not twice in half an hour), and the page says how many were told. A session with neither description shows no "What to do" box. |
| `groupByService()` in `lib/mySessions`, `display.sessions.colour`, `SESSIONS_COLOURS` in `lib/display`, `Swatches` in `components/SettingEntry` | **your sessions are said service by service, in a colour the church chooses.** The Owner: "If person is assigned for multiple sessions or services in a day, group by this leading thing based on services. Make it distinguishable", and "a setting to control colors for the background for this leading card". `MySessionsCard` draws one block per service (a `region` named by the service and its day), headed by a band that says the day and the service **once**, with that person's sessions under it in the order they come and one link to the running order. Never put the day or the service name back on each row. **The colour is a display preference, not a column**: `app_settings.display.sessions.colour`, set in Settings › Page by Page › Dashboard, so no migration; a value that is not on the list reads as blue. **A curated list, never a native colour picker** (DESIGN.md): blue, indigo, teal, green, orange, plain. Red is not offered, it means refused or missing. The card sets one variable, `--tile-accent`, which the `accent` Tile's tint and each service's band both read (blue when unset, so every other accent tile is unchanged); Plain is the neutral tile. A new colour goes in `SESSIONS_COLOURS`, `LOOKS` in the card and `SWATCH_FILLS` in the settings row, each written out in full so Tailwind makes the class. The words that say what somebody is on a session as (leading, standing in, translating) keep their own colours whatever the card's. |
| `display.sessions.show`, `SESSIONS_PARTS`; `display.celebrations.float`, `components/FloatingCelebration`, `.celebration-rise` in `index.css`; `GrowingField lines`, `tidyNote` (28 November 2026) | **what Your sessions shows, rising balloons, and a note of several lines.** Each part of a session on Your sessions (what to do, the session's note, who else is on it, how long, the link to the running order) is a Dashboard switch, on out of the box; what it is, when, and what the person is on it as are always said. The session's note is drawn there as its own block under the label the running order gives it. **Balloons and cakes rise behind the birthdays, hearts behind the anniversaries** (the Owner: "floating endlessly ... just like we have that galaxy particle effect"): a layer behind the card (`-z-10` in an `isolate` panel), `aria-hidden`, nothing to press, each glyph on a rate of its own, faint (`opacity: 0.36`) so the names are what is read, **hidden for reduced motion**, and a switch under the birthdays settings. It is excused from `defects.mjs` with `data-defects-ok` because it rises behind text on purpose. **A session's note keeps its lines**: `tidyNote` tidies each line as `tidyPersonNote` does, the planner's box is a `GrowingField` with `lines` (Enter adds a line, Escape puts back, leaving saves), and every place that draws a note keeps them (`whitespace-pre-line`; the exported sheet wraps it line by line). A name stays one value: `GrowingField` without `lines` still commits on Enter. |
| `celebration_wishes`, `celebration_wish()`, `celebration_wishes_today()`, `celebrated_today()`, `comes_round_today()`, `delete_old_celebration_wishes()` (cron 02:45), `lib/wishes`, `components/WishBurst`, `BURST` in `lib/celebrationGlyphs` (0342) | **a wish on the day.** On somebody's birthday or a couple's anniversary anybody signed in (not blocked) may wish them **once**; the Dashboard says **how many, never who**; whoever is wished is told who **in a notification only** (`celebration_wish`, both of a couple), and nobody wishes themselves. The database checks it is their day the way the card does (29 February on the 28th in a common year; a couple is two adults of one home, one date between them or only one filled in), and keeps a couple's wishes under the lesser of the two ids. **The table is read by nobody directly** (no policy, no grant): counts come through `celebration_wishes_today()`, which never carries a wisher. Gone overnight. Pressing Wish fills the page once (`WishBurst`, portalled, `aria-hidden`, nothing to press, not drawn for reduced motion) and is said at once; the database's count follows. **Birthdays and anniversaries are a card each inside Celebrations**, each rising with its own glyphs, and what rises behind a card stops for you once you have wished everybody in it today. |
| `expense_claims`, `expense_claim_files`, `expense_claim_events`, the `expense-receipts` bucket, `expense_claim_raise()` / `_edit()` / `_add_file()` / `_step()` / `_answer()`, `expense_receipt_may_add()`, `wipe_paid_claim_bank_details()` (cron 03:15), `storage_overview()`, `storage_watch()` (cron 07:35), `lib/expenses`, `pages/ExpenseClaimsPage` (0343) | **expense claims.** Money a team's Head spent for the church, asked back, with receipts. Three rows in the grid: `claims.raise` (Team Heads and Assisting Heads out of the box), `claims.handle` (the accounts — every claim, check, ask a question, mark paid; Admins), `claims.decide` (approve, reject with a reason, close, and all of handling; Admins and Pastors) — each grantable by name or team. Steps: raised → checked (optional) → approved → paid → closed, or rejected; **ask** sets `held_status` and the raiser's **answer** puts it back. **Nobody deals with a claim they raised or are owed**, bar the Owner. A Head may claim for somebody on their team (`owed_to`), who is told and never opens the page. Read under row security by the raiser and whoever holds handle or decide; written only through the functions (no write policy). **Kept for good, receipts included** (the Pastor's word); only the sort code and account number are wiped 30 days after it is paid or turned down, a deleted one's copy in `recycle_bin` too (0439), leaving the name and last four digits. Names are copied onto the claim, so a removed account does not take the record. Receipts: `<claim>/<uuid>.<ext>`, 5 MB, photos shrunk on the phone to 1600px JPEG, eight a claim. `storage_overview()` is App Health's Files figure against the free plan's 1 GB; `storage_watch()` sends one `health_note` a week past 80%. One notification type, `expense_claim` (both lists). |
| `expense_claim_email_to`, `set_expense_claim_emails()`, `expense_claim_email_test()`, `expense_claim_emails_for()` (service role only), `components/ClaimEmailsCard`, `emailClaims()` in push-notify (0345) | **claims by email too.** Anybody who opens Expense Claims keeps up to five addresses of their own (read only by them, written only through the setter); every `expense_claim` notification they are sent is also emailed to each, by push-notify, which already gets every notification at commit (0291) and asks `expense_claim_emails_for()` which go to an address, whether or not they have a phone subscribed. **Whoever a claim is with now is emailed without listing one** (0429, the Owner: "Every approver. Like purchases"): `expense_claim_with()` says who that is, at the address on their account; a change to a claim they already have stays the bell's alone. **Whoever raised it is emailed the answer**, approved or not approved (0430), and no step on the way to it. A listed address replaces the account's and gets everything. Through the tickets' Resend account (`RESEND_API_KEY`, `REGISTRATION_FROM`); a failure is written to App Health. The email is the bell's words and a link; bank details only as far as `expense_claim_email_bank` says (0347, Settings › Page by Page under Expense Claims: `none`, `last4` out of the box, or `full` — production is on `full`, the Owner's choice), and only to whoever deals with claims. An inbox keeps what the 30-day wipe clears in the app. A test is an ordinary notification to yourself (`reference_id` null), at most one in two minutes. **A change to push-notify deploys after CI's deno check.** |
| `expense_claims.owed_guest`, `expense_claim_raise(…, p_owed_guest)` (0346) | **a claim for a guest.** Who is owed can be somebody on the guest list (a visiting worship leader): `owed_guest` is set and `owed_to` is null (never both, by a check); the name is copied to `owed_to_name` as every name is, so taking them off the roll keeps the record and drops only the mark. A guest who has since joined is refused: choose the account. No team is needed. Nobody is told for a guest — the raiser already is, at each step. The function was dropped and made again with the ninth argument optional, so eight still answers. |
| `expense_claims.announced_at`, `expense_claim_raise(…, p_hold)`, `expense_claim_announce()`, `expense_claim_tell_new()`, `announce_held_expense_claims()` (cron every 5 min), `expense_claim_file_emails`, `expense_claim_files_emailed()`, `attachmentsFor()` in push-notify (0347) | **receipts with the email.** The app raises a claim **held**, uploads its receipts, then announces it — that is when everybody is told, so the first email can carry them; a claim still held five minutes on is announced by the job. A call without `p_hold` is told at once, as before. push-notify attaches the receipts `expense_claim_emails_for()` lists — those this person has not been emailed, never their own, only if they may read the claim — up to 10 MB an email, and records them with `expense_claim_files_emailed()` once Resend accepts, so each goes once. A photo was kept as JPEG whatever it was called, so an attachment is named by its stored extension. |
| `expense_claim_may_delete()`, `expense_claim_delete()`, the bucket's `expense_receipts_delete` rule, `deleteClaim()` / `mayDeleteClaim()` in `lib/expenses` (0348); the raiser's own copy and `claim` details in `expense_claim_emails_for()`, `claimEmail()` in push-notify (0347) | **removing a claim, and what its email says.** Its raiser may withdraw a claim until it is approved; whoever holds `claims.decide` may delete one not their own **until it is paid** (0351: a paid or closed claim is the church's record of money paid out, and is kept); the Owner always. **Files first, through storage** (deleting a storage row leaves the file), then the RPC, which refuses while a file is left; nothing is kept. The raiser is told when somebody else removes it, the reviewers when it is withdrawn. Emails: a raiser who has listed addresses gets "Your expense claim N has been sent" (bell and email, with the receipts); the subject is "Expense claim N: £x from Name — where it stands" and the body the details line by line, from the database, only for somebody who may read the claim, bank details only as `expense_claim_email_bank` allows. |
| `expense_claims_emailed()`, `receiptsEmailed()` in `lib/expenses`, the line under a claim's receipts (0349) | **who has a claim's receipts by email.** Read from `expense_claim_file_emails`, which push-notify writes once Resend takes an email (taken, not proven delivered), for claims the caller may read; names and counts, never addresses. The table is live, keyed to `expense-claims`. Delete warns when nobody has every receipt. |
| `expense_claim_email_me()`, `expense_claim_copies`, `emailClaimToMe()`, the card's Email it to me (0350) | **sending a claim again, to yourself only.** The Owner asked for a resend in case an email did not go through, and chose the presser's own addresses: nobody can fill another person's inbox. An ordinary `expense_claim` notification to the caller, noted in `expense_claim_copies`, so `expense_claim_emails_for()` attaches every receipt, not only those not yet sent. Once per claim per two minutes; addresses first; hidden under a preview. |
| `expense_claims.no_receipt_reason`, `expense_claim_no_receipt()`, `waitsForReceipt()`, `editSendsBack()`, `standingStep()` in `lib/expenses` (0351) | **a claim stays as it was approved.** The Owner, 2 December 2026, "fix the bugs and the needful". (1) A change its raiser makes while a question is open on a **checked or approved** claim sends it back to waiting: `expense_claim_edit()` clears the check and the approval, notes "Changed after it was approved, so it waits to be approved again." in its history, and tells whoever deals with claims; the answer then returns it to waiting, not to approved — before, the answer put it straight back to approved at the new amount and bank details. (2) Whoever approved a claim could not mark it paid; **they may since 0433** (the Owner, 26 December 2026: "even if they're same person ... It's fine"). (3) A claim with no receipt needs a **reason** (`no_receipt_reason`, its raiser's, through `expense_claim_no_receipt()` until it is decided) **before it is approved**; the form asks for it when no receipt goes with it, and the card offers Say why. (4) A **paid or closed claim cannot be deleted** but by the Owner (`expense_claim_may_delete()`). Export takes every claim the person may read, their own included, with who checked, approved and paid each and the payment's reference, read from the history by `standingStep()` so an approval a later change undid is not named. Each function was restated whole from 0343 / 0348; a behaviour script tried each rule as a raiser, the accounts, two Pastors and the Owner. |
| `claims.raise` for Admins and Pastors, `expense_claim_categories`, `expense_claims.category_id`, `expense_claim_set_category()`, `components/ClaimCategoriesCard`, `claimsByCategorySheet()` in `lib/expenses` (0352) | **who raises a claim, and what kind of spending it is.** The Owner, 2 December 2026: Pastors, Admins and the Owner raise claims too (`claims.raise` 'all' for both out of the box; the Owner always). The Pastor asked for categories — gifts, honorarium, remuneration. Seeded: Supplies and equipment, Food and hospitality, Travel, Gifts, Honorarium, Remuneration, Other. Each says whether a **receipt is expected**: Honorarium and Remuneration are not, so their claims need neither a receipt nor a reason before approval (`expense_claim_step()` restated whole from 0351, with `coalesce(receipt_expected, true)` so a claim with no category is as before). Every signed-in person reads the list; whoever holds `claims.decide` adds, renames, hides and shows again (no delete, so an old claim keeps its name). The category is set by `expense_claim_set_category()` after the raise and on an edit — by the raiser while it is raised or asked about, or by whoever handles or decides one not their own until it is closed or rejected; a hidden one is refused; the history says "Category: X". The form requires one when any exist. Export adds a By category sheet (claims, paid, approved to pay, waiting, not approved). |
| `expense_claim_categories.tax_declaration`, `expense_claims.tax_declaration` / `_by` / `_by_name` / `_at`, `expense_claim_declare()`, `expense_claim_needs_declaration()` (no grant), `needsTaxDeclaration()` / `taxDeclarationLines()` / `taxDeclarationText()` / `waitsForTaxDeclaration()` in `lib/expenses` (0355) | **the tax declaration on a claim that pays somebody.** The Pastor, 2 December 2026: whoever is paid — a visiting preacher, a guest musician — accepts that they look after their own tax, and the claim is not raised without it. Needed when a **guest is owed**, or the claim's **category pays for somebody's time** (`tax_declaration`: Honorarium and Remuneration out of the box; the Categories card switches it per category). Paying back what was spent is not income and needs none. The words (HMRC: a church takes no Income Tax or National Insurance off a payment to somebody it does not employ; they declare it through Self Assessment) are the app's, `taxDeclarationLines()`, in the first person for the raiser's own claim, or "I have shown these words to X, and X has agreed" for somebody else — a guest has no account. The form will not send the claim unticked; the raiser accepts through `expense_claim_declare()` (raiser only, before approval, 80–3,000 characters), which **keeps the exact words** with who and when, so a later change of wording never rewrites an old claim; `expense_claim_step()` (restated whole from 0352) **refuses to approve without it**, and the app offers no Approve until then. A claim raised before, or whose declaration did not save, shows its raiser Read and accept it. Export adds a Tax declaration column. Not tax advice: the words say who is responsible, and employment status is for the church to judge. |
| `expense_claims.payee_email`, `.status_token`, `expense_claim_set_payee_email()`, `expense_claim_status_view()` (anon), `expense_claim_payee_news` + its triggers, `expense_claim_payee_news_for()` / `_done()` (service role), `payee.ts` and `emailPayees()` in push-notify, `pages/ClaimStatusPage` at `/claim/<token>` (0358) | **a guest kept up to date.** The Owner, 2 December 2026: a claim for somebody not in the app may carry their email, optional; they are emailed as it moves, and see a plain status page as a ticket's holder does. **A guest's claim only**; set by its raiser (or the Owner) until it is closed or rejected, tidied to lower case, written in its history; the form offers the address the guest's latest readable claim had (`lastGuestEmails()`). **The emails come from triggers on the claim**, not from the functions — `after update of status, payee_email, announced_at` and `before delete` — so every way a claim moves is covered: *sent* when it is announced or given a new address, *approved* (not on an answered question returning to approved), *paid*, *not approved*, *withdrawn* when one not yet paid is deleted. Each is a row in `expense_claim_payee_news` with what it says copied in (`facts`), handed at commit to push-notify as `{payee: [ids]}` (the same Vault URL and key as 0291; pg_net sends only after commit), which emails through the claims' Resend account and marks each sent or failed; a month on it is deleted. The table is the service role's alone. **The status page** reads `expense_claim_status_view(token)`: thirty-two hex characters, a guest's announced claim only, and only number, who, how much, what for, kind, dates, where it stands (`waiting`, `question`, `approved`, `paid`, `not_approved`) and the last four digits once paid — no reasons, receipts, notes or anybody's details; `clientErrors` scrubs `/claim/<token>` as it does a ticket's. The card shows raisers and reviewers where updates go, with Copy their status link. |
| `recycle_bin`, `recycle_bin_list()` / `_restore()` / `_restore_item()`, `empty_recycle_bin()` (cron 03:50), `diary_entries_to_bin` trigger, `expense_receipt_orphans()` / `expense_receipt_is_orphan()`, `lib/recycleBin`, `components/RecentlyDeleted` (0359) | **deleted, but not gone for thirty days.** The Owner, 2 December 2026: "in case we delete things accidentally". An expense claim (`expense_claim_delete()`, restated from 0348), a call request (`call_request_delete()`, restated from 0357) or a diary entry (deleted from the table; a `before delete` trigger bins it, only when somebody signed in deletes it) is copied into `recycle_bin` **with everything hanging off it** — a claim's receipts' rows, history and who was emailed which receipt; a request's history — and then removed, so **nothing else in the app ever sees a binned row**. `recycle_bin_restore()` puts it back as it was, **number included** (`overriding system value`), notes it in the claim's history, and tells whoever was told of the delete; a guest is sent *sent* again; a name or team since removed refuses it in words. Undo on the delete's toast (`deletedWithUndo`, ten seconds) calls `recycle_bin_restore_item(kind, id)`; **Recently deleted**, at the foot of Expense Claims, Call Requests and the Pastor's Diary, lists what the reader may put back. Who may: whoever deleted it, whoever it is about (raiser, asker, keeper), whoever decides claims / opens others' diaries, the Owner — never anybody else; the bin itself is closed to everybody. **A claim's receipt files stay in the bucket while it is binned** (deleting no longer removes them first) and are removed once the bin lets go: `expense_receipt_orphans()` names files whose claim is in neither the table nor the bin (an hour old at least), and `clearOrphanReceipts()` removes them through storage when somebody who decides claims opens the page — the receipts' delete rule lets `claims.decide` remove an orphan. A request cleared after 90 days is not binned (it is not "somebody deleting"). |
| `expense_claims.update_told_at`, `.payee_confirmed_at`, `.payee_confirmation`, `.payee_flags`, `expense_claim_tell_change()` trigger, `expense_claim_pdf_facts()` (service role), `expense_claim_payee_confirm()` / `_flag()` (anon), `claimPdf.ts` and `downloadPdf()` in push-notify, `fetchClaimPdf()` (0360) | **a claim tells of its changes, carries a PDF, and its guest confirms.** The Owner, 2 December 2026. **Changes:** whatever a claim's raiser changes after it was sent and before it is paid, closed or rejected — a receipt added, the details, the reason for no receipt, the category, the declaration — tells whoever deals with claims (`expense_tell_reviewers('any')`), **once in ten minutes a claim** (`update_told_at`; not in the ten minutes after it was announced either), so a run of changes is one email; a change that sends an approved claim back is already told (0351) and is not told twice. **The PDF** is drawn by push-notify (`claimPdf.ts`, pdf-lib, Helvetica, WinAnsi-safe) from `expense_claim_pdf_facts(claim, reader, mode)`, which decides what each reader may see: `download` (the raiser or whoever decides: the whole account; anybody else who may read it: name and last four), `email` (the church's `expense_claim_email_bank` setting, 0347, for whoever deals with claims), `guest` (name, sort code and last four; history only raised/approved/paid/rejected, with no names or notes; no reject reason). It rides on every claims email to whoever may read the claim, on a guest's *sent*, *approved* and *paid* emails (their copy, and once paid their **payment confirmation** — a remittance, not an invoice), and on **Download PDF** in the app: push-notify takes `{pdf: claimId}` from a signed-in person's token (the only thing it does for one; everything else still needs the service role), checks it with `auth.getUser`, and answers the PDF or 404. Not offered in a View-as preview, which would download the real person's copy. **The guest confirms**, optional: the status page (0358) shows the name on the account, the sort code and the last four digits, and the declaration in the first person; `expense_claim_payee_confirm(token, words)` keeps the words they confirmed (40–3000 characters) and when, once; `expense_claim_payee_flag(token, note)` says something is wrong (500 characters, five times at most). Either writes the claim's history and tells its raiser and whoever deals with claims. **Nothing waits on it**: the raiser's declaration (0355) is still what approval needs. `expense_claim_payee_news_for()` now answers the claim's id too. |
| `permission_catalog` Admin rows, `ruleFor()`'s Admin rule, `expense_claim_pdf_files()` (service role), `receiptsOf()` in push-notify, `components/ClaimPdfPreview`, `lib/pdfPages` (pdf.js) (0361) | **an Admin starts with everything; the PDF carries what was uploaded.** The Owner, 2 December 2026 — the standing rule in §6. The 28 Admin cells that started at No are Yes (the catalog rows, and `ruleFor()` for any row that can be Yes); a church's own `role_permissions` rows still win. The Pastor's Diary left the Calendar's tabs for its own entry under Church Life, where the Owner looked for it. **The PDF**: push-notify reads a claim's receipt files (`expense_claim_pdf_files()`, asked only after `expense_claim_pdf_facts()` said the reader may see the claim; 12 MB together at most, the rest named as on the claim in the app) and `claimPdf()` puts each after the claim, a page each — a photo fitted to the page, a PDF receipt as its own pages (ten at most), one it cannot read named instead; a PDF that cannot take its receipts is drawn without them. A section says who checked, approved and paid it and when, with the payment's reference (a guest: when, not who, and nothing of the church's own checking). **Preview PDF** opens it in the app: pdf.js draws each page as an image (a phone will not show a PDF in a page), loaded only then, `isEvalSupported: false` for the script policy; Download PDF inside saves the same bytes. Not offered in a View-as preview. |
| `expense_claim_items`, `expense_claim_files.item_id`, `expense_claim_raise_items()` / `_edit_items()`, `expense_claim_put_items()` / `_sync()` / `_receipt_missing()` (no grant), `expense_claim_item_set_category()` / `_item_no_receipt()`, `expense_journey_price()`, `expense_car_miles_before()`, `app_settings.mileage_*`, `claimItems()` / `journeyPrice()` / `claimItemsSheet()` in `lib/expenses` (0403) | **several items on one claim, and journeys by the mile.** The Owner, 17 December 2026, from a school's paper form: "go ahead with HMRC rates, everyone can claim mileage". A claim holds 1–20 **items**, each its own date, what for, category, team and amount; the claim's `amount_pence`, `spent_on`, `what_for`, `category_id` and `no_receipt_reason` are **worked out from them** by `expense_claim_sync()` (amount the sum, date the earliest, words the one item's or the items' names joined, category and reason the first item's / the one item's), so every reader of a claim — emails, PDF, guest page, steps, search — reads it as before. Every claim before 0403 is a claim of one item (backfilled; a Recently deleted claim gets its one when put back). **Receipts** may name their item; `expense_claim_receipt_missing()` is what Approve waits on: each thing bought whose category expects one has its own file or its own reason, and a file naming no item counts on a claim of one. **A journey** (from, to, miles one way, there and back, car / motorcycle / bicycle, 0–8 passengers by car) is priced by the database, not the app: `expense_journey_price()` at `app_settings.mileage_*` (Settings › Page by Page under Expense Claims; HMRC out of the box: 45p, 25p after 10,000 car miles in a tax year from 6 April, 5p a passenger, 24p motorcycle, 20p bicycle), counting the car miles already claimed by whoever is owed (an account or a guest) on claims not rejected, and splitting a journey that crosses the line; `rate_note` says how ("5 miles at 45p and 15 at 25p, …"). `journeyPrice()` mirrors it in tenths of a mile for the form's preview only. A journey needs no receipt. Receipts per claim: 30 (was 8). **The live app's calls still work**: `expense_claim_raise()` / `_edit()` / `_no_receipt()` / `_set_category()` act on a claim of one item and refuse one of several; `expense_claim_add_file()` takes the item as a last argument with a default. The form reads as before for one thing bought; Add another item / Add a journey make it a list. Export has an Items sheet; By category adds up item by item. |
| `expense_claims.certification` / `certified_at` / `certified_by_name`, the last argument of `expense_claim_raise_items()` / `_edit_items()`, `certificationText()` in `lib/expenses` (0404) | **whoever raises a claim confirms it is true.** The Owner, 17 December 2026: "add the 'I confirm' tick to the claim form", after the school form's "I certify that the above costs were incurred by me for the school". The form will not send or save a claim until its raiser ticks `certificationText()`: for their own claim in the first person; for somebody else's (a teammate, a guest) "as far as I know". The words ticked are kept on the claim with who and when, so a change of wording never rewrites an old one; changing a claim asks again and keeps the new words. The database keeps what it is given (40–1,000 characters) and **does not refuse a claim without it**, so the app already in people's browsers goes on working; a claim from before 0404 has none and says nothing. The card shows *Confirmed true by X, date* with the words; the PDF (`expense_claim_pdf_facts()` restated from 0403) and the export (*Confirmed true*) carry it. |
| `report_client_error()` restated (0405), `isNotOurs()`'s `__firefox__`, `lib/zodSetup` (`z.config({ jitless: true })`, imported first in `main.tsx`) | **App Health keeps only what is news.** The Owner, 18 December 2026: "I saw some app errors in the app health section". Three kinds were not. (1) **A read refused by name, reported by nobody signed in, on a page only a signed-in person sees**: one installed Mac a release behind sent 45 in three days as its sign-in failed to renew on waking; the app's own `isLapsedSessionRefusal()` could not tell, because it still believed it was signed in. The database now drops these; on a page anybody may open (`/login`, `/signup`, `/forgot-password`, `/reset-password`, `/privacy`, `/register/`, `/ticket/`, `/claim/`, `/guest-form/`, `/guest-register/`) the same refusal is still kept, and so is one from a signed-in person. **A new public page goes in that list.** (2) **Firefox on iPhone's own script** (`window.__firefox__…`): not kept by the database, not sent by the app, as a wallet's was not. (3) **"Blocked by the content policy: script-src eval"** from Android phones: Zod's probe for whether it may build functions; `jitless` means it never asks (`zodSetup.test.ts` proves it never probed). |
| `service_rota_teams`, `service_rotas()`, `set_service_rota_teams()` (0406), `lib/serviceRotas`, `ServiceRotasTile`, `ServiceSheet.rotas`, the export's "Include the team rotas" | **A service shows the rotas its planner chooses, under its running order.** The Owner, 19 December 2026: "choose which team's rota to also appear at the very bottom of the service planner for that service ... even in preview and export, but i should be asked when exporting". Read by whoever may open the Service Planner (`can_open_page`, the rule 0377 set for the band), Preview included; names and roles only. Chosen by whoever plans that service (`svc.sessions` or `svc.manage` for it), for that service or, with `p_later`, the later services of its repeat they may plan too. The export asks, ticked to start. A **Duplicate** on a session's ⋯ copies its name, length, team, role and note under it (part of planning, not a grantable button), and Save as template goes through `save_service_template_described` in one call. |
| `team_polls.answer_kind` / `answers_seen_by`, `team_poll_answers`, `poll_written()`, `poll_answer_set()`, `poll_answers_readable()` (no grant) (0407); the opening-up rule in `poll_anonymity_is_settled_by_the_first_answer()` (0408); `lib/pollWritten`, `PollWrittenAnswers` | **A poll can ask for an answer in the person's own words.** The Owner, 21 December 2026: "ask a question then allow a free text field where people can send their inputs". `answer_kind` is a column of its own, **not a third `choice_mode`**: the app in people's hands parses `choice_mode` as one of two and would refuse the whole list, so a written poll keeps `choice_mode` 'single'. One answer a person, up to 2,000 characters, changed or taken back until the deadline. **Who reads the answers** is the asker's (`answers_seen_by`: 'asker', with whoever may see an anonymous poll's voters, or 'everyone' it is for); **whose they are** follows Anonymous / Named through `may_see_poll_voters()`. Everybody it is for sees the count and their own. Once anybody has answered, the kind, the anonymity, and opening 'asker' up to 'everyone' are refused by the database (0407, 0408). "Waiting on you" counts a written poll answered once the words are in. |
| `team_poll_options.asks_note` / `note_prompt`, `team_poll_option_notes`, `poll_option_notes()`, `poll_option_note_set()`, `poll_words_readable()` (no grant), the `team_poll_votes_note_goes` trigger (0409); `PollOptionNote`, `OptionDetail` in `PollsPage` | **A poll option can ask for a detail.** The Owner, 21 December 2026, on asking who is free on which day: "if a text box opens, I can see their free text as to what time they can be available"; asked free text or controlled, took the suggestion: **the options stay controlled so they still count, the detail is a short free note** (200 characters) under the option, with the asker's own prompt. Optional; the pick counts without it; taking the pick back (or a pick-one poll moving it) takes the note with it. **Notes are a table of their own, not a column on the vote**: a named poll shows everybody who picked what, and a note written for the asker must not ride along. Who reads them is the poll's `answers_seen_by`, whose they are follows Anonymous / Named, as a written poll's answers (0407). |
| `lib/guides` (`EXPENSE_CLAIM_GUIDE`), `TourRun.mode` 'guide', the `data-tour="claim-*"` marks on `ExpenseClaimForm`, `?guide=raise` on `/expenses` | **A guide walks one job on the page it is done on.** The Owner, 21 December 2026, of expense claims: "show a HOW TO DO button ... like we do the tour ... so that they can visually see things". "How it works" on Expense Claims (for whoever may raise) starts a guide drawn by the tour: it opens the claim form empty through the address (`?guide=raise`, dropped when the guide ends or the form closes), points at each part, and ends on Your claims. **Not a chapter of the tour**: never marked on the account, Close instead of Skip, there every time. Each step is held to `TOUR_STEP_WORDS` and to a mark really on the page (`guides.test.ts`). A new guide is a chapter in `lib/guides`, marks on its page, and a button. |
| `checklist_final_approvers`, `may_sign_off()`, `may_undo_sign_off()`, `lib/finalApprovers`, `useMyFinalApproval`, `components/FinalApproversCard` (0410, 0411, 0412) | **people named to give the final approval**, beside the sign-off team (the Owner, 21 December 2026: "I choose which team can do the final approval. But allow to add people as well and what permissions they have"). One row a person: `signs_pre` / `signs_during` / `signs_post` (which part of a checklist they sign; at least one) and `may_undo` (whether they may take a final approval back). Named on the Teams page, in Team setup under "Team that signs checklists off", by whoever may choose that team: `may(uid, 'team.edit')` with no team, which only Everywhere answers (0412) — the same right for both halves of one decision, never `is_admin`. **`is_service_flow_signer()` is deliberately untouched**: it also feeds `is_service_coordinator()` (team metrics, guests' availability, change requests), and somebody named gets none of that. Every place a final approval is decided asks `may_sign_off()` / `may_undo_sign_off()` by the item's own part instead: `rota_checklist_guard()`, the three write rules on `rota_checklist_progress` (`final_approver_signs_item()`), and `checklist_check_all()`. A new place that decides a sign-off asks those two, never the team's function alone. Somebody named need not be on a team: `can_open_page(uid, 'checklists')` is true for them and `rota_assignments`, `department_call_times` and `service_team_readiness` read for them (0411); in the app `pageOpening` opens `/checklists` on `PageWho.finalApprover`, which the menu (`usePageAccess`) and Settings › Access › By person (`openingFor`) both hand it. Nothing else opens by it. On the page the Sign-off box is decided item by item (`approverMaySign(approver, part, status)`), so a person named for After the service has a live box on packing-up items only. `useMyFinalApproval` answers null for an Admin (who signs everything) and under View as: a naming is one person's own, not a standing, so it has no preview and must not leak into one. |
| `expense_claims.church_card`, the last argument of `expense_claim_raise_items()` / `_edit_items()`, "Church card" under Who is owed, `PAID_BY_CARD` in `lib/expenses` (0413) | **what the church's own card paid is owed to nobody.** The Owner, 22 December 2026: "if church card wasn't used, only then should they be asked for account details to be PAID INTO", and "add church card option as well to WHO IS OWED". One choice, in Who is owed, and the form drops the bank details. Such a claim has no `owed_to`, no guest, no account and no journeys (those are paid back by the mile), held by checks on the table. **Its steps end differently**: checked, approved, then closed; `pay` is refused, and it counts as spent (never "to pay") and is kept from its approval, as a paid claim is. Its raiser may switch a waiting claim either way with Change, not a guest's. `account_name` and `account_last4` are **`''`, not null**: an app opened before 0413 reads them as text, and one null would stop it reading the whole list. Anything new that reads who is owed, or adds up what is to pay, asks `church_card` first. |
| `diary_entries.repeat_days`, `.repeat_every`, `diary_occurrences()`, `diary_free_ranges()` (internal), `diary_free_slots()`, `diary_bookable()`, `diary_bookings` + `diary_book_request()` / `_decide()` / `_cancel()`, `diary.book`, `components/DiaryWeekGrid`, `DiaryEntrySheet`, `DiaryBookingParts`, `lib/diaryBookings` (0362) | **the diary as a week of hours, and time asked for in it.** The Owner, 3 December 2026: "like in teams where you can drag and select the range of hours … The rest of the people can see pastor's available slots and then raise a request. Once approved by pastor, that slot is then blocked for that person … Some people might try to book like every free slot." **The grid**: hours down, days across; drag down a day with a mouse, or press and hold (350 ms) then drag on a phone — a finger that moves first is the page scrolling, and once holding, a non-passive `touchmove` stops the scroll; a tap or click is an hour. Free time is drawn behind everything at full width; other blocks sit in lanes over it. Whole days and the church's services sit under each date, kept in view. On a phone the week is wider than the screen and opens at today (the keeper) or the first free day (somebody booking). The sheet opens filled with the time chosen; repeats are every day, every weekday, every week or every two weeks until a date (`repeat_days` 1 Monday … 7 Sunday, none being the day it starts; `repeat_every` 1 or 2; `repeat_weekly_until` the last day) — `occurrencesBetween()` and `diary_occurrences()` are the same rule, the app's in the phone's time, the database's in `church_timezone()`. **Booking**: `diary.book` is Yes in every column (as `calls.ask`). Anybody else sees only `diary_free_slots()` — what was marked Free, less anything unavailable, any appointment and any approved meeting, from two hours ahead to six weeks — never what is in the diary. `diary_book_request()` asks for a time wholly inside it, on the quarter hour, two hours at most; one request waiting per keeper, two meetings booked ahead per keeper, six requests a week (an advisory lock per asker, so two presses cannot both pass). The keeper, or whoever opens their diary (`diary_may`), answers: yes makes an appointment entry ("Meeting with …", place = how, notes = what about) and turns down anybody else waiting on an overlapping time; no says so, with an optional word. The asker may cancel while it waits or before it begins — a booked one leaves the diary and is not binned (`app.diary_booking`); the keeper deleting the meeting cancels it, and moving it moves it (triggers; the delete one runs **before** the delete, because the foreign key's own trigger would clear `entry_id` first). Every step notifies (`diary_booking`, to `/diary`). `diary_bookings` is written only by these functions; the asker and `diary_may` read it. A View-as preview of a role without a diary shows the booking view. |
| `lib/navItems` (During the Service, After the Service, Leadership), `components/NavLayoutCard` `HOSTS` (0363) | **the menu, as the church asked.** The Owner, 3 December 2026: "the service issues one should be under during the service menu. And debrief should be under after the service menu" and "the pages visible only to pastors, admins and owners, move it under a specific menu". Issues is a tab of the Countdown (`within: '/countdown'`) under the entry **During the Service**; Debriefs is **After the Service** alone — a page with a `family` and nothing reached from it is called by that name in the menu (`menuItems`), and the church can rename it in Settings › Menu like any entry with tabs. A **Leadership** heading, last: On my way, Clock In, People (Volunteers, DBS Checks), Families, Giving Records, Guest Pastors, Registrations (Reception). **Families is an entry of its own** (the Owner, 3 December 2026, asked whether it should be: "Yes"): it was a tab under People, and its line in `NAV_ITEMS` lost `within` and `tab`, nothing else; the saved menu already listed it straight after Volunteers, so no migration. A saved menu outranks the app's own headings, so 0363 rewrites the church's: those pages out of every other heading and into Leadership, the issues straight before the debriefs, nothing else touched (idempotent). **The Leadership heading lasted a day**: 0370 regrouped the whole menu by subject, and its pages are under Attendance, People & Guests and Giving & Finance now (the row below). |
| `lib/navItems` headings, the saved `nav_layout`, `lib/menuMigration.test.ts`, the Arrivals page (0370) | **the menu, grouped by what its pages are about.** The Owner, 4 December 2026: "revisit the menu and rearrange and group them wisely. Create new group names if needed. But i want things to be properly grouped together and named". The headings had drifted: Church Life held praying, the Pastor's diary and expense claims; People & Teams held the teams and a cupboard while the people were under Leadership; Leadership held seven things with nothing in common but who opens them; money was in three places; and Serving sat beside Services. **Seven headings now, each a subject**: Teams & Rota (Availability, Team Rota, Checklists, Teams, Inventory), Services (Set Lists, Stage Layout, During the Service, After the Service), Communications (Church Updates, Chat, Polls, Feedback), Pastoral Care (Prayer Requests, Call Requests, Pastor's Diary), Giving & Finance (Giving, Expense Claims, Giving Records), Attendance (Arrivals, Clock In), People & Guests (People, Families, Guest Pastors, Registrations). **Who may open a page is the page's rule, not its heading**: Giving Records is a leaders' page under a heading everybody has, and a member sees Giving alone there. This supersedes the day-old "pages only leaders open, under one heading" (0363): the two headings that are wholly the leaders' (Attendance, People & Guests) come last instead, so everybody else's menu is the first five with nothing missing from the middle; `navItems.test` holds that. **Your own part stays first** under Teams & Rota (Availability, Team Rota, Checklists) because the phone dock slides along this list. **The saved menu had to be rewritten too** (a saved menu outranks the app's): 0370 does it only where the saved one still has exactly the six old headings, keeps what the church put above them and every page name it gave, and does nothing on a second run. That is a second copy of the arrangement in SQL, so `menuMigration.test.ts` reads the migration and holds it to `defaultNavLayout(NAV_ITEMS)`. **The page at `/on-my-way` is called Arrivals** (menu, heading, its row in Access & Privileges): "On my way" is the button a volunteer presses on the Dashboard, and the setting that switches it on; the page lists everybody who pressed it. The address, the page key and the right are unchanged. |
| `/countdown` above the headings, `/issues` as "During the Service" alone (0371) | **the Countdown is the church's to place, and it wants it at the top.** The Owner, 4 December 2026, an hour after 0370: "Who asked you to move the countdown page. I want it still outside". Nobody had. The church kept the Countdown above the menu's headings, beside the Dashboard (its own saved menu, November 2026). It went under Services when the menu was given headings, and on 3 December it went behind an entry called "During the Service" (0363): the Owner had asked for the service issues to go under that name, and they were made a tab beside the Countdown, which took the Countdown's own name off the menu. **Asked for one thing, a second was changed to make it fit.** Now: the Countdown is the third thing in the menu, above every heading, under its own name, with no tabs; "During the Service" is the issues alone, as "After the Service" is the debriefs alone (a `family` on a page with nothing beside it). 0371 lifts it in the saved menu from under whatever heading holds it to straight after the Calendar, and leaves a menu that already has it above its headings as it is. **Do not fold the Countdown into a heading or a tabbed entry again unless the Owner asks for that in so many words.** `menuMigration.test.ts` reads 0370's list less what 0371 lifts. |
| `/issues` and `/debriefs` under their own names (4 December 2026, no migration) | **the Owner drew the menu, and it has no "During the Service" or "After the Service" in it.** On 3 December the Owner said where two pages should go ("the service issues one should be under during the service menu. And debrief should be under after the service menu"), and that was built as two ENTRY NAMES, "During the Service" and "After the Service" (0363, `family`), each holding its page. On 4 December the Owner sent a picture of the menu with both names struck through and written over: "countdown" at the top, and under Services "issues during service" and "Debrief". So the two pages are plain entries under Services with their own names; the church's saved menu calls the first "Service Related Issues" and that is what shows. No page has a `family` without tabs now, and the test that allowed it is gone. Nothing in the saved menu had to change, so there is no migration: a heading version (0372) was written from the Owner's words alone, before the picture, and never shipped. **Three readings of one request were wrong before the picture was right. For anything about how the menu looks, show the Owner the menu (a screenshot from `/verify`) before shipping it, and do not rename or re-home an entry the request did not name.** |
| `gift_reports`, `gift_report_mine()` / `_withdraw()` / `_confirm()` / `_decline()`, `lib/giftReports.ts`, `components/GiftReports.tsx` (0395) | **a giver says what they gave, and the church confirms it.** The Owner, 10 December 2026, having given through the PayPal link and found nothing recorded: "What if someone clicks PayPal and when they come back they're asked if they paid and how much etc ? Wouldn't that work". **What is said is a REPORT, never a gift**: `gift_reports` is its own table beside `gifts`, so it is in no total, no statement, no Gift Aid standing and no claim, and nothing that reads `gifts` had to learn to leave anything out. It is a gift only when whoever keeps the records (`giving.records`) has seen the money: `gift_report_confirm()` calls `gift_save()` with whatever the keeper corrected (amount, day, method, fund) and a note saying where it came from; or, with `p_gift`, **ties the report to a gift already there** (the bank statement brought the same money in) and makes no second one. `likelyGifts()` offers those: the same giver, the same amount, within `NEAR_DAYS` (5), tied to no other report. `gift_report_decline()` needs a reason, which the giver reads. **A giver**: `gift_report_mine()` for anybody who may open Giving; it puts them on the records (`giving_me()`), refuses a day to come or more than a year gone, holds ten waiting at most, and the same amount, day, method, fund and link said twice is one report (0439). `gift_report_withdraw()` while it waits. **Asked on coming back**: a giving link opens in a new tab and nothing comes back, so `LinkCard` notes the press in `sessionStorage` (`PRESSED_KEY`) and `useGaveThroughLink()` (`lib/useGaveThroughLink.ts`) opens `TellTheChurchSheet` when the page is looked at again after `PRESSED_AFTER_MS` (4 s, long enough not to be a glance away) and within `PRESSED_FOR_MS` (an hour), once. "I did not give" is one press. The same sheet is behind "Tell the church about a gift" in `MyGiftReports`, which is on the Giving page for everybody, on the records or not — it is where the page now says that a link or a transfer does not show by itself (the line 0394's change put under "What you have given" was only drawn for somebody who already had a gift). **The keeper**: `ReportsToConfirm` above Overview and Gifts while any wait, and one line on the Dashboard however many (`gift_report` in `my_open_requests()`, copied whole from 0390 with that branch; **the next change to it starts from 0395's**). **Nobody is sent anything.** Read: the giver their own, the keeper all; written only through the functions (`saveOnce`'s list, `liveTables`). A confirmed report whose gift is later removed keeps saying confirmed (`gift_id` goes null). |
| Giving Records is a tab of Giving; Assisting Heads raise claims (0394); and how a gift comes to be recorded | The Owner, 10 December 2026: "Let's have giving records as a 2nd tab in giving page"; "team head or assisting heads can raise expense claims btw"; and, having given through the PayPal link and found nothing recorded, "how do you plan to record if they gave and how much they gave ... And how do we record if they pay via bank transfer." **The tab** is one line in `lib/navItems`: `/giving-records` has `within: '/giving', tab: true`, so `menuItems()` gives one entry, Giving, and `PageTabs` draws Giving and Giving Records on both for whoever may open both; a member, who cannot open the books, sees Giving alone and no strip. The page keeps its address, its rule (`giving.records`) and its own five tabs. **0394** deletes the one cell 0392 left, `assistant | claims.raise | none`: the catalog's Yes reads for both kinds of head. **How a gift is recorded has not changed, and the page now says so.** Nothing is paid in the app: a giving link opens the provider's page and nothing comes back, so a gift exists here only when whoever keeps the books adds it — by hand (`GiftSheet`), or from a bank statement (`StatementSheet`, `gifts_import()`), where a line carrying a giver's reference is matched to them and any other line waits under "no giver" to be given one. The member's "What you have given" said only "what the church has recorded so far"; it now says that a link or a transfer does not show by itself, that it comes from the bank statement and can take days, and to put the giving reference on a transfer. **Not built, and the Owner's to choose:** a PayPal download matched by the payer's email, or a card provider that tells the app as it happens (the Stripe or GoCardless choice, still open). |
| `components/GiftAidDeclarations.tsx`, `declarationRows()`, `declarationState()`, `undeclaredGivers()` (December 2026, no migration) | **Giving Records has a fifth tab, Declarations: who has made a Gift Aid declaration.** The Owner, 10 December 2026: "can we see who all gave declaration for gift aid ? Maybe in the giving records ?" The Givers tab said it a giver at a time, with a mark; this is the whole list, read from `book.declarations`, which the page already fetched (every declaration, the cancelled too; behind `giving.records` like the rest of the page). A line a declaration: whose, their reference, when and how it was made, the day it covers gifts from, and where it stands — `declarationState()`: `cancelled`, else `record_to_send` (made out loud, no written record yet, so HMRC does not count it: `inForce()`), else `check_due` (two years unchecked: `checkDue(…, CHECK_MONTHS_KEEPER)`), else `in_force`, the first that is true. Four views: Declared (everybody with one now), To do (a record to send or a check due), Cancelled, None (`undeclaredGivers()`: no open declaration, a cancelled one counting as none). A row opens `GiverSheet`, where everything about a declaration is done; nothing is changed from the list itself. **It is not narrowed by the tax year**: a declaration runs until it is cancelled. The spreadsheet has every declaration (`DECLARATION_SHEET_HEADINGS`). The page's tab row uses `threeAcross` now that there are five. |
| a call that is with somebody is tracked, and they can be reminded (0393) | The Owner, 10 December 2026: "For requests assigned to someone else, can we keep tract of the status until they send back the report ? Can we click a button to remind them to complete it ?" **Tracking keeps nothing new**: `trackingOf()` in `lib/callRequests.ts` reads a `taken` request's own history — tries and reminders counted from when it last came to whoever has it (the last `assigned`, `taken` or `follow_up` line, so an earlier caller's tries are not theirs), and what a follow-up asked for. `callStages()` is the four places a request passes through (Asked, Calling, Report, Closed), drawn with `Steps` on a `taken` or `reported` card; none for a request withdrawn or closed without a call. **Others** is a fifth tab for whoever oversees calls (`calls.oversee`): every request that is somebody else's to call; it leaves for Reports when the report is in. Five tabs do not fit a phone in one row, and left to wrap they came out ragged, so `SegmentedControl` has `threeAcross`: three equal columns below `sm`, one row from it. **`call_request_remind(request)`**: `calls.oversee` (a Pastor and an Admin out of the box, and the Owner); only while `taken`, never the caller's own call; one an hour for a request (`REMIND_EVERY_MS` mirrors it, and the button says how long is left); told through `call_tell()` like a handing-over, so the bell and the phone, and nothing to whoever asked; a `reminded` line in `call_request_events` with the name of whoever was reminded as its note (the kind is added to the check constraint; 0383's read policy already covers it: overseers, takers and whoever has the request, never whoever asked). The Dashboard reminder "A call for you to make" (`call_promised`) was already there and is unchanged. Somebody who only takes calls (`calls.take` without oversee) sees the steps and the tries, and no tab or button. |
| calls and the diary for everybody, claims for Team Heads, and the Owner on their own things (0392) | The Owner, 10 December 2026: "open up prayer requests, call requests and pastors diary to everyone. Open the expense claims as well to all team heads"; and "i raised a call request and was able to see only withdraw and delete. So if things like these are there in other pages fix it". **Opening was taking cells away, not adding any.** The catalog already started `calls.ask` and `diary.book` at Yes in every column and `claims.raise` at Yes for a Team Head; the church's own `role_permissions` cells said No (set 4 and 9 December at the Owner's word then). 0392 deletes those thirteen cells, so the catalog's Yes reads again; `permission_changes` has each with nobody's name against it. An Assisting Head's `claims.raise` cell is left at No ("team heads" was what was asked). Prayer Requests needed nothing. **Opening the diary is asking for time in it** (`diary.book`: free times, and a request); reading it stays the keeper's. **The Owner on their own things, three places.** (1) `pages/CallRequestsPage`: `others` left out the viewer's own request, and the lists that carry the steps are made from `others`, so the Owner's own had only the asker's card. The database (0383) and `stepsForCall()` already excepted the Owner; now `others` does. It is under "Your own requests" as well. (2) A request to be clocked in: `clock_in_decide()` refused the caller's own with no exception, and `fetchClockInRequestsToAnswer()` left it out. Both except the Owner now (`is_super_admin(me)`, as `verify_dbs()` does since 0325: there is nobody above them to do it); the row says it is their own and that the record will say so. (3) `pages/PrayerPage`: "Ask someone to pray" was hidden on one's own request though `prayer_assign()` never refused it (it only never asks the author); it is offered to whoever may assign. **Checked and left alone:** a claim (`stepsFor()` has the exception, and the Owner's own claim carries its steps under "Your claims"); a DBS (0325); a request to join a team (the Owner sees every team and never asks); booking time in your own diary (you write in it); removing or blocking your own account. **A new "nobody does their own" rule needs the Owner's exception in the function and in whatever list feeds the screen**: the second is the half that was missed twice. |
| `lib/guestTimeline.ts`, `components/GuestTimeline.tsx`, `components/GuestOverview.tsx`, `fetchGuestLedger()` (December 2026, no migration) | **Guest Pastors has three tabs: Directory, Timeline, Overview.** The Owner, 10 December 2026: "a timeline view (for a single pastor or all pastors or selected ones) ... like we see in service planner", and "a dashboard showing relevant information and total money given to them"; "visible only to pastor and owner and admins". All three are behind the page's one right (`guests.pastors`: a Pastor and an Admin out of the box, and the Owner), and read only tables that right already reads, so nobody sees a sum who could not open a pastor's page and read it there. The tab and the pastors picked are in the address (`?tab=timeline&who=id,id`), which is how a pastor's page links to their own timeline. **Timeline** reuses the planner's `TimelineRow` / `TimelineCard`: the day a visit began on the rail, green as far as today, a Today marker between what is to come and what is over (`todayIndex()`), the visit on a card with its services and what was given by kind. A visit with no days yet is at the coming end. **Overview** (`overview()`): now and next; five figures for all time or one year; what the money was for; year by year (a year's line is a button that narrows to it); a line a pastor (`sortTotals()`). **The sums are of visits that have begun** (over, or on now): one still to come is not a visit made or a day hosted, so `toCome` says how many there are and what is already written on them, beside the sums and never in them; a pastor who is only coming still has a line under All time. **Money is counted in the year of the visit it was for**, so a year's visits and a year's money are the same visits. **Paid expense claims for somebody on the guest list are beside the total, never inside it** (`ledger.claims`: `paid` or `closed`, by `guest_pastors.guest_id`; row security hands back none to somebody who handles no claims): a church may write the same money on the visit and raise a claim for it, and adding the two would count it twice. Somebody waiting for approval from the open link is in neither. `fetchGuestLedger()` pages a thousand rows at a time (`everyRow()`); `fetchDirectory()` still does not. Bars are one colour with the figure always written beside them. |
| `giving_collections`, `giving_small_claims`, `small_donations_year()` (0391) | **the small donations scheme: claiming on the plate.** The fourth gap found against HMRC's guidance on 10 December 2026 (0390 is the other three); the Owner: "build all four gaps". GASDS lets a charity claim 25% on cash, and contactless card gifts, of £30 or less with no declaration. The app had a line saying to ask an accountant. **A collection is a total, not anybody's gift:** it is kept beside `gifts` and not among them, and counts in no giver's giving. It holds what HMRC asks to be kept: the total, each note and coin (`denominations`, keyed by value in pence; **no £50 note, a single one is a gift over £30**), the day collected, the day paid in (cash only: HMRC counts cash "collected and banked"), where, what the event was, about how many were there, who counted. `collection_save()` refuses one not said to be small donations only. **A claim is for one tax year.** `small_donations_year(tax_year)` is the one place the sums are done, for the page and for `small_claim_make()`: what is ready (contactless, and cash once banked), less what earlier claims took, cut to the lower of £8,000 a year and **ten times the Gift Aid donations of that tax year that are in a Gift Aid claim** (the matching rule: so Gift Aid is claimed first), with `limited_by` saying which cut it and `claim_by` the last day (two years after the tax year ends). The claim takes every ready collection and records `collected_pence` beside `total_pence`, what was claimed after the limits. Undone until marked sent, as a Gift Aid claim is. **The app does not submit anything:** whoever claims gives HMRC the total in Charities Online. **What it does not decide:** a charity with community buildings, or connected to others, may have another limit; the page says so. `lib/smallDonations.ts` reads the answer and says it and does not work it out again: **do not add the limits to the app.** `components/SmallDonations.tsx` is the panel under Gift Aid on Giving Records. `giving.records` for all of it; no new right, page or preview. Read from gov.uk: the guide's small donations page, "Claiming a top-up payment on small charitable donations", and HMRC's community buildings spreadsheet. |
| Gift Aid as HMRC asks: said out loud, living abroad, checked each year (0390) | The Owner, 10 December 2026, sent HMRC's page on Gift Aid declarations "to see if we missed anything or not"; told what was missing, "build all four gaps" (the fourth is 0391). Read from gov.uk that day: the Gift Aid guide, HMRC's detailed guidance chapter 3 (3.5.5, 3.6.2, 3.7.2, 3.9.2, 3.10.1), the model declaration forms, and HMRC's own claim spreadsheet. **A declaration made out loud is not a declaration yet.** HMRC: unless a recording is kept, a written record must be sent to the donor and the declaration "is not effective" until it is. `gift_aid_declarations.written_sent_on`; `gift_aid_standing()` answers `no_written_record` for a gift only such a declaration covers, so it is in no claim; `gift_aid_written_sent(declaration, day)` is the keeper's, and a null day unsays it unless Gift Aid was claimed under it. `inForce()` in `lib/givingRecords.ts` is the same test for the page; `writtenRecord()` writes the letter (what was said, the tax, the 30 days to cancel as if never made, both dates), and `cancelVoids()` is that promise kept: `gift_aid_cancel_one()` marks it `voided` (0439), which covers no gift. **Do not treat `how = 'spoken'` as in force anywhere without that test.** **Where a giver lives:** `givers.residence` is `uk`, `islands` (the Channel Islands or the Isle of Man) or `abroad`; a non-UK donor's declaration says "I am a non-UK donor" (`gift_aid_wording(past, non_uk)`), their address is needed in full (`giver_address_gap()` is what `no_address` asks), `islands` keeps no postcode at all (a check constraint), and `hmrcScheduleRows()` writes them as HMRC's spreadsheet says: the address in the house column, `X` for the postcode. A first name goes into the schedule as its first word ("up to 35 characters with no spaces"). A home that moves into or out of the UK under an open declaration cancels it from that day and makes a new one (a member's own, in `gift_aid_declare_mine()`); for a keeper's edit the sheet says to. **The yearly check:** HMRC asks a charity to remind donors regularly and to check details every two years. `gift_aid_declarations.confirmed_on`; a member is asked on Giving and by `my_open_requests()` kind `gift_aid_check` twelve months after it was made or last confirmed (`CHECK_MONTHS_MEMBER`), and answers with `gift_aid_confirm_mine()`; putting a name or address right through `gift_aid_declare_mine()` under a standing declaration keeps the declaration and counts as a check. The keeper sees Check due after twenty-four months and records one made in person with `gift_aid_confirm()`. **An unconfirmed declaration is still claimable:** HMRC asks for the reminder, not a renewal. Nothing is sent to anybody: the reminder is in the app. `gift_aid_wording()`, `gift_aid_declare_mine()` and `giver_save()` gained arguments with defaults and are still one function of the name. `my_open_requests()` was copied whole from 0385 with one branch added: **the next change to it starts from 0390's.** No new right, page or preview. |
| several times to be called, and a giving reference with the giver's name in it (0386) | The Owner, 10 December 2026: "for call requests let's add ui option to use that to add multiple timings for availability or even time periods as well"; "for giving make that reference code unique and somewhat linked to their name or profile or something instead of something generic". **Calls:** `call_requests.best_slots` (jsonb, up to six of `{day, date?, until?, from?, to?}`; `day` is any, weekdays, weekend, mon to sun, or date) beside the free words in `best_times`, which stay. **NULL where none were given, never `[]`:** 0359 puts a deleted request back with `jsonb_populate_record()`, and one deleted before 0386 has no such key. `call_slots_clean()` reads what the page sends strictly (a date not passed and within 90 days, a run of dates within 31, `to` after `from`) and writes back only the keys it knows; `call_request_ask()` has a sixth argument, `p_slots`, and is still one function of the name. A time is kept as it was said, not as instants, and its clock is the church's. In the app: `lib/callSlots.ts` (**not `lib/callTimes.ts`, which is the teams' call times before a service**) has the form's row, `slotProblem()` in the database's own words, `slotWords()`, and `goodTimeNow()` for the mark on the caller's card; `components/CallSlots.tsx` is the rows in the form and the lines on the card. "Any day, any time" never earns the mark; "around a time" is half an hour either side. The asker's own card shows what they said and no mark. No new right, page or preview. **Giving:** a giver's reference is `RIM-GRACEF-0042`: the first name's first word, up to seven letters, **then the first letter of the surname's last word** (0389; the Owner, asked what happens with two people of one first name and offered the initial, "Yes, add the surname's initial": the number already kept two Graces apart, but the name check on a statement could not, so a number mistyped into the other Grace's was put with her silently. The name part stays eight letters at most, so the whole is seventeen characters and fits a bank's eighteen). 0389 remade every giver once, as 0388 did. What follows is 0388's account, which 0389 built on: the reference was `RIM-GRACE-0042`, **the first name's first word** (0388; the Owner the same day, "Let's make the reference the first name": a family shares a surname, so it said which household and not which person. 0386 itself used the surname's last word), up to eight letters, capitals with accents written plainly (`giving_reference_for()`); the surname's last word where the first name has under two letters; `RIM-0042` where there is no name to use. 0388 remade every giver already on the records once, with the reference each had kept in `reference_was`, so nobody was left with a button to press and the surname form still matches on a statement. The number is what makes it unique and is the same as before. **`reference` is no longer a generated column:** the trigger `givers_reference_is_set` makes it on insert and keeps it on every update, so a name put right later does not change what is on somebody's standing order. **0387 added the one way it is made again, at the Owner's word ("Add a button to remake the reference from a corrected name"):** `giver_reference_remake(giver)`, for whoever holds `giving.records`, sets it from the name the record holds now and puts the one it had on the end of `givers.reference_was`. The trigger still keeps both columns on every other update and lets that function through by `rim.giver_reference_remake`, which only it sets. `gifts_import()` and `giverIn()` take the name in the reference a giver has **or in any they had before**, so a standing order set up with the old one keeps matching; the number never changes, so no two givers come to share one. `reference_from_name(givers)` is a computed column (`givers?select=...,reference_from_name`): what the saved name gives today. The giver's sheet (`components/GivingSheets.tsx`) offers the button only where that differs from the reference (`referenceToRemake()`), so the app holds no copy of `giving_reference_for()`: do not write one. Nobody is notified; the giver sees the new reference on Giving. `gifts_import()` finds a giver by the number, and where the line carries a name between RIM and the number, only if it is the name in that giver's reference: a mistyped number under somebody else's name waits to be matched by hand. `RIM-0042`, `RIM 0042`, `RIM0042` and `GIVE0042` still match. `giverIn()` in `lib/givingRecords.ts` is the same rule for the count the import sheet shows: **one rule written twice, change both or neither.** |
| a guest pastor's visit as the church has arranged it, and an open link to register by (0384) | The Owner, 10 December 2026: "a link that be sent to him via email which shows information regarding the service time, their accommodation if set by church etc"; asked what else it should carry, ticked a contact person, travel and pickup, meals and schedule, and a note from the church; asked how a first-time pastor registers, "Both option 1 or option 2 are supported". **One link, as before:** `guest_pastor_visits.plan` (jsonb: `stay`, `contact_name`, `contact_phone`, `travel`, `meals`, `schedule`, `note`; `guest_plan_clean()` keeps only those, trimmed) is what the church has arranged, set by `guest_visit_plan_save()`; `guest_form_view()` now gives `plan` and `talks` (`guest_visit_talks()`: the visit's `guest_pastor_talks`, with each service's start time from its first `service_sessions.start_time` where it still has a running order, and never `notes`). `components/GuestVisitDetails.tsx` draws it the same on the pastor's link and on the visit's card, so whoever keeps the directory sees what the pastor sees. **`planParts()` is one rule written twice** (`lib/guestPastors.ts` and `supabase/functions/push-notify/guestPastor.ts`, because the function cannot import the app): the headings and their order; change both or neither. **A fourth mail kind, `plan`** (`guest_visit_send_plan()`, pressed by the keeper, six at most, never on its own): the details written out in the email and the link. `lastSend()` and `formState()` count only `invite` and `reminder`, or emailing the details made a form "waiting" that was never sent. **push-notify was redeployed for it.** **The open link** is one token in `guest_open_link` (one row while it is on; `guest_open_link_set(true)` makes a new one and the old stops at once). `/guest-register/:token` is the same form with every answer theirs (`GuestOpenFormPage`, no photo upload); `guest_open_submit()` makes a pastor with `pending = true` and a visit whose days are theirs, runs `guest_form_submit()` on it so every check is the form's own and a refusal undoes it all, and hands back their own link. **It is the one door here with no account and no invitation behind it:** thirty waiting at most, five in ten minutes, and `guest_form_submit()` queues no thank-you while the pastor is `pending`, or anybody could have the church email any address. A pending pastor is in "Waiting for approval" above the directory and not in it; `guest_pastor_approve()` lets them in, Remove takes them to Recently removed like any other. **`scrubPage()` now cuts `/guest-form/…` and `/guest-register/…`** out of error reports: the first was the key to a pastor's form and went with every report from that page. **`Tile` dropped the `aria-label` it was given** (a hyphenated prop is not type-checked, so nothing said so): a section or an article now keeps its name; a plain div still takes none. No new capability or preview: all of it is `guests.pastors`. |
| a call request has a category, is handed to somebody, and comes back with a report (0383) | The Owner, 10 December 2026: "people can raise request to call pastor ... (can choose from categories). We could add more categories later in settings too"; "pastor or anyone pastor assigns ... should submit a report which is then sent to that assigned person and pastor"; "pastor can then choose to like close this prayer request or not". Asked one by one: assigning is for requests people raised; the report is for the Pastor and whoever called; what is heard can become a private prayer request. **Two new rights.** `calls.oversee`: hand a request to somebody (`call_request_assign()`), read every report, `finish` or `follow_up`, keep the categories. `calls.help`: be handed a request, see only those, `tried` and `called`. Both a Pastor's and an Admin's out of the box. **The Owner chose reports for "Pastor and the caller only"; an Admin's `calls.oversee` cell still starts at Yes by the standing rule (§6), and is one cell for the Owner to turn off. It was said in the report, not closed.** `calls.take` is as it was: every request, and "I'll call". **A status, `reported`:** Called from anybody who does not oversee calls needs a report (`p_note`), and the request waits, not finished, until an overseer closes it or sends it back with what still needs doing. An overseer's own Called finishes in one, as before. `isOpen()` is false for it: it waits on a reader, not on a call. **Who reads a report** is the policy on `call_request_events`: a `called` line for whoever wrote it and whoever oversees calls; every other line for whoever takes calls or was handed the request; whoever asked reads none. So an Admin with oversee off reads a request and its history and no report. **`handed := coalesce(r.taken_by = uid, false)`:** without the coalesce a request nobody had taken made the whole permission test null, and null is not refused. **Categories:** `call_categories` (hidden, never deleted), seven to start; `call_request_ask()` takes a fifth argument and the four-argument one is dropped so there is one function of the name; `call_request_step()` the same with `p_prayer`. **A prayer request from a call:** `p_prayer` with `called` inserts a private `prayer_requests` row in the name of whoever asked for the call and a `prayer_updates` line saying who added it; the pastors are told by 0198's trigger. The caller ticks that the person agreed; the database cannot know. **Naming who may be handed a call** is Settings › Call Requests (`components/CallSettingsCard.tsx`, the room's key is `calls.oversee`): `permission_room('calls.help')` is `calls.oversee`, so a Pastor gives that one right by team or name without holding the grid. The page opens by any of the four rights (`lib/pageOpening.ts`). **A report waiting is on the Dashboard since 0385:** `my_open_requests()` has a `call_report` branch for whoever `call_overseers()` names (so not the Owner as Owner while somebody else oversees calls), which goes when the request is closed or sent back; `REMINDER_KINDS.call_report` in `lib/reminders.ts` is its words. The function that the Dashboard reads is `my_open_requests()`; there is no `my_reminders()`. |
| a repeat with no last day, five-minute meetings, and the time others asked for (0382) | The Owner, 10 December 2026, going through the diary point by point: free time "repeat ... with or without an end date"; "if a person just chooses 5m of that slot, pastor can see that and accept that slot. Others should be shown that someone else has raised a request if they choose an overlapping time slot ... and should suggest any other 2 or 3 time slots for them. Others should also see the time slot that's blocked by others (name hidden obviously)"; and the grid stays on the quarter hour, "if they want shorter time than that, they can change it in the modal". **No end date is `repeat_weekly_until = 9999-12-31`** (`NO_END`, `neverEnds()` in `lib/pastorDiary.ts`), not null and not a new column: a repeating entry IS one whose until is set, in every function and on every screen, and 0359 restores a deleted entry column by column. `diary_occurrences()` and `occurrencesBetween()` both stop at the end of the span asked for, so nothing walks to that day. **Never print that date:** the sheet shows "Stops repeating: Never". **Meetings are on the five minutes** (`diary_book_request()`, was the quarter hour), so five minutes is the shortest; `diary_free_slots()` shows free time of five minutes or more, or what is left of an hour after 10:00 to 10:05 could not be asked for. The grid still snaps to the quarter hour (`BOOKING_RULES.stepMinutes`); the sheet offers 5 and 10 (`lengthsFor()`, `startsIn()`). **`diary_taken()`** (security definer, `authenticated`, for whoever may book) gives other people's waiting and approved bookings as when and which, three columns, never who or what about, and never the caller's own. Row security on `diary_bookings` is unchanged. On screen they are the `asked` (dashed grey) and `taken` (solid grey) tones of the week grid. **An overlapping request is still allowed** and waits behind (0381's queue says so); the sheet warns and offers `otherTimes()`: up to three of the same length, nearest first, in free time nobody is waiting on. The page reads all the free time ahead once (`['pastor-diary','bookings','free',keeper]`) and draws a week of it, so the offers can be in another week. A yes still turns down the overlapping others (0362). No new capability, page or preview. |
| your place in the queue for the Pastor's time (0381) | **0362 told whoever asked for time only "Waiting for an answer".** The Owner, 9 December 2026: "pastor can mark when he's available and people can see those and raise request during that availability period. Can show a queue counter so that they can see at what point they are in the waiting list or something." **`diary_queue()`** (security definer, `authenticated`) returns the caller's own waiting requests, each with its `place` (one more than the requests waiting with the same keeper asked before it, by `created_at` then `id`), how many are `waiting` with that keeper, and `same_time_before`, how many of those ahead asked for a time that overlaps (a yes to one turns the rest down, 0362). **Numbers, never names:** row security still keeps the rows to the asker and the keeper; the counting is done as the owner, and only the caller's requests come back. **A request whose time has gone counts for nothing:** it can no longer be said yes to, so it holds nobody up. Nothing is stored; the place is worked out when read, and `diary_bookings`' live trigger moves it on everybody's screen. **The keeper's "asking for your time" list is in the same order** (`DiaryRequestsWaiting` sorts by `created_at`, no longer by when the meeting is), or the place would mean nothing. On screen: `queueLine()` in `lib/diaryBookings.ts`, under each waiting request in "Your requests". **Booking is still not open to everybody on production:** the six `diary.book` = none rows (assistant, coordinator, head, member, newcomer, overwatch) stay. The Owner, 9 December 2026: "Don't turn it on for everyone yet. Just implement the feature for now. We'll make it live once it's working well." Opening it is deleting those six rows (the catalog's default is everybody); do it only when the Owner says. `calls.ask` is set the same way and is a separate decision. No new capability, page or preview. |
| things on a row start where the rest of it does (9 December 2026, no migration) | **the Owner's screenshot of the Dashboard's Celebrations card on a phone: "Fix these kinda of broken alignments etc everywhere in the app".** A row of two ends (person at the left, "Today / Wed 9 Dec" and the wish button at the right) had wrapped; its right end fell to a line of its own starting under neither the icon nor the name; "Wished ✓" was an unfilled button whose word began its padding in; the date ended a third short of the edge; and the row sat in a box in a box in the panel. **Three kinds of fault, now each caught by `verify/defects.mjs` on every page:** (1) *wrapped row out of line*: a `flex-wrap` row laid out as two ends whose far end has fallen to its own line and starts more than 3px off every column the first line starts things at; (2) *words inset from the line*: a control with no fill and no edge (a ring drawn as a shadow counts as an edge) whose first ink starts 6px or more inside its box, directly above or below a line of words that starts where its box does. A third check, for a box in a box in a box, was tried and dropped: everything else it found was a callout or a preview drawn so on purpose. **What was fixed:** the Celebrations row is three columns (icon, person, when flush right), with wishing on its own line under the name; "Wished ✓" is a disabled button with no padding; the group box round the rows is only a clip now, pulled out by a row's padding so a row's icon sits under the panel's own. Call Requests' Withdraw and Delete are filled small buttons. A role's Permanent and Checklist on Teams are words with a chevron and no box (`DISCLOSURE`), and on a phone the role's actions are always a line of their own starting under its name. **The rule for a new row:** if it can wrap, decide where its second line starts (under the name, or a column of its own); never leave it to `justify-between`. And a button with no fill does not start a line under words. The sweep's fixtures now have a birthday today, already wished, and one in two days; `PROBE="<expression>"` prints a measurement from the page. |
| a template's sessions, moved and added in the middle (6 December 2026, no migration) | **the template editor kept its sessions in the order they were typed and added a new one only at the foot.** The Owner: "When i edit a template I'm not able to reorder things when i wanna add something new and all that." Each session row has the app's own grip (`DragHandle`, `useDragReorder`: hold and drag with a finger or a mouse, Arrow Up and Down on it with a keyboard), and "+ Session below" adds one under the row it belongs after, with its name box in focus; "+ Add session" at the foot is as it was. **The form's rows have keys of their own now** (`SessionDraft.key`, made on the page and never saved): they were keyed and edited by their place in the list, which cannot survive a row moving. Everything that changes a row goes by its key (`patch(key, …)`). The order is the form's until Save, as every other change here is, and Save sends the sessions in the order shown; `isTemplateFormDirty` reads the order, so a move alone counts as a change to be saved or lost. The three ways of adding to a session ("+ What to do", "+ Who leads, from a rota", "+ Session below") share one wrapping line, flush under each other on a phone; they were stepped in by a margin that only made sense side by side. Nothing changes in a service already made from the template beyond what saving a template already did. To try a drag in the sweep: `DRAG="Reorder Conclusion:-330"`. |
| the band on the exported running order (6 December 2026, no migration) | **the planner's card listed the rest of a following session's team; the exported sheet had only its leaders.** The Owner: "Let's show the band as well in the export", "From service planner". `SheetSession.team` (`lib/serviceSheet.ts`): under a session's leaders and before its stand-ins, translators and note, a "WORSHIP TEAM" heading, then a line or more for each of the team's groups with the group's name at the left ("Also on Worship" for roles in none) and its people as prose, each with their role in brackets. **Prose and not pills:** a band is read as a list, and eight pills would bury the leader above them. **Each person is kept whole on a line** (`wrapPeople`): "Ben Thomas (Keys 1)" goes down together; the first cut left "1)" alone. The page hands it over where the dialog opens (`exportWithTeams()` in `ServicePlannerPage`), off the same `follows.teamFor()` the card draws, so the sheet cannot say something the card does not; it is the people `service_follow_teams()` answers with (0377), so anybody who may open the running order gets the band on their export, as on their screen, and nobody new sees anything. A session that follows nothing, or whose team has nobody else on, draws exactly what it drew. To look at what an export draws: the sweep's `DOWNLOAD="JPG"` (or `PDF`) with `CLICK="Actions for this service,Export"` saves the file. |
| whoever plans the service changes a rota session's leaders too (0380) | **0376 to 0379 had the rota decide: once it had somebody, a leader could not be added in the planner, and the way round was to set the whole session by hand and lose the rota for it.** The Owner, 5 December 2026: "I should also have option to add from service planner the worship leaders as well (in case there's like a change and the worship leaders are busy to update the rota and al that)". **A following session is led by whoever the rota has for it AND whoever a planner adds.** Somebody added in the planner is `from_rota = false` and stays until a planner takes them off: `session_follow_sync()` only ever removes the rota's own rows (0378 removed typed names once the rota had anybody; that is gone). The rota naming the very person a planner added makes the row the rota's. Nothing is refused any more: `session_leads_follow_the_rota()` (BEFORE) is left with one job, nobody says for themselves that a row is the rota's. **Taking one of the rota's leaders off a session is kept on the rota, once:** `rota_assignments.not_sessions` / `guest_rota_assignments.not_sessions` (uuid[], null = they lead every session), written by the worship head on Team Rota (`rota.assign`) and by `session_lead_hand_reaches_rota()` (AFTER insert or delete on `service_session_assignees`, security definer) when a planner deletes a `from_rota` lead row or adds back somebody kept off: `svc.sessions`, as writing a session's people always was, and it touches that one fact on the rota row and nothing else. Only a statement that is itself somebody's counts (`pg_trigger_depth() = 1`, not `rim.same_person_moving`): a session deleted with its people, the rota's own tidying and a stand-in or translator are none of it. **This replaced 0379's `only_sessions`** (the sessions somebody DID lead), which needed a rule for a listed session being renamed or removed, could not say "none", and left a leader off a session added later. A list of the sessions somebody does not lead needs none of that; an id of a session that has gone counts for nothing. `only_sessions` is still a column, always null and read by nothing, because the build deployed before this asked for it: **drop it in a later migration, not before.** On screen: the planner's `LeadPicker` is on every session whoever plans may edit, following or not; the chip beside it is `followChip()` ("From the Worship rota", "From the Worship rota, and added here", "Follows the Worship rota"). `RotaLeads` reads `not_sessions` through `ledOf()`, lets the last one be switched off, and shows on a row with a single session when its leader is off it, or the worship head would read a leader who is not leading. No new capability, page or preview. |
| Worship Leader 1, 2, 3 are head counts, not sessions (0379) | **0376 and 0378 matched a session called "Worship 2" to the rota's Worship Leader 2. That was read off production, where the slots happened to be filled in order, and was never the church's rule.** The Owner, 5 December 2026: "Worship leader 3 doesn't mean link to worship 3. That's now how it is. Worship leader 1, 2 , 3 etc are just head counts. There could be one or more worship leaders for a single worship." **So a session called Worship, with a number or without, follows the worship team's whole leaders GROUP** (`session_follow_by_name()`, and `followByName()` in `lib/sessionFollow.ts`: one rule written twice, change both or neither). The number in a session's name is which worship of the service it is; the number on a role is how many leaders. **Two worship sessions in one service:** asked, the Owner chose that the worship head says, on the rota. 0379 kept this as `only_sessions`, the sessions somebody DID lead; **0380 replaced it with `not_sessions`, the ones they do not, and the rest of this row's account of narrowing and healing is history: read the 0380 row.** `session_follow_leads()` leaves somebody out of a session they do not lead. **A narrowing heals itself:** it counts only while one of the sessions it names still follows that person's role (or the role's group); a session renamed, unlinked or deleted never leaves a leader leading nothing, and the service's other following sessions are re-read when that happens (`service_follow_resync`, the `service_sessions_follow_changed` and `_follow_removed` triggers). `ledOf()` reads it the same way on the page: **never read `only_sessions` on its own.** Writing it is a change to a rota row, so it is `rota.assign` and nothing new; no new capability, no new page, no preview to add. **On screen:** `components/RotaLeads.tsx` on Team Rota, a "Leads" line of pills on a row whose role two or more sessions of that service follow, never all off; somebody who cannot assign sees "Leads Worship 2 only" and nothing when a leader leads them all. **A leader narrowed away is no part of that session:** `teamOnRota()` leaves out anybody in a role the session follows who is not leading it, unless they are a shadow (`service_follow_teams` now says `shadow`), and `my_team_sessions()` does not count a leader's rota row as being "on the team" of a session. **"Leave it as it is":** asked about the services already on the rota, the Owner chose to keep what each showed, so 0379 turned the old matching into narrowings for every service to come with more than one numbered worship session, before unlinking, and deleted the "worship N follows Worship Leader N" rules 0376 had written into the templates. It ran with `rim.session_follow_quiet`: nobody was told. **Do not infer a rule about how the church works from what its data happens to look like; ask.** |
| a session called Worship follows the worship rota by its name, and can be typed while the rota is empty (0378) | **0376 linked a session only when its template said so or somebody chose; one named "Worship" by hand linked nothing, and a linked one could not be typed into even when the rota had nobody.** The Owner: "I want it to be something dynamic", then "Go with your best recommended decisions. I just want it to be dynamically work". **By its name:** `session_follow_by_name()` says "Worship" follows the leaders group of the worship team (`departments.is_worship`, else one called Worship; a group called Worship Leaders or Leaders) and "Worship N" its Worship Leader N (or Leader N): **that half was wrong and 0379 replaced it, a numbered session follows the group too.** `session_follow_wanted()` is what a session should follow left to itself: its template's word for the name FIRST (`service_template_follows`), else the name's. A BEFORE trigger sets it on insert and on rename; `sessions_follow_rederive()` brings the sessions to come into line whenever a role or group is made, renamed, moved or deleted, a team becomes the worship team, or a template's rules are saved. `followByName()` in `lib/sessionFollow.ts` is the same rule for the words shown before anything is saved: **one rule written twice, change both or neither.** **A person's choice is not overruled:** `service_sessions.follow_chosen`. The database sets it, not the app: a statement from the app that itself changes `follows_*` is a choice (`pg_trigger_depth() = 1` and not `rim.follow_auto`), which is how "Set who leads by hand" from a phone still on yesterday's build is honoured. The database's own bringing into line sets `rim.follow_auto`; a role's deletion arrives from inside a trigger. Unlinked by choice, the names stay as the planner's; unlinked by its name or template, the rota's people go with the link. **The rota decides when it HAS somebody:** `session_follow_sync()` removes typed leaders only once `session_follow_leads()` is not empty, and `session_leads_follow_the_rota()` refuses a typed leader only then. While the rota is silent the planner names who leads (the Owner's mid-service case) and the page shows the picker (`rotaSilent`: no `from_rota` leader on it), "Follows the Worship rota" instead of "From", and "Until the Worship rota has a Worship Leader 3". **`after update of <column>` does not fire for a column a BEFORE trigger changed:** 0376's follow-changed trigger was written that way and would have missed every link made by a rename; it is now `after update ... when (old is distinct from new)`. Check any other column-list trigger before changing its column from a BEFORE trigger. This reverses two things 0376 did on purpose, at the Owner's word: a session renamed to a worship name now links, and a leader can be typed into a linked session while the rota is empty. |
| the band on a session's card, for everybody who reads the running order (0377) | **0376 read the team off the rota's tables, which a Church Member on no team cannot read; the running order is open to every Church Member.** I had told the Owner the band would show to "anyone who can open the Service Planner", built it to the rota's narrower rule instead (to widen nobody's read of personal data unasked), and said so. The Owner: "Show the band to everyone". So `service_follow_teams(p_service)` answers it for whoever `can_open_page(uid, 'service-planner')` lets in: the people the rota has on the teams THAT service's sessions follow, as name, role, role id, team id and the rota's key for a person (an account's id, or `guest:<id>`), and nothing else: nobody of a team no session follows, nothing for a service whose sessions follow nothing. `useSessionFollow()` asks it instead of `rota_assignments` and no longer gates in the page: the database decides, and a preview of a Church Member shows the band because a Church Member is shown it. **The rota tables' own policy is unchanged:** Team Rota, Availability and Checklists are as closed to a Church Member as they were. A church that closes the Service Planner to Church Members closes this with it. This is the Owner widening who sees names on purpose, for one card; it is not a licence to read the rota for anybody else's page. |
| what has ended is not "On today" (5 December 2026, no migration) | **the Dashboard's banner asked which days an event covers and never when it ends.** The Owner: "the whole night prayer was until 1am today. So since it's passed, it doesn't make sense to show it in the main dashboard page". It was kept as 4 December 20:30 to 5 December 01:00, a run of two days, so `eventsOnDay()` had it "On today, Day 2 of 2" all of the 5th. Now `eventsOnDay(events, today, clock)` leaves out what `endedBy()` says is over: today is its LAST day and its `end_time` has passed. For a run, `end_time` is when it ends on the last day (the Calendar says "until 1:00am" there, `lib/churchDiary`), not on each day. **No end time, no ending:** it stays on for its whole last day. **One day that ends before it starts** (20:30 to 01:00 with no `ends_on`) ends tomorrow morning and is never over on its own evening. The Dashboard gives it its own half-minute clock as "HH:MM", so the list is worked out again when the minute changes. The Calendar is untouched: it is the record of what was on, and still shows it. |
| a session takes whoever leads it from a team's rota (0376) | **the worship leaders were on the rota and typed again into the planner, or not typed at all.** The Owner: "Wouldn't it be easier if the service planner auto populates based on the workship leader they assign ? And would be great if the rest of the band or people in worship team that supports the worship team is also shown in that worship card". Asked, the Owner chose: the rota decides; a session added mid-service must still be nameable by hand ("without having to rely on the rota purely"); one "Worship" with several leaders is led by all; the band sees it on their Dashboard. **A session is in one of two states.** `service_sessions.follows_role_id` or `follows_group_id` (never both): its leaders are the rota's, as ordinary `service_session_assignees` rows marked `from_rota`, kept in step by `session_follow_sync()` from triggers on `rota_assignments`, `guest_rota_assignments`, `department_roles.group_id` and the session's own link. Neither: set by hand, as every session was. **The rota decides is held in the database:** `session_leads_follow_the_rota()` refuses a leader added, changed or removed on a following session by a direct statement (`pg_trigger_depth() = 1`); the rota's own writes, cascades and 0293's guest-to-account move arrive from inside a trigger and pass. Standing in and translating stay the planner's. **Do not write lead assignees from a new RPC without thinking about that guard:** a function called by the app runs at depth 1 and is refused on a following session; unlink first (`set_service_template_follows` does). **Where the link comes from:** `service_template_follows(template_id, session_key, role_id | group_id)`, by the session's NAME as `service_template_descriptions` is (a template's session rows are deleted and rewritten on every save), applied by a BEFORE INSERT trigger: a session MADE with a name its template knows follows from the start. One RENAMED to it does not, on purpose: a session added in the planner is inserted as "New Session" and named after, and the Owner wanted that one to be theirs. Because `save_service_template()` renames a service's rows BY POSITION, the template editor calls `set_service_template_follows()` AFTER the template's own save: it brings the services to come into line by name (links a by-hand session with nobody typed in; unlinks one following what the template used to say and takes the rota's people off it, or "Prayer" would keep the worship leaders; leaves one a planner linked themselves; leaves one with a typed leader, whose name would otherwise be lost while the rota is empty). `p_upcoming false` is the editor's "Leave them as they are". **The rest of the team on the card is not stored:** `useSessionFollow()` reads the service's rota and `teamOnRota()` groups it by the team's own role groups, leaving out whoever leads. It is read under the rota's own rule and ALSO gated in the page by that rule (`standing !== 'church' || canOpen('/rota')`), because a View-as preview reads as the previewer: without the gate a previewed Church Member would see the band. (That gate, and the read off the rota's tables, lasted a day: see 0377, the row above. The Owner wanted the band shown to everybody.) **The band's Dashboard** is `my_team_sessions()`, a function of its own and not more rows from `my_sessions()`: an app from before today reads an unknown `part` as "You are leading" (`.catch('lead')`), and the database goes live before the frontend. `MySessionsCard` merges the two (`teamAsShown`, `saysOf`). **Telling people:** a leader the rota puts on is told as anybody put on a session is (`session_assignee_is_told`), since a person did that in the app. The migration's own linking of services already on the rota tells nobody (`rim.session_follow_quiet`): they were told by the rota, and sending to real people is the Owner's yes each time. The backfill links, in every template and in services from today, "Worship N" to "Worship Leader N" and "Worship" to the Worship Leaders group of the team with `departments.is_worship`; past services stay as typed. A shadow on a role does not lead. A deleted role unlinks its sessions (FK set null) and the names stay as typed. |
| one day of a repeating diary entry can be changed or taken out by itself (0375) | **a repeating diary entry is ONE row, so a change changed every day of it and Delete deleted them all.** The Owner, of the Pastor's Diary: "i hope that he has ability to repeat those things as well as make changes to single item of a repeating thing as well... Same like in church calender". (Unavailable time and repeats were there already: 0354, 0362.) The Church Calendar keeps a row per occurrence under a `series_id`; the diary does not, and was not made to. Instead `diary_entries.repeat_except date[]` holds the days a repeat skips, `diary_occurrences()` leaves them out (so `diary_free_ranges` and `diary_book_decide` follow without being touched), and `occurrencesBetween()` in `lib/pastorDiary.ts` does the same: **the two are one rule written twice, change both or neither.** `Occurrence.day` says which day of the repeat was pressed, and `DiaryEntrySheet` asks "It repeats. Which ones?" (`REPEAT_SCOPES`: one, following, all; from the first day "every one after it" IS all, so only two are offered). Save and Delete both follow that one choice. "Only this one" and "this one and every one after it" go through `diary_repeat_change(p_entry, p_day, p_only, p_new)`: it skips the day or ends the repeat the day before, and writes `p_new` as a new entry when it is a change and not a removal, in ONE transaction; from the app as two requests a failure between them leaves a day doubled or a run lost. It is `security invoker`: row security on `diary_entries` decides who may, it gives no right. "Every one of them" is the old path (`saveDiaryEntry` / `deleteDiaryEntry`). Part of a repeat taken out deletes no row, so nothing goes to Recently deleted: Undo is `restoreRepeat(entry)`, the row's `repeat_except` and `repeat_weekly_until` as they were. **`repeat_except` is nullable on purpose:** `recycle_bin_restore` puts a diary entry back with `insert ... select * from jsonb_populate_record(...)`, which names every column, so an entry binned before 0375 arrives with NULL there and "not null" would refuse it. Any new column on a table whose rows are binned whole has the same constraint. The same change makes `occurrencesBetween()` always count the day an entry starts on, as the database always has ("every weekday" first put in on a Saturday showed in the database and not on the page). The day is the phone's local day on the page and the church's in the database, as `repeat_weekly_until` already was. |
| an Admin is asked about availability for a team they are on (4 December 2026, no migration) | **the Owner heads Media, serves on it, and was shown no Yes, Maybe or No anywhere on Availability.** "why don't i see the yes, no or maybe options in the availability section. Even though I'm owner, I'm also team head". `canAnswerFor()` on `AvailabilityPage` was `!isAdmin && …`: an Admin watches every team, and a row of buttons on each was noise, so an Admin was asked about none, their own included. Now an Admin, like Overwatch, is asked only about a team they are actually on (its roster, `useMyTeams().teamIds`) or lead (`isDepartmentHead`), and about no team they only watch. The database never refused them (`availability_insert`: your own answer, for a team you are a member of): the page alone withheld the buttons. **"Admins are not asked" is not a reason to hide a thing from an Admin who is also what the thing is for; ask whether they are on the team first.** |
| a team's light and its reminder wait for the call time (0374; since 0454 the reminder for the Owner too) | **Changed by 0454** (the Owner, 29 December 2026: "We don't want this button to be active or shown until the calltime for that service for that team starts"): the reminder is not drawn, and `nudge_checklist()` refuses, before the call time for everybody, the Owner included; sent for every team at once it reaches only the teams whose call time has come. The light is as below. **As it was:** **the Owner asked whether two controls were held before the call time, and they were not.** "the remind everyone button as well as the toggles are inactive or disabled for everyone else except owner right ? (Until call time). Show even a countdown timer if needed to know when it'll start getting activated". A team's "ready for service" light had waited for its call time since 0122 for everybody but an ADMIN; "Remind whoever hasn't finished" had never waited at all, so pressed on a Thursday it reached everybody on the rota for a list they could not tick yet. Now `set_team_ready()` and `nudge_checklist()` both refuse before the call time unless the caller is the Owner (`app_owner`, not `is_admin()`): the one team's call time, or for every team at once the first among the teams the rota has on the service (`checklist_nudge_opens_at()`). **Ticking a checklist is NOT this: an Admin may still put a service's ticks right early (0079, `windowFor` on Checklists, `DepartmentChecklistPanel`).** The page keeps two windows for that reason: `windowFor` (ticks, `alwaysOpen: isAdmin`) and `callWindowFor` (light and reminder, `alwaysOpen: isSuperAdmin`); the Dashboard's embedded panel uses the second. `ChecklistWindow.early` says the window is open only because this viewer is let through: the page then tells the Owner "Open to you now, as the Owner. Everybody else waits for the call time", with the same countdown everybody else sees (`holdWords()`), or the Owner cannot tell that nobody else is let in. This is the Owner taking something from Admins in so many words (rule 8); do not give it back with `isAdmin`. The same change draws each service on Checklists as a `Tile`, with its roles and the ready panel as `bg-raised` panels inside, the way Team Rota does: "i don't see them as cards as i see in team rota page". |
| how long a message stays, how many weeks of celebrations, and a button to open the guest link (0399) | The Owner, 12 December 2026: "can we control how long the toaster should be visible for ? If not add that in settings"; "can i control how many weeks of birthdays or anniversary to show in dashboard? If not, at that as well"; "add button OPEN LINK to open that registration link". **A message's time:** `app_settings.toast_seconds` (3 out of the box, 2 to 20), one of General's by `app_setting_rooms()`, in Settings › General as "A message stays for". It is **the least** a toast stays: `showToast()` takes the longer of it and what the caller asked for, so Undo (10s) and errors keep their own time and nobody can set Undo out of reach. `components/Toaster.tsx` hands the number to the store (`setToastSeconds`), which has no hook of its own. **Weeks of celebrations:** `display.celebrations.weeks` (0 to 8, `CELEBRATION_WEEKS_MAX`) replaces `days`. There was a "Looks ahead" dial in days, but the card then cut it to this week whatever it said (28 November 2026: next Sunday's birthday belongs to next Sunday), so more than one week could not be had. Now 0 is today, 1 is this week (to the day before the next service day, a week at most), and each week more is seven days on: `celebrationDays()` in `lib/celebrations.ts`. `readDisplay()` reads a stored `days` as what it showed, one week or today only, so no church's Dashboard changed until it chose. **The button:** "Open the link" on the open registration link's card, a link in a new tab, there only while the link is on. A dial's unit may now be `weeks` or `seconds` (`lib/settingsCatalog.ts`, said in `components/SettingEntry.tsx`). |
| the church's logo on every page opened from a link (0398) | The Owner, 11 December 2026, having turned on the guest pastors' open registration link and opened it: "I want the logo in there as well". `components/PublicShell.tsx` drew the logo only where a page handed it the path, and only the event pages did (their public functions carry `logo_path`, 0244). **`church_logo_path()`** is that one fact for anybody, signed in or not, and the shell asks for it itself when the page brought none: the guest pastor's form, the open registration page, a guest's claim (`/claim/:token`) and every "this link is not right" page. It gives away nothing new: the same path has gone out with every event page since 0244, and the branding bucket has been readable by anybody since then. A page that does bring a path is not asked twice; no logo, or a refusal, leaves the church's name alone and the page as it was. **A new page opened from a link gets the logo by using `PublicShell`, and passes `logoPath={null}` unless its own data already has it.** The sweep's `LOGO=1` gives the church a wide wordmark to look at these pages with. |
| anything in Recently deleted can be deleted for good (0400) | The Owner, 12 December 2026, offered the other three kinds: "yes add the delete things for all". `recycle_bin_delete()` is restated without its two-kinds rule, so a claim, a call request and a diary entry go too. **Who: whoever may put the row back** (`recycle_bin_may()`): a claim's raiser and whoever decides claims, a request's asker, a diary's keeper and whoever may open others', whoever deleted it, the Owner always. **One thing is kept back: a claim that was paid or closed is the church's record of money paid out** and only the Owner can delete one at all (`expense_claim_may_delete`, 0351), so only the Owner can delete one for good; the raiser and whoever decides claims are refused. The list does not know a claim's status, so the button is drawn for them and the refusal says why: `isPaidClaimKept()` in `lib/recycleBin.ts` finds the database's words, since a 42501 is otherwise "You don't have permission". A claim's receipts are cleared by `expense_receipt_orphans()` as after the nightly job (0359). `components/RecentlyDeleted.tsx` draws the button for every kind, with what goes with each said before the word is given. Nobody is told. No new right. |
| a session's people are the planner's again, never the rota's (0401) | The Owner, 13 December 2026: "Can we remove the functionality where we auto-detect the worship leads and the backing vocals, etc., based on the rota because it's not working as expected? Also I noticed that some of the people that I assigned for certain services are all mumbled up." **What 0376–0380 did that mixed them up:** `session_follow_sync()` turned somebody the planner had standing in or translating into a lead when the rota had them leading, took the rota's people off when the rota changed, and added its own at the end; taking one off wrote `not_sessions` back onto the rota. **0401 drops every trigger that carried people either way** (and the one that linked a session called Worship by its name), **stops every session following** (`follows_role_id`, `follows_group_id`, `follow_chosen` cleared) **and keeps whoever is on each session as the planner's** (`from_rota` false, nobody removed), clears `only_sessions`/`not_sessions` and `service_template_follows`, and drops `set_service_template_follows()` and `sessions_follow_rederive()`. The columns and the two readers (`service_follow_teams`, `my_team_sessions`) stay unused for an app not yet updated. **The app:** the planner's "Take who leads from a rota", the "From the Worship rota" chip and "The rest of the Worship team", the template's "+ Who leads, from a rota", the Team Rota's which-sessions-they-lead line and Your sessions' "You are on Keys 1" are gone, with `lib/sessionFollow`, `useSessionFollow`, `SessionFollow` and `RotaLeads`. Nothing kept a history of who was on a session, so what the rota changed before 0401 could not be put back by the app; the planner sets it by hand. **Do not bring an automatic link back without the Owner asking.** |
| the service's rota is read from the planner, by the Owner alone (no migration) | The Owner, 13 December 2026: "show me the rota of the worship team or ... of any team while I'm in the service planner. This is only available to me for the moment." **Who is on the rota** in the planner's header opens `ServiceRotaSheet`: one team at a time (Worship first), its roles in the team's groups and order, guests and tags said, from `lib/serviceRota`. Shown on `isSuperAdmin` and not while previewing, so View as hides it. **It only reads**: nothing in it puts anybody on a session (0401). Opening it to Admins is the Owner's word, then a right in the catalogue. No update note: the card has no Owner-only filter. |
| sessions are picked from the church's list, and numbered when they repeat (0402) | The Owner, 13 December 2026: "why not have it like a pre-filled one, and then we can drag and drop it? ... if we have a session named worship, and it's occurring in multiple places. It should be numbered automatically, like worship 1, worship 2, worship 3." **`session_kinds`** (name, usual minutes, order) is read by everybody signed in and kept by `svc.templates`; a name on it never ends in a number (a check, and `tidyKindName`), and it started from the names used three times or more. **`SessionKindTray`** offers it in the planner (beside the running order on a computer, under it on a phone) and in the template form: tap adds at the end, a drag (HTML5, so a mouse) drops it where `useKindDrop` says. **Numbering is `lib/sessionKinds`' `numberedNames`, done by the app and kept in the name**: a name on the list that comes more than once is numbered top to bottom, a lone one loses its number, and any name not on the list is never touched. The planner renumbers (`numberRunningOrder`, from the database's order) after adding from the list, removing, moving and renaming; the template form after adding, removing, moving and leaving a name box, and saves the names as they read. **Not a trigger**: nothing renames a session except an action somebody takes on that running order. The list is kept on Service Templates (`/service-planner/templates#session-list`). |
| the Dashboard's top cards fold into tiles (no migration) | The Owner, 13 December 2026: "a lot of information in the dashboard before we reach the service information ... small cards or something which expand on clicking instead of everything kept expanded". **`FoldGrid` + `DashboardFold`** (`components/DashboardFold.tsx`): inside the grid each card is a tile (icon, title, one-line `summary` the card works out from its own data), two to a row on a phone and four on a computer; a tap opens it across the grid, after the tiles (`order-1`), and Show less folds it, focus moving with it. **`attention` opens it by itself**: Who is here when Clock in is open and you are not in, or you are due and have said nothing; clock-in requests always. Every visit starts folded again; nothing is kept. Outside a `FoldGrid` (ClockInRequests on the Clock In page) a card draws as it did. Clock in on its own (no Who is here card) is never folded and spans the grid. In the grid, in order: Your sessions, call time, Who is here, clock-in requests, family requests, On today, Celebrations when placed above. A folded tile keeps the tour's mark (`my-sessions`; Who is here carries `clock-in`). **An open card folds from its top** (the Owner: "just by pressing the icon instead of scrolling all way down"): its header icon wrapped in `FoldHandle` (Your sessions, call time, Who is here, and Celebrations through `Panel`'s `iconWrap`) becomes the button, with a small up-chevron on it; a card with no icon of its own (clock-in and family requests, On today) gets a slim bar with its title and Show less above it. Show less stays at the foot too. **Waiting on you is not in the grid and never folds** (the Owner, 26 December 2026: "not collapsed at all but properly visible"): it is above the tiles. **"Waiting on you" is not one of the tiles** and starts open; shut, it is a red bar with how many and the first (the Owner, 28 December 2026), remembered on the device (`rim.waiting.shut`). |
| anybody on a team claims, and their Team Head approves first (0416) | The Owner, 25 December 2026: "Make it open to all team members", "goes to the team head/asst head by default ... Once team head/asst head approves, only then it goes to final approvers", a "linear progress bar indicating which stage", and proof of payment emailed to the final approvers. **The first approval is a standing, not a right**: `expense_claim_first_people(claim)` is the Head and Assisting Heads of the claim's team, never its raiser or whoever is owed; it is the old `check` step, so a claim it has passed is still `checked`. A team with nobody else to ask, a claim with no team, and one a Team Head raises for their own team (0424) go straight to the final approvers (`claims.decide`). Whoever gave the first approval does not give the final one, bar the Owner. **When a Head is away nobody picks their own approver** (the Owner's own worry): the raiser says why and may suggest somebody (`expense_claim_ask_stand_in`), which only tells the final approvers; one of them chooses (`expense_claim_set_stand_in`, not the raiser, not whoever is owed). A member may not name their own Head as owed it, which would take that Head off the approval (`expense_claim_route().not_owed`, refused in `expense_claim_raise_items()`). **A Head never gets the bank details**: `expense_claims_to_approve()` hands them the claim without, the table's own rule is `expense_claim_reads_bank()`. Stages and names for the bar are `expense_claim_stages()` and `claimProgress()`. **Proof of payment** is a file of `kind` 'payment_proof', added as it is marked paid or after; it is never a receipt (`claimReceipts()`, `paymentProofs()`), and only whoever may read the bank details reads it. `expense_claim_mail_record()` then writes to `staff_mail`. |
| emails to whoever approves or buys (0416, 0417) | **`staff_mail`: one row, one email, written whole by the database** (`facts`: subject, headline, lines, button, path, why; `files`: bucket and path). Its trigger posts `{ mail: [ids] }` to push-notify, where `emailStaff()` and `staffMail.ts` only draw it, attach the files (ten megabytes, the rest named), and mark it sent or failed. **Who gets one is `named_holders(cap)`**: whoever was given the right by name or by a Pastor's standing, not every Admin, who holds everything by default. A claim's goes to the addresses they listed for claims (0345) when they have any. A new kind of email needs a row, and nothing in push-notify. Rolled back, nothing is sent: pg_net sends after the commit. |
| a wish becomes a purchase request (0417) | The Owner, 25 December 2026: "The wishlist in the inventory can be changed to a PURCHASE REQUEST (by any team member in that team)". `/purchases` over `purchase_requests`, which gained `step` (null a wish; head, second, buying, bought, declined), what it is, why, who is responsible, where it lives, insurance and protection, all needed to send it. **`status` is the old column and stays 'requested' until it is bought**, so the Inventory page and an app not yet reloaded read it as they did; an old app that tries to answer a sent request is told to reload. **Every step is a function of its own (`purchase_send`, `_head_approve`, `_approve`, `_bought`, `_decline`); no client writes `step`.** The team's Head or an Assisting Head (`inv.purchase_decide` on that team) checks the price: the shop's link, the price, why it is the best buy and a proof, or it cannot go on; it is refused when the request was corrected after they read it (`p_seen`). One a Head sends is that Head's alone to check (0424). With no Head to ask it is the Secondary Approvers, and with none of them the Owner. One Secondary Approver (`buy.approve`) approves, never whoever asked or checked it. The Purchasing Team (`buy.purchase`) is emailed, buys, and adds what was paid and the receipt; then everybody in it is emailed: the Heads, the Secondary Approvers, the Church Office (`buy.office`), the Pastors and, since 0420, the Purchasing Team, whoever asked and whoever is responsible. **The three lists are grants by name**, kept by the Owner on the page itself (`PurchaseListsCard`): an empty list says so there, and an Admin holds all three without being emailed. Once past the Head only the Owner may delete one (`purchase_request_kept`), by deleting its team included, and one approved and then sent back is kept as well. Files are in the private `purchase-files` bucket under the request's id, and a path in use is never written over. |
| everybody told, questions on a purchase, and a whole history (0420) | The Owner, 26 December 2026: "make it flexible like in purchase page where we can add the final approvers", "once its done, everyone related to it gets an email", "back and fourth messages", "everything should be tracked under history". **`ClaimListsCard`** keeps the final approvers (`claims.decide`) and the accounts (`claims.handle`) on the page, as `PurchaseListsCard` does: both draw `GrantListsCard`. **A claim is done when it is paid, or closed when the church card paid** (`expense_claims_card_closed`): `expense_claim_mail_record()` emails the final approvers and its raiser the whole record, and the team's Heads the same **without the account or the proof**, which shows it. **Whoever approved gets the last email too, on a list or not** (0428: the Owner may approve without being on one, and was left out): `purchase_bought()` reads who from the request's own history, `expense_claim_mail_record()` adds `decided_by`. A claim from before 0416 is not sent to its Heads. **A question on a purchase request does not stop it**: `purchase_ask()` is for whoever it is with, `purchase_answer()` for whoever asked, sent or is responsible, and with no question waiting it is a message; `question_at` is wiped by a trigger when the step moves. History kinds `emailed` and `email_failed` name who; an edit says what changed, never the account number. `expense_claim_pdf_facts()` leaves the email lines out, so push-notify needed nothing. |
| teams that serve, and the church's other teams (0421) | The Owner, 26 December 2026: "not everyone is like responsible for the service ... segregate the service related teams from the general ones etc and manage their permissions", "if the claim is for food, then it should go to the food team for approval and only then the team head", and "pre assign which team(s) it goes to first ... based on the category ... add custom approvers as well". **`departments.kind`** is `service` or `church`, one table still: members, Heads, handbook, kit and rights work alike for both, and a church team is only left out of what a service is. **Anything new that asks who serves reads it**: `is_service_team()` in the database, `serviceTeams()` (`lib/teamKind.ts`) in the app; a team that signs off the running order or keeps the set lists must be `service`, by a check. Six church teams were made with nobody on them and no rights given. **`expense_claim_categories.approver_teams`, `.approver_people`, `.approver_pastors`** are who a category goes to first, kept on the Categories card by whoever decides claims: teams (their Heads and Assisting Heads), people by name, the Pastors. `expense_category_people()` is who that comes to. **Any one of them approves it** (`category_approved`, kept in `expense_claims.category_ok`), then the raiser's own Team Head, then a final approver; several categories go in turn, somebody asked for more than one gives them with one press, and **a category with nobody to ask is passed over**, so nothing waits on nobody. A change to what the claim is for asks again. `expense_claim_first_people` is still the one answer to "who is asked now". |
| Check all for a team and for every team (0453) | The Owner, 29 December 2026: "have like a CHECK ALL for each team as well as all team checklists". `checklist_check_all_lists(assignments, parts)` runs `checklist_check_all()` for each, so every rule stays in the one place; the page counts what would be ticked with `lib/checkAll.ts` `leftToCheck()`, and sends only parts that are open. Every team at once asks first, in a dialog that is not red (`ConfirmAction`'s `tone: 'plain'`). The three parts of a list start folded; under a finished service the after part starts open. |
| what the Dashboard's checklist percentages count (`display.dashboard.counts`, `lib/readiness.ts` `counted()`) | "the metrics should only focus on the completion of before the service (for now)", the Owner, 29 December 2026. Before always counts; during and after are two switches in Page by Page. The Dashboard only: Checklists, the reminders and the database count every part as they did. |
| teams under a group (`team_groups`, `departments.group_id`, `lib/teamGroups.ts`, 0456) | "A group named MEDIA as team name with Livestream team and social media team under it", the Owner, 29 December 2026. **A heading, not a team**: no members, Head, rota or rights, so nothing that asks about a team need know of it. `team.create` makes one, through `team_group_save()`; a trigger keeps a Head, who may change their own team's row, from moving it. |
| claims and purchase requests under headings (`lib/requestGroups.ts`, `components/RequestGroups`) | "group those items by the categories or teams etc", the Owner, 29 December 2026. Kept on the device, a page each; claims start by category, purchase requests by team. A claim of two categories goes under "More than one category", once, or the totals would count it twice. |
| who it goes to as the lists say it, and requests shown shut (0422) | The Owner, 26 December 2026: "those things must reflect in the message shown like 'this request goes to pastor, church office, etc...'", "keep these requests collapsed by default showing only the claim amount, who raised it and a minimal progress bar", "and a small status in single line". **`asked_names(cap, category, people)`** turns whoever is asked into the words of the list they are on: a team, the Pastors, somebody by name, then the Owner and the Admins. `expense_claim_stages()`, `expense_claim_route()` and `purchase_stages()` answer with it, so their `*_people` are **words to show, not always names**; a Team Head is still named. **A list passed over is said too, with why** (0432, `asked_left_out()`: `left_out` in both stages and in the form's route, `leftOutLine()` on screen): with one person on Church Office who raised the claim, it goes to the Pastors, and the message says who raised it. A category passed over is said the same way, `for` naming it (0433). A new reason somebody is ruled out of a step goes there as well. Bells and emails name people as before. **A category's team with no Head asks everybody on it** (`team_has_head()`); `whole_teams` in a stage's categories names those teams, for a preview. **Both pages draw `RequestTile`**, shut unless a link names the request; its line is `status` from `claimProgress()` and `purchaseProgress()`, except where only the raiser can move it on, which it says instead. **What waits on you is on the Dashboard**: `requests_waiting_on(uid)`, one row a request, feeds `my_open_requests()`. It asks whoever the message names; the Owner is asked for every step the two pages put under To do and Waiting on you; an Admin off the list is not. Its rules follow `claimNeedsMe()` and `purchaseNeedsMe()`: **change them together**. `?claim=` and `?request=` open the one a reminder names, and a kind's `takes` in `lib/reminders.ts` is what a preview needs to be shown it. |
| what is bought is asked about for the inventory, and a Head's own request (0423, 0424) | The Owner, 26 December 2026: "Remind the Head on the Dashboard. But can have dismiss or remind me later buttons as well", and "if it's a team head raising the request, they themselves can approve the needful that requires team heads approval". Nothing bought goes into the inventory by itself: `purchase_inventory` waits on the Dashboard of `purchase_inventory_people()`, the team's Heads and Assisting Heads who may put it there, or the Owner where there are none. **Remind me later is a week and for whoever pressed it** (`purchase_inventory_later`); **Dismiss is for the whole team**, kept in the history as `not_inventory`, and the button on the request stays. Both are `purchase_inventory_answer()`. It is on the Dashboard only, so `purchaseNeedsMe()` does not have it: the one exception to 0422's "change them together". A reminder answered where it stands has `answers` in `REMINDER_KINDS`. **A Team Head gives the team's approval on their own**: `is_head_of()` decides it, a request they send is theirs alone to check with the same proof asked for, and a claim they raise skips the team's step, its category's approvers still first. Somebody else still gives the second or final approval. An Assisting Head's own goes to the Team Head. **The Owner may give every approval on both pages with nothing assigned, and is named in "This request goes to" only when on that list, leading that team, or when there is nobody else.** |
| the Owner sees who does each step (0431) | The Owner, 26 December 2026: "show the breakdown at the very bottom ... each stage and who all can approve it ... i know which person or team I've opened access to ... properly dynamic". **`ApprovalBreakdownCard`** is the last thing on `/expenses` and `/purchases`, for the Owner alone (a preview is not the Owner), and asks `approval_breakdown(page)` when it is opened. **Nothing is stored and nobody is named in the app**: `approval_sources(cap)` puts everybody `may()` allows under where they have it from (a team, its Heads, by name, the Pastors, their role, the Owner, the Admins), and `asked` is `named_holders()`, the same people the step emails; a team given a right with nobody on it is still said. The two things to change with it: who a team's Heads are for a step (`purchase_head_people()`, `expense_claim_first_people()`), and **a new email or a new step, whose line is written in the card**. Its query sits under `PERMISSIONS_KEY`, so saving any list reads it again. The tour leaves it out: its steps are read by everybody. |
| Overwatch reads every purchase request (0425) | The Owner, 26 December 2026: "i hope that overwatch has access to these page like purchase requests". It opens `/purchases` and reads every request with its files and its history, by its own switch (`lib/overwatch.ts`), and may do nothing there. **Not other people's expense claims**, which carry bank details: that is a right the Owner gives. |
| who a message, a question or a send-back goes to (0426) | The Owner, 26 December 2026: "Do they allow to like select who to send message or send it back to ? Instead of going back directly to the person who raised the request". `purchase_people()` is who may be written to: only somebody who can open the request. A question put to somebody by name (`question_to`) is theirs alone to answer; anybody else's words are a message and it still waits. **Sent back to the Team Head or the Secondary Approvers it keeps its sending** (`back_head`, `back_second`), so the proof of the price stands; sent back to whoever asked it starts again, and needs new proof. **Only this sending's proof is shown and emailed** (`purchaseFilesOf()`, `purchase_mail()`): the older one is kept. The new parameters come last with defaults, so an app not yet reloaded still works. |
| what was bought is claimed back (0427) | The Owner, 26 December 2026: "in case the church card wasn't used and they bought it from their personal card and they wanna raise expense claim for it". `/expenses?purchase=<id>` opens the form filled in from the request (`fetchClaimStart()`), its receipts copied across. `expense_claims.purchase_id` is only set by `expense_claim_raise_items(p_purchase)`: `purchase_claimable()` says who (whoever bought, asked for or is responsible for it, or the Owner), and the claim is the request's team's even if they are not on it. **One live claim a request**, held by `expense_claims_once_a_purchase`, which also stands in the way of one put back from Recently deleted; a claim rejected or withdrawn frees it. Approvals are the same as any claim's. **Emails**: every one push-notify sends goes through `sendMail()`, which waits and asks again when Resend is busy, under a key of its own row so it goes once; `staff_mail_again()` asks for any the sender never answered for, every five minutes for a day. |
| `self_sponsored`, on `expense_claims` and `purchase_requests` (0434) | The Owner, 26 December 2026: "we can have options like SELF SPONSORED as well just like we added CHURCH CARD". **On a claim `church_card` is true as well**: it means there is nothing to pay back, which is what everything that reads it is asking, and a check on the table holds the two together. `self_sponsored` is asked only for the wording and the sums: it is never the church's spending, and has a column of its own on the By category sheet. **On a purchase request it changes no step**: it says who is paying, whoever sent it, in the request, the bell and the emails, and `purchase_claimable()` is false once it is bought. An app from before it says nothing of it, and the row keeps what it had. |
| other links on a purchase request (0451) | The Owner, 28 December 2026: "add ability to add multiple other suggested links for purchase so that the people who verify it can take look at those as well. Max 10 links allowed for now. Can change it later in settings." `purchase_requests.other_links`, at most `app_settings.purchase_links_max`; `purchase_links_kept()` tidies and refuses them in the guard, whichever way the row is written, and a request that already has more than a smaller limit keeps them. **An app that does not send `other_links` leaves them as they are.** Shut, a request says what it is for (`brief` on `RequestTile`): expense claims do not pass one (0422). |
| who has the church's bank card (0447) | The Owner, 27 December 2026: "have the data of who has the card last and can back track it as well. All the way to the beginning". `/church-card` over `church_cards` (who has it now), `church_card_events` (**added to, never changed by hand: a trigger refuses even the Owner**; a mistake is put right by another line), `church_card_offers` (one handover waiting, a card) and `church_card_codes`. **It is in somebody's name only once they say yes**, scanned or chosen by name, so a copied code is worth nothing. **Only the last four digits are kept.** Written only through the `church_card_*` functions. Two rights: `card.hold` is the card list ("They [can] only see the page once they're added"), Yes for a Pastor and an Admin; `card.manage` keeps the tracker and adds people. **"Only pastor or owner can add people to this list"**: an Admin's `card.manage` starts at No, and against §6 `app.permissions` gives neither: only the Owner sets them by role or gives `card.manage` (`mayGive()` in the app, `set_permission_grants` and `set_permissions` in the database). What was bought is read from claims marked church card, by who had it that day: `purchasesByStay()`, never stored. **A reason each time it comes into somebody's name (0448)**: "keep it mandatory in order to finish the transfer of card ownership"; `church_card_reason()` refuses a blank one, the other person reads it before they say yes (on the Dashboard's reminder too, 0449), and it is the line's `note` (`noteWords()`). Putting it back in the safe needs none. **How long the record is kept** is `app_settings.church_card_keep_months`: null, for ever, until the Owner chooses, and the Owner's alone to change (`app_settings_guard_rooms`), or whoever had the card could shorten the record of it. `church_card_line_past()` says what goes at night, and the trigger that refuses every other deletion asks it too; whoever had the card when the kept time starts always stays. `linesPast()` in `lib/churchCard` is the same rule for the warning: change both. |
| the church's staff have a rota and a time sheet (0418) | The Owner, 25 December 2026: "(access to pastor and owner ffor now) is the Rota ffor Church Staff Page where pastor can manage their time sheets". `/staff-rota` over `church_staff` (an account or a name), `staff_shifts` (planned and worked on one row; work, holiday, sick or off) and `staff_weeks` (a week signed off, from its Monday). One right, `staff.manage`: a Pastor's. **An Admin's cell starts at No** (`role_permissions` in 0418, the catalogue and `ruleFor()` since 0445, so Restore defaults keeps it), against the standing rule in §6, because the Owner said who; giving it is one press in the grid. A signed week cannot change until it is reopened, held by triggers that lock the person's `church_staff` row so signing and changing cannot cross. Somebody with shifts is taken off the list, never deleted. |
| nine looks, and each person's own (0419) | The Owner, 26 December 2026, of github.com/voltagent/awesome-design-md: "create 5 more amazing and best looking app UI looks ... People can choose from any of these as well". Focus, Hearth, Aurora, Paper and Studio join Classic and the three of 0414; DESIGN.md §11 says what each is after. **Anybody chooses their own** in Settings › Appearance, kept in their browser as their colour and season are; `app_settings.ui_look` stays the church's, the Owner's alone, and is what everybody wears until they choose. |
| the weather where each person is (0415) | The Owner, 26 December 2026: "get the live weather info and show it in the dashboard", then "Don't need to say weather based on church or not. Just in general based on where they are". **`WeatherCard`** is the last tile in the Dashboard's grid: now, and seven days when opened. The browser asks Open-Meteo itself (free for a church, no key, CC BY 4.0, so the card names it), at most every fifteen minutes (`lib/weather.ts`). It is for where the phone is, rounded in the browser to one decimal place (about ten kilometres) before Open-Meteo is told, and **only once location is already allowed**: the weather never raises the phone's question itself, and nothing of ours keeps the place. With location off, the phone lost, or until it is found (seconds, on a cold start) it is the church's town, and the open tile says it may not be theirs, never "at church". The church's spot is still the Owner's and Admins' to read (0191): `church_weather_spot()` gives anybody signed in the spot rounded the same. What Privacy says about this goes with it. No place, no signal or no answer, and there is no tile; a reading over an hour old is not shown. On or off for everybody: Settings › Page by Page › Dashboard (`display.dashboard.show.weather`). |
| Settings › Documentation, and `/documentation/` (26 December 2026, no migration) | The Owner: "detailed documentation about this app", "accessed from the app as well (for the owner... For now)". A static site (`documentation/`, Astro Starlight) built beside the app into `dist/documentation`. **Static files know nobody, so the lock is `frontend/middleware.js`**, the only thing in the app that runs before a file is handed over, and only for `/documentation`: `DocumentationCard` leaves the reader's own access token in the cookie `rim-documentation` (that path alone, gone with the token), and `api/_documentation.js` asks `app_owner` as that person. A yes is remembered for a minute; a database that cannot be asked lets nobody in. Styles, scripts and pictures are let by. The room has `needs: 'owner'` and no right, like App Look; **to open it to somebody else, change both ends**: the room, and the question the guard asks. The service worker leaves the address alone (`public/sw.js`): a page of it kept as the app's shell is what the app would open as with no signal. Its content policy is its own rule in `vercel.json`, after the app's, and allows no written-in script: `documentation/scripts/finish.mjs` moves Starlight's into files. The Docker image leaves the site out, having no lock. |
| who is online (0435) | The Owner, 26 December 2026: "if anyone is using the app or something it shows green online status or else grey offline status. We can see this anywhere that person's name appears in the app". **Draw a person's name with `<Named text=… />`** (`components/Named.tsx`), never bare: it takes a name, a list of them or a sentence with one in it, finds the people with accounts and puts a sign after each. Give `id` where you have it and the text is one person's name, since two people can share one; without it a shared name has no sign. Online is being on the `live` channel (`lib/useLiveData.ts`), which an open app leaves a minute after it is out of sight; Realtime's Presence holds the list and **nothing is written down**, so there is no "last seen", and Privacy says so. While this phone has no signal or has not joined, no sign is drawn at all: it cannot know, and must not call everybody offline (`lib/online.ts`). Two policies on `realtime.messages` let everybody signed in and not blocked see and say it, `presence` only: a `broadcast` on `live` is still the database's alone. Each app names itself, so somebody with developer tools could show a colleague as online: nothing may ever rest on it. A name inside a control's own words (a menu's options, a question before deleting, an `aria-label`), an email, a PDF or a spreadsheet has no sign, nor has anybody without an account. |
| the Dashboard's Next service (no migration) | The Owner, 14 December 2026: "I want the next closest service(s) under Next Services section and any other or more services in the Upcoming Services". **`dashboardSections`** (`lib/dashboardSections.ts`) splits what is not today's: the nearest service day is **Next service** (**Next services** when that day has more than one), and only the days after it are **Upcoming services** — the same split the other list pages make in `lib/serviceSections`. On now and Today's services still come first. With the church's one service day ahead (`dashboard.serviceDays` = 1) the Dashboard shows Next service alone. |
| a removed guest pastor or visit can be deleted for good, and Recently removed is behind the page's menu (0397) | The Owner, 11 December 2026, with a picture of the two cards at the foot of Guest Pastors: "Add ability to permanently delete it as well. Also let's hide these 2 cards somewhere. Maybe in a 3 dot menu or something." **`recycle_bin_delete(p_id)`** takes one row out of the bin now and answers how many went. Who: whoever `recycle_bin_may()` lets put it back, which for these kinds is `guests.pastors` and the Owner. It was for `guest_pastor` and `guest_visit` only until 0400, which opened it to every kind (the row above). A pastor deleted for good takes their separately removed visits with them (a visit comes back only to a pastor who is there, so they could never be put back). The files are not touched here: with nothing pointing at them `guest_file_orphans()` names them and the app clears them the next time the directory is opened, as after the nightly job (0373). Nobody is told. In the app: `components/RecentlyDeleted.tsx` draws "Delete for good" beside "Put back" for those kinds, asks once through `useConfirmAction`, and has a `plain` form (a heading and the rows, no card) for a sheet holding two lists; `useRecentlyDeleted(kind)` in `lib/recycleBin.ts` is the rows for a count. On `/guest-pastors` the two lists are in a sheet behind `ActionMenu` ("Actions for Guest Pastors" › Recently removed, with the number waiting); a pastor's own page still has their removed visits at its foot. No new right, page or preview. |
| a removed guest pastor or visit can be put back, and the bin's days are a setting (0373) | **two more kinds in `recycle_bin`, and its thirty days are `app_settings.recycle_bin_days`.** The Owner, told removing a guest pastor or a visit was for good: "Add 30 day recovery (can be customised in settings)". `guest_pastor_remove()` bins the pastor WHOLE (their row, every visit, talks, money, the file rows, which emails were whose) and `guest_visit_remove()` a visit with its own; `recycle_bin_restore()` puts either back as it was (the pastor's number, the visit's token so its link works again). What a restored row named that has since gone (a guest list entry, a service cleared after its fortnight, an account) is blanked, not a reason to refuse. A visit cannot come back before its pastor, and the bin says so. **Who may: whoever holds `guests.pastors` now, and the Owner. NOT "whoever deleted it", which the first three kinds allow** — somebody who has lost the directory keeps no door into it. `recycle_bin_days` (1 to 365, 30 out of the box) is in Settings › General (`settings.general`) and is ONE number for every kind, old and new: `recycle_bin_list().kept_until`, the nightly `empty_recycle_bin()` and every sentence in the app that promises a number of days (`useBinDays()`, `daysWords()`) read it. **Do not write "30 days" about the bin again; read the setting.** `recycle_bin_list()` gained `parent_id` (a removed visit's pastor) so a pastor's page lists their own; a return type cannot change in place, so the function is dropped and recreated inside the migration. **Files:** removing a pastor or a visit never took their files out of the `guest-pastors` bucket, so before 0373 they stayed there for ever. They still wait while the bin holds the record; once nothing names one (no photo, no file row, nothing in the bin, not a photo on a form still open, and a day old) `guest_file_orphans()` names it and `clearGuestOrphans()` removes it through storage when a keeper opens Guest Pastors, as `clearOrphanReceipts()` does for claims. |
| the debriefs page named "Debrief" in the church's menu (0372) | **the Owner asked a third time for the menu already drawn, and the one thing that differed was a letter.** "Basically i want countdown as it's own independent page. Service related issues page under the Services group. And instead of after the service, you can still name it as Debrief." The first two were already live (0371, and the entry under its own name). The entry read "Debriefs", the app's name for the page; the Owner's picture and the Owner's words both say "Debrief". 0372 writes that into the saved menu's `labels`, the way the church itself named the issues page "Service Related Issues": the menu and the page's title both wear it, and Settings › Menu changes it. The app's own name stays "Debriefs" (tour, tests, a church with no saved menu). A name the church already gave the page is left alone. The frontend needs nothing from 0372, so `SCHEMA_NEEDS` stays 371. **When the Owner repeats a request, read production before the code: what the church has saved is what the Owner is looking at.** |
| `/volunteers/:id`, one person whole (4 December 2026, no migration) | **everything on record about somebody on one page, and not one new right.** The Owner: "in the PEOPLE page, let's modify it to be a full fledged view. which means, we'll be able to view the entire details of every person's profile." A name on a People card (and "Full profile" under it) opens `pages/PersonPage`. Each part is read by the function or policy that ALREADY decided who may have it, and the page asks for a part only when `can()` says the reader holds its right: contact details, address (`households`), marital status and the account's dates by `people.contacts`; the whole date of birth by `people.ages` (the day and month otherwise, as everybody already gets); status in the UK and DBS by `people.compliance`; the family by `people.family`; whether details are finished by `people.onboard`; a block by `people.block`. Names, teams, roles and the rota are what the card and the rota already showed. A reader without a right is told which parts are not on the page for them. **A new part added to this page must name the right it is read by and be asked for only behind `can()`**: a preview reads data as the real person, so `can()` is the only thing narrowing it (`PersonPage.test.tsx` holds this: the whole date of birth arrives and is still not shown). It is a page to READ: roles, teams, blocking, family links and DBS marks are still changed on People, Families and DBS checks, and the page links there. The page opens for whoever opens People (`ruleFor()` matches `/volunteers/…` by prefix). |
| `givers`, `gift_aid_declarations`, `gifts`, `gift_aid_claims`, `giving.records`, `giving_page.charity_name`, `giving_me()`, `gift_aid_declare_mine()` / `_cancel_mine()`, `giver_save()` / `_remove()`, `gift_aid_declare_for()` / `gift_aid_cancel()`, `gift_save()` / `gift_remove()`, `gifts_import()`, `gift_aid_standing()` (internal) / `gift_aid_standings()`, `gift_aid_claim_make()` / `_sent()` / `_undo()`, `pages/GivingRecordsPage`, `components/GivingSheets`, `MyGiving`, `lib/givingRecords` (0364) | **giving records and Gift Aid.** The Owner, 3 December 2026, for the Pastor: "get the data of how much people paid … add option for GIFT AID". The app still takes no money; this is the record. `giving.records` ("Keep the giving records"): a Pastor and an Admin out of the box, a treasurer by name; it opens `/giving-records` (Leadership) — Overview (the tax year, 6 April to 5 April: given, givers, Gift Aid to claim and claimed, month by month, by fund, by method, what is still to do, small cash gifts for the Small Donations Scheme), Gifts (add, or bring in a bank statement CSV: columns guessed from the heading row, money in only, a line seen before — same day, amount, words, n-th of its kind — left out by `import_key`; a line whose words hold `RIM-0042` goes to giver 42), Givers (totals, declaration, record a paper or spoken one), Gift Aid (a claim takes every claimable gift of a period once, under an advisory lock; its schedule downloads in HMRC's Charities Online columns; marked sent, it stays; until then it can be undone). Claimable = aidable, a giver, a declaration covering the day (`covers_from` four years back if it says so; before `cancelled_on`), a house and postcode. Everybody, on `/giving` (`MyGiving`): their reference (made only when asked for — nobody is put on the records for opening the page), their own declaration in HMRC's wording with `charity_name` (Settings › Giving), and their gifts per tax year, to download. Records are kept six years for HMRC, so `givers.user_id` is **set null** when an account goes — not in `my_data()`, which lists what goes with an account. Written only through the functions; read by the giver and `giving.records`. |
| `givers.reference` (RIM-0042), `gifts_import()`, `inventory_items.label_no` / `label_code`, `lib/qrLink` `itemLabelText()` / `scanOf()` / `labelCodeOf()` (0365) | **a giving reference that reads well, and labels that carry a number.** The Owner, 3 December 2026. A giver's reference is `RIM-0042` (it was `GIVE0042`; same number, so nobody's changed but in how it is written — `alter column … set expression`). A statement line is matched when the reference stands on its own in the bank's words, hyphen kept, spaced or dropped (`RIM-0042`, `RIM 0042`, `RIM0042`), and in the old form; not as the tail of another word (`TRIM 0042`) or the head of a longer number. `referenceIn()` in the app is the same rule, for the count the import sheet shows before anything is brought in. **0386 put the giver's name in the reference (`RIM-FRANCIS-0042`), made it a column a trigger sets once, and added the name check: read that row.** Inventory labels: see §8, "A printed QR label is a promise". |
| `guest_pastors`, `guest_pastor_visits` (`token`, `answers`), `guest_pastor_talks`, `guest_pastor_money`, `guest_pastor_files`, `guest_pastor_mail`, `guests.pastors`, `guest_pastor_save()` / `_merge()` / `_set_photo()` / `_link_guest()` / `_remove()`, `guest_visit_save()` / `_send()` / `_is_different()`, `guest_talk_*()`, `guest_money_*()`, `guest_file_*()`, `guest_form_view()` / `guest_form_submit()` / `guest_form_clean()` (anon), bucket `guest-pastors`, `pages/GuestPastorsPage`, `GuestPastorPage`, `GuestFormPage` (`/guest-form/:token`), `components/GuestVisitCard`, `GuestPastorSheets`, `FormSheet`, `lib/guestPastors`, `lib/guestForm`, `push-notify/guestPastor.ts` (0366) | **a directory of guest pastors.** The Owner, 2–3 December 2026, for the Pastor: "the track record of every pastor that comes … (with all info at that time in a card, collapsed by default) … they can register and fill in the details (no access to app, like in registration)". `guests.pastors` ("Keep the guest pastors directory"): a Pastor and an Admin out of the box; it opens `/guest-pastors` (Leadership) and a pastor's own page under it (`pageOpening` asks for both addresses — the first build sent an Admin opening a pastor back to the Dashboard). A **pastor**: title, name, contact, home church, place, photo, the church's notes, and `guest_id`, the guest list's entry (0343) claims are raised for — set by itself when exactly one guest has that name and no other pastor holds it, else by hand. A **visit**: days, what for, and a `token` (32 hex). `/guest-form/<token>` is the church's "Guest Pastors' To Do Form" with no account, in the paper form's order (`lib/guestForm` describes it once, for the form and for the card): `guest_form_view()` hands back `closed` and nothing else once `to_date` has passed, else the form with this visit's answers, or for a first look last visit's answers less its travel, meeting times and signature, over how the church has them down. `guest_form_submit()` cleans every answer against a list (`guest_form_clean()`; unknown keys dropped, long ones refused), wants a name, a phone or an email, the tick and a typed signature, stamps `signed_on` itself, keeps the answers on the visit **as sent** (the record of that visit), brings the pastor's contact details up to date (never their name), tells whoever holds the right (`guest_pastor`, to that pastor's page) and queues a thank-you the first time; thirty changes at most. Their own photo goes to `form/<token>/<uuid>.jpg` under an anon insert policy that asks `guest_form_may_upload()` (an open visit's token, five at most) — **not tried against real storage**, so the form sends without the photo if the upload is refused. **The same person twice**: adding somebody whose email or phone (last nine digits) is in the directory hands back the one that is there; a name alone asks, and `p_anyway` says they are different; a form that comes back with another entry's email or phone sets `maybe_same_as` for a keeper to merge (`guest_pastor_merge()`: visits and files move, blanks filled) or dismiss. **On a card**, the church's own: notes, services spoken at (kept by day and name, `service_id` set null when the service is cleared), money that did not go through a claim, files (`files/<pastor id>/…`), and the claims raised for their guest-list entry within a fortnight of the visit, as far as the reader may read claims. **Emails** (`guest_pastor_mail` → push-notify `{guest_pastor: [ids]}`, as 0358's payee news): a keeper presses for the link (`invite`, then `reminder`; once a minute, six a visit, not after the visit); the app sends only the thank-you by itself. The link in them is `FORM_PATH`, pinned by `guestPastors.test.ts`. Removing a pastor or a visit is for good: there is no bin here. |
| `guest_form_clean()` keys, `guest_pastor_visits.answers_by`, `guest_visit_answers_save()`, `components/GuestFormFields`, `GuestAnswersSheet`, `SignaturePad` (0367) | **the guest form is the paper form.** The Owner, 3 December 2026, with a picture of the church's "Guest Pastors' To Do Form": "we aren't collecting all the data as per the image i sent you. And the contact number doesn't support worldwide ones." The headings, questions and confirmation in `lib/guestForm` and `GuestFormFields` are **the paper's own words, in its order** (Personal Information, Meeting Schedule, Travel Details, Accommodation Preferences with Special Requests, Dietary Requirements, Additional Needs or Preferences, Confirmation); do not reword them. Added: `arrival_from` / `departure_to` (the paper writes "19.00 from Newtown"), `accessibility_needed` (the paper's box; the words stay in `accessibility`), and `signature`. Two questions are the app's and not the paper's, kept for whoever meets a train: the flight or train number and what help would be best. **A signature is the pen's path, not a picture** (`"M10 20 L30 40"` on a pad 600 by 160, 12,000 characters at most): no upload, nothing but lines, and `guest_form_clean()` refuses anything else. It is beside the typed name, never instead of it, so the form can be sent without drawing. **Phone numbers use `PhoneField`** (country picker, saved as `+919074828460`) on the pastor's form, the pastor sheet and the church's entry; the column always took any number. **The church can fill a visit's form in** (`guest_visit_answers_save`, `guests.pastors`): for a form that came back on paper, and for a visit long over. Never over a form the pastor signed and sent (`answers_by is null` with answers), and never with a confirmation or signature, which it strips. `answers_by` says who; the card says "Filled in by the church … They have not signed it"; the pastor's link opens with it (`by_church`) for them to check, sign and send, and that send counts as their first (notification, thank-you email) and clears `answers_by`. Next time's form does not carry last time's journey or signature. |
| `guest_pastor_visits.days_theirs`, nullable `from_date` / `to_date`, `guest_visit_save(…, p_ask)`, `guest_visit_open()`, `guest_when()` (0368) | **a visit the pastor dates.** The Owner, 3 December 2026: "How about we also have the option where the ADD THE VISIT can be like a form which we can send them via the link and then they can fill things out and it gets saved here". "Add a visit" has two ways: **We know the days** (as before) or **Ask them**, which adds the visit with **no days** and `days_theirs`. Its form must give the day they arrive and the day they leave, and the visit takes those as `from_date` / `to_date`, the first time and **every time they change them**, for as long as `days_theirs` holds. The church setting the days in "Change the visit" clears it, and a visit the church dated cannot go back to asking (a new visit asks). **So `from_date` and `to_date` can be null**: read them through `visitDays()` ("No days yet"), `visitWhen()` (still to come) and `claimsFor()` (none); a new reader of them must do the same. **An arrival or departure is a day with a time where known** (`2026-12-03T14:30` or `2026-12-03`; two boxes on the form, `dayAndTime()` / `joinDayAndTime()`): somebody asked when they are coming knows the day before the train. Compared, a day alone is its start for an arrival and its end for a departure (`guest_when()`, `leavesBeforeArriving()`), so arriving at ten and leaving "that day" is not refused. **A link with no days closes 180 days after the visit was added** (`guest_visit_open()`; with days, the day after the last, as before). The pastor's form refuses days in the past or more than two years off: that is a wrong year, and a past visit would close the form on them. The church filling the form in from paper dates such a visit too, where both days are written. The emails name no days they do not have (`guestPastor.ts`: `from` / `to` null). `guest_visit_save` has one signature now, seven arguments, the last defaulting to false. |
| `guest_pastors.more_phones`, answers' `more_phones`, `guest_phones_clean()`, `guest_pastor_save(…, p_more_phones)`, `components/MorePhones` (0369) | **more than one number.** The Owner, 3 December 2026: "do we give option to enter multiple numbers as well ? Like personal, office, work, home etc ?", then "Multiple phone numbers(optional) is a yes". The main number (`phone`, the paper's "Phone Number") is unchanged; besides it, **up to two more, each with what it is**: `mobile`, `whatsapp`, `office`, `home`, `other`, kept as a list `[{label, number}]` on the pastor and under the same name in a visit's answers. `guest_phones_clean()` is the one place that says what a list may hold (a label from the list, 5 to 30 characters, two at most, a row with no number left out); the table's check refuses a third. **Nothing shows until "Add another number" is pressed**, so the form still reads as the paper does for whoever has one number. **A returning pastor is matched by the main number alone** (`guest_pastor_alike`): an office line is shared, and matching on it would join two people who work in one building. **A form sets the list where it sends one and never clears it by sending none** (`coalesce`, as with the main number: a page loaded before this sends none); the church clears it on the pastor's sheet, which sends `[]`, while `null` from `guest_pastor_save` means leave as is. On the pastor's page a WhatsApp number links to `wa.me`, the others to `tel:`. A merge keeps the kept entry's list, or takes the other's where it has none. `guest_pastor_save` has one signature now, ten arguments, the last defaulting to null. |
| `call_requests`, `call_request_events`, `calls.ask` / `calls.take`, `call_takers()`, `call_request_ask()` / `_step()` / `_withdraw()`, `clear_finished_call_requests()` (cron 03:45), `lib/callRequests`, `pages/CallRequestsPage` (0353) | **asking the Pastor to call.** The Pastor's request, 2 December 2026: somebody who cannot get through asks for a call, so it is not missed. `calls.ask` is everyone's out of the box, **Yes in every column** (0356, the Owner: "everyone, by default unless I change it" — the Team Coordinator and Overwatch cells too, against the usual No, which the catalog tests record as the exception); `calls.take` is a Pastor's and, since 0357, an Admin's (both are told of every request). A request: the number (checked), what it is about, how soon (now / today / this week) and best times; at most three open at once. Whoever takes calls is told (`call_request`, both lists) — **the Owner only when nobody else takes calls**, through `call_takers()` — and it stays on their Dashboard (`my_open_requests()` restated whole from 0183: `call_request` while it waits, `call_promised` for whoever said they will call). Steps, by `call_request_step()`: take (I'll call), tried (couldn't reach — the asker is told), called, close with a reason; nobody takes their own, bar the Owner. The asker may withdraw while it is open, or **delete** it for good at any stage (`call_request_delete()`, 0357: the asker or the Owner; the history goes with it, and whoever said they would call — or everybody it went to, while it waited — is told). The asker and takers read the request; **notes about a call (`call_request_events`) only takers**. Written only through the functions. A finished request is removed 90 days on. |
| `diary_entries`, `diary.keep`, `lib/pastorDiary`, `pages/PastorDiaryPage` (0354) | **the Pastor's Diary.** The Pastor's request, 2 December 2026: a calendar of their own and their availability. A tab beside the Calendar (`within: '/events'`) for whoever holds `diary.keep` (a Pastor's out of the box). Entries are appointments, unavailable or available, a time or whole days (at most 31), with place and notes, repeating weekly until a date. **Its keeper's and the Owner's alone** (0356, the Owner: "for now owner and pastor only"): every rule is `diary_may(owner_id)` — the keeper while they hold `diary.keep`, or the Owner, for anybody who does. Since 0357 (the Owner: "accessible by owner and admin") the other side is a row of its own, `diary.others` — an Admin's out of the box, the Owner's always — so `diary_may()` is the keeper, or a `diary.others` holder for anybody who keeps one **but the Owner** (the Owner passes `diary.keep` as every right; their own diary stays theirs). They pick whose diary from `diary_keepers()` (only theirs to call) and may add, change and delete; `added_by` (must be the writer) shows "Added by" with the writer's name on the keeper's page. The page opens by either row. The page shows the church's services and events beside each day from `buildDiary()`, and the top line where the keeper is now (unavailable outranks an appointment outranks available). Times are kept as instants; a weekly repeat keeps its wall-clock time across the clock change. |
| `service_session_assignees` | who is taking a session — a list, one row per person. `is_substitute` (0182) marks whoever steps in if they cannot: a second list on the same rows, from the session's ⋯ › Assign substitute, drawn apart (amber, dashed, in a row labelled Substitute) on the planner, its Preview and the exported sheet. `is_translator` (0315) marks whoever translates it as it is taken: a third list, from ⋯ › Assign translator, drawn apart again (indigo, dashed). **Neither carries a mark on the name**: the Owner had "Trans" taken off and then "Sub", each row being labelled already. A guest's note (`guests.note`) is said under their name on the planner and, since November 2026, inside their pill on the exported sheet (`SheetPerson`, `sheetPeople`) — not on the Dashboard. `peopleOn` is the people taking it only; `substitutesOn` and `translatorsOn` the other two (`lib/sessionAssignees`, `SessionPart`). A person is on a session once, in one list, and a row is never both marks. Naming a translator is `svc.sessions`, or the **`planner.translator`** button (0318), which can be given like the substitute's: its three policies ask `is_translator` where the substitute's ask `is_substitute`, so each button writes its own list and neither the other's, nor the people taking the session. **A read of these rows that leaves out `is_translator` shows translators as people taking the session** — ask for it wherever `is_substitute` is asked for |
| `service_sessions.note` (0316) | **a note on a session** — one line of text about the session for everybody who reads the running order ("Communion follows, elements on the table by 10:40"), the Owner's instruction of November 2026: "different from comments and visible in export and all that". A column, not rows: null is no note, an empty one is refused, 500 characters at most (`lib/sessionNote.ts` holds the same line). **Not a comment** (the row below): a comment is private and never on the Preview or the sheet; a note is part of the plan and goes wherever the session goes — its card on `ServicePlannerPage` (a teal **Note** row under the people, the substitute and the translator), the Preview, the exported sheet (`SheetSession.note`, a NOTE label, last in the row), and the Dashboard's glimpse of what is on (`SessionGlimpse`, the open card only). **Not the Countdown**: it was there for an hour and the Owner had it taken off ("No need to show the note in countdown page") — that page is the clock. Written by whoever plans the running order (`svc.sessions`, until the lock): ⋯ › **Add a note** opens the row, typing in it and leaving saves, clearing it takes the note off, and Undo puts back what it said. It is **not** one of the planner's buttons that can be given (0184): the guard on `service_sessions` refuses any column it does not name, so no migration was needed to keep a holder of Add time from writing one. Nothing copies it — a template is names and lengths — and a template edit that rewrites a service's sessions updates rows in place (0222), so the note stays. **A read of sessions that names its columns has to name `note`** to show it (the Dashboard's does; the planner reads `*`; the Countdown's leaves it out on purpose) |
| `service_session_comments`, `svc.comment`, `svc.comment_read` (0308) | **a comment on a session** — a Pastor's word about one session of the running order, for whoever runs the church and not for the team (the Owner's instruction, November 2026). Two rights, each No or Everywhere for every role, each a row under Services in the grid: `svc.comment` writes one (a Pastor's out of the box, **not** an Admin's) and `svc.comment_read` reads them all (the Admins' out of the box, not a Pastor's — one Pastor does not read another's). Whoever wrote one always reads their own and may delete it; nobody edits one (no update policy and no update grant: what the Admins have read does not change under them) and nobody else deletes one. No guard about time: a finished service takes comments. No notification is written. `lib/sessionComments.ts` (the reads and writes, and `seenBy`, which narrows what a *View as* preview shows — the database already narrowed everything else), `components/SessionComments.tsx` (the block inside a session's card: it says "Private — not shown to the team" every time it is drawn, and draws nothing where there is nothing to read or write), and on `ServicePlannerPage` an **Add a comment** in each session's menu, above Remove. The planner's own Preview and the exported sheet carry no comments, and the page does not ask for them at all for somebody with neither right. A release note about it is told only to whoever holds one of the two: `Release.holds` (`lib/releases.ts`), for news about something on a page everybody opens that only a few may do |
| `availability_closes_at()`, `app_settings.availability_closes_mode` / `_hours` / `_time` (0092, 0309) | **when availability answers close**, said one of two ways (the Owner's choice, Settings › Page by Page › Availability): `'clock'` — the service's eve at `availability_closes_time` on the church's own clock, the rule since 0092 and still the default — or `'hours'` — `availability_closes_hours` (1 to 168) before the service **begins**, which is its first session's `start_time`. A service with no running order has no beginning: in either mode it closes the night before, never "open for ever" (the bug 0092 closed). **Everything asks the one function**: the three policies on `availability`, late-answer requests, the history's after-the-deadline mark, the reminder and `my_open_requests` — so a new rule about the deadline calls `availability_closes_at()` / `availability_is_closed()` and never reads the columns. The app's mirror is `answersCloseAt()` in `lib/availabilityDeadline.ts` (with `closesWords()` for "the night before" / "6 hours before the service"): it decides only what a page offers before a press the database would refuse, and `availabilityDeadline.test.ts` holds the two to one rule by reading the migration. The two columns are Page by Page's (`settings.pages`); the catalogue shows the time under one choice and the hours under the other (`when`) |
| `services.availability_closes_override`, `remind_unanswered_availability()`, `notify_availability_closed()`, `church_waking_moment()` (0310) | **round the availability deadline.** *One service's own deadline*: `services.availability_closes_override`, a moment; where set, `availability_closes_at()` answers with it before the church's rule (so a new rule about the deadline still asks only that function). Written by whoever may manage services (`svc.manage`, the services policy as it stood), from `AnswersCloseControl` under the title on the planner, which also says the deadline to everybody. `availability_closes_hours` may be 0: when the service begins. *The reminder follows the deadline*: `app_settings.availability_reminder_hours` before answers close (24; 0 is never), for every service — until 0310 it was a cron on Friday and Saturday evenings, which never reminded anybody for a Friday or a midweek service. Once a person a service, and its text says when answers close. *The heads are told when answers close*: one `availability_closed` notification to each team's Head and Assisting Heads (how the team answered, and who did not; one message for a head of several teams), once a service (`services.availability_closed_told_at`; a deadline moved to after it tells them again), unless `availability_closed_notice` is off. **Nobody is woken**: both keep to 08:00–21:00 on the church's clock — `church_waking_moment(at, 'earlier')` puts a reminder that falls in the night at 20:00 the evening before, `'later'` holds a summary until 08:00 — and the job (`rim-availability-reminder`) runs on the hour and does nothing in the night. A new message that goes by a clock should use the same two functions rather than a time of its own |
| `announcements` | the alert an Admin sends from Settings |
| `app_notices` (0278) | a **notice**: a line at the top of every page for as long as it is true. Not an alert: nobody is interrupted, no phone buzzes, nothing is pressed. Three kinds (`info`, which a person may put away on their device, `warning`, `maintenance`), shown between `starts_at` and `ends_at`. A maintenance notice may also **close the app** between `closed_from` and `closed_until` (`closes_app`): those are not the showing times, because the notice warns before it closes. Written in Settings › App Notices by whoever holds `settings.notices` (the Owner alone out of the box); `app.open_when_closed` (Admins out of the box) is who keeps working while it is closed. `lib/appNotices.ts`, `AppNoticeBanner` in the shell, `AppNoticesCard` |
| `households` → `household_members`, `family_link_requests`, `family_of()`, `link_family()`, `unlink_family()`, `save_family_person()`, `remove_family_person()` (0149, 0319, 0320) | **a family is a household**: one address, up to two adults (husband and wife), any number of children; a person is an account (`user_id`) or somebody written in by hand. A person is an adult in at most one household (their own) and a child in at most one (their parents'). **Two ways to link two accounts, one result.** The family links itself from the profile's Family card: one asks (`request_family_link`), the other says yes (`answer_family_link`). Whoever holds **`people.family`** (Admins out of the box, the Owner always — the Owner, November 2026: "I want the owner and admin to have ability to link members. Like husband and wife. Or kids to their parents") links any two directly with `link_family(person, relative, relation)` — `relation` is what the relative is to the person: `spouse`, `child`, `parent` — and `unlink_family(person, relative)`: no request, nobody's yes, and everybody whose household changed is told (the `family_link_answered` type, with a body that names nobody: a name does not go on a lock screen, 0170). It makes the same household a yes makes, so the Family card, `married_couples()` (the diary's shared anniversary) and the volunteer export read it with no second path. It **refuses in words** what it cannot mean — a second husband or wife, a couple asked to be parent and child, a child already linked to another parent (link the couple, and the child is both's) — and a person written in by hand gives way to the account that is them (a hand-written husband or wife; a child of the same first name and, where both have one, date of birth). **Not your own family**: being in a household is what opens it, so linking yourself to anybody is refused (it would read that family's address and children) and stays on the profile, where the other person confirms — except for a holder of `people.contacts`, the Owner out of the box, who reads households already. **Somebody with no account is written in for them** (0320 — the Owner: "For those who aren't in the app, give the ability to add the details manually (until they come as a member in future)"): `save_family_person(person, relation, id, …)` adds or changes a hand-written husband or wife, child or parent in that person's household — the row and the questions the family's own profile uses (`save_household_person`; `FamilyCard`'s `PersonForm` is the one form) — and `remove_family_person(person, id)` takes one off; an account is unlinked, never removed that way. It refuses a second husband or wife (linked or written) and a third parent. **Until they join** needs nothing more: linking the account takes the written entry's place (above), and an entry under another name is there to remove. **What a linker reads is who is linked and who is written in, with what is written, and no address**: to change or remove an entry they have to read it, so `family_of()` returns `written_people` with name, date of birth and a child's gender, school and year (0319 gave a count; Admins already read every account's date of birth, 0257). The address stays the family's and `people.contacts`' (0277). Unlinking a husband or wife takes them out of the household of the person whose family was opened (address and children stay there); unlinking a child takes them out of both parents'. `lib/familyLinks.ts`, `components/FamilyLinksDialog.tsx`, **Family** on a card on Volunteers. Nothing in the dialog is one tap: choosing a name asks, Unlink and Remove say what they take and ask |
| `account_blocks` (0279) | a **block**: one person's account stopped without being removed. They can still sign in and meet `pages/BlockedPage` ("blocked by an administrator, contact a church Admin"); nothing of theirs is touched, and taking the row away puts everything back. Not a `permission_blocks` row, which refuses one person one capability. Written only by `block_account(target, why)` / `unblock_account(target)` — the table has a read policy and no write policy — for whoever holds `people.block` (Admins out of the box), with removal's rules: never yourself, never the Owner, an Admin only by the Owner. `reason` is a note for the people who may block; the person blocked is never shown it. Enforced in the database in three places: the hook (`account_blocked`), `may()` (a blocked account's every answer is no, so the edge functions that ask on a person's behalf refuse too) and one restrictive policy on `storage.objects`. `account_is_blocked(uid)` is the one definition (never true of the Owner; a trigger on `app_owner` clears a block from whoever becomes it), and push-notify asks it before buzzing a phone. `lib/accountBlocks.ts`, `BlockAccountDialog`, Block / Unblock on the People page |
| `department_call_times` | when a **team is due at the building** on a day: one row a team a date, a wall-clock time, and none means the usual 07:00 (`lib/callTimes.ts`). Not per service. Everybody signed in reads them; setting one is `svc.call_times` for that team (its Head, its Assisting Head, an Admin). Writing a row with a new time, or deleting one, tells everybody on that team (`call_time_changed_notifies`, 0224), so **a write is a message to people**. `components/CallTimesPanel.tsx` on Team Rota: each team's own box, and for whoever holds `svc.call_times` everywhere (the Owner and Admins out of the box) **Every team at once** — one time, one confirmation, one upsert of only the teams whose time would change, so a team already due then is not told of a change that is not one (the Owner, November 2026: "edit all call times at once if it's the same time for everyone"). It needed no migration: the row rules already let that person write every team's |
| `clock_ins.call_at` (0280) | the **call time a clock-in was for**: that person's first call that day (`clock_in_first_call`), stamped by a trigger when the row is made, so every way in is covered. Kept because the question cannot be asked later — services are deleted a couple of weeks after they are held, the rota with them. Restamped only while the day is live (a team's call time moved today or for a day to come); **a day that has passed is never restamped**, or clearing old call times would turn every on-time arrival late against the 07:00 default. Null is "not known" and is never late. *Late* is `app_settings.clock_in_late_minutes` (30) or more after it: red and first in the day's list. `clock_in_retention_days` (28, four weeks) is both what `delete_old_clock_ins` keeps and how far back the Clock In page's *Arrivals, person by person* goes. `lib/clockInPunctuality.ts` is the sums; `components/ArrivalChart.tsx` the chart (HTML, not a library: a bar a clock-in from the call-time line, a readout instead of a tooltip, a legend and a table so nothing is colour alone) |
| `reception_event_limits`, `reception_limited_events()`, `registration_event_open()` (0313) | **Reception for some events only**: a holder of the door (a person or a team) kept to the events listed for it. A row is the limit; no row is every event, which is how everybody starts. It binds only somebody whose every holder is limited — never the Owner, an Admin or whoever runs registrations (`registration_can 'office'`). Asked **beside** `registration_can()`, never instead: the read rules on events, dates, agenda, ticket types, registrations, tickets and promo codes each ask for the event too, and the door's six functions (`registration_order_mark`, `_note`, `_apply_promo`, `_set_email`, `_undo`, `registration_walk_in`) call `registration_order_guard()` / `registration_event_guard()`. **A new function the door can call needs that guard**, or it works on every event for somebody limited. The table is closed: read it with `reception_event_limits_state()`, write it with `set_reception_event_limits()` (`app.permissions`). The limit goes with a holder's last door grant and an event's deletion empties it from the lists — never widening anybody. The edge function `registration-email` asks `registration_event_open()` as well for the three kinds about one ticket (`paid`, `unmatched`, `again`), since its version 11 |
| `registration_check_ins` (0314) | **a check-in for each day**: one row per registration per church day it was checked in on. `registration_orders.checked_in_at` is still one timestamp and still means *the latest* check-in — Reception reads it, and counts only today's as here — so an event of several days wrote over its first day when somebody came back for the second. A trigger on `registration_orders` (`registration_orders_keep_check_ins`) writes the rows, so every way of checking in is covered and nothing that checks in changed: checked in, that day's row; undone or cancelled, that day's row goes; Undo putting an earlier check-in back, the later day's row goes and the earlier stays. The trigger swallows its own errors as warnings: it can never stop a check-in. Read by whoever may read the registration (the select rule goes through `registration_orders`, events they are kept to included); written by nobody else. **Ask this table, not `checked_in_at`, who came on which day** |
| `registration_order_undos` (0281) | **Undo** on a registration: the registration as it was before the last thing somebody working registrations did to it (payment, check-in, cancellation, refund and the bank details it deleted, verification, a note; a walk-in's memory is "it was not there"). One row a registration, written by a trigger on `registration_orders`, so every way of changing one is covered without being taught; no grants and no policy, so nothing reads it but `registration_order_undo(p_id)`, which puts exactly that back. **Only whoever did it, within ten minutes, and never over somebody else's change** — the function compares the registration with what the change left and refuses in words the page shows. One transaction is one undo, which is why "Paid now, check in" is one call (`registration_order_pay_and_check_in`). A change by somebody who is not working registrations (the attendee uploading a receipt) wipes the memory. `registration_undos_expire()` clears old ones every five minutes. The app's half is `lib/registrationUndo.ts`: `offerUndo` says what was done in a toast with **Undo** on it (`lib/toast.ts` takes one action), holds back any email to the attendee until the offer has passed (ten seconds; sent at once if the page is leaving, dropped if undone), and remembers it so the registration's own row offers Undo for the ten minutes — its menu on the event's page, a line under it at Reception. An event's status (Close registration, Reopen) is undone by writing the status it had, not by this |
| `registration_orders.email_status` and beside it (0283) | **what became of a registration's email**: `email_ref` (the reference its latest email was sent with), `email_status` (`sent`, `delayed`, `delivered`, `complained`, `bounced`, `suppressed` — held back because the address bounced before — or `failed`; null is none sent, or sent before this was kept), `email_status_at`, `email_status_detail` (the mail server's own words for a bounce). `supabase/functions/registration-email` gives every email a reference, writes it on the email's orders **before** sending (`registration_email_begin`), sends it to Resend as the tag `rim_ref`, then stamps or says why not (`registration_email_end`); Resend calls `supabase/functions/registration-email-status` — a **webhook**, `verify_jwt` off, every call checked against `RESEND_WEBHOOK_SECRET` with Svix's HMAC (`news.ts`, which the app's tests run) — and `registration_email_event(ref, status, at, detail)` moves the orders forward only (a late `sent` never undoes `delivered`; a bounce is the last word). All three are `service_role`'s alone. An order keeps the story of its *latest* email for the address it *now* holds. The address is put right two ways, both through `registration_email_replace` (old address and its story into `email_before`, everything about the new one blank, `email_sent_at` cleared so the quiet ten minutes do not hold the ticket back): the church's `registration_order_set_email(order, address)` — its own right, **`reg.email`** ("Correct email addresses"), which `reg.manage` includes, **the one registrations right an Admin has out of the box**, and one that opens /registrations (`registration_can(uid, 'email')`, and in `'office'` and `'work'`) — and the attendee's `registration_order_fix_email(code, address)` from the ticket page, **only after a bounce** and three times at most (`email_fixes`). `registration_order_view` tells the ticket page `email_state` (`none`, `waiting`, `delivered`, `bounced`; `failed` reads as `none` — a quota is not their typing) and `email_can_fix`. The church's change is undone like any other press: `registration_order_state` lists `email`, and `registration_order_undo` puts the address back with its story. The edge function's `{kind:'again', code}` is the ticket as it stands once more, for a signed-in caller who may `email`, not held to the quiet period. `lib/emailDelivery.ts` (`deliveryOf`, `emailWantsDoing`, `suggestEmail`, `watchesEmail`, `sameEmail`), `OrderEmailDialog` on the event's page, `TicketEmailFix` on the ticket, and on the register page the address **typed twice** ("Confirm email" — the two must be the same, capitals and end spaces apart, before the form goes on; the second typing is checked in the page and sent nowhere) and then shown back once in `ConfirmEmailDialog`, whose **Yes counts down five seconds before it can be pressed** (`CONFIRM_EMAIL_WAIT_SECONDS`, so the address is read and not tapped past; a different address shown — the spelling offered — starts the count again; "No, change it" never waits). A test that goes through that dialog calls `setConfirmEmailWaitForTests(0)` first, as `RegisterPage.test.tsx` does, or it waits out the five seconds |
| `client_errors`, `health_events`, `health_overview()`, `health()` (0284) | **what has gone wrong, and telling somebody.** `client_errors` is what broke on a person's device: message, stack, page, build, device, person. Written only by `report_client_error(source, message, stack, page, build, device, installed)` — no insert policy, and `anon` may call it, because a registration page can break too — which answers a short reference (the first eight of the row's id) that the broken page shows, or null when the report was not kept. Four limits stand between a loop and a full disk: a person 20 new rows an hour, the visitors together 30, a day 500, the table 5,000; the same thing again from the same person on the same page and build within the hour is counted on its row (`times`), not written again. The page is cut to its path and a ticket's code blanked, in the app (`scrubPage`) and again in the function. The app's half is `lib/clientErrors.ts`: `reportError(source, error)` **never throws and judges first** (`worthReporting`) — no signal, a tab a release behind, an account turned away, a missing row and a save the database rightly refused are not news; a page that threw, a read the database could not answer because the app asked for what does not exist (`isDatabaseFault`: PGRST2xx, 42883, 42703, 42P01, a timeout, no connections), an answer a schema refused (ZodError) and a refused *read* are. Called from the two error nets (`RouteErrorPage`, `ErrorBoundary`), the window's `error` and `unhandledrejection` (`installErrorReporting`, first thing in `main.tsx`) and both query caches in `App.tsx`. `health_events` is a timed job that failed or a push (or other call) the database could not make: the platform keeps its own record a day (`cron.job_run_details`) or six hours (`net._http_response`), so `health_collect()` copies the failures hourly. `health_daily_note()` (07:05 UTC) puts **one line in the bell** — type `health_note`, so it buzzes the phone — of everybody `health_watchers()` names, only when something new has failed: errors count as their *kinds* and only ones not told about before. Read in Settings › App Health by whoever holds **`settings.health`** (the Owner alone out of the box), who may also put rows away; both tables clear after thirty days. `health()` is one cheap question `anon` may ask, for the check outside: `frontend/api/health.js` answers `/api/health` 200 only when the database said yes, and `.github/workflows/uptime.yml` asks it and the site and opens an issue when either is a no — on a timer in intent, only when started by hand so far (§8). `lib/appHealth.ts` (the reads, `groupErrors`), `components/AppHealthCard.tsx` |
| `schema_migrations`, `migration_done()`, `schema_version()`, `schema_ledger()` (0285) | **which migrations this database has.** The app's own ledger, not the platform's (`supabase_migrations.schema_migrations` had 163 rows for 284 files, in two numberings, because migrations go through the Management API and not the tool that keeps it). One row a migration: number, name, the checksum of the file that was applied, and when (blank for the 284 recorded after the fact by 0285 itself). Written only by `migration_done(version, name, checksum)`, the last line of every migration from 0285 on; no grants on the table and none on that function. `schema_version()` is the one number — the highest N for which 1..N are all recorded, so a gap stops the count — and `health()` carries it as `schema`; both, and `schema_ledger()` (the rows), are open to `anon`, because every word is already public in the repository. Three things read the number against **`SCHEMA_NEEDS`** (`frontend/src/lib/schemaNeeds.ts`, held to the newest migration by a test): the app, which puts `pages/UpdatingPage` in place of everything while the database is clearly behind (`lib/databaseVersion`, `components/DatabaseGate` around the router — never on a question that could not be asked, and with "Open the app anyway" after 45 seconds, because it is a courtesy, not a lock); CI's `database` job, which will not let a release merge ahead of production; and Settings › App Health. `.github/workflows/database-drift.yml` holds production's ledger (`/api/ledger`) against the files on `main` weekly, with `scripts/migration-ledger.mjs check` |
| `request_keys`, `make_repeat_safe()`, `p_request_key`, `lib/saveOnce.ts` (0286) | **a save sent twice is carried out once.** The answer to a save can be lost — the phone gives up after a minute while the database has already done it — and the second press, a reasonable thing to do when the app said it failed, saved it again wherever there is no natural key (a board post, an issue, a registration). `lib/saveOnce.ts` sits under every request (outermost in `supabaseClient.ts`, outside the deadline) and changes only creates. **A row the app inserts** into one of `SAVE_ONCE_TABLES` is given its `id` by the app before it is sent. **A function that creates** — the fourteen in `SAVE_ONCE_FUNCTIONS` — is called through a second form that `make_repeat_safe()` made beside it, taking `p_request_key uuid` first: `request_repeated()` claims the key in the same transaction as the work, the answer is kept in `request_keys` for an hour (`delete_old_request_keys()`, hourly), and the same key again gets the first answer back — a second call arriving while the first still runs waits for it. The ids and keys are remembered (in memory and `sessionStorage`, ten minutes) **only when the request got no answer** — a rejected fetch, or a gateway's 502/503/504/52x — and reused only by a request identical to the last character; any real answer, a refusal included, forgets them. So two saves that are the same on purpose stay two. A retried row that did land comes back as `23505` on `<table>_pkey`, which is read as what it is, already saved (the row is read back when the caller asked for it). Identical creates while the first is still on its way share the one request: that is the double tap. No call site changed and none must |
| `department_role_permanents` (0282) | a **permanent person** on a role: this person holds this role as a matter of course, at every service or at one kind (`service_type`, null for every). Not a second way of reading the rota — the database puts them on it as an ordinary `rota_assignments` row (marked by `permanent_id`), so checklists, call times, clock-in and "my rota" need teaching nothing. They are put on when a service is made (a trigger on `services`, so the planner and the overnight series are both covered) and, on every service still to come, when they are made permanent. Never where they have said "can't serve", never over a role they already hold there (the older arrangement wins), never on a finished service or a past day. **It is a default and gives way**: taken off one service by hand they stay off it, and nothing puts them back. Ending it (removed, the role deleted, the person leaving the team) takes them off the services to come that it put them on and leaves the past as the record. Written only by `set_role_permanent(role, person, service_type)` and `remove_role_permanent(role, person)`, which answer how many services changed; whoever holds `rota.assign` for the team, and for the Team Coordinator's role an Admin, the Head or Assisting Head. On the team's page under each role (`components/RolePermanents.tsx`, `lib/rolePermanents.ts`), and as an optional person on the new-role form; a pin beside the role on the Team Rota |
| `team_messages` (`kind='alert'`) | a team alert |
| signed in, on no team (`is_on_a_team` false) | a **Church Member** |
| `rota_tags`, `rota_assignment_tags` | the rota's tags — Shadow and the church's own |
| `giving_page`, `giving_links`, `giving_bank_accounts` | the **Giving** page (Tithes & offerings) |
| `team_polls` (`audience`: everyone · team · people · service; `anonymous`, 0172) | the **Polls** page — any audience, not only a team. On an anonymous poll the vote rows reach only their own voter and the Owner (plus Admins, or Admins and the team's Heads, by `app_settings.poll_voters_seen_by`); everybody reads the counts through `poll_tallies()`. Changed or deleted only by its asker, an Admin (the Owner included, 0177), or — for a poll with a `department_id`, while `app_settings.poll_managed_by` is `leads` (the default) — that team's Head or Assisting Head, who also always see it (0179, 0181). `poll_top_count` / `poll_top_seen_by` (0181) lift and mark a poll's most-picked options on screen only (`topOptions` in `lib/polls.ts`); the counts are everybody's anyway. `include_guests` / `guest_ids` (0177): a guest is somebody in the audience only through a guest place on a team (`poll_person_is_guest`); false leaves them all out, a list asks only those, null asks every guest. Who sees it and who is told are both `poll_admits` inside `poll_is_for_me` and `poll_recipients` **A poll has a link** (`lib/shareLink.ts`, November 2026): `/polls?poll=<id>`, the same address its notification opens, so the page already goes to that poll and rings it. *Share* on each card hands it over — the system's share sheet on a phone (`pointer: coarse`), the clipboard at a desk, and the link itself to copy by hand where a browser refuses both. **The link is not a way in**: who sees a poll is still `team_polls`' read rule, and somebody it was not asked of is told "isn’t on your list" (the database does not say whether it is another team's or has cleared, so neither does the page) |
| `my_open_requests()` (0178) | the dashboard's **reminders** ("Waiting on you") — what is waiting on the caller (an unanswered poll, availability not given, an unread mention, and **since 0455 every request somebody may approve**: the Owner, 29 December 2026, "any and all approvals etc should be shown under WAITING ON YOU with subsections based on the pages"), worked out from the things themselves so it goes when answered. An availability ask for a later day waits while any of today's services has not ended (`service_ended_at`, 0183). Shown by `components/ReminderBanner`, under the page each kind belongs to (`REMINDER_KINDS[kind].page`). **A new thing to approve is a new kind here**: a branch in the function that asks the same right the approving function asks, and an entry in `lib/reminders.ts` with its page and, for View as, its `takes` |
| `church_events.category` (`event` · `meeting`, 0262) | on the **Calendar** page (`/events`; called Events until November 2026) the two kinds somebody adds: **Event**, a one-off, and **Regular meeting**, what happens every week or month. The stored word is still `meeting` and the address still says `?show=meetings`; on screen it is "Regular" / "Regular meetings", because the church filed by how often a thing happens, not by what it is called (every one-off "… Meeting" was an Event). Adding asks which first — one question, with examples — and then gives that kind's form: a regular meeting its first day, how often (weekly to start, never "does not repeat") and no end date unless one is set; an event its date or dates, with "It happens more than once" opening the repeat settings. Editing keeps one form, with the kind as a choice in it |
| the services, planned from the Calendar (`lib/navItems` `within`, `ServicesView`, November 2026) | the **Service Planner's list and the Calendar are one page**. Both showed the same services a tap apart, so the Calendar's **Services** chip (`/events?show=service`) now draws the planner's own view (`ServicesView`: today, next, upcoming, finished, the month with times) in the diary's place, with **New service** in the header; "Add to calendar" asks **Service**, Event or Regular meeting. `/service-planner` redirects there, carrying `?new=1&date=…`. What did **not** merge: the running order (`/service-planner/:id`) and templates are still the planner's pages, and `page.service_planner` is still its own rule, so a church can close the planner and keep the Calendar. Somebody with the planner and not the Calendar gets the list on `/service-planner` itself and keeps it in their menu; that is what `within: '/events'` on the menu item means, and `menuItems()` is the one place the menu is cut for a person. A link back to the list asks `servicesHome(canOpen)`; never write `/service-planner` as a destination in new code |
| pages that are one entry, with tabs (`lib/navItems` `within` + `tab` + `family`, `PageTabs`, November 2026) | **pages that showed the same people or the same services are one menu entry with a strip of tabs**: Debriefs · Issues ("After the Service"), Set Lists · Songs, Messages · Team Chat ("Chat"), Volunteers · DBS Checks ("People"; Families was a third tab here until 3 December 2026, when the Owner asked for it in the menu on its own), Registrations · Reception. Nothing was merged underneath: each tab is still its own page at its own address behind its own `page.<key>` rule, with its own Settings room and tour step. The child's line in `NAV_ITEMS` says `within: '<host>', tab: true`; the host's `family` is what the menu calls the two together (left off where the host's own name already covers it). `menuItems()` makes the menu (one entry per family: the first member this person may open, lit on the rest) and `pageTabs()` makes the strip (only the members they may open; none with one left, none on a page further in such as `/registrations/:id`); the shell draws the strip, so no page does. The church's names for pages are the tab names. **A family's name is the church's to change too** (Settings › Menu, "Rename entry" on the host's row): it is kept beside the page names in `nav_layout.labels` under `entryNameKey(host)` (`family:/volunteers`), a key no address can be, so it needed no migration; `menuItems()` and `pageTabs()` both take the names and prefer it. A host the app gave no `family` can be given an entry name the same way. Putting a page back in the menu on its own is deleting `within` and `tab` from its line. The Owner undid exactly this once for Availability · Team Rota · Checklists (20 November 2026), so **those three stay separate** unless asked for again, and **so does Families** (3 December 2026). No entry holds three pages now; `navItems.test`'s `THREE_TOGETHER` keeps the mechanism's three-page cases alive |
| a service's other pages (`lib/serviceLinks`, `ServiceLinks`, `ServiceSections`, November 2026) | **links from one service to its other pages**, under its name on the running order and the stage layout: answers, rota, checklists, set list, stage, and once its day has come debriefs and issues, for whoever may open each. A list page takes `?service=<id>`: `ServiceSections` opens whichever folded section holds that service and scrolls to its card (`id={serviceAnchor(id)}` on the card), each page opens the card itself (`service.id === focusId` in its default-open rule), and a service the page does not list is said in one line, not ignored. A new page that lists services with `ServiceSections` gets the fold-opening for nothing; it adds the anchor and the default-open, and a line in `lib/serviceLinks` `PAGES` |
| the design and security pass (`lib/pageTitle`, `QueryState`'s skeleton, `index.css` touch rules, `/privacy`, `docs/security.md`, November 2026) | what a page owes the person using it, held in shared places so a new page gets it for nothing: **the browser's tab is named for the page** (`PageHeader` does it; a page without one calls `usePageTitle(name)`), **a field is 44px tall on a touch screen and so is the label round a tick box** (`index.css`, `pointer: coarse`; do not undo it per page), **a button has the hand cursor** (base layer, `:where()`), **waiting is three bars, not grey text** (`QueryState`), and **Tab's first stop is "Skip to the page"** (`AppShell`, `main#main`). A custom field component must pass `aria-label` through by name: TypeScript does not check hyphenated props, and `MentionInput` dropped it silently. **`/privacy` says what the app keeps about people and `docs/security.md` is the account of the app's security, sign-in, data, threats and launch list**: a change to what is kept, who sees it or when it is deleted changes both in the same commit. Two outside design skills were used to judge the app (ui-ux-pro-max, taste-skill); where they disagree with `DESIGN.md` (zoom off by default, the type scale's line height, the icon-only dock, their purple-and-serif suggestion) `DESIGN.md` stands until the Owner says otherwise |
| a second step, and your own data (0334: `lib/secondStep`, `lib/myData`, `lib/privacyDetails`, Settings › Your account) | **the second step is built and switched off** (`SECOND_STEP_OFFERED = false`, the Owner, 26 November 2026: no two-step sign-in for now): its card and the Owner's list are not drawn, the tour, the release note, the search and `/privacy` do not mention it, and enrolment is off in Supabase's Auth settings. Do not offer it, mention it or require it of anybody until the Owner asks; turning it on is the constant, the server setting and those words together, and `secondStep.test.ts` fails if one moves without the others. What follows is how it works when it is on. **A second step at sign-in** is a code from an authenticator app, each person's choice, and **the database enforces it, not the page**: `reject_removed_user()` (the hook every Data API request passes through) refuses an account that has a verified authenticator until the token's `aal` claim is `aal2`, with the detail `second_step_needed`; `my_standing` is let through, as for a block or a closure. `ProtectedRoute` shows `SecondStepPage` in place of the app (before the blocked and closed pages), and the query cache asks again when a request is refused that way, reading the account from the server because an authenticator set up on another device is news to this browser. Supabase's MFA endpoints are the only thing that speaks to authenticators, and only `lib/secondStep` speaks to them. The Owner clears somebody's for a lost phone (`second_step_clear`, the Owner only; not drawn in a preview). Storage and realtime do not pass through the hook. **Replacing `reject_removed_user()` means restating its whole body, its helper list, `security definer` and `set search_path`**: a mistake there breaks every request in the app, so it is run on the local database with a script that calls it under each kind of token before it goes near production. **`my_data()` is found, not listed**: every table with a cascading foreign key to the account is in the copy, so a new such table needs nothing done, and one that is bookkeeping and not the person's is added to its short leave-out list in a new migration. **`delete_my_account(email)`** is `admin_delete_user` done by the person themselves: the address is typed and checked again in the database, the Owner is refused, and the card is not offered inside a preview. **`privacy_details`** is the one thing in `app_settings` a visitor may read, and only through `privacy_details()`; it is written through `set_privacy_details()`, which keeps four trimmed pieces of text and nothing else, and `/privacy` draws them as words. A new piece means the function, `PRIVACY_LIMITS` and the page together |
| searching (`lib/searchMatch`, `lib/globalSearch`, `components/GlobalSearch`, `components/SearchField`, November 2026) | **one matcher for every search box**: `matchScore(query, fields)` ignores case and accents, wants every typed word found somewhere (any order, any field), ranks a whole word above the start of one above the middle of one, forgives one slip in a word of four letters or more and two in eight, finds a name by its first letters, and finds a telephone number however it is spaced. `searchList` narrows and orders a list with it; a page's own box uses that and `SearchField`, not `includes()`. **The search over everything has three sources.** *Places* are every `NAV_ITEMS` page and every `SETTINGS_SECTIONS` room, read from those lists and filtered by `canOpen` and `maySee`: there is no second list of pages to keep, only `PAGE_WORDS` (what a page says under its name and what else it is found by), and `globalSearch.test.ts` fails for a page without a line there. *Things with a name* (people, teams, roles, services, events, songs, kit, guests, templates, registrations) are read once when the search opens, a thousand of each at most, and matched in the browser as letters are typed; a repeating event, or a session in every service, is one line for the nearest day. *Things somebody wrote* (messages, chat, alerts, updates, polls, issues, lyrics) are asked of the database, each typed word through `wordFilter`, which makes it plain first: `%`, `_`, a comma, a bracket or a quote typed into the box used to break or widen the request. **A result goes to the thing, not to its page**: a person to `/volunteers?q=`, a song to `/songs?q=`, kit to `/inventory/<team>?item=`, chat to `/team-chat?team=`, an issue or a set-list song to `?service=`; a new kind of result needs somewhere to land. Every result names the page whose rule decides it (`page`), and one this person cannot open is not offered. Email and telephone are searched only for a holder of `people.contacts`. What was chosen lately is kept in this browser (`searchRecent`), never a line somebody wrote, and is forgotten at sign-out. The result list is a `listbox` holding only options and groups; the hints and buttons sit outside it. Not done: a slip in a word of a message is not forgiven (those are matched by the database as written) |
| a search box on a list (`lib/useListSearch`, `components/ListSearch`, `components/SearchField`, November 2026) | **every page that is a list has the same box, used the same way**: `const search = useListSearch(items, (item) => [fields])`, `<ListSearch search={search} … />` above the list, and the page maps `search.shown` in place of its list. It narrows by `lib/searchMatch`, says how many were found under the box, and is not drawn over one thing or none. A page that groups its list narrows before it groups (the Calendar, Clock In, Feedback, Registrations); one that counts things in a heading counts the whole list, not what the box left. The Calendar keeps its order by date and shows every match without "Show more"; the Inventory index looks through every team's kit and each result opens that item in its register. **A code or a number is matched as written**: the matcher forgives no slip in a word with a digit in it, and a booking or promo code is compared exactly (`orderFilters.orderSays`), because one character out is somebody else's. Not done, on purpose: the pages laid out service by service (Team Rota, Availability, Checklists, Set Lists, Issues, Debriefs, Stage Layout) are not flat lists, and the search over everything opens the right service on them. A new list page gets the box in the change that makes it |
| the copy of your data as a document (`lib/myDataReadable`, November 2026) | `my_data()` answers with the database's rows; **what a person is given is a document made from them**: a heading per table in plain words (`TABLES`), a label per column (`COLUMNS`, one list for every table, which is also the order lines are read in), a name for a team, service, role, session or person (`fetchMyDataLookups`), dates as dates, Yes and No, nothing for a blank. **A table or column this file has not heard of is still shown**, under its own name with the underscores out, so the document never holds less than the database gave; give a new one its words when it is made. Only references are left out (`LEFT_OUT`: the row's id, the reader's id, ids nothing could name) and the document says so. It is one HTML file with no script and nothing fetched, and every value in it is escaped, because all of it is somebody's typing. The rows as stored are still offered beside it (`As a data file`) |
| `on_my_way`, `on_my_way_say()`, `team_arrivals()`, `send_on_my_way_asks()`, `app_settings.clock_in_on_my_way`, `lib/onMyWay`, `lib/onMyWayEstimate`, `components/OnMyWayCard` (0337) | **On my way: a team sees who is here, who is coming and when, and who has not said.** Somebody due in (the same people who are given Clock in, `clock_in_first_call`) says `coming` with a number of minutes, or `not_coming`; one row a person a day. **A time is kept, never a place**: the estimate is worked out on the phone (`minutesAway()`, a rough answer on the late side, in fives) from the rounded `distance_m` that `clock_in_where_am_i()` already returns, and only the minutes are sent. There is no column to put a position in, and `lib/onMyWay.test.ts` fails if one appears. `team_arrivals()` decides who reads it: the teams the caller is down for today or is on or heads, and **every team for whoever may open the On my way page** (`can_open_page(uid, 'on-my-way')`, 0338; it was Clock In's right until then). "Here" is a clock-in (or a pending request) **with no time on it**: when somebody arrived stays the Clock In page's. The card is on the Dashboard from two hours before the first call until the day's services end (`cardShows`), **with Clock in inside it** (29 November 2026): `ClockInPanel inCard`, sized by `clockInSize()` — beside On my way before a word, small (tonal) under "about 07:41" or "can't make it", big from `CLOCK_IN_GROWS_BEFORE` (5) minutes before the time given or at the call time, whichever is first, or at the call time with no word (then first, with "Running late?" under it); once clocked in, a line for `CLOCKED_LINE_MS` (two minutes), then nothing. When the card is not showing, `OnMyWayCard` draws `ClockInPanel` on its own, as before; the Dashboard draws only `OnMyWayCard`. A clock-in refreshes `team-arrivals` at once, refetched every half-minute, and shows **only the person's own teams**, with *Every team* linking to `/on-my-way` for whoever may open it. **The On my way page** (`pages/OnMyWayPage`, `page.on_my_way`, 0338) is every team at once, the earliest called first, with a box that finds a person across all of them; a page with a level like the others since 0277: the Admins and a Pastor out of the box, Overwatch unless Settings › Overwatch closes it, and anybody else by a cell in Access & Privileges or a grant to a team or person. Both are narrowed for a preview by `teamsFor` (a preview's own rota is not the previewer's). At the call time `send_on_my_way_asks()` (cron, each minute) asks once anybody on the rota who has not clocked in, asked to be, or said anything: so **it is a message to people**, and it sends nothing while the church has no place saved or the switch is off. `not_coming`, and coming after it, tells the team's Heads (`on_my_way_change`), three times a day at most. The switch is in Settings › Clock In by its name alone (`app_setting_rooms`). Rows go overnight (`delete_old_on_my_way`). |
| a refund, and what owes one (0336) | **a refund is owed for money that arrived.** `registration_money_confirmed(o)`: the church took it (`payment_status = 'received'`) or verified the attendee's say-so (`reported` with `payment_verified_at`). The three cancellations (`registration_order_cancel`, `registration_order_mark(…, 'cancel')`, `registration_event_cancel`) set `refund_status = 'owed'` only then; "I have paid" alone never does, and no bank details are taken for it. The say-so is not lost: `registration_order_mark(…, 'received')` is allowed on a cancelled registration that was reported, and it or `registration_order_verify(…, true)` owes the refund at that moment ("The payment did arrive" in `lib/orderActions`; the ticket page tells the attendee the church is looking for the payment). `registration_money_in()` is wider on purpose and still guards an event against deletion: do not use it to decide a refund. **A say-so that is not going ahead has to be seen**, or an honest payer's refund waits for ever: `saidPaidUnconfirmed()` (`lib/registrations`) is the one rule for it, and a cancelled registration it is true of carries a “Said they paid” tag (card and table), the reference they gave, the button itself, a count under the tiles and the Status filter “Payment to look for” (`only: 'to_find'`). The ticket page's cancel dialog promises a refund only to somebody the church has been paid by. |
| what "Get my tickets" answers (`registration-email`, `resend`) | **`{ ok: true }`, always**: found or not, sent or held or failed (`said()` in the function). Anybody may ask about any address, so the answer cannot say whether it has a ticket. Nothing on a page may read `sent` or `count` from a resend; the other kinds (asked with an order's code or the church's rights) still say how theirs went. |
| a DBS mark and what it is for (0335) | `dbs_of()` gives the checker a fingerprint with the details (`details.seen`, `dbs_seen()`: what a checker checks, and nothing the checking writes); `verify_dbs(…, p_seen)` locks the row, compares, and marks nothing if they differ or none was sent. The dialog sends the fingerprint of what is on screen and, when refused, shows the details as they now are with the ticks taken off. A new column a checker looks at goes into `dbs_seen()` in the migration that adds it |
| `church_updates` | the **Church Updates** page |
| `profile_gaps()`, `my_profile_gaps()`, `people_setup()`, `prompt_setup()`, `close_setup_prompt()`, `onboarding.setup_asked_at` / `setup_closed_at` (0276) | **who has filled in who they are, and Getting set up.** The joining form (0097) is the door for everybody, not only a new account: `profile_gaps(uid)` names the form's questions with no answer on a profile, in `lib/joining.ts`'s field names (the SQL copy of `missingAnswers`; `gettingSetUp.test.ts` holds its settled statuses and names to the form's), `AuthContext` loads the caller's as `profileGaps`, and `ProtectedRoute` shows `<JoiningPage completing />` — what they gave filled in, the blanks marked — while the list has anything in it. Null (not answered yet, or could not be asked) lets them in: nobody is shut out on a guess. A DBS answer cannot be told from the column's default, so it is never a gap; a visa date on record answers "does it have an expiry?". Settings › Onboarding is one table, `people_setup()` for everybody the caller may send the tour to (`may_onboard`): a read-only tick per thing — profile complete, phone, birthday, marital status, UK status (ticks from the gap names, never the answers), tour (`tourStatusOf`), location and app installed (`location_access`), notifications (a live `push_subscriptions` row) — in `lib/gettingSetUp.ts`. `prompt_setup(users)` (null: everybody with something left; only those are asked either way) stamps `setup_asked_at` and sends a `setup_prompt` notification; `components/SetupPrompt` then shows a closable card of what is left *on that phone* until `close_setup_prompt()` ("Not now", or nothing left) — a reminder, never a door |
| `dob_problem()`, `account_min_age()` / `account_max_age()`, the `profiles_dob_is_somebodys` trigger, `joining_form()` = 4, `people_under_18()`, `people.minors`, `lib/ownAge.ts`, `lib/minors.ts` (0321) | **a date of birth has to be somebody's.** The picker opens on today and whatever it was left on was taken, so an account could be a day old (the Owner, November 2026: "validation for people who's age is 0 [...] they have to strictly fill it in next time in order to use the app"). **Somebody with an account is between 5 and 110** — `dob_problem(date)` is the one definition and says what is wrong in words; `lib/ownAge.ts` holds the same two numbers and sentences, and its test reads the migration. It is about an **account's own** date: a child written into a household (0149) can be a baby. **Refused when written** by a trigger on `profiles` (any app, old or new), and only when the date changes — a wrong one already there does not stop another save. **Asked for again**: form **4** of the joining form asks nothing new, its date of birth has to be one that can be theirs, so `profile_gaps(user, 4)` lists `dob` for a wrong date as it does for none and `ProtectedRoute` holds the person at the form. It is a new form number on purpose (0301): the app before it puts form 3 and is told nothing, because told, it would show a form with the box filled in and no word about what was wrong. Everybody who had finished form 3 with a real date has a form-4 row on the same day (0304). **Under 18** is a label beside the name on a team's page and Volunteers (`Under18Mark`), for a holder of **`people.minors`** — Admins, Heads and Assisting Heads out of the box, the Owner always, a choice in every cell, and **not everybody**: anybody can sign up, and which accounts are children is not for whoever signed up today. `people_under_18()` returns ids only, no date and no age, and never lists somebody on the strength of a date that cannot be right; `useMinors()` is the set a page asks `has(id)` of, empty without the right. **Ages on Volunteers** ("Age 34") are drawn from the whole date, which only `people.ages` is sent (`birth_dates()`); a date that cannot be right reads "Date of birth to correct", never "Age 0" (`ageToShow`) |
| `profiles.emergency_contact_name` / `emergency_contact_phone`, `profile_gaps(user, form)`, `my_profile_gaps_for(form)`, `JOINING_FORM` (0301) | **everybody gives an address and somebody to ring, and the joining form's questions are numbered.** Who to ring is two columns on `profiles`, closed like phone (0127: your own through `my_profile()`, everybody's through `people_contacts()`, which carries them now — whoever holds `people.contacts`, the Owner alone out of the box; on the Volunteers page as a line that dials, and in the export beside Phone). Where somebody lives is nothing new: their household's address (0149, Family & home, shared by a linked couple) became a question — line 1, town and postcode; line 2 never. Both are on the joining form and so at the door (0276): everybody is shown the form until they are answered. **The forms are numbered so an app is never shut behind a question it cannot put**: `profile_gaps(user, form)` asks form 1 (0276's nine questions) or form 2 (those and the five new names — `addressLine1`, `town`, `postcode`, `emergencyName`, `emergencyPhone`); `my_profile_gaps()` is the door of the app that was live before 0301 and stays on form 1; the app asks `my_profile_gaps_for(JOINING_FORM)` (`lib/joining.ts`, clamped to the forms the database knows); `profile_gaps(user)` — the Onboarding table and the nudge — is the newest. `gettingSetUp.test.ts` holds the three numbers, the names, and "everything the form refuses to go on without, the database asks for" together. On the profile neither is saved blank over a good answer: a rubbed-out part waits and says for what (`emergencyProblems`, `AddressBlock`'s "Still needed"), and somebody's own number is refused as the one to ring. **Who that person is to them** (`emergency_contact_relation`, 0302) is the third form's question: one of `EMERGENCY_RELATIONS` in `lib/joining.ts`, kept and seen as the name and number are, said before the number on the Volunteers page and as a word in the export's Relationship column; a stored value the app has never heard of reads as not answered and is asked again. **One word for one person** (0305, the Owner's ask): husband, wife, father, mother, son, daughter, brother and sister are each their own answer — "Husband or wife" and "Brother or sister" confused whoever was choosing. The four combined answers 0302 offered (`EMERGENCY_RELATIONS_BEFORE`: `spouse`, `parent`, `child`, `sibling`) are no longer offered and are still answers: the column keeps them, they read as the words they were chosen as, and `emergencyRelationOptions(current)` puts somebody's own one at the end of their picker so it shows as chosen — nobody is sent back to the form for it. The column's check is the two lists together (`joining.test.ts` reads the newest migration that sets it). The card on the profile is `tone="danger"`, as Erase Data's is — the Owner's ask: the one card about something going wrong |
| `app_feedback` (`kind`, `status`) | the **Feedback** page — about the app, not a Sunday; sent via `submit_feedback`, read and answered by the Owner alone via `mark_feedback` (0124, 0125) |
| `church_feedback` (`topic`, `anonymous`, `status`; 0459), `lib/churchFeedback.ts` | the **Church Feedback** page (`/church-feedback`): about the church, where Feedback is about the app. The Owner, 29 December 2026: "a new page where people in church can give feedbacks and can mark themselves as anonymous or not. However owner should be able to see all the names". `voice.send` sends (everybody), `voice.manage` reads and answers (an Admin out of the box). **Who sent an anonymous one is the Owner's alone and never becomes a right**: the page promises the sender that, so nobody signed in may read the table and `church_feedback_list()` leaves the name out. |
| `newcomers`, `newcomer_form` (one row; `link` while the QR code is on), `newcomer_form_passes`, `newcomer_form_view()` / `_submit()` (anon), `newcomer_form_pass()`, `newcomers_list()`, `newcomer_save()` / `_remove()`, `newcomers_import()` (0460); `lib/newcomers.ts`, `pages/NewcomersPage.tsx`, `pages/NewcomerFormPage.tsx` | **Newcomers** (`/newcomers`, tab **Register**, and `/newcomers-list`): somebody new to the church registers on a phone handed to them, and the church keeps the list. The Owner, 30 December 2026: "volunteers press the button ... taken to a page which opens in another new browser. And then they hand it over ... Once they submit, have like an animation that says WELCOME TO REHOBOTH ... only people given access to the 2nd tab should only be able to see that tab." Three rights, the Owner's and an Admin's out of the box ("only owner and admins for now"): `newcomers.register` opens Register, `newcomers.view` the list, `newcomers.manage` both. **The form (`/welcome`, `/welcome/<code>`) is outside the app's frame and reads nothing about anybody**: the church's old site handed its whole list to any browser that opened its form. **Start registration puts a pass on the address** (twelve hours, in that person's name), because the form opens in another window and an installed app's other window is not signed in: never make it depend on the session. The QR code's link is the one door with no account, so it is counted (40 in ten minutes, 400 a day). The form's boxes take no suggestions and are named afresh for each person, so a phone passed round does not offer the last person's answers; the welcome makes way by itself after `WELCOME_SECONDS` on a phone that is handed back. Photo consent is theirs: kept with the wording they saw, null ("Not recorded") for anybody typed in or imported, and never set from the list. No table grant to anybody signed in (a planned count is made from every row, 0459). What the form says is a card on the page (`NewcomerFormCard`), not `app_settings`: the catalog has no kind for wording. Removed people go to `recycle_bin` (kind `newcomer`), for whoever keeps the list now. **A third tab, By day (`/newcomers-day`, `newcomers.day`, `newcomers_on()` / `newcomers_days()`, 0461)**, is one day's registrations for whoever is given that and no more (the Owner, the same day: "another tab where people given access can see the list of the new comers registered that day (can move the dates as well)"): it opens on today, its arrows go to the nearest day anybody registered on, and the database leaves the prayer request out for whoever holds only that right. A Pastor's cell for it starts at Yes (0462, the Owner, 31 December 2026: "Pastor, owner, admin - gets by day ... change/remove allowed only for owner/admin for now"); the other three stay No for a Pastor. **Since 0466 a Pastor reads the whole list too** (`newcomers.view` at Yes; the Owner, the same day: "Pastors should be able to see the by day and the list tabs by default. Not the register tab"), prayer requests with it, and still does not start the form or keep the list. **And the Volunteer team starts the form** ("give volunteers team access to the new comers registration page ... Just the registration page"): a `permission_grants` row for the team called Volunteer, `newcomers.register` at `all`, made by the migration by the team's name; no rule of the grid, so no preview or cell shows it, and it is seen and ended in the access card at the foot of Register newcomers. **A newcomer's number is the app's own phone box** (`components/NewcomerPhones.tsx` over `PhoneField`, `newcomers.phone_2`, `newcomer_phone_ok()`, 0463; the Owner, the same day: "support for country code as well as necessary validations ... option to add secondary number"): a country beside the number, checked against that country as it is typed, kept as +44…, and a second box behind **Add another number**. The country check is the phone's (libphonenumber); the database only asks for the shape, and a file or the keeper's sheet may keep a number as it was written, because the 586 people brought over have theirs that way: the sheet holds a number to its country only once it is touched (`PhoneField`'s `onEdited`). Test numbers have to be real ranges (07400 123456): the 07700 900xxx drama numbers are not valid to the library. **The form's short-answer questions** (`components/NewcomerQuestions.tsx`, 0464; the Owner, the same day: "I like questions: 1, 2, 4. And if it's not their first time, give options ENGLISH SERVICE or MALAYALAM SERVICE"): first visit and, if not, the service; age group; came with children; may we contact you and, if yes, how. None is required. Their answers are three lists kept twice, `SERVICES`, `CONTACT_WAYS` and `AGE_GROUPS` in `lib/newcomers.ts` and `newcomer_services()`, `newcomer_contact_ways()` and `newcomer_age_groups()` in the database, and `lib/newcomers.test.ts` reads the migration to hold them together: a new answer is a migration and the list, in one change. The second half of a question is sent, and kept, only while the first half asks for it. **A service's day lasts into the small hours** (`serviceDayIso()` in `lib/monthGrid.ts`; the Owner, 1 January 2027, during the watchnight service: "Seems like someone deleted the new year service ... it shouldn't be doing that because it's midnight. Because the service itself isn't over"). Nobody had: every list kept services dated today or later, so a service dated 31 December and running until two vanished from the Dashboard, the planner, the rota and the checklists at midnight. The same night: "make it stay until the service is actually ended". So **a list of services, or a check that something is "on the service's day", asks `useServiceDay()`** (`lib/useServiceDay.ts`): the day is earlier than today while a service dated before it has begun and is not over, by the one rule every page closes a service by (`useFinishedServices`: End service pressed, or the running order run out with nobody marking it Not ended). `serviceDayIso()`, which turns at four in the morning, is what is left for a service with no running order and for when the list cannot be read. The calendar (a birthday, a form's date, a date box's limit) asks `todayIso()`. A test that pins one of the two in `lib/monthGrid` pins both. `useServiceDay(false)` asks the database nothing, for a card that is switched off. **And a service that ended today is one of today's finished services, whatever its date** (`useEndedToday()`, the same file; the Owner that afternoon: "Why can't i see finished services in dashboard?"): the Dashboard lists what has finished of the days it shows, so it adds the services dated before today whose end fell on today. **A no can come with its reason** (`components/DeclineWithReason.tsx`, 0465; the Owner, the same day: "for team join requests, or any other scenario where we decline it, let's have ability to give reason as well"): one control for every place a person turns a request down, under the page's own word for a no. The first press opens **Why not?**, the second sends, and the reason is never required. It is on team joins, rota releases, stage moves and templates, an offer of ownership, a family link, the church card and an inventory wish; late answers, clock-ins, diary bookings, expense claims, purchase requests and gift reports had their own before. The reason is `p_reason`, the last argument of each answer, tidied by `decline_reason()` (one line, 300 characters), kept on the request where the request stays, and put into the notification's `body`, which the bell and the push show in place of the fixed sentence. **A new thing that can be declined uses this control and takes `p_reason`.** `format()` turns a null into an empty string, so a sentence built around a reason asks whether there is one first. **Three tabs share a phone's width, so a tab may say less than its page is called** (`NavItem.tabLabel`: Register, By day, Full list): a page's own name cut short at 320px is the reason, and the church's own name for it still wins. |
| `stage_areas` → `stage_layouts` → `stage_blocks`, `stage_comments`, `stage_layout_log` | the **Stage Layout** page — one workspace per service, the areas (Stage, Audience, …) as regions of it, a block in one region (a block can be a row of seats, or an item drawn as a line picture — `kind = 'item'`, `icon` a key from `lib/stageIcons.ts`, 0160 — and its corners are sharp unless set rounded; an Admin can lock one, and then nobody — the Admin included — moves, edits or deletes it until it is unlocked; others ask to move it through `stage_move_requests`, and a template or a clear over a locked block is refused, 0157 and 0159); who may draw is the grid's `stage.add` · `stage.edit` · `stage.delete` · `stage.comment` · `stage.templates` rows, a team given them as grants from Settings › Stage Layout (`stage_may()` asks `may()`, 0212; `stage_team_access`, 0155, dropped in 0217); the log is trigger-written; `stage_templates` kept, `stage_template_requests` for an Admin to answer |
| `service_issues` | the **Issues** page — raised via `raise_issue` inside `issue_window` (Heads and Admins exempt, 0119), a Head's verdict (`outcome`, `remarks`) via `mark_issue` (0117–0119) |
| `profile_completions`, `joining_form()`, `profile_completion_note()` / `_watch()`, `people_setup().completed_at` (0304) | **when somebody finished their details.** One row a person and a form: the first moment every question of that form had an answer — written once and never moved (an answer rubbed out later takes the tick, not the date; a new form is a new row). **Written by triggers**, never by an app: an answer can land on `profiles`, `profile_sensitive`, `households` or `household_members`, each has a `*_completion_watch` trigger, and each asks the one question for the newest form. The watcher catches its own failures and warns — recording a date never refuses the save it is watching. No policy and no grant on the table; the date is read as `completed_at` on `people_setup()`, by whoever may send the tour, and shown under the name in Settings › Onboarding (`completedAt()` in `lib/gettingSetUp.ts`: only beside a profile that is complete now). **`joining_form()` is the newest form's number, in one place**: `profile_gaps(user)`, `my_profile_gaps_for()`'s ceiling and the completion triggers all ask it, so a new question moves that function and `JOINING_FORM` and nothing else |
| `people.compliance` / `people.family` defaults (0327) | **DBS and families are the Owner's and a Pastor's out of the box.** The Owner, on seeing the two pages: "I hope only owner has access to this", then "As well as pastor. The rest of the access can be controlled later in settings." So the catalog's starting point moved: `people.compliance` Pastor `all` (it was nobody's but the Owner's), `people.family` Pastor `all` and **Admin `none`** (0319 had started every Admin with it). Only defaults: a cell the church has set and a grant by name are untouched, and every cell is still a choice in Settings. **What comes with each is what it always was**: `people.compliance` is visa *and* DBS details together, so a Pastor reads both and marks a DBS verified (never their own: 0325 is the Owner's alone); `people.family` is the Families page, the Family button on Volunteers and linking, with self-linking still refused without `people.contacts`. Both pages' `PAGE_RULES` default is `'owner'`. **The tour's two steps sit in the chapter cut by a right** (`events`, now "Events, families and DBS"): a Pastor is on no rung of the standing ladder that would show them. The words a member reads about who sees their visa and DBS say "the Owner and a Pastor" |
| `families()`, `lib/families.ts`, `pages/FamiliesPage.tsx`, `FamilyLinksPanel` (0326) | **Families, as a page.** The Owner asked (November 2026) for "a page for seeing and linking families", a "node based (like org chart) view of that family", and to "search and link accounts together"; until then a family was reached one person at a time from the Family button on a Volunteers card (0319), which stays. `/families` opens by `people.family` alone (`pageOpening`, `via: 'grant'`; never by level), so Admins and the Owner out of the box. **`families()` hands over names and nothing else**: every household of two or more with its members — accounts by name, the written-in (0320) by name — and no address, date of birth or school, which stay the family's and `people.contacts`'; `families.test.ts` reads the function and fails if one is added. **A household of one is not a family** (everybody has a household since 0301), and whoever is in none of the returned ones is "Not linked to anybody", which is who the page is for. **One page, two views by its address**: `/families` is the lists and the search (`nameMatches`: every word typed, any order, accents off); `/families?person=<id>` is that person's family, so the back button works and pressing an account in a tree is just going to theirs. **How a family is drawn is the next row's**: it was a tree read from `family_of()` and is now a graph read from `families()` (0329); `family_of()` is what the linking panel under it reads. `FamilyLinksPanel` is `FamilyLinksDialog`'s body lifted out so the page and the dialog are the same linking, keyed by person so nothing half-typed crosses families |
| `person_joined(account, guest, written[])`, `lib/personJoined.ts` (0332) | **somebody who joins is linked once.** A person with no account can be on the guest roll (0091) and written into a family by hand (0320), and the two lists do not know about each other. The Owner (November 2026): "build one step that links them in both places". `person_joined()` marks the guest a member (`guests.became_member`, so teams, answers, rota and sessions move as ever) and puts the account in each written entry's place through `link_family_as` (what the entry is, a husband or wife, child, parent, brother or sister, is read from where it is written; the entry goes on the linker's word, not on a name match as 0319's does). **Together or not at all**, one function; each half asks its own right (`svc.guests`, `people.family`). **Offered, never assumed**: `writtenMatches()` / `guestMatches()` find the other side by name (`nameLikeness`: the whole name the same starts ticked, a first name alone is offered unticked). Two doors: **Now a member** on the guest roll (`GuestRollCard linksFamilies`, one tap as before when no family has them) and the question that confirms a family link (`FamilyLinksPanel marksGuests`; there the family is linked first and the guest second, and it says so if the second would not go). Both props come from `can()`, so a preview narrows them. **And the other way round**: `PersonPicker` takes `guests` / `onPickGuest`, so the family's name box finds the guest roll's people still without an account ("On the guest list") and opens the write-in form with their name, the designation left off — the Owner: "anyone added in as guest should be findable in the family as well" |
| `components/PermissionPicker.tsx`, `lib/permissionGroups.ts` | **rights are chosen by ticking, under their areas.** Giving a person or a team one thing more, and blocking a person, was a searchable menu of every right as a sentence in alphabetical order, one at a time. The Owner (November 2026): "I have to scroll through a sea of permissions and it's sentences and some of it is even cut off [...] grouped by pages or features [...] can have like a pop up, where i can choose all permissions (custom), and check that box". `PermissionPicker` is that popup: `groupCapabilities()` files the rights it is handed under `PERMISSIONS`' areas in the grid's order, each by its `short` with the sentence under it; an area is shut until opened, a search (`searchGroups`: any words, the area's name too) opens what it finds, and an area has Tick all. **It only chooses**: the caller holds what is ticked and sends it — `set_permission_grants` / `set_permission_blocks` with every change in one call. **How far is set once for everything ticked**, and `reachFor()` gives a right that cannot go that far the one way it can, with `oneWayOnly()` saying so beside it. Used by By person (`GivenMore`, `BlockedFrom`) and By team (`GivenToTeam`); what each offers is still `grantableCapabilities()` / `blockableCapabilities()` less what is held. The sheet takes the keyboard's focus when it opens (not the search box, which on a phone would open the keys over the list). **Escape is the top overlay's alone** (`Overlay`'s stack in `Surface.tsx`): every overlay used to listen, so shutting the calendar of a date field inside a dialog shut the dialog too and threw away what was ticked in it |
| `families()` with `gender` (0329), `lib/familyGraph.ts`, `lib/graphLayout.ts`, `components/FamilyGraph.tsx`, `/families?person=…`, `/families?view=all` | **A family is drawn as a graph.** The Owner (November 2026), after two trees drawn the way an org chart is: "the relationship org chart is bit weird. I was thinking to be like a graph kinda one like neo4j where relationships between nodes are all connected and named and labelled properly". Everybody is a round node with their name under it; every relationship is a straight line with what the people on it are to each other written along it. **Three files, three jobs**: `familyGraph()` is who is joined to whom and by what words, made from `families()`; `layoutGraph()` is where the nodes go; `FamilyGraph` draws it and is how it is moved about in. **What is a line**: the two adults of a household ("Husband · Wife", each word on its own person's side, written over the line); a child of a couple, as ONE line from the middle of their parents' line saying what the child is ("Son"); a child of one parent alone, with both words ("Father · Daughter"); and brothers and sisters with no parent listed, in a chain. **Do not draw a child's line to each parent.** That is what a graph database does and it was the first cut: a couple with seven children was fourteen crossing lines with their words on top of each other. **The layout is worked out, not simulated**: each generation on its own level, a couple side by side, their children under the middle of the two, a child with a household of their own given that household's width. A force layout (nodes pushing and pulling) was tried first and knotted a big family; this one puts nobody on anybody and crosses no line, and `graphLayout.test.ts` holds it to that. A line between two people is as long as its words need (`apart()`), so adding a longer word cannot write over a circle. **`families()` carries `gender` (0329)** so a line can say son, daughter, father, mother for every pair at once; it still carries no address, date of birth or school, and `families.test.ts` fails if one is added. Somebody nobody has said a word for is "Child", "Parent", or the pair said once ("Husband and wife", "Brothers or sisters"): never guessed from a name. **One person's page shows the whole family they are in**, in-laws and all (`combineFamilies`, which the Owner asked to keep: "So that i can see them all at once"), with that person marked and in sight when it opens; **View all is one graph of everybody**, families side by side and whoever is linked to nobody after them. **Moving about**: the picture scrolls inside its own box both ways (never the page), and Zoom in, Zoom out and Fit are buttons in a strip over it; dragging the background to pan would take the finger that scrolls the page. Two fingers pinch it bigger and smaller, and Ctrl or ⌘ with the wheel does on a computer (which is also what a pinch on a trackpad sends), each about the place under the fingers or the pointer: `to(next, at)` holds that place and a layout effect puts it back once the new size is drawn. Both are listeners added by hand, not React's `onWheel`/`onTouchMove`, because those are passive and cannot `preventDefault`; and the box has `touch-pan-x touch-pan-y` so the browser never zooms the whole page over it. **Somebody can be dragged** to another place with a mouse or a pen, and their lines follow (`moved` overrides `layout.at` for them); **Reset** in the strip puts everybody back, and a new picture starts with nobody moved. Nothing is saved: where somebody was dragged to is forgotten when the page is left. **Not with a finger** (`pointerType === 'touch'` is left alone): a finger on somebody is as likely to be scrolling as moving them. A press has to travel 5px before it is a drag, and the click that ends a drag is swallowed so it does not open their page. (The Owner, asked whether to add these and whether a child should have a line to each parent, said "Do the needful": these were added, and one line per child was kept.) It opens no smaller than its words can be read at, which on a phone means a big family is a scroll away and Fit is one press. **Every line is also a sentence** in a screen-reader-only list ("Dan Jacob is the father of Anna Thomas."), which is what a test reads, there being no screen to measure. A word's background, and a name's, is the picture's own colour built opaque (`--color-raised` laid over `--color-background`): `raised` alone is a 4% wash and a line shows through the letters. |
| `combineFamilies()`, `FamilyGroup` in `lib/families.ts` | **On the Families list, a family is everybody linked to each other, not a household.** The database keeps a family as households (somebody's own, and the one they are a child of), and `families()` returns each, so a man who wrote his parents in was listed twice: once under them and once beside his wife. The Owner (November 2026): "I don't want separate list of Rohit parents. And another separate one with Rohit and jolsna. Combine families if they're all part of a family". `combineFamilies()` joins households that share an account, by any chain, into one card; it is done on the page, from what `families()` already returns, and the database is unchanged. The card is called by the household with the most of its adults on the app (two the same: the older generation), lists everybody once with the older generation first, and shows somebody with a household of their own beside their husband or wife rather than a second time among their parents' children. The "families" count is of these, not of households. In-laws join too (his parents, their household, her parents are one family): that is what was asked for, and one person's tree is still the focused view. |
| `link_family_as()`, `say_family_word()`, `family_word()`, `household_members.gender`, `lib/familyLinks.ts` `FAMILY_WORD_LIST` / `WORD_MEANS` / `wordFor` (0328) | **A link is said by a word.** The Owner (November 2026): "instead of the option in drop down 'husband or wife', i want separate options as husband, wife, son, sister, etc etc". Eight words: husband, wife, son, daughter, father, mother, brother, sister. **A word is a link and a gender, and the gender is the person's**: six of them are 0319's three links (`spouse`, `child`, `parent`) with man or woman said along with it, kept on every `household_members` row the account has (the column a written-in child always had), so one answer serves every word — a son is a brother to the other children and a husband to his wife. Husband and wife say it of both. A row made for the account later starts with what the others say (`household_members_keep_gender`), so leaving one household does not forget it. **There is no `profiles.gender`**: do not add one to show a word; read `family_of()`, which hands `gender` back for each person. **Brother and sister are two children of the same household** — what the children of linked parents already were. Linking one puts them in the household the person is a child of (making one with no parents where there is none), so they become the child of the person's parents too; `linkAlso()` says that before the link is confirmed. **Brothers and sisters go together**: a parent linked through `link_family_as()` to a child with brothers and sisters takes the whole household (a parent written in by hand included), where `link_family()` moved the one child; the answer's `came` names who followed and `linkedWords()` says it. Two people who each have parents listed are refused in words, never merged. `link_family()` still answers the three old words, for a phone that has not reloaded. **`say_family_word()` says the word of somebody already there** (an account or a written-in row) without unlinking; it only takes a word for what they already are, changes no household and tells nobody — it is the picker beside each name, and how the families linked before 0328 get their words. Somebody with none is shown by the pair ("Husband or wife", "Child", "Parent", "Brother or sister"): never guess one from a name. The words are chosen **before** the name in `FamilyLinksPanel`, with no default: eight options that started on one would be wrong seven times in eight. `save_household_person()` (the family's own form) leaves an adult's gender alone; it used to blank it. |
| `pages/DbsPage.tsx` (`/dbs`) | **DBS Checks, as a page** (the Owner, November 2026: "a dedicated page to see and manage DBS of everyone"). Everybody by name with `dbsStanding()`, sorted by what wants doing (`check`, `details`, `verified`, `none`), counted on four tiles and on the filter, searched by name; each line has the certificate, its age and who verified it; pressing one opens the same `DbsCheckDialog` as the Volunteers button. Opens by `people.compliance` alone (the Owner out of the box; `PAGE_RULES` default `'owner'`, the only one, which `pageAccess.test.ts` pins). No database change: it reads `profile_sensitive.has_dbs` and `dbs_details` through RLS, and shows what the database sends |
| `lib/registrationClearing.ts`, `components/RegistrationClearing.tsx` (`ClearingLine`, `ClearingNotice`) | **a finished event counts down to its clear-up.** The Owner asked (November 2026) for a countdown on a finished registration event "to know how long is left until it's auto deleted". **Nothing deletes an event on its own**: what runs is `registration_anonymise()` (0245, 0287), nightly at 03:35 UTC, which blanks the name, email, phone and attendee names on the registrations of every event whose last date is more than `registration_retention_days` behind (90 out of the box, null for never), with its messages and receipts; orders, codes and sums stay until somebody deletes the event. A registration still owed a refund is passed over until it is marked as sent (0438). So the words are always "names and contact details removed", never that the event goes. `detailsClearAt()` is the job's own sum done in the app (last date + the days, then the next run), and `registrationClearing.test.ts` reads the hour out of the cron schedule and the rule out of the function so the two cannot drift. `clearingOf()` gives `counting` / `due` / `cleared` / `kept`; **`cleared` is what the registrations say (`anonymised_at`, now on `EventSummary.anonymised`), not the clock**, so an event with nobody registered never claims something was removed. `ClearingLine` is one line on each card of `RegistrationsPage` (on the page's own minute clock); `ClearingNotice` on `RegistrationEventPage` is the ticking `Countdown`, the date, what stays, and "export to Excel first". No database change |
| `dbs_details`, `dbs_log`, `save_my_dbs()`, `verify_dbs()`, `unverify_dbs()`, `dbs_of()`, `dbs_consent_wording()`, `lib/dbs.ts`, `components/DbsFields.tsx` / `DbsCard.tsx` / `DbsCheckDialog.tsx` (0324) | **a DBS is details, and somebody checks it.** "Do you have a valid DBS check?" was a yes or a no (`profile_sensitive.has_dbs`) and that was all the church had. The Owner asked (November 2026) for what a check needs from everybody who says yes, for the certificate's age to be shown, for an Admin to mark it verified, and for the details to be compulsory. **What a check needs is GOV.UK's list**: an Update Service status check takes the certificate number (12 digits), the current surname as on the certificate and the date of birth, for Standard and Enhanced only, after the original and the person's ID have been seen; a Basic certificate is shown from the holder's DBS online account with a share code. So a row holds the kind, number, surname, date of issue, and for Standard/Enhanced the workforce and whether it is on the Update Service; **a Basic gives the share code, the number, or both** (a code exists only for somebody who applied online themselves, and asking for it alone would shut out a paper certificate). The date of birth is the profile's (0321), not asked twice; `dbs_of()` hands it to whoever checks whether or not they see ages elsewhere. **Written only through functions**: the table has no insert or update for anybody, because `verified_at` is on the same row. `save_my_dbs()` takes the details and the permission together and refuses either alone; the words agreed to are the database's (`dbs_consent_wording()`, mirrored by `DBS_CONSENT_WORDING` and held equal by `dbs.test.ts`) and are copied into `dbs_log` with the time. **The permission box is the person's to tick**: `DbsFields` holds no state, and whoever uses it unticks the box when a detail changes; an unchanged row is not saved again by the joining form, because saving is giving permission. **Changed details are unchecked details** (a different number, surname, date or kind takes the mark off and logs it; a new share code does not). **Nobody checks their own, bar the Owner** (0325, the Owner's instruction the day 0324 shipped: "I should be able to check my own DBS" — out of the box nobody else can check anybody's, and there is nobody above the Owner to do it; the log then has their own name against their own certificate, and `DbsCheckDialog` says so before they press): `verify_dbs()` is `people.compliance`'s (the Owner alone out of the box, 0126), refuses the caller's own row unless `is_super_admin(me)`, wants at least one of "checked online / original seen / photo ID seen" ticked, and clears a share code once used unless it is all the row has. **"No" takes the details away**: a trigger on `profile_sensitive` deletes the row when `has_dbs` goes from true to false and logs `removed`, so **nothing but the DBS card writes `has_dbs` from the profile** — `ProfilePage`'s autosave no longer carries it, since a stale "no" beside a visa edit would delete somebody's details. `DbsCard` has its own Save and asks before a "no" that removes details. **Form 5**: `profile_gaps()` lists `dbsKind` for a yes with no row (a row is whole or absent), so the 31 people who had said yes are held at the form until they give the details or answer no. `dbsStanding()` is the one reading of where somebody stands (`none` / `details` / `check` / `verified`): the pill on a team page is green only for `verified`, the DBS button on each Volunteers card says it and opens `DbsCheckDialog`, and the Compliance sheet of the export carries the certificate, its age, the permission time, and who verified it and how. The app does not run the check: GOV.UK's service is used by a person with the certificate in front of them, and this is where the result is written down |
| `profiles.single_name`, `components/OneNameBox.tsx` (0323) | **somebody can have one name.** A last name was compulsory in four places (sign-up, the joining form, the profile, `profile_gaps()`), and a name is letters (0306), so somebody with a single name made up a letter for a second. The Owner asked how to handle it and took the recommendation (November 2026): a box to tick, **“I only have one name”**, not a last name anybody may leave out — ticked it is a statement, left blank it is still something forgotten and still asked for. `single_name` true means the last name is empty and `profile_gaps()` does not list `lastName`; **a check holds the two together** (`not single_name or btrim(last_name) = ''`), so the app saves the tick and the empty last name in one write, and unticks the box in the same write as a last name typed. **Not a new form number** (0301): it takes a question away, it does not add one. `handle_new_user()` carries the tick from the sign-up's metadata (`single_name: true`; anything but the word `true` is false, and a last name sent beside it is dropped, so a sign-up is never refused for it). Read through `my_profile()` like the rest of one's own row and **not granted on the table**: other people see an empty last name, which is all there is to see. One box, `OneNameBox`, on `SignupPage`, `JoiningPage` and `ProfilePage`; whoever uses it empties and disables the last name box when it is ticked. A name is shown as `first last` everywhere, which reads right with no last; the volunteer export files a single name under that name (`filedUnder`), not ahead of everybody under a blank. People written into a family by hand, guests and registrations never needed a last name |
| `person_name_tidy()`, `person_name_ok()`, `person_name_salvage()`, the `*_names_are_names` triggers, `lib/personName.ts` (0306, 0307) | **a name is written like a name.** However it is typed, a person's name is kept with its capitals — "john SMITH" is John Smith — and one that is not a name ("y@cht_234") is refused. **The rule is the database's**: one trigger function, `person_names_are_names(columns…)`, on every table that keeps the name of somebody in the church — `profiles` (`first_name`, `last_name`, `emergency_contact_name`), `household_members`, `guests.name` — tidies what arrives and refuses what is not one, in words the app shows as they are. So no form, function or edge function has to be taught, and **a new table that keeps a church person's name gets the trigger** in the migration that makes it. **Not registrations and Reception** (the Owner's instruction, November 2026: 0306 put the trigger on `registration_orders`, `registration_order_tickets` and `registration_messages` and tidied eight of their names; 0307 took the triggers off and the names were put back as typed): a visitor's name is kept exactly as they gave it, and the register page, the door's walk-in and the message to the organisers do not use `lib/personName.ts` — do not add it there. Not a bank account's name either (refund details, giving): that has to match the bank. *Tidy*: spaces trimmed and squeezed, a curly apostrophe or long dash made the plain one, each word a capital then small letters; a word starts after a space, hyphen or full stop, after an apostrophe only when one letter stands before it (O'Brien, but Sa'id); Mc takes a capital (McDonald), Mac does not; a capital inside a word is kept only where it was plainly meant — the word typed with a capital first, a small letter before the inner capital and two after (MacDonald, DeShawn; JoHn is John); one or two letters typed in capitals stay capitals as initials when the name has a small letter somewhere (Ps Emmanuel KB) or is nothing else (a last name of YL, 0307), and not in a longer name typed all in capitals (JO SMITH is Jo Smith). *A name*: starts with a letter and is letters of any alphabet with spaces, hyphens, apostrophes and full stops between. Letters are judged by the collation `pg_c_utf8`, named in each function, so the answer does not turn on how a database was created. **Only a name being changed is judged**, a blank is each table's own business, and **sign-up is never refused for a name**: `handle_new_user()` salvages — takes out what is not part of a name — because a refusal there reaches the person as "Database error saving new user". The app's half is `lib/personName.ts` — `tidyName`, `nameProblem(raw, 'First name')` (the words for the form, naming what to take out), `nameToSave` (tidy, or throw `NotAName`, which `humanError` passes through as written) — used by every form that takes a name: the box shows the name as it will be kept once it is left (`onBlur`), and the problem is said by the field. **The two halves are one list of examples**: `NAME_EXAMPLES` in that file is what its test runs, the same pairs are a `do` block in the migration that last set the rule (0307) that fails it if the SQL disagrees, and the test reads the newest migration carrying `-- NAME_EXAMPLES begin` and fails if the lists differ — change the rule in both and the list in both, and a migration that changes the rule carries the whole list again |
| `lib/volunteerExport.ts`, `lib/volunteerExportData.ts`, `lib/registrationExport.ts`, `people_details()` (0322) | **the exports carry everything** (the Owner, November 2026: "as detailed as possible [...] Every single details about that person or event etc"). **Volunteers**: the Volunteers sheet is built from a list of columns, each with a `when` — age and Under 18 (from a date only `people.ages` is sent, or the database's own list, `people.minors`), marital status and the account's dates (`people_details()`, 0322: marital status is closed on `profiles` and sign-in dates live on `auth.users`, so `people.contacts` holders get them from a function and nobody else does), the address a part to a column (households, `people.contacts`), whether details are finished and what is missing in the form's own words (`people_setup()`, `people.onboard`), who is blocked (`people.block`), and how often they have served. **A column whose data was not sent is left out, never shipped blank**: a blank reads as "no", and "not sent" is not "no"; address, marital status and the account's dates also go when contact details go (`CONTACT_COLUMNS`). New sheets: **Serving** (every time on the rota, newest first, for the ticked teams) and **Guests** (the guest roll). Compliance and Families start ticked for whoever may have them. **An event** (`buildFullRegistrationWorkbook`): the accounts' three sheets (`buildRegistrationWorkbook`: Orders, Tickets, Summary) stay **first, in that order, with their columns where they were** — people sort and total them — and are widened on the right (what was bought, attendees, still to pay, everything about the email, the receipt, when it was cancelled, who checked it in, the ticket link); then sheets for the Event itself, Dates, Ticket types, Check-ins, Promo codes, Invitations, Agenda and Messages, each left out when there is nothing for it. **The money, for the books** (`accountsSheets`, straight after Summary — the Owner: "Does the export in registration have useful information for accountants of church ?? If not, add such info too"): **Money** (the cash position as figure / amount / what it is), **Accounts** (a ledger, a row an order, in the order the money came in), **Money by day** (received by way of paying and refunded, each day, to lay beside a bank statement), **Taken by** (who marked it received, by which way), **Income by ticket type**, **Outstanding** (who still owes, longest first) and **Refunds**. One definition of an order's money, `orderLedger()`: *received* is whatever was marked received on a live order **or one cancelled since** (it came in either way — `orderMoney()` counts live orders only, which is right for the page's tiles and wrong for a till), a refund is the whole order (there are no part refunds), *held* is received less refunded, *income* is held less a refund still owed. A refund owed on a payment that was only *reported* (0250 owes one on `reported` too) takes nothing from *held* and is flagged in a **To look at** column rather than guessed at. An order's discount is not stored per ticket, so `chargedPerTicket()` shares the order's total across its tickets in proportion to their prices, to the penny. **Every sheet adds up to the same totals and a test holds each identity** (received + still to come + waived = charged; the ledger's columns, the days and the ticket types each sum to the Money sheet's figures); kinds of money (in, to come, let go) are never added into one figure. Pounds as numbers, dates as `YYYY-MM-DD` so they sort. No new read: it is worked out from the orders the page holds. **What the page does not hold is read when Export is pressed, each part on its own** (`fetchExportExtras`, `fetchRegistrationExportExtras`): a part that cannot be read is named — in the dialog or the toast, and on the event's Event sheet — and the rest of the file is still written. Who checked somebody in is read as ids and named by a separate read of `profiles`, never by embedding on a foreign key's name: a wrong name there would fail the page's own read of its orders. Tests find a column by its heading (`column()`, `rowOf()`), not by counting |
| `lib/giveFile.ts` `giveFile()`, the one `<FileOffer />` in the shell, `export_emails`, the edge function `export-email` (`app.email_exports`, 0458) | **every export of the church's records ends in `giveFile()`**, never in `downloadFile()`: whoever may email one is asked where it goes, everybody else gets a download as before. (A claim's PDF, inventory labels and somebody's own papers are not exports and stay downloads.) 10 MB, 10 addresses and 30 a day are held by `export_email_begin()`. |
| `lib/registrationBreakdown.ts`, `components/RegistrationBreakdown.tsx` | **How the tickets are paid for**: on an event's page, under the ticket types, the live registrations split by scenario — *Nothing to pay* (a line for each promo code, one for invite links, one for free tickets), then each way of paying (`bank` Bank transfer, `paypal` Online link, `reception` At reception, and *not chosen*, where somebody who registered and went no further sits), then *Payment waived*. Under a way of paying, where each stands: paid and verified, paid and not verified, verified before the office marked it paid (0267 allows that), a receipt sent and to check, not paid yet. **Every live registration is in exactly one line**, so the lines add up to the page's own orders and tickets, and what is "in" and "to come" to `orderMoney()`'s received and still to come — the test holds both, and a new way of paying fails the type-check until it has a group (a new payment status must be given a stage by hand in `stageOf`). Money is said as what it is (`in`, `to come`, `off`, `waived`) and never added across kinds. Worked out in the app from the orders the page already holds: no migration, no new read, and whoever sees the page's four numbers sees this. A table on a card, never wider than its place: on a phone the money goes under the line's name instead of in a fourth column |
| `lib/orderFilters.ts`, `components/OrderFilterBar.tsx` | **the filters over an event's registrations: two dropdowns**, Status and Payment method — not one row of ten buttons (which could not say "paid at reception"), and not three rows of chips (which said everything and was a wall of fifteen choices; the Owner called it confusing, November 2026). *Status* is one choice under three headings: **Payment** — not paid yet, receipt to check, paid, free, waived (each live registration in exactly one: `paymentOf`); **To do** — a payment to verify, refunds, an email not delivered, the same email twice; **Attendance** — checked in, cancelled. *Payment method* — bank transfer, the online link, at reception, not chosen yet (`wayOf`; only what has something to pay has one). Chosen together they narrow (Paid and At reception is who paid at the door). Each is the app's own `Select` drawn as a pill (`selectPillClasses`), **tinted while it is filtering** (`selectPillOnClasses`); its list says beside each choice how many it would show **with the other dropdown as it is** (`SelectOption.hint`), **greys one that would show nobody** so no pick ends in an empty list, and leaves out one nobody on the event is in. Beside them, once anything is chosen or typed: "Showing 7 of 58" and **Clear**. Underneath a filter is still three parts (`payment`, `way`, `only`): the pills under the tiles ("13 receipts to check") set them, `orderFits` reads them, and the Status dropdown sets `payment` or `only`, never both (`statusOf`, `withStatus`). The first two ask `lib/registrationBreakdown`, so a number here and the same line of "How the tickets are paid for" are the same people — a test holds that. **The online link is called by its own name**: `paypal` is the stored word for "paid by the link", and `onlineLinkName()` says the name the event's links share ("Paypal", from the event's own links or the church's giving links) and "Online link" when they differ or there are none; the dropdown, the breakdown table and each registration's tag all use it. On each registration's card: a tag for how it is paid beside where it stands, a promo code as a tag of its own, what became of its email under the address, and at the foot its date and code level with **Ticket**, a button of its own (`ActionLink` in Surface.tsx). The door's search is `orderSays()`, unchanged |
| `components/StaffBackBar.tsx` | **the way back from a public page, for whoever runs registrations** (the Owner, November 2026). `/ticket/<code>` and `/register/<slug>` are public pages with no menu, and one opened from an event's page left its opener with nowhere to go in the installed app but out of it. Each now opens with a bar — *Back to registrations* (to `/registrations/<the event>`), *Reception* / *Back to Reception* (`/door?event=…`) — drawn only for somebody **signed in** whom `usePageAccess().canOpen` lets into that page, so View as narrows it as it narrows the menu. A visitor is asked nothing: the access hooks are in an inner component that is not mounted without a session. **On the registration page it is `officeOnly`**: for whoever may open Registrations and nobody else (the Owner: "owner and admins only" — an Admin has every registrations right out of the box since 0312, and anybody the church gives one is in the same dead end); somebody who only works the door is shown nothing there, where on a ticket they get *Back to Reception*. The registration page hands the bar its event (`eventId`); a ticket only knows its event's slug, so there the bar reads the public event the ticket already asks for its agenda (`ticketEventKey(slug)` in `lib/registrations.ts`, one cache entry for both), and until that answers the link goes to the list of events. "No such event" carries the bar too (`PublicNothing`'s `above`). Nothing a visitor can press belongs in this bar, and nothing in it may show what the public page does not already say. |
| `lib/orderSort.ts`, `lib/registrationView.ts`, `components/OrderTable.tsx` | **an event's registrations as a table, beside the cards** (the Owner asked for both, November 2026). `RegistrationEventPage` keeps one filtered list and draws it either way: cards say everything about one registration, the table says one line about each and is put in order from its headings. **Sorting is the table's only** (`sortOrders`, `nextSort`: each column's first press is the direction it is usually wanted in, a second press turns it round, ties fall newest first); the search and `OrderFilterBar` narrow both views and are never copied into the table. **A row does what a card does, from the same three functions on the page** (`actionsOf`, `stepsOf`, `cardOf`): its first next step is a button, the rest is the card's own menu, and Details draws the card itself under the row — so a new action on a registration is added once, on the page, and both views have it. The status words in the table are the Status dropdown's (`PAYMENT_FILTERS`), so the column and the filter cannot say two things. The table lives in a `TableScroll` (headings `HEAD_IN_BOX`), and its row keeps to one next step and no ticket button so it fits a 1280px screen without scrolling sideways — add a column and check that width. `readRegistrationView` starts a device on the table from 1280px — the narrowest screen the whole table fits, measured — and on cards below, and after that it is what was last chosen there (`localStorage`, never the account: a phone and a desk want different answers). `ActionLink` takes `as={Link}` for a link inside the app that should look like the buttons beside it. |
| the words and buttons for a payment and a check-in (November 2026) | **One vocabulary for the people who work registrations**, wherever a registration is drawn — the Status dropdown, the table, a card, a row at Reception, the scanner's card: `PAYMENT_PLACE_WORDS` / `paymentWordsOf(order)` in `lib/orderFilters.ts` (Not paid yet, Receipt to check, Paid, Free, Waived). `PAYMENT_WORDS` in `lib/registrations.ts` is the **attendee's** (their ticket page, the export): "Receipt sent — being checked" is theirs to read, "Receipt to check" is the office's to do — never put it on a staff page again. The act is **Mark as paid** everywhere (it was "Mark as received" in the office and "Paid now" at the door, for one action whose tag reads Paid); the database's word is still `received`. **Colour says what kind of press it is**: green lets somebody in (`success` at Reception, `success-quiet` on the event's page: Check in, Paid & check in), blue records money and nothing else (`accent-quiet`: Mark as paid), and Verify payment stays the page's primary. On the event's page `nextSteps()` gives every live registration the one it is waiting for — Mark as paid while it owes, Check in once it does not (never both: 0266) — so neither hides in the menu. At Reception a registration that owes has two buttons, because the money can be taken for somebody not at the door yet. A registration is checked in whole, so more than one ticket is said on the button ("Check in all 3"). **A payment verified in the account and not yet marked paid (0267) is never "still to pay"**: the door would take the money twice; it says the money has been seen and only wants marking. A card has one verdict: the scanner says Payment needed, not Valid, on a ticket that owes. `checkedInWords()` names the day when it was not today. Reception's third figure is in tickets like the two beside it |
| `registration_event_agenda`, `registration_public_event()`'s `agenda` (0303) | **an event's agenda**: the running order of the day, as the Service Planner has for a service. One row an item: a `title`, and whatever else is known — `starts` and `ends` (a `time`, the venue's own clock, said as it was typed and never converted to the reader's zone; an end needs a start and may be before it, for a night that runs past midnight), a line of `details`, and `date_id` when the event has several days (one of that event's own dates — a guard trigger holds it — or null for each day; an item goes with its date, and with its event). **In the order it was arranged** (`sort_order`), not the order of its times: an item with no time has to sit somewhere. Read by whoever works registrations, written by whoever edits events (`registration_can(uid, 'edit')`), named commands, closed to `anon`, who gets it only inside `registration_public_event()` — so a draft's agenda is hidden with the draft. The app's half: `AgendaDraft` in the event's draft (an item names its day by its place in `draft.dates`, because a date not saved yet has no id — `saveRegistrationEvent` writes the dates first and asks for their ids back), and `components/EventAgenda.tsx` on `/register/<slug>` under About (`agendaDays()` cuts it into a block a day). **The editor asks first how the agenda is kept** (`draft.agendaMode`, the Owner's ask): none, one for the whole event, or — with more than one date — one for each day, where a day may be left with nothing. That is a way of writing it down, not a column: the mode is read back off the items (`agendaModeOf`), changing it rewrites them without dropping one (`agendaInMode`: to days, what was on no day goes onto the first; to one, every item comes off its day), "No agenda" keeps them out of sight until the save writes none (`agendaToSave`, which `draftProblems` asks too), `withoutDate()` takes a day's items with the day and makes it one agenda when one date is left, and `movedAgenda()` moves an item among its own day's. **On the ticket too** (`/ticket/<code>`, after Where): the agenda is the event's, not the order's, so the ticket reads it where the event's page does — `fetchPublicEvent(order.event.slug)`, a second request beside `registration_order_view()`, which was left alone. It is an extra: a failure shows nothing rather than an error, and it is not asked for on a cancelled order or an event called off. `agendaForTicket()` cuts it to the ticket: all of it for a ticket to the whole event, and for a ticket to one date (`date_mode = 'choose'`) that day's items and the every-day ones as one list with no day headings — never another day's |
| `registration_messages`, `registration_contact()`, `registration_message_mark()`, `registration_orphan_files()` (0287) | **a message to the organisers, and files that leave with the event.** *Need help? Message the organisers* on `/register/<slug>` and on a ticket (`components/ContactOrganisers`): name, email, message, and the order when it came from a ticket. `registration_contact(slug, name, email, message, code)` is the only way in — open to `anon`, so it checks everything itself (a published event, lengths, three from one address in ten minutes, two hundred an event a day) and is repeat-safe (0286). It tells `registration_managers()` with a `registration_message` notification, **one unread line an event** however many write. The office reads them on the event's page (`components/RegistrationMessages`, drawn only when there are some; the address is a `mailto:`), and *Dealt with* / *Put back* go through `registration_message_mark`. They are deleted with the event (cascade) and by `registration_anonymise()`, which now also blanks `proof_path` and `proof_reference`. **Files:** the database cannot delete from storage (Supabase's `protect_delete` trigger refuses SQL deletes on `storage.objects`), so a deleted event used to keep every receipt and its picture. `deleteRegistrationEvent` now removes them through the Storage API after the rows have gone, and `sweepRegistrationFiles` — run quietly when the Registrations page opens, and each night by `registration-email`'s `sweep` (0438, job `registration-files`) — removes whatever `registration_orphan_files()` names: files in `registration-proofs` and `registration-images` that no order or event points at and that are more than a day old (a receipt is uploaded a moment before its order is told). Anything new that stores a file per row needs the same two halves |
| `reg.door_fix`, `registration_can()`'s `fix` / `waive` / `promo` / `cancel_order` / `note` (0312) | **Reception sorts out its own problems, and an Admin runs registrations out of the box** (the Owner, 20 November 2026, the first day of a conference). The door had three things — check in, take a payment, a walk-in — and anything else was the office's, which is not at the door. A fifth door right, **`reg.door_fix` ("Sort out problems")**, answers to five of the office's questions and no others: correct an email address or send the ticket again (`email`), write the note (`note`), put a promo code on (`promo`), waive a payment or put it back to not paid (`waive`), cancel one registration or put it back (`cancel_order`). It is a door right like the other four — a tick in Settings › Reception, opens Reception by itself, **off while Reception is locked** — and whoever worked the door when 0312 ran was given it. It does **not** answer `approve`, `cancel`, `refund` or `verify`: verifying against the bank, "not received, ask again", refunds, taking a code off, editing or cancelling the *event* stay the office's, which is why `registration_order_mark()` now asks `waive` and `cancel_order` where it asked `approve` and `cancel`. A new thing the door should be able to do gets its own word in `registration_can()`; do not widen `approve` or `cancel`. The codes themselves (`registration_promo_codes`) are read by the office and by `fix`. In the app the same five are their own flags on `RegistrationRights` (`lib/registrationRights.ts`), and **one list draws both menus**: `orderActions()` in `lib/orderActions.ts`, used by the event's page and by Reception through `lib/useDoorTools.tsx` (the mutations and dialogs behind Reception's ⋯). Reception switches `approve`, `verify` and `refund` off before asking that list, whoever is signed in — what is done against the bank account is done from the event's page. `NEW_DOOR_HOLDER` is now every working tick, not check-in alone. **An Admin's cell is Yes out of the box on every `reg.*` row**, `reg.verify` included (0267 had kept it for the Pastor); each is still a cell the church can turn off. |
| `reception_lock`, `reception_is_locked()`, `reception_lock_state()`, `set_reception_lock()` (0288) | **Reception can be locked.** A door right is given once and then holds every day, though it is wanted for the morning of an event. While the one row of `reception_lock` says locked, the door's own rights — `reg.door`, `reg.door_pay`, `reg.walk_in`, `reg.door_fix` (0312), `reg.door_view` (`LOCKABLE_RIGHTS`) — give nothing: `registration_can()` is the only place that changed, so the page, its list, a check-in, a payment and a walk-in are all refused by the same rule, and everything comes back untouched when it is unlocked. **Nobody's rights are changed by it.** It does not hold whoever runs registrations (`reg.manage`; the Owner always), who is also who turns the key — `set_reception_lock(locked, note)`; the note is a line for whoever is turned away and goes when it is unlocked — nor the office rights. The table has no policy and no grants: the app asks `reception_lock_state()`. The app's half is `lib/receptionLock.ts` (`useReceptionLock`, asked again every twenty seconds on the pages that watch it, and read as unlocked until answered — the database refuses whatever a locked door would), `rightsFrom(can, isOwner, locked)`, and `components/ReceptionLockCard.tsx`: the key (on /door and in Settings) and `ReceptionLocked`, what somebody given the door meets instead of the page. **Settings › Reception** (`components/ReceptionSettingsCard.tsx`, opened by `reg.manage` or `app.permissions`) holds the key, *Who works Reception* — the door's four rights as holders and ticks, saved as grants (`lib/receptionAccess.ts`), for whoever may change the grid — and what Undo does there |
| `registration_invites`, `registration_orders.invite_id`, `registration_invite_check()`, `registration_invite_uses()` (0295) | **Invite links**: a discount nobody has to be told. `/register/<slug>?invite=<token>` — the token is twelve letters and digits the database makes (`registration_invites_guard`, which also keeps token, event and maker as they were on every update) and the only thing in the link; the discount lives on the invitation, so there is no code behind it to type, guess or pass on. Promo codes are unchanged. **Personal** (`locked_email`, one use: registering with another address is refused) or **group** (with a discount it must have `max_uses`; making tickets free, twenty at most — `FREE_GROUP_MAX`, held to the table's check by a test; with no discount it only records who came by it). `tickets_covered` (1 out of the box): the discount is worked out on that many of the order's eligible tickets, the dearest first — a code's is on every ticket, which is how one 100% code was up to ten free tickets. May end (`expires_at`) and be turned off (`active`) one link at a time. **Uses are counted, never kept**: the live orders with that `invite_id`, so any cancellation gives the use back and a restore takes it again, Undo included. `registration_invite_check(slug, token)` is `anon`'s and answers only what the form needs — `{ok:false, reason: not_found|ended|used}` or `{ok:true, email_locked, discount}` — never the label or the address (the form does not fill the address in either: a forwarded link would hand it to a stranger). `registration_register()` takes `p_order.invite`, asks everything again under a lock on the invitation's row, and drops a promo code sent beside it: the invitation wins. `registration_order_view` says `invited`, and the ticket writes *Invitation* where it would have printed a code. Read by any office right, written by `reg.edit` (the same two as promo codes; no new right). Blanked with its event's orders by `registration_anonymise()` (label, address, turned off; the order keeps `invite_id`), deleted with the event. The app's half: `lib/registrationInvites.ts` (`checkInvite`, `inviteTokenFrom`, the words, `inviteProblems`/`inviteRow` for the form, `inviteUses`/`inviteState`), `orderTotals(types, lines, promo, invite)` in `lib/registrations.ts` — the same sum and rounding as the database, pinned with the behaviour script's own numbers — `inviteUrl` in `lib/registrationLinks.ts` (`?invite=` is pinned like the paths: links already sent say it), `components/RegistrationInvites.tsx` on the event's page (the list, *New invite link*, Copy, QR code, Turn off, Delete for a link nobody came by) and `pages/RegisterPage.tsx` (the *You're invited* line, no promo box beside it, and what a used, ended or unknown link says). **A code can say how many tickets too (0296)**: `registration_promo_codes.tickets_covered`, null for every ticket as before (the editor's *Tickets covered*, with a warning on a 100% code that leaves it blank); `registration_promo_check()` tells the form the number and `orderTotals` works a code and an invitation out with the one sum. **The ticket does not print the code (0296)**: `registration_order_view` answers `promo_code` null always (the key stays — the page's schema asks for it) and `promo` true where one was used; the office's pages read the order's own row and still show it. **A personal invitation's ticket goes by email only (0297)**: for an order made by an address-locked invitation `registration_register()` answers `{ok, code: null, by_email: true}` — knowing the address is not having it — and the page (`RegisterAnswer.byEmail`) asks `registration-email` for `{kind:'resend'}`, which only ever writes to the address an order is under, and ends on *You're registered — check your email* instead of going to a ticket. The trap for bots still answers `{ok, code: null}` with no `by_email`. **Putting a registration back asks its invitation (0296)**: uses are live orders, so a cancelled one's use can be taken by somebody else — `registration_order_mark`'s restore and `registration_order_undo` both refuse, under a lock on the invitation's row, to bring one back onto a link with no use left. And on the event's page a link is offered for deleting only once the registrations have been read and none of any status names it (`ordersReady`): an empty list is "not known yet", not "nobody". 0297 was the kind of migration that waits for its release (`SCHEMA_WAITS`): the app before it read a missing code as nothing having happened |
| `registration_apply_promo()`, `registration_order_apply_promo()`, `registration_order_promo()`, `can_use_promo` (0298) | **A promo code put on a registration already made.** People meant to use a code registered without it, then again with it: two registrations, one a payment that never comes. One inner function (definer code only) prices a code against the registration's *own tickets at the prices they were registered at* — the same sum as `registration_register()`: the ticket types it is for, `tickets_covered`, the dearest first, the same rounding — writes discount, total and code, counts the use, and makes it a ticket when nothing is left. It takes only a live registration awaiting payment with no code, invitation or discount, on an event not cancelled; one with a payment recorded (reported, received, **waived**) is put back to awaiting first; a code that would take nothing off is refused, not spent. Asked again for the code a registration already carries it answers yes and changes nothing (a lost answer, a second press). **The sum is one function**, `registration_discount_on(prices, kind, value, covered)`, which `registration_register()` asks for a code and for an invitation and this asks too — the app's copy is `discountOn()`; a change to how a discount is worked out is made in those two places and nowhere else. Two ways in: `registration_order_apply_promo(id, code)` for the office (`registration_can(uid, 'approve')`, who may already waive), and `registration_order_promo(ticket code, promo)` for `anon`, from the ticket page — `registration_order_view` says `can_use_promo` so it is offered only where it would be taken. **Undo**: `registration_order_state()` lists `discount_pence`, `total_pence`, `promo_code`, `promo_code_id` now, the trigger calls the change `promo code`, and `registration_order_undo()` puts the price back and gives the code its use back; a memory from before 0298 lacks those keys: it is compared without them and those columns are left alone for it. The attendee's way in asks only for the ticket's code, so whoever holds a ticket's code and a valid promo code can put one on the other — which is what knowing a promo code has always meant. After the office applies one the attendee is emailed their ticket as it stands (`sendTicketAfterPromo`: `again` where whoever pressed holds `reg.email`, else the public `resend`). The app's half: `lib/promoLater.ts` (the two calls, `canTakePromo`, `usablePromos`, `promoWorth`), `discountOn()` in `lib/registrations.ts` — the one sum for registering and for afterwards — `components/ApplyPromoDialog.tsx` (the office picks from the event's usable codes, each with what the registration would come to; never types one) and `components/TicketPromoCode.tsx` ("Have a promo code?", folded, in the pay box). **With it**: `orderMoney()` tells `received` (money in), `waived` (let go, never added in — it was, and £30 waived read as £30 received) and `toCome` apart, for the event's tiles, the list page (`waived_pence`) and the export's summary; and `duplicateEmails()` / `sharesAnEmail()` tag live registrations under one address (*Same email as another*, a *What wants doing* count and the `duplicates` filter, which `orderMatches` needs handed the set). Cancelling a registration has only ever touched that one row |
| `registration_order_remove_promo()` (0299) | **A promo code taken off a registration again**, for when Undo's ten minutes have gone: a code put on the wrong registration, or used by somebody it was not meant for. The office's only (`registration_can(uid, 'approve')`, the right that puts one on); the ticket page has no such thing. It takes a live registration with a promo code, on an event not cancelled, and leaves it as if the code had never been used: no discount, the total back to `subtotal_pence`, `awaiting` (or `not_needed` where the tickets cost nothing anyway), and the code's `uses` one fewer. **Refused, in words the menu also gives** (`promoHeldBy()`): checked in — it would leave somebody through the door owing, which 0266 forbids — and a payment recorded (reported, received, waived), which was said about the discounted price; both are put right first, on purpose. An invitation's discount (0295) is not a promo code and is refused by name. A code deleted since still comes off (the order kept `promo_code`, the word; there is no row to give a use back to). Asked again with no code left it answers yes and changes nothing. **Undo** needed nothing new remembered (0298's state already holds price and code, and the trigger still calls it `promo code`), but its count ran one way only: `registration_order_undo()` now *uses the code again* when what it takes back is a code taken off, and refuses in words when the code has been deleted since or its last use has gone to somebody else — before, undoing over a deleted code failed on the foreign key; a code only *turned off* since is put back all the same (Undo restores what was). A code that took nothing off (free tickets only — registering still spends a use on it) comes off with no price or payment moved and nobody emailed; the menu and the question say so (`discount_pence > 0` is the branch). After the press the attendee is emailed their registration as it stands (`sendTicketAfterPromo`, the same as after putting one on: for an unpaid registration that is "Payment needed"), once Undo's ten seconds have passed; if that email did not go (refused, or held by the quiet ten minutes), whoever pressed is told in a toast (`mailAfterPromo` on the page, for a code put on too) rather than left believing the question's promise. The app's half: `removePromoFromOrder()`, `carriesPromo()`, `promoHeldBy()` in `lib/promoLater.ts`, and "Remove promo code" in the row's ⋯ menu on `RegistrationEventPage`, which asks first (`useConfirmAction`). |
| `registration_promo_uses()`, `registration_promo_has_use()`, triggers `registration_promo_codes_count`, `registration_orders_count_promo_made/_changed/_gone` (0300) | **A promo code's `uses` is its live registrations — never write it.** The column was kept by hand in six functions and drifted where one forgot a direction (the attendee's cancel gave the use back, the church's did not, and neither put-back took it again; each new way of moving a code had to remember both). Now it has an invitation's footing (0295) without losing the column the pages and every limit check read: `registration_promo_uses(id)` counts the **confirmed** orders with that `promo_code_id`; a **before insert or update** trigger on `registration_promo_codes` sets `uses` to it, so no function, no editor save and no hand can write another number; and three **statement** triggers on `registration_orders` (one an event, each with the rows it moved) write the codes involved again (`set uses = uses`), which counts them — once a code however many rows moved, in id order, and not at all for a statement that moved no code. So **a new function that puts a code on or takes one off just moves the order.** Before it does, it asks **`registration_promo_has_use(id)`** — the one place "has this code a use left" is decided, under a lock on the code's row (`registration_register()` and `registration_apply_promo()` still do it inline in their `for update` select). **The limit is also held in the trigger**: a statement that leaves a code over `max_uses` through a registration that has just taken a use is refused ("That promo code has no uses left."), because `registration_orders` has its own update policy and a later function could forget; a write that takes no new use is never held back by a limit lowered under it. **Lock order** (a deadlock otherwise, with somebody registering at the same moment): the invitation, then the code, then the event's ticket types — registering's order; "Put back" and Undo used to lock the ticket types first and were turned round. `promoUses.test.ts` fails a migration from 0300 on that sets `uses` to anything but itself, and holds that order. **What changed for people**: a registration the church cancels now gives its use back (as the attendee's cancel always did), and coming back takes it again — "Put back" (`registration_order_mark`) and Undo of a cancellation refuse, in the invite link's words, when the code's last use has gone to somebody else since. The numbers were counted once at the end of the migration; on production they already matched. |
| `registration_events` → `registration_event_dates`, `registration_ticket_types`, `registration_promo_codes`; `registration_orders` → `registration_order_tickets` (0244) | the **Registrations** page — events anybody signs up for from a link, no account needed. The public page `/register/<slug>` and the ticket `/ticket/<code>` (its QR code says that link) read and write through security-definer functions granted to `anon` — `registration_public_event`, `registration_promo_check`, `registration_register`, `registration_order_view`, `registration_order_payment`, `registration_order_cancel` — and `registration_orders` has no insert policy, so `registration_register` (a lock per ticket type, capacity per type or per date, a trap field, five orders per email) is the only way in. Who runs it is the Owner and whoever the grid gives `reg.manage` ("Run registrations"), never a level: `pageOpening` answers `/registrations` before the level check, so an Admin needs the cell. An order holds its tickets from the moment it is made; a paid one goes `awaiting` → `reported` (the attendee says they paid, by a link or a bank transfer with the code as reference) → `received` (marked by the church), or `waived`; no money passes through the app. A published event with `add_to_diary` has one `church_events` row per date, with a Register link, kept by `registration_sync_diary`. Running it (0245): `registration_order_mark(id, action)` — received, waived, awaiting, check_in, undo_check_in, cancel, restore (a restored order is checked against what is left) — for whoever may `reg.manage`; a ticket type selling out puts a `registration_sold_out` notification to everybody `registration_managers()` names (the Owner and the grid's `reg.manage`), which push-notify sends on; `app_settings.registration_retention_days` (90; null never) and the nightly `registration_anonymise()` blank name, email, phone, attendee names and notes on every order of an event that many days after its last date, and stamp `anonymised_at` — the order, its code and its sums stay until the event is deleted (Settings › Retention; export to Excel from the event's page first). The door (0246): Scan tickets on the event's page opens `components/TicketScanner` — the camera through `lib/qrCamera` (shared with the inventory's `QrScanner`), `codeFromScan` on what it reads, the order from the page's own list, Check in or Paid now + check in through `registration_order_mark` — or the code typed. The ticket by email (0247): `supabase/functions/registration-email` — `{kind:'confirm', code}` after registering and from the ticket page's "Email me this ticket", `{kind:'resend', slug, email}` from the public page's "Get your ticket again"; only ever to the address an order holds, ten minutes apart at most (`email_sent_at`; held only when *every* ticket the email would carry was emailed in that time — `quiet.ts`, which the app's tests run — so a ticket never yet sent is not kept back by another that just was, which matters most for a personal invitation's, 0297), the same quiet answer whether or not an address has a registration; through Resend from `REGISTRATION_FROM` with `RESEND_API_KEY`, links on `SITE_URL`. Reception (0247): the **Reception** page `/door` opens to the Owner, to `reg.manage` and to the narrower `reg.door` ("Work the door" in the grid; `registration_may_work(uid)` is either, and the five tables' read policies use it) — today's event comes up on its own (`doorEvents`/`todaysEvent` in `lib/registrations.ts`), then Scan (`components/TicketScanner`'s `ScannerPanel`, the same one the event's page wraps in a sheet), Find (anybody by name: check in, undo, Paid now) and Walk-in (`registration_walk_in(event, order)`: an order made at the door, `source = 'walk_in'`, `email` nullable now, paid or still owing, checked in, the same capacity lock as online). `registration_order_mark` lets `reg.door` do `check_in`, `undo_check_in` and `received` only, and stamps `received_at`/`received_by` on received and waived. Proof of an online payment: the ticket page is a *registration* until a paid order is paid (same code, same QR — reception scans it to take the money) and a *ticket* after; "Yes, I've paid" / "I've sent the transfer" asks for the receipt — a screenshot or PDF into the private `registration-proofs` bucket under the order's own code (anon may insert only where `registration_proof_allowed(name)`: a live, still-owing order on a published event; only `registration_may_work` reads it back) — or the payment reference, or both; `registration_order_payment(code, method, done, proof_path, reference)` refuses a done online payment with neither and marks it `reported` ("Receipt sent — being checked"). On the event's page the receipt opens from a signed link beside the order, *Mark as received* confirms it and sends `{kind:'paid', code}` ("your ticket is confirmed"), *Not received, ask again* puts it back to awaiting and sends `{kind:'unmatched', code}`; both kinds want a signed-in caller who may work, skip the quiet period, and the confirm email calls an unpaid order a registration. Who took the money and when is on the order and in the export (How, Received at, Received by, Receipt reference). The link tile has the event's QR code, downloadable as a PNG (`lib/qrPng.ts`) for a poster: it says the register link. The picture's focal point (0248): the page shows the picture 16:9, cropped to fit, so `image_focus_x`/`image_focus_y` (0–100, the middle by default) say which point stays in view — picked in the editor with `components/FocalPointPicker` (tap or drag the dot, or the two sliders, with the crop previewed), carried out by `registration_public_event` and `registration_order_view` as `image_focus`, and placed by `imagePosition()` (CSS object-position) on the public page and the ticket; in the editor the picker opens from a *Position the picture* button, so scrolling past never moves it. Online events (0249): `attendance` is `in_person`, `online` or `both`; an online one has `join_url` (https) and `join_details`, which `registration_public_event` never returns — `registration_order_view` hands them to a ticket as `join` only when the order is live and has nothing left to pay. An online event saves no place. A promo code's tickets are an explicit choice in the editor (every paid ticket, or only those ticked — `ticket_type_ids` empty still means every one). Cancelling and refunds (0250): an event is cancelled, not deleted — `registration_event_cancel(event, note)` sets `cancelled_at`/`cancel_note` and status `closed` for good (the `registration_events_guard` trigger refuses reopening), drops its diary rows, and marks every live order whose money is in (`registration_money_in`: received or reported) `refund_status = 'owed'`; cancelling a paid order (church or attendee) does the same. `registration_order_mark(id, 'refunded')` stamps `refund_at`/`refund_by` and deletes the order's `registration_refund_details` row — bank details sent through `registration_refund_request(code, details)` only when the money was paid at reception (`registration_refund_needs_details`); bank transfers and PayPal go back the way they came. `registration_orders_keep_unrefunded` refuses deleting an order whose money is in and not refunded, and only the Owner may delete an event (typed-name confirm in the ⋯ menu). An attendee cannot cancel a checked-in ticket. The `event_cancelled` email kind (signed-in `reg.manage` caller) tells every address on the event, with how each refund will come. Separate rights (0251): each part is its own grid cell — `reg.view` (View & export), `reg.edit` (Make & edit events), `reg.approve` (Approve payments), `reg.refund` (Refunds), `reg.cancel` (Cancel & delete), `reg.door` (Check people in), `reg.door_pay` (Take payments at the door), `reg.walk_in` (Register walk-ins); `reg.manage` stays all of it except deleting an event (the Owner's and `reg.cancel`'s). Every database check goes through `registration_can(uid, what)` (`office`, `door`, `work`, `edit`, `approve`, `take_payment`, `refund`, `cancel`, `delete`, `check_in`, `walk_in`); the pages read the same rule from `lib/registrationRights.ts` (`useRegistrationRights`) and show only what the person may press. The orders table is written directly only by `reg.manage`; notes go through `registration_order_note`. Any office right opens /registrations, any door right opens /door. Refund details as a choice (0253): `registration_refund_request` takes bank details from *any* order with a refund owed — required for cash (`registration_refund_needs_details`, still sent as `refund_details_wanted`), a choice for a bank transfer or PayPal (not back after 5–7 working days, or another account wanted); the office row embeds `refund_details(created_at)` (null without the Refunds right) and says when they came, and the refund sheet opens for every way of paying. The office pages say what wants doing: the list groups events (taking registrations, drafts, closed or past, cancelled — `groupEvents`) and counts receipts to check and refunds owed on each; the event's page has a *What wants doing* row that sets the orders filter (which has a `to_check` segment, each segment counted), and a row whose order needs a decision carries it as a button (`nextSteps`: Mark as received / Not received on a receipt, Mark as refunded / Where to send it on a refund) beside the ⋯ menu. The audit (0254): the link cannot change once published (the editor locks the field; `registration_events_guard` refuses it); no money is taken on a cancelled order (`registration_order_mark` refuses received/waived until it is put back); a check-in is a day's — `checkedInToday()` is what the scanner, Find and the "here" count go by, so on the second day of a two-day event the same ticket is checked in again; `saveRegistrationEvent` refuses, before writing anything, to remove a ticket type or a date that has registrations on it (the deferred foreign keys from 0246 refuse too, but late and in their own words); and `orderTotals` rounds a percentage as the database does. A deleted event leaves the diary (0255): `registration_event_dates_take_diary_row` (after delete) drops a date's `church_events` row with it, so deleting an event or removing a date in the editor leaves no diary entry pointing at a page that is gone. Verifying a payment (0267): `reg.verify` ("Verify payments") is its own right — `reg.manage` does not give it; a Pastor's and the Owner's out of the box, because the Pastor is who sees the bank and PayPal — and `registration_order_verify(order, verified)` stamps or clears `payment_verified_at`/`payment_verified_by`, shown as the *Verified payment* tag on the event's page, at Reception and in the export. It does not mark the order received: the office still does. A payment sent back to awaiting (or waived) loses it (`registration_orders_unverify`). `reg.door_view` ("See Reception, read only") opens /door with the list and counts and nothing to press; a Pastor has it and `reg.view` out of the box, so both pages open to them read-only |

Other things that are true and not guessable:

- **A "finished" service is computed, never stored.** It is finished when
  its last session's end time has passed (`lib/useFinishedServices.ts`,
  `lib/serviceProgress.ts`). Nothing sets a flag. After a grace period
  (`app_settings.edit_grace_minutes`) the database itself refuses edits.
  The one exception is the **"After the service" half of a checklist**,
  which has its own window around the end: it opens
  `app_settings.after_service_checklist_opens_minutes` before it (default
  20, 0147) and closes `after_service_checklist_minutes` after it (default
  120, 0115), both in `checklist_item_writable`, Admins included. **While
  `after_service_checklist_until_approved` is on (0452, the default; the
  Owner, 28 December 2026: "It can be closed separately after 3rd set of
  verification or approval") the minutes are only for a list with nothing
  to sign off: each person's list stays open until every line that counts
  is `coordinator_verified`** (`after_list_waits()` in the database,
  `lib/afterList.ts` in the app: change them together), an approved line
  can still be taken back, and Checklists lists past services for it. A
  service with no end time keeps it shut until End service is pressed.
  The page keeps such a service out of Finished until that closes.
  A list has a third part between the two, **"During the service"**
  (`phase = 'during'`, 0260): it opens when the service starts (its
  first session's start; with no times, with the before half) and closes
  with the before half. An assignment carries each part by its own flag —
  `include_pre`, `include_during`, `include_post`, never all off — and
  SQL asks `assignment_carries_part()`, the app `carriesPhase()` /
  `lib/checklistParts.ts`.
- **A checklist item climbs a fixed chain**, and the order never changes:
  `pending` → `member_complete` → `head_verified` → `coordinator_verified`
  (the `checklist_item_status` enum, mirrored 1:1 by the `status-*` colour
  tokens). A new stage means a new token, never a reused accent.
- **An optional checklist line counts only once it is taken on** (0259,
  `department_role_checklist_items.optional`). Untaken (pending) it is
  out of every percentage, of `awaiting_checklist`'s reminders and of
  Check all; from the assignee's tick it is an ordinary item. Anything
  that counts a role's list asks `countsTowardReadiness()`
  (`lib/readiness.ts`) rather than counting rows.
- **Head and Assisting Head are identical in every rule.** Do not write a
  policy that distinguishes them.
- **The Team Coordinator is a rota role, not a rank.** Whoever holds it for
  a service can sign that service's checklists off, and only then.
- **Who opens which page is the church's choice, within limits the
  database can honour** (0123, `docs/configuration.md`). Each page in
  `lib/pageAccess.ts` `PAGE_RULES` has a default and the levels it may be
  set to — `everyone`, `team`, `leads` (Heads), `admins`. Since 0215 a
  page with a choice is a grid row, `page.<key>` (hyphens become
  underscores), and its level is two cells — a Church Member's and a Team
  Member's (`lib/pageCells.ts` turns one into the other; Admins and Heads
  fixed yes, a Coordinator fixed no). `app_settings.page_access`, which
  held the levels until then, is dropped (0217); `usePageLevels()` gives
  every page's level from the grid. A grant of `page.<key>` opens that page to one person or a
  team, whatever its level. Admins always may. Out of the box a Church
  Member sees the church's shape, not its teams' working: Dashboard,
  Service Planner, Events, Set Lists, Giving, Church Updates, Polls (the
  ones addressed to them) and Teams (to ask to join one). Gated routes sit
  behind `PageGate`; the menu, search and gate all ask `usePageAccess()`.
  The tables follow too: their select policies call `can_open_page(uid,
  page)`, which asks `may(uid, 'page.<key>')` for a page with a choice
  (the rota's only widen — Availability and Checklists read the same
  rows). `PAGE_RULES` and the `page.*` cells must agree —
  `pageCells.test.ts` and `permissionCatalog.test.ts` check — and its
  defaults `page_level()`'s, which `pageAccess.test.ts` reads. A new team-only
  table that reads `auth.uid() is not null` leaks to Church Members — give
  it `can_open_page` or `is_on_a_team`.
- **Rota tags are labels, never exemptions.** A tagged assignment is
  still that person's one role at the service.
- **No payment passes through the app.** Giving links open the provider's
  page; links must be `https://` in the database as well as the form.
- **"View as" is a preview of the screens, not of the data.** (On screen it is one line in the account menu, **"Preview as"**, just above the tour, which unfolds to the names: the Owner asked, November 2026, for the block of buttons to be folded away. The code and these rules still call it View as.) An Admin can
  preview the app from the account menu as every other standing there is:
  a Church Member; a Team Member, Team Coordinator, Assisting Head or
  Team Head of a team they pick; Overwatch; a Pastor — and the Owner as
  an Admin as well (`ViewAs` and `viewAs` in `AuthContext`, the words in
  `lib/viewAs.ts`, the chips in `AccountMenu`). It narrows `isAdmin`,
  `isSuperAdmin`, `roles`, `can()` and `useMyTeams`, but every query
  still runs with the Admin's own access. Never treat it as a permission
  test — dry-run a policy instead.
  Which teams a person is on comes from `useOwnMemberships` (or
  `useMyTeams`), never a page's own `department_members` query by the
  signed-in id: that one ignores the preview, and is how a Church Member
  preview showed the Admin's own teams' "3 still to answer".
- **Every rule change updates the previews too — always** (the Owner's
  standing instruction, November 2026). Whatever decides who sees or does
  something on screen reads it the way a preview narrows it: `can()`, the
  narrowed `isAdmin`/`seesAllTeams`/`roles`, `useMyTeams`/
  `useOwnMemberships` — never the real Admin flag, `isSuperAdmin` for
  something that is not the Owner's alone, or a query by the signed-in id.
  Because previews run on the Admin's own data, a screen that hides
  something from a role must hide it in the drawing too, not only rely on
  the database refusing it. Check each previewed role in `/verify` before
  the pull request, and say in it which previews were checked.
  **A new standing gets a preview in the change that makes it** — a
  member of the `ViewAs` union, its narrowing in `AuthContext`, its words
  in `viewAsLabel`, its chip in `AccountMenu`, and its name in the tour's
  View as step, which `lib/tour.test.ts` holds to the union: a preview
  the tour does not name does not compile. A standing that is really a
  team's (Service Flow's signer is that team's Team Coordinator) is
  previewed as that team's, and needs none of its own.
- **Whether a service is over is one rule** — `useFinishedServices` (and
  `serviceStanding` with `ended_at`): the planned end of its last session,
  or End service if pressed earlier. Never re-derive it from sessions alone
  on a page; that is how pages disagreed with the planner. **A service
  somebody is holding open is not over** (0294): a session that runs is
  marked "Not started" (`held_at`), or the service is marked "Not ended"
  (`end_held_at`) — for six hours past the planned end and no longer
  (`HOLD_BELIEVED_MS`, `heldOpen`), so a forgotten hold does not keep a
  Sunday open. So anything that asks the rule must hand it the sessions'
  `held_at` and `skipped_at` and the service's `end_held_at`, not only
  starts and lengths. The database's edit lock (`service_has_finished()`)
  goes by the same rule and the same six hours; `service_ended_at()`, which
  the checklist, issue and debrief windows read, still does not.
- **What clears, and when, is said on the page** by `<Lifespan page=…>`,
  worded once in `lib/lifespan.ts` from App settings. A new clock (a cron
  job, a lock, a retention period) needs its sentence there too.
- **Every page that lists services uses the same four sections** —
  Today's services (only services dated today, only on the day), Next
  service (the whole nearest service day after today), Upcoming services
  and Finished services (both folded until opened) — from
  `lib/serviceSections` and `components/ServiceSections`. A service moves
  to Finished when it is done *on that page* (most pages: when it ends;
  Issues: when entry closes; Debriefs: when the team's window closes).
  Finished arrives open while something in it can still be written to (a
  checklist's after-half, last night's debrief). Don't build a page's own
  grouping.
- **A day with several services is one date heading** (`DayHeading`,
  `serviceDays`), services in start-time order (`inStartOrder`); a
  Finished list is newest day first but each day still in running order.
- **Before pushing a change that touches several pages**, run the
  whole-app sweep: `frontend/.claude/skills/verify/sweep.mjs`. It fails
  on a page whose answer did not parse as well as on a crash: until
  November 2026 it did not, and Prayer, App Health, Volunteers and a
  service's running order passed it with half of each page replaced by
  "not in the shape the app expects" — the fixtures lacked fields, and
  three of the pages were not on its list at all.
  **It looks at each page too, as a touch screen** (`defects.mjs`, from
  28 November 2026): a switch knob off its track, text cut off or over
  other text, a circle drawn as an oval. Until then it ran with a mouse,
  so the rules that size things for a finger never applied, and the
  Owner found on a phone a switch on every settings page with its knob
  6.5px above its track. Sweep at 360 and 412 (dark and light), 768 and
  1280 before a change to how anything is drawn; it covers every page,
  every Settings room and every section of Page by Page.
- **Never give `tap` or `tap-square` to a control drawn at a fixed size
  below 44px** (`h-8 w-8`, a swatch). On a touch screen they hold it 44
  tall, which stretches the drawing: a 32px circle becomes an oval. A
  button or link reaches 44 there anyway, with an unseen square
  (`index.css`). `lib/touchFloor.test.ts` fails on one. And anything
  drawn inside a label round a tick box is placed from its middle, not
  its top: that label is 44 tall on a phone.
- **Pages show a window of days, not "the next N services"**
  (`app_settings.rota_window_days`, `lib/rotaWindow.ts`).

## 4. Where things are

```
frontend/src/
  components/Surface.tsx     the design system's primitives — start here
  components/Select.tsx      the app's dropdown (never use a native <select>).
                             Give it `search` when the list is long — everybody,
                             every right somebody could be given: a phone has
                             no keyboard to type-to-find with, so a long list
                             there is a long scroll. Not on a short list, where
                             the box only raises the keyboard
  components/DateTimeFields  DateField / TimeField / DateTimeField — never
                             <input type="date|time|datetime-local">; tests
                             pick through them with test/pickers.ts.
                             DateTimeField measures itself against its
                             parent (a container query), so it has no
                             width of its own: give it a grid cell or a
                             full row, never a flex item that shrinks to
                             its label (the poll form showed two icons
                             and no date, 10 December 2026). It keeps a
                             15rem floor for where that is missed
  lib/toast.ts,              a short line that says something happened and goes
  components/Toaster.tsx     (`showToast`). Drawn on the body, beside the
                             sheets: `#root` is a layer of its own, so
                             inside it every sheet covered them, whatever
                             the z-index. Each says how long it has: a ring
                             that empties, the seconds left inside it. It is
                             slid off to either side, or its ring is pressed,
                             to send it away; its clock stands still while a
                             finger is on it or the mouse over it (the Owner,
                             12 December 2026). The count is `aria-hidden`:
                             inside `role="status"` it would be read out
                             every second. Never give the ring `tap-square`
  components/FileButton.tsx  choosing a file (the input itself stays hidden)
                             Checkboxes, radios and number boxes are drawn
                             by index.css — keep them real <input>s, no
                             accent-* or custom spinners needed
  components/AppShell.tsx    header, dock, routes' wash colour, alert banner
  lib/queries.ts             shared Supabase reads
  lib/permissionMatrix.ts    the Access & Privileges table: rows with a `key`
                             are the church's grid, the rest hand-maintained
  lib/permissions.ts         the grid's catalog (mirrors `permission_catalog`)
                             and decide(), which mirrors SQL's may()
  lib/usePermissions.ts      can(cap, { departmentId, coordinating, ownerId })
  lib/availabilityHistory.ts the log behind each availability answer (0145):
                             written by a trigger only, read per `avail.history`
  lib/pageAccess.ts          who may open each page (PAGE_RULES), mirrored in SQL
  lib/pageOpening.ts         whether a page opens to somebody, and why: the
                             menu's answer (usePageAccess) and By person's
  lib/personAccess.ts        one person's answers, with the profile behind
                             each — Access & Privileges › By person. It asks
                             grantedBy() and pageOpening(), never its own copy
  lib/tour.ts                the tour: chapters by standing (one, `events`, by a
                             right), as data; what is due. Kept current (§5)
  lib/viewAs.ts              an Admin's preview, in words: who it is of
  lib/onboarding.ts          what the account remembers of it (0153): seen, sent
  lib/gettingSetUp.ts        who has set up what (0276): the table's ticks, asking
                             somebody to finish, whether their card is due
  components/Tour.tsx        the engine: walks the pages, points at `data-tour`
                             anchors, Next / Back / Skip; starts itself when due.
                             The card is never taller than the screen: its
                             words scroll and its buttons stay under them
                             (11 December 2026: a long step ran off a phone,
                             took Next and Skip with it, and with nothing
                             underneath for pressing nobody could get out).
                             The sweep's `TOUR=1` walks every step and
                             measures it; run it when a step grows
  lib/display.ts             the screens' preferences, each falling back on its own
  lib/myCallTimes.ts         a person's own call time for the Dashboard's card
                             (components/MyCallTimes): one day only — today's,
                             or the next service day's, never the ones after —
                             and when it leaves. The church tunes it in
                             `display.callTimes` (show, days, stayMinutes, who,
                             countdown). Every team's are on the Team Rota
  lib/useChipReorder.ts      dragging chips into order (the names on a session,
                             components/LeadPicker): the wrapping cousin of
                             lib/useDragReorder — a grip, pointer events, the
                             arrow keys, nothing written until let go. Where
                             the one in hand belongs is lib/chipOrder's, which
                             needs no browser. Use useDragReorder for rows and
                             this for anything that wraps
  lib/authLinks.ts           where the link in an account's email lands:
                             `confirmationLanding()` is this site's /login,
                             named by sign-up and by "Send it again" every
                             time, so no setting outside the code decides
                             it. The project's "Site URL" had been saved as
                             `https://…/**` (an allow-list pattern in the
                             wrong box) and a confirmation link then opened
                             "Page not found"; the setting was put right in
                             November 2026 and **must stay a plain address**.
                             `linkProblem(hash)` is what LoginPage says when
                             a link arrives expired. A reset link and an
                             invitation name /reset-password themselves
                             (ForgotPasswordPage; the `invite` function's
                             SITE_URL secret)
  lib/sessionNote.ts         a session's note (`service_sessions.note`, 0316):
                             `noteOf` (what a session carries, or null),
                             `tidyNote` (what was typed as it is kept: one
                             line, 500 at most, null when nothing is left —
                             which takes it off). Everywhere a session is
                             drawn reads the note through `noteOf`
  lib/emailAddress.ts        whether what was typed can be an email address:
                             `emailProblem` (why not, and the address they
                             meant), `isEmailAddress`, `emailMeant`. One @, a
                             name, a domain, and an ending that exists —
                             lib/domainEndings.ts, IANA's own list, which is
                             why "…@gmail.con" is refused for a reason. **It
                             is asked of an account's address and of no
                             other**: signing up and a reset link refuse on
                             it; signing in says it and still tries.
                             Registering for an event, a walk-in, an
                             invitation, a corrected address and the message
                             to the organisers do **not** ask it (see below:
                             they did for an hour, and the Owner had it
                             taken off). Signing up also takes
                             the address twice and then asks
                             (components/ConfirmEmailDialog), as registering
                             for an event does: nothing is made until Yes.
                             Between Sign up and that question it asks
                             whether the address's domain takes mail at all
                             (lib/mailDomain.ts → /api/mail-domain): **only a
                             definite no stops anybody** — no signal, a slow
                             answer or a host with no such function is "not
                             known" and signing up carries on. An account
                             whose link is still unpressed after seven days
                             is removed by the database (0317,
                             `delete_unconfirmed_accounts()`, daily):
                             never an invited one, never one that has been
                             given anything — every foreign key that points
                             at a person is asked, bar the tables everybody
                             is in (the profile, notifications, the tour,
                             the location prompt), so **a new table keeps
                             accounts until it is named there**. The app
                             says the seven days where it says the link was
                             sent (lib/unconfirmedAccounts.ts, held to the
                             migration by a test). **Both are for accounts
                             only. Registration and Reception are left
                             alone** — the Owner, 21 November 2026: "If it's
                             for registration keep their details. Don't
                             touch registration and reception for email
                             issues." So no domain check on the register
                             form, a walk-in, an invitation or a corrected
                             address, and nothing ever removes a
                             registration for its address. (A registration
                             belongs to no account: `registration_orders`
                             points at people only as the staff who handled
                             it, so removing an unconfirmed account cannot
                             reach one.) Asked whether the ending check
                             (".con") should come off those forms too, the
                             Owner said yes, and it did: they take whatever
                             is shaped like an address (`looksLikeEmail`,
                             lib/emailDelivery: something, an @, something,
                             a dot, something), typed twice and read back
                             where they always were, and a slip that looks
                             like a well-known domain is still only asked
                             about (`suggestEmail`). So "…@gmail.con" goes
                             through on a registration again, its email
                             fails, and the office puts it right from the
                             red mark, as before. **Do not put an address
                             check back on registration or Reception
                             without being asked.** A slip that could be a real address
                             (gmial.com) is questioned, not refused
                             (`suggestEmail`). To take a newer list of endings,
                             see the top of domainEndings.ts
  lib/checkInDays.ts         which church days a registration was checked in
                             on (`registration_check_ins`, 0314), a day's name
                             (the event's own label, "Day 1", when it has one)
                             and the count for each day: the event's page, its
                             table and its export read these. Reception does
                             not — it still asks only about today
  lib/notificationLink.ts    every notification type: its label and its link
  lib/sessionGlimpse.ts      a running service at a glance, for its Dashboard
                             card: the session that is on, who is taking it,
                             its time left or its overrun, and what is next —
                             lib/serviceClock with the names read off, so the
                             Dashboard, the planner and Countdown agree.
                             components/SessionGlimpse.tsx draws it (its own
                             second hand). The same card carries the
                             Checklists page's TeamReadinessPanel (`embedded`,
                             and `progress`: each team's checklist as a bar
                             and a percentage from lib/readiness)
  lib/registrations.ts       registration events (0244): the creator's draft,
                             the owner's reads, the public page's RPCs, and
                             the door's (0247): walk-ins, proofs, today's event
  pages/DoorPage.tsx         Reception (0247): scan, find, walk-in, for whoever
                             works the door
  lib/qrPng.ts               a QR code as a PNG to download (the event's link)
  lib/promoLater.ts          a promo code put on a registration already made
                             (0298): the office's call and the attendee's,
                             which registrations and codes are offered, and
                             what a code would come to; and taken off again
                             (0299): the call, which registrations carry one,
                             and what must be put right first
  lib/registrationInvites.ts invite links to a registration event (0295): what the
                             link a page was opened with is worth, in words; the
                             office's list and the form that makes one; uses
                             counted from the orders. The list on the event's
                             page is components/RegistrationInvites.tsx
  lib/registrationSteps.ts   where a registration has got to — Register, Pay,
                             Receipt, Ticket — for the progress bar (`Steps`
                             in components/Surface) on the ticket page and
                             the register form; the pay box's numbers are
                             the bar's, so the page counts steps once
frontend/api/                Vercel functions. register-preview.js answers
                             /register/<slug> to link-preview robots only
                             (vercel.json routes by user agent): title, a line
                             and the event's picture as og:/twitter: tags, read
                             through registration_public_event. Plain JS, no
                             build step; a person always gets the app.
                             health.js answers /api/health: 200 when the
                             database's public API said yes to health()
                             (0284), 503 when it did not — what the uptime
                             workflow and any outside monitor ask — and
                             which migration the database has reached
                             (0285), which CI reads before a release.
                             ledger.js answers /api/ledger: the database's
                             record of its migrations, for the weekly check.
                             mail-domain.js answers /api/mail-domain?domain=…:
                             whether anything can receive email at a domain
                             (_mailDomain.js) — its mail servers, or failing
                             those its own address, asked of the DNS from
                             the function itself. `accepts` is true, false,
                             or null for "could not ask"; only a definite
                             answer is cached. **Only ever given a domain,
                             never an address.** Asked by sign-up through
                             src/lib/mailDomain.ts.
                             manifest.js answers /manifest.webmanifest and
                             app-icon.js answers /app-icon/<set>/<file>.png:
                             the installed app's icon is the App Logo (see
                             "The installed icon" in §8). Vercel makes a
                             function of every file here that does not
                             start with `_`, tests included: helpers and
                             tests are `_name.js`
  lib/appIcon.ts             the icon set made from the App Logo: the
                             arithmetic, the canvas, the bucket; and
                             lib/useAppIconSync.ts, which keeps it current
                             from the app shell for whoever may change the logo
  lib/installedIdentity.ts   a new logo or name on a device that already has
                             the app: what the device remembers being told
                             (localStorage `rim.installed-identity`), when to
                             speak, and the words for each kind of device.
                             components/AppIdentityNotice.tsx says it, in the
                             app shell; main.tsx's noteAtStart() tells a copy
                             just installed from one already in use
  components/PublicShell.tsx the frame round a page opened from a link, signed
                             in or not — no menus, the church's name and mark
  lib/pwa.ts                 install, offline, and the update notice
                             (components/UpdateNotice.tsx: a line at the top
                             with Reload and Later — a notice, never a dialog:
                             the Owner asked that a new version interrupt
                             nobody; Later brings it back when the app next
                             comes to the front)
  lib/standing.ts            whether the app is open to this person right now
                             (0278, 0279): my_standing(), and recognising
                             the hook's app_closed and account_blocked among
                             other refusals; lib/useStanding.ts asks,
                             pages/ClosedPage.tsx is what a closed app shows
                             and pages/BlockedPage.tsx what a blocked
                             account meets
  lib/showMore.ts            a long list a screen at a time: the first whole
                             days of a list grouped by day, and how many are
                             left. components/ShowMore.tsx is its foot (Show
                             more, Show fewer, a status line). The Events
                             page's two lists; nothing more is fetched by
                             asking — it is the drawing that is saved
  lib/stickyHead.ts          the classes that keep a table's column headings
                             in sight, and when a table scrolls with the
                             page and when in a box of its own
                             (`TableScroll`, Surface.tsx)
  lib/rolePermanents.ts      permanent people on a team's role (0282): the
                             reading, the two calls and the words; the
                             panel is components/RolePermanents.tsx, inside
                             DepartmentRolesCard. What happens to the rota
                             is set_role_permanent()'s
  lib/emailDelivery.ts       what became of a registration's email (0283):
                             the status as a word, a tone and a sentence
                             (deliveryOf), which registrations want doing,
                             a provider's name spelt nearly right
                             (suggestEmail), and how long an open ticket
                             page keeps asking (watchesEmail). The statuses
                             are the database's; a test holds the two to
                             one list
  lib/registrationUndo.ts    Undo on the registration pages (0281): the offer
                             in a toast, the email held back until it has
                             passed, and what this browser did lately for the
                             row's own Undo. What is put back, and who may,
                             is registration_order_undo()'s
  lib/pageErrors.ts          what went wrong with a page, as the three things
                             a person can do something about: not-found,
                             stale (its code would not download) and broken
                             (it threw). components/ErrorScreen.tsx draws
                             each, with the way back to the Dashboard;
                             pages/RouteErrorPage.tsx is the router's
                             errorElement (on the root route),
                             pages/NotFoundPage.tsx the `*` route, and
                             components/ErrorBoundary.tsx the net above the
                             router. components/QueryState.tsx is every
                             read's loading / failed / empty, and a detail
                             page's "not found" (`missing`)
  lib/shareLink.ts           handing a link over: the share sheet on a phone,
                             the clipboard at a desk, `failed` when neither;
                             and where a poll's link points (pollLink)
  lib/useCopied.ts           every copy button: "Copied" once it was, "Not
                             copied" when the browser refused (copyText for a
                             toast). Never call navigator.clipboard and say
                             "Copied" on the next line
  lib/readerLocale.ts        the reader's locale (READER_LOCALE), for every
                             date and time in the reader's own form
  lib/saveOnce.ts            under every request: a create sent twice is
                             carried out once (0286) — ids for the rows the
                             app inserts, a key for the functions that
                             create, both reused only when no answer came.
                             Its two table lists are held to the migrations
                             by its test
  lib/signedInFetch.ts       under every request: while the sign-in cannot be
                             renewed nothing is asked for as a stranger; the
                             request waits for another try, or fails as one
                             with no answer. Its test runs the real library
  lib/unsaved.ts             what on this page is changed and not saved.
                             SaveBar says it by itself, so a Settings room
                             asks before it is left; a draft with no Save bar
                             in sight calls useUnsaved()
  lib/networkFailure.ts      a request that got no answer: how it is known
                             (each browser's own words) and the one
                             sentence everybody is shown for it
  lib/schemaNeeds.ts         the migration this build needs (SCHEMA_NEEDS) — a
                             new migration moves it; lib/databaseVersion.ts
                             asks the database which it has reached, and
                             components/DatabaseGate.tsx shows
                             pages/UpdatingPage.tsx while it is behind (0285)
  lib/clientErrors.ts        telling the church something broke on a device
                             (0284): which failures are news, what is said
                             of one, what never leaves the device, and the
                             listeners for what nothing else catches. It
                             never throws. lib/appHealth.ts is the reading
                             back, for Settings › App Health
                             (components/AppHealthCard.tsx)
  lib/serviceClock.ts        the running order's countdown: what it counts to
                             now. The planner's rail and the Countdown page
                             (/countdown, 0261) both read it — never a copy
                             /countdown opens by its own cell, countdown.view
                             (0264) — every role a choice, teams and people by
                             grant — never by a level, like Reception
  lib/combinedClock.ts       the Countdown page's own step on top of it:
                             sessions one after another taken by the same
                             people count as one, to whatever comes after
                             them. Nothing else reads it
  auth/AuthContext.tsx       useAuth(): isAdmin, isSuperAdmin, ownerId,
                             isDepartmentHead(), ledDepartmentIds,
                             viewAs / setViewAs (an Admin's preview)
  test/select.ts             helper for driving the custom Select in tests
  public/sw.js               service worker (hand-written, not generated)
supabase/migrations/         numbered, immutable once shipped
supabase/functions/          edge functions (push-notify, invite, clock-in-address,
                             registration-email, and registration-email-status
                             — Resend's webhook, the only one with verify_jwt
                             off; its news.ts is run by the app's tests, and
                             so is push-notify's batch.ts)
build/swBuildId.ts           stamps the commit into sw.js at build time
scripts/migration-ledger.mjs the migrations as the database's ledger knows
                             them (0285): `line <file>` prints the last line
                             a new migration ends with, `check <json>` holds
                             a ledger read from a database against the files
.github/workflows/           ci.yml (§2), auto-merge.yml (develop into main
                             on green, and nothing else into main),
                             dependency-audit.yml (weekly, opens an issue),
                             uptime.yml (asks the site and /api/health on a
                             timer, opens an issue when either stops),
                             database-drift.yml (weekly: production's ledger
                             against the migrations on main) — **none of
                             the three has yet run on its timer, only when
                             started by hand: §8**;
                             .github/dependabot.yml proposes updates into
                             develop; .github/actions/tell-owner is how a
                             workflow tells the Owner (one issue a problem)
DESIGN.md                    the design system's rules — read before UI work
docs/configuration.md        every setting: what it is, where it lives, what enforces it
docs/registrations.md        how Registrations work end to end, with a flow diagram;
                             docs/registrations-overview.html is the same as a page —
                             change both together
```

Routes live in `src/App.tsx`. Settings is a parent route: `/settings` is
the hall (every room, grouped), and each room is its own child route —
`profile`, `appearance`, `pages`, `timings`, `retention`, `display`, `rota`,
`giving`, `menu`, `access`, `alerts`, `logo`, `data`. The rooms, their groups, glyphs and who may open
them are one list, `lib/settingsSections.ts`; the hall, the sidebar and
the redirect for a room you have no key to all read it. The old
`/settings/church` (and its `#rota`, `#giving`, `#menu` anchors) redirects
to the room each became.

Environment: copy `frontend/.env.example`. Without `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` the app cannot boot. Standing a whole instance up
from nothing — including making an account both Admin and Owner, which
are separate and neither is automatic — is [SETUP.md](./SETUP.md).

---

## 5. Frontend rules

- **Compose the primitives; choose nothing yourself.** `Tile`, `Panel`,
  `Row`, `Pill`, `ActionButton`, `Field`, `Overlay`, `PageHeader` from
  `Surface.tsx`. If you are typing a hex code, a `border`, or a shadow, the
  answer already has a name in `DESIGN.md`. Something missing? **Add it to
  `Surface.tsx`**, do not inline it.
- **Never use a native `<select>`.** It draws the operating system's menu,
  which the app cannot style — on a dark card it arrives as a white Windows
  list. Use `Select.tsx`.
- **Every button is a pill, and one primary per screen.**
- **A table's column headings stay in sight** (`lib/stickyHead.ts`). A
  heading can only stay put inside the box that scrolls, so a table is one
  of two things. Never wider than its place on the page (the inventory, a
  team's members): no `overflow` between it and the page, `HEAD_ON_PAGE`
  on each `<th>`, and the headings stop under the app's top strip. Might
  scroll sideways (a grid of roles on a phone): `<TableScroll>` around it
  and `HEAD_IN_BOX` on each `<th>` — it scrolls inside itself both ways.
  Either way each `<th>` carries the colour of what the table stands on
  (`ON_CARD`, `ON_RAISED`), or the rows show through it.
  `stickyHead.test.tsx` fails on a table with neither.
- **The tour is kept up to date — always** (the Owner's standing
  instruction, November 2026). A step in `lib/tour.ts` is a sentence
  about what is on the screen now, so a change to what a page does, what
  a button is called or who a page is for changes its step **in the same
  commit**, the way this file is kept. Three things cannot be forgotten,
  because `lib/tour.test.ts` fails on them: a page in `PAGE_RULES` with
  no step, a room of Settings with neither a step nor a line in the
  test's `ROOMS_LEFT_OUT` (with the reason there), and a preview in View
  as that its step does not name. **And it is kept short — always** (the Owner,
  11 December 2026: "these update messages should never be so long. Add
  it to the rule. Because it's too much"). Keeping it up to date had
  been done by adding a sentence for each feature, and six steps had
  passed 350 words (Expense Claims 700): a wall of text over the page
  somebody opened the app to use. So: **a step is 60 words at most**
  (`TOUR_STEP_WORDS`; `lib/tour.test.ts` fails on a longer one), and it
  says what the page is for and the one or two things to press. Keeping
  a step up to date means **rewriting its sentences, not adding one**:
  when a new thing has to be said, something else comes out. The detail
  belongs on the page itself. The same holds for what's-new notes
  (`lib/releases.ts`): from that day a note is a title, a lead of 20
  words and **three points of 25 words at most** (`RELEASE_LIMITS`;
  `lib/releases.test.ts`). A change too big for that is two notes, or
  needs no note. Never raise either number to fit the words.
  The rest is reading: before the pull
  request, read the steps on every page the change touched and ask
  whether each is still true. Two things about who is shown a change. A
  step added to a chapter is met by new accounts and by everybody the
  tour is next sent to (Settings › Onboarding), not by people who have
  seen that chapter — so something everybody must hear is a release
  (`lib/releases.ts`), not only a step. And a **new chapter starts by
  itself, once, for everybody who has a step in it**: right for a new
  part of the app, wrong for a reshuffle, and a chapter's key is what
  the account remembers, so it is never renamed.
- **A standing is called what `lib/roleNames.ts` calls it** — Team Head
  (never "Department Head"), Assisting Head, Team Coordinator, Team
  Member, Church Member. Read `ROLE_NAME` / `ROLE_SHORT`; do not type the
  words. `roleNames.test.ts` fails on "Department Head" anywhere in `src/`.
- **A form's button is never greyed out for something missing.** A
  button that does nothing and does not say why is what leaves people
  stuck — the faint "Still needed" line under the register page's button
  was that. Pressed with something wrong, the form says what: every
  problem by name in a red box by the button (`role="alert"`, each line a
  button that goes to its field), the field ringed (`field-error`,
  `aria-invalid`, `aria-describedby`) with the reason under it, and the
  page taken to the first. Nothing is called wrong before they have tried
  (`tried`), except a slip being made now — two email addresses that
  differ, once the second box is left. The reason sits **outside** the
  field's `<label>`: `Field` is a label, and words inside it become part of
  the field's name. `pages/JoiningPage.tsx` and `pages/RegisterPage.tsx`
  are the two to copy, and
  `lib/usePutRight.ts` with `components/PutRight.tsx` does all of it from a
  list of what is wrong (`pages/SignupPage.tsx`, the poll forms). A form
  that empties itself or can be shut calls its `clear()`, so it does not
  open red; why the server refused goes by the button too (`Refused`),
  never at the top of the page or behind the sheet. `test/putRight.ts`
  reads the list in a test. Grey a button out only for what pressing cannot
  mend: a save in flight, registration closed, sold out. A `Select` and a
  `SegmentedControl` are given `aria-invalid` and `aria-describedby` as an
  input is, so the reason is read out too (a `Select` rings itself; the
  box round a `SegmentedControl` wears the ring). List the problems in the
  order they stand on the page: the first is where the form goes. `HEAR=`
  in the sweep prints what a screen reader is told.
- **A save made with no signal is held, and says so** (the Owner, 24
  December 2026). TanStack Query pauses it and sends it when the signal is
  back, for as long as the app stays open. `lib/heldSaves.ts` watches every
  save there is and says it in a toast, both times; the offline notice
  counts what is held. A page does nothing for this. **What would be wrong
  late sets `networkMode: 'always'`** and is refused at once instead: an
  alert, a church update, a poll. Give that to anything new that tells
  people about now.
- **A box a form will not go without wears a red \*** (the Owner, 22
  December 2026: "mark \* for all required fields so that the user knows
  it's required ... any pages that has such required fields"). `required` on
  `Field`, `FieldGroup`, `Eyebrow`, `AuthLabel` or `PhoneField`; the
  `required-mark` class on a label written by hand. It only marks: the
  form's own rule still does the stopping, so change the two together, and
  where the rule depends on another answer so does the mark
  (`required={discounted}`). Mark a date that is filled in for them if it
  cannot be emptied; not a choice that always holds an answer, and not one
  of two where either will do (say that in words). The \* is drawn by CSS,
  never typed into a label. `test/required.ts` checks it: press the button
  on an empty form, then `expect(unmarked()).toEqual([])`. A long form, or
  one a stranger fills in, opens with `RequiredKey`.
- **A box for the name of somebody in the church uses
  `lib/personName.ts`** (0306; not the register page, the door or the
  message to the organisers, where a visitor's name is kept as typed). On
  leaving it the box shows the name as it will be kept
  (`onBlur={() => setName(tidyName(name))}`), what is sent is
  `tidyName(name)`, and `nameProblem(name, 'First name')` is one of the
  form's problems, said by the field like any other. A function in `lib/`
  that saves a name sends `nameToSave(name, …)`, so a caller that forgot
  to check still sends nothing that is not a name. The database tidies
  and refuses whatever arrives regardless (§3) — the form is so the
  reason is seen before the save, not the rule.
- **A figure in a tile is a `FitFigure`** (Surface.tsx), in a tile given
  `@container min-w-0`. `text-numeral` is one size and a figure is as
  long as it is: £1255.00 ran out of a tile that held £180.00, on a
  tablet where four tiles shared a row and on a 320px phone. `FitFigure`
  works the size out from the tile's own width and the figure's length,
  capped at a tile's figure; `chars` gives two sums side by side one
  size. And four tiles go two by two until `lg`: `grid-cols-2
  lg:grid-cols-4`, not `sm:grid-cols-4`.
- **A row of choices too long for a phone wraps** (`SegmentedControl
  wraps`), it does not scroll sideways. A scrolling row cut nothing and
  hid half its choices until somebody thought to drag; a wrapping one
  keeps every label whole and every choice in sight, and on a wide
  screen is a short row and not a bar stretched across the page.
- **More than about five choices, or more than one question, is a
  dropdown, not a row of buttons.** Three rows of chips over the
  registrations list — fifteen buttons, an "All" and an "Any", a number
  on each — were every choice in sight and nobody's idea of clear. A
  `Select` as a pill says its answer, takes one line, and keeps the rest
  in a list where there is room for headings and counts.
- **Checking a layout is done at more than one width.** The sweep
  (`.claude/skills/verify/sweep.mjs`) catches a page that scrolls
  sideways at 360px; it does not catch a figure running out of its own
  tile at 768px, which is how the money tiles shipped broken on a
  tablet. Before the pull request for anything that changes a layout:
  the page at 320, 390, 768 and 1280, looked at.
- Server state is TanStack Query. Invalidate by key after a mutation.
- Tests sit beside what they test and are named for the behaviour a person
  would notice. Reach for `getByRole`.

## 6. Database rules

Permissions are Postgres Row Level Security policies. There is no
authorization layer in the app and there must not be one — the AI assistant
runs tool calls through the calling user's own client, so RLS is the only
thing holding.

Since 0133 the church sets some of them itself, in Settings › Access &
privileges. That does not move authorization into the app: the grid is
rows in `role_permissions`, the policies ask `may()`, and `may()` reads
the rows. The app's `can()` only decides which buttons to draw. The Owner
always passes `may()` — that is how a wrong setting gets put right; an
Admin edits the grid unless the church has said otherwise
(`app.permissions` is a cell like any other since 0277).
Every area is converted (0133–0144), with the defaults reproducing the
old rules exactly — each was dry-run against the live data, old rule
against `may()`, for every person and row, before it went live. Outside
the grid, because they are not rules about who: what anybody can *see*
(that follows team membership and each page's level), your own things
(your profile, your answers, withdrawing your own request, your own
feedback), and the guards that are about time rather than people
(`service_has_finished`, the checklist and debrief windows). Feedback and
"the app itself" — who is an Admin or a Head, each room of Settings, the
grid itself — were fixed until 0277, on the reasoning that whoever could
change them could hand themselves everything else; the Owner asked for
them to be the church's to give, and they are rows now. Only handing over
ownership is not: it is the Owner's own to give.

**The Owner has everything; an Admin starts with everything (standing
rule, the Owner, 2 December 2026: "Owner should by default be able to see
everything and have all the permissions. Admins also could have the same
permissions but owner can remove them if needed. Remember this from now
on.").** For every new page, right, room or button:
- **One setting is the Owner's alone: how the app looks for everybody**
  (`app_settings.ui_look`, 0414, Settings › App Look). Since 0419 anybody may
  choose another look for themselves; the church's is still the Owner's. The Owner asked for
  it that way ("only for owner", 25 December 2026), so it is no row in the
  grid, and `app_settings_guard_rooms()` asks `is_super_admin()`. A
  person's own colour and season are in their browser and need no right
  (`lib/looks.ts`, DESIGN.md §11).
- **The Owner always sees it and may do it.** Never write a rule — a page
  opener, a `may()` row, a policy, a filter, a menu or tab placement — that
  leaves the Owner out or makes them hunt for it. Where a new page opens by
  a right, its opener says `who.isOwner ||` first (`lib/pageOpening.ts`).
- **An Admin's cell starts at Yes** wherever Yes can be chosen. `ruleFor()`
  in `lib/permissions.ts` makes it so whatever a catalog entry says, and the
  migration that adds a capability writes the Admin's row as `'all'`
  (`permissionCatalog.test.ts` holds the two together). `staff.manage`
  (0418), `card.manage` (0447) and `app.page_controls` (0457) start at No,
  on the Owner's word, and are
  named in both (`ADMIN_STARTS_AT_NO`, 0445). Only a cell fixed
  at No — a thing only Overwatch does, as Overwatch — is not an Admin's.
- **The Owner takes away**, in Settings › Access & privileges; nothing is
  kept from an Admin by default. If a new right is dangerous enough that
  the Owner may want it closed, say so in the report — do not close it.
0361 moved the 28 rows that started at No for an Admin (the Owner's old
Settings rooms, pastoral prayer, DBS and families, contacts, the Service
Planner's live buttons, keeping a diary, erasing data, taking Admin off
somebody) to Yes.

- Add `supabase/migrations/00NN_a_sentence_about_it.sql`. **Never edit a
  migration that has shipped.** Since 0285 both halves of that are held by
  a test (`migrationLedger.test.ts`), because the database keeps its own
  ledger (`schema_migrations`) and every migration writes its own row:
  - **Its last line records it**: `select public.migration_done(286,
    '0286_its_name', '<checksum>');` — the checksum is of everything above
    that line. Write the migration, then
    `node scripts/migration-ledger.mjs line supabase/migrations/0286_….sql >> `
    the same file; change the file afterwards and the line is wrong, so
    delete it and run that again. Nothing else to remember: wherever the
    file is run, the ledger gets its row in the same transaction.
  - **Move `SCHEMA_NEEDS`** in `frontend/src/lib/schemaNeeds.ts` to the new
    number. The app is built knowing the migration it needs, and says
    "being updated" while the database is behind it.
  - A migration that must wait until the release is live (§7, trap 3) is
    named in `SCHEMA_WAITS` instead, and `SCHEMA_NEEDS` stays one below it.
  - **Keep each migration compatible with the app already in production**:
    add first, take away a release later. The database always goes first,
    so for a while the old app runs on the new database.
- **A right for one person, or for a team's people, is a grant** in
  `permission_grants` (0208), which `may()` already reads — not a new list
  of teams and people kept in a room. Four rooms grew such lists before
  there was one place for them; they are being folded in.
- **Resolve audiences and permissions in SQL.** A client that posts its own
  list of recipients can reach anybody by editing an array. Send the
  intent; let a `security definer` function decide who that means and
  whether the caller may do it at all. `send_announcement` is the model.
- A table only ever written through an RPC gets **no insert policy**. That
  is what makes the RPC the only way in.
- **A write policy names its commands** — `for insert`, `for update`,
  `for delete` — never `for all`. A `for all` policy is also a read
  policy: Postgres ORs it into every select, runs its `may()` on every
  row, and made reading `service_sessions` 300 times slower than its
  "signed in" read rule (0200). `policyCommands.test.ts` holds new
  migrations to it.
- **A new foreign key gets an index** in the same migration, unless it is
  a "who did it" column (`created_by`, `updated_by`, `decided_by` …) that
  nothing filters on. Postgres indexes the parent's key, not the child's
  column, so without one every lookup by it and every cascade from the
  parent scans the table (0204).
- Writing to `notifications` **pushes to that person's phone** — every
  type, since 0185 the board's `message` and the team chat's `team_chat`
  too (one unread line per board and per team's room: each post replaces
  it, so each post pushes and the bell does not pile up). A person can turn
  those two off for themselves (`push_preferences`, Settings › Appearance),
  which `push_batch()` applies for push-notify (0290); the bell keeps them.
  A new notification type is a new thing that buzzes pockets — decide it on
  purpose. **The database calls the sender once for each transaction**, not
  for each row (0291): every statement that writes notifications adds their
  ids to a transaction-local list (`rim.push_ids`), and at commit
  `push_send()` posts them to push-notify, a hundred to a call, with the
  address and key Vault holds (`push_notify_url`, `push_notify_key`). So
  write notifications however is natural — one statement or a loop — and
  never call the sender yourself. There is no webhook in the dashboard.

---

## 7. Deploying is not merging

Merging ships **the frontend only**. Both of these are separate, manual,
and produce a working-looking app that fails at the moment of use if
skipped. How each is done safely:

- **A migration** goes through three gates, in this order:
  1. *The local CI database* — a throwaway Postgres 17 (what production
     and CI run; `supabase/config.toml` says the same) with every
     migration in order and the schema check, exactly what CI runs. A
     container that only has 16 gets 17 from PostgreSQL's own apt
     repository first (`apt.postgresql.org`, `noble-pgdg`, then
     `apt-get update && apt-get install -y postgresql-17`); a pass on 16
     alone is not the last word, CI's `migrations` job is:
     ```bash
     B=/usr/lib/postgresql/17/bin; D=/var/lib/postgresql/pgci
     su postgres -c "rm -rf $D && $B/initdb -D $D -A trust -U postgres >/dev/null && $B/pg_ctl -D $D -o '-p 55432 -k /var/lib/postgresql' -l $D.log start"
     export PGHOST=/var/lib/postgresql PGPORT=55432 PGUSER=postgres
     psql -c 'create database church_ci'
     for f in supabase/_local_test/*.sql supabase/migrations/*.sql; do psql -v ON_ERROR_STOP=1 -d church_ci -q -f "$f" || break; done
     psql -v ON_ERROR_STOP=1 -d church_ci -f supabase/checks/sql_functions_still_match_the_schema.sql
     psql -v ON_ERROR_STOP=1 -d church_ci -f supabase/checks/functions_change_rows_only_with_a_where.sql
     ```
     For a migration that decides who may do what, also run a behaviour
     script against it: redefine `auth.uid()` to read a setting
     (`create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$`),
     give test people one right each through `permission_grants`, and try
     every action as each. (Inserting into `auth.users` makes the profile
     by trigger, so upsert `profiles`; the local stub has no `extensions`
     schema, so code generation fails there and nowhere else.)
  2. *A dry run on production* — the whole file inside `begin; … do $d$
     begin raise exception 'DRYRUN reached the end'; end $d$; commit;`.
     Reaching that exception means every statement ran; nothing is kept.
  3. *Apply*, then check the result with a query (the new columns,
     functions, grants), then `notify pgrst, 'reload schema';` — a new
     table answers *"Could not find the table … in the schema cache"*
     until the API reloads. `select public.schema_version()` should now
     say the migration's number: the file recorded itself (0285). If it
     says less, a migration before it is missing — the count stops at a
     gap — and CI's `database` job will hold the release until it is not.
  SQL reaches production through the Management API
  (`POST /v1/projects/{ref}/database/query` with `SUPABASE_ACCESS_TOKEN`);
  never print the token.
- **An edge function's imports name exact versions**
  (`jsr:@supabase/supabase-js@2.119.0`, `npm:web-push@3.6.7`), the same
  one in every function. A function is bundled when it is deployed, so
  `@2` meant "whatever is newest that day": the same committed file
  became a different program at each deploy. `functionImports.test.ts`
  refuses a range or a stray version; Dependabot does not read Deno
  imports, so they move by hand, all five at once, and CI's `functions`
  job (`deno check`) says whether the new version still fits. **Changing
  the pin changes nothing on production** until each function is next
  deployed.
- **An edge function** (pre-approved, §1) is deployed from the
  committed file, byte for byte — `POST
  /v1/projects/{ref}/functions/deploy?slug=<name>` as multipart
  (`metadata` with `entrypoint_path`, `name`, `verify_jwt`; `file` the
  source), or `supabase functions deploy <name>`. Keep `verify_jwt` as
  `supabase/config.toml` says. Then smoke-test it: a call with the public
  key to a kind that needs a signed-in caller must answer 401, an unknown
  kind 400. A function of more than one file (registration-email-status:
  `index.ts` and `news.ts`; push-notify: `index.ts` and `batch.ts`;
  registration-email: `index.ts` and `quiet.ts`) sends each as its own
  `file` part. push-notify has no kinds and no signed-in
  callers: its smoke test is a call with the public key answering 403.
  registration-email-status is called by Resend, not by the app: it needs
  the secret `RESEND_WEBHOOK_SECRET` (the signing secret Resend shows for
  the webhook pointing at it) and answers 503 without it; a call with no
  signature, or a wrong one, must answer 401.
- **The frontend is live** when the site's service worker carries main's
  commit: `curl -s https://rim-church-app.vercel.app/sw.js | grep BUILD_ID`
  equals `git rev-parse --short=12 origin/main` (main's squash-merge
  commit, not develop's). Ask a few times, not in a tight loop: Vercel
  starts refusing a machine that polls it (an empty answer, then `403
  Forbidden` with an id like `cle1::…`, on every path). That is this
  machine being throttled, not the site being down — check with the Vercel
  connector instead (`web_fetch_vercel_url` on `/sw.js`, or
  `list_deployments` with `target: production`).

The traps:

1. **Apply the migration** to Supabase. A merged-but-unapplied migration
   shows *"Could not find the function … in the schema cache"* to the user.
   Then run `notify pgrst, 'reload schema';` so the change is visible at
   once instead of whenever the cache turns over.
2. **Deploy changed edge functions**: `supabase functions deploy push-notify`.
   push-notify asks `push_batch()` (0290), so deploy it only once 0290 is
   applied; and 0291, which stops sending it one row at a time, only once
   that push-notify is deployed — the function before it answers a batch
   "ignored" and no phone buzzes.
   `invite` asks `may_invite()` (0144), so deploy it only once 0144 is
   applied — the other way round, every invitation fails.
3. **Some migrations wait for the release.** A migration that takes
   something away the live app still uses must be applied *after* that
   release is live, not before. 0127 (closing email and phone on
   `profiles`) is one: applied early, the app in production loses every
   signed-in person's own profile. Its header says so.

## 8. Things that fail silently

- **Dropping or re-signing a function a SQL function calls.** Postgres
  checks a `language sql` body when it is created and never again, so the
  drop succeeds and every read through the caller fails later. 0177
  dropped the five-argument `poll_is_for_me` while `may_see_poll_voters`
  still called it, and the Polls page failed for everybody until 0180.
  CI now re-creates every SQL function after the migrations
  (`supabase/checks/sql_functions_still_match_the_schema.sql`); before
  applying such a migration to production, grep the migrations and
  `pg_get_functiondef` for every caller.
- **A `delete` or an `update` with no `where` works everywhere but from
  the app.** Supabase loads `safeupdate` into every session that comes
  through the API (`authenticator` has `session_preload_libraries =
  supautils, safeupdate`), and it refuses the statement, inside a security
  definer function too: "DELETE requires a WHERE clause". The local
  database has no safeupdate, and the dry run on production goes in as
  `postgres`, which has none either and may not load it. So
  `guest_open_link_set()` (0384) passed everything and had never once
  worked when the Owner pressed "Turn it on" (11 December 2026; 0396).
  Where every row is meant, say so: `where true`, or the column that makes
  it so. `supabase/checks/functions_change_rows_only_with_a_where.sql`
  reads every function for it, in CI and before a migration is applied; it
  reads text, so a statement built for `execute` is yours to check.
  `send_weekly_call_times()` is let through there by name: pg_cron runs
  it and nobody else may.

Each of these has already cost real time. None of them show up in review.

- **A printed QR label is a promise, and there are two kinds stuck on cases.**
  Since 0365 a label says the item's own label number, `INV-000042`
  (`inventory_items.label_code`, generated from an identity column: given
  once, never changed, never reused) and nothing else — the Owner, 3
  December 2026: "robust. Not relying on the URL or anything which could
  change anytime". The app's scanner looks the item up by it, the Inventory
  search and the search over everything match it, and the sticker prints
  it under the code. So never renumber, never make `label_code` editable,
  and never put anything in a QR that somebody can edit (a name, a serial,
  an asset tag). Labels printed before say
  `https://rim-church-app.vercel.app/inventory/scan/<item id>`
  (`lib/qrLink.ts`), and they are still on cases: `scanOf()` reads the id
  out of any such address, and `SCAN_PATH` and its route in `App.tsx` stay
  (`qrLink.test.ts` pins both), or a phone camera pointed at an old label
  opens a page that is not there and nothing fails until somebody does it.
- **A new table is not live until two lists say so.** Every screen refetches
  the moment a table changes (`lib/useLiveData.ts`): a statement trigger on
  the table broadcasts `{"table": …}` on the private topic `live` (0202),
  and the app refetches only the query keys named for that table in
  `lib/liveTables.ts`. A table with neither still loads and still saves; it
  just goes stale on everybody else's screen until they come back to the
  tab. 0166 and 0167 shipped that way, and 0168 is the migration that
  caught up. A new table needs its `<table>_live` trigger calling
  `public.live_table_changed()`, as in 0202, and a `LIVE_TABLES` row;
  `liveTriggers.test.ts` checks the two agree and `useLiveData.test.tsx`
  that the keys exist. Not the `supabase_realtime` publication: Postgres
  Changes made Realtime read the change log and ask every watcher's read
  policy about every changed row, which was most of what the database did
  (0202). The bell alone hears rows, on `notifications:<user id>`.
- **A service is deleted 14 days after its date, and takes everything
  hanging off it** (0128, `service_retention_days`) — rota, availability,
  running order, ticks, set lists, debriefs, issues. A new table with a
  `service_id` foreign key on cascade joins that clock; one that must
  outlive its service must not cascade. Activity triggers on those tables
  already skip a service that is being deleted (`record_activity`) — keep
  it that way, or the clean-up floods the feed.
- **Church Updates and polls carry their own end** (`ends_at`, `clears_at`,
  0128) and their select policies hide them the moment it passes. Anything
  that reads them with the service role has to filter for itself.
- **`profiles` is readable column by column** (0127). Email, phone and
  marital status are closed to everybody; whoever holds `people.contacts`
  (the Owner alone out of the box, 0277) reads others' through
  `people_contacts()`, everyone reads their own through `my_profile()`,
  and a Head adds by address through `person_by_email()` (0126). Date of
  birth is closed too (0257): `dob` comes through `birth_dates()` (0256,
  `lib/birthDates.ts`) — the whole date for your own and for whoever the
  grid's `people.ages` ("See how old people are", 0258) gives, which is
  the Owner and Admins out of the box; only the day and month for
  everybody else. Screens decide with `can('people.ages')`, never with
  `isAdmin`. A `select('*')` on `profiles`, or any column
  not in 0127's grant (less what 0257 took back), fails the
  **whole query** — and a new column starts closed until a migration
  grants it. `lib/profileColumns.test.ts` reads every select in `src/`
  against the grant; keep it passing rather than loosening it.
- **Every new function is callable by anyone signed in.** Since 0206 a
  new function is closed to anon (and to PUBLIC) by default, and only
  `reject_removed_user` — the pre-request hook, which runs on signed-out
  requests too — is open to them; one a signed-out request must call needs
  its own `grant execute … to anon`. Supabase still grants authenticated,
  so a `security definer` helper meant only for a trigger or a cron job is
  also an RPC that runs with the owner's rights. Either check `auth.uid()` /
  `may()` inside it, or `revoke all on function … from public, anon,
  authenticated` in the same migration. 0151 closed five that did neither
  (`join_invited_team`, `clear_message_board_if_due`, `record_activity`, …)
  and 0169 finished the list after the security audit: every read helper
  is closed to anon, and the ones only definer code calls
  (`person_name`, `awaiting_availability`, …) to authenticated as well. A
  helper a policy evaluates must stay executable by authenticated — a
  policy runs as the caller — so bind it to `auth.uid()` inside rather
  than revoking it. What that grant leaves open (any signed-in account
  asking `POST /rpc/is_dept_member` about anybody) is closed at the door
  instead: the PostgREST pre-request hook `reject_removed_user` (0070)
  refuses a request whose `request.path` names one of the database's own
  helpers (0175, the `helpers` list in its body). A new policy helper
  belongs on that list; a new RPC the app calls must not be on it.
- **The pre-request hook refuses for four reasons now, and the app has to
  tell them apart.** `reject_removed_user` (0070, last 0279) raises 42501
  with a `detail`: `account_removed` (signed out, `lib/accountRemoved`),
  `not_an_rpc`, `account_blocked` for a person blocked by name (0279), and
  `app_closed` while a maintenance closure runs (0278) — in that order, so
  somebody blocked during a closure is told blocked.
  42501 is also every ordinary RLS refusal, so nothing may act on the code
  alone. For `account_blocked` and `app_closed` (`isTurnedAway`) the query
  and mutation caches (`App.tsx`) ask `my_standing()` again, and
  `ProtectedRoute` draws `BlockedPage` or `ClosedPage` in place
  of the whole app. `my_standing` is the one RPC the hook lets through
  while the door is shut; a new reason to turn people away needs the same:
  a way for the app to ask why. **Not being able to ask is never "closed"**
  (`useStanding`): a failed or slow answer opens the app, and the database
  still refuses each request. The hook's body must be copied from
  production (`pg_get_functiondef`) when it is changed, not from an old
  migration: every migration that touched it replaced all of it. Signed-out
  requests pass the hook untouched, so the registration pages stay open
  during a closure, on purpose.
- **A page that fails has a page of its own, and the router's is never
  shown.** The app is a data router, so a route that throws or whose lazy
  import rejects is caught by the router before `ErrorBoundary` sees it,
  and with no `errorElement` it draws its developer screen ("Unexpected
  Application Error!"). `RouteErrorPage` on the root route is that
  element (a test pins it there). The commonest cause is not a bug: each
  release renames the lazily loaded files, so a tab opened before the
  release fails on the first page it has not visited yet. That is
  `stale`, and it **reloads by itself, once** (`mayReloadOnce`, a stamp in
  sessionStorage for a minute) so the person gets the page they asked for;
  a second failure shows the page with the button rather than loop. The
  way back on these screens is a plain `<a href="/">`, a full load, on
  purpose: it must work when the app's own state is what broke.
  `QueryState`'s failure strip offers *Try again* (it refetches every
  failed query on the page, not only its own) and *Dashboard*; give a page
  about one thing `missing={{ title, back }}` and a row that is not there
  — null, PGRST116, or an id that is not a uuid (22P02, a link cut short)
  — is the not-found panel instead of a red line.
- **The tour points at `data-tour` anchors.** `PageHeader` is every page's
  `page-title`; the rest are named where they are drawn (`dock`, `search`,
  `bell`, `account`, `at-church`, `notices`, `clock-in`,
  `join-team`, `rota-assign`, `ready-light`, `board-composer`,
  `people-invite`, `people-export`, and `settings:<room>` on the Settings
  hall's tiles). Some are only drawn some of the time — `notices` while
  the church has a notice up, `clock-in` on a service day — and their
  steps are written to make sense at the header too. A step whose anchor
  never turns up falls back to the page's header, then to a card in the
  middle — so a renamed anchor is a quieter tour, not a broken one, which
  is why `lib/tour.test.ts` checks every anchor is still written somewhere.
- **A tour step is shown by its page, not by its chapter's standing.**
  `stepsOf` drops a step on a page the person cannot open or in a room
  they cannot enter, and a chapter with no steps left is neither shown
  nor marked seen. That is what lets `events` (Registrations, Reception,
  Reception's room) sit at the bottom of the ladder and still reach only
  whoever the grid gives those pages — and reach them later, when the
  right is given. It also means a test that answers `canOpen: () => true`
  for a Church Member is describing nobody: pages opened by a right
  (`/registrations`, `/door`, `/clock-in`) are shut in a fixture unless
  the test is about somebody who holds one. `/verify`'s sweep names
  every chapter as seen for the same reason — a new chapter's key goes
  into `sweep.mjs`'s `onboarding` fixture, or the tour starts itself over
  every page the sweep opens.
- **A new question on the joining form locks every phone out unless it is
  a new form number.** The door shows the form to anybody the database
  names a blank for, and the database goes first (§6): the app already on
  people's phones would be told about a question it has no box for, show a
  form with nothing to fill in, and have no way past it until the release
  reached that phone. So a question is added to `profile_gaps(user, form)`
  behind `p_form >= N`, `joining_form()` moves to N (0304: the one place
  the newest form's number is written; the Onboarding table, the door's
  ceiling and the completion dates all ask it), and `JOINING_FORM` in
  `lib/joining.ts` moves with it (0301 is the model, 0302 the first to
  follow it; `gettingSetUp.test.ts` reads each function from the newest
  migration that defines it and fails if the numbers disagree). The
  same goes the other way: a question the form asks and the database does
  not lets somebody back in with it blank at the next reload.
- **A new column on `profiles` cannot be read** until a migration grants
  it (0127), and that is the point: a personal field starts closed. Your
  own row comes whole through `my_profile()`; anybody else's private
  column needs a function that asks `may()`. Writing is table-wide, so a
  form can save a column it cannot select — as long as the update asks
  for nothing back (`.update()` with no `.select()`).
- **A guard on DELETE is not a guard on UPDATE.** A FOR ALL policy lets
  the same change through as an edit. `user_roles` has both triggers now
  (0033 delete, 0151 update); a new "only X may remove Y" rule needs both.

- **The installed icon is the App Logo, and four things have to keep
  agreeing for it to stay so.** The app makes an icon set from the logo in
  the browser of whoever holds `settings.logo` (`lib/appIcon.ts`,
  `useAppIconSync` in the app shell: no button, it follows the logo) and
  stores it in the `branding` bucket at `icon/<set>/<file>`. No migration:
  that bucket is already readable by anybody and writable by that
  capability. (1) On Vercel `/manifest.webmanifest` is `api/manifest.js`,
  which names the newest set; **the build deletes the static manifest from
  Vercel's output** (`build/manifestFromFunction.ts`), because Vercel
  serves a file before it looks at a rewrite and the function would never
  be asked. (2) `public/manifest.webmanifest` and `api/_manifestBase.js`
  are two copies; `api/_appIcon.test.js` fails when they differ, so change
  both. (3) The set's file names are in `lib/appIcon.ts` and
  `api/_appIcon.js`; the same test holds them. (4) `public/sw.js` asks for
  the manifest from the network first. Cache-first there pins every phone
  to the icon of the day it installed. An iPhone takes its icon from the
  page's `apple-touch-icon` link, not the manifest, so `main.tsx` points
  that link at the set on opening. With no logo, or the database out of
  reach, everything answers with the app's own icons: never an error.
- **Nothing the app can call changes an icon or a name that is already
  installed; all it can do is not get in the way, and say so.** What a
  device does is its maker's (Chrome's write-up of January 2026, and
  `lib/installedIdentity.ts`): Android Chrome reads the manifest when the
  app is opened, at most daily, rebuilds the installed app while it is
  closed and on charge, and asks first; desktop Chrome (144 on) offers
  "Review app update" in the window's menu; an iPhone never changes a
  Home Screen icon — remove and add again, which costs a sign-in and the
  notification permission. Three things keep the first two working, and
  each fails without a sound: (1) **a new icon needs a new address** —
  Chrome no longer looks inside a picture whose URL has not changed, so a
  set must never be overwritten in place (a new logo is a new set; keep
  it so); (2) the manifest's own address and its `id` (`/`) must not
  move, or the device stops finding updates for the app it has; (3) the
  service worker must not answer the manifest from its cache. The rest is
  telling people: `AppIdentityNotice` speaks once per change on an
  installed copy, in that device's terms. It cannot see the Home Screen,
  so it goes by what the device remembers being told; a copy with no
  memory that already holds a session was in use before and is told if
  the icon was made in the last thirty days, and one with no session is
  new and only noted (`noteAtStart`, before sign-in — moved after it, a
  new iPhone install is told to add the app again on its first day). The
  app's name is the manifest's `name` and `short_name`, in the two copies
  above; changing them is a code change, and the same notice follows it.
- **`public/sw.js` must keep `const BUILD_ID = '__RIM_BUILD_ID__'`.** A
  browser installs a new service worker only when `sw.js` differs byte for
  byte; without the placeholder it is identical every deploy and the "a new
  version is ready" banner can never appear. It shipped that way for 84
  deploys. The build now fails loudly if the line goes — leave that guard.
- **A date says whose locale it is in.** `toLocaleDateString(undefined)` is
  the browser's build, not the reader's language: a Chrome set to British
  English wrote "Dec 27, 2026, 9:30 AM". Pass `READER_LOCALE`;
  `lib/readerLocale.test.ts` refuses the rest.
- **A signed link dies on the page that holds it.** A receipt or a handbook
  is signed for five minutes and the page is read for longer, so the button
  opened `{"statusCode":"400","error":"InvalidJWT"}`. Ask for a fresh one as
  it is pressed, or before it dies (`useHandbookUrl`).
- **Migrations are checked out with LF** (`.gitattributes`): their checksums
  are of the bytes, and Windows line endings fail `migrationLedger.test.ts`.
- **A release is announced once per account** (`lib/releases.ts`, `WhatsNew`,
  `onboarding.releases_seen`, 0156). A new page or a changed habit gets an
  entry there — key never reused — or people find it by accident.
  **Nothing about an update opens by itself** (the Owner's instruction,
  November 2026): a new version and what is new are both a pill floating
  just above the dock (`components/FloatingNotice.tsx`), never a dialog. Before a
  reload, `UpdateNotice` offers Reload, Show details and Later; after one,
  `WhatsNew` offers Show details and Dismiss. Show details opens
  `ReleaseDetails`, every unseen release in one sheet. The notes of the
  version *waiting* are not in the build still running, so every build
  writes them to `/releases.json` (`build/releasesFile.ts`) and
  `lib/latestReleases.ts` reads that fresh — the service worker must keep
  leaving that file to the network. Do not bring back a modal for either.
  The notice floats, and **nothing on the page moves for it**: it sat at
  the top over the page's title, then pushed the page down by its height,
  which the Owner saw as the whole page jumping (29 November 2026). Now it
  is above the dock and writes its height to `--notice-h` on the root: the
  `Toaster` rises above it and `<main>`'s bottom padding grows by it, so
  the page's end is never left under it. Do not put it back at the top or
  give it a spacer above the page.
- **Two copies of the notification map** must agree:
  `lib/notificationLink.ts` and `functions/push-notify/index.ts`. One is
  browser, one is Deno. They have drifted once already.
- **Tailwind only sees class names written literally in the source.** A
  name built at runtime — `` `${prefix}:opacity-100` `` — produces no CSS at
  all. Write each variant out in full. Inside an arbitrary variant a space
  is spelled `_`: `[@media(hover:hover)_and_(pointer:fine)]:opacity-0`.
  Verify against `dist/` when unsure.
- **The Docker image is built from `frontend/` alone**, and `npm run
  build` type-checks the tests too. A test that names a file outside
  `frontend/` in an import (`from '../../../supabase/functions/…/news'`)
  builds here, in CI's `frontend` job and on Vercel, and fails in the
  image with *Cannot find module* — and CI builds the image only when the
  Docker files or CI itself change, so it went a day unseen. Take the
  file's text (`…?raw`) or find it by pattern (`import.meta.glob`), both
  only strings to the type check; `outsideFrontend.test.ts` refuses the
  other kind.
- **The page that says "being updated" must only ever be shown on a clear
  answer** (0285). `databaseIsBehind` is true for a whole number below
  `SCHEMA_NEEDS` and for nothing else; a database that cannot be asked, an
  answer with no number, an old database — each opens the app. Loosen
  that and a flaky connection locks a church out of its own app. For the
  same reason the page offers "Open the app anyway" after 45 seconds: if
  the number were ever wrong (a migration applied over a gap does not
  count, by design), people are not kept out by it. And **`SCHEMA_NEEDS`
  set ahead of what is applied closes the app for everybody** the moment
  the release is live — CI's `database` job is what stops that; do not
  merge past it by hand.
- **A migration's last line is its checksum, and the file must not change
  after it is written.** `migrationLedger.test.ts` fails with the command
  to run. If the migration has not shipped, regenerate the line; if it
  has, the test is telling you the truth — put the file back.
- **Reporting an error must never be the error** (0284).
  `reportError` swallows everything, is awaited by nothing, and holds its
  tongue after twelve different things in one page load; keep it so. A
  report that throws inside the error boundary turns one broken page into
  a white screen, and one that loops fills the table to its ceiling and
  hides the error that started it.
- **Not every error on a person's phone is the app's.** A crypto-wallet
  add-on writes itself into every page a browser opens and throws there
  (`window.ethereum.selectedAddress = undefined`, from "global code" at
  the page's own address); the one row
  in `client_errors` when the app was checked (November 2026) was that.
  `isNotOurs` in `lib/clientErrors.ts` turns such a report away by what
  it names — extension URLs already were. Add to that list when App
  Health shows something the app could not have thrown; do not widen it
  to a word the app's own code could say.
- **Every function pins its `search_path`** (0311 did the last three).
  The database's adviser flags one that does not; a new function is
  written with `set search_path = ''` (or the schemas it needs), the
  same as the rest.
- **Most failures are not news, and a new kind of failure is reported by
  default only where something threw.** A read or a save that fails is
  reported only if `worthReporting` knows it (`isDatabaseFault`, an
  unreadable answer, a programming error). Widen that list on purpose: a
  log that fills with "Failed to fetch" from phones in a car park is a
  log nobody opens. And a new *reason the database refuses* that the page
  already words (a raised message, a check) needs nothing here.
- **What an error says can carry what somebody typed.** A database
  error's `details` writes out the refused row ("Key (email)=(…)"), a
  ticket's address carries its code, and a reset link its token.
  `describeError` sends the code and the message only; `scrubPage` the
  path only, the ticket's code blanked; the function cuts both again.
  Anything added to a report is read with that in mind — `client_errors`
  is read by whoever is given the room.
- **A link opened signed out is only kept because `ProtectedRoute` says
  where they were going.** It sends them to `/login` with `state.from`
  (path, search and hash), and `LoginPage` goes there once they are in —
  `whereTheyWereHeaded` (`lib/afterSignIn.ts`) takes only a path inside the app, one leading
  slash, never `//…`, a full address or `/login` itself. Until November
  2026 the sign-in page read `from` and nothing ever set it, so every link
  — a poll, a notification — landed a signed-out person on the Dashboard.
  A new way of sending somebody to sign in has to pass it too. (Somebody
  brand new still gets the tour first, which ends on the Dashboard.)
- **A new thing that creates has to be told to `lib/saveOnce.ts`, or a
  retry makes two.** Three cases. A new table with `id uuid primary key
  default gen_random_uuid()` goes on one of its two lists —
  `SAVE_ONCE_TABLES` if the app inserts into it, `NOT_INSERTED_BY_THE_APP`
  if only a function does; `saveOnce.test.ts` fails until it is on one. A
  new function that creates something with no natural key gets a keyed
  form in its migration (`select public.make_repeat_safe('public.fn(args)'
  ::regprocedure)` — it refuses a function that returns a set, runs as its
  caller or has OUT arguments, and copies the original's grants) and its
  name in `SAVE_ONCE_FUNCTIONS`; that pair is not held together by any
  test beyond 0286's own list, so it is a thing to remember. And
  **changing such a function's arguments** means dropping and remaking
  its keyed form, or the old form goes on calling the old one.
- **A retry is only recognised when it is the same to the last
  character.** A timestamp, a random token or anything else the app makes
  fresh inside the body of a create makes every try a new save, silently
  — let the database default it. And somebody who corrects a word before
  pressing again has sent a different save: if the first did land, there
  are two.
- **The database does not say which id collided** to a signed-in person
  (row security is on, so `details` is null; only the table's owner gets
  "Key (id)=(…)"). So `saveOnce` knows its own duplicate by the name of
  the table's primary key, `<table>_pkey` — which a table keeps if it is
  renamed. Renaming a table on `SAVE_ONCE_TABLES` breaks the recognition
  (the retry then shows "That already exists." — wrong words, though still
  no second row); a test refuses the rename.
- **A failed fetch arrives with a stack trace as its `details`.** The
  Supabase client hands a request that got no answer on as `{ message:
  'TypeError: Failed to fetch', details: <the stack> }`, and the raw view
  an Admin gets (`errorMessage`) used to put all of it on the page. Both
  `errorMessage` and `humanError` now ask `noAnswerText` first and say one
  sentence, the same for everybody. A new place that shows an error
  without going through one of the two will show the stack.
- **A session that lapses with the app open is answered "permission
  denied for function is_admin"** (or `may`, `can_open_page`, …) on the
  reads the page goes on making: the database keeps its rule helpers from
  callers who are not signed in, on purpose, on dozens of tables. Nothing
  is exposed and nothing is broken, so it is not reported
  (`isLapsedSessionRefusal` in `lib/clientErrors.ts`: a refused *function*
  or *table* — a dead session is refused `profiles`, `role_permissions`
  and `app_notices` by name too — on a *read*, for somebody who was signed in on this page load and no
  longer is — `AuthContext` tells it through `noteSession`). "No longer
  is" is asked two ways, because what the app has been told can be
  behind: a tab left open overnight, or one whose sign-in was ended from
  another tab, reads on before the news reaches it (two such refusals
  reached App Health on 20 November 2026). So a device whose storage
  holds no sign-in *at that moment* (`holdsASignIn`) has lapsed whatever
  the app has heard; storage that will not answer settles nothing. The same
  refusal for somebody who is signed in is still the app's mistake and is
  still reported. Do not "fix" it by opening the helpers to `anon`.
- **Signing out is this device's, and the sign-in service's own words
  are not shown.** `supabase.auth.signOut()` with nothing said ends every
  session the person has, so signing out of a browser tab signed them out
  of the app on their phone: "it logged me out by itself", and for somebody
  who has not typed a password since joining, a locked door (November
  2026: sixty-seven refused sign-ins from one phone in twenty minutes, two
  sign-ups for the account they already had, no reset asked for).
  `AuthContext.signOut` passes `SIGN_OUT_SCOPE` (`local`,
  `lib/signOutScope.ts`); a new sign-out goes through it. Two answers of
  the service's are read before they reach the page (`lib/signInWords.ts`):
  "Invalid login credentials" becomes what to do next, with *Reset my
  password* carrying the address to the reset page, and a sign-up it
  answers 200 for an address that already has an account — it makes
  nothing and sends nothing; the person handed back has no identities —
  says so instead of "check your email".
- **The second road to signing in is taken only while the first is
  silent.** The login page tries the same-origin route alongside the
  direct one after six seconds (`lib/signInHedge.ts`). It used to set off
  after its wait whatever had happened meanwhile, so every sign-in reached
  the service twice: a good one left a spare session and moved the visit
  onto the proxy, a refused one was refused again. Anything raced against
  a request on a timer asks whether that request has answered before it
  acts.
- **A timed job or a push that fails is only known if the hourly copy
  sees it.** `health_collect()` reads Supabase's own tables
  (`cron.job_run_details`, `net._http_response`, `supabase_functions.hooks`)
  behind `to_regclass`, in dynamic SQL, so it creates and runs on a
  database without them; if Supabase renames one, it finds nothing and
  says nothing — Settings › App Health's *Timed jobs* list going empty is
  the sign. A push the sender took and a phone's push service refused is
  the sender's own to report, and since 0290 it does
  (`push_note_failures`: one line a batch, "3 of 41 pushes did not reach a
  phone: 403 ×2, no answer ×1", twenty an hour at most) — though only a
  sender that ran to its end can say anything.
- **A new database pushes to no phone until Vault is told where the
  sender is** (`push_notify_url`, `push_notify_key`; 0291's header has the
  two lines). The bell works, which is why it looks like nothing is wrong;
  App Health says "Push is not set up on this database" each hour a
  notification had nowhere to go. A push that cannot be queued never undoes
  the save that caused it.
- **The timed workflows do not run on their timers, and why is not
  known.** As of 12 November 2026 GitHub has never started one run in
  this repository whose event is `schedule`. `uptime.yml` (every half
  hour), `dependency-audit.yml` and `database-drift.yml` (weekly) each
  work when started by hand — Actions › the workflow › *Run workflow* —
  and each was reported as working on the strength of that. Only Task 19,
  asking GitHub for runs by event, found that Uptime had by then missed
  eight half-hourly slots. What is established, and what was tried:
  - *auto-merge's merges raise no events.* It merges with the Actions
    token, and what that token does starts nothing — which is also why
    CI does not run on `main` after one. All three files reached `main`
    that way. That was the first suspect.
  - *Merging by hand was not enough.* #363 changed only the comments in
    those files and the Owner merged it: CI ran on `main` for the first
    time in six weeks, so the push was handled — and three more slots
    passed with nothing.
  - *Changing the `cron` lines and merging by hand was not enough
    either, within the hour.* GitHub's documentation says a deactivated
    schedule is reactivated when "a user with write permissions to the
    repository makes a commit that changes the cron schedule". #366
    moved every schedule by a minute and the Owner merged it; two more
    slots passed with nothing. (The commits are authored by Claude and
    merged by the Owner. Whether GitHub wants the *author* of the change
    to hold write permission is one thing not tried.)
  - *It is not an outage.* GitHub's status page had Actions operational
    all that day, and every workflow here shows as `active`.

  - *Switching the workflows off and on did not start them either.* The
    Owner did that for all three at 20:30 UTC the same evening (GitHub
    recorded it); the 20:38 and 21:08 slots passed with nothing.

  So GitHub's timer is not to be relied on here at all. What is left is
  an outside uptime service pointed at
  `https://rim-church-app.vercel.app/api/health` (200 when the site and
  the database both answer, 503 when the database does not) — the right
  tool for "is it up" in any case, as `uptime.yml` says. Until that is
  set up, **nothing outside the app is watching it**, and the two weekly
  checks run only when somebody starts them (Actions › the workflow ›
  *Run workflow*).

  The rule that comes out of it: a pull request that adds or changes a
  schedule is merged by a person, and **a timed workflow is not working
  until a run with event `schedule` exists** — ask for it
  (`list_workflow_runs`, event `schedule`). "It ran when I started it"
  says nothing about whether it will start itself, and neither does "it
  was merged the right way".
- **The uptime check only runs from `main`, and GitHub switches the
  schedules of a quiet public repository off after sixty days.** Nothing
  says so when it does. If no "Uptime" run shows under Actions for a day,
  re-enable the workflow there.
- **jsdom has no `scrollIntoView`.** Guard calls to it.
- **`window.open('', '_blank', 'noopener')` returns `null`.** The browser
  opens the tab but does not hand it back, so code that opens a blank tab
  and then sets its address loses it — and a fallback that navigates the
  page itself replaces the page. The receipt viewer did exactly that (a
  tab at about:blank, the event's page gone behind Back) while its test
  passed, because the test faked `window.open` returning a tab. Show the
  thing in the page, or use a real `<a href target="_blank">`; never mock
  a browser behaviour into something it does not do.
- **A test's own window listener can cancel the thing under test.** A
  capture-phase `click` listener that calls `preventDefault()` (there to
  stop jsdom following links) also stops every submit button's default,
  so no form submits and the test fails for no visible reason. Scope it to
  links: `if ((e.target as Element)?.closest('a')) e.preventDefault()`.
- **A new file can overwrite an old one of the same name.** `lib/countdown.ts`
  already existed (the service countdown); writing a new one over it broke
  three components. Check `git ls-files | grep -i <name>` before creating
  a file, and pick a name nobody has.
- **A test phone number must be one libphonenumber accepts.** UK 07700
  900xxx is the drama range and is rightly refused; use 07911 123456.
- **A SQL true/false can be null, and a strict schema then refuses the
  whole answer.** `o.refund_status = 'owed' and …` is null, not false,
  when `refund_status` is null; `z.boolean()` refused it, and the ticket
  page — which shows one "No such ticket" for every failure — told every
  attendee their link was wrong (0250 → 0252). The same null made
  `if not …` in plpgsql pass a guard it should have stopped. Write
  `x is not distinct from 'owed'` or `coalesce(…, false)` for anything a
  public function returns as a boolean or tests with `not`. And page tests
  that hand the page a ready-made object skip the schema entirely: parse a
  real production answer at least once (`lib/orderView.test.ts`).
- **The page's arithmetic and the database's have to agree to the penny.**
  `orderTotals` truncated a percentage discount where `registration_register`
  rounds (`(… / 100.0)::int`), so a 15% code on £19.99 showed £2.99 off and
  charged £3.00. Whichever side does the sum first, the other copies its
  rounding, and a test pins an odd amount.
- **A check-in is not forever.** A two-day event's ticket was "already
  checked in" on the second day, with no way to count who came. The door
  goes by `checkedInToday()`; the all-time stamp stays on the order.
- **`psql` as `postgres` ignores row security, and the local stub grants
  the app's roles nothing.** A behaviour script that counts rows as the
  superuser proves nothing about RLS; count as `anon`/`authenticated`
  (`set local role …`) after granting them the tables as Supabase does
  (`grant select, insert, update, delete on all tables in schema public to
  anon, authenticated`). The stub also has no `extensions` schema:
  `registration_new_code()` needs `extensions.gen_random_bytes`, so shim
  it from `public.gen_random_bytes` for a script that registers.
- **A countdown asserted to the second fails a second later.** Give the
  target 30 seconds of margin, or use fake timers.
- **A storage policy says who it is for.** Every policy on
  `storage.objects` is evaluated for whoever asks, a visitor included, and
  one that calls a function `anon` may not execute (`may()`,
  `registration_can()`, `can_open_page()` …) does not answer "no" — it
  raises *permission denied for function* and the whole statement fails.
  That stopped every visitor's receipt upload and the logo on the public
  pages until 0271. A policy that needs a signed-in person is written
  `to authenticated`; only `registration_proofs_insert`,
  `branding_public_select` and `registration_images_select` are for
  everybody.
- **Settings is six groups, and each setting has one home** (the Owner's
  redesign, November 2026; `lib/settingsSections.ts`): You, Access, Church,
  Pages, Tools, Owner only. A setting about one page belongs to that
  page's settings, never to the room it happened to be built beside —
  "Location on their phones" sat under Onboarding until it moved to Clock
  In. The agreed design, screen by screen, is the Settings redesign canvas
  the Owner approved; build new rooms to it.
- **A column the office changes on a registration is only undone if
  `registration_order_state()` lists it** (0281). Undo restores the
  columns in that function and compares them to decide whether somebody
  else has changed the registration since. Add a column to
  `registration_orders` that a press can change and leave it out, and
  Undo says "Undone" with that column left as the slip made it — and no
  longer notices a second person's change to it. Add it there in the same
  migration. A new way of changing a registration needs nothing: the
  trigger sees every write.
- **An email that follows a press on a registration goes through
  `offerUndo`'s `then`, never straight out.** Sent directly it reaches the
  attendee before the ten seconds in which the press can be taken back,
  and "your ticket is confirmed" for a payment marked by a slip cannot be
  unsent.
- **An email sent without `sendTracked` has no story** (0283).
  `registration-email` writes the email's reference on its orders before
  it sends and tags the email with it; a new kind that calls Resend
  directly sends an email nobody will ever hear about — the row says
  "Emailed" at best, and a bounce goes unseen, which is what this was
  built to end. And the reference must be on the orders *before* the
  send: written after, Resend's first word can arrive ahead of it, find
  no order, and be answered 200 and lost.
- **The webhook must answer 200 to what it has no use for.**
  Password-reset and sign-up emails go through the same Resend account,
  carry no `rim_ref`, and reach `registration-email-status` all the same.
  Anything not answered 200 Resend sends again for hours, and enough
  failures and it stops calling the endpoint. Only a failure to write
  what an email of ours became is answered 500.
- **The statuses of an email are one list in four places**: the check on
  `registration_orders.email_status`, `registration_email_rank()`,
  `news.ts`'s map from Resend's event names, and `EMAIL_STATUSES` in
  `lib/emailDelivery.ts`. Two tests hold the last two to the first; the
  rank is yours to remember — a status with no rank is refused by
  `registration_email_event` rather than written.
- **Anything that inserts a rota assignment for somebody else's team from
  a trigger meets the Coordinator's guard.** `rota_coordinator_label_guard`
  refuses a Coordinator named by anybody but an Admin or the team's Head —
  and the person making a service is the planner. 0282 fills permanent
  people under `rim.rota_permanent = 'on'`, which the guard lets through
  (who may name a permanent Coordinator is checked when the arrangement is
  made). A new trigger that writes rota rows needs the same thought, or
  making a service fails for every planner who is not that team's Head.
- **A row on the Team Rota must be able to wrap.** Two or three teams sit
  side by side from tablet width up, which leaves a row about 450px; a
  role, its three checklist parts and a full name are wider than that, and
  the name was pushed out past the card (found with a fixture that had
  real names — the sweep's one short assignment fitted). Anything added
  to that row is tested with a long name in the narrow column.
- **`overflow-x-auto` around a table unpins its headings from the page.**
  Any `overflow` but `visible` makes a box of its own, and `position:
  sticky` holds to the nearest such box — which, scrolling only sideways,
  never moves, so the headings scroll away with the page and nothing
  fails. And a pinned heading inside a scrolling box needs the box to be
  its own stack (`isolate`, which `TableScroll` has): without it the
  headings share the page's stack with the app's top strip and are drawn
  across the search field as the box passes under it. The onboarding
  table did that until this was found. **The Pastor's Diary's week grid
  did it again** (`DiaryWeekGrid`, its own scrolling box and not a
  `TableScroll`): its day header was drawn straight across the open
  notifications panel, and the Owner sent the screenshot (5 December
  2026). Two things keep it from a third time. The top strip is `z-40`,
  above anything a page raises: a page's own pinned headings and open
  lists stop at `z-30`, and only a modal (`z-50`) goes over the strip.
  And the sweep opens the bell on every page, at several scroll
  positions, and fails the page if anything but the panel is on top
  where the panel is (`BELL=0` skips it).
- **A `SegmentedControl` inside a parent that scrolls sideways must say
  `scrolls`.** Five or more segments share a phone's width and truncate
  (right for "By person"); that rule quietly squeezed the registrations
  filter, which had been made wide on purpose, until its seven labels cut
  into one another ("Receipt:o verify"). Nothing fails: it only shows on a
  phone, on a page with enough segments.

## 9. Recipes

**A new page**: route in `App.tsx` (inside `PageGate` unless everybody may
always open it) → a rule in `lib/pageAccess.ts` `PAGE_RULES` (default,
choices, what enforces it — and, if it has a key, the same choices as
its `page.<key>` cells, in a migration and in `lib/permissions.ts`'s
`CATALOG`) → nav entry in `lib/navItems.ts` `NAV_ITEMS`,
with the default `group` it sits under in the More sheet (Teams & Rota, Services,
Communications, Pastoral Care, Giving & Finance, Attendance, People & Guests; `lib/navItems.test.ts` pins them, two to
five menu entries each, with only the Dashboard, the Calendar and the Countdown above the headings), placed beside the rest of its group. **A heading says what its pages are about, never who opens them** (0370, the row in §3): a page only leaders open goes under its subject, and the two headings that are wholly the leaders' come last. An Admin can rearrange the menu in App
settings (`nav_layout`, 0121, `lib/navLayout`); a page that arrangement has
never seen lands in its default group, or at the top. **The church's saved menu uses these same seven names**
(0370 rewrote it to them, 4 December 2026), which is what makes that work: a new page given a group name the saved menu does not have
ends up above every heading, as Families and DBS Checks did. So a new page takes one of the seven, not a new name. **A menu entry that is
split, merged or given a new address goes in `lib/navLayout`'s `MOVED`** (old
address to what stands in its place): the church's saved menu names addresses,
so without it the old entry is silently dropped and its replacements fall to
the top, out from under the heading the church put it. Serving became
Availability, Team Rota and Checklists that way (November 2026), with no
migration; keep the old address as a route that redirects
(`OldServingLink`). It can also rename a page
(`nav_layout.labels`, path to name): the menu and dock, the search box and the page's
`PageHeader` say the new name — the heading at the page's own address only, never on
the dashboard (a greeting) or a page further in →
a step in `lib/tour.ts` for whoever should be shown it (the test holds
every step to a page and an anchor that exist, and every page to a step;
a page opened by a right goes in the `events` chapter's way, at the
bottom of the ladder, §8) →
a wash colour in its `WASH` map → `PageHeader` with a title and one line,
like every other page (no label over the title: DESIGN.md §10).

**A new kind of dashboard reminder** (something somebody must do, kept in
sight until done): a branch in `my_open_requests()` (0178, a new
migration replacing it) returning the same columns, and an entry in
`REMINDER_KINDS` in `lib/reminders.ts` — what it is called, where it
links, what the button says. `ReminderBanner` itself knows no kinds; a
kind the app does not list is left out rather than shown wrong.

**A new notification type**: add it to `NOTIFICATION_TYPES` *and* the map in
`notificationLink.ts` (the type is exhaustive, so a miss is a compile
error), add the same entry to `push-notify/index.ts`, then emit it from a
migration. Remember it will push.

**A new permission** is a cell in the church's grid (0133), not a role
named in a policy. In one migration: add its five catalog lines to
`permission_catalog` — one per profile, `reaches` narrowest first, the
default reproducing today's rule exactly — and have the policy ask
`public.may(auth.uid(), 'area.action', department_id, service_id, owner)`.
Keep every guard that is not about who (`service_has_finished`, a window
closing) outside `may()`. Then the same entry in `lib/permissions.ts`
`CATALOG`, a `key` on its row in `lib/permissionMatrix.ts`, and buttons
that ask `can()`. `permissionCatalog.test.ts` reads every migration and
fails if the two catalogs differ, or if a policy asks `may()` about a
capability nobody catalogued. Dry-run the old rule against `may()` for
every person, team and service before applying — 0133–0144's did, and
found none that differed.

A rule that is fixed on purpose (see above) is still a plain policy: write
it in a migration and add its row (without a key) to
`lib/permissionMatrix.ts`; an area with no key at all says why in `fixed`.
That page claims to describe the database; a capability missing from it
is the page starting to lie.

**A new app-wide setting**: first decide which kind it is
(`docs/configuration.md`). **A rule** the database must obey —
`app_settings` column with a check constraint in a migration →
`lib/appSettings.ts`. The column is Page by Page's (`settings.pages`)
unless the same migration names another room for it in
`app_setting_rooms()` (0277). **A preference only the screens read** — a key in
`lib/display.ts` (`DISPLAY_DEFAULTS` and `readDisplay`, which falls back
per key), no migration → read it with `useDisplay()`. Either way, **one
entry in `lib/settingsCatalog.ts`**: its name, one line, the long
explanation (behind "How this works"), the pages it moves (`affects`:
routes, or `BELL`/`ALERTS`/`APP`/`SERVICE_PAGES_REF`), and how to read and
write it. Page by Page shows it under its pages by itself — it is the
one room for a page's clocks, what it keeps and what it shows (Timings,
Data & Retention and Dashboard & Lists folded into it; do not bring a
second room for the same rows back). `settingsCatalog.test.ts` fails if a column or a display
key is missing from the catalog, or a page it names does not exist. Rooms
save through `useSettingsDraft(keys)`, which sends only the columns that
moved, so no room can undo another. A new clock needs its sentence in
`lib/lifespan.ts`. A control that is more than a row (the rota's tags, the
Giving links) keeps its own room, linked from its page in `PAGE_ROOMS`
(`lib/pageSettings.ts`).

**A new permission** also says which page it is about: its area's `pages`
in `lib/permissionMatrix.ts`, or its own `at` when the area spans several,
and a `short` name for the team-by-team grids. `settingsCatalog.test.ts`
checks every row lands on a page.

**A setting that is the whole church's, or the Owner's alone, has a room
instead of a page.** Give its catalog entry a `room` (`GENERAL_ROOM`,
`FEEDBACK_ROOM`): `SettingsRoomCard` draws the room from the catalog and
saves only its columns, Page by Page stops drawing it, and the page it
moves points to the room in `PAGE_ROOMS` (`ownerOnly` hides a pointer
nobody else could follow). The catalog test fails if a setting ends up
drawn twice or nowhere.

**One person can be refused one thing (0273).** `permission_blocks` (a
person, a capability) is asked by `may()` before every tier, so a block
wins over role, team and grant; `decide()` mirrors it through
`Holder.blocked`. Never the Owner; an Admin cannot be blocked, and a block
on somebody later made an Admin sleeps. Written only through
`set_permission_blocks()`, from Access & Privileges › By person. Only what
`blockableCapabilities()` offers — never opening a page, whose levels the
pages draw. A new rule that answers from somewhere other than `may()`
will not honour a block: say so there, or ask `may()`.

**A whole account can be blocked (0279), and that is a different thing.**
`account_blocks` stops one person using the app at all, Admins included
(an Admin only by the Owner); `may()` answers no to everything for them,
straight after the Owner's pass, and the hook turns their requests away.
The app's `decide()` does not mirror it and does not need to: a blocked
person never gets far enough to draw a button, and nobody else's answers
change. `may()`'s body is production's (`pg_get_functiondef`) plus that
one clause — the same rule as the hook: never rebuild it from an old
migration. A new way in that is neither the Data API, nor `may()`, nor
storage (a new edge function that acts for a person without asking
`may()`) has to ask `account_is_blocked()` itself.

**A right is no use behind a closed page.** `lib/pageNeeds.ts` reads the
changes waiting to be saved in Access & Privileges and names each one that
hands a role (Newcomer, Team Member, Pastor) something on a page that role
cannot open; the save review offers "Open the page for them too", which
adds the page's own capability to the same save. It only ever offers —
nothing is opened unasked. A page gated by something other than a `page.*`
capability must be told to it there (`/clock-in` by `clockin.view`).

**Every rule has one home: Access & Privileges › By page** (the Owner,
12 December 2026: "standardize things ... easier to use, understand and
update"). `components/AccessByPage.tsx` lists `SETTINGS_PAGES` in the same
groups, order and icons (`PAGE_GROUP_TONES` in `lib/pageGroups.ts`) as
Page by Page, and opens every page in one order: who can open it (the
level, where the page has one), one table of what each role may do (the
roles named once across the top; the Owner always may, so is no column),
team by team (`PageTeamAccess`), then the ways to one person and to the
page's settings. Copying one team's rules to another lives there too. Who
opens a page is said in the same words in both rooms (`opensSaying()`).
**Each page also carries its own part of it, at its foot**
(`components/PageControls.tsx`, `app.page_controls`, 0457; the Owner,
29 December 2026: "just like we see cards below showing settings for
access etc, i wanna introduce this for all the pages ... only accessible
to owner for now"). It draws the same editors and saves the same rows, so
it is a second door and not a second home: never write a rule or a
setting for it alone, and only the Owner gives the right.

**Page by Page holds a page's settings only** — its clocks, windows, what
it keeps and shows, and the planner's buttons — and one line per page
saying who opens it, linking to By page. Never put a rule cell back in
it: two editors of one rule is what the Owner asked to be rid of. The
Preview tab (`PageAccessCard`) and By team link to By page as well.

**A new way in** to a page or an action that the grid's cells and grants
do not hold — something Overwatch reads through its own pages
(`OVERWATCH_READS` in `lib/overwatch.ts`), a page that opens by a
capability (`openingFor()`) — is also said in `lib/personAccess.ts`, or
By person will tell an Admin somebody can't do what they can.

**A new Settings room**: an entry in `SETTINGS_GROUPS`
(`lib/settingsSections.ts`) with its glyph, tone, `needs` and — since
0277, always — its own `capability` (`settings.<room>`: eight catalog
lines in a migration, the same in `lib/permissions.ts` with `given()`, a
row under "Settings & the keys" in `lib/permissionMatrix.ts`), a child
route in `App.tsx`, and a pane export in `pages/SettingsPage.tsx`. If it
writes columns of `app_settings`, name them in `app_setting_rooms()`; if
it writes a table, that table's write policies ask
`may(auth.uid(), 'settings.<room>')`; if it lists rights by team and
person, map their prefix in `permission_room()`. The pane decides with
`can()`, never `isAdmin` or `isSuperAdmin`. The
shell draws its title and blurb, so the room itself starts with content,
not a heading. Then the tour: a step pointing at its tile
(`target: 'settings:/settings/<room>'`, in the chapter of whoever it is
out of the box — it is shown only to people the room opens to), or its
address in `ROOMS_LEFT_OUT` in `lib/tour.test.ts` with why it needs
none.

**A new question everybody must answer** (0301 is the model): the answer's
home (a closed column on `profiles`, or what is already kept elsewhere) →
`profile_gaps(user, form)` in a new migration, the question behind the
next form number, and `joining_form()` moved to it → `JoiningAnswers`, `missingAnswers`, `MISSING_TEXT`,
`toProfileRows` and `JOINING_FORM` in `lib/joining.ts` → its box on
`JoiningPage` (in `ORDER`, with `joiningFieldId`) and on the profile,
where it is never saved blank → a column in `SETUP_COLUMNS` and
`DETAIL_FIELDS` (`lib/gettingSetUp.ts`) so Settings › Onboarding shows who
has answered → who else may read it, said in the form's own words and in
the row of `lib/permissionMatrix.ts` that gives it → the tour's profile
step. Everybody meets the form the next time they open the app, so say
so in the pull request.

**A new standing** (a role somebody can hold, church-wide or on a team):
its name in `lib/roleNames.ts`, its column or cells in the grid (above),
**and its preview** — `ViewAs` in `AuthContext` with the narrowing that
makes the pages treat the Admin as one, `viewAsLabel`, a chip in
`AccountMenu`'s View as, the tour's View as step (§3, §5).

---

## 10. How to report what you did

There is **no `.env` here and the app cannot boot**, so a change cannot be
checked by eye. Say that plainly rather than implying you watched it work.
What you actually have is types, tests, the build, the compiled CSS in
`dist/`, and — through the Supabase tools — the live schema. Prefer
checking a claim against real output over reasoning about it, and state
what remains unverified.

Commits and PR descriptions explain **why**, in prose, at the length the
change deserves. Read the recent history for the tone.

## 11. The routine (how the work has been run)

So a session that starts from nothing works the way the last one did:

0. **Start with the open pull requests.** One call lists them. Any of
   Dependabot's that are open are this session's too (§1): read, tried,
   merged into `develop` with the gates run on the lot. None is the
   usual answer.
1. **Look before building.** Read the code a request touches, and the
   live data when the question is about something that happened (a test
   order, an event's address) — the answer is often there, as with the
   "missing" payment that a 100% promo code had made free.
2. **Say the plan in a few lines first** when there is a real choice
   (a new right, who sees a link, what a delete does), make sensible
   defaults and name them, and stop only for decisions that are the
   Owner's: what a person may see, money, anything sent to people.
3. **Build it whole**: migration (through §7's three gates), the lib, the
   pages, tests for each behaviour and for each right, the docs here —
   and the two things that are about the change rather than in it: **the
   tour's steps** on every page it touched (§5), and **every preview** in
   View as, read role by role (§3).
4. **Gates** (§2), then a **stub browser** run of anything a person sees
   (`frontend/.claude/skills/verify/`, or a Playwright script against
   `vite preview` of a build with `VITE_SUPABASE_URL=http://supabase.test`)
   — read the screenshots, at phone and desktop width, light and dark.
5. **Commit to `develop`, push, open the PR to `main`** — but only once
   every migration and function it needs is on production (§1). One PR at
   a time: a new piece waits for the last to merge.
6. **Watch it to deployed**: subscribe to the PR, and confirm the live
   `BUILD_ID` (§7). Then tell the Owner, briefly, what changed and what is
   still unverified (§10) — the camera, real uploads and emails cannot be
   checked here.
7. **Keep the documentation current** (`documentation/README.md`): the page
   that describes what changed, in the same commit, and after a migration
   the facts read again. CI's `documentation` job fails on a page, a
   Settings room, a right, a notification, a server function or a table
   that nothing there names; it cannot tell that a sentence has gone
   stale, so that is read by whoever made the change. The repository is
   public: nothing private goes in it.
8. **Keep this file current** in the same commit as the change it
   describes; the vocabulary table (§3) carries what each table and
   function is for, §8 every trap that cost a real bug. The tour is kept
   the same way, and for the same reason: the people it is for cannot
   tell that it has fallen behind.

## 12. The skills installed in this repo

`.claude/skills/` holds thirteen skill sets copied in at a pinned commit, each
with a `SOURCE.md` saying where it came from, its licence and what was
left out: `superpowers`, `mattpocock-skills`, `ponytail`, `caveman`,
`impeccable`, `hallmark`, `unslop`, `i-have-adhd`, `brag`, `headroom`, `graphify`,
`security-audit` and `skillspector` (beside `rim-toolbox`, `verify-work` and
`frontend/.claude/skills/verify`, which are this repository's own). All were compared with their upstreams
on 26 November 2026; each `SOURCE.md` says what was found. All but
`graphify` and `security-audit` are plugin folders: they load as
`<set>@skills-dir` and their skills are called `<set>:<skill>`.

**Read the `rim-toolbox` skill before picking one.** It says which skill
fits which job here and, more to the point, where these skills are
overruled: they were written for other projects, and several say MUST
about things this file forbids (making a branch, opening a PR, writing a
one-line commit). This file wins; `rim-toolbox` lists the collisions.

- **`verify-work` before saying anything is done** (the Owner, 22 December
  2026: "Done? Prove it."): run it, press what was touched, try it offline,
  empty and hostile, show the output itself, and say what was skipped.
- **A skill is scanned before it comes in** (the Owner, 3 December 2026):
  `skillspector:skill-inspector`, NVIDIA's SkillSpector static scan
  (`skillspector scan <dir> --no-llm`, installed with `uv tool install` as
  its `SOURCE.md` says) and then a reading of every HIGH or CRITICAL
  finding in its source. A static scan of instructions flags words, so the
  score is never the verdict on its own.
- **A browser Claude can drive: the Playwright MCP server** (the Owner,
  12 December 2026: "Install the playwright mcp"). `.mcp.json` starts it
  through `scripts/playwright-mcp.sh`, pinned (`@playwright/mcp@0.0.87`),
  headless, its profile in memory. In a cloud session it is pointed at the
  Chromium already in `/opt/pw-browsers`, an older build than its own
  Playwright wants and the only one there (downloads are off), with no
  sandbox as root; elsewhere it finds its own. It loads when a session
  starts, so a session that added it sees its tools from the next one. It
  is for looking at a page and pressing things by hand; the sweep
  (`frontend/.claude/skills/verify`) stays the check before a pull request.
  The app cannot be signed in to from here (no `.env`; CLAUDE.md's
  seventh), so on the live site it reaches the pages anybody may open.
- **`ecc` is a plugin and not a folder here** (the Owner, 25 December
  2026). `.claude/settings.json` names its marketplace and turns it on; a
  machine that has not got it runs `claude plugin install ecc@ecc --scope
  project --config hooks_enabled=false`. Scanned at `88e768f5` (v2.2.3):
  no CRITICAL, 177 HIGH, and those read were documentation quoting a
  command, or its own tests. Its hooks stay off: about thirty of them run
  on every tool call and one writes to `~/.claude`. `rim-toolbox` says
  which of its 329 skills are for here.
- **Nothing is fetched when a session starts.** To take a newer version
  of a set, copy the new commit in, read the difference, and update its
  `SOURCE.md`. Their auto-running hooks are left out on purpose; the one
  exception is ponytail's, which its panel needs and which were read
  first (they run `git ls-files` and write flag files; no network).
- **Two panels sit above the prompt**: ponytail's own, and caveman's,
  which is written here (`.claude/skills/caveman/hooks/band/`, with tests
  in `tests/`: `claude plugin validate` and `claude plugin test` on that
  folder). Caveman starts off; a mode shapes chat replies only, never
  anything that is kept. **Do not remove caveman.** It was taken out on
  21 November 2026, on a guess at which skill the Owner had asked to be
  rid of, and put back the same day at their word: "Don't remove
  caveman. We need it." A request to remove a skill that does not name
  one that is installed is a question to ask, not a guess to act on.
- **`brag` makes a short video about the app** (`brag:brag`, with
  Hyperframes; `brag:brag-slim` without). It works outside the
  repository — the session's scratch directory, never `brag-output/` here
  (ignored all the same) — and only a finished video the Owner asks to
  keep is copied in, to `docs/video/` with its poster and the caption in
  that folder's README. It is made from the built app in Chromium on
  `/verify`'s fixtures, so **every name on screen is made up**; nothing
  from the live church goes into a video but its App Logo, which the
  live site hands to anybody (`/manifest.webmanifest` names the icon;
  the fixtures' `app_settings` row and a stubbed signed link put it in
  the header). Hyperframes is not installed
  by this repo: `.claude/skills/brag/SOURCE.md` says how to run it with
  its telemetry off, and which of its commands send things off the
  machine and are never run. The bundled music is CC BY 4.0 and wants
  its credit wherever the video is posted.
- **`unslop` and `impeccable` judge the app against its own design
  system; they do not replace it** (the Owner asked for both to be run
  over the whole app, November 2026). `unslop:unslop` lists the signs of
  a screen nobody designed; here its own rule for a product with a real
  brand applies — polish mode: fix what the audit finds, keep the
  palette, the type and the layout. `impeccable`'s detector is the
  mechanical half: `.claude/skills/impeccable/skills/impeccable/scripts/impeccable
  detect --json frontend/src` (it was four findings and is one: the
  dashed label strip on the stage plan, which is a drawing). It is at
  4.11.1 (26 November 2026); 4.10.0 added `foundations`, a checklist of a
  project's basics, and 4.11 an account that reports can be sent to,
  which is never signed in to here (`impeccable login` is not run); its one "secret" here is Svix's published example in
  a test, not a key (`SOURCE.md` says more). Three things
  both skills call tells were **this design system's own choices**, so
  they were put to the Owner rather than changed: the small capital label
  above a page title, capitals on labels and pills, and the Dashboard's
  greeting. The Owner dropped the first two and kept the greeting — so
  `PageHeader` takes `back`, `status` and `context` and no label for the
  section, `text-eyebrow` and `Pill` are sentence case at 12px, and
  **nothing new is set in capitals with CSS** (data is the exception: a
  postcode, a code; and the stage plan's own labels). A choice of that
  kind is still the Owner's the next time a skill raises one. What a pass
  may fix without asking is drift from `DESIGN.md` itself: a curve that
  is not `--ease-glide`, a glow, a stripe down one side of a card, a size
  or a tracking written by hand where a token exists.
  A second pass (24 November 2026, polish mode again at the Owner's
  word) looked at every route — 65 signed in, 6 signed out — in dark and
  light, at 360, 390 and 1280, and fixed only drift: emoji and typed
  symbols standing in for icons (🎂 💍 🎙 ✉ ✓ ✕ ↶ ↺, and the ✦ sparkle
  that stood for the assistant, the tour, an improvement and what's new)
  became line icons from `components/icons.tsx`, each the thing it
  means; "Coming soon !!!" lost its marks; a label naming the section
  over each Settings room's title went; the team checklist page got a
  `PageHeader` in the app's words ("Media checklist", the service and its
  day as `formatServiceDay` says it), not "Media Department Prep" over
  "English Service Service — 2026-12-01";
  a team's page lost its corporate line and Title Case headings; the
  RIM mark is one flat blue, not a gradient tile, and the installed
  icons, the favicon (Vite's own until then) and `offline.html` match
  it. The greeting, the pills, the washes and the radii were left as
  the Owner chose them.
  A third pass (24 November 2026, "run impeccable audit on every page
  too", then "fix everything the audit finds") ran axe-core and the
  detector over CDP on all 63 routes plus the signed-out ones, dark and
  light, at 1280 and 390 (`detect --cdp <port> --json` against the
  verify preview reads the page as drawn, which the file scan cannot).
  What it changed: the blue under white text is `primary` `#0071e3`
  (white on `#0a84ff` is 3.64:1 and was on every page); pinch-to-zoom
  is a switch in the account menu and Settings › Appearance, off by
  default and per browser (the Owner's word: everyone gets the choice,
  and the app holds still until they make it — so axe's meta-viewport
  finding stands for the default, on purpose); a link
  inside a sentence is underlined; a paragraph stops at 60ch (about 75 letters) with
  `text-wrap: pretty`; body-lg is 17/23; team washes are worked out per
  colour and theme so faint text on them keeps 4.5:1, and `inkOn` picks
  by WCAG contrast; a toned segment on dark says its colour with a dot;
  scroll boxes for tables are focusable, labelled regions; no heading
  level is skipped. **Kept, at the Owner's word or as this system's own
  shape:** the ambient wash (the detector's "radial halo"), panels
  nested in tiles, a calendar's repeated day text, and the em dashes of
  the house voice. The detector's "AI palette" was the fixtures' purple
  team colour, not the app's.
- **Long, repetitive output goes through `scripts/hr`, every time.** The
  Owner asked for Headroom to be installed and "always" used (23
  November 2026). Headroom makes what a model is sent smaller, and
  `scripts/hr <command>` (or `<command> | scripts/hr`) is how this
  repository uses it: it runs the command and prints its output through
  Headroom, before the output is read, which is the only place there is
  anything to save. **Use it for** rows read from the database (the
  Management API's JSON, an MCP `execute_sql` saved to a file), a CI
  job's log, the local database build (`cidb`), and any build or install
  log that runs to hundreds of lines. Measured here: rows as JSON come
  out about half the size as a table with every row kept; a log that
  repeats itself goes from 20,000 tokens to about 100 with the error
  line kept. **It does nothing for** this repo's test output, `git log`,
  a diff, source code or prose (0% on each, measured), so those are
  still cut with `tail` and `grep` as before; `hr` prints them untouched
  rather than pretend. **What it promises**: the command's own exit
  code; the whole output kept in a file, named on the last line; the
  output untouched when Headroom would save less than a tenth, or is not
  installed (one line on stderr says how: `uv tool install --python 3.13
  "headroom-ai==0.45.0"`); and Headroom run with its usage beacon off and
  its network off. **A gate's verdict is its exit code and its totals
  line, never the smaller text**: Headroom keeps errors and the odd ones
  out but may leave rows out of a long table, so when the answer is in
  the detail, read the file. **Headroom's proxy, hooks, band and MCP
  server are not installed**, and `.claude/skills/headroom/SOURCE.md`
  says why: the proxy is the part that would work without being asked,
  and a cloud session cannot be started behind it from inside a
  repository. On a computer of their own it is the Owner's one command
  (`headroom wrap claude`, beacon off). The `headroom:headroom` skill is
  for adding `compress()` to an app, which this one has not needed.
- **The code graph is not committed.** `graphify extract . --code-only`
  then `graphify cluster-only . --no-label` rebuilds `graphify-out/` in
  about twenty seconds with no model calls (`pip install
  "graphifyy[sql]"` first in a fresh container). `.graphifyignore` keeps
  the copied skills and built output out of it.
