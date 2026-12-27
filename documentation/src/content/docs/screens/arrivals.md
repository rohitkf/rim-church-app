---
title: Arrivals
description: Every team on a service day, person by person, as here, on the way, not coming or no word, and how people tell their team when they will arrive.
sidebar:
  order: 17
---

The Arrivals page shows every team due in today, name by name: who is here, who is on the way and about when, who cannot make it, and who has said nothing. It is for whoever runs the day. It shows only the times people gave, never where anybody is, and it shows today and no other day. The address is `/on-my-way`. In the menu it is **Arrivals**, in the group **Attendance**, just before [Clock In](/screens/clock-in).

People give those times on their [Dashboard](/screens/dashboard), on a card called **Who is here**. On that card everybody sees their own teams. This page is the same list for every team at once. Both are described here.

## Who can open it

| Person | Out of the box | How it is decided |
|---|---|---|
| Owner | Yes | Always |
| Admin | Yes | A cell in the grid that starts at Yes. The Owner can take it away |
| Overwatch | Yes | The page switch in [Settings › Overwatch](/settings/overwatch), which starts open |
| Pastor | Yes | A cell that starts at Yes and can be taken away |
| Team Head | No | A cell that can be given |
| Assisting Head | No | A cell that can be given |
| Team Coordinator | No | Fixed: the cell cannot be given |
| Team Member | No | A cell that can be given |
| Church Member | No | Fixed: the cell cannot be given |

- The right is `page.on_my_way`.
- The church can change it in [Settings › Access & Privileges](/settings/access-and-privileges). As a level, the page can be open to teams, to Team Heads and Assisting Heads, to Admins, or to the Owner alone. It can also be given to one team or one person by name, which works for somebody of any kind.
- The page sends anybody else back to the Dashboard.
- The database holds the list back as well. It hands over every team only to somebody who may open this page. Everybody else is given the teams they are on, lead, or are on the rota for today, and nothing about any other team.

## Who can do what

The page itself is for reading. The other rows are done on the Dashboard card.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Decided by |
|---|---|---|---|---|---|---|---|---|---|---|
| See every team's arrivals | Yes | Yes | Yes | Yes | No | No | No | No | No | `page.on_my_way`, and the Overwatch switch |
| See their own teams, on the Dashboard | Own team | Own team | Own team | Own team | Own team | Own team | Own team | Own team | No | Being on the team, leading it, or being on its rota today |
| Say **On my way** or **Can’t make it** | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | No | Being due in today, which is the same as being given the **Clock in** button |
| Change what they said | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | No | The same |
| Say it for somebody else | No | No | No | No | No | No | No | No | No | Nobody can |
| Switch the whole feature on or off | Yes | Yes | No | No | No | No | No | No | No | `settings.clockin`, or `settings.pages` in Page by Page |

"Own team" and "Own only" for an Owner, Admin, Overwatch or Pastor mean when they are themselves on a team or on today's rota.

## What is on the page

| What you see | What it does | When |
|---|---|---|
| **Arrivals**, and **Every team today: who is here, who is on the way and when, who can’t make it, and who has said nothing. Only the times people gave, never where they are.** | The heading | Always |
| **4 of 12 here · 3 on the way · 1 can’t make it · 4 no word** | The day added up. Somebody on two teams counts on both | A team is due in |
| **· the day’s services are over** | Added at the end of that line | After the last service has ended |
| Search box **Find somebody by name** | Narrows every team to the people who match. A team with nobody left disappears. Under it, **N people found**, or **Nobody matches “…”. Try fewer letters.** | There are at least two names |
| A card for each team | Two side by side on a wide screen, one on a phone. The team called earliest is first, then by name | A team is due in |
| **On my way is switched off.** and **It is switched on in Settings › Clock In.** | | The setting is off |
| **No team is due in today.** and **On a service day every team on the rota is here, with who is in, who is on the way and who has said nothing.** | | There is no service today, or nobody is on the rota |

There are no buttons on the page and nothing on it can be changed. It remembers nothing between visits. The page asks for the list again every 30 seconds, and when somebody comes back to it. "In 12 min" and the like are worked out again every 15 seconds.

### A team's card

At the top is the team's colour and name, with **called 07:30 · 4 of 6 here · 1 on the way**. If a team has no call time for the day, 07:00 is used.

Then the people. Those on the way come first, soonest first. Then those with no word, those who cannot make it, and last those who are here. Beside a name is a sign for whether they are using the app now, and **(you)** beside your own.

| Label | Colour | Words under the name | What it means |
|---|---|---|---|
| **Here** | Green | | They have clocked in, or have asked to be clocked in and are waiting for an answer |
| **About 07:45** | Blue | **in 12 min**, **in 1 hr 5 min**, or **any minute** within two minutes of the time | They said they are on the way |
| **Said 07:45** | Orange | **not in yet** | More than two minutes have passed since the time they gave, and they are not in |
| **Can’t make it** | Red | | They said so |
| **No word** | Orange | | Their team's call time has come and they have said nothing |
| **Not due yet** | Grey | | The call time has not come, so nobody owes a word |

The time somebody arrived is not shown. That is on [Clock In](/screens/clock-in), which fewer people can open.

### Who is listed

- Everybody the [Team Rota](/screens/team-rota) put on that team today.
- Everybody who said Yes on [Availability](/screens/availability) for it, if the setting **People who said Yes clock in too** is on.
- Anybody else on the team who has clocked in, or said something, today.

A team with nobody on the rota today is not on the page.

### Loading and failing

Three grey bars are shown while the list loads. If it cannot be loaded there is a message with **Try again** and **Dashboard**.

### The Who is here card on the Dashboard

The card appears two hours before the first of somebody's teams is called, and goes when the day's services are over. On each visit it starts folded, as a small tile, and opens by itself in two cases: clocking in is open and they are not in, or they are due in and have said nothing. Folded, it says one of these:

- **Clock in is open · 4 of 12 in**
- **4 of 12 in · tell your team when you’ll be there**
- **Clocked in at 07:38**
- **4 of 12 in so far**

| What you see | What it does | When |
|---|---|---|
| The icon, or **Show less** at the foot | Folds the card again | It is open |
| **Who is here**, and **4 of 12 in so far** | The heading, and how many of their teams are in | It is open |
| **Every team** | Goes to the Arrivals page | They may open it |
| **On my way**, with **Tell your team**, beside **Clock in**. **Can’t make it** is under the two | **On my way** opens the question below. **Can’t make it** asks first, further below | Before the call time, clocking in is open, nothing said yet |
| **Not there yet? Tell your team when you will be.** with **On my way** and **Can’t make it** | The same | Clocking in is not open yet, nothing said |
| **Running late? Tell your team.** with the same two buttons, under a big **Clock in** | The same | The call time has come and nothing has been said |
| **You told your team: about 07:45.** or **You told your team you can’t make it.** with **Change** | Opens the question again | Something has been said |
| The teams | The same cards as on the Arrivals page, their own teams only. Under their own name, once in: **Clocked in at 07:38**, ending **· added by an Admin** or **· by request** when it was one of those | Always |

#### How long will you be?

| Field or button | Kind | Needed | Notes |
|---|---|---|---|
| **5**, **10**, **15**, **20**, **30**, **45** or **60 min** | Choose one | Yes | A time worked out from the phone is added to the row if it is not one of these |
| **Work it out from where I am** | Button | No | Reads the phone once, waiting up to 12 seconds, and chooses a time, which can be changed. Reads **Finding you…** meanwhile. Beside it: **Your phone is read once. Only the time is sent, never where you are.** |
| **Your team will see: about 07:45.** | Words | | Once a time is chosen |
| **Tell my team** | Button | | Sends it. It cannot be pressed until a time is chosen |
| **Can’t make it** | Button | | Asks first, below. Not there for somebody who has already said it |
| **Cancel** | Button | | Nothing is sent |

After **Work it out from where I am** the card says one of these:

- a line such as **About 5.2 km away: roughly 20 minutes. Change it if you know better.**
- **You are at church already. Press Clock in.**
- **The church has not saved where it is yet, so choose a time.**
- **Location is blocked for this app, so choose a time.**
- **Your phone could not say where it is, so choose a time.**

#### Can't make it

It asks first: **Tell your team you can’t make it?** **Your team sees it beside your name, and its Head is told straight away. You can change it if you can come after all.** The buttons are **Tell them** and **Not now**.

## How it works

### The stages of one person's day

```mermaid
stateDiagram-v2
  state "Not due yet" as wait
  state "No word" as none
  state "About a time" as coming
  state "Can't make it" as cant
  state "Here" as here
  [*] --> wait
  wait --> none: Call time comes
  wait --> coming: On my way
  wait --> cant: Can't make it
  none --> coming: On my way
  none --> cant: Can't make it
  coming --> cant: Changes it
  cant --> coming: Changes it
  wait --> here: Clocks in
  none --> here: Clocks in
  coming --> here: Clocks in
  cant --> here: Clocks in
```

Clocking in always wins: whatever somebody said before, they are **Here** once they are in. If their clock-in is removed on the Clock In page, what they said shows again.

### The rules

1. Only somebody due in today can say anything: on the rota today, or on a team on a day with a service.
2. A time can be up to four hours ahead (240 minutes). It is kept to the minute.
3. Nothing can be said once the day's last service has ended, or after clocking in.
4. Saying something new replaces what was said before.
5. A request to be clocked in counts as **Here** while it waits. If it is declined, the person goes back to what they had said.

### How the time is worked out

The estimate is a rough one, made on the phone from the straight-line distance to church. The database gives the phone that distance, rounded to 10 metres, or to 100 metres from one kilometre away. Traffic, trains and roads are not known to it.

| Distance | How it is worked out |
|---|---|
| Under 600 m | A walk at about 5 km an hour, with three tenths added because streets are not straight. At least 5 minutes |
| 600 m or more | A drive, with two fifths added for the road, slow over a short way (from about 18 km an hour) and quicker over a long one (up to 60), and 4 minutes to park and walk in |

It is rounded up to the next five minutes, so it errs on the late side.

### The size of the Clock in button

Inside the card, **Clock in** is as big as **On my way** until something is said. It is small after somebody says they are on the way or cannot make it. It is big at the call time, or five minutes before the time they gave if that is sooner. After **Can’t make it** it stays small.

## What it tells people

These are notifications in the [bell](/screens/notifications-bell), and pushes to the phones of people who turned them on. No emails are sent.

| To whom | When | Words |
|---|---|---|
| Somebody on the rota (or who said Yes, if **People who said Yes clock in too** is on) who is not in, has said nothing, and has no request to be clocked in waiting or approved | Once a day, at their earliest call time (checked every minute, for 20 minutes). Only while the church's place is saved and this feature is on | **You were called for 07:30 and have not clocked in. Tell your team when you will be there.** |
| The Team Head and Assisting Heads of the teams the person is on the rota for (or of the teams they are on, if they are on no rota) | They say they cannot make it | The name, then **cannot make it today (Media, Welcome).** |
| The same people | They say they are coming after having said they could not | The name, then **is coming after all, about 08:10 (Media, Welcome).** |

- The names of teams are left out when the person is on no rota today.
- Team Heads are told at most three times a day about the same person, and never about themselves.
- An ordinary **On my way** sends no notification. The team reads it on the card.
- Pressing any of them opens the Dashboard.

## What is kept, and for how long

| Kept | Where | How long |
|---|---|---|
| What each person said, the time they gave, whether the phone worked it out or they chose it, and when they said it | `on_my_way` | Until the night after. A job at 02:40 [UTC](/start/words#keeping-and-clearing) deletes every day before today |

- Where somebody was is never kept, and never given to their team. **Work it out from where I am** asks the database once how far that position is from church. The database answers with a rounded distance and keeps nothing. What is then sent to the team, and kept, is the time.
- Each person can read only their own row directly. Teams read each other through the list described above.
- There is no history and no export on the page. A person's own copy of their data has **What you told your team about arriving today**. See [exports](/data/exports).
- Whether somebody is here comes from the clock-ins, which are kept longer. See [Clock In](/screens/clock-in#what-is-kept-and-for-how-long).

The page also reads the rota, call times, services, teams and people. Tables: [clock-in](/database/clockin), [rota](/database/rota) and [teams](/database/teams). Jobs: [timed jobs](/database/timed-jobs).

## Settings that change this page

| Setting | Out of the box | Where | What it does |
|---|---|---|---|
| **On my way** | On | [Settings › Clock In](/settings/clock-in), and [Page by Page](/settings/page-by-page) | Off, the Dashboard card is not shown, nobody is asked at their call time, and this page says it is switched off. **Clock in** still works |
| **People who said Yes clock in too** | Off | The same two places | Whether a Yes on Availability with no rota role is listed |
| Call times | 07:00 where none is set | The [Team Rota](/screens/team-rota) | The order of the teams, and when **Not due yet** becomes **No word** |
| Where the church is | Not set | The top of [Clock In](/screens/clock-in#where-the-church-is) | Without it, nobody is asked at their call time and the time cannot be worked out from the phone |
| Who may open the page | Owner, Admins, Pastors and Overwatch | [Access & Privileges](/settings/access-and-privileges) and [Settings › Overwatch](/settings/overwatch) | |
| Time zone | | [Settings › General](/settings/general) | What "today" means, and every time shown |

## When something goes wrong

| What it says | Why |
|---|---|
| **Could not tell your team. Try again.** | Usually no internet. What was chosen stays on the card |
| **The church has switched this off.** | The setting was turned off while the card was open |
| **You are not due in today.** | They were taken off the rota and are on no team, or there is no service |
| **Today's services are over.** | The last service has ended |
| **You have already clocked in.** | They are in, perhaps from another phone |
| **Choose how many minutes away you are, up to four hours.** | The number was missing or too large |
| Somebody is missing | They are not on the rota, and have neither clocked in nor said anything |
| Somebody is in the building and shows **No word** | They have not pressed **Clock in**. The Owner or an Admin can add them on the Clock In page |

## Where it lives in the code

- `frontend/src/pages/OnMyWayPage.tsx`
- `frontend/src/components/OnMyWayCard.tsx`
- `frontend/src/components/DashboardFold.tsx`
- `frontend/src/components/ClockInPanel.tsx`
- `frontend/src/lib/onMyWay.ts`
- `frontend/src/lib/onMyWayEstimate.ts`
- `frontend/src/lib/pageAccess.ts`
- `frontend/src/lib/pageOpening.ts`
- `supabase/functions/push-notify/index.ts`
- `supabase/migrations/0337_on_my_way.sql`
- `supabase/migrations/0338_the_on_my_way_page.sql`
