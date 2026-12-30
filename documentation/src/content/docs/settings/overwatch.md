---
title: Overwatch settings
description: The Settings room that decides which pages Overwatch sees and which five things it may do as itself.
sidebar:
  order: 7
---

Overwatch is somebody who looks after the church's teams without being in charge of one. They see every team's work and change almost nothing. This room decides which pages they see and which of five small things they may do. Its address is `/settings/overwatch`. In the [Settings hall](/settings/hall) it is **Overwatch**, with the words **Which pages Overwatch sees, and what it may post or raise.**

The choices are for everybody who is Overwatch, together. There is no choice here for one person. Somebody is made Overwatch on the [Volunteers](/screens/volunteers) page, by a person with the right `people.roles`.

## Who can open it

| Person | Out of the box |
|---|---|
| Owner | Yes, always |
| Admin | Yes. The Owner can take it away |
| Overwatch | No, can be given |
| Pastor | No, can be given |
| Team Head | No, can be given |
| Assisting Head | No, can be given |
| Team Coordinator | No, can be given |
| Team Member | No, can be given |
| Church Member | No, can be given |

The room opens to somebody who holds either of two rights. They do not show the same things.

| Right | What it is | What it shows here |
|---|---|---|
| `settings.overwatch` | Choose which pages Overwatch sees | Both parts of the room |
| `app.permissions` | Change who may do what in the app | Only **What it may do** |

Both can be changed in [Access & Privileges](/settings/access-and-privileges). Somebody with neither who follows a link here is taken to the Settings hall. The database checks the right again when the room is saved.

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Choose which pages Overwatch opens | Yes | Yes | No | No | No | No | No | No | No | `settings.overwatch` |
| Switch the five things on or off | Yes | Yes | No | No | No | No | No | No | No | `settings.overwatch` or `app.permissions` |

This is how it stands out of the box. A person who is Overwatch cannot change what Overwatch sees unless they are also an Admin or have been given the right.

## What is on the page

At the top is a paragraph that says what Overwatch is, where somebody is made one, and that contact details, visas, DBS and families are not Overwatch's. Each of those is a right of its own in Access & Privileges.

### Pages it can open

The line under the heading is **Turn a page off and Overwatch no longer sees it in the menu or opens it.** Every page in the menu is listed once, apart from the Dashboard, which is always open. A page is shown in one of three ways.

| What you see | What it means |
|---|---|
| A switch | The page is open or closed to Overwatch by this choice |
| **Open**, with **Open to everyone signed in, so always open to Overwatch.** | There is nothing to choose. If the page is later closed to Church Members in Access & Privileges, its switch comes back |
| **Opens by its own right, in Access & Privileges.** | The page opens to whoever holds one of its rights, Overwatch like anybody else |

Out of the box:

| Page | Shown as | Starts |
|---|---|---|
| [Availability](/screens/availability) | Switch | On |
| [Team Rota](/screens/team-rota) | Switch | On |
| [Checklists](/screens/checklists) | Switch | On |
| [Teams](/screens/teams) | Switch | On |
| [Inventory](/screens/inventory) | Switch | On |
| [Issues](/screens/issues) | Switch | On |
| [Debriefs](/screens/debriefs) | Switch | On |
| [Messages](/screens/messages) | Switch | On |
| [Team Chat](/screens/team-chat) | Switch | On |
| [Purchase Requests](/screens/purchase-requests) | Switch | On |
| [Arrivals](/screens/arrivals) | Switch | On |
| [Clock In](/screens/clock-in) | Switch | On |
| [Volunteers](/screens/volunteers) | Switch | Off |
| [Calendar](/screens/calendar), [Service Planner](/screens/service-planner), [Set Lists](/screens/set-lists), [Songs](/screens/songs), [Stage Layout](/screens/stage-layout), [Church Updates](/screens/church-updates), [Polls](/screens/polls), [Prayer Requests](/screens/prayer-requests), [Giving](/screens/giving) | **Open** | Open to everyone signed in |
| [Countdown](/screens/countdown), [Feedback](/screens/feedback), [Expense Claims](/screens/expense-claims), [Giving Records](/screens/giving-records), [Church Card Tracker](/screens/church-card), [Families](/screens/families), [DBS Checks](/screens/dbs-checks), [Guest Pastors](/screens/guest-pastors), [Registrations](/screens/registrations), [Reception](/screens/reception), [Staff Rota](/screens/staff-rota), [Newcomers](/screens/newcomers) | By its own right | Closed |
| [Call Requests](/screens/call-requests), [Pastor's Diary](/screens/pastors-diary), [Church Feedback](/screens/church-feedback) | By its own right | Open, because everybody signed in may ask for a call, ask for time in the diary, or send church feedback |

A page renamed in [Menu](/settings/menu) is listed under its new name.

### What it may do

The line under the heading is **Everything else stays read-only. Each needs its page open as well.** There are five switches, all on out of the box. Each has a sentence under it, and **How this works** unfolds a longer explanation, with the page it is about and what it starts as.

| Switch | In short | Page it needs | Right | What it does not include |
|---|---|---|---|---|
| **Overwatch may post on the message board** | **As themselves, never as a team.** | Messages | `msg.board_post` | Removing or changing anybody else's post |
| **Overwatch may post in team chats** | **In any team’s chat, which it can already read.** | Team Chat | `msg.chat` | Removing or changing anybody else's post |
| **Overwatch may ask polls** | **And change or remove its own. It reads every poll either way.** | Polls | `msg.polls` | Changing somebody else's poll |
| **Overwatch may raise issues** | **Filed as raised by Overwatch, in a group of their own.** | Issues | `issue.as_overwatch` | Marking an issue resolved, which stays with the team |
| **Overwatch may write its own debrief** | **One Overwatch write-up per service, beside every team’s.** | Debriefs | `debrief.as_overwatch` | Writing in a team's debrief |

Under the switches a link leads to Access & Privileges, where the same five are Overwatch's column.

### Save

One **Save** button covers both parts. Nothing changes until it is pressed, and until then the room says **Not saved yet — nothing changes for anybody until you press Save.** One of the five that has been changed has an orange dot. While it works the button says **Saving…**, and afterwards the room says **Saved.** There is no button here to go back to the starting choices.

## How it works

### What Overwatch can see

Overwatch reads every team as if it were on all of them, on the pages left open here: rotas and requests to release somebody, availability and the history of answers, checklists, rosters, chats, polls, issues, debriefs, inventory, purchase requests, arrivals and clock-ins.

It does not get from this, whatever the switches say:

- email addresses, phone numbers and dates of birth
- visa and DBS details
- families
- private prayer requests, or who wrote an anonymous one
- expense claims, giving records and registrations

Each of those is a right with its own cell for Overwatch in Access & Privileges, and each starts at No.

### How a page opens to Overwatch

```mermaid
flowchart TD
  A["Somebody who is Overwatch opens a page"] --> B{"Is the page open to everyone signed in?"}
  B -- "Yes" --> Y["It opens"]
  B -- "No" --> C{"Does the page have a switch in this room?"}
  C -- "Yes, on" --> Y
  C -- "Yes, off" --> D{"Do they hold it some other way, by a team, a role or a grant?"}
  C -- "No, it has its own right" --> D
  D -- "Yes" --> Y
  D -- "No" --> N["It does not open, and is not in their menu"]
```

A person can be Overwatch and something else too. Somebody who is Overwatch and also on the Media team keeps everything a Team Member has. Turning a page off here takes away only what being Overwatch gave.

### How one of the five is decided

Two things must both be true: its switch is on, and its page is open to Overwatch. Turning **Team Chat** off under **Pages it can open** therefore also stops posting there, though the switch for posting still shows as on.

Issues and debriefs keep their own times as well. Overwatch can raise an issue, or write its debrief, only while the window for that service is open, as everybody else can. A post on the message board is always from the person, never from a team.

### Saving

The five switches are saved first and the pages after them. If the first is refused, the pages are not saved either and the message says why. Afterwards the change holds at once for everybody who is Overwatch.

Only pages that differ from the starting choice are stored.

## What it tells people

Nobody is told when something is changed here. When Overwatch does one of the five things, the people it concerns hear about it in the usual way: a team chat post reaches that team, a poll reaches whoever it is for, and the team is told about an issue. See [Notifications](/messages/notifications).

## What is kept, and for how long

| What | Where | How long |
|---|---|---|
| Which pages are open | One value, `overwatch_pages`, in the church's settings | Until changed |
| The five switches | Overwatch's cells in `role_permissions`, only when they differ from on | Until changed |
| Who switched one of the five, and when | The history in Access & Privileges | Kept |

Turning a page on or off is not in that history. The settings keep only the time of the latest change to any of them, and who made it. See [the settings table](/database/settings-table) and [Permissions in the database](/database/permissions).

## Settings that change this page

| Where | What it changes here |
|---|---|
| [Access & Privileges](/settings/access-and-privileges), a page's level | A page opened to everyone loses its switch and shows **Open** |
| Access & Privileges, Overwatch's column | The same five switches, and Overwatch's No or Everywhere on every other right |
| [Page by Page](/settings/page-by-page), who can raise an issue | Whether Issues counts as open to everyone |
| [Menu](/settings/menu) | The names of the pages |

To see what Overwatch sees, use **Preview as** and then **Overwatch** in the account menu. See [Previews](/access/previews).

## When something goes wrong

| What you see | Why | What to do |
|---|---|---|
| **Changing that setting is not open to you.** | The right `settings.overwatch` was taken away while the room was open | Ask the Owner or an Admin |
| **Changing that permission is not open to you.** | Neither right is held any longer | The same |
| **Could not reach the server. Check your connection and try again.** | The connection failed | Try again. The choices are still on the screen |
| **Could not save the settings.** | The database refused without giving a reason of its own | Try again. The choices are still on the screen |
| **Pages it can open** is missing | You hold `app.permissions` but not `settings.overwatch` | Ask for that right, or for somebody who has it |
| Overwatch still opens a page that is turned off | They have it another way: a team, another role, or a grant | Look them up in Access & Privileges, **By person**, which gives the reason |

## Where it lives in the code

- `frontend/src/components/OverwatchCard.tsx`
- `frontend/src/lib/overwatch.ts`
- `frontend/src/lib/pageOpening.ts`
- `frontend/src/lib/pageSettings.ts`
- `frontend/src/lib/useSettingsDraft.ts`
- `frontend/src/lib/usePermissionDraft.ts`
- `frontend/src/components/OverwatchCard.test.tsx`
- `supabase/migrations/0187_overwatch_sees_everything_and_changes_almost_nothing.sql`
- `supabase/migrations/0214_overwatch_and_pastor_are_columns_in_the_grid.sql`
- `supabase/migrations/0270_overwatch_has_a_cell_on_every_row.sql`
