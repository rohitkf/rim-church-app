---
title: Countdown
description: The service's clock, large enough to read from the stage, with the time until the next service under it.
sidebar: {order: 6}
---

The Countdown shows how long is left in what is happening now, as one very large number. It is for whoever keeps time in a service, and for a speaker who needs to see it from the platform. Under it is a second number: how long until the next service starts. Its address is `/countdown`, and it is in the menu under its own name, **Countdown**, outside the headings.

The page is only for looking at. Nothing can be changed on it. The numbers come from the [running order](/screens/running-order), and they move when the running order is changed.

## Who can open it

One right decides: `countdown.view`, called **See the Countdown** in Access & Privileges.

| Person | Out of the box | Why |
|---|---|---|
| Owner | Yes | Always |
| Admin | Yes | The Admin cell starts at Yes. The Owner can turn it off |
| Overwatch | No | Its cell starts at No. The switches in Settings › Overwatch do not open this page |
| Pastor | No | Its cell starts at No |
| Team Head | Yes | Its cell starts at Yes |
| Assisting Head | Yes | Its cell starts at Yes |
| Team Coordinator | Yes, as a Team Member | The coordinator cell itself starts at No, but a coordinator who is on a team has the Team Member's Yes |
| Team Member | Yes | Its cell starts at Yes |
| Church Member | No | Its cell starts at No |
| Signed out | No | The page needs a sign-in |

- Somebody who is two things has the answer of both. A Pastor who is also on a team can open the page.
- The church can change every cell except the Owner's, and can give the page to one team, to a team's Heads only, or to one person by name. It can also refuse it to one person by name. See [the grid](/access/the-grid).
- The services and running orders it shows are shared with other pages, so everybody signed in can read them there.
- Somebody who may not open it does not see it in the menu. If they type the address, they are taken to the Dashboard.

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| See the clock and the next service | Yes | Yes | No | No | Yes | Yes | Yes, as a Team Member | Yes | No | `countdown.view` |
| Follow **Running order** to the service | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | `page.service_planner` |
| Change anything on this page | No | No | No | No | No | No | No | No | No | There is nothing to change |

The second row says who may open the running order the link leads to. The link itself is on this page, so only people who can open the Countdown meet it. If the church has closed the Service Planner to somebody, the link takes them to the Dashboard.

The buttons that move this clock are on the running order: **Session started**, **Not started**, **Add time**, **Skip this session**, **Not ended** and **End service**. Who may press each is on [Running order](/screens/running-order).

## What is on the page

### The top

| What you see | What it does | When it shows |
|---|---|---|
| **Countdown** | The page's name. If the church has renamed the page in Settings › Menu, the new name | Always |
| **Live now**, with a live dot | Says that a service is running | Only while at least one session clock is running |
| "The running order’s clock, as the Service Planner keeps it. Past zero it counts on, so you can see how far over it is running. Under it, how long until the next service starts." | Explains the page | Always |

### The session clock

There is one card for each service that is on. If two services are on at once, there are two cards, the one that started first on top. A service that is past its planned end counts as on until **End service** is pressed, so a morning service nobody has ended stays on the page, in red, above the evening one.

| What you see | What it means | When it shows |
|---|---|---|
| The service's name | Which service this card is for | Always |
| **Running order** | A link to that service's running order | Always |
| **Now:** and a session's name | The session that is on | While a session is on, or is being kept on past its time |
| **Between sessions** | The planned gap between two sessions | When one has ended and the next is not due yet |
| **Waiting to start** | The first session has been marked **Not started** | While that mark is on and no session is running |
| The big number, such as `4:05` or `1:02:09` | Minutes and seconds left, with hours in front when there is an hour or more | Always |
| The big number with a minus, such as `−2:17` | How far past the time it is | Once the time has passed |
| **73 minutes remaining**, **2 minutes over**, **Under a minute remaining**, **Under a minute over** | The same time as one number of minutes, for holding up on a card | Always |
| **Until** and the next session's name, with a clock time | What the number is counting to, and when that is due | Counting down to a session |
| **Until the end of the service**, with a clock time | The same, for the last session | Counting down to the end |
| "Over — (session) was due", with a clock time | The next session should have begun by now | Past zero, with a session still to come |
| **Over the planned end**, with a clock time | The service has passed its planned end | Past zero, in the last session |
| "Counting on through (sessions): (names) takes both." | Several sessions in a row are taken by the same people, so their time is counted as one. It says **take** for more than one person, and **all 3**, **all 4** and so on for more than two sessions | Only when sessions are joined, as explained [below](#sessions-taken-by-the-same-people) |
| "(session) has not started yet.", in red | Somebody has marked the next session **Not started** | While that mark is on |
| "The service has not ended yet — (session) is still running.", in red | Somebody has pressed **Not ended** | Past the planned end, while that mark is on |
| **Coming to the end.** | The amber stage in words | While the number is amber |
| **Time is nearly up.** | The red stage in words | While the number is red and not yet past zero |

Names in the "Counting on through" line have a small sign beside them: a green dot for somebody using the app now, a grey ring for somebody who is not. It is left out when the phone cannot tell.

#### What the colours mean

| Number | When |
|---|---|
| Green | Plenty of time left |
| Amber | The last quarter of the time, or the last 5 minutes, whichever is shorter |
| Red | The last tenth of the time, or the last 1 minute, whichever is shorter |
| Red, on a red card, fading in and out about once a second | Past zero |

Three examples:

| Session length | Turns amber with | Turns red with |
|---|---|---|
| 4 minutes | 1:00 left | 0:24 left |
| 20 minutes | 5:00 left | 1:00 left |
| 45 minutes | 5:00 left | 1:00 left |

Between two sessions there is no length to take a share of, so it is always 5 minutes and 1 minute. The colour is never the only sign: the words under the number say the same. On a phone or computer set to show less motion, the number past zero stays steady instead of fading.

#### The size of the number

The number is as large as the screen allows and never wider than its card. It gets one step smaller when an hour is in front of it, and does not change size between `9:59` and `10:00`.

#### When nothing is on

The card says **No service running** and shows a blank clock, `--:--:--`.

### The next service

| What you see | What it means | When it shows |
|---|---|---|
| **Service** | The heading of the card when no service is on | Before a service |
| **Next service** | The heading of the card when one is on | During a service |
| **Running order** | A link to that service's running order | When there is a service to count to |
| The service's name and **starts in** | Which service it is | When there is a service to count to |
| A blue number, such as `42:10`, `1:12:55` or `6d 14:22:31` | The time until its first session. From a day off, whole days come first | When there is a service to count to |
| **Starts**, a day and a clock time | When it starts. No day is said for today. Then it is **tomorrow**, then a weekday such as **Sunday** within the next week, then a date | When there is a service to count to |
| **Nothing is planned after this one yet.** | There is no later service with a running order | During a service |
| **No service with a running order is planned yet.** | There is nothing ahead to count to | With no service on |

This number is always blue. It has no red stage, because nothing is running late there.

### Loading and failing

| What you see | When |
|---|---|
| Three grey bars | While the services and running orders are being read |
| A red strip with what went wrong, **Try again** and **Dashboard** | When they could not be read. **Try again** reads them again and says **Trying…** meanwhile |

The page has no dialogs, filters, search or saved choices, and nothing on it is remembered between visits. It has no keyboard keys of its own.

For somebody using a screen reader, each number is a timer with a full sentence, such as "4:05 until Worship" or "Running 2:17 over". It is not read aloud every second.

## How it works

### What the clock counts to

The page reads the time from the phone or computer it is open on, once a second, and compares it with the times in the running order. A screen whose own clock is wrong shows the wrong time left.

```mermaid
flowchart TD
  A["Read the running order"] --> B{"Has End service been pressed?"}
  B -->|"Yes"| C["Blank clock"]
  B -->|"No"| D{"Has the first session's time come?"}
  D -->|"No"| C
  D -->|"Yes"| E{"Is a session on?"}
  E -->|"Yes, and another follows"| F["Count to the next session's start"]
  E -->|"Yes, and it is the last"| G["Count to the planned end"]
  E -->|"No, it is a gap"| H["Between sessions, or Waiting to start: count to the next start"]
  E -->|"No, the plan has run out"| I["Count past the planned end, with a minus"]
```

- A skipped session is passed over. The clock counts to the session after it.
- A session lasts for its planned minutes plus any minutes added.
- A session that is started early ends the one before it at that moment.
- A service with no running order has no times, so it is never shown.

### What moves it

| On the running order | What the Countdown does |
|---|---|
| **Add time** | The number goes up by the added minutes, because everything after moves down |
| **Session started** | The clock moves to that session and counts to the one after |
| **Not started** on the next session | The session before it stays on. Once its time is up the number goes past zero, and the page says that the next one has not started |
| **Not ended** | The last session stays on, and the page says that the service has not ended |
| **Skip this session** | The clock counts to the session after it |
| **End service** | That service's card goes. With no other service on, the clock is blank |
| **Reopen service** | The card comes back, counting as before |
| **Clear “Not started”**, **Clear “Not ended”** or **Put it back** (on a skipped session) | The mark is taken off, and the clock follows the times in the running order again |

The page hears that the running order has changed as soon as it is saved, and reads it again. Nobody has to refresh.

### After the planned end

The number does not stop at zero and does not wait for somebody to press **Not ended**. It goes on counting, with a minus, until one of two things happens:

1. Somebody presses **End service** on the running order.
2. The date changes. The page reads only today's services and later ones, so a service still on at midnight leaves the page.

### Sessions taken by the same people

When the same people take several sessions one after another, the page counts them as one stretch. A speaker with two sessions in a row sees the time they have for both.

- The people must be exactly the same. One more person on the second session, and the sessions are not joined.
- The order the names are in does not matter. Neither do substitutes or translators, because they are not the ones taking it.
- Two sessions with nobody on them are not joined.
- Skipped sessions between them are ignored.
- The colours go by the whole stretch, counted from the first of the joined sessions.

This happens only on the Countdown. The running order and the Dashboard keep a clock for each session.

### Minutes in words

Counting down, minutes are rounded up: `72:55` is **73 minutes remaining**. Past zero they are rounded down: `−2:17` is **2 minutes over**. Within the last minute either way it says **Under a minute**.

A plus is used for time over on the running order and the Dashboard. Only this page uses a minus.

### Which service is next

The page reads up to 30 services, from today on, and picks the earliest that has not begun. It passes over a service with no running order, and one whose end has been called. At the moment a service starts, the lower card moves on to the one after it.

```mermaid
stateDiagram-v2
  state "Before the service" as Before
  state "During the service" as During
  state "Past its planned end" as Over
  state "Ended" as Ended
  [*] --> Before
  Before --> During: First session's start time
  During --> Over: Planned end passes
  During --> Ended: End service pressed
  Over --> Ended: End service pressed
  Ended --> Before: Counting to the next one
```

## What it tells people

Nothing. The page sends no notification, no phone push and no email, and it makes no sound.

## What is kept, and for how long

The page saves nothing. It reads:

| Table | What it takes | Where it is described |
|---|---|---|
| `services` | The date, the name, when the end was called, whether it is marked not ended | [Services tables](/database/services) |
| `service_sessions` | Each session's name, start, length, added minutes, and whether it is skipped or not started | [Services tables](/database/services) |
| `service_session_assignees` | Who takes each session, to join sessions taken by the same people | [Services tables](/database/services) |

Services are deleted with their running orders some days after their date. See [How long things are kept](/data/how-long-things-are-kept). There is nothing on this page to undo or export.

## Settings that change this page

| Setting | Where | What it does |
|---|---|---|
| **See the Countdown** | Settings › [Access & Privileges](/settings/access-and-privileges) | Who can open the page |
| The page's name and place | Settings › [Menu](/settings/menu) | What it is called, and where it is in the menu |

No setting changes the colours or when they turn. Those times are fixed in the app.

## When something goes wrong

| What happens | What you see |
|---|---|
| The signal drops while the page is open | The clock goes on from the last running order it read. Changes made meanwhile are not on it until the signal is back |
| The page has been out of sight for more than a minute | It stops listening for changes. When it is looked at again it reads everything afresh |
| The services could not be read | A red strip in place of the clocks, such as "Could not reach the server. Check your connection and try again.", with **Try again** |
| The clock runs on long after everybody has gone home | Nobody pressed **End service**. Press it on the running order |
| The blank clock shows during a service | The service has no running order, its end has been called, or its first session is planned for later |
| The number differs from another screen | The two devices' own clocks differ |

## Where it lives in the code

- `frontend/src/pages/CountdownPage.tsx`
- `frontend/src/pages/CountdownPage.test.tsx`
- `frontend/src/lib/serviceClock.ts`
- `frontend/src/lib/combinedClock.ts`
- `frontend/src/lib/serviceStart.ts`
- `frontend/src/lib/serviceState.ts`
- `frontend/src/lib/serviceProgress.ts`
- `frontend/src/lib/sessionRunPlan.ts`
- `frontend/src/lib/sessionLength.ts`
- `frontend/src/lib/sessionAssignees.ts`
- `frontend/src/lib/useNow.ts`
- `frontend/src/lib/liveTables.ts`
- `frontend/src/lib/useLiveData.ts`
- `frontend/src/lib/pageOpening.ts`
- `frontend/src/components/Named.tsx`
- `frontend/src/components/QueryState.tsx`
