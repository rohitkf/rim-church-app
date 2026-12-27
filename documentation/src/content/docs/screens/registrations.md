---
title: Registrations
description: The list of events people can register for from a link, with how many tickets have gone and how much money has come in.
sidebar:
  order: 32
---

Registrations is the office's list of events that anybody can sign up for from a link, without having an account in the app. A conference, a course, a dinner or a children's day each has one entry here. The list says, for each event, how many tickets have gone, how much money has come in, and whether something wants doing. From here you make a new event, open one, or copy its link. Its address is `/registrations`. In the menu it is **Registrations**, in the group **People & Guests**. The church can give it another name in [Settings › Menu](/settings/menu).

This page is the first of a family:

| Page | Who it is for | What it is |
|---|---|---|
| Registrations, `/registrations` | The office | The list of events, described here |
| [Making or editing an event](/screens/registration-editor), `/registrations/new` and `/registrations/<id>/edit` | The office | The form for everything about one event |
| [One event](/screens/registration-event), `/registrations/<id>` | The office | Its link, its money, and everybody who has registered |
| [Reception](/screens/reception), `/door` | Whoever is on the door on the day | Scanning tickets, taking payments, walk-ins |
| [The registration page](/screens/register-form), `/register/<link>` | Anybody, signed in or not | Where people register |
| [The ticket](/screens/ticket), `/ticket/<code>` | Whoever has the ticket's link | The ticket and its QR code |

Reception shows as a tab beside Registrations for somebody who may open both.

Some words used on these pages:

- An **order** is one registration: one person's name and email, with one or more tickets on it. A family of four who register together are one order with four tickets.
- A **ticket type** is a kind of ticket, such as General admission or Child. Each is free, paid or a donation.
- A **draft** is an event nobody outside the office can see yet.
- To **publish** an event is to open its link to everybody.
- A **receipt** is what somebody sends to say they have paid: a reference, a picture, or both.

## Who can open it

Any one of eight rights opens this page. They are rows in [Settings › Access & Privileges](/settings/access-and-privileges). The page has no level of its own.

| Right, as the grid names it | Key |
|---|---|
| Run registrations (all of it) | `reg.manage` |
| View & export | `reg.view` |
| Make & edit events | `reg.edit` |
| Approve payments | `reg.approve` |
| Refunds | `reg.refund` |
| Cancel & delete | `reg.cancel` |
| Verify payments | `reg.verify` |
| Correct email addresses | `reg.email` |

This page calls these the **office rights**. There are five more, for the door on the day (`reg.door`, `reg.door_view`, `reg.door_pay`, `reg.walk_in`, `reg.door_fix`). They open [Reception](/screens/reception) and not this page.

| Who | Out of the box | Can the church change it |
|---|---|---|
| Owner | Yes | No, always yes |
| Admin | Yes, with every one of the rights | Yes, right by right |
| Overwatch | No | Yes |
| Pastor | Yes. They hold **View & export** and **Verify payments**. They also hold **See Reception (read only)**, a door right | Yes |
| Team Head | No | Yes |
| Assisting Head | No | Yes |
| Team Coordinator | No | Yes |
| Team Member | No | Yes |
| Church Member | No | Yes |
| Signed out | No. They are asked to sign in | No |

Each right is either for all events or for none. There is no "own team" choice, because an event belongs to no team. A right can also be given to one named person or to one team, with or without an end date, and kept from one named person.

**The database enforces this, not only the page.** The rows of events, dates, tickets and registrations are given only to somebody with an office right or a door right. Somebody with none who asks the database directly gets nothing. The public pages do not read those rows: they ask through a few narrow functions that answer with what the public may know.

## Who can do what

What each kind of person can do on this page, out of the box.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Key |
|---|---|---|---|---|---|---|---|---|---|---|
| See the list and the figures | Yes | Yes | No | Yes | No | No | No | No | No | Any office right |
| Find an event by name or place | Yes | Yes | No | Yes | No | No | No | No | No | Any office right |
| Open an event's own page | Yes | Yes | No | Yes | No | No | No | No | No | Any office right |
| Copy an event's link | Yes | Yes | No | Yes | No | No | No | No | No | Any office right |
| Open a draft's public page as a preview | Yes | Yes | No | Yes | No | No | No | No | No | Any office right |
| Make a new event | Yes | Yes | No | No | No | No | No | No | No | `reg.edit` |

**Run registrations** (`reg.manage`) gives everything on these pages except two things, which are always given by themselves: deleting an event, and verifying a payment. What can be done to one event, and to one registration, is on [the event's page](/screens/registration-event#who-can-do-what).

## What is on the page

From top to bottom.

### The heading

| What you see | What it does | When it shows |
|---|---|---|
| **Registrations** | The name of the page. Under it: **Events anybody can register for from a link, no account needed: tickets, promo codes, a map, and who has paid.** | Always |
| **+ New event** | Opens the empty form at `/registrations/new`. See [Making or editing an event](/screens/registration-editor) | To somebody who may make and edit events |
| A small line with a clock | Says how long people's details are kept. See below | Always |

The line with the clock changes with the setting **Registration details are kept for**:

- With a number of days, it says: **Names, emails, phone numbers and attendee names on an event’s registrations are blanked 90 days after its last date, and who its invite links were for with them. The orders, their codes and the sums stay until the event is deleted — export to Excel first if the accounts need the names.** The number is whatever the setting says.
- With the setting at for ever, it says: **An event and everybody registered on it stay until the event is deleted; names, emails and phone numbers are never blanked.**

### Loading, empty and failed

| What you see | When it shows |
|---|---|
| Three grey bars, read out as "Loading…" by a screen reader | While the list is being fetched for the first time |
| **No events yet. Make one, publish it, and share its link.** | There are no events at all |
| A red strip with what went wrong, **Try again** and **Dashboard** | The list could not be fetched. **Try again** says **Trying…** while it works. With no better words the strip says **Something went wrong loading this.** |

### The four figures

Two by two on a phone or a tablet, four in a row on a wide screen. They add up every event, and searching the list below does not change them.

| Figure | What it counts |
|---|---|
| **events** | Every event on the page: drafts, open, closed, past and cancelled |
| **orders · tickets** | Live registrations, and the tickets on them. A cancelled registration is not counted |
| **received** | Money marked as paid on live registrations. A payment somebody says they made, and one that was waived, are not in it |
| **need a look** | Receipts waiting to be checked, plus refunds owed. The tile turns orange when it is above zero |

### Find an event

A search box, with **Find an event by name or place** in it. It shows once there are two or more events.

- It looks in the event's title first, then its place, whether it is a draft, published or closed, and the words in its link.
- The best match comes first, and small slips in spelling are forgiven.
- Beneath it says how many were found, or **Nothing matches “…”. Try fewer letters.**
- What you typed is not remembered when you leave the page.

### The groups

Events are put in up to four groups, each with its number beside its name. A group with nothing in it is left out.

| Group | What is in it | Order |
|---|---|---|
| **Taking registrations** | Published, and its last date has not passed | Soonest first |
| **Drafts** | Not published yet | Newest first |
| **Closed or past** | Closed by the office, or published with its last date behind it | Newest first |
| **Cancelled** | Called off | Newest first |

The page looks at the clock once a minute, so an event moves to **Closed or past** by itself.

### One event's card

| What you see | What it does or means | When it shows |
|---|---|---|
| The title | Opens the event's page | Always |
| The first date and time, then the place | Such as "Sat 21 Nov 2026, 6:30 pm · Church Hall" | Always. **No date yet** when there is none. The place only when it has one |
| A large number, with **tickets** | Tickets on live registrations | Always |
| **Taking registrations** (green), **Draft** (grey), **Closed** (orange), **Past** (grey) or **Cancelled** (red) | Where the event stands. **Past** is a published event whose dates are over | Always, one of them |
| **2 receipts to check** (blue, with a dot) | People who say they have paid and wait for the office to look | When there are any |
| **3 not paid yet** (orange) | Live registrations that owe money and have sent nothing | When there are any |
| **1 refund owed** (orange, with a dot) | Money to give back | When there are any |
| A green bar | How much of the money expected has come in | When any money is expected |
| A line such as **12 orders · £120.00 of £160.00 received · £20.00 waived** | The same in figures. Money that was let go is said beside the rest and never counted as received | Always. The money parts only when there is any |
| **Names and contact details removed in 89 days 14 hrs** (orange), **Names and contact details removed tonight** (orange), or **Names and contact details removed** (faint) | How long until people's details are blanked, or that they have been. Under a day it counts in hours and minutes | On an event whose last date has passed. Nothing when details are kept for ever |
| **Open** | Opens the event's page | Always |
| **Copy link** | Copies the public link. Says **Copied** for a second and a half, or **Not copied** for four seconds if the browser refuses | Always |
| `register/<link>` with an arrow | Opens the public page in a new tab | Always |

There are no confirmations or menus on this page. Publishing, closing, cancelling and deleting are on the event's own page, so none of them can be pressed by mistake from the list.

### Finding an event from anywhere

[Search](/screens/search) finds this page by words such as "events", "tickets", "bookings", "attendees" and "payments". It also finds each event by its name, under the heading "Event registrations", for somebody with an office right.

## How it works

### The life of an event

```mermaid
stateDiagram-v2
  state "Draft" as draft
  state "Taking registrations" as open
  state "Closed" as closed
  state "Cancelled" as cancelled
  state "Deleted" as gone
  [*] --> draft: "Save as draft"
  draft --> open: "Publish"
  open --> closed: "Close registration"
  closed --> open: "Reopen"
  open --> cancelled: "Cancel event"
  closed --> cancelled: "Cancel event"
  draft --> gone: "Delete event"
  open --> gone: "Delete event, once nothing paid is left unrefunded"
  closed --> gone: "Delete event, once nothing paid is left unrefunded"
  cancelled --> gone: "Delete event, all refunded"
```

- A draft can be changed in every way. Once it has been published, its link cannot change, because it is in emails and on posters.
- A cancelled event cannot be reopened.
- When an event's dates are over, the app does not change its status. It only moves down to **Closed or past**. When its closing time was left blank, registration closed when the event started. For an event where people pick one date, that is when the last date started.

### From the link to the door

```mermaid
flowchart TD
  A["The office makes the event and publishes it"] --> B["People open the link and register"]
  B --> C{"Does it cost anything?"}
  C -->|"No"| D["The ticket is emailed"]
  C -->|"Yes"| E["The email says how to pay"]
  E --> F["They pay by a link, by bank, or at reception"]
  F --> G["The office marks it as paid"]
  G --> D
  D --> H["The ticket is scanned at Reception"]
```

No payment passes through the app. People pay the church's own account or payment link with their order code as the reference, or pay at the door. Somebody at the church then says in the app that the money has come.

### Staying up to date

The page follows the database as it changes. A registration made on somebody's phone, or a payment taken at the door, changes the figures here without a refresh.

### Tidying files

Once in each visit, the page asks the database for files that nothing points to any more: receipts whose registration has been blanked or deleted, and event pictures that were chosen and then replaced. Files older than a day are removed, up to 500 at a time. This works only for somebody who holds **Run registrations** or **Cancel & delete**, and nothing is shown on screen.

## What it tells people

This page sends nothing by itself. What goes out about an event, and to whom, is set out on [the event's page](/screens/registration-event#what-it-tells-people). In short:

- The people who may edit events are told in [the bell](/screens/notifications-bell) when a ticket type sells out, and when somebody asks for help.
- The person who registered gets their ticket, and anything about their payment, by email.
- Nobody is notified of each new registration. The figures here say it.

## What is kept, and for how long

| What | How long |
|---|---|
| The event, its dates, tickets, promo codes and agenda | Until somebody deletes the event |
| Orders, their ticket codes, what was paid and who checked in | Until somebody deletes the event |
| Names, emails, phone numbers and attendee names on orders | Blanked in the night once the event's last date is more than 90 days behind. The number is a setting, and can be for ever |
| Receipts people sent, and their messages to the organisers | Taken off at the same time |
| What you typed in the search box | Not kept at all |

The night job runs at 03:35 [UTC](/start/words#keeping-and-clearing). What it does step by step is on [the event's page](/screens/registration-event#when-peoples-details-are-removed).

An event that is deleted does not go to [Recently deleted](/data/recently-deleted). It cannot be brought back.

The page reads the tables `registration_events`, `registration_event_dates` and `registration_orders`. They are described in [the registrations part of the database](/database/registrations). The page itself writes nothing.

There is no export from this list. Each event has its own **Export to Excel** on its page.

## Settings that change this page

| Setting | Where | What it changes here |
|---|---|---|
| The registrations rights | [Access & Privileges](/settings/access-and-privileges) | Who sees the page, and who has **+ New event** |
| **Registration details are kept for** | [Page by Page](/settings/page-by-page), under Registrations | The line with the clock, and when the countdown on a finished event ends |
| The name and place of the page in the menu | [Menu](/settings/menu) | What the page is called |
| Who works Reception | [Reception](/settings/reception) | Who has the Reception tab beside this page |

## When something goes wrong

| What you see | Why | What to do |
|---|---|---|
| The page is not in the menu | None of the eight office rights reaches you | Ask the Owner, or whoever looks after Access & Privileges |
| There is no **+ New event** | You may look but not make events | Ask for **Make & edit events** |
| A red strip instead of the list | The app could not reach the database | Press **Try again**. If it stays, check the internet connection |
| **Not copied** on the link button | The browser would not let the page use the clipboard | Press and hold the link beneath it and copy it from there |
| Somebody says the link does not work | The event may still be a draft, which only the office can open | Open the event and press **Publish** |
| The money received looks too low | Only payments marked as paid are counted | Look for receipts to check, and mark those that have arrived |
| An event has no names on it any more | Its details were blanked after the days the setting allows | They cannot be brought back. The orders and the sums are still there |

## Where it lives in the code

- `frontend/src/pages/RegistrationsPage.tsx`
- `frontend/src/components/RegistrationClearing.tsx`
- `frontend/src/components/Lifespan.tsx`
- `frontend/src/components/ListSearch.tsx`
- `frontend/src/lib/registrations.ts`
- `frontend/src/lib/registrationRights.ts`
- `frontend/src/lib/registrationClearing.ts`
- `frontend/src/lib/lifespan.ts`
- `frontend/src/lib/pageAccess.ts`
- `docs/registrations.md`
