---
title: Service Planner
description: The list of the church's services, where each one is opened and where a new one is made.
sidebar:
  order: 3
---

This is the list of every service the church has planned, and the place where a new one is made. A "service" here means one gathering on one date, such as the English service on a particular Sunday. Its address is `/service-planner`. For almost everybody that address leads straight to the [Calendar](/screens/calendar) with only the services showing (`/events?show=service`), because the two pages share one month. Tapping a service opens its [running order](/screens/running-order), which is the timed list of what happens in it.

## Who can open it

| Person | Out of the box |
|---|---|
| Owner | Yes, always |
| Admin | Yes |
| Overwatch | Yes |
| Pastor | Yes |
| Team Head | Yes |
| Assisting Head | Yes |
| Team Coordinator | Yes |
| Team Member | Yes |
| Church Member | Yes |
| Signed out | No. The sign-in page comes first |

- The right is **`page.service_planner`**. The page starts open to **everybody signed in**. Pastors and Team Coordinators have no "yes" of their own for it; they open it because everybody does.
- The church can change it. The choices are everybody, people on a team, heads, Admins, or the Owner alone. It is set in [Access & Privileges](/settings/access-and-privileges), where any one role, team or person can be changed too.
- For Overwatch the page is opened or closed in [Overwatch](/settings/overwatch).
- Closing the page takes away the running orders and the services list. The names and dates of the services still show on the [Dashboard](/screens/dashboard) and as plain lines on the Calendar, where they then lead nowhere.
- Somebody the page is closed to who follows a link to it is sent to the Dashboard.

### Which of the two pages somebody gets

```mermaid
flowchart TD
  A["Somebody opens the Service Planner address"] --> B{"Is the Service Planner open to them?"}
  B -- "No" --> C["Sent to the Dashboard"]
  B -- "Yes" --> D{"Is the Calendar open to them?"}
  D -- "Yes" --> E["The Calendar, showing Services"]
  D -- "No" --> F["The same list on its own page, headed Service Planner"]
```

In the menu, the Calendar stands for both. "Service Planner" appears in the menu by itself, under Services, only for somebody who may open the planner and not the Calendar.

## Who can do what

"Yes" and "No" below are how a new church starts. The Owner may always do everything. Every other cell that has a right beside it can be changed by the church, an Admin's included, and a right can also be given to one team or one person.

| Action | Right | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|---|
| See the month and the services from today on | `page.service_planner` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| See services from before today | None, it comes with the Admin role, which the Owner always holds too | Yes | Yes | No | No | No | No | No | No | No |
| Open a service's running order | `page.service_planner` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Make a new service | `svc.manage` | Yes | Yes | No | No | No | No | No | No | No |
| Fill a single new service from a template | `svc.manage` and `svc.sessions` | Yes | Yes | No | No | No | No | No | No | No |
| Make a service that repeats, from a template or blank | `svc.manage` and `svc.repeat` | Yes | Yes | No | No | No | No | No | No | No |
| Go to **Manage templates** | `svc.templates` | Yes | Yes | No | No | No | No | No | No | No |

The database checks these rights as well as the page. For a single service it asks for `svc.manage` before the service is saved and for `svc.sessions` before its sessions are, so somebody given `svc.manage` who is meant to use templates needs `svc.sessions` too. A repeat is made by the database itself, sessions included, and it asks for `svc.repeat`.

The list of services is shared: the Dashboard, the rota, availability and other pages all use it, so everybody signed in can read it.

Moving, renaming, ending, deleting and stopping a repeat are done on the service's own page. See [Running order](/screens/running-order).

## What is on the page

### The top

| What you see | What it does | When it shows |
|---|---|---|
| **Calendar** and a line about what the diary holds | The heading | When the list is inside the Calendar |
| **Service Planner**, with **Tap a service to open its running order.** | The heading | When the list is on its own page. Somebody who cannot make a service also reads **Upcoming services appear here once they are scheduled.** |
| **New service**, with a plus sign | Opens the [new service form](#the-new-service-form) with no date chosen | For whoever has `svc.manage` |
| A line with a clock icon | Says how long things last: the day finished services leave the list, how long after a service its running order locks, and how long after its date a service is deleted. The numbers come from the church's settings | Always |

On the Calendar, the top button reads **New service** only while the services are showing, and only for whoever has `svc.manage`. With any other choice it reads **Add to calendar**, and for them a service is the first of the things that can be added from there. Somebody who may add events but not services reads **Add to calendar** here too.

### The month

| What you see | What it does | When it shows |
|---|---|---|
| The month and year, such as "October 2026" | Says which month is drawn | Always |
| **‹** | Goes back a month. There is no limit | Always |
| **Today** | Returns to this month | Always |
| **›** | Goes on a month. There is no limit | Always |
| **Mon** to **Sun** | The days. The week starts on Monday, and Sunday is in blue | Always |
| A day number in a filled circle | Today | Always |
| A paler square | A day belonging to the month before or after | At the edges of the month |
| A service's name on a coloured strip | Opens that service's running order. Resting the mouse on it shows the name and the date | On a tablet or a computer |
| A coloured dot | Says there is a service that day, one dot for each. The dot itself cannot be tapped; the names are in the lists below | On a phone |
| The square itself | Opens the new service form with that date filled in. A screen reader hears "New service on" and the day | For whoever has `svc.manage` |

The colours on the month:

| Colour | Meaning |
|---|---|
| Blue | Still to come, or going on now |
| Green | Finished: **End service** was pressed, or its running order has run out since the last weekly clear-out |
| Grey | On a day gone by, and not counted as finished on this page. That is a service with no running order, or one from before the last weekly clear-out that nobody pressed **End service** on |

### The choices under the month

These belong to the Calendar and are not shown when the list is on its own page. Each has a coloured dot, and the chosen one is filled in.

| Choice | What it shows |
|---|---|
| **Everything** | The ordinary Calendar |
| **Services** | This list |
| **Birthdays**, **Anniversaries**, **Events**, **Regular meetings** | The ordinary Calendar with only that kind |

The choice is kept in the address, so a link or a bookmark opens on it. Changing the choice keeps the month you were looking at.

### The lists

A list with nothing in it is left out, heading and all. If there is nothing in any of them, the page ends after the month.

| Heading | What is in it | Open or folded |
|---|---|---|
| **Today's services** | Today's, until each one finishes | Always open |
| **Next service** | Every service on the nearest later day that has one, up to a year ahead | Always open |
| **Upcoming services**, with a number | The days after that one, as far ahead as the church has set. A new church starts with 21 days | Folded until tapped |
| **Finished services**, with a number | What has finished since the last weekly clear-out | Folded until tapped |

Beside **Finished services** it says **Clears every Tuesday** (or whichever day the church has chosen). Under the heading a line says how many days after its date each service is deleted, and when the oldest one there will go.

A person who is not an Admin sees only today's finished services there, because earlier days are an Admin's to see.

Inside a list, services are grouped by day:

| What you see | What it means or does |
|---|---|
| A square with the month and the day number | The date. Blue for days to come, green under Finished |
| The date in words, such as "Sunday, 4 October 2026" | The same date, said in full |
| **· 2 services** | How many that day has. Shown when there is more than one |
| A card with a coloured edge and the service's name | Tap anywhere on it to open the running order |
| Two times, such as "10:00 – 11:45" | From the start of the first session to the end of the last. Skipped sessions are not counted |
| **No running order yet** | The service has no sessions, so there are no times to show. It can also show for a moment while the times are loading |

Days to come are listed soonest first. Finished days are listed newest first. Within a day, services are in order of starting time.

A folded list opens and closes with a tap, or with Enter or Space. Whether you opened it is not remembered. The church can choose that either list starts open.

If the address names a service (`?service=` and its id) and it is not in any list, the page says **The service you came from is not on this page: it is further ahead, or longer ago, than this page lists.** If it is in a folded list, that list opens.

### While it loads, or when it cannot

| What you see | When |
|---|---|
| A blank page for a moment | While the app finds out what you may open |
| Three grey bars | While the services load |
| A red strip with the reason, **Try again** and a **Dashboard** link | When the services could not be loaded. The button reads **Trying…** while it tries |

### The new service form

It opens over the page. It has an address of its own, `/service-planner?new=1`, and a date can be added to it (`&date=2026-10-04`), so it can be linked to. The Dashboard links to it too. For somebody without `svc.manage` that address opens the page without the form.

At the top it says **New service**, with a **Manage templates ›** link for whoever has `svc.templates`, and **Start from a template to get the usual running order pre-filled, or Blank to build it yourself.**

| Field | Kind | Needed? | Limits and choices | Message when it is wrong |
|---|---|---|---|---|
| **Date** | A button reading **Choose a date**, which opens a [date sheet](#the-date-sheet) | Yes | Any date, a past one included | **Choose the date.** |
| **Service type** | Text, with the hint "English, Malayalam…" | Yes | This is the service's name. No set length. Two services on one date cannot have the same name | **Say which service it is, like English or Malayalam.** |
| **Template** | A menu | No | **Blank**, which is the starting choice, or any of the church's [templates](/screens/service-templates) | None |
| **Repeats** | A menu | No | **Doesn't repeat** is the starting choice. Only for whoever has `svc.repeat` | None |

Choosing a template also puts the template's name in **Service type**, unless you have typed a name of your own. Going back to **Blank** takes that name out again.

**The Repeats menu** is worded for the date you chose. For Sunday 4 October 2026 it offers:

| Choice | What it means |
|---|---|
| **Doesn't repeat** | One service |
| **Every week on Sunday** | Every 7 days |
| **Every two weeks on Sunday** | Every 14 days |
| **Monthly on the first Sunday** | The same week of each month. A date in the fifth week is read as "the last" |
| **Monthly on the 4th** | The same date each month. In a month that is too short, it is the last day |

With no date chosen yet, the choices are **Every week**, **Every two weeks**, **Monthly, on the same weekday** and **Monthly, on the same date**.

Once a repeat is chosen, a box shows its first four dates, or **Pick the first date to see when it repeats.** It also says that the repeat keeps the next eight weeks filled until somebody stops it, and that each service is its own: changing or deleting one leaves the others as they are.

| Button | What it does |
|---|---|
| **Cancel**, the round cross, the Escape key, or a tap outside the form | Closes the form and drops what was typed, without asking |
| **Create service** | Makes the service and opens its running order. It reads **Creating** while it works |
| **Create repeating service** | The same button when a repeat is chosen. It opens the first of the services |

If something is missing, a red box headed **Not created yet:** lists it. Each line can be tapped to go to that field. The field itself gets a red ring with the reason under it, and the page goes to the first one.

### The date sheet

Headed **Date of the service**. It has **‹** and **›** for the month, a **Month** and a **Year** menu (from 100 years back to 5 years ahead), the days, **Today** and **Cancel**. Tapping a day, or **Today**, chooses it and closes the sheet. The day already chosen is filled in, and today has a ring round it.

### Leave this page?

If a date or a name has been entered and you go to another page (by **Manage templates**, for instance), the app asks **Leave this page?** and says **This service hasn't been created yet. Leaving now discards what you've entered.** **Cancel** stays. **Discard changes** goes. Closing or reloading the browser tab brings up the browser's own question.

## How it works

### Making one service

1. The service is saved with its date, its name and the template it was made from.
2. If a template was chosen, its sessions are copied in. The first starts at the template's starting time on that date, by the clock of the device you are using. Each later one starts when the one before it ends.
3. People who hold a role on the rota permanently are put on this service's rota by themselves, if the service is today or later. Somebody who has said they are unavailable for it, or who already has a role in it, is left out.
4. The Dashboard's activity feed gets a line saying the service was added, one for each session, and one for each permanent person put on the rota.
5. The new running order opens.

The sessions are a copy, so changing them in the service does not change the template. One thing is not copied: what the template says to do in each session is looked up each time it is read. See [What to do in a session](/screens/service-templates#what-to-do-in-a-session).

### Making a repeat

```mermaid
flowchart TD
  A["Create repeating service"] --> B{"May they set services to repeat?"}
  B -- "No" --> C["Refused, nothing is made"]
  B -- "Yes" --> D{"Is there one of that name on the first date?"}
  D -- "Yes" --> E["Refused, nothing is made"]
  D -- "No" --> F["The repeat is saved"]
  F --> G["A service is made for each date in the next 8 weeks"]
  G --> H["Each gets the template's sessions"]
  H --> I["Every night the next 8 weeks are filled again"]
  I --> J{"Has it been stopped?"}
  J -- "No" --> I
  J -- "Yes" --> K["No more are made, those already made stay"]
```

- The repeat and its first services are made together in the database, so half a repeat is never left behind.
- Every night at 00:15 [UTC](/start/words#keeping-and-clearing) a timed job adds the dates that have newly come within the next 56 days.
- A first date in the past is made. After it, only dates from today on are.
- A service is made only once its date is within the eight weeks. So start a repeat with a first date inside them: one further ahead has no service to open yet.
- A date that already has a service of the same name is passed over.
- A service that was deleted from a repeat is not made again.
- In a repeat, times are worked out on the church's own clock, so a 10:00 service stays at 10:00 when the clocks change.
- A repeat never ends by itself. It is stopped from the ⋯ menu on any of its services. See [Running order](/screens/running-order).
- Each night's new services use the template as it is that night.

### When a service counts as finished

A service is finished at the first of these that applies:

1. **End service** was pressed: it is finished from that moment.
2. A session is marked as not started, or the service as not ended: it is not finished, for up to 6 hours after its planned end.
3. Otherwise it is finished when its last session's time runs out. Minutes added on the day count, and skipped sessions do not.

A service with no sessions is never finished by the clock. Once its day has gone by it leaves the lists, and shows only on the month, to an Admin.

The page looks at the clock every 30 seconds, so a service moves from **Today's services** to **Finished services** without a reload.

### The weekly clear-out

**Finished services** empties at 00:00 UTC on the church's clear-out day, which is Tuesday in a new church. It is the same day the message board clears. Only the list empties. The services are still kept until their own time is up, and an Admin still sees them on the month.

### Staying up to date

The page listens for changes. When anybody adds, moves, ends or deletes a service, it changes on every open screen by itself.

## What it tells people

This page sends no email and no notification when a service is made. What happens is quieter:

| When | What people see |
|---|---|
| A service is made | Lines in the Dashboard's activity feed: the service, its sessions, and the permanent people put on its rota |
| Permanent people are put on its rota | It shows on their own rota and Dashboard |
| The time to answer comes near | The availability reminders, which belong to [Availability](/screens/availability) |

## What is kept, and for how long

| Table | What this page does with it |
|---|---|
| `services` | Reads the list, and adds a service |
| `service_sessions` | Reads the times, and adds a template's sessions |
| `service_series` | Adds a repeat |
| `service_templates`, `service_template_sessions` | Reads the templates to choose from |
| `app_settings` | Reads the numbers in the next section |

Their columns and rules are in [Services in the database](/database/services).

- **A service is deleted by itself 14 days after its date** in a new church, by a job that runs each night at 03:00 UTC. "After" means once that many whole days have passed, so a Sunday's service goes early on the Monday two weeks later. With it go its running order, rota, availability answers, checklist ticks, set list, stage layout, team readiness, debrief, issues, its lines in the activity feed and any poll about it. This cannot be undone. The songs stay in the song library.
- A service still to come is never deleted by the job.
- A repeat is kept after it has been stopped, and has no time limit.
- Nothing on this page can be undone with a button. A service made by mistake is deleted from its own page.
- This page has nothing to export. A running order can be exported from its own page.

## Settings that change this page

| Setting | Where | What it changes | Starts at |
|---|---|---|---|
| **Upcoming services shown for** | [Page by Page](/settings/page-by-page) › Service Planner | How many days ahead **Upcoming services** lists, from 1 to 120. Today's and the next service day always show | 21 days |
| **Upcoming services start open** | Page by Page › Services | Whether that list starts unfolded | Off |
| **Finished services start open** | Page by Page › Services | Whether that list starts unfolded | Off |
| **Editing stays open for** | Page by Page › Services | How long after its end a running order can still be corrected. This page only says the number | 60 minutes |
| **Services are kept for** | Page by Page › Services | How many days after its date a service is deleted, from 7 to 365 | 14 days |
| **The message board clears every** | Page by Page › Messages | The day **Finished services** empties | Tuesday |
| **The church's time zone** | [General](/settings/general) | The clock that repeats are made on | Europe/London |
| Who may open the page (`page.service_planner`) | [Access & Privileges](/settings/access-and-privileges) | See [Who can open it](#who-can-open-it) | Everybody |
| `svc.manage`, `svc.repeat`, `svc.templates`, `svc.sessions` | [Access & Privileges](/settings/access-and-privileges) | Who may do what | Admins |

The first three rows with "Services" in them are shared with every page that lists services: the rota, availability, checklists, set lists and debriefs.

## When something goes wrong

| What you see | Why | What to do |
|---|---|---|
| **Not created yet:** and a list | The date or the name is missing | Tap the line and fill it in |
| **A service of that name already exists on that date.** | One service of a name is allowed on a date | Open the one that is there, or use another name |
| **That already exists.** | The same, when making a repeat. An Admin also reads which name is taken | Start the repeat on another date, or use another name |
| **Setting services to repeat is not open to you.** | The right was taken away while the form was open | Ask the Owner |
| **You don't have permission to do that.** | The database refused a right you do not have | Ask the Owner |
| **No signal. This is waiting, and saves when the signal is back. Keep the app open.** | The device was offline when the button was pressed. The button goes on reading **Creating** | Keep the app open. It is sent when the signal is back, and a message says whether it saved |
| **Could not reach the server. Check your connection and try again.** | The connection dropped on the way | Try again when you are back online |
| **The server took too long to respond. Check your connection and try again.** | A slow connection | The same |
| **Could not create service.** | Anything else | Try again, and look at the list first to see whether it was made |
| A service with no running order, though a template was chosen | A single service and its sessions are saved one after the other. The second save was refused or did not arrive | Open the service and add its sessions there, or delete it and make it again |

An Admin also sees the database's own words, to help with finding the cause: under the plain sentence when there is one, and in place of **Could not create service.** when there is not.

## Where it lives in the code

- `frontend/src/pages/ServicePlannerIndexPage.tsx`
- `frontend/src/pages/EventsPage.tsx`
- `frontend/src/components/ServiceSections.tsx`
- `frontend/src/components/FinishedServices.tsx`
- `frontend/src/components/Lifespan.tsx`
- `frontend/src/components/PageGate.tsx`
- `frontend/src/components/UnsavedChangesGuard.tsx`
- `frontend/src/lib/servicesHome.ts`
- `frontend/src/lib/serviceState.ts`
- `frontend/src/lib/usePutRight.ts`
- `frontend/src/lib/humanError.ts`
- `frontend/src/lib/heldSaves.ts`
- `frontend/src/lib/serviceRepeat.ts`
- `frontend/src/lib/plannerWeek.ts`
- `frontend/src/lib/lifespan.ts`
- `frontend/src/lib/pageAccess.ts`
- `frontend/src/lib/permissions.ts`
- `frontend/src/lib/settingsCatalog.ts`
- `supabase/migrations/0105_a_service_can_come_round_again.sql`
- `supabase/migrations/0134_services_and_planning_reads_the_grid.sql`
- `supabase/migrations/0219_church_events_go_sixty_days_after_they_end.sql`
- `supabase/migrations/0282_a_role_can_have_permanent_people.sql`
