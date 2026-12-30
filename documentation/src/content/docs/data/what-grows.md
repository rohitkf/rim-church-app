---
title: What grows, and how much room is left
description: What takes room in the database and the file storage, what keeps growing, and when the free limits would be reached.
sidebar:
  order: 2
---

The app keeps two kinds of thing, and each has its own limit on the free plan of Supabase, the company whose servers hold them.

| Store | What is in it | Free limit | Used | Share |
|---|---|---|---|---|
| **Database** | Everything typed or tapped: people, services, rotas, claims, settings | 500 MB | 56 MB | 11% |
| **Files** | Everything uploaded: receipts, pictures, handbooks, the logo | 1 GB | 9.9 MB | 1% |

The sizes on this page were read on 26 December 2026. The rates come from the 155 days before that, since 24 July 2026. Today's figures are always in [Settings › App Health](/settings/app-health).

**In short:** at today's pace neither limit is reached for many years. The files are the ones to watch, because one photo takes as much room as hundreds of rows of text.

| | In the files | In the database |
|---|---|---|
| **Takes the most today** | Payment proofs for events (5.3 MB), receipts on claims (1.8 MB), event pictures (1.3 MB) | The database's own workings (20 MB), all the app's tables together (17 MB), live-update messages (12 MB) |
| **Will keep growing** | Receipts, about 22 MB a year. Event pictures, about 16 MB a year. Purchase files, about 2 MB a year | Records kept for good, about 3.5 MB a year. Sign-in tokens, about 3 MB a year |
| **Goes up, then stays level** | Payment proofs, at about 21 MB | Live-update messages, the log of timed jobs, and everything that [clears itself](/data/how-long-things-are-kept#clears-itself) |
| **In five years, as expected** | 226 MB of 1,024 MB | 91 MB of 500 MB |

The working behind every figure is in [the forecast](#the-forecast).

## What takes the most room today

### In the database

```mermaid
pie showData
  title The database in MB
  "Postgres's own catalogue" : 20
  "The app's tables" : 17
  "Live-update messages" : 12
  "Log of timed jobs" : 3.5
  "Sign-in" : 3
  "Everything else" : 0.5
```

| Part | Size | What it is | Does it grow? |
|---|---|---|---|
| Postgres's own catalogue | 20 MB | The database's list of its own tables, columns, functions and rules. Postgres is the database program. | Only when the app gains features |
| The app's tables | 17 MB | 175 tables. Most take between 16 and 100 kB, and much of that is the fixed cost of having a table and its indexes at all. An index is a sorted list that makes looking things up quick. | Slowly |
| Live-update messages | 12 MB | The short messages that tell open screens something has changed. About 9,000 are written a day. | No. Each day has its own section, and the platform drops old sections after a few days |
| Log of timed jobs | 3.5 MB | A line for each run of each [timed job](/database/timed-jobs) | No. Lines older than one day are removed every night |
| Sign-in | 3 MB | Accounts, sessions and the tokens that keep people signed in | Slowly, with the number of sign-ins |

These are the largest single tables.

| Table | Size | Why |
|---|---|---|
| `onboarding` | 3.9 MB | Which parts of the tour each person has seen. It holds one row a person. The rows are small but rewritten often, and the size is mostly room left by old versions, which Postgres uses again. |
| `cron.job_run_details` | 3.5 MB | The log of timed jobs, kept for one day |
| `realtime.messages` | 2.9 MB a day | The live-update messages, one section a day |
| `auth.refresh_tokens` | 1.3 MB | The tokens that keep people signed in |
| `notifications` | 0.5 MB | The bell. Only the newest ones for each person are kept |
| `activity` | 0.4 MB | The activity list, emptied every week |
| `net._http_response` | 0.4 MB | Answers to calls the database made, cleared by the platform within hours |
| `availability_history` | 0.3 MB | Changes to who can serve. It goes when the service goes |
| `permission_catalog` | 0.3 MB | The list of every right. It grows only when the app gains a right |

Every other table is under 0.3 MB.

### In the files

```mermaid
xychart-beta
  title "Files by kind, in MB"
  x-axis ["Payment proofs", "Receipts", "Event pictures", "Logo and icons", "Handbooks", "Purchase files", "Giving QR"]
  y-axis "MB" 0 --> 6
  bar [5.3, 1.8, 1.3, 0.9, 0.5, 0.2, 0.2]
```

| Kind | Bucket | Size | Does it grow? |
|---|---|---|---|
| Payment proofs for event tickets | `registration-proofs` | 5.3 MB | Rises, then levels. Cleared 90 days after the event |
| Receipts on expense claims | `expense-receipts` | 1.8 MB | **Yes.** Kept as long as the claim is kept |
| Pictures for registration events | `registration-images` | 1.3 MB | **Yes.** Kept as long as the event is kept |
| The logo and the app's icons | `branding` | 0.9 MB | No. A new one replaces the old one |
| Team handbooks | `handbooks` | 0.5 MB | No. One a team, and a new one replaces the old one |
| Files on purchase requests | `purchase-files` | 0.2 MB | **Yes.** Kept as long as the request is kept |
| The Giving QR picture | `giving` | 0.2 MB | No. A new one replaces the old one |
| Guest pastors' photos and files | `guest-pastors` | Empty | Will grow slowly once used |
| Inventory documents | `inventory-docs` | Empty | Will grow slowly once used |
| Profile pictures | `avatars` | Empty | No. The app has no screen that uploads one |

The parts are rounded, so they come to a little more than the 9.9 MB in all. A bucket is a named folder in the file storage with its own rules. [Files](/data/files) describes each one.

## What stays level

Most of what the app writes has a time after which it is removed, so it reaches a size and stays there. The days below are the ones in use. Those marked with a star can be changed in Settings, most of them in [Page by Page](/settings/page-by-page) and [General](/settings/general).

| What | Kept for |
|---|---|
| Services, with their running order, rota and checklists \* | 14 days after the service |
| Notifications \* | The newest 10 for each person. Unread ones may stay longer, up to 50 |
| Team chat \* | 30 days |
| Church Updates \* | Until their end time, which starts at 30 days after posting |
| Polls \* | Until their clear time, which starts at 7 days after the deadline |
| Feedback that is dealt with, and issues that are resolved \* | 14 days |
| Debriefs \* | 14 days after the service |
| Clock-ins \* | 28 days |
| Prayer requests that are closed or answered \* | 30 days after that |
| Calendar events that are over \* | 60 days |
| Personal details on event registrations \* | 90 days after the event |
| Recently deleted \* | 30 days |
| The message board, the activity list, sent alerts, and stage layouts of services already held \* | Cleared every week, on Tuesday |
| Finished call requests | 90 days |
| The record of exports that were emailed | 180 days |
| Records of failures in App Health | 30 days |
| The record of emails sent to staff and to people paid | 30 days |
| Log of timed jobs | 1 day |

[How long things are kept](/data/how-long-things-are-kept) has the full list and the exact rules.

## What keeps growing

Some things are kept for good on purpose, because the church may need to look back at them.

| Group | Tables |
|---|---|
| Who changed whose rights | `permission_changes`, `ownership_transfers` |
| The history of claims and purchases | `expense_claim_events`, `purchase_request_events` |
| The claims and purchases themselves, and their lists of files | `expense_claims`, `expense_claim_items`, `expense_claim_files`, `expense_claim_file_emails`, `purchase_requests`, `purchase_request_files` |
| Giving records | `gifts`, `givers`, `gift_aid_declarations`, `gift_reports`, `gift_aid_claims`, `giving_collections`, `giving_small_claims` |
| People, and when they finished the joining form | `profiles`, `invitations`, `guests`, `team_join_requests`, `profile_completions` |
| The staff rota | `staff_shifts`, `staff_weeks` |
| The church card's record | `church_card_events` |
| What people said about the church | `church_feedback` |
| People new to the church | `newcomers` |
| Registration events, and their registrations once the personal details are gone | `registration_events`, `registration_orders`, `registration_order_tickets`, `registration_check_ins` |
| Safeguarding checks | `dbs_log` |
| Inventory and its history | `inventory_items`, `inventory_documents`, `inventory_events` |
| Songs, stage templates and requests for them | `songs`, `stage_templates`, `stage_template_requests` |
| Guest pastors, their visits, and mail to them | `guest_pastors`, `guest_pastor_visits`, `guest_pastor_files`, `guest_pastor_mail` |
| Pastors' diaries, and meetings asked for | `diary_entries`, `diary_bookings` |
| When a team should arrive, for each day that has a time of its own | `department_call_times` |
| Changes to the database itself | `schema_migrations` |

"For good" means that no clock removes them. Some can still be deleted by hand. [Kept for ever](/data/how-long-things-are-kept#kept-for-ever) names every such table. The ones missing here hardly grow, such as the settings, the teams and the lists of categories. All of these together gain about 10 rows a day. The busiest are the changes to the database, the log of rights and the joining form. The forecast below reckons 1 kB for a row with its share of the indexes.

In the files in use today, only three kinds build up year after year: receipts, event pictures and purchase files.

## The forecast

:::note
This is an estimate from about five months of use, during which the app was still being built and more people were joining. Treat it as a guide to the scale and not as a promise. Read the real figure in [App Health](/settings/app-health) once in a while.
:::

### The database

**Expected.** Two things grow.

| What grows | The arithmetic | A year |
|---|---|---|
| Rows kept for good | 10 rows a day × 365 days × 1 kB | about 3.5 MB |
| Sign-in tokens | 1.3 MB in 155 days, so 1.3 ÷ 155 × 365 | about 3 MB |
| Together, rounded up | | **about 7 MB** |

**Worst case.** Suppose that all 17 MB of the app's tables were real growth, and that it goes on at that rate for ever. That is 17 ÷ 155 × 365, or **about 40 MB a year**. It is far too high on purpose, since much of the 17 MB is the fixed cost of having the tables.

| At the end of | Expected | Worst case |
|---|---|---|
| 2026, today | 56 MB (11%) | 56 MB (11%) |
| 2027 | 56 + 7 = **63 MB** (13%) | 56 + 40 = **96 MB** (19%) |
| 2028 | 56 + 14 = **70 MB** (14%) | 56 + 80 = **136 MB** (27%) |
| 2029 | 56 + 21 = **77 MB** (15%) | 56 + 120 = **176 MB** (35%) |
| 2030 | 56 + 28 = **84 MB** (17%) | 56 + 160 = **216 MB** (43%) |
| 2031 | 56 + 35 = **91 MB** (18%) | 56 + 200 = **256 MB** (51%) |
| 500 MB is reached | (500 − 56) ÷ 7, in about 63 years | (500 − 56) ÷ 40, in about 11 years |

### The files

**Expected.** Three kinds build up, and one rises once and then levels. Each of the four has had uploads in one month only so far. So the sum takes that month as a normal one and repeats it. This is the weakest part of the forecast, and the reason for the worst case below it.

| What | The arithmetic | Result |
|---|---|---|
| Receipts | 1.8 MB a month × 12 | 21.6 MB a year |
| Purchase files | 0.2 MB a month × 12 | 2.4 MB a year |
| Event pictures | 1.3 MB a month × 12 | 15.6 MB a year |
| **These three together** | 21.6 + 2.4 + 15.6 | **about 40 MB a year** |
| Payment proofs | 5.3 MB a month, each kept about 4 months (while tickets are on sale, then 90 days) | levels at about 21 MB |
| Everything else | The logo, handbooks and QR picture are replaced, not added to | stays as it is |

Today's 10 MB already has 5 MB of payment proofs in it, so those add about 16 MB more, once.

**Worst case.** Ten times as many uploads of every kind: 400 MB a year, with payment proofs levelling at about 210 MB. That gives a starting point of about 215 MB.

| At the end of | Expected | Worst case |
|---|---|---|
| 2026, today | 10 MB (1%) | 10 MB (1%) |
| 2027 | 26 + 40 = **66 MB** (6%) | 215 + 400 = **615 MB** (60%) |
| 2028 | 26 + 80 = **106 MB** (10%) | 215 + 800 = **1,015 MB** (99%) |
| 2029 | 26 + 120 = **146 MB** (14%) | 215 + 1,200 = 1,415 MB, **over the limit** |
| 2030 | 26 + 160 = **186 MB** (18%) | 215 + 1,600 = 1,815 MB, **over the limit** |
| 2031 | 26 + 200 = **226 MB** (22%) | 215 + 2,000 = 2,215 MB, **over the limit** |

| | The app warns, at 80% (819 MB) | Full (1,024 MB) |
|---|---|---|
| Expected | (819 − 26) ÷ 40, about 20 years | (1,024 − 26) ÷ 40, about 25 years |
| Worst case | (819 − 215) ÷ 400, about 1 year and 6 months | (1,024 − 215) ÷ 400, about 2 years |

```mermaid
xychart-beta
  title "Files in MB, expected (lower) and ten times as busy (upper)"
  x-axis ["Today", "1 year", "2 years", "3 years"]
  y-axis "MB (the limit is 1024)" 0 --> 1500
  line [10, 66, 106, 146]
  line [10, 615, 1015, 1415]
```

### What would change the forecast

- **PDFs.** Photos of receipts are made smaller before they are sent. PDFs are not. At the largest size allowed, 5 MB, about 200 files would fill the whole 1 GB.
- **A big event with paid tickets.** Payment proofs are the largest kind today, and they are not made smaller. They go again 90 days after the event.
- **Longer keeping times.** Each keeping time that is raised in Settings raises the level at which that kind settles.
- **Files on guest pastors.** A single file there may be up to 10 MB.

## How the app warns

### File storage: a notification at 80%

A timed job, `storage-watch`, runs every morning at 07:35 UTC (UTC is the same as British winter time). It adds up the size of every file. At 80% of 1 GB or more, it puts this in the bell, and on the phones of those who have notifications there, with the real figures:

> **File storage is 82% full (840 MB of 1 GB). Settings › App Health shows what is using it; uploads stop working once it is full.**

| Question | Answer |
|---|---|
| Who gets it? | Everybody who holds the right `settings.health`. The Owner always does. Out of the box an Admin does too, and nobody else. The church can change this in [Settings › Access & Privileges](/settings/access-and-privileges). |
| How often? | Not again while one from the last seven days is still in a bell. After that it comes again, for as long as the storage is 80% full or more |
| Where does it lead? | To [Settings › App Health](/settings/app-health) |

### The figures in App Health

**How it stands** in App Health shows both sizes whenever somebody who holds `settings.health` looks. **Read again** fetches them afresh. **Files** is one figure for all the files together, and **What the files are** under it gives the size of each bucket.

| Figure | The note under it |
|---|---|
| **Database** | "The free plan holds 500 MB" |
| **Files** | The share, such as "1% of the free plan’s 1 GB". From 80% it adds "uploads stop when it is full" |

:::note
The database's size has no notification of its own. App Health is the place to see it. A look once or twice a year is enough at the pace above.
:::

## What happens at the limit

The limits belong to Supabase's free plan, not to the app. The app never blocks an upload or deletes anything because room is short.

- **Files:** once the storage is full, uploads stop working. A new receipt, picture or handbook is refused until there is room again.
- **Database:** the app has no rule of its own for a full database. Supabase decides what follows, and its own documentation says what that is.

So the time to act is when the 80% notification comes, not when the storage is full.

## What to do when it gets close

Start with what costs nothing.

1. **Look at App Health** to see whether it is the database or the files.
2. **For the files, remove what is no longer needed.** The order below goes from the most room to the least.
   - Old registration events, in [Registrations](/screens/registrations). Deleting one removes its picture and its payment proofs. It is refused while somebody on it has paid and is not refunded.
   - Old expense claims, in [Expense Claims](/screens/expense-claims). Once a claim is paid, only the Owner can delete it. The receipts go after the claim leaves [Recently deleted](/data/recently-deleted). Check first how long the church has to keep its financial records.
   - Old purchase requests, in [Purchase Requests](/screens/purchase-requests). Once the price has been checked and approved for the team, only the Owner can delete one. Its files go at once.
   - Documents on [inventory items](/screens/inventory) and files on [guest pastors](/screens/guest-pastor) that nobody needs.
3. **Or let files go sooner.** **Registration details are kept for**, in [Settings › Page by Page](/settings/page-by-page), decides how long payment proofs stay. **Deleted things can be put back for**, in [Settings › General](/settings/general), decides how long the files of deleted claims wait.
4. **For the database, shorten the keeping times** in [Settings › Page by Page](/settings/page-by-page). [Timed jobs](/database/timed-jobs) in the night, most of them between 02:30 and 03:50 UTC, then remove what is older.
5. **Move to a paid plan of Supabase.** Compare its limits with the forecast above before deciding.

After a change of plan, a developer has to tell the app about the new limits, because they are written into it:

| What | Where |
|---|---|
| The file limit used for the 80% notification and for App Health | The database function `storage_limit_bytes()` |
| The words "1 GB" in the notification | The database function `storage_watch()` |
| The words "The free plan holds 500 MB" in App Health | `frontend/src/components/AppHealthCard.tsx` |
| The words "of the free plan’s" in App Health. The "1 GB" after them follows `storage_limit_bytes()` | `frontend/src/lib/appHealth.ts` |

:::tip
Deleting rows does not always make the database's figure smaller straight away. Postgres keeps the freed room and uses it for new rows, so the figure stops rising and does not drop.
:::

## Where this is in the code

- `frontend/src/components/AppHealthCard.tsx`
- `frontend/src/lib/appHealth.ts`
- `frontend/src/lib/appSettings.ts`
- `frontend/src/lib/uploadLimits.ts`
- `supabase/migrations/0132_supabase_logs_and_upload_limits.sql`
- `supabase/migrations/0284_the_app_says_when_something_broke.sql`
- `supabase/migrations/0343_a_claim_for_what_was_spent.sql`
- `supabase/functions/push-notify/index.ts`
