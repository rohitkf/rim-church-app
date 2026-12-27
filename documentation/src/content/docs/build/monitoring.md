---
title: Monitoring
description: How anybody finds out that something is wrong, from a broken page on one phone to the whole app being down, and where every record of it is kept.
sidebar:
  order: 8
---

Two kinds of watching go on all the time. The app watches itself from the inside: errors on people's devices, timed jobs, notifications that did not arrive. And GitHub, where the code is kept, watches it from the outside, because an app that is down cannot say so.

| What is watched | How often | Where it tells you |
|---|---|---|
| Errors on people's devices | As they happen | [Settings › App Health](/settings/app-health), and one line a day in the bell |
| Timed jobs, notifications and background requests that failed | Gathered every hour | The same |
| How full the file store is | Every morning | The bell, from 80% |
| Is the app up? | Every half hour, and every 10 minutes from Sunday morning to mid-afternoon | An issue on GitHub |
| Does the database match the code? | Every Tuesday | An issue on GitHub |
| Known weaknesses in the packages | Every Monday | An issue on GitHub |
| Did a ticket email arrive? | As the mail company reports it | On the registration itself |

An **issue** on GitHub is a note with a title that stays open until it is dealt with. GitHub emails it to whoever it is given to, which here is whoever owns the repository.

## From the inside

### Errors on people's devices

When a page breaks on somebody's phone, the app sends a short report to the database by itself. Nobody has to do anything, and it works for people who are signed out too.

```mermaid
flowchart TD
  A["Something goes wrong on a device"] --> B{"Is it a real fault?"}
  B -- "No signal, or refused as it should be" --> C["Nothing is sent"]
  B -- "Yes" --> D["Private codes are taken out of the address"]
  D --> E["The report goes to the database"]
  E --> F{"The same from this person within the hour?"}
  F -- "Yes" --> G["Counted on the first one"]
  F -- "No, and under the limits" --> H["Kept for 30 days"]
  H --> I["In App Health, and in tomorrow's note"]
```

**What catches it.** Each report says which net it fell into:

| Kind | What happened | In App Health |
|---|---|---|
| `page` | A page could not be drawn | **A page could not be drawn** |
| `boundary` | The whole app failed | **The app itself failed** |
| `window` | An error outside a page | **An error outside a page** |
| `promise` | Something left running in the background failed | **Something left running failed** |
| `query` | Reading from the database failed | **A read failed** |
| `save` | Saving failed | **A save failed** |

**What is in a report.**

| Part | Longest |
|---|---|
| The error's own words | 500 letters |
| Where in the code it happened | 2,000 letters |
| The page's address, without anything after a question mark | 200 letters |
| Which build of the app | 40 letters |
| What the browser calls itself, and the size of its window | 200 letters |
| Whether the app is installed on the device | |
| Who was signed in, if anybody | |

The codes in the addresses of tickets, claims and guests' forms are blanked before the report leaves the device. When the database refuses a row, what was in the row is not sent.

**What is not reported,** because it is not a fault: no connection, a tab left open from an older version, an account that is removed or blocked, a closed app, a sign-in that has run out, something that is simply not there, and scripts that a browser add-on puts into the page.

**How it is held back,** so that one bad day cannot fill the database:

| Limit | How much |
|---|---|
| Different errors from one opening of the app | 12 |
| The same error again from the same device | After 5 minutes |
| The same error, person, page and build within an hour | Counted, not written again |
| From one person | 20 an hour |
| From everybody signed out, together | 30 an hour |
| From everybody | 500 a day |
| Kept at once | 5,000 |

**The reference.** A broken page shows eight letters and digits, such as "It has been reported. Reference 1A2B3C4D". They are the start of the report's own number, and they find it in App Health.

**The browser's own refusals.** The browser is told which scripts it may run ([Security](/build/security#what-the-browser-is-told)). If it refuses one, that is reported too, as **Blocked by the content policy:** with the rule that refused it and the address it came from. What a browser add-on put there is left out.

### The app's own work

The database does a good deal by itself: jobs on a clock, notifications to phones, calls to the [server functions](/build/server-functions). The platform keeps its own notes about those for a short time only. So every hour, at 17 minutes past, `health_collect` copies the failures into a table of the app's own.

| Kind | In App Health | What failed |
|---|---|---|
| `job` | **Timed job** | A job on the clock ended with an error |
| `push` | **Notification to phones** | The sender could not be reached, the phone companies refused messages, or an email about a claim, a purchase or a guest pastor could not be sent |
| `call` | **Background request** | Another call from the database did not get a good answer |

The sender also writes here directly, for example **3 of 41 pushes did not reach a phone: 403 ×2, no answer ×1**. It may write 20 lines an hour. If the database has not been told where the sender is, the line begins **Push is not set up on this database**.

[Timed jobs](/database/timed-jobs) lists every job and what it does.

### The daily note

At 07:05 UTC, `health_daily_note` gathers the failures once more and looks for anything it has not told yet. If there is something, everybody with `settings.health` gets one line in the bell, such as:

**App health: 1 timed job failed, 2 new errors on people's devices. Settings › App Health has the details.**

- With nothing new, nothing is sent.
- An error that has been told once is not told again while its report is kept, however often it comes back. If somebody puts it away and it happens again, it is told again.
- Out of the box `settings.health` belongs to the Owner and Admins.

### Space

At 07:35 UTC, `storage_watch` adds up every file. From 80% of the 1 GB that the plan holds, the same people get a line that says how full it is and that uploads stop once it is full. It comes once a week at most.

The size of the database is not watched in this way. It is shown in App Health beside the 500 MB that the plan holds, and [What grows](/data/what-grows) says what takes the room.

### Looking at it now

[Settings › App Health](/settings/app-health) asks the database how things stand at this moment (`health_overview`): each timed job with its last run and how many runs failed in the last day, errors in the last day, notifications in the last 6 hours, the size of the database, how many connections are in use, and which [migration](/build/deploying#changes-to-the-database) it has reached. `storage_overview` adds how full the file store is. The room lists the newest 500 error reports and the newest 200 failures.

## From the outside

### The health check

The app has an address that says whether it is well: `/api/health`. It answers yes only when both the app and the database answer. [Web functions](/build/web-functions#the-health-check) describes it.

It is open to anybody and gives away nothing about people.

### Is it up?

The workflow `uptime.yml` runs at these times, in UTC:

| When | How often |
|---|---|
| Always | Every half hour, at 8 and 38 past |
| Sunday, 05:00 to 15:00, as well | Every 10 minutes, at 3, 13, 23 and so on past the hour |

```mermaid
flowchart TD
  A["Time to look"] --> B["Ask for the app, and for its health"]
  B --> C{"Are both well?"}
  C -- "No" --> D["Try again after 20 seconds, three tries in all"]
  D --> E{"Still not well?"}
  E -- "Yes" --> F["Open an issue, or bring the open one up to date"]
  E -- "No" --> G["All is well"]
  C -- "Yes" --> G
  G --> H["If an issue was open, say so on it and close it"]
```

It asks for two things: `/sw.js`, which must hold the mark of a finished build, and `/api/health`. The issue has the label `app-down`. While the app is down there is one issue and not a new one each time, and the run itself is marked as failed.

### Does the database match the code?

On Tuesdays, `database-drift.yml` reads the database's own list of changes at `/api/ledger` and compares it with the files in the code:

| What it can find | What it means |
|---|---|
| A change in the code that the database has not had | It was never run, or was run and not written down |
| A change in the database that is not in the code on `main` | It was run from work that was never released |
| A different fingerprint, or another name for the same number | A file was edited after it had run |
| The database is behind what the app needs | People may see **The app is being updated** |

It opens one issue with the label `database-drift`, and closes it when all is right. If the list cannot be read, it says that it does not know, and does not say that all is well.

### Weaknesses in the packages

On Mondays, `dependency-audit.yml` asks whether any package that the app is built from has a known weakness marked high or worse. It uses one issue with the label `dependencies`.

### How the issues behave

All three use the same small piece, `tell-owner`:

- one open issue for each kind of trouble,
- while it lasts, the issue's text is brought up to date without another email,
- when it is over, a comment says so and the issue is closed,
- if GitHub itself does not answer, it tries up to four times more.

### Checking that the watchers are awake

GitHub starts timed workflows when it has room. They may be late, and GitHub switches them off in a public repository where nothing has happened for 60 days. A watcher that is asleep looks just like a watcher with nothing to say.

:::tip
On GitHub, open **Actions**, choose the workflow and look for a recent run marked **Scheduled**. If there is none, press **Run workflow** to run it by hand.
:::

## Emails

For tickets, the mail company reports what became of each email, and the registration shows it. See [How the app knows an email arrived](/messages/emails#how-the-app-knows-an-email-arrived). For all other emails the app knows that the mail company took them, and no more. A failure to send is a line in App Health.

## Other logs

| Where | What is in it | Who can read it |
|---|---|---|
| Supabase, **Logs** | Requests to the database, sign-ins, what each server function wrote as it ran | Whoever can open the Supabase project |
| Vercel, the project's logs | Builds, and what the web functions wrote | Whoever can open the Vercel project |
| GitHub, **Actions** | Every run of every check and watcher | Anybody, as the repository is public |
| The mail company | Every email and what became of it | Whoever can open that account |

How long those companies keep their logs depends on the plan.

## What is kept, and for how long

| What | Table | How long |
|---|---|---|
| Errors from devices | `client_errors` | 30 days after each was last seen, or until somebody puts it away |
| Failures in the app's own work | `health_events` | 30 days. Putting one away hides it and keeps the row |
| The platform's note of every run of a timed job | Outside the app's own tables | 1 day |
| The platform's note of each call to the notification sender | Outside the app's own tables | 7 days |
| The list of migrations | `schema_migrations` | For ever |

The 30 days are kept by `delete_old_health_records` at 03:40 UTC, and the platform's notes are cleared by `prune_platform_logs` at 03:30 UTC. [Platform](/database/platform) has the tables.

## Where to look first

| What you hear | Look at |
|---|---|
| "The app won't open" from everybody | `/api/health` |
| "The app won't open" from one person | Their connection, then App Health for their name |
| "The page broke and gave me a number" | App Health, and find the reference |
| "I got no notification" | App Health for failures, then [Phone push](/messages/phone-push#when-something-goes-wrong) |
| "I got no email" | The registration for a ticket, App Health for anything else |
| "Something did not clear itself" | The timed jobs in App Health |
| "A new thing does not work" | The migration number in App Health |

## Where it lives in the code

- `frontend/src/lib/clientErrors.ts`
- `frontend/src/lib/appHealth.ts`
- `frontend/src/components/AppHealthCard.tsx`
- `frontend/api/health.js`
- `frontend/api/_health.js`
- `frontend/api/ledger.js`
- `.github/workflows/uptime.yml`
- `.github/workflows/database-drift.yml`
- `.github/workflows/dependency-audit.yml`
- `.github/actions/tell-owner/action.yml`
- `scripts/migration-ledger.mjs`
- The database functions `report_client_error`, `health`, `health_collect`, `health_daily_note`, `health_overview`, `health_watchers`, `storage_watch`, `push_note_failures`, `delete_old_health_records` and `prune_platform_logs`
