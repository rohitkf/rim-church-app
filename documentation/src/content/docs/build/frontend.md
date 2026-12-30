---
title: The app people open
description: How the part of the app that runs on a phone is built, from its folders and addresses to loading, saving, forms, errors and what it remembers.
sidebar:
  order: 2
---

What people call "the app" is a program that runs in their browser. The website hands it over once, as a set of files, and from then on it draws every page itself. It asks the database for what it needs, shows it, and sends back what people change.

This page is about that program. How it fits with the database and everything else is on [Architecture](/build/architecture). How it looks is on [The look of the app](/build/design).

## What it is made of

| Piece | What it does here |
|---|---|
| React | Draws the pages, and redraws only what changed |
| React Router | Matches an address, such as `/rota`, to a page |
| TanStack Query | Fetches from the database, remembers the answers while the app is open, and fetches again when they go out of date |
| supabase-js | Speaks to the database, the sign-in, the file stores and the live connection |
| Zod | Checks that every answer has the shape the app expects |
| Tailwind | Turns short names in the pages into the styles they stand for |
| TypeScript | JavaScript with types. Mistakes such as a misspelt field are found before anything is published |
| Vite | Builds the files that are published |

A handful of smaller tools do one job each: Leaflet draws maps, libphonenumber-js understands phone numbers, jsQR reads a code through the camera, qrcode-generator draws one, pdf.js shows a PDF, write-excel-file makes a spreadsheet, and GSAP moves the window for uploading a handbook.

## The folders

Everything is under `frontend/`.

| Folder | What is in it |
|---|---|
| `src/pages` | One file for each page of the app |
| `src/components` | The pieces pages are made of, from a button to a whole form |
| `src/lib` | The thinking: every fetch and save, the rules for who may do what, dates, money, names. Mostly without any drawing, so it can be tested by itself |
| `src/auth` | Who is signed in |
| `src/test` | Helpers for the tests |
| `api` | Six small programs that run on the website, not on the phone. See [Web functions](/build/web-functions) |
| `build` | What is added while the app is being built |
| `public` | Files published exactly as they are: icons, the service worker, the offline page |

Tests sit beside the file they test, with `.test` in the name.

## Starting up

```mermaid
flowchart TD
  A["The browser opens the first page"] --> B["Loading is shown at once"]
  B --> C["Theme, look and zoom are put on the page"]
  C --> D["Fault reporting and the service worker start"]
  D --> E{"Was the app built with a database address"}
  E -->|"No"| F["Missing configuration"]
  E -->|"Yes"| G["The app is drawn"]
  G --> H["Who is signed in"]
  G --> I["Is the database new enough"]
  H --> J["The page for this address"]
  I --> J
```

The order matters. The colours come before anything is drawn, so nobody sees a white flash in dark mode. Fault reporting comes before the pages, so that a page that fails while starting is still reported.

Each page's program is a file of its own, fetched the first time somebody goes there. The first download holds only the frame, the Dashboard, the sign-in pages, the error pages, and the pages that can stand in front of all the others: the joining form, the second step, blocked, closed and updating. That is why the app opens quickly on a phone, and why a page can fail to open on its own when there is no signal.

## Addresses

### Open to anybody

| Address | Page |
|---|---|
| `/login`, `/signup`, `/forgot-password`, `/reset-password` | [Sign in](/screens/sign-in), [sign up](/screens/sign-up), [a new password](/screens/reset-password) |
| `/privacy` | [The privacy page](/screens/privacy-page) |
| `/register/…` | [Registering for an event](/screens/register-form) |
| `/ticket/…` | [A ticket](/screens/ticket) |
| `/guest-form/…`, `/guest-register/…` | [A guest pastor's own form](/screens/guest-form) |
| `/claim/…` | [A claim's status, for somebody without an account](/screens/claim-status) |

### Behind sign-in

| Address | Page |
|---|---|
| `/` | [Dashboard](/screens/dashboard) |
| `/events` | [Calendar](/screens/calendar) |
| `/service-planner`, `/service-planner/…`, `/service-planner/templates` | [Service planner](/screens/service-planner), [a running order](/screens/running-order), [templates](/screens/service-templates) |
| `/countdown` | [Countdown](/screens/countdown) |
| `/set-lists`, `/songs` | [Set lists](/screens/set-lists), [songs](/screens/songs) |
| `/stage`, `/stage/…` | [Stage layout](/screens/stage-layout) |
| `/availability`, `/rota` | [Availability](/screens/availability), [team rota](/screens/team-rota) |
| `/checklists`, `/checklists/team/service` | [Checklists](/screens/checklists), [a team's preparation](/screens/team-preparation) |
| `/debriefs`, `/issues` | [Debriefs](/screens/debriefs), [issues](/screens/issues) |
| `/clock-in`, `/on-my-way` | [Clock in](/screens/clock-in), [arrivals](/screens/arrivals) |
| `/departments`, `/departments/…` | [Teams](/screens/teams), [one team](/screens/team-page) |
| `/inventory`, `/inventory/…`, `/inventory/scan/…` | [Inventory](/screens/inventory), [a team's](/screens/inventory-team), [a scanned label](/screens/inventory-scan) |
| `/messages`, `/team-chat`, `/polls`, `/updates`, `/church-feedback`, `/feedback` | [Message board](/screens/messages), [team chat](/screens/team-chat), [polls](/screens/polls), [church updates](/screens/church-updates), [church feedback](/screens/church-feedback), [feedback](/screens/feedback) |
| `/volunteers`, `/volunteers/…`, `/families`, `/dbs` | [Volunteers](/screens/volunteers), [a person](/screens/person), [families](/screens/families), [DBS checks](/screens/dbs-checks) |
| `/registrations`, `/registrations/new`, `/registrations/…`, `/registrations/…/edit`, `/door` | [Registrations](/screens/registrations), [one event](/screens/registration-event), [the editor](/screens/registration-editor), [reception](/screens/reception) |
| `/giving`, `/giving-records`, `/expenses`, `/purchases`, `/church-card` | [Giving](/screens/giving), [giving records](/screens/giving-records), [expense claims](/screens/expense-claims), [purchase requests](/screens/purchase-requests), [the church card](/screens/church-card) |
| `/prayer`, `/calls`, `/diary` | [Prayer](/screens/prayer-requests), [call requests](/screens/call-requests), [the Pastor's Diary](/screens/pastors-diary) |
| `/guest-pastors`, `/guest-pastors/…`, `/staff-rota` | [Guest pastors](/screens/guest-pastors), [one of them](/screens/guest-pastor), [staff rota](/screens/staff-rota) |
| `/newcomers`, `/newcomers-day`, `/newcomers-list`, and outside the app's frame `/welcome`, `/welcome/…` | [Newcomers](/screens/newcomers): starting the form, one day's registrations, the list, and [the form itself](/screens/newcomers#the-form) |
| `/settings`, `/settings/…` | [Settings](/settings/hall), with an address for each room |
| `/location` | Where an answer about allowing location is given |

Addresses that have moved still work: `/profile`, `/serving` and a few old rooms of Settings lead to where the thing is now. An address that is nothing leads to **Page not found**.

## Getting to a page

Everything behind sign-in passes two doors.

### The first door: may this person use the app

```mermaid
flowchart TD
  A["An address is opened"] --> B{"Could the sign-in be read"}
  B -->|"No"| C["Can't reach the server"]
  B -->|"Yes"| D{"Signed in"}
  D -->|"No"| E["Sign in, then back to this address"]
  D -->|"Yes"| F{"Is a code from an authenticator app owed"}
  F -->|"Yes"| G["The second step"]
  F -->|"No"| H{"Blocked"}
  H -->|"Yes"| I["The blocked page"]
  H -->|"No"| J{"Is the app closed to them"}
  J -->|"Yes"| K["The closed page"]
  J -->|"No"| L{"Has the joining form been filled in"}
  L -->|"Not all of it"| M["The joining form"]
  L -->|"Yes"| N["The page"]
```

The waiting page says **Loading…**. After five seconds it also says that this is taking longer than it should, and offers to clear the app's data and start again. The app waits at most a second and a half to hear whether somebody is blocked or the app is closed. If no answer comes, the page opens, and the database refuses a blocked person's requests.

Somebody who is blocked or shut out has the question asked again every minute. When a block is lifted or the app opens again, the app reloads itself, so that everything it could not read before is read afresh.

The second step is not in use at present, so nobody meets that page. See [The second step](/screens/second-step).

### The second door: may this person open this page

Each page has a rule in one list, which the menu, the search and the page itself all read. The rule comes from the grid in [Access & Privileges](/settings/access-and-privileges).

- Nothing is drawn until the person's teams, the church's settings and the grid have arrived. A guess could send somebody away from a page they may open.
- Somebody who may not open the page is taken to the Dashboard.
- The Dashboard, Settings, issues and the location page have no such door. Settings and issues decide for themselves what to show.

| Kind of rule | What closing a page does |
|---|---|
| `database` | The page goes, and the database refuses its records too |
| `widen` | A wider choice lets more people read the records. A narrower one closes the page, and the people whose other pages need the records still read them |
| `page` | The page goes. What it shows is also on other pages, under rules of its own |
| `permission` | The page opens by a right of its own, given to a role, a team or a person |
| `follows` | The page follows another choice of the church's |
| `fixed` | There is no choice. Only the Dashboard |

:::note
Hiding a page or a button on the phone is a courtesy, not the lock. The lock is in the database, which checks every single request. That is explained on [How rights work](/access/how-rights-work).
:::

The list of who may open what is on [Page access](/access/page-access).

## Who is signed in

When the app opens it reads the sign-in the browser kept, then asks the database four things at once: the person's own details, their roles, who the Owner is, and which questions on the joining form they have not answered. The answers are good for a minute, so coming back to the app does not ask again at once.

- If reading the kept sign-in takes more than 8 seconds, the app stops waiting and says so.
- A device nobody has used for 30 days is signed out the next time it is opened, and the sign-in page says why.
- Signing out signs out this device only.
- Somebody whose account is removed while they have the app open is signed out at their next request.

**Preview as**, in the account menu, lets the Owner and Admins see the app as another role. It is kept in that browser tab only and lapses when the tab closes. It narrows what is drawn. It does not change what the database allows, because the database still knows who is really asking. See [Previews](/access/previews).

## Reading from the database

Every read goes the same way.

```mermaid
sequenceDiagram
  participant P as The page
  participant M as The app's memory
  participant D as The database
  P->>M: The rota for this service
  M-->>P: What was read before, if anything
  M->>D: Read it again if it is out of date
  D->>D: Leaves out what this person may not see
  D-->>M: The rows
  M->>M: Checks their shape
  M-->>P: Draws again if something changed
```

- Each read has a name, for example "the rota" and the service it is for. Two pages asking for the same name share one answer.
- An answer is kept in memory while a page uses it, and for about five minutes after the last page that did. It is never written to the phone, so closing the app forgets it.
- Coming back to the app reads what is on the screen again.
- A read that fails is tried once more before the page says so.
- Zod checks the shape. If something is missing or of the wrong kind the page says so, and it is reported, rather than drawing something wrong.

Some things change rarely and are believed for longer.

| What | Believed for |
|---|---|
| Whether somebody is blocked or the app is closed | 30 seconds |
| The rights in the grid | 1 minute |
| The church's settings | 5 minutes, or until they change |
| The church's look | 10 minutes |

### Live changes

When somebody changes something, everybody else's screen follows by itself. The database announces which table changed and nothing more, over one connection that every open app shares. The app has a list of 134 tables, each with the reads that depend on it, and reads those again.

- Changes that arrive together are gathered for about a tenth of a second and handled once.
- The announcement says only "this table changed". Each app then reads it again under its own rights, so nobody is told anything they may not see.
- When the app has been out of sight for a minute the connection closes. On coming back it opens again and everything on the screen is read again. That keeps the running cost down.
- The bell has a connection of its own, because it needs the notification itself. The prayer page has one too.
- Being on the shared connection is also what puts the green dot beside somebody's name.

The whole of it is on [Live updates](/database/live-updates).

### While something loads, and when it cannot

| What happens | What is drawn |
|---|---|
| Waiting | Three grey bars where the content will be. A screen reader hears "Loading…" |
| It failed | The reason in a sentence, or **Something went wrong loading this.** if there is none, with **Try again** and, except on the Dashboard itself, **Dashboard**. **Try again** reads everything on the page that failed, and says **Trying…** meanwhile |
| There is nothing | A sentence of the page's own, or **Nothing here yet.** |
| The one thing asked for is not there | What is missing, and "It may have been removed, the link may be wrong, or it may not be open to you." A button leads to the list it would have been on, and another says **Back to the Dashboard** |

## Saving

A save goes to the database, which decides whether it is allowed. If it is, the reads that depend on it are read again. While it is on its way the button shows that it is busy. When it is done a short line at the foot of the screen says so, often with **Undo**.

Each request has 60 seconds. After that it counts as failed: "The server took too long to respond. Check your connection and try again."

### The second road

Some networks let a page be read but quietly drop everything sent. So there are two roads to the database: straight to it, and through the church's own website, at `/sb`. If a sign-in has had no answer after six seconds, the app also tries the second road. It gives up after twenty. If that one answers, it is used for everything from then on and remembered in that browser.

### Saving the same thing twice

On a bad connection the database can carry out a save and the answer never arrive. The person sees that it failed and presses again. Without care that makes two of everything.

- Before it sends a new record the app gives it its number. If no answer comes, it remembers that number for ten minutes. The same save sent again carries the same number, so the database sees it is the same one.
- Things made by a function in the database, such as a registration, an alert or a prayer request, carry a key in the same way. The database answers the second one with the first one's answer.
- Two presses at the same moment send one request.

If the app knows it was saved but cannot show it, it says "This was already saved a moment ago, so nothing has been added twice. Reload to see it." Only a save that never had an answer is treated this way. Writing the same message twice on purpose makes two messages.

### With no signal

A save made without a signal waits in the open app and goes when the signal is back. See [Saving with no signal](/build/offline-and-install#saving-with-no-signal).

## Forms

Every form behaves the same way.

| Rule | What it means |
|---|---|
| The button is never greyed out because something is missing | It can be pressed, and then the form says what is wrong. It is grey only for what pressing cannot mend: a save on its way, a closed registration, nothing left |
| What is wrong is listed by the button | A red box called **What to put right**. Each line is a button that goes to its field |
| Nothing is called wrong before somebody has tried | The first press is what turns fields red. The page then moves to the first of them |
| Each field says its own reason | Under the field, and read out by a screen reader |
| A field that has to be filled in has a red `*` | A long form, or one a visitor fills in, opens with **Anything marked * has to be filled in.** |
| If the database refuses | The reason is said by the button, not at the top of the page |
| Unsaved changes are guarded | On the form for a new service, on service templates and in every Settings room with a Save bar, leaving asks **Leave this page?** "Your changes here haven't been saved yet. Leaving now discards them." with **Cancel** and **Discard changes** |

A name is tidied as somebody leaves the box, so `JOHN` becomes `John`, and something that is not a name is refused with a reason. The database does the same tidying, so it holds however the name arrives. Phone numbers carry their country code.

Dates, times and dropdowns are the app's own, not the browser's.

## Short messages

A short message, which developers call a toast, rises at the foot of the screen and goes by itself.

- It stays at least as long as the church has set in [General](/settings/general): 3 seconds out of the box, between 2 and 20. An error or an **Undo** may ask for longer.
- A ring on it shows the time that is left. Pressing the ring or sliding the message away dismisses it.
- The clock stops while a finger or the mouse is on it.
- The same words replace themselves instead of piling up. A message with a button, such as **Undo**, is kept, and at most three of those are in sight.

## When something goes wrong

### A page that breaks

| Screen | When | Buttons |
|---|---|---|
| **Page not found** | The address is nothing | **Back to the Dashboard**, **Go back** |
| **This page couldn't be loaded** | The page's file could not be fetched, usually because a new version went out. The app first reloads by itself, once | **Reload the app** and, except on the Dashboard, **Back to the Dashboard** |
| **This page ran into a problem** | A fault in the page. **Technical details** opens what happened. Once the report has arrived it also says "It has been reported." with a reference of eight characters | **Try again** and **Back to the Dashboard**. On the Dashboard itself, **Reload the app** |

A fault in one page does not take the frame with it. The bar at the bottom still works, so people can go somewhere else.

### What an error says

The database speaks in its own language. The app turns the common refusals into sentences, such as "They are already on that team." or "You don't have permission to do that." An Admin is shown the exact message as well, because they can act on it. A lost connection reads the same for everybody: "Could not reach the server. Check your connection and try again."

A sentence the church's own functions raise is shown as it is. For the rest, the app looks first for the name of the rule that refused, then for the database's error code.

| The rule or the code | What it says |
|---|---|
| Second role at one service | "They already have a role in this service — apart from Team Coordinator, someone can only hold one role per service, in this team or any other. Remove the existing one first, or pick someone else." |
| The same for a guest with no account | "They already have a role in this service — someone can only hold one role per service. Remove the existing one first, or pick someone else." |
| A second Coordinator place on one team | "They are already this team’s Coordinator for this service." |
| A guest with no account as Coordinator | "Somebody with no account cannot be Team Coordinator — coordinating means signing in to run the team’s checklist." |
| A second team that signs checklists off | "Another team already signs checklists off. Choose it again in Team setup to move the sign-off." |
| An asset tag used twice | "That asset tag is already in use by another item." |
| Two answers for one person at one service | "There is already an answer recorded for that person on this service." |
| A role or a team they have already | "They already hold that role." or "They are already on that team." |
| A second request to join | "You have already asked to join that team — the head has it." |
| A checklist item ticked twice | "That checklist item already has an entry — reload the page and try again." |
| Two services of one name on a date | "A service of that name already exists on that date." |
| `23505` | "That already exists." |
| `23503` | "Something this depends on is missing — it may have been deleted while you were working." |
| `23514` | "That isn't allowed by the rules for this record." |
| `23502` | "Something required was left blank." |
| `42501` | "You don't have permission to do that." |
| `42703`, `42P01` | "This needs a database update before it can be saved." or "… before it can be used." |
| `22P02` | "That value isn't in the right format." |

When none of these fits, the screen's own line is shown, such as "Could not save that change."

### What is reported

A fault is sent to the database and shown in [App Health](/settings/app-health).

| Reported | Not reported |
|---|---|
| A page that broke | No signal |
| A fault in a button or in the background | A page whose file is from an old version |
| A read or save that failed for a reason the app did not expect | Being refused, blocked, removed or signed out |
| Something the page's safety rules stopped | A link to something that is not there |
| | Faults of browser add-ons |

At most 12 reports are sent from one opening of the app, and the same fault again waits five minutes. A report has the kind of fault, the message, where in the program it happened, the version, a short description of the device and the address of the page. Private codes in an address, such as a ticket's, are taken out first.

## What the browser remembers

Nothing here is needed to use the app on another device. If a browser refuses to remember, each falls back to its usual answer.

### Until it is cleared

| Kept | What it is for |
|---|---|
| The sign-in | Staying signed in |
| When the app was last used here | Signing out a device left for 30 days |
| Light or dark, look, colour, season | [Appearance](/settings/appearance) |
| Dots or gradients for teams, and pinch to zoom | The same |
| What was last chosen in the search | Offered again. Forgotten at sign-out |
| Notices that were dismissed | Not showing them again |
| Cards or a table on a registration event | The person's own choice |
| Tries at a wrong password | A pause after five wrong ones in a quarter of an hour, first one minute, then five, then fifteen |
| Which road to the database works here | See [above](#the-second-road) |
| The pass that opens this documentation | Sent with its pages and with nothing else. It lasts no longer than the sign-in, and signing out takes it away |
| The icon and name the installed app was last told about | See [Phones that already have the app](/build/offline-and-install#phones-that-already-have-the-app) |

### Until the tab is closed

| Kept | What it is for |
|---|---|
| The preview in force | **Preview as** |
| Saves that never had an answer | Not saving them twice |
| When the page last reloaded itself for a missing file | Not reloading in circles |
| That the phone number question was put off | Not asking again on this visit |
| Which giving link was pressed | Asking about it on the way back |
| Why somebody was signed out, or that they closed their account | Saying so once on the sign-in page |

Everything else, such as an open panel, is part of the page and goes when the page does.

## Adding a page

1. The page goes in `src/pages`, its fetches and rules in `src/lib`.
2. A line in `App.tsx` gives it an address, inside the second door unless it decides for itself.
3. A rule in the list of pages says who may open it, and the same rule goes in the database. The Owner has it from the start, and Admins too unless it is a private matter.
4. An entry in the menu's list puts it under one of the seven headings.
5. A step in the tour explains it, in 60 words or fewer.
6. If it shows a new table, the table is added to the live list and given its announcement in the database.
7. A test beside it says what a person should be able to do.

Tests fail if the steps about the rule, the tour, or the live list are forgotten. See [Testing](/build/testing).

## In the code

- `frontend/src/main.tsx` and `frontend/src/App.tsx`: starting up, every address
- `frontend/src/auth/AuthContext.tsx`
- `frontend/src/components/ProtectedRoute.tsx` and `frontend/src/components/PageGate.tsx`: the two doors
- `frontend/src/components/DatabaseGate.tsx`
- `frontend/src/components/AppShell.tsx`: the frame
- `frontend/src/lib/pageAccess.ts`, `frontend/src/lib/pageOpening.ts` and `frontend/src/lib/usePageAccess.ts`
- `frontend/src/lib/permissions.ts` and `frontend/src/lib/usePermissions.ts`
- `frontend/src/lib/navItems.ts`: the menu
- `frontend/src/lib/standing.ts` and `frontend/src/lib/useStanding.ts`
- `frontend/src/lib/supabaseClient.ts`, `frontend/src/lib/supabaseRoute.ts` and `frontend/src/lib/fetchTimeout.ts`
- `frontend/src/lib/signInHedge.ts` and `frontend/src/lib/signInFallback.ts`
- `frontend/src/lib/queries.ts` and `frontend/src/lib/types.ts`: shared reads and shapes
- `frontend/src/lib/useLiveData.ts` and `frontend/src/lib/liveTables.ts`
- `frontend/src/lib/saveOnce.ts` and `frontend/src/lib/heldSaves.ts`
- `frontend/src/lib/usePutRight.ts` and `frontend/src/components/PutRight.tsx`
- `frontend/src/components/UnsavedChangesGuard.tsx`
- `frontend/src/lib/unsaved.ts`
- `frontend/src/lib/personName.ts`
- `frontend/src/lib/toast.ts` and `frontend/src/components/Toaster.tsx`
- `frontend/src/components/QueryState.tsx`
- `frontend/src/lib/humanError.ts`, `frontend/src/lib/errorMessage.ts` and `frontend/src/lib/networkFailure.ts`
- `frontend/src/lib/pageErrors.ts`, `frontend/src/components/ErrorBoundary.tsx` and `frontend/src/pages/RouteErrorPage.tsx`
- `frontend/src/lib/clientErrors.ts`
- `frontend/src/lib/idleSignOut.ts`, `frontend/src/lib/accountRemoved.ts` and `frontend/src/lib/signInTries.ts`
