---
title: Settings › App Health
description: What has gone wrong in the app, on people's devices and in its own work, kept for 30 days.
sidebar:
  order: 25
---

This room shows what has gone wrong, so that you hear it from the app and not from somebody on a Sunday. It lists errors from people's devices, timed jobs that failed, and notifications that could not be sent. It also shows how full the database and the file store are. Its address is `/settings/health`. In the settings hall it is the green card **App Health** under **The app itself**, with the line **What has gone wrong: errors on people’s devices, timed jobs and notifications that failed.**

## Who can open it

| Who | Out of the box |
|---|---|
| Owner | Yes, always |
| Admin | Yes |
| Overwatch | No |
| Pastor | No |
| Team Head | No |
| Assisting Head | No |
| Team Coordinator | No |
| Team Member | No |
| Church Member | No |
| Signed out | No |

- The right is `settings.health`. In the grid it is the row "See what has gone wrong in the app, and be told — App Health". The Owner can take it from Admins, or give it to anybody else, in [Access & Privileges](/settings/access-and-privileges).
- Somebody without it does not see the card, and the address takes them back to the settings hall.
- **The database enforces it**, both for reading the lists and for putting things away.

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Read what has gone wrong | Yes | Yes | No | No | No | No | No | No | No | `settings.health` |
| Put away what has been dealt with | Yes | Yes | No | No | No | No | No | No | No | `settings.health` |
| Get the daily note | Yes | Yes | No | No | No | No | No | No | No | `settings.health` |

Everybody's device can **report** an error, signed in or not. It happens by itself, and nobody has to do anything.

## What is on the page

On a phone, **All settings** at the top goes back to the hall. On a wide screen the list of rooms stays at the side. The page has four tiles. It is a log to read: the only things to press are **Read again** and the buttons that put things away.

### How it stands

The line under the heading says it in a sentence. When all is well it is "Nothing has gone wrong in the last 30 days that the app knows of." Otherwise it counts the failures in the app's own work and the kinds of error from people's devices. While it is being read it says "Reading what has been recorded…".

| What you see | What it means |
|---|---|
| **All well**, green | Nothing is on either list, and no timed job has failed in the last day |
| **Wants a look**, orange | Something is on a list, or a job failed in the last day |
| **Read again** | Reads everything on the page again |
| **Errors today** | Errors reported in the last 24 hours, and how many are kept in all |
| **Notifications to phones** | How many were sent out of how many were asked for in the last 6 hours, and how many failed. **None asked for** when there were none |
| **Database** | How big the database is. "The free plan holds 500 MB" |
| **Files** | How big the file store is, as a share of the free plan's 1 GB. From 80% it adds "uploads stop when it is full" |
| **What the files are** | Under the figures. Opens a list of the places files are kept, each with its number of files and their size, the biggest first |
| **Connections** | How many connections to the database are in use this minute, out of how many it allows |

Under the figures there is a line about the database's version. A **migration** is one numbered change to the database, and each version of the app needs the database to be at a certain number.

| The line says | Meaning |
|---|---|
| "The database is at migration 436, which is what this version of the app needs." | They match |
| It is some number "ahead of what this version of the app needs" | The database is newer than the app on your screen. This is normal during an update |
| "Anything new will not work until the rest are applied.", in orange | The database is behind the app. Tell whoever looks after the app |
| Some are "recorded after a gap" and do not count, in orange | A number in between is missing from the record |

The name of the newest migration is under it in small letters.

At the bottom of the tile, small words say who is told: "Whoever can open this room is told once a day, in the bell, when something new has failed — and not otherwise."

### Errors on people’s devices

Under the heading it says: "A page that broke, or the app asking the database for something it has not got. Folded by what was said and which version said it. Kept 30 days."

Errors that say the same thing, on the same version of the app, are folded into one entry. The empty list says **No device has reported an error.**

| What you see on an entry | What it means |
|---|---|
| The message | What the device said went wrong |
| An orange label, such as **2 people · 4 times** | How many people had it and how often. It can also say **once** or **twice**. Those not signed in are not counted one by one: it says **visitors**, or **2 people and visitors** |
| **Version**, and a code | Which version of the app it was. **Version not known** when the device did not say |
| "Last 5 min ago" | When it last happened |
| "On /rota, /songs" | The pages it happened on, up to six. If there are more, it says how many |
| **The report**, or **The 3 reports** | Opens the details, newest first. It shows twenty, then says how many more there are |
| **Put away** | Takes the entry off the list, after a question |

Each report, when opened, shows:

| Part | Example |
|---|---|
| Who | A name, **Somebody signed in**, or **A visitor, not signed in** |
| When, and how often | "1 hour ago · 3 times" |
| What kind | "A page could not be drawn", "The app itself failed", "An error outside a page", "Something left running failed", "A read failed" or "A save failed" |
| Where | The page's address |
| On what | "iPhone · Safari · 390×844", and "installed app" when it was |
| **reference** | Eight letters and numbers. The person saw the same ones on their screen, so they can read them out to you |

Below the reports is the technical trace of the newest one, for whoever fixes the app.

The page reads the newest 500 reports.

### What failed in the app’s own work

Under the heading it says: "A timed job that failed, or a notification the database could not hand to the sender. Kept 30 days." The empty list says **Nothing has failed.** Each line has a label, a name, a time and what was said.

| Label | Meaning |
|---|---|
| **Timed job**, orange | A job the database runs by the clock did not finish |
| **Notification to phones**, red | Notifications could not be handed on to people's phones, or an email about a claim, a purchase request or a guest pastor could not be sent. What was said tells which |
| **Background request**, orange | Another request the database made did not work |

The page shows the newest 200. **Put all away** clears the lines on the page, after a question. It is there only when the list has something in it.

### Timed jobs

This tile is folded, unless a job has failed in the last day. The line under the heading says how many jobs there are and whether any failed. Jobs that failed come first, then those switched off, then those that have not run, then the rest by name.

| Label | Meaning |
|---|---|
| **1 of 1 failed**, red | How many of its runs in the last day failed |
| **Switched off**, orange | The job is there but does not run |
| **Has not run in the last day**, grey | It may only run now and then |
| **24 runs, none failed**, green | All is well |

If there are no jobs at all, it says **No timed jobs are set up.**

Under each name are its times, in the short code that clocks on servers use and in UTC (the world's standard clock), and when it last ran. Every job is explained in [Timed jobs](/database/timed-jobs).

### The question before putting an error away

| Part | Words |
|---|---|
| Title | **Put this error away?** |
| Text | It says how many reports are removed, and "If it happens again it comes back, and you are told again." |
| Buttons | **Cancel** and **Put away** |

### The question before putting failures away

| Part | Words |
|---|---|
| Title | **Put these away?** |
| Text | "The list is emptied. Anything that fails again is recorded again, and you are told again." |
| Buttons | **Cancel** and **Put away** |

Putting something away does not fix it. Escape, or a tap outside, closes either question and changes nothing.

## How it works

### From a broken page to this room

```mermaid
flowchart TD
  A["Something goes wrong on a device"] --> B{"Is it worth reporting?"}
  B -->|"No"| C["Not sent"]
  B -->|"Yes"| D["Sent with the page, the version and the device"]
  D --> E{"Same person, page, version and message this hour?"}
  E -->|"Yes"| F["Added to the count"]
  E -->|"No"| G["Kept as a new report"]
  G --> H["A broken page shows its reference"]
  F --> I["Shown in this room"]
  G --> I
```

**Not sent**, because they are not faults in the app:

- No connection.
- A page from an older version that is no longer there.
- An account that was blocked or removed.
- A sign-in that ran out.
- A save that a rule refused, or something sold out.
- Faults of browser extensions.

**What a report never holds:** anything somebody typed, or the secret part of a link. The page's address is kept without what comes after a `?` or `#`.

A page that breaks says **This page ran into a problem**, then "It has been reported. Reference" with the eight letters and numbers.

There are limits, so one fault cannot fill the list. A device sends at most 12 different errors each time the app is loaded, and waits five minutes before it sends the same one again. The database takes a limited number each hour and each day.

### The app's own work

```mermaid
flowchart TD
  A["Every hour, at 17 minutes past"] --> B["Failures are copied to the list"]
  C["A phone service refuses notifications"] --> B
  B --> D["Every day at 07:05 UTC"]
  E["New errors from devices"] --> D
  D --> F{"Anything new since the last note?"}
  F -->|"Yes"| G["Everybody with the right gets one note"]
  F -->|"No"| H["Nobody is told"]
```

### The timed jobs behind this room

| When, in UTC | What it does |
|---|---|
| Every hour, at 17 minutes past | Copies failed jobs and failed requests to the list |
| 07:05 every day | Sends the daily note, if there is something new |
| 07:35 every day | Looks at how full the file store is |
| 03:40 every day | Deletes reports and failures older than 30 days |
| 03:30 every day | Clears the database's own long logs |

### From outside the app

An app that is down cannot say so itself. So there is a page made for checks from outside, `/api/health`, which says whether the site and the database answer. A check on GitHub is written to ask it, to open an issue when there is no answer, and to close the issue when all is well again. See [Monitoring](/build/monitoring).

## What it tells people

| When | Who | Where | What it says |
|---|---|---|---|
| Once a day, only when something new has failed | Everybody with `settings.health` | The bell, and the phone | It counts what is new, for example "App health: 2 timed jobs failed, 3 new errors on people's devices. Settings › App Health has the details." |
| The file store is at 80% or more, at most once in seven days | Everybody with `settings.health` | The bell, and the phone | For example "File storage is 82% full (840 MB of 1 GB). Settings › App Health shows what is using it; uploads stop working once it is full." |

Both open this room. No email is sent. An error of a kind already on the list does not count as new. See [Notifications](/messages/notifications).

## What is kept, and for how long

| What | Where | How long |
|---|---|---|
| Errors from devices | `client_errors` | 30 days after it last happened, or until put away |
| What failed in the app's own work | `health_events` | 30 days after it failed. Putting it away takes it off the list and keeps the row, so it is not copied in again as new |

An error from a device that is put away is deleted. Neither kind can be brought back to the list. When somebody's account is removed, their reports stay without a name and read **A visitor, not signed in**. See [Platform tables](/database/platform) and [How long things are kept](/data/how-long-things-are-kept).

The page does not change by itself while you look at it. Press **Read again**.

## Settings that change this page

| Setting | Where | What it does |
|---|---|---|
| Who can open this room, and who gets the daily note | [Settings › Access & Privileges](/settings/access-and-privileges) | `settings.health` |

The 30 days cannot be changed in the settings.

## When something goes wrong

| What happens | What you see |
|---|---|
| One part cannot be read | That tile shows a red strip with the reason and **Try again**. The others still show |
| Something cannot be put away | **That could not be put away.** or the reason |
| The file store is nearly full | "uploads stop when it is full" beside **Files**. See [What grows](/data/what-grows) |
| Somebody reads you a reference that is not on the list | It has been put away, or it is older than 30 days |

:::tip
A single error, once, on one phone is often nothing. The same error from several people, or on the newest version, is worth passing on with its reference.
:::

## Where it lives in the code

- `frontend/src/pages/SettingsPage.tsx`
- `frontend/src/components/AppHealthCard.tsx`
- `frontend/src/components/ErrorScreen.tsx`
- `frontend/src/lib/appHealth.ts`
- `frontend/src/lib/clientErrors.ts`
- `frontend/src/lib/schemaNeeds.ts`
- `frontend/api/health.js`
- `frontend/api/_health.js`
- `.github/workflows/uptime.yml`
- `frontend/src/components/AppHealthCard.test.tsx`
- Database functions: `report_client_error`, `health_collect`, `health_daily_note`, `storage_watch`, `storage_overview`, `push_note_failures`, `delete_old_health_records`, `prune_platform_logs`, `schema_version`
