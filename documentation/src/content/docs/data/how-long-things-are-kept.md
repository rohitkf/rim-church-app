---
title: How long things are kept
description: Every table and every kind of file, whether it is kept or cleared, when, by what, and what goes with it.
sidebar:
  order: 1
---

The app clears most of what it holds by itself. A service and everything about it is gone two weeks after the day. Records of money, people, equipment and songs stay until somebody removes them.

This page covers all 175 tables of the database and all 10 places files are kept. A **table** is one kind of record, such as "services" or "songs". Start with the two lists, [Kept for ever](#kept-for-ever) and [Clears itself](#clears-itself). Every table is in one of them: 104 are kept, 66 clear, and 5 are in both because it depends on the record. The full tables, area by area, are further down.

There are five ways something can go:

| Way | What it means |
|---|---|
| By time | A timed job, which is a piece of work the database does by itself at a set time, deletes what is old enough |
| With its parent | A record that belongs to another goes when that other one goes. Database people call this a **cascade** |
| By hand | Somebody presses a button to delete it |
| By an event | Something else happens that ends its use. An answered family request is one |
| By **Erase data** | A big clear-out done on purpose, from [its own settings page](/settings/erase-data) |

Only six kinds of thing can be put back after they are deleted by hand. They are on [Recently deleted](/data/recently-deleted). Nothing that a timed job clears can be put back.

## Kept for ever

"For ever" means that no clock removes them. Most can still be deleted by hand, by somebody who may, and [the full tables](#every-table) say how. A record that belongs to a person's account goes when the account is removed.

| Kind | What stays | Tables |
|---|---|---|
| **People** | Accounts, profiles, roles, invitations, blocked accounts, when somebody finished the joining form, who the Owner is, and offers to hand the app over | `profiles`, `profile_sensitive`, `profile_completions`, `user_roles`, `invitations`, `account_blocks`, `app_owner`, `ownership_transfers` |
| **Families and DBS** | Families, the people in them, DBS details and what happened to those | `households`, `household_members`, `dbs_details`, `dbs_log` |
| **Teams** | Teams, the groups they are kept under, who is in them, their roles and role checklists, who holds a role for good, arrival times, requests to join, rota tags, the final approvers, and the guest list | `departments`, `team_groups`, `department_members`, `department_roles`, `department_role_groups`, `department_role_permanents`, `department_role_checklist_items`, `department_call_times`, `team_join_requests`, `rota_tags`, `checklist_final_approvers`, `guests`, `department_guests` |
| **Expense claims** | Claims with their items, receipts and history, the categories, other addresses for copies, and who was emailed a receipt | `expense_claims`, `expense_claim_items`, `expense_claim_files`, `expense_claim_events`, `expense_claim_categories`, `expense_claim_email_to`, `expense_claim_file_emails` |
| **Purchase requests** | Requests and wishes, with their files and history | `purchase_requests`, `purchase_request_events`, `purchase_request_files`, `purchase_inventory_later` |
| **Giving** | Givers, gifts, Gift Aid declarations and claims, collections and claims on them, and the words, accounts and links of the Giving page | `givers`, `gifts`, `gift_reports`, `gift_aid_declarations`, `gift_aid_claims`, `giving_collections`, `giving_small_claims`, `giving_page`, `giving_bank_accounts`, `giving_links` |
| **Equipment** | The inventory, its history, papers and categories | `inventory_items`, `inventory_events`, `inventory_documents`, `inventory_categories` |
| **Songs and templates** | The song library, service templates, session names, stage areas, stage templates and requests for them | `songs`, `service_templates`, `service_template_sessions`, `service_template_descriptions`, `service_template_follows`, `session_kinds`, `stage_areas`, `stage_templates`, `stage_template_requests` |
| **Repeats** | The rule behind a repeating service or event. The services and events it makes do go | `service_series`, `church_event_series` |
| **Registration events** | The events with their days, programme, tickets on sale, promo codes, invitation links, registrations, tickets and check-ins, and who may do Reception | `registration_events`, `registration_event_dates`, `registration_event_agenda`, `registration_ticket_types`, `registration_promo_codes`, `registration_invites`, `registration_orders`, `registration_order_tickets`, `registration_check_ins`, `reception_event_limits`, `reception_lock` |
| **Guest pastors** | The directory, visits, talks, gifts and costs, files, the record of emails, and the open link while it is on | `guest_pastors`, `guest_pastor_visits`, `guest_pastor_talks`, `guest_pastor_money`, `guest_pastor_files`, `guest_pastor_mail`, `guest_open_link` |
| **Church staff** | The staff list, their hours, and the weeks signed off | `church_staff`, `staff_shifts`, `staff_weeks` |
| **The church card** | The cards, who has each one, everybody who has had it, and each person's code for handing it over. The Owner can choose a time after which old lines of the record go | `church_cards`, `church_card_events`, `church_card_codes` |
| **Pastoral care** | Prayer requests and call requests that are **still open**, prayer lists, what a call is about, a pastor's diary, and meetings asked for | `prayer_requests`, `prayer_lists`, `call_requests`, `call_categories`, `diary_entries`, `diary_bookings` |
| **Rights** | The grid, each team's own rules, rights given **with no end date**, rights refused, and the log of every change | `permission_roles`, `permission_catalog`, `role_permissions`, `department_permissions`, `permission_grants`, `permission_blocks`, `permission_changes` |
| **Devices and choices** | Which devices get notifications, what a person does not want on them, what they have seen of the tour, and whether the phone may share its place | `push_subscriptions`, `push_preferences`, `onboarding`, `location_access` |
| **The app itself** | Every setting, where the church is, the notices at the top of the page, feedback **not yet settled**, and the list of changes made to the database | `app_settings`, `clock_in_place`, `clock_in_geocoder`, `app_notices`, `app_feedback`, `schema_migrations` |
| **Church Feedback** | What people said about the church, with who sent it and the reply. Whoever sent it can take it back while it is new, and the Owner can delete any of it | `church_feedback` |
| **Newcomers** | Everybody who registered as new to the church, with what they gave and what they said about photographs, and what their form says. Whoever keeps the list removes somebody, who then waits in Recently deleted | `newcomers`, `newcomer_form` |

These files stay too: receipts on claims, files on purchase requests, event pictures, papers on equipment, files of guest pastors, team handbooks, the logo and icons, and the QR picture for giving. Each stays as long as the record it belongs to, or until another replaces it.

### Kept, but part of it goes

| What stays | What is taken off it | When |
|---|---|---|
| An expense claim | The sort code and the account number. The last four digits stay | 30 days after it was paid or turned down |
| A registration, with its tickets | The names, email address, phone number, notes, payment reference and proof of payment. The code, the amounts and the dates stay | 90 days after the event's last day. Later for somebody still owed a refund: once it is marked as sent |
| A personal invitation link to an event | The name and address on it. The link is switched off | The same |

## Clears itself

The numbers are what the app starts with. The ones with a setting are listed [under Settings](#settings-that-change-this).

| What | Kept for | Tables |
|---|---|---|
| A service, with its running order, comments and notes, set list, rota, availability answers, checklists, attendance and ready marks | 14 days after the day | `services`, `service_sessions`, `service_session_assignees`, `service_session_comments`, `session_person_notes`, `set_list_items`, `service_rota_teams`, `rota_assignments`, `guest_rota_assignments`, `rota_assignment_tags`, `rota_release_requests`, `rota_checklist_progress`, `availability`, `availability_history`, `availability_change_requests`, `guest_availability`, `guest_availability_history`, `checklists`, `checklist_items`, `service_team_readiness`, `attendance` |
| The stage layout of a service that is over | Until the next weekly clear, on Tuesday | `stage_layouts`, `stage_blocks`, `stage_comments`, `stage_layout_log`, `stage_move_requests` |
| A team's debrief | 14 days after the service, never longer than the service | `service_debriefs`, `service_debrief_items` |
| An issue | Resolved: 14 days after it was marked. Any other: as long as its service | `service_issues` |
| The message board, and the activity feed | Until the next weekly clear, on Tuesday | `messages`, `activity` |
| The record of alerts sent | Until the next weekly clear, on Tuesday | `announcements` |
| Team chat | 30 days | `team_messages` |
| A church update | Until its end time, 30 days after posting unless it was given another | `church_updates` |
| A poll, with its votes and answers | Until its clear time, 7 days after its deadline unless it was given another | `team_polls`, `team_poll_options`, `team_poll_votes`, `team_poll_answers`, `team_poll_option_notes` |
| A church event in the calendar | 60 days after its last day | `church_events` |
| Notifications in the bell | The newest 10 for each person, and [some unread ones](#the-bell) | `notifications`, `expense_claim_copies` |
| Clock-ins, their history and requests | 28 days | `clock_ins`, `clock_in_history`, `clock_in_requests` |
| Who was reminded to clock in | 2 days | `clock_in_reminded` |
| "On my way" answers, and birthday wishes | Overnight | `on_my_way`, `celebration_wishes` |
| A closed prayer request, with what was said on it | 30 days after it was closed | `prayer_requests`, `prayer_responses`, `prayer_updates`, `prayer_assignments`, `prayer_list_items` |
| An answered prayer request, with its testimony | 30 days after it was answered | The same |
| A finished or withdrawn call request, with its history | 90 days after that | `call_requests`, `call_request_events` |
| Messages to the organisers of an event | 90 days after the event's last day | `registration_messages` |
| Where to send a refund | Until the refund is marked as done, or the registration is put back | `registration_refund_details` |
| Feedback that was dealt with | 14 days after it was settled | `app_feedback` |
| The record of an export somebody emailed: who sent it, to which addresses, the file's name and its size. Never the file | 180 days, then until anybody next emails an export | `export_emails` |
| Anything in Recently deleted | 30 days after it was deleted | `recycle_bin` |
| An account somebody made for themselves and never confirmed | 7 days after the last link was sent | The account and its `profiles` row |
| An extra right given until a date | Until that date | `permission_grants` |
| A request to be linked as family | Until it is answered or cancelled | `family_link_requests` |
| An offer to hand over the church card | Until it is answered or cancelled, or the card moves another way. The card's record keeps what happened | `church_card_offers` |
| Records of errors, in App Health | 30 days | `client_errors`, `health_events` |
| The record of an email about money, to somebody in the app or to a guest | 30 days, then until the next such email | `staff_mail`, `expense_claim_payee_news` |
| How a registration was before the last change, for **Undo** | 10 minutes | `registration_order_undos` |
| The key that stops a request being done twice | 1 hour | `request_keys` |
| An address being looked up on the map | 2 minutes at most | `clock_in_geocode_calls` |

These files go too: proofs of payment for an event, once the personal details are taken off, and any file that nothing points to any more. [Files](#files) says when.

## When it happens

All the times are UTC, the world's standard time. In a British summer the clock on the wall is one hour ahead of it. More about each job is on [Timed jobs](/database/timed-jobs).

```mermaid
flowchart TD
  A["00:00 Message board, activity feed and sent alerts, on their weekday"] --> B["02:30 Debriefs"]
  B --> C["02:40 On my way answers"]
  C --> D["02:45 Wishes, ended rights, resolved issues"]
  D --> E["02:50 Clock-ins"]
  E --> F["02:55 Prayer requests"]
  F --> G["03:00 Services, team chat, events, feedback, old notifications"]
  G --> H["03:15 Bank details on finished claims"]
  H --> I["03:25 Accounts never confirmed"]
  I --> J["03:35 Personal details on registrations"]
  J --> K["03:40 Error records"]
  K --> L["03:45 Finished call requests"]
  L --> M["03:50 Recently deleted"]
```

| When | Job | What it clears |
|---|---|---|
| 00:00 | `clear-message-board` | On the chosen weekday: every post on the board, the notifications about them, and the whole activity feed |
| 00:00 | `clear-sent-alerts` | On the chosen weekday: the record of every alert sent |
| 02:30 | `delete-expired-debriefs` | Debriefs past their time, with every line in them |
| 02:40 | `delete-old-on-my-way` | "On my way" answers from before today |
| 02:45 | `delete-old-celebration-wishes` | Birthday and anniversary wishes from before today |
| 02:45 | `delete-expired-permission-grants` | Rights given to one person until a date that has passed |
| 02:45 | `delete-resolved-issues` | Issues marked resolved long enough ago |
| 02:50 | `delete-old-clock-ins` | Old clock-ins, their history and requests, and the note of who was reminded once it is 2 days old |
| 02:55 | `delete-old-prayer-requests` | Closed and answered prayer requests past their time |
| 03:00 | `apply-retention` | Old services, team chat, church events, settled feedback, notifications, and the church card's record if the Owner set a time for it. It also does the work of `expire-timed-posts` |
| 03:15 | `wipe-paid-claim-bank-details` | The sort code and account number on claims paid or turned down 30 days ago, and on a deleted one still in Recently deleted. The claim stays |
| 03:25 | `delete-unconfirmed-accounts` | Accounts people made for themselves and never confirmed, 7 days after the last link was sent. An invited person's account stays, and so does one that has signed in or been given anything |
| 03:30 | `prune-platform-logs` | The platform's own log of timed jobs after a day, and of calls made by the database after 7 days |
| 03:35 | `registration-anonymise` | Personal details on registrations for events that are long over, unless a refund is still owed |
| 03:40 | `delete-old-health-records` | Errors that last happened more than 30 days ago, and failed jobs and calls older than 30 days |
| 03:45 | `clear-finished-call-requests` | Call requests finished more than 90 days ago |
| 03:50 | `empty-recycle-bin` | What has been in Recently deleted too long |
| 03:55 | `registration-files` | Proofs of payment and event pictures that nothing uses any more |
| 5 past every hour | `expire-timed-posts` | Church updates and polls whose time has come |
| 10 past every hour | `clear-stage-layouts` | On the chosen day and hour: stage layouts of services whose date has passed |
| 47 minutes past every hour | `delete-old-request-keys` | Request keys older than an hour |
| Every 5 minutes | `registration-undos-expire` | The Undo of a registration older than 10 minutes |
| Every minute | `clock-in-addresses` | Address look-ups that were answered, or that got no answer in 2 minutes |

Some things worth knowing:

- **A service goes at the end of its last night.** With 14 days, a service on the 1st is still there on the 15th. It goes in the night that starts the 16th.
- **The weekday is counted in UTC** for the board and the alerts. The stage layouts and debriefs follow the church's own time zone.
- **A resolved issue counts from when it was marked**, not from the service. It still goes with the service if that goes first.
- **An issue that is not resolved** goes only with its service, or by hand.
- **A repeating service** is made eight weeks ahead, and **a repeating event** about six months ahead, by two other jobs. A repeat has no clearing date. It is stopped, not deleted, and what it already made stays.
- **The record of emails about money** has no job of its own. Rows older than 30 days go when the next email of the same kind has been sent. So if no such email goes out, they stay longer.
- **The record of emailed exports** has no job of its own either. Rows older than 180 days go when anybody next emails an export.
- **Many of these can go sooner.** Somebody with the right can delete a service, a post, a poll, an event, an issue or a debrief by hand at any time.

## Settings that change this

Out of the box an Admin may change these. The Owner always may. Most are on **Page by Page** in Settings, under the page they belong to. The limits are the ones the settings page offers.

| Setting | Starts at | Limits | Where |
|---|---|---|---|
| **Services are kept for** | 14 days | 7 to 365 | [Page by page](/settings/page-by-page) |
| **Debrief minutes are kept for** | 14 days | 1 to 365, never longer than the service | [Page by page](/settings/page-by-page) |
| **Resolved issues are kept for** | 14 days | 1 to 365 | [Page by page](/settings/page-by-page) |
| **The message board clears every** | Tuesday | Any weekday. It cannot be turned off | [Page by page](/settings/page-by-page) |
| **The record of sent alerts clears every** | Tuesday | Any weekday, or never | [Page by page](/settings/page-by-page) |
| **Team chat is kept for** | 30 days | 1 to 365, or for ever | [Page by page](/settings/page-by-page) |
| **Church events are kept for** | 60 days | 1 to 365, or for ever | [Page by page](/settings/page-by-page) |
| **A new Church Update ends after** | 30 days | 1 to 365. It sets the end time a new one starts with | [Page by page](/settings/page-by-page) |
| **A poll clears** | 7 days | 1 to 365. It sets the clear time a new one starts with | [Page by page](/settings/page-by-page) |
| **Registration details are kept for** | 90 days | 1 to 365, or for ever | [Page by page](/settings/page-by-page) |
| **Layouts clear every** and **At** | Tuesday at 03:00 | Any weekday and hour, or never | [Stage Layout](/settings/stage-layout), and [Page by page](/settings/page-by-page) |
| **Clock-ins are kept for** | 28 days | 1 to 365 | [Page by page](/settings/page-by-page) |
| **Closed prayer requests are kept for** | 30 days | 1 to 365 | [Page by page](/settings/page-by-page) |
| **Testimonies are kept for** | 30 days | 1 to 365, or for ever | [Page by page](/settings/page-by-page) |
| **Settled feedback is kept for** | 14 days | 1 to 365, or for ever | [Feedback](/settings/feedback) |
| **Each person's bell keeps** | 10 | 5 to 50 | [General](/settings/general) |
| **Bell notifications are also cleared after** | For ever, so only the number above counts | 1 to 365, or for ever | [General](/settings/general) |
| **Deleted things can be put back for** | 30 days | 1 to 90 | [General](/settings/general) |
| **How long the record is kept**, for the church card | For ever | 6 to 120 months, or for ever. Only the Owner | [Church Card Tracker](/screens/church-card#how-long-the-record-is-kept) |

:::caution
A smaller number works on what is already there. Everything older than the new number goes at the next run of its job, and it cannot be brought back.
:::

These have no setting. The number is in the code:

- finished call requests, 90 days
- bank details on a claim paid or turned down, 30 days
- accounts never confirmed, 7 days
- error records, 30 days
- the record of emails about money, 30 days
- the record of emailed exports, 180 days
- request keys, 1 hour
- the Undo of a registration, 10 minutes

## The bell

The bell is tidied each time a new notification arrives, and once more at 03:00.

- Each person keeps their newest 10. Older ones go once they are read.
- Unread ones older than the newest 10 stay, until a person has more than 50 unread. With a larger setting it is five times the setting.
- Only the newest notice about the message board is kept for each person.
- Some notices are taken away when they stop being true. A reminder to answer availability goes when the person answers.

## What goes with what

Deleting one thing can take many others. This is what each of the big ones takes.

### A service

This happens at night when the service is old enough, or when somebody deletes it in the [Service Planner](/screens/service-planner).

```mermaid
flowchart TD
  S["Service"] --> R["Running order"]
  S --> T["Rota, for people and guests"]
  S --> A["Availability answers and their history"]
  S --> L["Set list"]
  S --> G["Stage layout"]
  S --> D["Debriefs, issues, attendance, readiness"]
  S --> P["Polls about that service"]
  R --> R2["Who takes each session, comments, notes to a person"]
  T --> T2["Checklist ticks, tags, swap requests"]
  G --> G2["Blocks, comments, log, move requests"]
```

It also takes the service's lines in the activity feed, and the Team Coordinator role of whoever coordinated that one service.

These stay: the songs, the template it was made from, team chat about it, and what a guest pastor spoke on. The talk keeps the service's name and day.

### A team

A team is deleted from its card on the [Teams](/screens/teams) page by somebody with the right `team.create` (an Admin, out of the box). **Delete** asks first and says **There's no undo.** The button to go on is **Yes, delete**. It takes:

- who is in it, who its Team Head and Assisting Head are, its roles, role groups, permanent roles and role checklists
- its rota, availability, debriefs, issues, attendance and readiness at every service
- its inventory, with the history and documents
- its purchase requests, with their history
- its chat and its polls
- its call times and its requests to join
- its own permission rules, and extra rights given for that team
- calendar events that were only its own. An event it shared with other teams stays with those

If the team has a purchase request that was approved for it, only the Owner can delete the team.

Nobody loses their account. Expense claims stay, with the team's name written on them. Invitations, board posts and running-order sessions stay without the link.

### An account

An account is removed by somebody with the right `people.remove`, on [the person's page](/screens/person), or by the person in [Your account](/settings/your-account). Nobody can remove the Owner. While somebody is an Admin, only the Owner can remove them. Anybody else takes Admin away from them first. A removed account does not go to Recently deleted.

| Goes with the account | Stays, without the link to the account |
|---|---|
| Profile, sensitive details, DBS details and their log | Expense claims, with the name written on them |
| Team membership, roles, extra rights and blocks | Givers and their gifts |
| Rota places, availability answers and their history | Purchase requests |
| Prayer requests and call requests they made | Inventory history |
| Their diary, and meetings they asked for | Songs and templates they added |
| Board posts, alerts and team chat they wrote | Church updates they wrote |
| Polls they asked, and their votes | Issues and debriefs they wrote |
| Notifications, devices and choices about them | Registration orders and events they worked on |
| Clock-ins | Their place on the staff list and its shifts |
| Feedback they sent, about the app and about the church | Records of guest pastors |
| Their place in a family | The log of permission changes |
| The record of exports they emailed | Their name in the church card's record |

Their invitation is deleted too, so the same address can be invited again. A family goes when nobody with an account is left in it.

### Other parents

| When this goes | These go with it |
|---|---|
| An expense claim | Its items, receipts, history and the record of who was emailed. It waits in [Recently deleted](/data/recently-deleted) first |
| A purchase request | Its files and history |
| A registration event | Its dates, tickets on sale, programme, promo codes, invitation links, messages, orders, tickets, check-ins and files. Its days in the calendar go too. It cannot go while somebody has paid and has not been refunded |
| A registration order | Its tickets, check-ins and refund details |
| A guest pastor | Their visits, talks, money and files. They wait in Recently deleted first |
| A guest on the guest list | Their place on teams, availability, rota places and sessions |
| An inventory item | Its history and documents |
| A role in a team | Its checklist and permanent holders. Rota places stay, without the role |
| A service template | Its sessions, descriptions and links to roles. Services made from it stay |
| A prayer request | Its responses, updates, who it was given to, and its place on lists |
| A call request | Its history |
| A poll | Its choices, votes, written answers and notes |
| A debrief | Every line in it |
| A family | Everybody written in it. Accounts stay |
| A notification | The mark that says it is a copy with receipts |

## Every table

In these tables **Goes with** names the parents a record is deleted with. "Person" is an account. Where a record only mentions somebody or something that is deleted, the mention goes blank and the record stays.

### Services

See [the tables](/database/services).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `services` | Each service | 14 days after its date | Nothing |
| `service_series` | Repeating services | No clearing date. A repeat is stopped, not deleted | Nothing |
| `service_sessions` | The running order | As long as the service | Service |
| `service_session_assignees` | Who takes a session | As long as the session | Session, person, guest |
| `service_session_comments` | Comments on a session | As long as the session. Its writer can delete it | Session |
| `session_person_notes` | What one person should do in a session | As long as they are on it | Their place on the session, person |
| `service_templates` | Templates | Until deleted by hand | Nothing |
| `service_template_sessions` | The sessions of a template | As long as the template | Template |
| `service_template_descriptions` | What to do in a template's session | As long as the template | Template |
| `service_template_follows` | Which session follows which role | As long as all of them exist | Template, role, role group |
| `session_kinds` | Session names to pick from | Until removed by hand | Nothing |

### Songs

See [the tables](/database/songs).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `songs` | The song library | Until deleted by hand | Nothing |
| `set_list_items` | The songs of one service | As long as the service | Service |

### Stage

See [the tables](/database/stage).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `stage_layouts` | The layout for one service | Until the weekly clear after the service, or as long as the service | Service |
| `stage_blocks` | What stands on the stage | As long as the layout | Layout, stage area |
| `stage_comments` | Comments on a layout or a block | As long as the layout | Layout |
| `stage_layout_log` | What was changed | As long as the layout | Layout |
| `stage_move_requests` | Asking to move a block | As long as the block | Layout, block, person who asked |
| `stage_areas` | The areas of the stage | Until deleted by hand. The blocks standing in it go too | Nothing |
| `stage_templates` | Saved layouts | Until deleted by hand | Nothing |
| `stage_template_requests` | Asking to keep a layout as a template | No clearing date. A waiting one is replaced by the same person asking again under the same name | Person who asked |

### Rota

See [the tables](/database/rota).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `rota_assignments` | Who does what at a service | As long as the service. It also goes when the person answers that they cannot come, when they stop holding the role for good, or when another team is given them | Service, team, person |
| `guest_rota_assignments` | The same, for guests | As long as the service. It also goes when the guest leaves the team | Service, team, guest |
| `rota_assignment_tags` | Tags on a rota place | As long as the place | Rota place, tag |
| `rota_tags` | The tags to pick from | Until deleted by hand | Nothing |
| `rota_release_requests` | One team asking another for a person | As long as the rota place | Rota place, person who asked, team that asked |
| `service_rota_teams` | Which teams' rotas show under a running order | As long as the service | Service, team |
| `department_role_permanents` | Who always holds a role | Until ended by hand. Ending it frees their rota places to come | Role, team, membership, person |
| `department_call_times` | When a team should arrive | Until taken off by hand | Team |

### Availability

See [the tables](/database/availability).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `availability` | Answers | As long as the service | Service, team, person |
| `availability_history` | Every change to an answer | As long as the service | Service, team, person |
| `availability_change_requests` | Asking to change after closing | As long as the service | Service, team, person |
| `guest_availability` | Answers for guests | As long as the service. It also goes when the guest leaves the team | Service, team, guest |
| `guest_availability_history` | Every change to those | As long as the service | Service, team, guest |

### Checklists, debriefs and issues

See [the tables](/database/checklists).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `department_role_checklist_items` | The checklist of a role | Until deleted by hand | Role, team |
| `rota_checklist_progress` | What was ticked at a service | As long as the rota place | Rota place, checklist line |
| `checklists` | A team's list for one service | As long as the service | Service, team |
| `checklist_items` | The lines of it | As long as the list | List |
| `checklist_final_approvers` | People named to give the final approval | Until removed by hand | Person |
| `service_team_readiness` | Whether a team said it was ready | As long as the service | Service, team |
| `service_debriefs` | A team's minutes | 14 days after the service | Service, team |
| `service_debrief_items` | The lines of a debrief | As long as the debrief | Debrief |
| `service_issues` | Issues raised at a service | Resolved: 14 days after it was marked. Not resolved: as long as the service | Service, team |

### Clocking in

See [the tables](/database/clockin).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `clock_ins` | When people clocked in | 28 days | Person |
| `clock_in_history` | Changes to a clock-in | 28 days | Person |
| `clock_in_requests` | Asking to be clocked in | 28 days | Person |
| `clock_in_reminded` | Who was reminded, so nobody is asked twice | 2 days | Person |
| `clock_in_place` | Where the church is | One row, written over | Nothing |
| `clock_in_geocode_calls` | Address look-ups on their way | Up to 2 minutes | Nothing |
| `clock_in_geocoder` | When the last look-up was made | One row, written over | Nothing |
| `on_my_way` | Who said they are coming, and when | Gone overnight | Person |
| `attendance` | How many were there | As long as the service | Service, team |

### Teams

See [the tables](/database/teams).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `departments` | The teams | Until deleted by hand | Nothing |
| `team_groups` | The names teams are kept under | Until deleted by hand. The teams stay, under no group | Nothing |
| `department_members` | Who is in a team | Until taken off | Team, person |
| `department_roles` | The roles of a team | Until deleted by hand | Team |
| `department_role_groups` | Groups of roles | Until deleted by hand | Team |
| `team_join_requests` | Asking to join a team | Until cleared by hand, once answered | Person, team |
| `guests` | People without an account | Until deleted by hand | Nothing |
| `department_guests` | Which team a guest is on | Until taken off | Team, guest |

### Talk

See [the tables](/database/talk).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `messages` | Posts on the message board | Until the weekly clear | Person who wrote it |
| `team_messages` | Team chat | 30 days | Person who wrote it, team |
| `church_updates` | Church updates | Until the end time on it | Nothing |
| `announcements` | Alerts that were sent | Until the weekly clear | Person who sent it |
| `activity` | The activity feed | Until the weekly clear, the same one as the board | Service |
| `team_polls` | Polls | Until the clear time on it | Person who asked, team, service |
| `team_poll_options` | The choices | As long as the poll | Poll |
| `team_poll_votes` | Votes | As long as the poll | Poll, choice, person |
| `team_poll_answers` | Written answers | As long as the poll | Poll, person |
| `team_poll_option_notes` | Notes on a choice | As long as the poll | Poll, choice, person |

### Calendar and dashboard

See [the calendar's tables](/database/calendar) and [the dashboard's](/database/dashboard).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `church_events` | Events in the calendar | 60 days after the last day | Its team, if it was the only one. A registration event's day goes with that event |
| `church_event_series` | Repeating events | No clearing date. A repeat is stopped, not deleted | Its team, if it was the only one |
| `celebration_wishes` | Who wished whom a happy day | Gone overnight | Both people |
| `location_access` | Whether a phone may share its place. Never where it is | One row a person, written over | Person |
| `onboarding` | Which parts of the tour and news a person has seen | One row a person, written over | Person |

### People

See [the tables](/database/people).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `profiles` | A person's profile | As long as the account | Account |
| `profile_sensitive` | Details fewer people may see | As long as the account | Person |
| `profile_completions` | When somebody first had every answer of the joining form filled in | As long as the account | Person |
| `user_roles` | Admin, Pastor, Team Head and the rest | Until taken away | Person, team, service |
| `invitations` | Who was invited | Until cleared by hand, or the account goes | Nothing |
| `account_blocks` | Blocked accounts | Until unblocked | Person |
| `app_owner` | Who the Owner is | One row, always | Nothing. This person's account cannot be removed |
| `ownership_transfers` | Offers to hand the app over | No clearing date | Both people |

### Families and DBS

See [the tables](/database/families).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `households` | A family and its address | Until nobody with an account is left in it, or it is joined to another | Nothing |
| `household_members` | The people in it | Until removed by hand | Family, person |
| `family_link_requests` | Asking to be linked | Until answered or cancelled | Both people |
| `dbs_details` | The details of a DBS certificate | Until the person says they have none | Person |
| `dbs_log` | What happened to those details, without the number | As long as the account | Person |

### Registrations

See [the tables](/database/registrations).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `registration_events` | Events people register for | Until deleted by hand | Nothing |
| `registration_event_dates` | The days of an event | As long as the event | Event |
| `registration_event_agenda` | The programme | As long as the event | Event, day |
| `registration_ticket_types` | Tickets on sale | As long as the event | Event |
| `registration_promo_codes` | Promo codes | As long as the event | Event |
| `registration_invites` | Invitation links | As long as the event. The name and address on it go after 90 days, and it is switched off | Event |
| `registration_orders` | Registrations | As long as the event. The personal details go 90 days after the last day, or once a refund still owed is marked as sent | Event |
| `registration_order_tickets` | The tickets in a registration | As long as the registration. The attendee's name goes after 90 days | Registration |
| `registration_check_ins` | Which days somebody came | As long as the registration | Registration |
| `registration_refund_details` | Where to send a refund | Until the refund is marked as done, or the registration is put back | Registration |
| `registration_messages` | Messages to the organisers | 90 days after the last day | Event |
| `registration_order_undos` | How a registration was before the last change | 10 minutes | Registration, person who changed it |
| `reception_event_limits` | Who may do Reception for some events only | Until changed by hand, or the right to do Reception ends | Person, team |
| `reception_lock` | Whether Reception is locked | One row, written over | Nothing |

**What "the personal details go" means.** The name becomes "Anonymised". The email address, phone number, notes, payment reference and proof of payment are taken off. The code, the amounts, the tickets and the check-ins stay, so the event's figures still add up.

### Expense claims

See [the tables](/database/claims).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `expense_claims` | Claims | Until deleted by hand, then 30 days in Recently deleted. Whoever raised it can withdraw it until it is approved or turned down. Somebody with `claims.decide` can delete somebody else's until it is paid or closed, or until it is approved if the church's card paid or it is self sponsored, unless they are the one owed. After that only the Owner can. The sort code and account number go 30 days after it is paid or turned down; the last four digits stay | Nothing |
| `expense_claim_items` | What was bought, and journeys | As long as the claim, or until taken off it | Claim |
| `expense_claim_files` | The list of receipts | As long as the claim | Claim |
| `expense_claim_events` | The history | As long as the claim | Claim |
| `expense_claim_categories` | Categories | Always. One that is not wanted is hidden | Nothing |
| `expense_claim_email_to` | Other addresses a person wants claims sent to | Until they remove it | Person |
| `expense_claim_file_emails` | Which receipt was emailed to whom | As long as the receipt | Receipt, person |
| `expense_claim_copies` | Which notification is a copy with receipts | As long as the notification | Notification |
| `expense_claim_payee_news` | Emails to a guest who is owed money | 30 days, then until the next such email | Nothing |

### Purchase requests

See [the tables](/database/purchases).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `purchase_requests` | Requests and wishes | Until deleted by hand. Once its price has been checked and approved for the team, only the Owner can delete it | Team |
| `purchase_request_events` | The history | As long as the request | Request |
| `purchase_request_files` | The list of files | As long as the request | Request |
| `purchase_inventory_later` | Who said "later" to adding it to the inventory | As long as the request | Request, person |

### Giving

See [the tables](/database/giving).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `givers` | People the church records gifts from | Until removed by hand, which works only while they have no gifts. They stay when the account goes | Nothing |
| `gifts` | Gifts | Until removed by hand. Not possible once it is in a Gift Aid claim | Nothing. A giver with gifts cannot be removed |
| `gift_reports` | Gifts a giver told the church about | No clearing date | Giver |
| `gift_aid_declarations` | Gift Aid declarations | Always. One that has ended is marked as cancelled, and one cancelled within 30 days of its written record is marked as never made | Giver |
| `gift_aid_claims` | Claims to HMRC | Always, once marked as sent. Before that it can be undone | Nothing |
| `giving_collections` | Collections of small gifts | Until removed by hand. Not possible once it is in a claim | Nothing |
| `giving_small_claims` | Claims on small gifts | Always, once marked as sent. Before that it can be undone | Nothing |
| `giving_page` | The words on the Giving page | One row, written over | Nothing |
| `giving_bank_accounts` | Accounts to give to | Until deleted by hand | Nothing |
| `giving_links` | Links to give by | Until deleted by hand | Nothing |

### The church card

See [the tables](/database/church-card).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `church_cards` | The church's bank cards, and who has each one | For good. A card that is finished with is put away, not deleted | Nothing |
| `church_card_events` | Everybody who has had a card, and what else happened to it | For ever, unless the Owner chose a time. Whoever had it when that time starts stays | Nothing |
| `church_card_offers` | A handover waiting for a yes or a no | Until it is answered or cancelled, or the card moves another way | Either of the two people |
| `church_card_codes` | Each person's own code | Until a new one takes its place | Person |

### Staff and guest pastors

See [the tables](/database/staff-guests).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `church_staff` | The staff list | No clearing date. **Take off the list** keeps the person and their hours, and they can be put back | Nothing |
| `staff_shifts` | Who works when | Until taken off by hand | Nothing. It holds its member of staff in place |
| `staff_weeks` | Which weeks were signed off | Until the sign-off is taken back | Nothing. It holds its member of staff in place |
| `guest_pastors` | The directory | Until removed by hand, then 30 days in Recently deleted | Nothing |
| `guest_pastor_visits` | Visits | Until removed by hand, then 30 days in Recently deleted | Guest pastor |
| `guest_pastor_talks` | What they spoke on | As long as the visit | Visit |
| `guest_pastor_money` | Gifts and costs of a visit | As long as the visit | Visit |
| `guest_pastor_files` | The list of files | As long as the pastor or the visit | Guest pastor, visit |
| `guest_pastor_mail` | Emails sent to them | Until the visit is over and 30 days have passed, then until the next such email. Those of a removed visit go when it is gone for good | Nothing |
| `guest_open_link` | The open registration link | While the link is on | Nothing |

### Pastoral care

See [the tables](/database/pastoral).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `prayer_requests` | Prayer requests | Open: no clearing date. Closed: 30 days. Answered: 30 days | Person who asked |
| `prayer_responses` | Who is praying | As long as the request | Request, person |
| `prayer_updates` | News about a request | As long as the request | Request |
| `prayer_assignments` | Who was asked to pray for it | As long as the request | Request, person |
| `prayer_lists` | Prayer lists | Until deleted by hand | Nothing |
| `prayer_list_items` | What is on a list | As long as both exist | List, request |
| `call_requests` | Asking the Pastor to call | 90 days after it is finished. One still open has no clearing date | Person who asked |
| `call_request_events` | The history | As long as the request | Request |
| `call_categories` | What a call is about | Always. One that is not wanted is hidden | Nothing |
| `diary_entries` | A pastor's diary | Until deleted by hand, then 30 days in Recently deleted | Person whose diary it is |
| `diary_bookings` | Meetings asked for | No clearing date | Person who asked, person whose diary it is |

### Inventory

See [the tables](/database/inventory).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `inventory_items` | Equipment | Until deleted by hand. **Retire instead** keeps the record | Team |
| `inventory_events` | The history of an item | As long as the item | Item |
| `inventory_documents` | The list of documents and links | Until deleted by hand | Item, team |
| `inventory_categories` | Categories | Until deleted by hand. The items stay | Team |

### Permissions

See [the tables](/database/permissions) and [How rights work](/access/how-rights-work).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `permission_roles` | The roles the grid has | Part of the app | Nothing |
| `permission_catalog` | Every right, and what each role starts with | Part of the app | Role |
| `role_permissions` | What the church changed in the grid | Until put back as it was | Right |
| `department_permissions` | What a team set for itself | Until put back as it was | Team, right |
| `permission_grants` | Extra rights for one person | Until the date on it, or taken away by hand | Person, team |
| `permission_blocks` | Rights one person was refused | Until taken away by hand | Person |
| `permission_changes` | The log of every change | For ever. Nothing clears it | Nothing |

### Notifications

See [the tables](/database/notifications).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `notifications` | The bell | The newest 10 for each person. See [The bell](#the-bell) | Person |
| `push_subscriptions` | Devices that get notifications | Until turned off, or the device stops accepting them | Person |
| `push_preferences` | What a person does not want on their phone | As long as the account | Person |
| `staff_mail` | Emails to people in the app about claims and purchases | 30 days, then until the next such email | Person |

### The app itself

See [the tables](/database/platform).

| Table | What it holds | Kept | Goes with |
|---|---|---|---|
| `app_settings` | Every setting | One row, written over | Nothing |
| `app_notices` | The line at the top of every page | Until deleted by hand | Nothing |
| `app_feedback` | Feedback | Settled: 14 days. Not settled: no clearing date | Person who sent it |
| `church_feedback` | What somebody said about the church | Until they take it back while it is new, or the Owner deletes it. Nothing clears it | Person who sent it |
| `export_emails` | Exports that were emailed: to whom, the file's name and its size | 180 days, then until anybody next emails an export | Person who sent it |
| `client_errors` | Errors on somebody's device | 30 days after it last happened, or until **Put away** is pressed in [App Health](/settings/app-health) | Nothing |
| `health_events` | Timed jobs and calls that failed | 30 days. **Put away** hides it before then | Nothing |
| `recycle_bin` | Recently deleted | 30 days | Nothing |
| `request_keys` | Keys that stop a request being done twice | 1 hour | Nothing |
| `schema_migrations` | Which changes the database has had | For ever. Nothing clears it | Nothing |

## Files

Files are not in the tables. They are kept in **buckets**, which are folders in the storage part of the platform. The table only has the file's name and where it is.

The database cannot delete a file. So a file goes in one of two ways. Either the app removes it in the same press that removes the record, or the app sweeps up later. A **sweep** looks for files that no record points to, and removes them. It runs quietly when somebody with the right opens the page. One sweep takes up to 200 files, or 500 for registrations. The rest go the next time. Registrations are also swept every night, with nobody there.

| Bucket | What is in it | Largest file | When a file goes |
|---|---|---|---|
| `expense-receipts` | Receipts on claims | 5 MB | Stays with the claim, and while the claim is in Recently deleted. After that it goes when somebody with `claims.decide` next opens [Expense Claims](/screens/expense-claims). It has to be an hour old |
| `registration-proofs` | Proofs of payment | 5 MB | With the event. Or in the night, after the personal details are taken off. It has to be a day old |
| `registration-images` | The picture of an event | 2 MB | With the event, or in the same sweep once it is replaced or was never used. It has to be 7 days old |
| `guest-pastors` | Photos and files of guest pastors | 10 MB | A file removed on its own goes at once. The rest goes when somebody with `guests.pastors` next opens [Guest Pastors](/screens/guest-pastors), once nothing points to it, it is not in Recently deleted, and it is a day old. A file sent with a form waits until the visit is over |
| `purchase-files` | Pictures, price checks and receipts on purchase requests | 5 MB | When the request itself is deleted by hand. After its team is deleted, when [Inventory](/screens/inventory) is next opened by somebody who may create teams. It has to be a day old |
| `inventory-docs` | Invoices, warranties and other papers on equipment | 5 MB | When the document itself is removed by hand. After its item or team is deleted, when Inventory is next opened by somebody who may remove it. It has to be a day old |
| `handbooks` | One handbook for each team | 10 MB | When it is replaced or removed on the team's page. After its team is deleted, as for inventory papers |
| `branding` | The church's logo and app icons | 2 MB | When it is replaced or removed |
| `giving` | The QR picture on the Giving page | 2 MB | When it is replaced or removed |
| `avatars` | Nothing. It is set up, and no page puts files in it | 2 MB | Not used |

More about who may open each bucket is on [Files](/data/files). At 07:35 each day the job `storage-watch` looks at how full the storage is, and warns the people with the right `settings.health` (the Owner and Admins, out of the box) when it is 80% full. It warns at most once in 7 days, and deletes nothing. See [What grows](/data/what-grows).

## The platform's own records

Some records belong to the platform the app runs on, not to the app.

| Record | Kept |
|---|---|
| Sign-in accounts | Until the account is removed |
| The log of timed jobs | 1 day |
| The log of calls the database made | 7 days |
| The answers to those calls | A few hours. The platform clears them |
| The short messages that tell open screens something changed | A few days. The platform drops them a day at a time |
| The tokens that keep people signed in | The platform decides. The app has no rule of its own, and they build up slowly |

Two kinds of copy are out of the app's reach: what is [kept on a person's own phone](/data/privacy#what-is-kept-on-the-phone-itself), and what was [emailed or downloaded](/data/files#copies-outside-the-app).

## Erase data

[Erase data](/settings/erase-data) clears a lot at once, on purpose. It needs the right `settings.erase`, which an Admin has out of the box. There are two buttons. **Clear activity** asks once. **Clear everything** also asks for the word RESET. What they clear cannot be put back. The page for it lists what each one takes.

## Where it lives in the code

- `frontend/src/lib/settingsCatalog.ts`
- `frontend/src/lib/appSettings.ts`
- `frontend/src/lib/expenses.ts`
- `frontend/src/lib/guestPastors.ts`
- `frontend/src/lib/purchases.ts`
- `frontend/src/lib/registrations.ts`
- `supabase/functions/export-email/index.ts`
- `frontend/src/components/TeamCardActions.tsx`
- `frontend/src/pages/InventoryPage.tsx`
- `supabase/functions/push-notify/index.ts`
- `supabase/migrations`
