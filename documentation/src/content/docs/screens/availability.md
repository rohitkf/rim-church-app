---
title: Availability
description: Where each volunteer says whether they can serve at a service, and where their team sees the answers.
sidebar:
  order: 10
---

Availability asks one question of everybody on a team that serves at services: can you serve at this one? Each person answers **Yes**, **Maybe** or **No** for each of their teams, and may add a short note. Heads and Admins see who has answered, remind those who have not, change an answer, decide on asks that come in late, and mark who turned up. The rota is then made from the answers. The page is at `/availability`, in the menu under Teams & Rota as **Availability**.

## Who can open it

| Person | Out of the box | Can the church change it? |
| --- | --- | --- |
| Owner | Yes | No, the Owner opens every page |
| Admin | Yes | Yes |
| Overwatch | Yes | Yes, with this page's switch in Settings › Overwatch |
| Pastor | No | Yes |
| Team Head | Yes | Yes |
| Assisting Head | Yes | Yes |
| Team Coordinator | Only as a member of a team | No. The Team Coordinator cell is fixed at No. A coordinator who is also on a team opens it as a Team Member |
| Team Member | Yes | Yes |
| Church Member | No | No. You answer for a team, so the cell is fixed at No |
| Signed out | No | No |

The right that decides is `page.availability`. A Pastor or Overwatch who is also on a team opens the page through that team.

- **What closing the page does.** The menu entry goes, and the address takes you back to the Dashboard. Who may read and write each answer is decided by the database, by the rules listed below.
- **What else it switches off.** Somebody who cannot open the page is not sent the automatic reminder, is not sent the note that answers have closed, and is not asked on the Dashboard. If the page is kept to Heads, a team's members are no longer asked here.

See [Page access](/access/page-access) and [How rights work](/access/how-rights-work).

## Who can do what

This is how it is out of the box. "Own team" means the teams that person is on or leads. "Own only" means their own answer, for teams they are on. Signed out people can do nothing here.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Answer for yourself, change it, add a note | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | No | Being on the team's list of members |
| Ask for a change after answers have closed, or take that ask back | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | No | Being on the team's list of members |
| See the counts for a team | Yes | Yes | Yes | Own team | Own team | Own team | Own team | Own team | No | Being on or leading the team, Admin or Overwatch |
| Open **Team responses** and see each name | Yes | Yes | Yes | No | Own team | Own team | No | No | No | `avail.edit_others`, `avail.history` or `day.attendance` |
| Change an answer somebody has given | Yes | Yes | No | No | Own team | Own team | No | No | No | `avail.edit_others` |
| Give an answer for somebody who has not, or remove one | Yes | Yes | No | No | No | No | No | No | No | `avail.add_others` |
| Approve or reject a late ask | Yes | Yes | No | No | Own team | Own team | No | No | No | `avail.late_decide` |
| Remind a team's people who have not answered | Yes | Yes | No | No | Own team | Own team | No | No | No | `avail.nudge` |
| Remind every team at once | Yes | Yes | No | No | No | No | No | No | No | `avail.nudge`, for every team |
| See the log of changes to an answer | Yes | Yes | Yes | No | Own team | Own team | No | No | No | `avail.history` |
| Mark **Present** or **No-show** | Yes | Yes | No | No | Own team | Own team | No | No | No | `day.attendance`. On your own row, `avail.edit_others` as well |
| Set when answers close for one service (in Service Planner) | Yes | Yes | No | No | No | No | No | No | No | `svc.manage` |

Notes on the table:

- **Own answers.** Everybody is asked only about the teams whose list they are on. Somebody who leads a team and may also give answers for others there (`avail.add_others`: an Admin or the Owner) is asked about that team too. For all other teams they see the answers and are not asked for one. A Pastor or a Team Coordinator can answer when they are on a team. Leading a team is not the same as being on its list of members: to answer or to ask late, somebody has to be on the list.
- **What the church can change.** The cells for the `avail.` rights are in Settings › Access & Privileges. A Team Head, Assisting Head or Team Member can be given a right for their own team or for every team. An Admin, Overwatch, Pastor, Team Coordinator or Church Member can be given it for every team or not at all. `avail.history` can also be given to a Team Head, Assisting Head or Team Member for their own answers only: they then see **Your changes** under their own answer and nobody else's log.
- **Overwatch and the log.** Overwatch reads every team's log for as long as its switch for this page is on. It has no cell of its own for this.
- **One team, or one person, can differ.** A team can have its own cells for its Head, Assisting Heads, Team Members and Team Coordinator, which count instead of the church's for that team. One person or one team can also be given a right by name, and one person can be refused one (never the Owner or an Admin).
- **A service's own closing time.** The church can give `svc.manage` to any of the others, for every service or not at all. See [Service planner](/screens/service-planner).

The database checks each of these again when something is saved. The page only decides what to draw.

## What is on the page

### The heading

| What you see | What it means | Who sees it |
| --- | --- | --- |
| **Availability Tracker**, with **All teams** under it | You are looking at every service team | Owner, Admin, Overwatch |
| **Can you serve?**, with **Your answers** under it | You are looking at your own teams | Everybody else |
| **Who can serve at the services coming up, team by team.** | What the page is for | Owner, Admin |
| **One tap per service. Your team sees the answer straight away.** | How to answer | Everybody else, Overwatch included |
| A line of small print with a clock | When answers close, and that they and their log are deleted with the service | Everybody |

If the church has given the page another name in Settings › Menu, that name is the heading for everybody, in place of both of these.

The small print follows the settings. With the settings as they come it says that answers close at 23:59 the night before each service, and that they, and the log of every change to them, are deleted with the service 2 weeks after its date.

### Loading, failing, and nothing to show

| What you see | When |
| --- | --- |
| Three grey bars | The services and teams are being read. A screen reader says "Loading…" |
| A red strip with a message, **Try again** and **Dashboard** | The services, the teams or your own memberships could not be read. **Try again** reads **Trying…** while it works |
| **No upcoming services scheduled yet — check back soon.** | No service is planned from today on |
| **You’re not on a team that serves at services yet — an Admin can add you to one.** | You are on no service team |
| A red strip under the heading | A late ask, taking one back, a decision, a note or a change to somebody else's answer was not saved. It goes when the next one is |
| **The service you came from is not on this page: it is further ahead, or longer ago, than this page lists.** | You followed a link to a service the page does not list |

Church teams, which do not serve at services, are never shown here. Only service teams are asked.

### The four sections

| Section | What is in it | How it starts |
| --- | --- | --- |
| **Today’s services** | Every service today that is not over | Open |
| **Next service** | Every service on the nearest later day that has one | Open |
| **Upcoming services** | The rest of the services the page reaches | Folded, with a count |
| **Finished services** | Today's services that are over | Folded, with a count, and under it "Each is deleted 14 days after its date, with everything about it" and how long the oldest has left |

A section with nothing in it is not drawn. When every service listed is over, the page says **Every service in the window is over. What was answered is under Finished services.**

Inside a section each day has a heading: **Today,** and the date, or only the date, with the number of services at the right. Services on one day are in order of their first session's start.

### A service's card

| What you see | What it does or means | When it shows |
| --- | --- | --- |
| The service's name, with an arrow | Press anywhere on this heading to open or fold the card | Always |
| An orange countdown, such as "6d 14:22:31 to answer, closes 11:59pm Sat" | Counts down to the second. Under 100 days only: further ahead there is no clock | Until answers close |
| **Answers closed**, in grey | The closing time has passed | After closing, until the service is over |
| **Finished · closed**, in green, with the card faded | The service is over | After the service |
| A small pill with the service's name and day, under the top strip | Reminds you which service you are in | While you scroll down an open card and its heading is out of sight |
| **Remind everyone still to answer** | Sends one reminder to everybody, in every team, who has not answered for this service | Open card, service not over, for whoever may remind every team |

After the reminder button is pressed it reads **Sending…**, then for five seconds **Reminded 1 person**, **Reminded 6 people** (with the real number), or **Everyone has answered, or has a reminder already**. If it fails it says **That reminder didn't send.** or the server's own reason.

Only one card opens by itself: today's first service or, when there is none, the first on the next day. All others open when you press them. Nothing is remembered: what you opened is folded again on your next visit.

### A team's row

Inside an open card there is one row for each team you see, in the order of the alphabet.

| What you see | What it means | When it shows |
| --- | --- | --- |
| The team's mark and name | The mark is a dot or an upright bar in the team's colour, as you chose in Settings › Appearance | Always |
| An amber row | Somebody has still not answered | Until everybody has |
| A row in the team's colour | Everybody has answered. The colour wash is there only in the style that uses one | When nobody is left |
| **Nobody on the team yet** | The team has no core members | When it is empty |
| "3 unanswered · 5/8" | How many have not answered, then how many said Yes out of all the core members | While anybody is left |
| "75% available · 6/8" | The share who said Yes, then the same as numbers | Once all have answered |
| "· 2 tentative" | How many said Maybe | When anybody did |
| A bar in green, orange, red and grey, with a number in each colour | How many said Yes, Maybe and No, and how many have not answered, in their shares. A colour with nobody in it is left out | Always |
| **Still to answer:** and names | Who has not answered yet. After answers close it reads **Did not answer:** | While **Team responses** is shut and somebody has not answered |

Only **core** members are counted. A **guest** member, who helps now and then, is not counted, so a team does not look short because of them. A core member who has no account in the app is counted.

### Your own answer

| What you see | What it does | When it shows |
| --- | --- | --- |
| **Yes** \| **Maybe** \| **No** | Saves your answer in one press. The chosen one is raised, with its word in green, orange or red. With a mouse, resting on one shows its longer name | You are asked for this team, and answers have not closed |
| **Note (optional)** | A box for one sentence, such as when you can get there. The hint is **e.g. “Only there by 8.30am”** | Once you have answered |
| **Save note**, **Cancel** | Saves or leaves the note | While you write one |
| **Edit note** | Opens a saved note again | Until answers close |
| **Your changes** and a number | Opens the log of your own answer. It then reads **Hide your changes** | If you may see your own log |

The note:

| Field | Kind | Needed | Limit | Notes |
| --- | --- | --- | --- | --- |
| **Note (optional)** | One line of text | No | 200 characters, with a counter | Enter saves it. Saving it empty removes it |

Your note is shown beside your name in **Team responses**. After answers close you can still read it, and not change it, until the service is over.

There is no button to take your answer away. You can change it to another. An answer that is saved stands out and the numbers above it change. If yours does not, press it again.

### Changing your answer

The first answer is saved at once. Changing it asks first. Here the answers have their longer names: Yes is "Available", Maybe is "Tentative" and No is "Can't make it".

| Part | Words |
| --- | --- |
| Title | **Change your answer to “Can't make it”?**, with the answer you pressed |
| Text, for Yes or Maybe | **You said “Available”.**, with your answer as it was |
| Text, for No | **You said “Available”. Saying you can’t make it takes you off any role you are on for this service, and your Head is told.** |
| Buttons | **Keep “Available”**, which is chosen first, and **Change answer** in red |

### Ask to change it

Once answers have closed you cannot change your own answer. In its place the row says **Answers have closed — you said available.** (or tentative, or unavailable), or **Answers have closed and you did not answer.** Beside it is **Ask to change it**, until the service is over. It opens a small form called **Ask your team head to change your answer**.

| Field | Kind | Needed | Notes |
| --- | --- | --- | --- |
| The answer you want | One of **Yes, I can serve**, **Maybe**, **No, I can't make it** | Yes | Starts on No if you had said Yes, otherwise on Yes |
| **Why — this is what they are deciding on** | Text box | No | The hint is **My daughter is ill this morning**. It holds 200 characters: when the ask is approved it becomes the note on your answer. If the ask could not be sent, what you wrote stays |
| **Send the request** | Button | | Sends it to the team |
| **Cancel** | Button | | Closes the form and sends nothing |

What the row says next:

| State | What you see |
| --- | --- |
| Waiting | **Waiting on your team head — you asked to be marked unavailable.** (or the answer you asked for), your reason, **Your answer stays as it is until they approve it.** and the button **Take it back** |
| Approved | **Your late change to unavailable was approved.** |
| Rejected | **Your last request was not approved**, with their reason if they gave one. You may ask again |

You can have one ask waiting for each team at each service.

Once the service is over the row only tells you how it ended: **Answers closed the night before — you said available.**, with the closing rule and your own answer (available, tentative, or can't make it). If you gave none it stops after the rule: **Answers closed the night before.**

### Late asks to decide

Whoever has `avail.late_decide` for the team sees a box in the team's row: "1 late change to approve", or the number there are. For each one it shows who asks, what they ask to be marked, and their reason.

| Button | What it does |
| --- | --- |
| **Approve** | Changes the person's answer at once |
| **Reject** | Opens a box, **Why not — they will see this**. You may leave it empty. The button then reads **Send the no** |

Under them: **Approving is what changes their answer — and frees their rota role if they can no longer make it.** Neither button asks you to confirm.

### Remind the ones still to answer

In a team's row, while somebody has not answered and the service is not over, whoever has `avail.nudge` for the team sees **Remind the 3 still to answer**, with the real number. It works like the button for every team, for this team only. The number leaves out you and anybody with no account, because neither is sent one. When only they are left there is no button. When the press reminded nobody, it says **Nobody new to remind: the rest were reminded already**.

### Team responses

**Team responses** with "(5/8)" after it is a fold in the team's row. The numbers are how many of the core have answered. Guests are added after it, as "+ 2 guests". It lists every person on the team.

| What you see | What it does or means | When it shows |
| --- | --- | --- |
| The person's name, with a small sign | A green dot: using the app now. A grey ring: not | Everybody with an account |
| **Guest** | They are a guest member of the team, and not counted | Guest members |
| **no account** | They are on the guest list and have no account, so they cannot answer for themselves | People without an account |
| A menu: **No answer**, **Yes**, **Maybe**, **No** | Changes their answer. It saves at once and does not ask first | See below |
| A word: **Available**, **Tentative**, **Can't make it**, **No answer** | Their answer, when it is not yours to change | Everybody else |
| Their note, in quotation marks | What they added to their answer | When there is one |
| **History** and a number, then **Hide history** | Opens the log of their answer | With `avail.history` |
| **Turned up?** with **Present** and **No-show** | Marks whether they came | See below |

When the menu is there:

- For somebody who has answered, you need `avail.edit_others`.
- For somebody who has not, you need `avail.add_others`. Out of the box a Team Head does not have it.
- The choice **No answer**, which removes an answer, also needs `avail.add_others`.
- Once the service is over the menu cannot be used.

The menu works after answers have closed. The closing time holds people to their own answers, and does not stop whoever may change them.

### The log of an answer

Each line of the log says what happened and when.

| Line | Meaning |
| --- | --- |
| **Answered Yes** | The first answer |
| **Changed to No**, with what it was | A new answer |
| **Note changed**, **Note removed** | Only the note moved |
| **Answer removed** | Somebody took the answer away |
| **Yes when this log began**, with "as of" and a date | The answer is older than the log |
| **After answers closed** | A badge: this happened after the closing time |

A note given with an answer is quoted under its line. A line also says who did it when it was not the person: by a name, approved by a name, **by clocking in**, by a name adding a clock-in, or by somebody who is no longer on the app. Nobody can edit the log.

### Turned up?

| Button | What it does |
| --- | --- |
| **Present**, green | Records that they came |
| **No-show**, red | Records that they did not |

- The buttons are there for people with an account who said **Yes**. `day.attendance` for the team is enough to press them. On your own row you also need `avail.edit_others`.
- They open at the time the team is called in on the day of the service. That is the call time set on [Team rota](/screens/team-rota), or 07:00 when none is set. Before that the list says when: "Present and no-show can be marked from 08:30 on" the day, "when" the team "is called in."
- Press the same one again to clear it.
- They stay after the service is over, until the end of that day.
- Clocking in marks somebody **Present** by itself. See [Clock In](/screens/clock-in).

## How it works

### Which services are listed

1. The page starts at today and looks 21 days ahead. **Availability asks this far ahead** changes the 21. It is never less than **Days ahead**, the setting for how far the rota looks.
2. If there is no service in that time, the page lists every service on the nearest day that has one, up to 120 days ahead.
3. A service that is over moves to **Finished services**. It stays for the rest of that day. The next day it is off the page.

A service is over when the last session on its running order has ended, or when somebody presses End service. If somebody has marked it as still going, it stays open, for 6 hours past its planned end at most. A service with no running order has no end, so it is not filed as finished. The page looks again every 30 seconds.

### When answers close

```mermaid
flowchart TD
  A["When do answers close for this service?"] --> B{"Has the service a time of its own?"}
  B -->|"Yes"| C["At that time"]
  B -->|"No"| D{"What is the church's rule?"}
  D -->|"The night before"| E["The day before, at 23:59"]
  D -->|"Hours before the service"| F{"Has it a running order?"}
  F -->|"Yes"| G["So many hours before the first session starts"]
  F -->|"No"| E
```

The first session's start is what counts, so moving it in the running order moves the closing time when the rule is hours.

The night before is the rule out of the box. The 23:59 and the number of hours (12 unless changed) are settings. Times are in the church's own time zone, whatever zone your phone is in.

### Before and after closing

```mermaid
stateDiagram-v2
  state "Open: answer and change freely" as Open
  state "Closed: ask your team head" as Closed
  state "Over: answers are fixed" as Over
  state "Deleted with the service" as Gone
  [*] --> Open
  Open --> Closed: Closing time
  Closed --> Over: Service ends
  Over --> Gone: 14 days after the date
```

| | Open | Closed | Over |
| --- | --- | --- | --- |
| Your own answer and note | You change them | You ask | Fixed |
| Somebody else's answer, with the right | Can be changed | Can be changed | Fixed |
| A late ask | Not needed | Can be sent and decided | Cannot be sent. One still waiting can be decided for a while longer: see below |
| Reminders by hand | Yes | Yes | No |
| Present and No-show | From the call time on the day | From the call time on the day | Until the end of the day |

Answers, and decisions on late asks, are closed for good by the database once **Editing stays open for** has run out after the end of the service. That is 60 minutes unless changed.

### What a Yes does

[Team rota](/screens/team-rota) offers only the people who said **Yes** for that team and service when somebody is put in a role. A Yes places nobody by itself.

### What a No does

Saying **No** also takes the person off the rota for that team at that service. This happens however the No got there: they pressed it, a Head chose it, or a late ask was approved.

```mermaid
flowchart TD
  A["An answer becomes No"] --> B{"Are they on the rota for this team at this service?"}
  B -->|"No"| C["Only the answer changes"]
  B -->|"Yes"| D["Their role becomes empty"]
  D --> E{"Have they an account?"}
  E -->|"Yes"| F["The Head and Assisting Heads are told"]
  E -->|"No"| G["Nobody is told"]
```

Changing the answer back to Yes does not put them back in the role. Somebody has to place them again on [Team rota](/screens/team-rota). A person who is always in a role is not placed at a service they said No to.

### A late ask

```mermaid
sequenceDiagram
  participant V as Volunteer
  participant A as The app
  participant H as Head or Assisting Head
  V->>A: Ask to change it
  A->>H: Notification that they ask to be marked unavailable
  Note over V,A: The answer stays as it is
  H->>A: Approve, or Reject with a reason
  A->>V: Notification with the decision
  Note over A: If approved, the answer changes
```

An ask is decided once. When it is approved, the reason becomes the note on the answer. If no reason was given, the note that was there stays.

### People without an account

A team can have somebody on it who is on the church's guest list and has no account. Whoever has the rights above gives their answer for them. When that person signs up and is linked, their answers for services that are not over move to their account. If they are taken off the team before that, their answers for it are deleted, and so are their roles on its rota.

### Clocking in

When somebody clocks in, they are marked **Present** for each team they are on the rota for that day. If they had said Maybe or No there, or had not answered, the answer becomes Yes, and the log says it was by clocking in. Once editing has closed for a service, only an answer that was already Yes is marked.

### Coming from another page

- A team's row on the [Dashboard](/screens/dashboard) opens this page at that service and team, with **Team responses** open for whoever may read it, and scrolls to it.
- The links to a service's other pages, on its running order and its [Stage layout](/screens/stage-layout), open this page at that service.

Answers and decisions made by others appear on your screen by themselves. You do not need to refresh. See [Live updates](/database/live-updates).

## What it tells people

Everything here is a notification in the bell, and a push to the phones of people who have push switched on. None of it is sent by email. These kinds cannot be switched off by one person.

| Notification | Who gets it | When | What it says |
| --- | --- | --- | --- |
| Reminder to answer, by itself | Each core member with an account who has not answered and can open the page | 24 hours before answers close | "Can you serve at the Sunday Service on Sunday 6 September? Worship is waiting on your answer. Answers close Saturday at 23:59." |
| Reminder to answer, by hand | Each core member with an account who has not answered, for that team or for every team, but not whoever pressed the button | When somebody presses a reminder button | The same words |
| Answers have closed | The Head and Assisting Heads of each team, if they can open the page. Somebody who leads two teams gets one note with both | Once, when answers close | "Answers have closed for the Sunday Service on Sunday 6 September. Worship: 5 yes, 1 maybe, 2 no, everybody answered." If some did not, it says how many and names up to five, then "and 2 more" |
| A late ask | The team's Head and Assisting Heads, but not whoever asked | When it is sent | "… asks to be marked unavailable for Worship at Sunday Service on Sunday 6 Sep — answers had already closed", with the person's name first |
| A decision on a late ask | Whoever asked | When it is decided | "Your answer for Worship at Sunday Service on Sunday 6 Sep is now unavailable", or "Your request to change your answer for Worship at Sunday Service on Sunday 6 Sep was not approved", with the reason if one was given |
| Somebody dropped off the rota | The team's Head and Assisting Heads, but not the person who dropped off | When a No frees a role | "… can no longer serve at Sunday Service on Sunday 6 Sep — their Worship role is unassigned again", with the person's name first |

The dropped-off notification opens [Team rota](/screens/team-rota). All the others open this page.

More on the reminders:

- **One for each service.** Somebody on three teams gets one reminder that names all three. As they answer, the reminder is rewritten to name only the teams still waiting, and it goes away when they have answered for all.
- **Only in the day.** The automatic one is sent between 08:00 and 21:00 church time. One that would fall in the night goes at 20:00 the evening before. With the settings as they come, answers for a Sunday close on Saturday at 23:59, so the reminder goes on Friday at 20:00. The app looks once an hour.
- **Not twice.** The automatic one is not sent to somebody who has an unread one for that service, or had one in the last 6 days. One sent by hand is not sent to somebody who has an unread one, or had one in the last 6 hours.
- **The note that answers have closed** waits until 08:00 if they close at night. With the settings as they come, that is 08:00 on the day of the service. It is not sent once the service is over. If the closing time is then moved to a later time, it is sent again when the new time comes.

The Dashboard also asks. Under **Can you serve?** a core member who has not answered sees **Give availability** for services within **Days ahead**, with the teams waiting and when answers close. While one of today's services is still to end, it does not ask about later days. It goes as soon as they answer, or when answers close.

Every answer, note, late ask, decision and Present or No-show also adds a line to the activity feed of that service on the [Dashboard](/screens/dashboard). The feed says that a note was added or changed, and does not quote it. It says nothing about the answers of people without an account.

See [Notifications](/messages/notifications) and [Phone push](/messages/phone-push).

## What is kept, and for how long

| Table | What it holds |
| --- | --- |
| `availability` | One answer for each person, team and service: the answer, the note, and whether they came |
| `availability_history` | One line for every change to an answer |
| `availability_change_requests` | Late asks, who decided them and what they said |
| `guest_availability` | Answers for people who have no account |
| `guest_availability_history` | The log of those |

Each change also writes a line to `activity`, the Dashboard's feed, which is cleared each week with the message board. The page also reads `services`, `service_sessions`, `departments`, `department_members`, `department_guests` and `department_call_times`. A No removes rows from `rota_assignments` and `guest_rota_assignments`. The details are on [Availability tables](/database/availability).

- **Deleted by itself.** A service is deleted 14 days after its date unless the church changes that, and its answers, log and late asks go with it. The job that does this runs each night. See [How long things are kept](/data/how-long-things-are-kept).
- **Deleted earlier.** Deleting a service, a team or a person's account deletes the answers that belong to it.
- **Somebody who leaves a team.** Their answers stay until the service is deleted. They are no longer listed or counted here.
- **Notifications.** The app keeps the newest 10 for each person unless the church changes that.
- **What can be undone.** Your own answer can be changed until answers close, and whoever has the right can change it until the service is over. An answer that was removed can be given again, and the log keeps the line that says it was removed. A decision on a late ask cannot be taken back, but whoever may change answers can still change the answer.
- **Export.** This page has no export button. A person's own answers, their log and their late asks are part of the copy of their data that they can download. See [Exports](/data/exports).

## Settings that change this page

In Settings › Page by Page › Availability:

| Setting | Out of the box | What it does |
| --- | --- | --- |
| **Answers close** | **The night before** | The other choice is **Hours before the service** |
| **Closes the night before, at** | 23:59 | The time, when the rule is the night before. Shown only then. With the other rule it still counts for a service with no running order |
| **Closes this long before the service begins** | 12 hours | From 0 to 72 hours, when the rule is hours. Shown only then. 0 reads **When it begins** |
| **Remind whoever has not answered** | 24 hours | How long before closing the automatic reminder goes, from 0 to 72 hours. 0 reads **Never** and turns it off |
| **Tell the heads when answers close** | On | Whether the note with the totals is sent |
| **Availability asks this far ahead** | 21 days | How far ahead the page lists services, from 1 to 120 days |

In Settings › Page by Page › Services, shared by every service page:

| Setting | Out of the box | What it does here |
| --- | --- | --- |
| **Days ahead** | 7 days | The least this page looks ahead, and how far ahead the Dashboard asks. From 1 to 60 days |
| **Editing stays open for** | 60 minutes | How long after its end a service can still be corrected. From 0 to 24 hours |
| **Services are kept for** | 14 days | When a service and its answers are deleted. From 7 to 365 days |
| **Upcoming services start open** | Off | Opens that section by itself |
| **Finished services start open** | Off | Opens that section by itself |

Elsewhere:

| Where | What it does here |
| --- | --- |
| Settings › General, the church's time zone | The clock the closing time is on |
| Settings › Access & Privileges | Every right in [Who can do what](#who-can-do-what) |
| Settings › Overwatch | Whether Overwatch opens this page and reads the log |
| Settings › Page by Page › Clock In | **People who said Yes clock in too**: whether people who said Yes, and have no role on the rota, are also expected to clock in. Off out of the box. When it is on, their clock-in marks them **Present** as well |
| Settings › Appearance | How a team's colour is drawn, for you only |

See [Page by Page](/settings/page-by-page).

### When answers close, for one service

A service can have a closing time of its own. It is set on that service's page in [Service planner](/screens/service-planner), not here. A line there says **Availability answers close** (or **closed**), the day and time, and then the church's rule or **set for this service**. **Change** is beside it for whoever has `svc.manage`, until editing closes. The line is not there once the service has been ended. **Change** opens a sheet called **When answers close**.

| Field | Kind | Notes |
| --- | --- | --- |
| **The church’s rule** or **A time of its own** | A choice | The church's rule follows the settings above, and shows the time it gives for this service. A time of its own is **For this service only. Every other service keeps the rule.** |
| **Answers close** | Date and time | Needed for a time of its own. Left empty it says **Choose the date and the time.** |
| **Save**, **Cancel** | Buttons | **Save** reads **Saving…** while it works |

If the time is after the service starts, it warns **That is after the service begins: answers would still be changing while it is on.**

## When something goes wrong

| What happens | What you see | What to do |
| --- | --- | --- |
| No signal when you press something | **No signal. This is waiting, and saves when the signal is back. Keep the app open.** | Keep the app open |
| The signal comes back | **The signal is back, and what was waiting is saved.**, or a message that a change did not save | If it did not save, check it and do it again |
| The server cannot be reached | **Could not reach the server. Check your connection and try again.** | Try again |
| The server is slow, for more than a minute | **The server took too long to respond. Check your connection and try again.** | Try again |
| You may not change somebody else's answer, or decide an ask | **You don't have permission to do that.**, or the exact rule in words | Ask an Admin or the Owner about the right |
| Your own answer does not save | **Your answer was not saved. Try again.**, or the exact rule in words | Press it again. If it still does not change, ask your team head |
| A Present or No-show does not save | **Who turned up was not recorded. Try again.**, or **That was not recorded. Marking who turned up may not be open to you for this team.** | Press it again, or ask an Admin about the right |
| Two people added an answer for the same person at once | **There is already an answer recorded for that person on this service.** | The page shows the answer that is there. Change that one |
| Answers closed while you had the page open | The three answers are replaced by **Ask to change it** | Ask your team head |
| The service has finished | "That service has finished", with what can no longer be changed | Nothing: it is a record now |
| Somebody else decided the late ask first | **This request has already been decided** | Read their decision |
| You press a reminder and nobody is told | **Everyone has answered, or has a reminder already** for every team, **Nobody new to remind: the rest were reminded already** for one team | Wait: nobody is reminded by hand twice in 6 hours, or while they have one they have not read |

An Admin and the Owner also see the database's own words for a fault, to pass on to whoever looks after the app.

If two people change the same answer one after the other, the last one stands and both are in the log.

## Where it lives in the code

The page and its parts:

- `frontend/src/pages/AvailabilityPage.tsx`
- `frontend/src/pages/AvailabilityPage.test.tsx`
- `frontend/src/components/LateAnswerRequest.tsx`
- `frontend/src/components/AnswerHistory.tsx`
- `frontend/src/components/NudgeButton.tsx`
- `frontend/src/components/AnswersCloseControl.tsx`
- `frontend/src/components/ServiceSections.tsx`
- `frontend/src/components/FinishedServices.tsx`
- `frontend/src/components/DayHeading.tsx`
- `frontend/src/components/CountRow.tsx`
- `frontend/src/components/FloatingServiceTitle.tsx`
- `frontend/src/components/ServiceCountdown.tsx`
- `frontend/src/components/ConfirmAction.tsx`
- `frontend/src/components/QueryState.tsx`
- `frontend/src/components/Lifespan.tsx`

The rules it follows:

- `frontend/src/lib/availabilityDeadline.ts`
- `frontend/src/lib/availabilityWindow.ts`
- `frontend/src/lib/availabilitySummary.ts`
- `frontend/src/lib/availabilityHistory.ts`
- `frontend/src/lib/availabilityRequests.ts`
- `frontend/src/lib/availabilityLink.ts`
- `frontend/src/lib/guestAvailability.ts`
- `frontend/src/lib/callTimes.ts`
- `frontend/src/lib/checklistWindow.ts`
- `frontend/src/lib/rotaWindow.ts`
- `frontend/src/lib/countdown.ts`
- `frontend/src/lib/lifespan.ts`
- `frontend/src/lib/serviceSections.ts`
- `frontend/src/lib/serviceState.ts`
- `frontend/src/lib/useFinishedServices.ts`
- `frontend/src/lib/reminders.ts`
- `frontend/src/lib/notificationLink.ts`
- `frontend/src/lib/heldSaves.ts`
- `frontend/src/lib/permissions.ts`
- `frontend/src/lib/pageOpening.ts`
- `frontend/src/lib/settingsCatalog.ts`

The database:

- `supabase/migrations/0014_availability.sql`
- `supabase/migrations/0092_answers_are_due_the_night_before.sql`
- `supabase/migrations/0095_a_late_answer_is_asked_for_not_taken.sql`
- `supabase/migrations/0103_an_answer_can_say_more_than_yes.sql`
- `supabase/migrations/0145_availability_keeps_a_log_of_every_answer.sql`
- `supabase/migrations/0163_whoever_may_change_an_answer_may_change_it.sql`
- `supabase/migrations/0166_a_guest_on_a_team_has_an_answer_too.sql`
- `supabase/migrations/0192_clocking_in_at_church.sql`
- `supabase/migrations/0220_availability_reminders_say_which_service_and_go_once_answered.sql`
- `supabase/migrations/0221_remind_everyone_who_has_not_answered_for_a_service.sql`
- `supabase/migrations/0309_answers_can_close_hours_before_the_service.sql`
- `supabase/migrations/0310_reminders_follow_the_deadline.sql`
- `supabase/functions/push-notify/index.ts`
