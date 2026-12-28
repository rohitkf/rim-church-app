---
title: Timed jobs
description: Every job the database runs by itself, when it runs, what it does and deletes, and what happens if a run is missed.
sidebar:
  order: 2
---

A timed job is a piece of work the database does by itself at a set time. Nobody has to have the app open. The timer is a part of the database called `pg_cron`, and it holds 34 jobs. Each one runs a single database function (one runs two).

A timer line has five parts: minute, hour, day of the month, month, day of the week. `30 2 * * *` means half past two, every day.

## The clock the jobs run on

The timer keeps **UTC**, the world's standard time, which never changes for summer. The United Kingdom is on UTC in winter and one hour ahead in summer. So a job set for 03:00 runs at 03:00 in the UK from the end of October to the end of March, and at 04:00 for the rest of the year.

Many jobs then ask a second question: what day and time is it **at church**? That is worked out in the church's own time zone, which is a setting (**The church's time zone** in [General](/settings/general), `Europe/London` to start with). A reminder promised for eight in the evening goes at eight in the evening all year, because the job runs every minute or every hour and checks the church's clock each time.

```mermaid
flowchart TD
  A["The timer reaches a job's time, in UTC"] --> B{"Does the job depend on the church's own day or hour?"}
  B -->|"No"| E["Do the work"]
  B -->|"Yes"| C["Work out the day and time at church"]
  C --> D{"Is it due now?"}
  D -->|"No"| F["Do nothing until next time"]
  D -->|"Yes"| E
  E --> G{"Did it fail?"}
  G -->|"No"| H["Noted in the timer's log for a day"]
  G -->|"Yes"| I["Copied to App Health within the hour"]
```

## All of them at a glance

| Job | UTC | UK in winter | UK in summer | In a few words |
| --- | --- | --- | --- | --- |
| `clock-in-addresses` | every minute | the same | the same | Turns clock-in positions into street addresses |
| `clock-in-reminders` | every minute | the same | the same | Reminds people who are due in to clock in |
| `on-my-way-asks` | every minute | the same | the same | Asks people who have not arrived when they will |
| `weekly-call-times` | every minute | the same | the same | Sends each team the week's call times, once a week |
| `announce-held-expense-claims` | every 5 minutes | the same | the same | Tells people about a claim whose sending was cut short |
| `registration-undos-expire` | every 5 minutes | the same | the same | Closes the ten minutes in which a registration change can be undone |
| `staff-mail-again` | every 5 minutes | the same | the same | Sends an email about a claim or a purchase that was written down and never went |
| `rim-availability-reminder` | on the hour | the same | the same | Reminds people who have not said whether they can serve, and tells the heads when answers close |
| `expire-timed-posts` | 5 past each hour | the same | the same | Deletes Church Updates and polls whose time is up |
| `clear-stage-layouts` | 10 past each hour | the same | the same | Clears old stage plans in the chosen hour of the week |
| `health-collect` | 17 past each hour | the same | the same | Collects failures for App Health |
| `delete-old-request-keys` | 47 past each hour | the same | the same | Deletes the marks that stop a change being made twice |
| `clear-message-board` | 00:00 | 00:00 | 01:00 | Empties the message board on its day |
| `clear-sent-alerts` | 00:00 | 00:00 | 01:00 | Empties the record of sent alerts on its day |
| `extend-service-series` | 00:15 | 00:15 | 01:15 | Makes the next repeating services |
| `extend-event-series` | 00:20 | 00:20 | 01:20 | Makes the next repeating church events |
| `delete-expired-debriefs` | 02:30 | 02:30 | 03:30 | Deletes old debrief minutes |
| `delete-old-on-my-way` | 02:40 | 02:40 | 03:40 | Deletes yesterday's "on my way" answers |
| `delete-expired-permission-grants` | 02:45 | 02:45 | 03:45 | Deletes rights given until a date that has passed |
| `delete-old-celebration-wishes` | 02:45 | 02:45 | 03:45 | Deletes yesterday's birthday and anniversary wishes |
| `delete-resolved-issues` | 02:45 | 02:45 | 03:45 | Deletes issues settled long enough ago |
| `delete-old-clock-ins` | 02:50 | 02:50 | 03:50 | Deletes old clock-ins |
| `delete-old-prayer-requests` | 02:55 | 02:55 | 03:55 | Deletes closed and answered prayer requests |
| `apply-retention` | 03:00 | 03:00 | 04:00 | The main tidy-up: services, bells, chat, events, feedback |
| `wipe-paid-claim-bank-details` | 03:15 | 03:15 | 04:15 | Empties bank details on claims paid or turned down over 30 days ago |
| `delete-unconfirmed-accounts` | 03:25 | 03:25 | 04:25 | Deletes sign-ups whose email was never confirmed |
| `prune-platform-logs` | 03:30 | 03:30 | 04:30 | Shortens the database's own logs |
| `registration-anonymise` | 03:35 | 03:35 | 04:35 | Removes people's details from old registrations |
| `delete-old-health-records` | 03:40 | 03:40 | 04:40 | Deletes error reports older than 30 days |
| `clear-finished-call-requests` | 03:45 | 03:45 | 04:45 | Deletes call requests finished over 90 days ago |
| `empty-recycle-bin` | 03:50 | 03:50 | 04:50 | Deletes for good what has been in Recently deleted long enough |
| `registration-files` | 03:55 | 03:55 | 04:55 | Removes receipts and event pictures nothing uses any more |
| `health-daily-note` | 07:05 | 07:05 | 08:05 | One line to whoever looks after App Health |
| `storage-watch` | 07:35 | 07:35 | 08:35 | Warns when file storage is nearly full |

The tidying jobs are spread over about an hour and a half of the night so that they do not all ask for the database at once.

## Every minute

### clock-in-addresses

Function: `clock_in_addresses_tick()`

When somebody clocks in by their phone's position, or asks to be clocked in, the app keeps where they were. This job turns the position into a street address by asking OpenStreetMap, a free public map. It asks one question at a time. A position that cannot be turned into an address is tried again after two minutes or more, and is left without one after five tries, and a question that has had no answer after two minutes is forgotten so the next can go.

While there is something waiting, the job sets up a helper of its own, `clock-in-addresses-now`, which runs every three seconds, and takes it away when the list is empty. The helper is therefore not in the table above.

- **Deletes:** nothing but its own finished questions.
- **If a run is missed:** the address appears a minute later. The clock-in itself is already saved.

### clock-in-reminders

Function: `send_clock_in_reminders()`

It does nothing until the church's place on the map has been set. It then looks at everybody on the rota today who has not clocked in. If **People who said Yes clock in too** is on, it also looks at people who only answered that they can serve.

For each person it starts the set number of minutes before their call time (**Clock-in opens**, 5 to start with) and keeps going for 30 minutes. It never sends after the day's last service has ended. A team with no call time is treated as called for 07:00. Each person gets one of these a day at most:

> Clock in when you arrive — you are called for 08:30.

- **Deletes:** nothing. A mark that the person has been reminded is kept for two days.
- **If a run is missed:** the next minute does it, as long as it is still inside the 30 minutes. After that nobody is reminded for that day.

### on-my-way-asks

Function: `send_on_my_way_asks()`

It works only when **On my way** is on and the church's place is set. From a person's call time, for 20 minutes, it asks once if they have not clocked in, have no request to be clocked in waiting or approved, and have not said they are coming or not coming:

> You were called for 08:30 and have not clocked in. Tell your team when you will be there.

- **Deletes:** nothing.
- **If a run is missed:** the next minute does it inside the 20 minutes. After that nobody is asked.

### weekly-call-times

Function: `send_weekly_call_times()`

It runs every minute but acts once a week: on the day chosen in **Call times are sent to each team every** (Saturday to start with), at or after the time in **Call times are sent at** (20:00 to start with), both on the church's clock. It then writes one notification for each person, for each service day from tomorrow to seven days ahead, naming their teams and when each is called:

> Call times for Sunday 4 January: Media 07:00, Worship 08:00.

It keeps the date it last sent, so it cannot send twice on one day. If the day is set to **Never**, nothing goes.

- **Deletes:** nothing.
- **If a run is missed:** any later minute the same day still sends it. If the whole evening is missed, that week's notice does not go.

## Every five minutes

### announce-held-expense-claims

Function: `announce_held_expense_claims()`

A claim is saved first and its receipts are uploaded after. Nobody is told until the app says the uploads are done, so that the people approving never open a claim that is still missing its papers. If the app was closed half way, this job finds the claim after five minutes and tells people as usual: whoever approves it, the person the money is owed to, and the copy by email.

- **Deletes:** nothing.
- **If a run is missed:** the next run tells them.

### registration-undos-expire

Function: `registration_undos_expire()`

After certain changes to a registration, in the office or at [Reception](/screens/reception), whoever made the change can undo it for ten minutes. This job deletes the kept copy after that.

- **Deletes:** rows of `registration_order_undos` older than ten minutes.
- **If a run is missed:** the copies stay a little longer in the table. The next run removes them.

### staff-mail-again

Function: `staff_mail_again()`

Emails about claims, purchase requests and guest pastors' visits are written to a table and sent at once. This job looks for the ones that have neither gone nor failed for good, between five minutes and one day old, and asks for up to 20 of them to be sent again. See [Emails](/messages/emails).

- **Deletes:** nothing.
- **If a run is missed:** the next one tries. After a day an email is no longer tried.

## Every hour

### rim-availability-reminder

Functions: `remind_unanswered_availability()`, then `notify_availability_closed()`

**The first half** reminds people who have not answered [Availability](/screens/availability). It only sends between 08:00 and 20:59 at church. It looks at services from today to 15 days ahead whose answers are still open, and finds the core members of each serving team who have not answered. The reminder is due the set number of hours before answers close (**Remind whoever has not answered**, 24 to start with, and **0** for never). Nobody is woken: one that would fall at 21:00 or later goes at 20:00 that evening, and one that would fall before 08:00 goes at 20:00 the evening before.

It goes only to people who may open Availability. It is not sent to somebody who still has one unread for that service, or who was sent one less than six days ago.

> Can you serve at the Morning Service on Sunday 4 January? Media is waiting on your answer. Answers close Saturday at 23:59.

**The second half** tells a team's Head and Assisting Heads when answers have closed, if **Tell the heads when answers close** is on. It gives one line a team: how many said yes, maybe and no, how many have not answered, and the names of up to five of those. It goes only to those who may open Availability, and only if the service has not finished. It goes once for each service, within 24 hours of closing, and again only if the closing time is moved later. If answers close in the night, it waits until 08:00.

- **Deletes:** nothing.
- **If a run is missed:** the next hour sends it, while answers are still open (first half) or within 24 hours of closing (second half).

### expire-timed-posts

Function: `expire_timed_posts()`

- **Deletes:** every [Church Update](/screens/church-updates) whose end time has passed, and every [poll](/screens/polls) whose clearing time has passed, with its options, votes and notes.
- **If a run is missed:** the next hour, or the main tidy-up at 03:00, does the same thing. The row rules stop showing them the moment their time is up in any case.

### clear-stage-layouts

Function: `clear_stage_layouts_if_due()`

It runs every hour but acts only on the day in **Layouts clear every** (Tuesday to start with, or **Never**) in the hour in **At** (03:00 to start with), on the church's clock.

- **Deletes:** the [stage layout](/screens/stage-layout) of every service dated before today, with its blocks, comments and log. Saved templates are never touched, and neither is a layout for a service still to come.
- **If a run is missed:** if that one hour is missed, the old layouts wait until next week. They are also deleted when the service itself is.

### health-collect

Function: `health_collect()`

It copies what went wrong into one list, `health_events`: a timed job that failed, and a call out of the database (an email or a phone notification) that got an error back. Each failure is copied once. [App Health](/settings/app-health) shows the list.

- **Deletes:** nothing.
- **If a run is missed:** the next run picks up the same failures, as long as the logs it reads from are still there.

### delete-old-request-keys

Function: `delete_old_request_keys()`

When the app sends a change again because it could not tell whether the first try arrived, it sends the same key with it. The database remembers the key and does the work once.

- **Deletes:** keys older than one hour.
- **If a run is missed:** the table is a little longer until the next run.

## At midnight, UTC

### clear-message-board

Function: `clear_message_board_if_due()`

It acts on the day in **The message board clears every** (Tuesday to start with). The day is read on the UTC clock, so in summer it happens at 01:00 in the UK on that day.

- **Deletes:** every post on the [message board](/screens/messages), every line of the activity feed, and every bell notification that was only about a post.
- **If a run is missed:** the board is cleared a week later.

### clear-sent-alerts

Function: `clear_sent_alerts_if_due()`

The same, for **The record of sent alerts clears every** (Tuesday to start with, or never).

- **Deletes:** the church's record of alerts that were sent. The alerts people received are notifications, which are kept and cleared separately.
- **If a run is missed:** a week later.

### extend-service-series

Function: `extend_service_series()`

A repeating service is a rule, such as every Sunday at half past nine. This job makes the real services from it, 56 days ahead, each with its sessions copied from its template. It skips a date that already has a service of that type, so a run that repeats makes nothing twice. It never goes back over a date it has already passed, so a service somebody deleted stays deleted. If the template has no start time, the service is made without its sessions.

- **Deletes:** nothing.
- **If a run is missed:** the next night catches up. There are eight weeks to spare.

### extend-event-series

Function: `extend_event_series()`

The same for repeating events on the [Calendar](/screens/calendar), 183 days ahead.

- **Deletes:** nothing.
- **If a run is missed:** the next night catches up.

## The night's tidying

Every one of these looks for things **older than** a limit, not things from one exact day. So if a night is missed, the next one deletes two nights' worth and nothing is left behind. That is the answer to "if a run is missed" for all of them.

### delete-expired-debriefs

Function: `delete_expired_debriefs()`

- **Deletes:** the [debrief](/screens/debriefs) of every service whose date is more than the set number of days ago (**Debrief minutes are kept for**, 14 to start with), counted to midnight at church.

### delete-old-on-my-way

Function: `delete_old_on_my_way()`

- **Deletes:** every "on my way" and "not coming" from before today. The app never keeps where the person was.

### delete-expired-permission-grants

Function: `delete_expired_permission_grants()`

- **Deletes:** rights given until a date, once it has passed. The right itself stops working at that moment. This only removes the row.

### delete-old-celebration-wishes

Function: `delete_old_celebration_wishes()`

- **Deletes:** the wishes sent on a birthday or an anniversary before today.

### delete-resolved-issues

Function: `delete_old_resolved_issues()`

- **Deletes:** [issues](/screens/issues) marked **Resolved** more than the set number of days ago (**Resolved issues are kept for**, 14 to start with). One marked **Not resolved** or **Persistent**, or not marked, stays until its service goes.

### delete-old-clock-ins

Function: `delete_old_clock_ins()`

- **Deletes:** clock-ins, their history and the requests to be clocked in, once older than the limit (**Clock-ins are kept for**, 28 days to start with), and the marks of who was reminded once older than two days.

### delete-old-prayer-requests

Function: `delete_old_prayer_requests()`

- **Deletes:** [prayer requests](/screens/prayer-requests) that were closed more than the set number of days ago (**Closed prayer requests are kept for**, 30 to start with), and answered ones after **Testimonies are kept for** (30 to start with, or for ever). An open request is never deleted by age.

### apply-retention

Function: `apply_retention()`

This is the biggest one. In order, it deletes:

| What | When | Setting |
| --- | --- | --- |
| Services, with their sessions, rota, answers, checklists, debriefs, issues, set list and stage layout | The service was more than this many days ago (14 to start with) | **Services are kept for** |
| Bell notifications by age | Older than this many days. Off to start with | **Bell notifications are also cleared after** |
| Bell notifications by number | Read ones beyond the newest 10 for each person. Unread ones are kept further, up to 50, or five times the setting if that is more. Of those about the message board, only the newest one is kept for each person | **Each person's bell keeps** |
| [Team chat](/screens/team-chat) messages | Older than this many days (30 to start with, or never) | **Team chat is kept for** |
| Church Updates and polls whose time is up | The same as the hourly job | |
| [Feedback](/screens/feedback) about the app | Settled as **Done** or **Won't do** this many days ago (14 to start with, or never) | **Settled feedback is kept for** |
| Church events | Ended more than this many days ago (60 to start with, or never) | **Church events are kept for** |
| Lines of the [church card's](/screens/church-card) record | Older than this many months. Never, to start with. Whoever had the card at that time stays | **How long the record is kept**, on the Church Card Tracker |

The settings are in [Page by Page](/settings/page-by-page) and [General](/settings/general). For the whole picture see [How long things are kept](/data/how-long-things-are-kept).

### wipe-paid-claim-bank-details

Function: `wipe_paid_claim_bank_details()`

- **Deletes:** not a claim, only the sort code and account number on claims paid or turned down more than 30 days ago, and on a deleted one in Recently deleted. The last four digits stay. The claim's history gains a line, **Bank details wiped**, made by the app.

### delete-unconfirmed-accounts

Function: `delete_unconfirmed_accounts()`

- **Deletes:** accounts whose email address was never confirmed and that have never been signed in to, seven days after the confirmation link was last sent. It leaves alone anybody who was invited, anybody who has been given something in the app, and the Owner.

### prune-platform-logs

Function: `prune_platform_logs()`

- **Deletes:** the timer's own log of runs older than one day, and the log of calls out of the database older than seven days. With four jobs a minute, the first would otherwise grow fastest of anything in the database.

### registration-anonymise

Function: `registration_anonymise()`

It takes [events](/screens/registrations) whose last date is more than the set number of days ago (**Registration details are kept for**, 90 to start with, or never).

- **Deletes:** the messages of each order, the names of the people on it, and the name, email, phone, notes and payment receipt of whoever registered, with what was known about their emails arriving. Every invite to the event loses its name and address, and stops working. The registration itself stays, with its tickets and what was paid, under the name **Anonymised**. The receipt's file is removed by [`registration-files`](#registration-files). It also deletes any bank details left on a registration that is not owed a refund.
- **Leaves:** somebody who is still owed a refund, until it is marked as sent.

### registration-files

Function: `registration_files_sweep()`

- **Deletes:** proofs of payment that no registration uses, once they are a day old, and event pictures that no event uses, once they are 7 days old. The database cannot remove a file itself, so it asks [`registration-email`](/build/server-functions#registration-email) to.

### delete-old-health-records

Function: `delete_old_health_records()`

- **Deletes:** error reports from people's devices, and the collected failures, once older than 30 days.

### clear-finished-call-requests

Function: `clear_finished_call_requests()`

- **Deletes:** [call requests](/screens/call-requests) that were finished or withdrawn more than 90 days ago, with their history.

### empty-recycle-bin

Function: `empty_recycle_bin()`

- **Deletes:** what has been in [Recently deleted](/data/recently-deleted) longer than **Deleted things can be put back for** (30 days to start with). After this it cannot be put back. The files of a deleted claim or guest pastor are removed from storage the next time somebody who looks after them opens the page.

## In the morning

### health-daily-note

Function: `health_daily_note()`

It collects failures once more. It then counts four things: timed jobs that failed, notifications that could not be sent to phones, background requests that failed, and new kinds of error on people's devices. It sends one bell line to whoever may open App Health (the Owner and Admins out of the box, right `settings.health`), for example:

> App health: 1 timed job failed. Settings › App Health has the details.

If nothing new went wrong, nothing is sent.

- **Deletes:** nothing.
- **If a run is missed:** the next morning's note covers what has not been told yet.

### storage-watch

Function: `storage_watch()`

It adds up the size of every file the app holds. At 80% of 1 GB or more it tells the same people, at most once in seven days:

> File storage is 82% full (840 MB of 1 GB). Settings › App Health shows what is using it; uploads stop working once it is full.

- **Deletes:** nothing.
- **If a run is missed:** it looks again the next morning.

## When the database is not running

The timer lives inside the database, so if the database is stopped, no job runs. It does not run the missed ones afterwards. It carries on from the next time each is due. What that means for each kind of job:

| Kind | After a gap |
| --- | --- |
| Deleting by age | The next run deletes everything that is due. Nothing is lost and nothing is left over |
| Making services and events ahead | The next night makes whatever is missing |
| Trying again (emails, held claims, addresses) | The next run does them. An email is given up after one day |
| Weekly clearing (message board, sent alerts, stage layouts) | Waits for the same day next week |
| Reminders with a short window (clock in, on my way) | Lost once the window has passed |
| Weekly call times | Sent later the same day, or not that week |

A failure can be seen in [App Health](/settings/app-health) as **Timed job**, with the job's name and what it said.

## Where the jobs are made

Each job is added by a migration (a numbered file that changes the database). Every function reads its settings afresh each time it runs, so a changed setting applies from the very next run. One of the functions is also used by a screen: the [Calendar](/screens/calendar) calls `extend_event_series` to make the dates of a repeating event as soon as it is saved, so nobody has to wait for the night.

The database's own jobs are separate from the checks that run on GitHub, such as the weekly comparison of the database's list of migrations with the files, and the check every half hour that the app is up. Those are on [Monitoring](/build/monitoring).

## Source files

- `supabase/migrations`
- `frontend/src/lib/settingsCatalog.ts`
- `frontend/src/lib/appHealth.ts`
