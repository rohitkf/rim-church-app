---
title: Live updates
description: What arrives on an open screen without refreshing, how it gets there, who is shown as online, and what the app does when the live line is down.
sidebar:
  order: 3
---

When somebody changes something, everybody else who has that page open sees it change within a second or so. Nobody presses refresh. This page says how, and lists every table that does it.

## The idea in short

The database never sends out **what** changed. It only says **which table** changed. Each open app then asks again for what it is showing, in the normal way, and gets back only what that person may see.

This keeps two things simple. Nothing private travels on the live line, because the message is only a table's name. And there is one set of rules about who sees what, not a second set for live updates.

```mermaid
sequenceDiagram
  participant A as "Phone of whoever makes the change"
  participant D as "Database"
  participant L as "Live line"
  participant B as "Everybody else's open app"
  A->>D: "Save a rota place"
  D->>D: "The row rules allow it, and it is saved"
  D->>L: "The table rota_assignments changed"
  L->>B: "The table rota_assignments changed"
  B->>B: "Wait a moment, in case more follows"
  B->>D: "Ask again for what is on screen"
  D->>B: "The rows this person may see"
```

## The channels

A channel is a named line that apps can listen to. There are three kinds, and all of them are private: you have to be signed in, and the database checks a rule before it lets anybody listen.

| Channel | What travels on it | Who may listen | When it is open |
| --- | --- | --- | --- |
| `live` | The name of a table that changed. Also who has the app open now | Everybody signed in whose account is not blocked | The whole time the app is on screen |
| `notifications:` and the person's own id | Each new notification for that person, with its words | Only that person, if not blocked | As long as the app is open, on screen or not |
| `prayer` | "Something changed", with nothing else | Everybody signed in | Only while the [Prayer Requests](/screens/prayer-requests) page is open |

The app cannot send a table's name or a notification on these lines. Only the database does. The single thing an app may send is that its owner is here, on `live`.

### Why notifications have their own

The bell needs the words of the notification, not only the news that there is one, because the app may have to show it as a system notification when it is not in front. So each one is sent, whole, on a line that only its owner can hear. See [The bell](/screens/notifications-bell) and [Phone notifications](/messages/phone-push).

### Why prayer has its own

The tables behind prayer cannot be read directly by anybody. They are read through functions that leave out who asked when a request is anonymous. So they are kept off the shared list, and their line says only "something changed", not even which table.

## How a change travels

### In the database

134 tables carry a trigger (a small piece of work the database does by itself after a change) that speaks on `live`. It is called after the table with `_live` on the end. The six prayer tables have one of the same kind for their own line. It runs once for each command, not once for each row. So a job that changes 50 rows in one go sends one message, not 50.

If the message cannot be sent, the trigger says nothing and the save goes through. Saving always matters more than telling.

### In the app

1. The app keeps a list that says, for each table, which pieces of kept data come from it.
2. When a table's name arrives, those pieces are marked as out of date.
3. The app waits 120 thousandths of a second for more messages, so a burst becomes one round of asking. On the prayer line it waits 250.
4. Whatever is on screen is fetched again straight away. The rest is fetched when somebody next opens it.

The list in the app and the triggers in the database are held to be the same by a test. A table added to one and not the other fails the checks before release.

### When the app is put away

A minute after the app goes out of sight, it lets `live` and `prayer` go. This saves the church's allowance of messages. When it comes back into view, it opens them again and treats everything as out of date, so nothing missed in between stays wrong on screen.

The notification line is kept, because its use is to show something while the app is not in front. A phone may still put a page in the background to sleep, and then only a [phone notification](/messages/phone-push) reaches it.

## Who is online

Beside every person's name in the app there can be a small sign:

| Sign | Means |
| --- | --- |
| A filled green dot, **Online** | They have the app open now, on some device |
| A grey ring, **Offline** | They do not |
| No sign | This device cannot tell: it has no signal, or has not joined the live line yet |

Being online means being on the `live` line, and nothing more. It is not written down anywhere, so there is no record of when anybody used the app. Somebody who puts the app away turns grey about a minute later. Two people who share exactly the same name get no sign where the app only has the name to go by.

## When the live line is down

A bad signal, a sleeping phone or a fault in the live service only makes things slower to appear. Nothing depends on the live line to be correct.

```mermaid
flowchart TD
  A["Something changed"] --> B{"Is the live line up?"}
  B -->|"Yes"| C["Seen within about a second"]
  B -->|"No"| D{"Does this part of the app look again by itself?"}
  D -->|"Yes"| E["Seen at its next look, from 5 seconds to a few minutes"]
  D -->|"No"| F["Seen when the app comes back into view, or the page is opened again"]
```

- **Coming back to the app** fetches again whatever is on screen.
- **Going back to a page** the browser had kept fetches again too.
- **A failed fetch** is tried once more by itself.
- **Some parts look again on a timer**, live line or not, because time itself changes them:

| Part of the app | Looks again every |
| --- | --- |
| An alert across the top of the app | 60 seconds |
| A notice across the top of the app | 2 minutes |
| The Dashboard's reminders | 60 seconds |
| The Dashboard's clock-in panel | 60 seconds |
| Requests to be clocked in | 5 seconds while an address is still being found, otherwise 60 seconds |
| The Dashboard's card about being on your way | 30 seconds for who is coming, 60 for whether you can clock in yet |
| Who is on their way, on [Arrivals](/screens/arrivals) | 30 seconds |
| Who is still to come on [Clock In](/screens/clock-in), for today | 60 seconds |
| The list on Clock In, while an address is still being found | 5 seconds, for about two minutes |
| [Prayer Requests](/screens/prayer-requests) | 60 seconds |
| Whether [Reception](/screens/reception) is locked | 20 seconds, where it is watched |
| Whether a closed app or a blocked account is open again | 60 seconds |
| Whether a database that is behind the app has caught up | 15 seconds |
| Whether there is a new version of the app | 2 minutes |
| The weather | 15 minutes |
| The link to a team's handbook | 4 minutes, because a link lasts five |

The [offline pages](/build/offline-and-install) explain what can be seen with no signal at all.

## Pages with nobody signed in

The live lines are for people who are signed in. The public pages, such as [registering for an event](/screens/register-form), [a ticket](/screens/ticket) and [the state of a claim](/screens/claim-status), do not listen. They fetch when they are opened and when the reader comes back to them. The ticket page also looks again for a short while to see whether the email arrived.

## Every live table

The first column is the table. The second is what refreshes when it changes. The screens named are the main ones. Anything else showing the same data follows too.

### Dashboard

| Table | What refreshes |
| --- | --- |
| [`celebration_wishes`](/database/dashboard#celebration_wishes) | The number of wishes on a birthday or anniversary, on the Dashboard |
| [`onboarding`](/database/dashboard#onboarding) | The tour and what's-new notes a person has seen, and the list of who has seen them |

### Calendar

| Table | What refreshes |
| --- | --- |
| [`church_events`](/database/calendar#church_events) | Calendar and events |

### Services

| Table | What refreshes |
| --- | --- |
| [`services`](/database/services#services) | Lists of services everywhere: Dashboard, Service Planner, Team Rota, Availability, Search, and the reminders |
| [`service_sessions`](/database/services#service_sessions) | The running order, the planner, the Countdown, start times, and the sessions somebody is on |
| [`service_session_assignees`](/database/services#service_session_assignees) | Who is taking each session, and a person's own sessions on the Dashboard |
| [`session_person_notes`](/database/services#session_person_notes) | A note for one person about their session |
| [`service_session_comments`](/database/services#service_session_comments) | A Pastor's comments on a session |
| [`service_series`](/database/services#service_series) | Repeating services in the planner |
| [`service_templates`](/database/services#service_templates) | Service Templates |
| [`service_template_sessions`](/database/services#service_template_sessions) | Service Templates |
| [`service_template_descriptions`](/database/services#service_template_descriptions) | What a template says to do in each session: templates, the running order and the Dashboard |
| [`service_template_follows`](/database/services#service_template_follows) | Which sessions of a template take their leaders from a rota |
| [`session_kinds`](/database/services#session_kinds) | The list of kinds of session to pick from |

### Songs

| Table | What refreshes |
| --- | --- |
| [`set_list_items`](/database/songs#set_list_items) | Set Lists |

### Stage

| Table | What refreshes |
| --- | --- |
| [`stage_layouts`](/database/stage#stage_layouts) | Stage Layout |
| [`stage_blocks`](/database/stage#stage_blocks) | Every block as it is moved, named or coloured |
| [`stage_comments`](/database/stage#stage_comments) | Comments on a layout |
| [`stage_layout_log`](/database/stage#stage_layout_log) | The layout's history |
| [`stage_areas`](/database/stage#stage_areas) | The areas a stage is divided into |
| [`stage_templates`](/database/stage#stage_templates) | Saved stage templates |
| [`stage_template_requests`](/database/stage#stage_template_requests) | Asking for a layout to be saved as a template |
| [`stage_move_requests`](/database/stage#stage_move_requests) | Asking to move a locked block |

### Rota

| Table | What refreshes |
| --- | --- |
| [`rota_assignments`](/database/rota#rota_assignments) | Team Rota, the Dashboard, checklists for the day, the rota under a running order, Search, and what a person has access to |
| [`guest_rota_assignments`](/database/rota#guest_rota_assignments) | The same, for a guest who has no account |
| [`rota_tags`](/database/rota#rota_tags) | The tags that can be put on a place in the rota |
| [`rota_assignment_tags`](/database/rota#rota_assignment_tags) | Tags on a place in the rota |
| [`rota_release_requests`](/database/rota#rota_release_requests) | Asking to be taken off the rota |
| [`department_call_times`](/database/rota#department_call_times) | Call times |
| [`department_role_permanents`](/database/rota#department_role_permanents) | Who is always on a role |
| [`service_rota_teams`](/database/rota#service_rota_teams) | Which teams are shown under a running order |

### Availability

| Table | What refreshes |
| --- | --- |
| [`availability`](/database/availability#availability) | Availability, the rota's list of who can serve, the Dashboard and the reminders |
| [`availability_change_requests`](/database/availability#availability_change_requests) | Asking to change an answer after answers closed |
| [`availability_history`](/database/availability#availability_history) | The history of an answer |
| [`guest_availability`](/database/availability#guest_availability) | Answers given for a guest |
| [`guest_availability_history`](/database/availability#guest_availability_history) | The history of those |

### Checklists

| Table | What refreshes |
| --- | --- |
| [`checklists`](/database/checklists#checklists) | Checklists |
| [`checklist_items`](/database/checklists#checklist_items) | Each tick, and how far a team has got on the Dashboard |
| [`checklist_final_approvers`](/database/checklists#checklist_final_approvers) | Who gives the final approval |
| [`rota_checklist_progress`](/database/checklists#rota_checklist_progress) | What each person on the rota has ticked for their role |
| [`department_role_checklist_items`](/database/checklists#department_role_checklist_items) | What a role has to do |
| [`service_team_readiness`](/database/checklists#service_team_readiness) | Whether a team is ready |
| [`service_debriefs`](/database/checklists#service_debriefs) | Debriefs |
| [`service_debrief_items`](/database/checklists#service_debrief_items) | Debriefs |
| [`service_issues`](/database/checklists#service_issues) | Issues |

### Clock in

| Table | What refreshes |
| --- | --- |
| [`clock_ins`](/database/clockin#clock_ins) | Clock In, Arrivals, and who is still to come on the Dashboard |
| [`clock_in_history`](/database/clockin#clock_in_history) | The history of a clock-in |
| [`clock_in_requests`](/database/clockin#clock_in_requests) | Requests to be clocked in |
| [`clock_in_place`](/database/clockin#clock_in_place) | Where church is on the map |
| [`attendance`](/database/clockin#attendance) | Who turned up |

### Teams

| Table | What refreshes |
| --- | --- |
| [`departments`](/database/teams#departments) | Teams, a team's page, Search |
| [`team_groups`](/database/teams#team_groups) | Teams: the headings teams are kept under |
| [`department_members`](/database/teams#department_members) | Who is on a team, everywhere that is shown |
| [`department_guests`](/database/teams#department_guests) | Guests on a team, on the team's page, the rota and Availability |
| [`department_roles`](/database/teams#department_roles) | The roles of a team |
| [`department_role_groups`](/database/teams#department_role_groups) | How a team's roles are grouped |
| [`team_join_requests`](/database/teams#team_join_requests) | Asking to join a team |
| [`guests`](/database/teams#guests) | The list of guests |

### Talk

| Table | What refreshes |
| --- | --- |
| [`messages`](/database/talk#messages) | The message board, and Search |
| [`team_messages`](/database/talk#team_messages) | Team chat |
| [`church_updates`](/database/talk#church_updates) | Church Updates |
| [`church_feedback`](/database/talk#church_feedback) | Church Feedback |
| [`announcements`](/database/talk#announcements) | An alert on screen, and the record of sent alerts |
| [`activity`](/database/talk#activity) | The activity feed |
| [`team_polls`](/database/talk#team_polls) | Polls, and the reminder to answer one |
| [`team_poll_options`](/database/talk#team_poll_options) | The options of a poll |
| [`team_poll_votes`](/database/talk#team_poll_votes) | The bars of a poll as people vote |
| [`team_poll_answers`](/database/talk#team_poll_answers) | Answers written in words |
| [`team_poll_option_notes`](/database/talk#team_poll_option_notes) | A note under an option |

### People

| Table | What refreshes |
| --- | --- |
| [`profiles`](/database/people#profiles) | People's names and details wherever they are listed |
| [`user_roles`](/database/people#user_roles) | Who has which role, and what the page offers them |
| [`invitations`](/database/people#invitations) | Invitations waiting |
| [`account_blocks`](/database/people#account_blocks) | Whether an account is blocked, on the People page and for the person |
| [`ownership_transfers`](/database/people#ownership_transfers) | Handing the app to a new Owner |

### Families

| Table | What refreshes |
| --- | --- |
| [`households`](/database/families#households) | Families |
| [`household_members`](/database/families#household_members) | Families, and anniversaries on the Dashboard |
| [`family_link_requests`](/database/families#family_link_requests) | Asking to be joined to a family |
| [`dbs_details`](/database/families#dbs_details) | DBS Checks |

### Registrations

| Table | What refreshes |
| --- | --- |
| [`registration_orders`](/database/registrations#registration_orders) | Registrations and Reception, as orders come in |
| [`registration_events`](/database/registrations#registration_events) | Registrations: the events |
| [`registration_event_dates`](/database/registrations#registration_event_dates) | Registrations: their dates |
| [`registration_event_agenda`](/database/registrations#registration_event_agenda) | Registrations: what happens on the day |
| [`registration_ticket_types`](/database/registrations#registration_ticket_types) | Registrations: kinds of ticket |
| [`registration_promo_codes`](/database/registrations#registration_promo_codes) | Registrations: discount codes |
| [`registration_invites`](/database/registrations#registration_invites) | Registrations: invites |

### Expense claims

| Table | What refreshes |
| --- | --- |
| [`expense_claims`](/database/claims#expense_claims) | Expense Claims and the reminders |
| [`expense_claim_items`](/database/claims#expense_claim_items) | The lines of a claim |
| [`expense_claim_files`](/database/claims#expense_claim_files) | Its receipts |
| [`expense_claim_events`](/database/claims#expense_claim_events) | Its history |
| [`expense_claim_categories`](/database/claims#expense_claim_categories) | The church's categories |
| [`expense_claim_email_to`](/database/claims#expense_claim_email_to) | The addresses a person's own claim notifications are emailed to |
| [`expense_claim_file_emails`](/database/claims#expense_claim_file_emails) | Whether the files of a claim have been emailed |

### Purchases

| Table | What refreshes |
| --- | --- |
| [`purchase_requests`](/database/purchases#purchase_requests) | Purchase Requests and the reminders |
| [`purchase_request_files`](/database/purchases#purchase_request_files) | Their files |
| [`purchase_request_events`](/database/purchases#purchase_request_events) | Their history, and the reminders |

### The church card

| Table | What refreshes |
| --- | --- |
| [`church_cards`](/database/church-card#church_cards) | Church Card Tracker |
| [`church_card_events`](/database/church-card#church_card_events) | Church Card Tracker: the record |
| [`church_card_offers`](/database/church-card#church_card_offers) | Church Card Tracker, and the reminders on the Dashboard |

### Newcomers

| Table | What refreshes |
| --- | --- |
| [`newcomers`](/database/newcomers#newcomers) | The Newcomers list |
| [`newcomer_form`](/database/newcomers#newcomer_form) | Register: the QR code, and what the form says |

### Staff and guest pastors

| Table | What refreshes |
| --- | --- |
| [`church_staff`](/database/staff-guests#church_staff) | Staff Rota |
| [`staff_shifts`](/database/staff-guests#staff_shifts) | Staff Rota |
| [`staff_weeks`](/database/staff-guests#staff_weeks) | Staff Rota |
| [`guest_pastors`](/database/staff-guests#guest_pastors) | Guest Pastors |
| [`guest_pastor_visits`](/database/staff-guests#guest_pastor_visits) | Guest Pastors: visits |
| [`guest_pastor_talks`](/database/staff-guests#guest_pastor_talks) | Guest Pastors: when they speak |
| [`guest_pastor_money`](/database/staff-guests#guest_pastor_money) | Guest Pastors: money |
| [`guest_pastor_files`](/database/staff-guests#guest_pastor_files) | Guest Pastors: files |
| [`guest_pastor_mail`](/database/staff-guests#guest_pastor_mail) | Guest Pastors: emails sent |

### Giving

| Table | What refreshes |
| --- | --- |
| [`giving_page`](/database/giving#giving_page) | Giving |
| [`giving_links`](/database/giving#giving_links) | Giving: the links |
| [`giving_bank_accounts`](/database/giving#giving_bank_accounts) | Giving: the bank accounts |
| [`givers`](/database/giving#givers) | Giving Records |
| [`gifts`](/database/giving#gifts) | Giving Records |
| [`gift_reports`](/database/giving#gift_reports) | What a giver says they gave |
| [`gift_aid_declarations`](/database/giving#gift_aid_declarations) | Gift Aid declarations |
| [`gift_aid_claims`](/database/giving#gift_aid_claims) | Gift Aid claims |
| [`giving_collections`](/database/giving#giving_collections) | Small donations |
| [`giving_small_claims`](/database/giving#giving_small_claims) | Claims for small donations |

### Pastoral care

| Table | What refreshes |
| --- | --- |
| [`call_requests`](/database/pastoral#call_requests) | Call Requests and the reminders |
| [`call_request_events`](/database/pastoral#call_request_events) | The history of a call request |
| [`call_categories`](/database/pastoral#call_categories) | What a call can be about |
| [`diary_entries`](/database/pastoral#diary_entries) | Pastor's Diary |
| [`diary_bookings`](/database/pastoral#diary_bookings) | Meetings asked for |

### Inventory

| Table | What refreshes |
| --- | --- |
| [`inventory_items`](/database/inventory#inventory_items) | Inventory, a team's inventory, a scanned item |
| [`inventory_categories`](/database/inventory#inventory_categories) | The categories |
| [`inventory_events`](/database/inventory#inventory_events) | The history of an item |
| [`inventory_documents`](/database/inventory#inventory_documents) | Its papers |

### Permissions

| Table | What refreshes |
| --- | --- |
| [`role_permissions`](/database/permissions#role_permissions) | What every role may do. The page changes for people as it is saved |
| [`department_permissions`](/database/permissions#department_permissions) | A team's own rules |
| [`permission_grants`](/database/permissions#permission_grants) | Something given to one person or one team |
| [`permission_blocks`](/database/permissions#permission_blocks) | Something taken from one person |

### Notifications

| Table | What refreshes |
| --- | --- |
| [`notifications`](/database/notifications#notifications) | The reminders on the Dashboard. The bell itself has its own line |

### The app itself

| Table | What refreshes |
| --- | --- |
| [`app_settings`](/database/platform#app_settings) | Every setting: the menu, the look, the limits, the reminders |
| [`app_notices`](/database/platform#app_notices) | Notices, and whether the app is closed |
| [`app_feedback`](/database/platform#app_feedback) | Feedback about the app |

## What is not live

The other 41 tables do not speak on the shared line. Six have the line for prayer, and 35 have none.

| Why | Tables |
| --- | --- |
| They have a line of their own, for prayer | `prayer_requests`, `prayer_responses`, `prayer_updates`, `prayer_assignments`, `prayer_lists`, `prayer_list_items` |
| No app may read them directly; the database keeps them for its own work | `clock_in_geocode_calls`, `clock_in_geocoder`, `clock_in_reminded`, `expense_claim_copies`, `expense_claim_payee_news`, `profile_completions`, `purchase_inventory_later`, `registration_order_undos`, `request_keys`, `schema_migrations`, `staff_mail` |
| They nearly always change together with something that is live, so the page is told by that | `registration_order_tickets`, `registration_check_ins`, `church_event_series` |
| They change rarely, or matter mostly to the person who is changing them, or are looked at on a timer | `app_owner`, `church_card_codes`, `client_errors`, `dbs_log`, `export_emails`, `guest_open_link`, `health_events`, `location_access`, `on_my_way`, `permission_catalog`, `permission_changes`, `permission_roles`, `profile_sensitive`, `push_preferences`, `push_subscriptions`, `reception_event_limits`, `reception_lock`, `recycle_bin`, `registration_messages`, `registration_refund_details`, `songs` |

For these, the page shows what is true when it is opened or comes back into view.

## How much it uses

The live service carries about 9,000 messages a day, about 3 MB. The platform keeps them for a few days and drops them itself, so they stay at about 12 MB and do not grow.

## Source files

- `frontend/src/lib/liveTables.ts`
- `frontend/src/lib/useLiveData.ts`
- `frontend/src/lib/usePrayerLive.ts`
- `frontend/src/lib/online.ts`
- `frontend/src/components/Named.tsx`
- `frontend/src/components/AppShell.tsx`
- `frontend/src/components/NotificationsBell.tsx`
- `supabase/migrations`
