---
title: Page by Page
description: Every page's own settings in one place, with what each one does, its limits and what it starts at.
sidebar:
  order: 10
---

This is the longest room in Settings. It has one section for each page of the app, and in it everything the church can set about that page: when it opens and closes, how far ahead it looks, how long it keeps things, and what it draws. Its address is `/settings/pages`. In Settings it is the row **Page by Page**, "Each page's clocks, what it keeps and what it shows."

It does not say who may open a page. That is in [Access & Privileges](/settings/access-and-privileges). Each page's section here has a link to the right place there.

The settings of one page are also [at the foot of that page](/screens/app-frame#a-pages-access-and-settings), for whoever sees that card. A change made there is the change made here.

## Who can open it

| Person | Out of the box |
| --- | --- |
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

Two rights open the room. Either is enough, and each shows a different half of it.

| Right | What it gives here |
| --- | --- |
| `settings.pages` | Every setting on this page, the planner's buttons, and the links to other rooms |
| `app.permissions` | The line that says who may open each page, with a link to change it, and the planner's buttons. The settings themselves are not drawn |

- The church can change both in [Access & Privileges](/settings/access-and-privileges). The Owner can take them from Admins, and either can be given to a role, a team or one person by name.
- Somebody with neither does not see the row. If they go to the address, they are sent to the front of Settings.
- The database checks every save, one setting at a time. A setting that belongs to another room needs that room's right.

## Who can do what

| Action | Right | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Change any setting in this room | `settings.pages` | Yes | Yes | No | No | No | No | No | No | No |
| Give out the planner's buttons | `settings.pages` or `app.permissions` | Yes | Yes | No | No | No | No | No | No | No |
| Follow the link and change who may open a page | `app.permissions` | Yes | Yes | No | No | No | No | No | No | No |

## What is on the page

At the top a few lines say what the room holds, with the button **Open all**. Under that the sections stand under the headings of the app's own menu, in its order, however the church has arranged [Menu](/settings/menu). The names of the pages are the church's. First comes **Home**, with the Dashboard, Calendar and Countdown. Last comes **Everywhere**, for things that belong to no single page.

| What you see | What it does | When |
| --- | --- | --- |
| **Open all** / **Fold all** | Opens or folds every section at once | Always |
| A page's row | Opens that section. It says how many settings are inside and who the page opens to, such as "4 settings · opens to teams". The section for the bell and the one for the app itself have no settings, and say where theirs are: "in Settings › General" | Always |
| "was …" | The app's own name for the page | The church has renamed it |
| **Who can open it, and who may do what** | One line that says it, such as "Opens to teams · 6 rules". Some pages say **Always open** or **Opens by a rule** instead | The section is open, and the page has a rule |
| **Change in Access & Privileges** | Goes to that page's rules. It reads **See in Access & Privileges** for somebody without `app.permissions`. That room itself opens only with `app.permissions` | The section is open, and the page has a rule |
| **Settings** | The settings of that page | You hold `settings.pages`, and the page has some |
| A row such as **Settings › Team Rota** | Goes to another room that also belongs to this page | You may open that room |

An address can open one section by itself. `/settings/pages#rota` opens Team Rota and moves to it. The word after the `#` is the page's own address. For the Dashboard it is `#dashboard`, and for the settings all the service pages share it is `#service-pages`.

### How to change a setting

| Kind | How it looks | How to change it |
| --- | --- | --- |
| A number | One line, with its value on the right | Press it to open a ruler. Drag the ruler, or press the number to type one. Enter accepts it. Escape, or an empty box, leaves it as it was. A number outside the ruler is moved to its nearest end |
| A number or for ever | The same, with a switch, **Keep for ever** | The switch on means it is never deleted. Turn it off and choose 1 to 365 days |
| Yes or no | A switch | Press it |
| One of a few | Buttons side by side, or a list | Press one |
| A colour | Small circles, with a ring round the chosen one and its name beside | Press one |
| A time | A clock box | Press it, then pick the hour and minute or type the time |

Only one ruler is open at a time. An open one also shows which pages the setting changes, "out of the box: …" with the starting value, and **Use default** to go back to it. **How this works** opens a longer explanation. For a switch, a choice or a time, the pages and the starting value are inside **How this works**, and there is no **Use default**. The small switches for the parts of the Dashboard have one line of explanation and nothing to open. An orange dot means **Changed, not saved yet**.

### Saving

Nothing changes for anybody until you press **Save** at the bottom. As soon as you change something, an orange box appears above the button. It says **One change to save**, or how many, and lists them by name. If you changed who has the planner's buttons, it also shows **What saving would do**: who would gain them and who would lose them, by name. It says "Working out who this changes…" while it looks, and that nobody's answer changes when that is so.

While something waits, the button stays at the bottom of the screen with the words "Not saved yet — nothing changes for anybody until you press Save." Only what you changed is sent. The button reads **Saving…** while it works, and then **Saved.** stands beside it.

:::caution
A clock that keeps things deletes them when it runs out. It does not hide them. Make a "kept for" number smaller and whatever is already older goes that same night. It cannot be brought back.
:::

## Every setting

The tables below give each setting its starting value and what can be chosen. "Starts at" is what a new church has. Your own church may have changed it. What is drawn on the page is always what is set now.

### Dashboard

These change what is drawn on the [Dashboard](/screens/dashboard) for everybody. Hiding something here never deletes it, and never changes the page it came from.

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **Service days to list** | How many service days the Dashboard lists, each with its own countdown | 1 | 1 to 4 |
| **The next service's card** | Whether the next service is drawn opened up. **On the day** opens it on the morning itself | **On the day** | **On the day**, **Open**, **Folded** |
| **Today's events** | Anything in the diary for today, above the services | On | On or off |
| **Weather** | Now and the week ahead where each person is. With location off, it is the church's town | On | On or off |
| **Teams ready** | A light for each team, and how far it is through its checklist | On | On or off |
| **Checklist readiness** | The ring, and how far each stage has got | On | On or off |
| **Count “During the service”** | Counts that part of each checklist in the Dashboard's percentages, beside **Before the service**, which always counts. It does not change the Checklists page | Off | On or off |
| **Count “After the service”** | The same, for the after part | Off | On or off |
| **Who can serve** | Answers so far, and who is still to say | On | On or off |
| **Turnout by team** | Each team's roster against its answers | On | On or off |
| **Activity** | What has just been ticked and changed | On | On or off |
| **Colour of "Your sessions"** | The colour behind the card that tells somebody which sessions they are on | Blue | Blue, Indigo, Teal, Green, Orange, Plain |
| **What to do** | On "Your sessions": what the person has to do | On | On or off |
| **The session's note** | The note from the running order | On | On or off |
| **Who else is on it** | Whoever else leads, stands in or translates | On | On or off |
| **How long it runs** | The session's length | On | On or off |
| **Open the running order** | A link to the service, for whoever may open the planner | On | On or off |
| **Your call time** | The card that tells each person when they are due in | On | On or off |
| **Birthdays & anniversaries** | The card with who is celebrating, from people's profiles | On | On or off |

While **Your call time** is on, five more are shown:

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **Appears** | How many days before the service day the card comes up | 7 days | 0 to 14 days. 0 is "On the day only" |
| **Goes away** | How long after the call time it stays | At the call time | 0 to 60 minutes |
| **The next one appears** | When the next service day's call time takes its place | **After the last service** | **After the last service**, **The next day** |
| **Who it is for** | Everybody on the team, or only those with a role that day | **The whole team** | **The whole team**, **On the rota** |
| **Countdown** | A running clock beside the time | On | On or off |

A service with no running order has no end, so its day gives way at midnight whatever is chosen.

While **Birthdays & anniversaries** is on, these are shown:

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **Where it sits** | Above the services or below them | **Above services** | **Above services**, **Below services** |
| **Weeks shown** | How far ahead it looks. One week is up to the day before the next service day | 1 week | 0 to 8 weeks. 0 is "Today only" |
| **Birthdays** | Lists birthdays | On | On or off |
| **Wedding anniversaries** | Lists a married couple once, with both names | On | On or off |
| **Ages and years married** | Everybody sees how long a couple has been married. Only the Owner and Admins see how old somebody is turning | On | On or off |
| **Balloons and hearts** | Faint pictures rising behind the names. They do not move for somebody whose phone is set to reduce motion | On | On or off |
| **Lists at most** | How many names before the rest is a count | 6 | 1 to 20 |

### Calendar

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **The Calendar keeps past events for** | How far back the past events go on the screen. It deletes nothing | 365 days | 1 to 730 days |
| **Church events are kept for** | How long after its last day an event is deleted. Birthdays, anniversaries and services are not events | 60 days | For ever, or 1 to 365 days |

See [Calendar](/screens/calendar).

### Availability

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **Answers close** | How the deadline for answers is worked out | **The night before** | **The night before**, **Hours before the service** |
| **Closes the night before, at** | The time on the evening before. Shown with **The night before** | 23:59 | Any time |
| **Closes this long before the service begins** | Counted back from the first session. Shown with **Hours before the service** | 12 hours | 0 to 72 hours. 0 is "When it begins" |
| **Remind whoever has not answered** | One message to each person on a team's roster who has not answered, this long before answers close | 24 hours | 0 to 72 hours. 0 is "Never" |
| **Tell the heads when answers close** | One message to each Team Head and Assisting Head: how many said yes, maybe and no, and who never answered | On | On or off |
| **Availability asks this far ahead** | How far ahead people are asked. Never less than the days ahead of the rota | 21 days | 1 to 120 days |

- After the deadline, only an Admin or the team's head can change an answer. The database refuses everybody else.
- With **Hours before the service**, a service with no running order has no beginning. Its answers close the night before until it has one.
- Nobody is woken. A reminder that falls between 21:00 and 08:00 goes at 20:00 the evening before. The message to the heads waits until 08:00.

See [Availability](/screens/availability). The clock it all runs on is in [General](/settings/general).

### Team Rota

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **Call times are sent to each team every** | The day everybody on a team is told when they are due in, for the seven days ahead | Saturday | A day of the week, or Never |
| **Call times are sent at** | The time on that day, on the church's clock | 20:00 | Any time |
| **Always show a service somebody is rostered on** | Shows a person a service they have a role on, even past the days ahead | On | On or off |

They go once a week, even if the time is changed after they went. A call time changed for a day still to come goes to that team at once, whatever is set here. See [Team Rota](/screens/team-rota) and its own [room](/settings/team-rota).

### Checklists

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **After-the-service checklist opens** | How long before the end the "After the service" half can be ticked | 20 minutes | 0 to 120 minutes, in steps of 5 |
| **After-the-service checklist waits for its final approval** | Whether each person's list stays open until every line on it is signed off, however long ago the service ended | On | On or off |
| **After-the-service checklist stays open for** | How long after the end it can still be ticked. While the switch above is on, only for a list with nothing on it to sign off | 2 hours | 0 to 6 hours, in steps of 15 minutes |

The database keeps both, for Admins too. A service with no running order, where nobody has pressed End service, has no end to count from, so that half stays shut. See [Checklists](/screens/checklists).

### Service Planner

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **Upcoming services shown for** | How far ahead the Upcoming list goes. The calendar above it shows every month | 21 days | 1 to 120 days |

This section also has [the planner's buttons](#the-planners-buttons). See [Service Planner](/screens/service-planner).

### Set Lists

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **Set Lists looks ahead** | The services whose songs are listed | 21 days | 1 to 120 days |

See [Set Lists](/screens/set-lists).

### Stage Layout

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **Layouts clear every** | The day on which layouts of past services are deleted, with their comments and history | Tuesday | Never, or a day of the week |
| **At** | The hour, on the church's clock. Hidden when the day is Never | 03:00 | 00:00 to 23:00 |

Layouts for services still to come are never touched, and nor are templates. The same two settings are in the [Stage Layout](/settings/stage-layout) room. See [Stage Layout](/screens/stage-layout).

### Issues

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **Who can raise one** | Who may raise an issue. **Everyone signed in** also lets Church Members see the page | **Anyone on a team** | **Anyone on a team**, **Everyone signed in**, **Heads and Admins only** |
| **Raising opens before the service** | How long before the first session | 1 hour | 0 to 4 hours, in steps of 15 minutes |
| **Raising closes after the service** | How long after the end | 2 hours | 0 to 6 hours, in steps of 15 minutes |
| **Resolved issues are kept for** | Days after it was marked resolved. It is also how far back the Finished list goes. Never longer than the service itself | 14 days | 1 to 365 days |

Team Heads, Assisting Heads and Admins may raise one at any time. An issue that is not resolved stays until an Admin deletes it, or its service is deleted. See [Issues](/screens/issues).

### Debriefs

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **Teams can write their debrief for** | How long after the end anybody on a team can write. Its Heads and Admins can write at any time | 12 hours | 0 to 24 hours, in steps of 30 minutes |
| **Debriefs lists services ahead** | How far ahead services are listed | 21 days | 1 to 120 days |
| **Debrief minutes are kept for** | Days after the service date. Never longer than the service itself | 14 days | 1 to 365 days |

See [Debriefs](/screens/debriefs).

### Church Updates

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **A new Church Update ends after** | What the end time is filled in with when somebody writes an update. They can change it | 30 days | 1 to 365 days |

It changes nothing about updates already posted. See [Church Updates](/screens/church-updates).

### Messages

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **The message board clears every** | The day the board empties, at 00:00 [UTC](/start/words#keeping-and-clearing) | Tuesday | A day of the week. There is no Never |

Every post goes, with the bell notifications about posts and the Dashboard's activity. The planner's Finished list starts again on the same day. See [Messages](/screens/messages).

### Team Chat

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **Team chat is kept for** | Each post is deleted this long after it was written | 30 days | For ever, or 1 to 365 days |

See [Team Chat](/screens/team-chat).

### Polls

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **A poll clears** | What the clear time is filled in with: this long after the deadline, or after posting if there is none. At that time the poll and its answers are deleted | 7 days | 1 to 365 days |
| **Who sees the names on an anonymous poll** | The Owner always does. Everybody else sees the counts | **Only the Owner** | **Only the Owner**, **The Owner and Admins**, **The Owner, Admins and the team's Heads** |
| **Most-picked options shown at the top** | How many of the most-picked options are lifted up and marked Top | **The top 2** | **Off**, **The top 1** to **The top 5** |
| **Who sees the top options** | Everybody else sees them in the order they were asked. Hidden when the one above is Off | **Whoever asked, and Admins** | **Whoever asked, and Admins**, **Whoever asked, Admins and the team's Heads**, **Everybody the poll is for** |
| **Who may edit or delete a poll** | Whoever asked it and the Admins always may | **Whoever asked, Admins and the team's Heads** | **Whoever asked, and Admins**, **Whoever asked, Admins and the team's Heads** |

See [Polls](/screens/polls).

### Prayer Requests

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **Closed prayer requests are kept for** | Days after its author closed it. Until then they can open it again | 30 days | 1 to 365 days |
| **Testimonies are kept for** | Days after a request was marked answered | 30 days | For ever, or 1 to 365 days |

Both go with their updates and the record of who prayed. See [Prayer Requests](/screens/prayer-requests).

### Expense Claims

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **Bank details in claim emails** | How much of the bank account an email shows, and only to whoever deals with claims | **Name and last four digits** | **Name and last four digits**, **Full details**, **Nothing** |
| **Mileage by car or van** | Paid for each mile | 45p | 1p to 100p |
| **Car miles a year at that rate** | After this many in a tax year (6 April to 5 April), the lower rate below is used | 10,000 miles | 500 to 20,000, in steps of 500 |
| **Mileage after that** | The lower rate for a car or van | 25p | 1p to 100p |
| **Each passenger** | Added for each mile, for each passenger on church business | 5p | 0p to 20p |
| **Mileage by motorcycle** | Paid for each mile | 24p | 1p to 100p |
| **Mileage by bicycle** | Paid for each mile | 20p | 1p to 100p |

The starting rates are HMRC's approved ones. A claim already sent keeps the amount it was worked out at. See [Expense Claims](/screens/expense-claims).

:::caution
**Full details** puts the sort code and account number in every email about a claim. The app wipes them from itself 30 days after a claim is paid or turned down. It cannot wipe them from an inbox.
:::

### Purchase Requests

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **Other links on a purchase request** | How many may be added beside the link to buy it from | 10 links | 1 to 30 |

A request that already has more keeps them. See [Purchase Requests](/screens/purchase-requests).

### Clock In

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **Clock-in opens** | How long before somebody's earliest call time the button appears, and their reminder goes | 5 minutes | 0 to 60 minutes |
| **Counts as at church within** | How far from the pin a phone may be | 100 metres | 20 to 500 metres, in steps of 10 |
| **A reading must be accurate to** | A rougher position than this is refused | 50 metres | 5 to 200 metres, in steps of 5 |
| **People who said Yes clock in too** | Also those who said Yes on Availability, not only those with a role | Off | On or off |
| **On my way** | People due in can tell their team when they will arrive | On | On or off |
| **Counts as late** | This many minutes or more after the call time | 30 minutes | 1 to 60 minutes |
| **Clock-ins are kept for** | Then the time, the position, the address and every correction are deleted | 28 days | 1 to 365 days |

The pin itself is on the [Clock In](/screens/clock-in) page. Who sees the clock-ins is in the [Clock In](/settings/clock-in) room.

### Volunteers

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **An invitation is stale after** | When an invitation nobody has accepted is marked as gone quiet. It is only a mark | 14 days | 1 to 120 days |

See [Volunteers](/screens/volunteers).

### Registrations

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **Registration details are kept for** | Days after an event's last date. Then the names, emails, phone numbers and attendee names on its orders are blanked | 90 days | For ever, or 1 to 365 days |

The orders, their codes, and what was paid stay until the event is deleted. If the accounts need the names, export them first. See [Registrations](/screens/registrations).

### Services, under Everywhere

These are shared by every page that lists services. Each of those pages has a row here, **Page by Page › Services**, that leads to them.

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **Days ahead** | How far ahead the rota, Availability and Checklists list services, and how far ahead the Dashboard asks people whether they can serve | 7 days | 1 to 60 days |
| **Doors open before** | A service reads as "on now" this long before its first session | 30 minutes | 0 to 240 minutes |
| **Still on after** | And for this long after it ends | 15 minutes | 0 to 240 minutes |
| **Editing stays open for** | How long a finished service can still be corrected | 1 hour | 0 to 24 hours, in steps of 15 minutes |
| **Upcoming services start open** | Later services are drawn opened out, not folded under a heading | Off | On or off |
| **Finished services start open** | The same, for services that are over | Off | On or off |
| **Services are kept for** | Days after the service date. Then the service is deleted with everything about it | 14 days | 7 to 365 days |

- **Days ahead** is never blank. If no service falls inside it, the nearest day that has one is shown.
- **Editing stays open for** is a real lock. When it runs out, the database refuses changes to the running order, the checklist ticks and sign-offs, the answers on Availability and the rota for that service.
- When a service is deleted, these go with it: the running order, the rota, the answers, the ticks, which teams said they were ready, the set list, the debrief, every issue, resolved or not, and any poll about it.

### Send an Alert, under Everywhere

| Setting | What it does | Starts at | Choices |
| --- | --- | --- | --- |
| **The record of sent alerts clears every** | The day the list of sent alerts is emptied, at 00:00 UTC. It does not reach into anybody's bell | Tuesday | A day of the week, or Never |

See [Send an Alert](/settings/send-an-alert).

### Notifications, under Everywhere

It has no settings here. The row leads to [General](/settings/general), where the bell's two settings are.

### The app itself, under Everywhere

It has no settings either. It says what the app keeps with no clock, "Not on a clock, on purpose.", and links to [General](/settings/general), [Menu](/settings/menu) and [Access & Privileges](/settings/access-and-privileges).

| Kept until somebody deletes them | Note |
| --- | --- |
| Inventory | The items, their check-out history and purchase requests |
| Invitations and join requests | An Admin can remove accepted invitations and answered requests |
| Guests and events | Removed from their own pages |
| Uploaded files | The logo, the Giving QR picture, handbooks and inventory documents stay until they are replaced or removed |

Under **Uploads and the app’s own logs** it lists how big a file may be. These cannot be changed on screen.

| File | Largest |
| --- | --- |
| App Logo | 2 MB |
| Giving QR picture | 2 MB |
| Team handbook | 10 MB |
| Inventory document | 5 MB |

The last line there is about the database service's own logs, of phone notifications sent and of nightly jobs. They are shortened every night: the log of jobs keeps a day, and the log of calls the database made keeps a week. See [timed jobs](/database/timed-jobs#prune-platform-logs).

### Pages with no settings of their own

These have a section that says who may open them, and nothing to set here: Countdown, Teams, Inventory, Songs, Church Feedback, Feedback, Call Requests, Pastor's Diary, Giving, Giving Records, Purchase Requests, Church Card Tracker, Arrivals, Register newcomers, Newcomers by day and Newcomers list, Families, DBS Checks, Guest Pastors, Reception and Staff Rota. Where such a page has a room of its own, its section links to it.

## The planner's buttons

This part is inside the Service Planner's section, under **Planner buttons**. It gives a team or a person the buttons that run a service, without letting them plan one. Whoever may plan the running order already has them all.

| What you see | What it does |
| --- | --- |
| A row for each team or person | Marked **Team** or **Person** |
| Nine tick boxes | The buttons they may use |
| **All** | Ticks all nine |
| **Remove** | Takes the team or person off the list |
| **Add a team…** | Adds a team. It reads **Every team is added** when none is left |
| **Add a person…** | Type a name. Up to six people are offered |
| **Nobody else by that name.** | No name matches, or that person is already on the list |
| "No buttons ticked: … sees none." | Every tick was taken off that team or person |
| "Nobody else yet — only whoever plans the running order has these buttons." | The list is empty |

| Button | What it does | Right |
| --- | --- | --- |
| **Session started** | Sets a session to now and moves the rest | `planner.start` |
| **Not started** | Holds a start until the one before it finishes | `planner.hold` |
| **Add time** | Grants extra minutes and moves the rest down | `planner.add_time` |
| **Skip** | Takes a session out of the order, and puts it back | `planner.skip` |
| **Assign substitute** | Names who steps in for a session | `planner.substitute` |
| **Assign translator** | Names who translates a session | `planner.translator` |
| **Add a session below** | A new session under one already there | `planner.add_below` |
| **Remove a session** | Deletes it, and the ones after move up | `planner.remove` |
| **End service** | Records when it finished, and opens it again | `planner.end` |

- A team's buttons go to everybody on it, and to its Heads.
- Somebody new starts with four ticked: Session started, Not started, Add time and Skip.
- They still need to be able to open the Service Planner.
- With no box ticked, they have none of the buttons.

## How it works

### Two sorts of setting

- **Rules and clocks.** The database reads these itself. Deadlines, windows, locks and "kept for" numbers hold whichever phone or computer somebody uses.
- **What is drawn.** Everything under Dashboard, how far the Calendar, Set Lists, Debriefs and Availability look, when an invitation is called stale, and whether lists start open. These change the screen only. They never decide who may see something.

### When a service ends

Several settings count from the end of a service. The app works that out in one way everywhere.

```mermaid
flowchart TD
  A{"Has somebody pressed End service?"} -->|"Yes"| B["The end is when it was pressed"]
  A -->|"No"| C{"Has the service a running order?"}
  C -->|"Yes"| D["The end is the planned end of the last session"]
  C -->|"No"| E["It has no end time to count from"]
  B --> F["Checklists, debriefs, issues and editing count from here"]
  D --> F
```

### When things are deleted

Nothing is deleted the moment you save. A job comes round and does it.

| What | When the job runs (UTC) |
| --- | --- |
| Services, team chat, church events | Every night at 03:00 |
| The message board and the record of sent alerts | At 00:00 on the chosen day |
| Church Updates and polls past their time | Every hour, at 5 minutes past, and at 03:00 |
| Debriefs | Every night at 02:30 |
| Resolved issues | Every night at 02:45 |
| Clock-ins | Every night at 02:50 |
| Closed prayer requests and testimonies | Every night at 02:55 |
| Registration details | Every night at 03:35 |
| Stage layouts | At 10 minutes past the chosen hour, on the church's clock |

See [timed jobs](/database/timed-jobs), and [how long things are kept](/data/how-long-things-are-kept) for everything in one table.

### What happens on Save

```mermaid
flowchart TD
  A["You press Save"] --> B{"Were the planner's buttons changed?"}
  B -->|"Yes"| C["They are saved first"]
  C -->|"Refused"| X["Nothing else is saved, and the page says why"]
  C -->|"Saved"| D["The settings are saved, all at once"]
  B -->|"No"| D
  D -->|"Refused"| Y["No setting is saved, and the page says why"]
  D -->|"Saved"| E["Every open app reads them again"]
```

## What it tells people

Saving here sends nobody a notification, a push or an email. Apps that are open pick the change up by themselves. Some settings decide when other messages go: the call times, the availability reminder, the message to the heads, and the clock-in reminder. Those are described on [notifications](/messages/notifications).

## What is kept, and for how long

- The settings are one row for the whole church, `app_settings`. See [the settings table](/database/settings-table). They stay until they are changed.
- The row remembers when it was last changed and by whom, but not the values from before.
- Who has the planner's buttons is kept with the other rights given by name. See [permissions](/database/permissions).

## Settings that belong with these but are elsewhere

| Setting | Where |
| --- | --- |
| Who may open a page, and who may do what on it | [Access & Privileges](/settings/access-and-privileges) |
| The time zone, the bell, and how long deleted things wait | [General](/settings/general) |
| The names and order of the pages | [Menu](/settings/menu) |
| Role tags, and the Team Coordinator's colour | [Team Rota](/settings/team-rota) |
| Who may draw the stage, its areas and templates | [Stage Layout](/settings/stage-layout) |
| Who sees and approves clock-ins | [Clock In](/settings/clock-in) |
| Who reads private prayer requests | [Prayer](/settings/prayer) |
| What a call can be about | [Call Requests](/settings/call-requests) |
| Giving links, the QR code and bank details | [Giving](/settings/giving) |
| Who works the door | [Reception](/settings/reception) |
| How long feedback is kept | [Feedback](/settings/feedback) |

## When something goes wrong

| What you see | What it means | What to do |
| --- | --- | --- |
| **Could not save who has the planner's buttons.** | The buttons were not saved, and so the settings were not sent either | Press **Save** again |
| **Giving that out is not open to you.** | You may no longer give out the planner's buttons | Ask the Owner, or whoever looks after Access & Privileges |
| "No signal. This is waiting, and saves when the signal is back. Keep the app open." | You pressed the button with no signal. The save is held in the open app | Keep the app open. When the signal is back it says "The signal is back, and what was waiting is saved." or that the change did not save |
| **Could not reach the server. Check your connection and try again.** | The save got no answer, though the phone thought it had a signal | Look at your connection and press the button again |
| **Could not save the settings.** | The database refused the settings for some other reason. If you had changed the planner's buttons, those are saved | Press **Save** again |
| **That was not saved: changing these settings is not open to you.** | The right was taken from you while the page was open | Ask the Owner, or whoever looks after Access & Privileges |
| **Changing that setting is not open to you.** | That one setting needs a right you do not hold | The same |
| **Could not work out who this changes.** | The list of who gains or loses the planner's buttons could not be read. You can still save | Try again later if you want to see it |
| You see who may open each page, but no settings | You hold `app.permissions` and not `settings.pages` | Ask for `settings.pages` |
| A setting is missing | Some are shown only with another. The hour for stage layouts is hidden when the day is Never | Look at the setting above it |
| Something you wanted to keep has gone | A "kept for" clock ran out | It cannot be put back. Make the number larger for the next time |

## Where it lives in the code

- `frontend/src/components/PagesCard.tsx`
- `frontend/src/components/PageControls.tsx`
- `frontend/src/components/PlannerControlsCard.tsx`
- `frontend/src/components/KeptOnPurpose.tsx`
- `frontend/src/components/ChangeEffects.tsx`
- `frontend/src/components/SettingEntry.tsx`
- `frontend/src/components/SettingRows.tsx`
- `frontend/src/components/NumberDial.tsx`
- `frontend/src/lib/settingsCatalog.ts`
- `frontend/src/lib/pageSettings.ts`
- `frontend/src/lib/display.ts`
- `frontend/src/lib/appSettings.ts`
- `frontend/src/lib/uploadLimits.ts`
- `frontend/src/lib/useSettingsDraft.ts`

In the database: the table `app_settings`, with the screen-only choices in its column `display`; the triggers `app_settings_guard_rooms` and `app_settings_timezone_is_real`; the functions `apply_retention`, `service_has_finished`, `availability_closes_at`, `issue_window`, `debrief_window_open`, `checklist_item_writable` and `set_permission_grants`.
