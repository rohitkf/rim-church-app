---
title: The settings table
description: Every setting the church has, with what it starts as, the limits the database holds it to, what it means and where it is changed.
sidebar:
  order: 5
---

Everything the church can set for itself is kept in one table called `app_settings`, in **one row**. It has 71 columns: 67 settings, and four the database keeps for itself. The app reads the row when it opens and keeps it, and every open app is told when it changes.

A setting here belongs to the whole church. What a person chooses for themselves, such as dark mode or which notifications reach their phone, is kept with that person or on their device. See [Appearance](/settings/appearance) and [Notifications](/settings/notifications).

## Who may read and change it

**Reading:** anybody signed in. The app needs most of these to draw a page at all. Somebody who is signed out gets three small answers only: how the app looks, the logo, and the contact details on the [privacy page](/screens/privacy-page).

**Changing:** each setting belongs to a right, and each right to a room in Settings. The Owner may change everything. An Admin has every one of these rights out of the box, and everybody else has none until [the grid](/access/the-grid) says so.

| Right | What it covers |
| --- | --- |
| `settings.pages` | Most of the table: everything not named below |
| `settings.general` | Time zone, how long bells are kept, Recently deleted, how long a message stays, the privacy page's details |
| `settings.menu` | The menu |
| `settings.overwatch` | Which pages Overwatch sees |
| `settings.rota` | The coordinator's colour |
| `settings.stage` | When stage layouts are cleared (or `settings.pages`) |
| `settings.clockin` | Clock in (or `settings.pages`) |
| `settings.prayer` | How long prayer requests are kept (or `settings.pages`) |
| `settings.logo` | The logo |
| `settings.video` | The video tutorial |
| `settings.feedback` | How long settled feedback is kept |
| The Owner alone | How the app looks |

```mermaid
flowchart TD
  A["Somebody saves a setting"] --> B{"Do they hold any settings right?"}
  B -->|"No"| X["Nothing is saved, and the app says so"]
  B -->|"Yes"| C{"Does their right cover this very column?"}
  C -->|"No"| Y["Changing that setting is not open to you."]
  C -->|"Yes"| D{"Is the value inside its limits?"}
  D -->|"No"| Z["Refused"]
  D -->|"Yes"| E["Saved, with the time and who did it"]
  E --> F["Every open app is told"]
```

What the database answers when it refuses:

| Message | When |
| --- | --- |
| **That was not saved: changing these settings is not open to you.** | The person holds none of the rights above. The app says this |
| **Changing that setting is not open to you.** | They hold one, but not the one this setting belongs to |
| **Only the Owner can change how the app looks.** | Somebody else tried to change the look |
| **There is no timezone called** and the name | The time zone is not a real one |

In the tables below, "Starts as" is what a new database has. "Limits" are held by the database, so they apply however the change is made. Where the ruler on the screen has a shorter range, the table gives that too ("On screen up to 60").

Days of the week are kept as numbers: 0 is Sunday, 1 is Monday, and so on to 6 for Saturday.

## Services

Changed in [Page by Page](/settings/page-by-page).

| Column | On screen | Starts as | Limits | What it means |
| --- | --- | --- | --- | --- |
| `rota_window_days` | **Days ahead** | 7 | 1 to 120. On screen up to 60 | How many days ahead the rota, Availability and Checklists list services, and how far ahead the Dashboard asks whether somebody can serve. If nothing falls inside it, the lists show the nearest day with a service |
| `always_show_my_services` | **Always show a service somebody is rostered on** | on | on or off | A service further ahead is still shown to somebody who is on its rota |
| `planner_upcoming_days` | **Upcoming services shown for** | 21 | 1 to 365. On screen up to 120 | How many days of upcoming services the planner lists |
| `planner_upcoming_limit` | Not on screen | 6 | 1 to 50 | Not used. The planner goes by days |
| `lead_in_minutes` | **Doors open before** | 30 | 0 to 240 | How long before its first session a service is marked as on now |
| `run_out_minutes` | **Still on after** | 15 | 0 to 240 | How long after its last session it stays marked as on now |
| `edit_grace_minutes` | **Editing stays open for** | 60 | 0 to 10,080, a week. On screen up to 1,440 | How long after the end a service can still be changed |
| `service_retention_days` | **Services are kept for** | 14 | 7 to 365 | Days after its date before a service is deleted, with everything on it |
| `church_event_retention_days` | **Church events are kept for** | 60 | 1 to 3,650, or empty for ever. On screen up to 365 | Days after its end before a church event is deleted |

## Availability and call times

Changed in [Page by Page](/settings/page-by-page).

| Column | On screen | Starts as | Limits | What it means |
| --- | --- | --- | --- | --- |
| `availability_closes_mode` | **Answers close** | `clock` | `clock` or `hours` | `clock` is at a set time the night before. `hours` is a number of hours before the service |
| `availability_closes_time` | **Closes the night before, at** | 23:59 | a time | Used with `clock` |
| `availability_closes_hours` | **Closes this long before the service begins** | 12 | 0 to 168. On screen up to 72 | Used with `hours` |
| `availability_reminder_hours` | **Remind whoever has not answered** | 24 | 0 to 168. On screen up to 72 | Hours before answers close. 0 is never |
| `availability_closed_notice` | **Tell the heads when answers close** | on | on or off | One line a team to its Head and Assisting Heads |
| `call_time_notice_dow` | **Call times are sent to each team every** | 6 (Saturday) | 0 to 6, or empty for never | The day the week's call times are sent |
| `call_time_notice_time` | **Call times are sent at** | 20:00 | a time | At church, not in UTC |
| `call_time_notice_sent_on` | Not on screen | empty | nobody may set it | The date they last went, so they go once |

## Checklists, debriefs and issues

Changed in [Page by Page](/settings/page-by-page).

| Column | On screen | Starts as | Limits | What it means |
| --- | --- | --- | --- | --- |
| `after_service_checklist_opens_minutes` | **After-the-service checklist opens** | 20 | 0 to 240. On screen up to 120 | Minutes before the service ends |
| `after_service_checklist_until_approved` | **After-the-service checklist waits for its final approval** | Yes | Yes or no | Whether each person's list stays open until every line has its sign-off, instead of the minutes below |
| `after_service_checklist_minutes` | **After-the-service checklist stays open for** | 120 | 0 to 1,440, a day. On screen up to 360 | Minutes after the service ends |
| `debrief_open_minutes_after` | **Teams can write their debrief for** | 720 | 0 to 10,080. On screen up to 1,440 | Minutes after the service. 720 is twelve hours |
| `debrief_retention_days` | **Debrief minutes are kept for** | 14 | 1 to 365 | Days after the service |
| `issues_raise_scope` | **Who can raise one** | `team` | `everyone`, `team`, `leads` | Who may raise an [issue](/screens/issues): **Everyone signed in**, **Anyone on a team**, or **Heads and Admins only** |
| `issue_open_minutes_before` | **Raising opens before the service** | 60 | 0 to 720. On screen up to 240 | Minutes before it starts |
| `issue_close_minutes_after` | **Raising closes after the service** | 120 | 0 to 1,440. On screen up to 360 | Minutes after it ends |
| `issue_retention_days` | **Resolved issues are kept for** | 14 | 1 to 365 | Days after an issue is marked resolved |

## Rota and stage

| Column | On screen | Starts as | Limits | What it means | Where |
| --- | --- | --- | --- | --- | --- |
| `coordinator_color` | **Sky colour**, under **Team Coordinator** | empty | a colour written `#RRGGBB` | The colour of the coordinator on the rota. Empty is **Night sky** | [Team Rota](/settings/team-rota) |
| `stage_clear_dow` | **Layouts clear every** | 2 (Tuesday) | 0 to 6, or empty for never | The day old stage layouts are deleted | [Stage Layout](/settings/stage-layout) or [Page by Page](/settings/page-by-page) |
| `stage_clear_hour` | **At** | 3 | 0 to 23 | The hour of that day, at church | The same two |

## Clock in

Changed in [Page by Page](/settings/page-by-page), under Clock In. The [Clock In](/settings/clock-in) room shows the same settings, all but how long clock-ins are kept. The two that are on or off can be changed there as well, and the distance also at the top of the [Clock In page](/screens/clock-in#where-the-church-is).

| Column | On screen | Starts as | Limits | What it means |
| --- | --- | --- | --- | --- |
| `clock_in_lead_minutes` | **Clock-in opens** | 5 | 0 to 240. On screen up to 60 | Minutes before a person's call time |
| `clock_in_radius_m` | **Counts as at church within** | 100 | 20 to 2,000. On screen up to 500 | Metres from the church's place on the map |
| `clock_in_accuracy_m` | **A reading must be accurate to** | 50 | 5 to 1,000. On screen up to 200 | Metres. A reading rougher than this is refused |
| `clock_in_include_yes` | **People who said Yes clock in too** | off | on or off | Also expects people who said they can serve but are not on the rota |
| `clock_in_late_minutes` | **Counts as late** | 30 | 1 to 240. On screen up to 60 | This many minutes or more after the call time is late |
| `clock_in_on_my_way` | **On my way** | on | on or off | Whether people can say they are coming, and are asked when they have not arrived |
| `clock_in_retention_days` | **Clock-ins are kept for** | 28 | 1 to 365 | Days |

Where church is on the map is kept in a table of its own, `clock_in_place`, because it is a place and not a number.

## Messages, alerts, updates and polls

Changed in [Page by Page](/settings/page-by-page).

| Column | On screen | Starts as | Limits | What it means |
| --- | --- | --- | --- | --- |
| `board_clear_dow` | **The message board clears every** | 2 (Tuesday) | 0 to 6 | The whole board goes on this day |
| `team_chat_retention_days` | **Team chat is kept for** | 30 | 1 to 3,650, or empty for ever. On screen up to 365 | Days |
| `church_update_retention_days` | **A new Church Update ends after** | 30 | 1 to 365 | What is offered as the end of a new one. Whoever writes it may choose another |
| `poll_retention_days` | **A poll clears** | 7 | 1 to 365 | Days after its deadline, or after it was posted if it has none. The form starts here, and whoever asks may choose another time |
| `poll_voters_seen_by` | **Who sees the names on an anonymous poll** | `owner` | `owner`, `admins`, `leads` | **Only the Owner**, **The Owner and Admins**, or **The Owner, Admins and the team's Heads** |
| `poll_top_count` | **Most-picked options shown at the top** | 2 | 0 to 5 | How many. 0 shows none |
| `poll_top_seen_by` | **Who sees the top options** | `askers` | `askers`, `leads`, `everyone` | **Whoever asked, and Admins**, **Whoever asked, Admins and the team's Heads**, or **Everybody the poll is for** |
| `poll_managed_by` | **Who may edit or delete a poll** | `leads` | `leads`, `askers` | **Whoever asked, Admins and the team's Heads**, or **Whoever asked, and Admins** |
| `alert_clear_dow` | **The record of sent alerts clears every** | 2 (Tuesday) | 0 to 6, or empty for never | The list of alerts that were sent, not the ones people received |
| `alert_retention_days` | Not on screen | empty | 1 to 3,650, or empty | Not used. Sent alerts go by the day of the week above |

## Prayer

Changed in [Page by Page](/settings/page-by-page), under Prayer Requests. The [Prayer](/settings/prayer) room holds only who may do what.

| Column | On screen | Starts as | Limits | What it means |
| --- | --- | --- | --- | --- |
| `prayer_closed_retention_days` | **Closed prayer requests are kept for** | 30 | 1 to 365 | Days after a request is closed |
| `prayer_testimony_retention_days` | **Testimonies are kept for** | 30 | 1 to 3,650, or empty for ever. On screen up to 365 | Days after a request is marked answered |

## Registrations and expense claims

Changed in [Page by Page](/settings/page-by-page).

| Column | On screen | Starts as | Limits | What it means |
| --- | --- | --- | --- | --- |
| `registration_retention_days` | **Registration details are kept for** | 90 | 1 to 3,650, or empty for ever. On screen up to 365 | Days after an event's last date before names, email addresses and phone numbers are removed |
| `expense_claim_email_bank` | **Bank details in claim emails** | `last4` | `none`, `last4`, `full` | **Nothing**, **Name and last four digits**, or **Full details**. Only whoever deals with claims is ever sent them |
| `purchase_links_max` | **Other links on a purchase request** | 10 | 1 to 30 | How many links one [purchase request](/screens/purchase-requests) may carry beside the one to buy from |
| `mileage_car_pence` | **Mileage by car or van** | 45 | 1 to 200. On screen up to 100 | Pence a mile |
| `mileage_car_after_miles` | **Car miles a year at that rate** | 10,000 | 100 to 100,000. On screen 500 to 20,000 | Miles in a tax year before the lower rate begins |
| `mileage_car_after_pence` | **Mileage after that** | 25 | 1 to 200. On screen up to 100 | Pence a mile |
| `mileage_motorcycle_pence` | **Mileage by motorcycle** | 24 | 1 to 200. On screen up to 100 | Pence a mile |
| `mileage_bicycle_pence` | **Mileage by bicycle** | 20 | 1 to 200. On screen up to 100 | Pence a mile |
| `mileage_passenger_pence` | **Each passenger** | 5 | 0 to 50. On screen up to 20 | Pence a mile on top, for each person carried |

The mileage rates start as the ones HM Revenue and Customs allows without tax.

## General

Changed in [General](/settings/general), except where another room is named.

| Column | On screen | Starts as | Limits | What it means |
| --- | --- | --- | --- | --- |
| `timezone` | **The church's time zone** | `Europe/London` | a real time zone | Every "at church" time in the app is worked out in this |
| `notification_keep_count` | **Each person's bell keeps** | 10 | 5 to 50 | The newest read notifications. Unread ones are kept further |
| `notification_retention_days` | **Bell notifications are also cleared after** | empty | 1 to 3,650, or empty for never. On screen up to 365 | Clears by age as well |
| `church_card_keep_months` | **How long the record is kept** | Empty (for ever) | 1 to 240, or empty for ever. On screen 6 to 120 | Months a line of the church card's record is kept. Only the Owner changes it, on the [Church Card Tracker](/screens/church-card) |
| `recycle_bin_days` | **Deleted things can be put back for** | 30 | 1 to 365. On screen up to 90 | Days in [Recently deleted](/data/recently-deleted) |
| `toast_seconds` | **A message stays for** | 3 | 2 to 20 | Seconds the short message at the bottom of the screen stays. One with **Undo** on it, or about something that went wrong, keeps its own longer time |
| `privacy_details` | **On the page about what is kept** | empty | see below | What the [privacy page](/screens/privacy-page) says about the church: who to ask, and anything it wants to add |
| `feedback_retention_days` | **Settled feedback is kept for** | 14 | 1 to 3,650, or empty for ever. On screen up to 365 | Days after it is marked done or won't do. Changed in [Feedback](/settings/feedback) |

`privacy_details` holds up to four pieces of writing: a contact name (up to 120 characters), an email address (254), a postal address (500) and a note (4,000). It is saved by a function of its own that checks each.

## How the app looks and is laid out

| Column | On screen | Starts as | Limits | What it means | Where |
| --- | --- | --- | --- | --- | --- |
| `ui_look` | **Choose a look** | `classic` | `classic`, `glass`, `expressive`, `crisp`, `focus`, `hearth`, `aurora`, `paper`, `studio` | The style of the whole app, for everybody except somebody who chose their own in [Appearance](/settings/appearance) | [App Look](/settings/app-look) |
| `logo_url` | The logo | empty | a path in the `branding` files | Empty shows the app's own mark | [App Logo](/settings/app-logo) |
| `video_tutorial_url` | **Video tutorial** | empty | a web address up to 2,000 characters | Empty hides it | [Video Tutorial](/settings/video-tutorial) |
| `nav_layout` | The menu | empty | up to 16 kB; must have a `top` list and a `groups` list | The order and grouping of the menu. Empty uses the app's own | [Menu](/settings/menu) |
| `overwatch_pages` | **Pages it can open** | People page off, the rest on | up to 4 kB; each page on or off | Which pages Overwatch sees. A page not named is open | [Overwatch](/settings/overwatch) |
| `display` | Many small choices | empty | up to 16 kB | What the pages show. See below | [Page by Page](/settings/page-by-page) |

### What is inside `display`

`display` is one column holding many small settings. Only what the church has changed is kept in it. Anything missing uses the value below. Everything in it only changes what is drawn. It never decides who may see something.

| Setting | On screen | Starts as | Limits | What it means |
| --- | --- | --- | --- | --- |
| **The Dashboard** (`dashboard`) | | | | |
| `serviceDays` | **Service days to list** | 1 | 1 to 4 | How many days of services the [Dashboard](/screens/dashboard) lists |
| `openNext` | **The next service's card** | `auto` | `auto`, `always`, `never` | **On the day**, **Open** or **Folded** |
| `show` | **Today's events**, **Weather**, **Teams ready**, **Checklist readiness**, **Who can serve**, **Turnout by team**, **Activity** | all on | on or off, each | Whether each part is drawn |
| `counts` (`during`, `after`) | **Count “During the service”**, **Count “After the service”** | off, both | on or off, each | Whether the Dashboard's checklist percentages count that part. **Before the service** always counts |
| **Call times** (`callTimes`) | | | | |
| `show` | **Your call time** | on | on or off | Whether a person's own call times are on their Dashboard |
| `days` | **Appears** | 7 | 0 to 30. On screen up to 14 | How many days before a service day. 0 is **On the day only** |
| `stayMinutes` | **Goes away** | 0 | 0 to 240. On screen up to 60 | Minutes it stays after the call time. 0 is **At the call time** |
| `next` | **The next one appears** | `after` | `after`, `day` | **After the last service** of today, or **The next day** |
| `who` | **Who it is for** | `team` | `team`, `rota` | **The whole team**, or only whoever is **On the rota** that day |
| `countdown` | **Countdown** | on | on or off | Whether a running clock is beside each time |
| **Birthdays and anniversaries** (`celebrations`) | | | | |
| `show` | **Birthdays & anniversaries** | on | on or off | Whether the card is drawn |
| `place` | **Where it sits** | `above` | `above`, `below` | **Above services** or **Below services** |
| `weeks` | **Weeks shown** | 1 | 0 to 8 | 0 is **Today only**. 1 is this week, up to the day before the next service day |
| `birthdays`, `anniversaries`, `ages` | **Birthdays**, **Wedding anniversaries**, **Ages and years married** | on | on or off, each | What is named |
| `limit` | **Lists at most** | 6 | 1 to 20 | How many are listed before the rest is a number |
| `float` | **Balloons and hearts** | on | on or off | Whether they rise behind the names |
| **Your sessions** (`sessions`) | | | | |
| `colour` | **Colour of "Your sessions"** | `blue` | `blue`, `indigo`, `teal`, `green`, `orange`, `plain` | The colour behind the card of a person's own sessions |
| `show` | **What to do**, **The session's note**, **Who else is on it**, **How long it runs**, **Open the running order** | all on | on or off, each | What the card says about each session |
| **Lists of services** (`lists`) | | | | |
| `upcomingOpen` | **Upcoming services start open** | off | on or off | On every page that lists services |
| `finishedOpen` | **Finished services start open** | off | on or off | The same |
| **How far each page looks** (`windows`) | | | | |
| `availabilityDays` | **Availability asks this far ahead** | 21 | 1 to 120 | Days ahead. Never fewer than **Days ahead** above, whatever this says |
| `setListDays` | **Set Lists looks ahead** | 21 | 1 to 120 | Days ahead, and days back, that [Set Lists](/screens/set-lists) looks |
| `debriefAheadDays` | **Debriefs lists services ahead** | 21 | 1 to 120 | Days ahead that [Debriefs](/screens/debriefs) looks |
| `diaryPastDays` | **The Calendar keeps past events for** | 365 | 1 to 3,650. On screen up to 730 | Days back that the [Calendar](/screens/calendar) shows past events. It deletes nothing |
| `invitationStaleDays` | **An invitation is stale after** | 14 | 1 to 365. On screen up to 120 | Days before an unanswered invitation is marked as old on [Volunteers](/screens/volunteers) |

A value in `display` that the app does not understand is read as the starting one, and nothing else is lost.

## The four that are not settings

| Column | What it is |
| --- | --- |
| `id` | Always "true". It is what keeps the table to one row |
| `call_time_notice_sent_on` | The date the week's call times last went out, so they go once |
| `updated_at` | When it was last changed |
| `updated_by` | Who changed it |

## How a change is saved

The app sends only the columns that were changed, so two people changing two different things do not undo each other's. The database then checks the right for each column that is really different, checks the limits, stamps the time and the person, and tells every open app. Nothing needs a restart. The [timed jobs](/database/timed-jobs) read the row each time they run.

## Source files

- `frontend/src/lib/appSettings.ts`
- `frontend/src/lib/settingsCatalog.ts`
- `frontend/src/lib/display.ts`
- `supabase/migrations`
