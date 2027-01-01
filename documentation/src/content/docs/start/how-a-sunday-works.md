---
title: How a Sunday works
description: The life of one service in the app, from the day it is made to the day it is deleted, with a link to every page it passes through.
sidebar:
  order: 1
---

Most of the app exists for one thing: getting a church ready for a service, and running it. This page follows one service from start to finish. It says who does what, on which page, and what the app does by itself.

A Sunday is only the example. A service can be on any day, and there can be more than one on the same day.

Where a time or a number is given, it is the one the app starts with, unless the page says otherwise. Most of them are settings.

## The whole story in one picture

```mermaid
flowchart TD
  A["The service is made in the Service Planner"] --> B["The team says who can serve"]
  A --> C["Songs, stage and running order are filled in"]
  B --> D["Heads put people on roles"]
  D --> E["Everybody sees their role and call time"]
  C --> E
  E --> F["The day: on my way, then clock in"]
  F --> G["Checklists are ticked, checked and signed"]
  G --> H["Teams turn their light green"]
  H --> I["The service runs, with the clock"]
  I --> J["End service"]
  J --> K["Debriefs and issues"]
  K --> L["Deleted once 14 days have passed"]
```

| When | What happens | Page |
|---|---|---|
| Up to 8 weeks before | The service is made, by hand or by a repeat | [Service Planner](/screens/service-planner) |
| From 3 weeks before | People are asked whether they can serve | [Availability](/screens/availability) |
| The weeks before | Songs, stage and sessions are planned | [Set Lists](/screens/set-lists), [Stage Layout](/screens/stage-layout), [Running order](/screens/running-order) |
| The week before | People are put on roles and call times are set | [Team Rota](/screens/team-rota) |
| The evening before | Answers close at 23:59 | [Availability](/screens/availability) |
| The morning | Heads are told at 08:00 how the answers stand. People say they are on the way, and clock in | [Dashboard](/screens/dashboard), [Arrivals](/screens/arrivals), [Clock In](/screens/clock-in) |
| From the call time | Checklists open | [Checklists](/screens/checklists) |
| During | The running order and the countdown keep time | [Running order](/screens/running-order), [Countdown](/screens/countdown) |
| Straight after | Teams write what went well and what did not | [Debriefs](/screens/debriefs), [Issues](/screens/issues) |
| Once 14 days have passed | The service is deleted, with everything on it | [How long things are kept](/data/how-long-things-are-kept) |

## 1. The service is made

A service starts in the [Service Planner](/screens/service-planner), which is reached from [Calendar](/screens/calendar). Whoever holds `svc.manage` makes it. Out of the box that is the Owner and Admins.

There are two ways:

- **One service.** A date, a name and usually a template.
- **A repeat.** The same service every so often, for whoever holds `svc.repeat`. The app makes each date in the next 8 weeks at once. Every night at 00:15 UTC it adds the dates that have newly come within those 8 weeks. UTC is the world's standard clock: the same as Britain's in winter, and one hour behind it in summer.

A [template](/screens/service-templates) is a list of sessions with their lengths, such as Welcome, Worship and Message. The service gets its own copy. Changing the service later does not change the template.

As the service is made, the app also does this by itself:

1. It works out when each session starts. Each one begins when the one before it ends.
2. It puts the people who hold a role permanently on this service's rota, unless they have said they cannot come.
3. It writes a line in the Dashboard's list of activity.

Nobody gets a notification at this point.

## 2. The content is planned

These can be done in any order, by different people, at the same time. What one person changes appears on the others' screens by itself.

| What | Who, out of the box | Page |
|---|---|---|
| Sessions, their order and length | The Owner and Admins | [Running order](/screens/running-order) |
| Who leads each session | The Owner and Admins, or the rota where a session follows a role | [Running order](/screens/running-order) |
| Songs, their keys and who leads them | The worship team, Admins and the Owner | [Set Lists](/screens/set-lists) |
| Where everybody stands | The Owner and Admins | [Stage Layout](/screens/stage-layout) |
| A guest preacher's visit | The Owner, Admins and Pastors | [Guest Pastors](/screens/guest-pastors) |

Somebody who is put on a session gets a notification that begins **You are leading**. For somebody filling in it begins **You are standing in for**, and for a translator **You are translating**. It names the session, the service, the day and the time. Nobody is told about a session they put themselves on. They also see it on their Dashboard.

Everybody signed in can read the running order and the set list. Only the people in the table change them.

## 3. People say whether they can serve

Three weeks before a service, it appears on [Availability](/screens/availability) for everybody on a team that serves. They press **Yes**, **Maybe** or **No**, once for each team they are on. They can add a short note, such as when they can get there.

```mermaid
flowchart TD
  A["The service appears, 21 days ahead"] --> B["Yes, Maybe or No"]
  B --> C{"Have answers closed?"}
  C -->|"No"| D["Change it freely"]
  D --> B
  C -->|"Yes"| E["Ask to change it, with a reason"]
  E --> F["A Head approves or rejects"]
```

**Answers close** at 23:59 the night before. The church can choose another time, or a number of hours before the first session. One service can have a closing time of its own.

**The reminder.** About 24 hours before answers close, the app reminds each core member who has not answered. It only sends during waking hours, 08:00 to 21:00. A Head can also send a reminder by hand at any time before the service is over.

**When answers close**, each team's Heads and Assisting Heads get one notification with the totals. If they close at night, it waits until 08:00.

Changing an answer to **No** takes the person off that team's rota for that service. If they had a role, the Heads are told at once. That is how somebody drops out. The steps are in [Swapping out](/start/journeys#swapping-out).

## 4. Heads put people on roles

On [Team Rota](/screens/team-rota) a Head opens the service, opens their team and presses **Assign role**. They choose a role and then a person. Only people who said **Yes** for this team at this service are in the list.

Things to know:

- **One role each.** A person holds one role at a service, across all teams. The exception is **Team Coordinator**, which can be held beside another role.
- **Borrowing from another team.** If the person already has a role with another team, the Head presses **Inform department head**. That team's Head can **Approve & release** or **Deny**, and may say why with a no.
- **Permanent people** are there already, with a small pin beside their role.
- **The Team Coordinator** looks after the team on the day. It lasts for this service only.

:::note
Being put on a role sends no notification. The person sees it on their [Dashboard](/screens/dashboard) and on the Team Rota. A role that leads a session is the exception: they are told that they are leading it.
:::

## 5. Call times

A **call time** is when a team is due in. It belongs to a team and a day. If there are two services on one day, the team is due once.

- If nobody sets one, it is **07:00**.
- A Head sets it for their own team. An Admin can set it for every team at once.
- When a call time is changed, the team is told.
- **Remind everyone** sends it again.
- On Saturday at 20:00 the app sends everybody on a serving team its call times for the next 7 days.

## 6. The morning

Everything here is on the [Dashboard](/screens/dashboard), so nobody has to look for it.

```mermaid
flowchart TD
  A["2 hours before the call time"] --> B["The card Who is here appears"]
  B --> C{"What do they say?"}
  C -->|"On my way"| D["The team sees when to expect them"]
  C -->|"Can’t make it"| E["The team sees it, and the Head is told"]
  D --> F["Clock in opens, 5 minutes before the call time"]
  F --> G{"Is their phone at church?"}
  G -->|"Yes"| H["Clocked in, marked Present"]
  G -->|"No, or not sure"| I["Ask to be clocked in"]
  I --> J["The Owner or an Admin answers"]
  J -->|"Approved"| H
```

1. **On my way.** Two hours before the first team is called, a card shows who is here. A person can say when they will arrive. Their team sees only the time, never where they are.
2. **Clock in.** The button opens 5 minutes before the call time. The phone is asked once where it is. If it is within 100 metres of the church, the person is in.
3. **Nothing said.** If the call time passes and somebody on the rota has neither clocked in nor said anything, the app asks them to tell their team when they will be there.
4. **Late.** Somebody who clocks in 30 minutes or more after the call time is marked late.

Anybody on a team can clock in on a day with a service, whether they are on the rota or not. Only the people on the rota are reminded and marked Present.

[Arrivals](/screens/arrivals) shows every team at once, for Admins, Pastors and Overwatch. [Clock In](/screens/clock-in) shows who came, when, and any requests waiting. Heads see their own team on the Dashboard card.

## 7. Getting ready: checklists and lights

Each role on the rota can have a [checklist](/screens/checklists), in three parts.

| Part | Opens | Closes |
|---|---|---|
| **Before the service** | At the team's call time | When the service ends |
| **During the service** | When the first session starts | When the service ends |
| **After the service** | 20 minutes before the end | 2 hours after the end |

Every job goes through three pairs of hands:

```mermaid
stateDiagram-v2
  state "Pending" as P
  state "Member Complete" as M
  state "Head Verified" as H
  state "Coordinator Verified" as C
  [*] --> P
  P --> M: The person on the role ticks Done
  M --> H: A Head or Team Coordinator checks it
  H --> C: The sign-off team signs it
```

The sign-off team is the one chosen on [Teams](/screens/teams). A few people can also be named there to sign beside them.

**Remind whoever hasn't finished** sends a reminder to everybody on the rota who still has a job to tick. It appears at each team's call time.

**Ready for service?** is a row of lights, one for each team on the rota. A Head or the Team Coordinator turns their team's light green, from the call time on. When every light is green, the words **Ready for service** appear in large green letters. The light is a person's word. It does not turn green because a checklist is finished.

## 8. During the service

The [running order](/screens/running-order) follows the clock by itself. When the planned time of a session comes, that session is on. Somebody steps in only when real life differs from the plan.

| Button | When it is used |
|---|---|
| **Session started** | A session began early or late. Everything after it moves to match |
| **Not started** | The next session should have begun and has not |
| **Add time** | A session needs more minutes |
| **Skip this session** | It is not going to happen |
| **Put it back** | It is going to happen after all |
| **Assign substitute** | Somebody else is taking the session |
| **Assign translator** | Somebody is translating it |
| **Add a session below** | Something new is going in |
| **Remove this session** | It is taken out of the service for good |
| **Not ended** | The plan is over and the service is still going |
| **End service** | It is over |

Out of the box the Owner and Admins press these. The church can give each one to a kind of person, to a team, or to somebody by name.

The [Countdown](/screens/countdown) shows the time left in large figures, for a screen at the back of the room. It follows the running order, so an added minute shows there at once.

[Issues](/screens/issues) can be raised from 1 hour before the first session until 2 hours after the end. Heads and Admins can raise one at any time. The team it is for is told straight away.

## 9. The end

A service is finished when somebody presses **End service**. If nobody does, it is finished when the last session's planned time is up. If a session is marked as not started, or the service as not ended, it is held open for up to 6 hours past the plan.

**A service that runs past midnight.** A service is listed by its date, and it stays on the Dashboard, the planner, the rota, availability and the checklists for as long as it is still going, whatever the clock says: a service dated 31 December that runs until two in the morning is still there at one. It leaves when it is finished, by the rule above. If it is running late, press **Not ended** in the planner, or it counts as over when its last session's time is up. A service with no running order has no end to wait for: it stays until four in the morning after its date. Its checklists stay open in the same way. Once it is over it is one of the finished services of the day it ended on: the [Dashboard](/screens/dashboard) keeps it under **Finished services** for the rest of that day, as it does a service that finished that morning.

```mermaid
flowchart TD
  A["End service, or the planned end"] --> B["The rota and the answers are fixed"]
  A --> C["Before and During checklists close"]
  A --> D["Debriefs open for 12 hours"]
  A --> E["Issues stay open for 2 hours"]
  A --> F["The running order can be corrected for a while"]
  C --> G["After the service closes, 2 hours later"]
  F --> H["Then the database refuses changes"]
```

Pressed by mistake? **Reopen service** brings it back.

The time for corrections starts at 60 minutes in a new church and is 720 minutes (12 hours) at present. It is **Editing stays open for** in [Settings › Page by Page](/settings/page-by-page).

## 10. Looking back

**Debriefs.** Each team has one [debrief](/screens/debriefs) for each service. Anybody on the team can add points for 12 hours after the end. A Head can write before, during and long after. Overwatch can write one of its own.

**Issues.** The team marks each one as resolved, not resolved or persistent. A resolved issue is deleted 14 days after it was marked.

**Finished services.** A service that is over moves to **Finished services** on each page. That list on the planner empties at 00:00 UTC on Tuesday. The service itself is still kept.

**The clear-out.** Once more than 14 days have passed since its date, the service is deleted, at 03:00 UTC. Its rota, answers, checklists, songs, stage, debriefs and issues go with it. Clock-ins are kept for 28 days. The [song library](/screens/songs) is not touched.

:::caution
Deleting a service does not wait for anybody to read its debrief. If something in it has to be kept, write it down elsewhere, or change **Services are kept for** in [Settings › Page by Page](/settings/page-by-page).
:::

## Who does what, in short

| Person | Before | On the day | After |
|---|---|---|---|
| Admin | Makes the service, plans sessions | Runs the clock, answers clock-in requests | Reads the debriefs |
| Team Head, Assisting Head | Fills the rota, sets the call time | Checks lists, turns the light green | Runs the debrief, marks issues |
| Team Coordinator | Nothing extra | Checks lists and turns the light green, for that team | Nothing extra |
| Team Member | Answers, plans songs if on the worship team | Clocks in, ticks their list | Adds to the debrief |
| Pastor | Comments on sessions | Sees Arrivals | Reads what their other roles allow |
| Overwatch | Reads every team | Sees Arrivals and Clock In | Writes Overwatch's own debrief, raises issues |
| Church Member | Reads the running order and set list | Nothing to do | Nothing to do |

The Owner may do all of it.

## What the app does by itself

| When | What |
|---|---|
| Every night, 00:15 UTC | Makes the next services of each repeat |
| About 24 hours before answers close | Reminds whoever has not answered |
| When answers close | Tells the Heads how many said what |
| Saturday, 20:00 | Sends the week's call times |
| 5 minutes before a call time | Reminds the people on the rota to clock in |
| Once the call time has come | Asks whoever is on the rota and has said nothing |
| Tuesday, 00:00 UTC | Empties the list of finished services |
| Every night, 03:00 UTC | Deletes services past their 14 days |

All of these are described in [Timed jobs](/database/timed-jobs), and the messages in [Notifications](/messages/notifications).

## Where it lives in the code

- `frontend/src/pages/ServicePlannerIndexPage.tsx` and `frontend/src/pages/ServicePlannerPage.tsx`
- `frontend/src/pages/AvailabilityPage.tsx`
- `frontend/src/pages/TeamRotaPage.tsx`
- `frontend/src/pages/SetListsPage.tsx`
- `frontend/src/pages/StageLayoutPage.tsx`
- `frontend/src/pages/ChecklistsIndexPage.tsx`
- `frontend/src/pages/DashboardPage.tsx`
- `frontend/src/pages/OnMyWayPage.tsx` and `frontend/src/pages/ClockInPage.tsx`
- `frontend/src/pages/CountdownPage.tsx`
- `frontend/src/pages/DebriefsPage.tsx` and `frontend/src/pages/IssuesPage.tsx`
- Tables: `services`, `service_sessions`, `rota_assignments`, `availability`, `checklists`, `clock_ins`, `service_debriefs`, `service_issues`
