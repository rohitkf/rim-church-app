---
title: Checklists
description: Where each person ticks off the jobs of their role at a service, their team checks them, and the sign-off team signs them off.
sidebar:
  order: 12
---

Every role on the [Team Rota](/screens/team-rota) can have a list of jobs: check the batteries, unlock the side door, pack the camera away. This page shows those lists for the services coming up. The person on the role ticks each job, their Head or Team Coordinator checks it, and the sign-off team gives the last signature. The page also shows whether each team is ready to start, and lets the people in charge remind whoever has not finished. Its address is `/checklists`.

The lists themselves are written on each team's own page, not here. See [Team page](/screens/team-page).

## Who can open it

| Person | Out of the box | How |
|---|---|---|
| Owner | Yes, always | |
| Admin | Yes | `page.checklists` |
| Overwatch | Yes | Through [Overwatch](/settings/overwatch), unless the page is switched off there |
| Pastor | No | The church can give it |
| Team Head | Yes | `page.checklists` |
| Assisting Head | Yes | `page.checklists` |
| Team Coordinator | Yes, as a member of a team | Being Team Coordinator does not open the page by itself, and cannot be made to |
| Team Member | Yes | `page.checklists` |
| Church Member | No | It cannot be given to Church Members as a whole |
| Signed out | No | The sign-in page comes first |

- The right is **`page.checklists`**. It starts as "anyone on a team".
- The church can change it to anyone on a team, heads, Admins, or the Owner alone. One person or one team can also be given it by name in [Access & Privileges](/settings/access-and-privileges).
- **Anybody the church has named to give the final approval can open the page**, whatever their standing, even if they are on no team.
- **The ticks have rules of their own.** Who may read and change them is decided by the database, and is described below.
- Somebody the page is closed to who follows a link to it is sent to the [Dashboard](/screens/dashboard).
- In the menu the page is called **Checklists**, under **Teams & Rota**.

## Who can do what

This is how a new church starts. The Owner may always do everything. Each cell with a right beside it can be changed by the church, and a right can also be given to one team or one person. "Own team" for a Team Coordinator means the team the rota has them coordinating, at that service only.

| Action | Right | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|---|
| Tick **Done** on your own role | None, the rota decides | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | No |
| Tick **Done** on somebody else's role | Being an Admin, with `day.verify` | Yes | Yes | No | No | No | No | No | No | No |
| Tick **Head/Coordinator** | `day.verify` | Yes | Yes | No | No | Own team | Own team | Own team | No | No |
| Tick **Sign-off** | Being on the sign-off team, an Admin, or named | Yes | Yes | No | No | No | No | No | No | No |
| Press **Check all** | `day.check_all` | Yes | Yes | No | No | No | No | No | No | No |
| Turn a team's ready light | `day.ready` | Yes | Yes | No | No | Own team | Own team | Own team | No | No |
| Remind whoever has not finished | `day.nudge` | Yes | Yes | No | No | Own team | Own team | No | No | No |
| Write the lists (on the team's page) | `team.checklists` | Yes | Yes | No | No | Own team | Own team | No | No | No |
| Name people for the final approval (on the Teams page) | `team.create`, and `team.edit` for every team | Yes | Yes | No | No | No | No | No | No | No |

Three things a table cannot show:

- **Sign-off belongs to a team, not to a standing.** One team is marked as the one that signs checklists off. Any member of it, its Head and Assisting Heads, and anybody the rota puts on it at that service may give the final signature on every team's list.
- **People can be named for the final approval** besides that team. Each is named for one or more of the three parts of a list (before, during, after), and may or may not also be allowed to take a signature back.
- **The Owner is the only one who does not wait for the call time** when turning a ready light or sending a reminder.

### Whose lists you see

| You are | You see |
|---|---|
| Anybody on the rota | Your own roles |
| Somebody with `day.verify` for a team | That team's roles as well. A Team Coordinator has them for the team they coordinate, at that service only |
| On the sign-off team, or put on it at that service | Every team's roles at the service |
| Named for the final approval | Every team's roles |
| An Admin or the Owner | Every team's roles |

Overwatch, and a Pastor who has been given the page, see their own roles here and no others, unless the church gives them `day.verify`. A service on which you have nothing to see is not drawn.

The database lets these people read ticks: the person on the role, the members, Heads and Assisting Heads of the team, the Team Coordinator at that service, Admins, Overwatch, the sign-off team, and the people named for the final approval.

## What is on the page

### The top

| What you see | What it does | When it shows |
|---|---|---|
| **Checklists** | The title. It follows the name the church gives the page in [Menu](/settings/menu) | Always |
| A line under the title | "The next 7 days" (or whatever number is set) when more than one day is listed. Otherwise "Today", "Next service day" or "Most recent service day", followed by the date. "No service day yet" when there is none | Always |
| **Yours first, then the teams you oversee.** | Says how the page is ordered | Always |
| A clock and a faint line | Says when the lists close and when ticks are deleted. The numbers in it are the church's own settings | Always |
| Three small keys: **Done**, **Head/Coordinator**, **Sign-off** | Explains the three boxes. See [The three boxes](#the-three-boxes) | Always |
| A red box | What went wrong with the last tick or **Check all** | After one is refused |
| Three grey bars | The page is loading | Until the lists arrive |
| A message with **Try again** and **Dashboard** | The lists could not be read. **Try again** asks again for everything on the page that failed, and reads **Trying…** meanwhile | When loading fails |

### When there is nothing to show

| What you see | Why |
|---|---|
| **No services scheduled yet — add one from the Service Planner.** | There is no service at all, and you may make one (`svc.manage`) |
| **No services scheduled yet — check back soon.** | There is no service at all |
| **Your checklist appears here once the rota puts you on a role for this service. Your team head assigns roles under Team Rota.** | There is nothing for you on any service the page lists. "Team Rota" is a link |
| **This page holds the checklists of your own roles, and of teams you verify or sign off. You have none of those, so it is empty for you. It does not mean the teams have nothing to do.** | The same, for Overwatch or a Pastor who is on no team |
| **You have no role on the rota for the service coming up** (or "the services coming up") and the days, then **Your team head assigns roles under Team Rota.** | You have something under **Finished services**, and nothing on the services still ahead |
| **Nothing left to prepare for. What was ticked is under Finished services.** | Everything on the page has ended |
| **The service you came from is not on this page: it is further ahead, or longer ago, than this page lists.** | You followed a link to a service the page does not list, or one with nothing for you on it |

### The sections

| Heading | What is in it | Starts |
|---|---|---|
| **Today's services** | Today's, until each ends | Open |
| **Next service** | The next day that has one | Open |
| **Upcoming services** | The rest of the days ahead, with a count | Folded, unless the church chose otherwise |
| **Finished services** | Today's, once each has ended, with a count and a note of when the oldest will be deleted. When nothing at all is ahead, the most recent day that had a service. Also any service of the last 31 days that you see a list on with an **After the service** part to sign off, until the service is deleted | Folded, unless the church chose otherwise |

**Finished services** opens by itself while an **After the service** list in it is still open. Either folded section also opens when a link points at a service inside it.

Each day has its own heading: "Today" and the date, or the date alone, with the number of services on the right.

### A service's card

| What you see | What it does | When it shows |
|---|---|---|
| The service's name, the number of roles, and an arrow | Folds and unfolds the card | Always |
| A green **Finished · closed** label | Nothing here can be ticked any more | Once the last part has closed |
| An orange label such as **After the service · 1 of 3 approved** | How many of the lists you see here have every line signed off | After the end, until all of them have |
| **Remind whoever hasn't finished** | Sends a reminder. It reads **Sending…** while it works, and the answer appears beside it. It is not on the page before the call time, for the Owner as well. See [The reminder](#the-reminder) | To somebody with `day.nudge`, from the call time until **Editing stays open for** has passed after the service. With the right for every team it reminds every team. With the right for teams of your own there is one button for each of them at the service. When there is more than one, each names its team, and appears at that team's own call time. The button for every team appears at the first call time and reaches only the teams whose call time has come |
| A line such as **The teams’ ready lights open and the reminder appears at the call time: 07:00 on** and the day, with a countdown | Says when those two begin. It names only what is still to come for you. It says "the first call time" when the teams' times differ, and "the next call time" once some teams have been called | Until the last team's call time, to people who could use them |
| **The teams’ ready lights are open to you now, as the Owner. For everybody else they open at the call time:** then the time and the day, with a countdown | The same, for the Owner, with **The reminder appears then too.** while that is still to come | Until the last team's call time |
| **Check all teams** and a number | Ticks every open line of every team at this service, as far as you may sign it. It asks first, and says how many lists and which parts. See [Check all](#check-all) | To whoever holds `day.check_all`, while something is open and left, when there is more than one team |
| **The service has ended. Each After the service checklist stays open until every line on it is signed off.** | Says what the lists wait for | After the end, while one of them waits |
| **The service has ended. The After the service checklist stays open until** and a time | Says how long is left to finish packing away | From the end until that part closes, where the lists go by the clock |
| **Ready for service?** | The teams' lights. See [Ready for service](#ready-for-service) | When the card is open |
| A small floating label with the service's name and day | Reminds you which service you are in | When the card's heading has scrolled off the screen |

On its own day a card arrives open until the service is closed. On any other day it arrives folded. A card you followed a link to always arrives open, and the page scrolls to it.

What you fold and unfold is not remembered: next time the page starts as described here.

### Ready for service

This panel answers one question: can we begin?

| What you see | What it means |
|---|---|
| For example **3/5 teams ready** | How many of the teams on the rota for this service have said they are ready |
| A large green **Ready for service** | Every team is ready |
| A green light that blinks | This team is ready |
| A still amber light | This team is not ready yet |
| **Ready · marked by** a name and a time | Who said so, and when |
| **Not ready ·** a name **turned it back** and a time | It was ready, and somebody took it back |
| **Opens at** a time, **the team's call time** | It is too early to say |
| **Not ready yet** | The call time has passed and nobody has said. The Owner reads this before the call time too |
| A switch | Turns the light on or off. Shown to whoever holds `day.ready` for that team, until the service ends. Grey until the call time, except for the Owner |
| A red box in the panel | A light could not be changed, and why |

A team's light is something a person says. It is not worked out from the ticks, so a team can be marked ready with jobs still open, and a finished list does not turn the light on.

### The roles

Inside a card, your own roles come first, under **Yours** when there are other teams below. Then come the teams you may check, and after them the ones you see because of the sign-off. Each team is under its colour and name, in order of name. If a Team Coordinator has been put on the rota, their row leads the team. Its other roles follow in order of name, with numbers in counting order, so 2 comes before 10.

| What you see | What it means |
|---|---|
| The role's name and its team | Tap the row to fold or unfold it. Yours arrive open, the others folded |
| For example **3 of 8 ticked** | How many of the jobs that count have at least the first box. Not shown when the role has no list |
| For example **· 2 optional** | Optional jobs nobody has taken on. They are left out of the count |
| **You**, a name, or **Unassigned** | Who holds the role. A name may carry a sign that the person is using the app now |
| A green **For your sign-off** | The final signature on this list is yours to give, and the team's call time has come. Somebody named for only some parts still signs only those |
| A green **Sign-off team view** or **Final approval view** | You see this list because of the sign-off, and it is still before the team's call time |

| Message on a role | Why |
|---|---|
| **This checklist opens at** a time **on** a day, **when your team is called in.** and a countdown | It is before the team's call time. Admins and the Owner do not see this, because they do not wait for it |
| **No checklist defined for this role yet — the team head adds it under Teams.** | The team has not written a list for this role |

### The three parts of a list

A list has up to three parts. A part with no jobs is not drawn. The rota can also give a person only some of the parts, for example somebody who sets up and then goes home. They see only the parts they carry.

| Part | Colour | Words beside it | When its boxes work |
|---|---|---|---|
| **Before the service** | Blue | Done before the doors open. | From the call time until the service ends |
| **During the service** | Teal | Done while the service runs. | From the start of the first session until the service ends |
| **After the service** | Indigo | Done once everyone has gone. | From 20 minutes before the end until every line on that person's list has its **Sign-off**. See [When a list opens and closes](#when-a-list-opens-and-closes) |

Each part starts folded: its heading and how far it has got are in sight, and pressing the heading opens it. Once the service has ended, **After the service** is the one that starts open, because it is the one left to do. What you open and shut is not remembered.

| What you see | What it does | When it shows |
|---|---|---|
| **Check all** and a number | Ticks every job in this part in one go. The number is how many still lack the final signature. It says **Ticking…** while it works | To whoever holds `day.check_all`, while the part is open and something is left |
| **Opens when the service starts, at** a time, with a countdown | The part is not open yet | On **During the service**, before the start |
| **Opens at** a time, **20 minutes before the service ends.** and a countdown | The part is not open yet | On **After the service**, before it opens |
| **Closed: every line is signed off.** | That person's list is finished. A sign-off can still be taken back, and that opens it again | On **After the service**, after the end |
| **Opens 20 minutes before the service ends — once it has an end time, or when End service is pressed.** | The app cannot tell when the service ends | On **After the service**, when the running order has no times |

### The three boxes

Each job is one line: its words, a label saying how far it has got, and three boxes.

| Box | Colour | Who ticks it |
|---|---|---|
| **Done** | Indigo | The volunteer on the role, when it is done |
| **Head/Coordinator** | Blue | The team's Head, Assisting Head or Team Coordinator. Admins can too |
| **Sign-off** | Green | The sign-off team, for every team. So can anybody the church named |

| Label | Meaning |
|---|---|
| **Pending** | Nothing ticked yet |
| **Member Complete** | The first box is ticked |
| **Head Verified** | The second box is ticked |
| **Coordinator Verified** | All three are ticked |
| **Optional · not counted** | An optional job nobody has taken on |
| **Optional** | An optional job somebody has ticked. It counts from then on |

Only two boxes on a line can ever be pressed: the next one, or the last one ticked, to take it back. Holding the pointer over a box says whose it is, and for a box that cannot be pressed it adds **waiting on the stage before it** or **undo the stage after it first**.

A tick shows at once, before the database has answered. While it is being saved, no other box can be pressed. If the database refuses, the tick goes back and the red box at the top says why.

The app's own words for the sign-off team are **Service Flow**, in the keys at the top and in its messages, whichever team the church has chosen.

## How it works

### From a job to a signature

```mermaid
stateDiagram-v2
  direction LR
  state "Pending" as P
  state "Member Complete" as M
  state "Head Verified" as H
  state "Coordinator Verified" as C
  [*] --> P
  P --> M: Done
  M --> H: Head/Coordinator
  H --> C: Sign-off
  C --> H: Sign-off taken back
  H --> M: Check taken back
  M --> P: Tick taken back
```

A job moves one step at a time, in either direction.

- **Taking back Done** is for the person on the role. On this page the box is also live for Admins and the Owner.
- **Taking back the check** is for whoever may check for the team.
- **Taking back the sign-off** is for the sign-off team, or for somebody named for that part who was also given the right to undo.
- **Admins and the Owner** may tick or take back any box, as long as the Admin still holds `day.verify`.

The database applies these rules itself, whatever the page shows.

### When a list opens and closes

```mermaid
flowchart TD
  A["The day of the service"] --> B["The team's call time"]
  B --> C["Before the service opens"]
  C --> D["The first session starts"]
  D --> E["During the service opens"]
  E --> F["20 minutes before the end"]
  F --> G["After the service opens"]
  G --> H["The service ends"]
  H --> I["Before and During close"]
  I --> J["Every line of a person's list is signed off"]
  J --> K["Their After the service closes"]
```

- **The call time** is the time a team is due in, set for each team and day on the [Team Rota](/screens/team-rota). A team with none is taken to be called at **07:00**. That fallback is fixed and is not a setting.
- Nobody can tick before the call time except Admins and the Owner, who may put a list right early.
- **After the service** keeps its hours for everybody, Admins and the Owner included.
- Each person's **After the service** list closes by itself, once every line that counts has its third box. An optional line counts once somebody has ticked it, and a line added to the role after the service ended does not count. Taking a sign-off back opens the list again.
- A list with nothing on it to sign off closes 2 hours after the end instead. So does every list when the church turns off **After-the-service checklist waits for its final approval** in [Page by Page](/settings/page-by-page).
- **The end of a service** is the moment **End service** is pressed on the [running order](/screens/running-order). If nobody presses it, it is the planned end of the last session. If the last session is marked as not started, or the service as not ended, the page keeps the service open for up to 6 hours past its planned end.
- A service with no times at all has no start to wait for, so **During the service** opens with the rest. It also has no end, so **After the service** stays shut until somebody presses **End service**.
- The page looks at the clock again every 30 seconds, so a list opens while you are watching it.

### Which services are listed

1. Every service from today up to the number of days in **Days ahead**, which starts at 7.
2. If there is none in that time, every service on the next day that has one.
3. If nothing is ahead at all, the most recent day that had one.
4. Any service of the last 31 days that you see a list on with an **After the service** part to sign off, under **Finished services**. It goes when the service itself is deleted.

### Check all

There are three of them. All three go to whoever holds `day.check_all`, and only when something is open and left to tick:

| Button | Where | What it ticks |
|---|---|---|
| **Check all** | On one part of one role | That part |
| **Check all** | Beside a team's name | Every open part of every role in that team |
| **Check all teams** | On the service's card, when it has more than one team | Every open part of every role in every team. It asks first |

Each job goes up to the furthest box you may sign:

| You are | It ticks up to |
|---|---|
| The Owner, an Admin, on the sign-off team, or named for that part | **Sign-off** |
| Somebody with `day.verify` for the team | **Head/Coordinator** |
| Anybody else who has been given `day.check_all` | **Done** |

It never takes a tick back, and it leaves alone any optional job nobody has taken on. Afterwards a short message says for example **Ticked 6 items**, **Ticked 4 items · 2 not open yet**, or **Everything here was already ticked**.

### Optional jobs

A line can be marked optional where the list is written. It is not owed. It is left out of the count, the reminder and **Check all** until the person on the role ticks it. From then on it is a job like any other and needs all three signatures.

### How ready the Dashboard says a team is

The [Dashboard](/screens/dashboard) turns the same ticks into a percentage. Out of the box it counts only the **Before the service** part, and the church can add the other two in [Page by Page](/settings/page-by-page). Each box is worth a third of the job, so a list where everything is done and nothing is checked reads 33%, and 100% means every line has been signed off.

### The reminder

```mermaid
sequenceDiagram
  participant H as Team Head
  participant D as The database
  participant V as Volunteers
  H->>D: Remind whoever hasn't finished
  D->>D: May they, and has the call time come?
  D->>D: Who has a job still pending?
  D->>V: A notification and a phone push
  D-->>H: How many people were reminded
```

A reminder goes to everybody on the rota for that service, in the teams it covers, who still has at least one job that is not ticked, not counting optional ones, in the parts they carry. It leaves out:

- the person who pressed the button
- anybody who still has an unread reminder for the same service from the last 6 hours.

The words beside the button then say **Reminded 1 person**, **Reminded** a number **people**, or **Everyone is done** when there was nobody to send one to. They go after 5 seconds. A refusal stays until the button is pressed again.

The database refuses a reminder before the call time, except from the Owner. It also refuses one once the service has ended and the time in **Editing stays open for** has passed.

### Naming people for the final approval

This is done on the [Teams](/screens/teams) page, in the card **People who can also give the final approval**, under the choice of **Team that signs checklists off**. A person who has just been named may sign **After the service** only, and may not undo. The other two parts and **May undo an approval** are ticked one by one. Everybody named keeps at least one part: to take the last one away, press **Remove**.

## What it tells people

| When | To whom | How | Words |
|---|---|---|---|
| Somebody presses **Remind whoever hasn't finished** | Everybody with a job still pending, as described above | The [bell](/screens/notifications-bell) and a [phone push](/messages/phone-push) | **Your service checklist still has something on it** |

- Tapping it opens this page.
- A person cannot switch this kind off for themselves in their notification choices.
- No email is sent from this page.
- Ticks, checks, signatures and ready lights send nothing.

Every tick, check and signature, and every one taken back, is also written as a line in the activity panel on the Dashboard, for example "ticked off Check batteries", "verified", "signed off", "un-ticked" or "took the sign-off off". The ready lights are not written there.

The page is live. When somebody else ticks a job or turns a light, every open screen showing it follows by itself. See [Live updates](/database/live-updates).

## What is kept, and for how long

| What | Table | Kept until |
|---|---|---|
| The jobs of each role | `department_role_checklist_items` | Somebody deletes the line on the team's page, or the role or the team is deleted |
| The ticks | `rota_checklist_progress` | The service is deleted |
| The ready lights | `service_team_readiness` | The service is deleted |
| Who is named for the final approval | `checklist_final_approvers` | Somebody takes them off, or their account goes |
| The lines on the Dashboard's activity panel | `activity` | The message board is cleared, which starts as every Tuesday at 00:00 [UTC](/start/words#keeping-and-clearing), or the service is deleted |
| The reminder in a person's bell | `notifications` | Read ones go once 10 newer ones have come. See [The bell](/screens/notifications-bell) |

Their columns and rules are in [Checklists in the database](/database/checklists).

- For each job the database holds how far it has got, and a name and time for each of the three boxes. Taking a box back clears its name and time.
- **A service is deleted by itself once 14 full days have passed since its date**, by a job that runs each night at 03:00 UTC. Its ticks and lights go with it. This cannot be undone.
- Taking somebody off the rota deletes the ticks of that place on the rota.
- Deleting a line from a role's list deletes its ticks at every service.
- When a person's account is deleted, their own places on the rota go, with the ticks on them. What they checked or signed for other people stays, without their name.
- [Erase Data](/settings/erase-data) can delete ticks, rotas and services, and the lists themselves when the church's setup is included.
- There is nothing to export from this page.

## Settings that change this page

| Setting | Where | What it changes | Starts at |
|---|---|---|---|
| **After-the-service checklist opens** | [Page by Page](/settings/page-by-page) › Checklists | How long before the end that part opens, from 0 to 120 minutes | 20 minutes |
| **After-the-service checklist stays open for** | Page by Page › Checklists | How long after the end that part closes, from 0 to 360 minutes (6 hours) | 120 minutes |
| **Days ahead** | Page by Page › Services | How far ahead services are listed, from 1 to 60 days | 7 days |
| **Editing stays open for** | Page by Page › Services | How long after its end a service can still be corrected, from 0 to 1,440 minutes (24 hours). When the boxes on this page close is given above | 60 minutes |
| **Services are kept for** | Page by Page › Services | When a service and its ticks are deleted, from 7 to 365 days after its date | 14 days |
| **Upcoming services start open** | Page by Page › Services | Whether that section starts unfolded | Off |
| **Finished services start open** | Page by Page › Services | Whether that section starts unfolded | Off |
| `page.checklists`, `day.verify`, `day.check_all`, `day.ready`, `day.nudge` | [Access & Privileges](/settings/access-and-privileges) | Who may do what | See the tables above |
| Whether Overwatch has the page | [Overwatch](/settings/overwatch) | Opens or closes it for Overwatch | On |
| The page's name and place in the menu | [Menu](/settings/menu) | The title and the menu entry | **Checklists** |
| **Team that signs checklists off** | [Teams](/screens/teams) | Which team gives the final signature. Until one is chosen, only Admins and the people named can | None chosen |
| Call times | [Team Rota](/screens/team-rota) | When each team's list opens | 07:00 |

The settings under "Services" are shared by every page that lists services.

## When something goes wrong

| What you see | Why |
|---|---|
| **Only the person holding this role can mark it complete** | You tried to tick **Done** on a role that is not yours |
| **Only the person holding this role, or whoever may verify for their team, can undo this** | You tried to take back somebody else's tick |
| **Only whoever may verify for this team can verify this item** | You do not hold `day.verify` for the team |
| **Only whoever may verify for this team can undo the verification** | The same, taking a check back |
| **Only Service Flow, or somebody named for this part of the checklist, can give final sign-off** | You are not on the sign-off team, or were named for a different part |
| **Only Service Flow, or somebody named who may undo it, can undo the final sign-off** | You were named without the right to undo |
| A message beginning **Undo the later stage first** | Somebody else moved the job on while you were looking at it. The page then shows where it stands now |
| **Nudging every team at once is not open to you.** or **Nudging that team is not open to you.** | You do not hold `day.nudge` there |
| **That service has finished — its checklists are closed.** | It is too late to remind anybody |
| A message beginning **Reminders about a checklist can be sent from the call time** | It is too early to remind anybody |
| **Only the team's Coordinator, its Head or an Admin can say whether it is ready.** | You do not hold `day.ready` for the team |
| **That service has finished — its lights are a record now.** | It is too late to turn a light |
| A message beginning **A team can say it is ready from its call time** | It is too early to turn a light |
| **Could not update that item.** | A tick was not saved, for a reason the app cannot explain |
| **Checking a whole list at once is not open to you.** | You do not hold `day.check_all` for the team |
| **That role is not on the rota any more.** | The person was taken off the rota before **Check all** was pressed |
| **Could not tick them all.** | **Check all** did not go through |
| **Could not change that team's light.** | The switch did not go through |
| **That reminder didn't send.** | The reminder did not go through |
| **You don't have permission to do that.** | The database refused a right you do not have |
| **No signal. This is waiting, and saves when the signal is back. Keep the app open.** | The device is offline. The tick stays on the screen and is sent when the signal is back, as long as the app stays open. The other boxes wait until then |
| **The signal is back, and what was waiting is saved.** | It went through |
| **The signal is back, but a change that was waiting did not save. Check it and try again.** | The signal came back and the change was refused, for example because the part had closed |
| **Could not reach the server. Check your connection and try again.** | The connection dropped on the way. The tick goes back and has to be pressed again |
| **The server took too long to respond. Check your connection and try again.** | A slow connection |

Admins and the Owner may also see the database's own words under a message.

If two people tick the same job at the same moment, the database keeps one row for it, and both screens end up showing the same thing.

## Where it lives in the code

- `frontend/src/pages/ChecklistsIndexPage.tsx`
- `frontend/src/components/ChecklistStageBoxes.tsx`
- `frontend/src/components/ChecklistStatus.tsx`
- `frontend/src/components/TeamReadinessPanel.tsx`
- `frontend/src/components/ReadyLight.tsx`
- `frontend/src/components/NudgeButton.tsx`
- `frontend/src/components/ServiceSections.tsx`
- `frontend/src/components/FinishedServices.tsx`
- `frontend/src/components/FloatingServiceTitle.tsx`
- `frontend/src/components/FinalApproversCard.tsx`
- `frontend/src/components/Lifespan.tsx`
- `frontend/src/lib/checklistWindow.ts`
- `frontend/src/lib/checklistPhase.ts`
- `frontend/src/lib/checklistParts.ts`
- `frontend/src/lib/finalApprovers.ts`
- `frontend/src/lib/useMyFinalApproval.ts`
- `frontend/src/lib/readiness.ts`
- `frontend/src/lib/teamReadiness.ts`
- `frontend/src/lib/useFinishedServices.ts`
- `frontend/src/lib/rotaWindow.ts`
- `frontend/src/lib/serviceSections.ts`
- `frontend/src/lib/serviceLinks.ts`
- `frontend/src/lib/heldSaves.ts`
- `frontend/src/lib/pageOpening.ts`
- `supabase/migrations/0260_a_checklist_for_during_the_service.sql`
- `supabase/migrations/0410_people_named_to_give_the_final_approval.sql`
