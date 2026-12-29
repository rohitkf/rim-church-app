---
title: The notifications bell
description: The bell at the top of every page, the list it opens, every kind of notification it can hold, and how the same news reaches a phone.
sidebar:
  order: 52
---

The bell is in the strip at the top of every page, between the install button and your own menu. A red dot on it means something in it is unread. Pressing it opens a short list of what the app has told you, newest first, and each line opens the page it is about. It has no address of its own. The switch that lets a phone be told while the app is shut is at the foot of the same list.

## Who can open it

Everybody signed in: the Owner, Admin, Overwatch, Pastor, Team Head, Assisting Head, Team Coordinator, Team Member and Church Member. There is no right for it, and nobody can be shut out of their own bell. Somebody signed out has none.

A person sees only their own notifications. The database holds to this, not only the app: a signed-in person is given the rows with their own account on them and no others. That is so for the Owner and an Admin too.

What arrives in a bell depends on who you are: your teams, your roles and the rights you hold. The whole list is [below](#every-kind-of-notification).

## Who can do what

| What | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Read your own bell | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | None needed |
| Mark your own as read | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | None needed |
| Turn notifications on or off for this phone | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | None needed |
| Choose whether the board and team chat reach your phone | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | None needed |
| Read somebody else's bell | No | No | No | No | No | No | No | No | No | Nobody can |

How many lines a bell keeps is the church's choice, in [Settings › General](/settings/general).

Most notifications are written by the app itself when something happens. The ones a person sends on purpose, and their rights, are:

| What is sent | Out of the box | Right |
|---|---|---|
| An alert to one team | Owner, Admin, and Team Heads and Assisting Heads for their own team | `msg.alert_team` |
| An alert to everyone, to several teams or to chosen people | Owner, Admin | `msg.alert` |
| A church update | Owner, Admin | `msg.updates` |
| The tour, or a reminder to finish setting up | Owner, Admin | `people.onboard` |
| A request to allow location | Owner, Admin | `people.onboard` |
| A nudge to answer for a service, from [Availability](/screens/availability) | Owner, Admin, and Team Heads and Assisting Heads for their own team | `avail.nudge` |
| A nudge about an unfinished checklist, from [Checklists](/screens/checklists) | Owner, Admin, and Team Heads and Assisting Heads for their own team | `day.nudge` |
| A reminder of a team's call time, from [Team Rota](/screens/team-rota) | Owner, Admin, and Team Heads and Assisting Heads for their own team | `svc.call_times` |

## What is on it

### The bell itself

| What you see | What it does | When it shows |
|---|---|---|
| The bell (read aloud as **Notifications**) | Opens the list. Pressing it again closes it | On every page, when signed in |
| A red dot | Says at least one line in the list is unread. It does not give a number | While something listed is unread |

Pressing anywhere outside the list closes it.

### The list

| What you see | What it does | When it shows |
|---|---|---|
| **Notifications** | The heading | Always |
| **Mark all as read** | Marks every unread notification of yours as read, including any too old to be on the list | When something is unread |
| A line | One notification: its sentence, and how long ago it came. Pressing it marks it read, closes the list and opens its page | One for each, newest first, 20 at most |
| A tinted line with a dot | It is unread | Until it is opened or marked read |
| **No notifications yet.** | There is nothing to list | When the list is empty. Until it is fetched it says **Loading your notifications…**, and with no signal **Your notifications could not be loaded. Check your signal and open this again.** |
| "Your bell keeps your newest 10; older ones are deleted as new ones arrive." | How many are kept. The number is the church's own choice | Always |
| The phone row | See [below](#the-phone-row) | When there is something to say about this phone |

The time is written as "just now", "5 mins ago", "2 hours ago" or "3 days ago". A long list scrolls inside the panel.

### The phone row

The last row says whether this phone or computer can be reached. Each device is separate: turning it on here does nothing for your other phone.

| What it says | What it means | What you can press |
|---|---|---|
| **Add RIM to your Home Screen to get notifications on this phone.** | An iPhone or iPad only takes notifications from an app on its home screen | Nothing here. The install button at the top shows how |
| **Turn on notifications** | The phone has not been asked yet | The words are the button. It says **Just a moment…** while the phone asks its own question |
| **Notifications are on. Checking this device…** | Allowed, and the app is registering the device | **Turn off** |
| **Notifications are on for this device.** | It will be told even while the app is shut | **Turn off** |
| **Notifications are on while the app is open.** | Allowed, but this device is not registered to be reached while the app is shut | **Turn off** |
| **Notifications are off for this device.** | Turned off here | **Turn on** |
| **Notifications are on here, but not while the app is closed.** | Registering this device did not work | **Try again** |
| **Notifications are blocked for this site. Your browser's site settings can undo that.** | Somebody said no to the phone's own question. The app cannot ask again | Nothing. It is undone in the browser's settings |

A browser that cannot show notifications at all has no row.

**Turn off** takes this device off the list, so nothing is sent to it while the app is shut. It stays off until **Turn on** is pressed.

A device belongs to whoever is signed in on it. Signing out takes it off the list, and signing in again as the same person puts it back.

The same row is in [Settings › Notifications](/settings/notifications), with two more switches under **Phone notifications**:

| Switch | What it is for | Starts |
|---|---|---|
| **Message board posts** | "Who posted and what they said, the newest replacing the last." | On |
| **Team chat** | "A message in one of your teams' chats. @mentions and alerts always come through." | On |

These two are kept on your account, so they hold on every device. They only stop the phone. The bell gets the line either way.

## How it works

### From something happening to a phone

```mermaid
flowchart TD
  A["Something happens in the app"] --> B["The database writes one line for each person it concerns"]
  B --> C["The bell of anybody with the app open gets it at once"]
  B --> D["Old lines past the limit are deleted"]
  B --> E["The database hands the new lines to the sender, 100 at a time"]
  E --> F{"Has this person muted this kind, or is the account blocked?"}
  F -- "Yes" --> G["Bell only"]
  F -- "No" --> H["Sent to every device they registered"]
  H --> I{"Did the phone's service take it?"}
  I -- "Yes" --> J["It shows on the lock screen"]
  I -- "The device is gone" --> K["The device is forgotten"]
  I -- "Something else went wrong" --> L["Noted for App Health"]
```

The line in the bell and the message on the phone say the same words. They open the same page, but for three kinds: from the bell, a guest pastor's form and the two about an event open that pastor or that event, and from the phone they open the list, [Guest Pastors](/screens/guest-pastors) or [Registrations](/screens/registrations).

The person who did the thing is not told about it. The exceptions are messages about your own expense claims that you set up or asked for: a copy, a test, or word that your claim was sent.

If the app is open but behind another window, the page itself shows the message, as long as notifications are allowed. That message uses the app's own icon.

### The bell and the "Waiting on you" list

The bell tells you once. Reading a line does not do the job it is about. What is still for you to do stays on the Dashboard under [Waiting on you](/screens/dashboard#waiting-on-you) until it is done.

### Alerts stop the page as well

Two kinds do more than light the bell. An alert to a team, and an alert from the church, open as a card over whatever page you are on, headed **From your team** or **From the church**, with how long ago it was sent and one button, **Okay**. Pressing it marks the line in the bell read, and it says **One moment…** meanwhile. If several are waiting, the oldest comes first and the card says how many come after it. An app that is open looks for new ones every minute as well as being told at once. The card is described in [The app frame](/screens/app-frame).

### Not telling somebody twice

| Kind | The rule |
|---|---|
| Mentions, alerts, polls, church updates, issues, checklist nudges, feedback, family and the tour | The same kind about the same thing is not sent again within 6 hours while the first is still unread |
| A message board post | Replaces the last unread one, so a busy board is one line and not ten. The line goes if the post is deleted or the board is cleared |
| A team chat message | Replaces the last unread one from the same team |
| "Can you serve?" sent by the app | Once for each service: not while the first is unread, and not again within 6 days |
| "Can you serve?" sent by hand | Not while the first is unread, and not again within 6 hours |
| A reminder of a call time sent by hand | Not twice within 10 minutes |
| A changed call time | Replaces the unread line about the same team and day |
| Being given a session | Not said again within 30 minutes. An unread line goes if you are taken off the session |
| A ticket type that has sold out | The same line once a day at most |
| Messages about one event | One unread line for each event |
| Clock in, and "Are you on your way?" | Once a day |
| Asked to finish setting up, or to allow location | A newer request marks the older one read |

Some lines look after themselves. The one that asks whether you can serve is rewritten when you answer for one of your teams, and goes when you have answered for all of them. A request to be clocked in is marked read when somebody answers it, or when it is no longer needed. The location one is marked read when location is allowed, and the setting up one when its card is closed.

### On the lock screen

- The title is the church's name, and the picture is the church's own icon if it has set one.
- There is one message for each kind at a time. A newer one takes the place of the older one. Team chat has one for each team.
- A line with no words of its own shows the fixed sentence for its kind. A kind the phone's list does not know says **Something needs you in the app.**
- Pressing it brings the app to the front on the right page, or opens the app there.

## Every kind of notification

Words in brackets are filled in with the name, the day or the time. "The Heads" means a team's Team Head and its Assisting Heads. "Its own words" means the line is written for that one step. The words of every kind, one by one, are in [Notifications](/messages/notifications).

### Messages, alerts and polls

| When | Who is told | What it says | What it opens |
|---|---|---|---|
| A post on the message board | Everybody who may open Messages, except the author and anybody named in it | "(Name): (what they wrote)", 160 characters in all | [Messages](/screens/messages) |
| Somebody is named with @ in a post or in team chat | The people named, if they can read it. From a team chat, only that team's members and Heads, and Admins | What was written, up to its first 140 characters from the board. With no words, **Someone mentioned you** | [Messages](/screens/messages) |
| A team chat message | That team's Heads and members with `msg.chat`, except anybody named in it | "(Name) in (Team): (message)", 160 characters in all | [Team Chat](/screens/team-chat), on that team |
| An alert to a team | The whole team, or for one service the people on its rota and those who said they can or might serve | The alert, up to 500 characters | [Messages](/screens/messages) |
| An alert from the church | Everyone, the teams with their Heads, or the people chosen | The alert, up to 500 characters | The Dashboard |
| A poll | The people asked | The question | [Polls](/screens/polls), on that poll |
| A church update | Every account but the one that posted it | Its title | [Church Updates](/screens/church-updates), on that update |

### Teams, rota and availability

| When | Who is told | What it says | What it opens |
|---|---|---|---|
| Somebody asks to join a team | The team's Heads, and every Admin | **Someone has asked to join your team** | [Teams](/screens/teams) |
| The answer | The person who asked | **You have been added to a team** or **Your request to join a team was declined** | Teams |
| A team asks to borrow a volunteer | The Heads of the team that has them | **A team has asked to borrow one of your volunteers** | [Team Rota](/screens/team-rota) |
| The answer | The person who asked | **Your rota release request was approved** or the same with "denied" | Team Rota |
| Answers for a service close soon | Core members of the teams serving who have not answered | "Can you serve at the (service) on (day)? (Team) is waiting on your answer." and when answers close | [Availability](/screens/availability) |
| Answers have closed | The Heads of each team, one message for all their teams, if they can open Availability | "Answers have closed for the…", then for each team how many said yes, maybe and no, how many did not answer, and up to five of their names | Availability |
| Somebody asks to change an answer after it closed | The team's Heads | Who, which service, and what they want it changed to | Availability |
| The answer | The person who asked | "Your answer for… is now…", or that it was not approved, with any note | Availability |
| Somebody on the rota can no longer serve | The team's Heads | Who, which service, and that the role is unassigned again | Team Rota |
| A team's call time is changed | The whole team and its Heads | "(Team)'s call time for (day) is now (time).", or "is back to the usual (time)." | Team Rota |
| A call time reminder is pressed by hand | The whole team and its Heads | "Reminder: (Team) is called at (time) on (day)." | Team Rota |
| The weekly call time notice | Everybody on a serving team, and its Heads. One for each service day in the next 7 days | "Call times for (day): (Team) 07:00, (Team) 08:30." | Team Rota |
| Somebody is given a session, or is translating or standing in | That person | "You are (leading, translating or standing in for) (session) at (service) on (day), (time)." | The Dashboard |
| What to do in a session is written or changed | Whoever is taking the session | "(First name) wrote what to do in (session)" or "changed" it, and that it is on the Dashboard | The Dashboard |

### On the day

| When | Who is told | What it says | What it opens |
|---|---|---|---|
| 5 minutes before your call time | You, if you are on the rota, or if you said yes and the church lets those people clock in | That you can clock in when you arrive, and the time you are called for | The Dashboard |
| Your call time has come and you have not clocked in | You, once a day | "You were called for (time) and have not clocked in. Tell your team when you will be there." | The Dashboard |
| Somebody says they cannot make it, or is coming after all | Their Heads, up to three times a day for each person. Saying only when you will be there tells nobody | "(Name) cannot make it today ((Teams))." or "(Name) is coming after all, about (time) ((Teams))." | The Dashboard |
| Somebody asks to be clocked in | Whoever holds `clockin.approve`: the Owner and Admins, out of the box | Who, and for what time | The Dashboard |
| The answer | The person who asked | The time they are clocked in at and who approved it, or who declined it | The Dashboard |
| Their checklist is not finished | People with something left, when somebody sends the nudge | **Your service checklist still has something on it** | [Checklists](/screens/checklists) |
| Something is reported as an issue | The Heads and members of the team it is for | The issue's title | [Issues](/screens/issues), on that issue |

### The stage

| When | Who is told | What it says | What it opens |
|---|---|---|---|
| Somebody asks to keep a layout as a template | The Owner and Admins | **Somebody wants to keep a stage layout as a template** | [Settings › Stage Layout](/settings/stage-layout) |
| The answer | The person who asked | **Your stage template request was answered** | [Stage Layout](/screens/stage-layout) |
| Somebody asks to move a locked block | The Owner and Admins | **Somebody wants to move a locked block on a stage layout** | Stage Layout |
| The answer | The person who asked | **Your request to move a block was answered** | Stage Layout |

### Care, prayer and time with a Pastor

| When | Who is told | What it says | What it opens |
|---|---|---|---|
| A private prayer request | Whoever holds `prayer.pastoral` | "A private prayer request from (Name)" | [Prayer Requests](/screens/prayer-requests), the inbox |
| Somebody is asked to pray for a request | The people asked | "(Name) asked you to pray" and the start of the request | Prayer Requests, what they were asked |
| A request goes on a prayer list | The people on that list | "Added to (list)" and the start of the request | Prayer Requests, the lists |
| A request has an update | Those who said they are praying or fasting for it | "An update on" and the start of the request | Prayer Requests |
| A request is answered | The same people | "A prayer answered" and the start of the request | Prayer Requests, the testimonies |
| Somebody asks for a call | Whoever holds `calls.take` or `calls.oversee`. The Owner only when nobody else does | "(Name) asks for a call", how soon, and what about | [Call Requests](/screens/call-requests) |
| A call is taken, tried or closed | The person who asked | Its own words | Call Requests |
| A call is handed over, or somebody is reminded of it, at least an hour apart | Whoever has it now, and for a handover whoever had it and whoever asked | Its own words | Call Requests |
| A report on a call is written, sent back or read | Those who oversee calls, or whoever wrote it | Its own words | Call Requests |
| A request for a call is withdrawn, deleted or put back | Whoever was to call, or everybody who takes calls | Its own words | Call Requests |
| Somebody asks for time in a diary | Whose diary it is | "(Name) asked to meet you", when, and what about | [Pastor's Diary](/screens/pastors-diary) |
| That time is accepted, declined or given to somebody else | The person who asked | Its own words | Pastor's Diary |
| A meeting is moved or cancelled | The other side | Its own words | Pastor's Diary |
| A guest pastor sends or changes their form, or registers through the open link | Whoever holds `guests.pastors` | Who, and what they did | [That pastor](/screens/guest-pastor) |

Out of the box `prayer.pastoral`, `calls.take`, `calls.oversee` and `guests.pastors` belong to the Owner, Admins and Pastors.

### Money

| When | Who is told | What it says | What it opens |
|---|---|---|---|
| A claim is sent | Its first approvers, or with none whoever holds `claims.handle` or `claims.decide`. Also the person owed, if somebody else raised it | Its number, the amount, who it is from and what it was for | [Expense Claims](/screens/expense-claims), on that claim |
| A claim moves on: approved, questioned, answered, changed, turned down, paid or closed | Whoever has the next step, the person who raised it, and the person owed | Its own words | Expense Claims, on that claim |
| A purchase request is sent | Whoever checks its price, and the person named as responsible | "(Name) sent purchase request 7 for (item). Check its price and link." | [Purchase Requests](/screens/purchase-requests), on that request |
| A purchase request moves on: checked, approved, questioned or sent back | Whoever has the next step, and whoever asked for it | Its own words | Purchase Requests, on that request |
| Something is bought | The team's Heads, everybody who took a step, whoever asked and whoever is responsible, those with `buy.approve`, `buy.office` or `buy.purchase`, and every Pastor | "(Name) bought (item)", what was paid, and the request's number | Purchase Requests, on that request |
| The church card changes hands, is lost or is found | The person being given it or asked, and whoever keeps the tracker | Its own words | [Church Card Tracker](/screens/church-card) |

A claim whose form is left open without finishing is announced after about 5 minutes. Claims also send emails. Those are listed in [Emails](/messages/emails).

### Events

| When | Who is told | What it says | What it opens |
|---|---|---|---|
| The last ticket of a type goes | Whoever holds `reg.edit` or `reg.manage`: the Owner and Admins, out of the box | That this type of ticket "has sold out for" the event, and its day | [That event](/screens/registration-event) |
| Somebody writes from an event's public page | The same people | "(Name) asked for help with (event)." | That event, at its messages |

A new registration by itself tells nobody.

### Your account, your family and the church

| When | Who is told | What it says | What it opens |
|---|---|---|---|
| Somebody adds you as family | You | "Somebody has added you as their (relation). Open the app to see who and say if that is right." | The Dashboard |
| The person you added answers | You | "The person you added as your (relation) confirmed it. You are linked.", or that they "did not confirm it" | [Your profile](/settings/profile) |
| Somebody who looks after families changes yours | You, and the other adults of the household who have accounts | "A church Admin has updated your family in the app. Open your profile to see." | Your profile |
| Somebody wishes you a happy birthday or anniversary | You, or both of a couple | "(Name) wished you a happy birthday" or "a happy anniversary" | The Dashboard |
| The Owner offers you ownership of the app | You | On the phone, "Something needs you in the app." | The Dashboard. The offer is answered in [Volunteers](/screens/volunteers) |
| That offer is accepted or declined | Whoever made it | The same | The Dashboard |
| Feedback is sent in | The Owner, and whoever holds `feedback.manage` | What kind it is, and its first line | [Feedback](/screens/feedback), on that one |
| Your feedback is picked up, answered or finished | You | "Your feedback is being looked into.", "has been answered.", "has a reply." or "has been dealt with." | Feedback, on that one |
| Church feedback is sent in | The Owner, and whoever holds `voice.manage` | Its first line, and never who it is from | [Church Feedback](/screens/church-feedback), on that one |
| Your church feedback is picked up, answered or finished | You | "Your church feedback has a reply.", "is being looked into.", "has been dealt with." or "has been updated." | Church Feedback, on that one |
| The church sends you the tour | You | "A tour of the app is waiting for you. It opens the next time you open the app." | The Dashboard |
| The church asks you to finish setting up | You | "A few things are still to do to finish setting up the app. Open it to see them." | The Dashboard |
| The church asks you to allow location | You | "Please allow location for the app on this phone, so you can clock in on Sunday. Tap to see how." | The page that shows how, `/location` |
| The app finds something wrong with itself | Whoever holds `settings.health` | "App health:" and what is wrong, or "File storage is 85% full" and how much is used | [App Health](/settings/app-health) |

## Notifications sent by the clock

| What | When it runs | When it speaks |
|---|---|---|
| Can you serve? | Every hour | 24 hours before answers close, only between 08:00 and 20:59 church time, and not again within 6 days. One that would fall in the night goes at 20:00 the evening before |
| Answers have closed | Every hour | Once answers close for a service, or at 08:00 if they closed in the night. Only if the church has it switched on |
| The weekly call time notice | On the weekday and time the church chose | For services in the next 7 days |
| Clock in | Every minute | 5 minutes before each person's call time |
| Are you on your way? | Every minute | At each person's call time, for 20 minutes, once a day |
| App health | Every day at 07:05 UTC | Only when something is wrong |
| Storage nearly full | Every day at 07:35 UTC | When it is 80% full or more, once in 7 days |

The two about clocking in are sent only once the church's place has been saved on the [Clock In page](/screens/clock-in#where-the-church-is). All of them are described in [Timed jobs](/database/timed-jobs).

## What is kept, and for how long

A bell is short on purpose. It is not a history.

| What | How long |
|---|---|
| Read notifications | While they are among your newest 10, unread ones counted. Past that they are deleted as each new one arrives, and again each night at 03:00 UTC |
| Unread notifications | Kept past the 10, until there are more than 50 unread. Then the oldest go |
| Message board posts | One for each person, the newest |
| Any notification, by age | No limit unless the church sets one |
| A registered phone or browser | Until it is turned off or signed out of, the phone's service says it is gone, or the account is deleted |
| The two phone switches | For as long as the account |

If the church chooses a number other than 10, the limit for unread ones is five times that number, and never less than 50. Everything here goes with the account when it is deleted. The tables are in [The database: notifications](/database/notifications).

## Settings that change this page

| Setting | Where | Starts at | What it changes |
|---|---|---|---|
| **Each person's bell keeps** (`notification_keep_count`) | [Settings › General](/settings/general) | 10, from 5 to 50 | How many stay, and the sentence at the foot of the list |
| **Bell notifications are also cleared after** (`notification_retention_days`) | Settings › General | For ever | Each night, deletes any older than this, read or unread |
| Phone switches for the board and team chat | [Settings › Notifications](/settings/notifications), for each person | On | Whether those two reach the phone |
| **Remind whoever has not answered** (`availability_reminder_hours`) | [Page by Page](/settings/page-by-page), under Availability | 24 hours before answers close | When the reminder goes. **Never** turns it off |
| **Tell the heads when answers close** (`availability_closed_notice`) | Page by Page, under Availability | On | Whether Heads get the summary |
| **Clock-in opens** (`clock_in_lead_minutes`) | Page by Page, under Clock In | 5 minutes before the call time | When the clock in line comes |
| **On my way** (`clock_in_on_my_way`) | [Settings › Clock In](/settings/clock-in), or the same place | On | Whether people are asked at their call time if they are on the way |
| **Call times are sent to each team every**, and **Call times are sent at** (`call_time_notice_dow`, `call_time_notice_time`) | Page by Page, under Team Rota | Saturday at 20:00, church time | The weekday and time of the weekly notice. **Never** turns it off |

## When something goes wrong

| What you see | Why | What to do |
|---|---|---|
| "Notifications are on, but this device couldn't register for alerts while the app is closed." | The phone said yes, but the app could not save the device | Press **Try again** |
| "Still couldn't register this device. A reload usually clears it." | The second try failed too | Close the app and open it again |
| **Could not save that.** | One of the two phone switches was not saved | Try again when you are back online |
| Nothing ever comes to a phone | It is blocked, it is an iPhone without the app on its home screen, or that phone was never turned on | Open the bell on that phone and read the last row |
| Nothing comes to anybody's phone | Sending is not set up or is failing | The Owner opens [App Health](/settings/app-health), which says so |
| A line opens a page you cannot see | The page was closed to you after the line was sent | Ask a Head or an Admin |

## Where it lives in the code

For how sending works, see [Phone push](/messages/phone-push) and [Notifications](/messages/notifications).

- `frontend/src/components/NotificationsBell.tsx`
- `frontend/src/components/PushPermission.tsx`
- `frontend/src/components/AlertBanner.tsx`
- `frontend/src/lib/notificationLink.ts`
- `frontend/src/lib/push.ts`
- `frontend/src/lib/reminders.ts`
- `frontend/public/sw.js`
- `supabase/functions/push-notify/index.ts`
