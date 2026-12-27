---
title: App Notices
description: How to put a line at the top of every page for everybody signed in, and how to close the app for a while for work on it.
sidebar:
  order: 18
---

This room writes notices. A notice is a line that stands at the top of every page, for everybody who is signed in, for as long as you say. One kind of notice can also close the app for a while, for work on it. Its address is `/settings/notices`. In Settings it is the row **App Notices**, "A line at the top of every page for everybody: information, a warning, or maintenance that closes the app."

A notice is quiet. No phone buzzes, and nobody has to press anything. To interrupt people, [send an alert](/settings/send-an-alert).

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

- One right opens the room, writes notices and closes the app: `settings.notices`.
- The church can change it in [Access & Privileges](/settings/access-and-privileges). The Owner can take it from Admins, and it can be given to another role, a team or one person by name.
- Somebody without it does not see the row. If they go to the address, they are sent to the front of Settings.
- The database checks every notice that is written, changed or removed.

## Who can do what

| Action | Right | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Write, change, end or remove a notice | `settings.notices` | Yes | Yes | No | No | No | No | No | No | No |
| Close the app, and open it again early | `settings.notices` | Yes | Yes | No | No | No | No | No | No | No |
| Keep using the app while it is closed | `app.open_when_closed` or `settings.notices` | Yes | Yes | No | No | No | No | No | No | No |
| See notices that are waiting or over | `settings.notices` | Yes | Yes | No | No | No | No | No | No | No |
| See a notice that is showing | None | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |

Somebody signed out never sees a notice.

## What is on the page

There are two parts: the form, and the list of notices.

### Write a notice

While you are changing a notice that is already there, the heading reads **Change the notice**.

| Field | What it is | Needed | Limit |
| --- | --- | --- | --- |
| **Kind** | **Information**, **Warning** or **Maintenance**. See the next table | Yes | One of the three |
| **Title** | The line in bold | Yes | 80 letters. The count is shown as you type |
| **Message** | A line or two under it | No | 600 letters. The count is shown as you type |
| **Show it from** | When it starts. "Empty is now." | No | A date and time |
| **Until** | When it stops. "Empty is until you end it." | No | Later than the start. For a notice that closes the app, not before the app opens again |

| Kind | For | Colour | Can people put it away |
| --- | --- | --- | --- |
| **Information** | "Something people should know." | Blue | Yes, if you leave the tick on |
| **Warning** | "Something that changes what they do." | Orange | No |
| **Maintenance** | "The app itself: work on it, and when it is closed." | Orange | No |

With **Information** there is one more tick, **People can put it away once they have read it**. It is on to begin with. Under it the page says "A warning or a maintenance notice always stays until it is over."

With **Maintenance** there is one more tick, **Close the app while the work is done**. When it is ticked, two more fields appear, and both are needed:

| Field | What it is |
| --- | --- |
| **The app closes** | The moment nobody else can use it |
| **And opens again** | The moment they can. It has to be later |

Each time has two boxes, a date and a time. The time opens once there is a date, and is 23:59 until you choose another.

All times are in the clock of the phone or computer you are using. Everybody reads them in their own.

| Button | What it does |
| --- | --- |
| **Post the notice** | Saves it. It shows at once, or at the time you gave. It reads **Saving…** while it works |
| **Post it and schedule the closure** | The same button, when the notice closes the app. It asks you to be sure first |
| **Clear** | Empties the form. It is there once you have started one |
| **Save changes** | Saves a notice you are changing |
| **Cancel** | Leaves the notice as it was |

A closure is best left with **Until** empty. The page says "Empty is when the app opens again.", so the notice stands until the work is over. If you do fill it in, it cannot be earlier than the opening.

### The question before a closure

**Close the app for maintenance?** says the two times back to you in full, and who can still get in: you, and whoever holds "Use the app while it is closed". Everybody else sees a page that says it is closed and when it opens. The button is **Close the app then**. Nothing is saved until you press it. It asks again whenever you save a change to a notice that closes the app.

### Notices

The list has three groups. Before the first notice is written it says "No notices yet."

| Group | What is in it |
| --- | --- |
| **Showing now** | What people see at this moment. It says "Nothing is showing." when it is empty |
| **Scheduled** | Notices that have not started |
| **Over** | Notices that have finished, the newest eight |

Each notice shows its kind, its title and message, when it shows ("Showing since", "Shows from" or "Showed from", then the end, or "until it is ended"), and for information whether it "can be put away" or "stays". A notice with a closure also shows **Closes the app** while that is to come, or **The app is closed** in red while it is happening, with the times.

| Button | What it does | When |
| --- | --- | --- |
| **Change** | Puts the notice in the form above, to be changed | It is showing or waiting, or it is closing the app |
| **End now** | Stops it showing. If it was going to close the app, that is cancelled | It is showing or waiting |
| **Open the app now** | Ends the closure at once and stops the notice | The app is closed by this notice |
| **Remove** | Deletes it for good, and its closure with it | Always |

The last three ask you to be sure first.

| Question | The button that does it |
| --- | --- |
| **End this notice now?** | **End it** |
| **Open the app again now?** | **Open the app** |
| **Remove this notice?** | **Remove** |

## How it works

### What people see at the top of a page

- The word **Notice**, **Warning** or **Maintenance**, then the title and the message.
- For a closure, a last line with its times: "The app will be closed from … until …"
- A cross, on information that may be put away.
- If there are several, maintenance comes first, then warnings, then information. In each kind the newest is first.

Putting a notice away is remembered on that phone or computer only. On another one it still shows. If you change the notice, it is new again, and shows to those who had put it away.

An open app picks up a new notice by itself, and starts and stops each one by the clock.

### The life of a notice

```mermaid
stateDiagram-v2
  state "Scheduled" as S
  state "Showing" as N
  state "Over" as O
  [*] --> S: Posted with a later start
  [*] --> N: Posted for now
  S --> N: Its start comes
  N --> O: Its end comes, or End now
  S --> O: End now
  O --> [*]: Remove
```

### Closing the app

```mermaid
flowchart TD
  A["Somebody asks the app for anything"] --> B{"Is it between closing and opening?"}
  B -->|"No"| C["The app works as usual"]
  B -->|"Yes"| D{"Do they hold one of the two rights?"}
  D -->|"Yes"| C
  D -->|"No"| E["The database refuses"]
  E --> F["They see: Closed for maintenance"]
  F --> G["The page looks again every minute"]
  G --> A
```

- The database closes the door, not the screen. While the app is closed it refuses every request from those shut out, whatever page or phone they are on.
- **Who can still get in**: the Owner, always. Whoever holds `app.open_when_closed`, which is Admins out of the box. And whoever holds `settings.notices`, so that the person who closed the app can always open it.
- The pages a visitor opens from a link, such as a registration or a ticket, stay open.
- If two closures overlap, the one that opens last is the one people are told about.
- When the time comes, the app opens by itself. Nobody has to press anything.
- Whoever still has the app open during a closure sees the notice say "The app is closed to everybody else until …"

What people see while it is closed is described on [Closed, blocked and updating](/screens/closed-blocked-updating).

## What it tells people

A notice sends nothing: no notification in the bell, no push and no email. It is only on the screen. If people need to know about a closure who may not open the app before it, send an [alert](/settings/send-an-alert) as well.

## What is kept, and for how long

- A notice is kept until somebody presses **Remove**. No clock deletes it. Those that are over stay in the list, which draws the newest eight.
- It keeps the words, the times, who wrote it and when it was last changed. It does not keep earlier versions.
- If the account of whoever wrote it is removed, the notice stays.
- Which notices a person has put away is kept on their own phone or computer, for the last fifty.
- The table is described under [the platform](/database/platform).

## Settings that change this page

| Setting | Where | Starts at |
| --- | --- | --- |
| Who may write notices and close the app | [Access & Privileges](/settings/access-and-privileges), `settings.notices` | The Owner and Admins |
| Who may use the app while it is closed | [Access & Privileges](/settings/access-and-privileges), `app.open_when_closed` | The Owner and Admins |

## When something goes wrong

| What you see | What it means | What to do |
| --- | --- | --- |
| **Give it a title.** | The title is empty | Write one |
| **It has to stop showing after it starts.** | **Until** is before **Show it from** | Correct one of them |
| **The notice has to show until the app opens again. Leave Until empty and it does.** | **Until** is before the app opens again | Empty it, or pick a later time |
| **Say when the app closes and when it opens again.** | One of the two times is missing | Fill both in |
| **The app has to open again after it closes.** | The second time is before the first | Correct one of them |
| "No signal. This is waiting, and saves when the signal is back. Keep the app open." | You pressed the button with no signal. The save is held in the open app | Keep the app open. When the signal is back it says "The signal is back, and what was waiting is saved." or that the change did not save |
| **Could not reach the server. Check your connection and try again.** | The save got no answer, though the phone thought it had a signal | Look at your connection and press the button again |
| **The notice could not be saved.** | The database refused it for some other reason | Press the button again. The words are still in the form |
| **The notice could not be ended.** or **The notice could not be removed.** | The same, for those buttons | Press it again |
| **That was not saved: writing notices is not open to you.** The same with "changed" or "removed" | The right was taken from you while the page was open | Ask the Owner, or whoever looks after Access & Privileges |
| The work took less time than planned | The app is still closed for others | Press **Open the app now** |
| The work is taking longer | The app will open at the time you gave | Press **Change** and set **And opens again** later, before that time comes |
| Somebody does not see a notice | They may have put it away on that phone | Change its words, and it shows to them again. If everybody must see it, make it a **Warning** |

## Where it lives in the code

- `frontend/src/components/AppNoticesCard.tsx`
- `frontend/src/components/AppNoticeBanner.tsx`
- `frontend/src/components/ProtectedRoute.tsx`
- `frontend/src/pages/ClosedPage.tsx`
- `frontend/src/lib/appNotices.ts`
- `frontend/src/lib/standing.ts`
- `frontend/src/lib/useStanding.ts`

In the database: the table `app_notices`; the functions `my_standing` and `reject_removed_user`, which is asked before every request.
