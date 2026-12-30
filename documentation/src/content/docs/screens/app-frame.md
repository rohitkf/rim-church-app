---
title: The app frame
description: What is round every page, from the strip at the top and the bar at the bottom to the messages that appear over them.
sidebar:
  order: 50
---

Every page after signing in is drawn inside the same frame. At the top is a strip with the church's mark, the search, the bell and your own menu. At the bottom is a floating bar with the pages you can go to. Between them is the page itself. The frame also carries what can appear on any page: a lost signal, a new version, a notice from the church, an alert, the short lines that say something was saved, the question of what to do with an exported file, and for the Owner a card with the page's access and settings.

The frame has no address of its own. It is not there on the sign-in pages, on a public [registration form](/screens/register-form), a [ticket](/screens/ticket), a [claim's status page](/screens/claim-status), a [guest's form](/screens/guest-form) or the [privacy page](/screens/privacy-page).

There is no menu down the side of the screen. The bar at the bottom is the menu, on a phone and on a computer.

## The parts, and who has them

| Part | Who sees it |
|---|---|
| The top strip, the bottom bar and the pages in it | Everybody signed in. The bar has only the pages that person may open |
| **Preview as** | The Owner and Admins. **Admin** in its list is the Owner's only |
| **Video tutorial** in the account menu | Everybody, once the church has set a link |
| Notices, alerts, the lost-signal notice, the update notice, toasts | Whoever they are about, on whatever page they are on |
| **Install app** | Everybody using the app in a browser. It goes once the app is installed |
| [The page's access and settings](#a-pages-access-and-settings), at the foot of the page | The Owner, until they give `app.page_controls` to somebody |
| [Your file is ready](#your-file-is-ready), after an export | Whoever holds `app.email_exports`: the Owner and Admins |

Which pages are open to whom is on [Page access](/access/page-access).

## The top strip

It stays at the top while the page scrolls. At the top of a page it has no background. Once the page moves under it, it takes a blurred one, so words do not run into each other.

| What you see | What it does | When it shows |
|---|---|---|
| The church's logo, or a square mark if no logo has been set | Goes to the Dashboard. On a screen 1280 pixels wide or more the church's name is beside it | Always |
| **Search** with a magnifying glass | Opens the [search](/screens/search). On a computer it also shows the key that opens it, `⌘K` or `Ctrl K` | Always |
| **Install app** | Opens the steps for putting the app on a home screen. On a phone it is a picture without words | Until the app runs from the home screen |
| The bell | Opens the [notifications](/screens/notifications-bell) | Always |
| A round button with your initials | Opens the [account menu](#the-account-menu) | Always |

Somebody using a keyboard gets one thing more. The first press of Tab on any page shows **Skip to the page**, which jumps past the strip.

## The bottom bar

The bar floats over the foot of the page. Each page in it is a picture. The page you are on is filled with colour and is the only one that spells its name, and the colour slides along the bar as you move.

### How many pages fit

| Screen | What the bar holds |
|---|---|
| A phone, under 768 pixels wide | Three pages and **More** |
| Wider | As many as fit, and **More** for the rest |
| Wide enough for all of yours | Every page, and no **More** |

The three on a phone move with you. They are the page you are on with the one before it and the one after it in the menu's order, so you can walk along the menu one step at a time. At either end they stop. On a page that is not in the menu, such as Settings, the bar shows the first three.

While you type on a phone, the bar steps out of the keyboard's way and comes back afterwards.

### More

**More** works in two ways.

| Gesture | What happens |
|---|---|
| Tap | A sheet rises with every page you may open, under its headings. Tap one to go there. Tap outside, press Escape or use the cross to close it |
| Hold for about a third of a second, slide, and let go | The whole menu rises over the page. The row under your finger lights up, and letting go opens it. Some phones give a tiny buzz for each row passed |

Letting go without sliding leaves you where you were. If a call comes in while you are holding, the menu closes and goes nowhere.

### Ask

At the end of the bar is **Ask**, the [assistant](/screens/assistant). On a phone it is at the foot of the **More** sheet instead. If the assistant is not switched on for this church, pressing it opens a card that says **Coming soon**, with the button **Can't wait**.

### What is in the menu

This is the app's own order and naming. The church can move, regroup and rename it in [Settings › Menu](/settings/menu).

| Heading | Pages |
|---|---|
| None, at the top | [Dashboard](/screens/dashboard), [Calendar](/screens/calendar), [Countdown](/screens/countdown) |
| **Teams & Rota** | [Availability](/screens/availability), [Team Rota](/screens/team-rota), [Checklists](/screens/checklists), [Teams](/screens/teams), [Inventory](/screens/inventory) |
| **Services** | [Set Lists](/screens/set-lists) with [Songs](/screens/songs), [Stage Layout](/screens/stage-layout), [Issues](/screens/issues), [Debriefs](/screens/debriefs) |
| **Communications** | [Church Updates](/screens/church-updates), **Chat** ([Messages](/screens/messages) with [Team Chat](/screens/team-chat)), [Polls](/screens/polls), [Church Feedback](/screens/church-feedback), [Feedback](/screens/feedback) |
| **Pastoral Care** | [Prayer Requests](/screens/prayer-requests), [Call Requests](/screens/call-requests), [Pastor's Diary](/screens/pastors-diary) |
| **Giving & Finance** | [Giving](/screens/giving) with [Giving Records](/screens/giving-records), [Expense Claims](/screens/expense-claims), [Purchase Requests](/screens/purchase-requests), [Church Card Tracker](/screens/church-card) |
| **Attendance** | [Arrivals](/screens/arrivals), [Clock In](/screens/clock-in), **Newcomers** ([Register](/screens/newcomers) with [By day](/screens/newcomers#by-day) and the [Full list](/screens/newcomers#newcomers-list)) |
| **People & Guests** | **People** ([Volunteers](/screens/volunteers) with [DBS Checks](/screens/dbs-checks)), [Families](/screens/families), [Guest Pastors](/screens/guest-pastors), [Registrations](/screens/registrations) with [Reception](/screens/reception), [Staff Rota](/screens/staff-rota) |

- A page you may not open is not in your menu, and a heading with nothing under it is not drawn.
- The [Service Planner](/screens/service-planner) is reached from the Calendar. It has its own place in the menu only for somebody who may open it and not the Calendar.
- [Settings](/settings/hall) is in the account menu, not in the bar.

### Pages that share one entry

Some pages are one entry in the menu, shown above with the word "with". When you open one, a row of tabs at the top of the page switches between them. Only the tabs you may open are there. With one left there is no row at all, and the entry takes that page's name.

## The account menu

Press your initials. Press again, press anywhere else, or press Escape to close it.

| What you see | What it does |
|---|---|
| Your name, with a word for your role | The most senior role you hold: **Admin** (the Owner as well), **Pastor**, **Overwatch**, **Team Head** or **Assisting Head**. Anybody with none of these reads **Team Member** |
| Your email address, and your age if your birthday is on file | To read |
| **Appearance**: **Light**, **Dark**, **Auto** | The colours of the app on this device. Auto follows the phone |
| **Teams**: **Dot**, **Gradient** | How each team's colour is drawn beside its name, on this device |
| **Pinch to zoom** | Lets the page be pinched larger, on this device. Off unless you turn it on |
| **Reload** | Starts the app again. If a new version has come down, it opens the new one |
| **Video tutorial** | Opens the church's video in a new tab, if one has been set |
| **Settings** | Goes to [Settings](/settings/hall) |
| **Preview as** | Shows the app as somebody else sees it, for the Owner and Admins |
| **Take the tour** | Starts [the tour](/screens/tour-and-news) from the beginning |
| **Log out** | Asks first |

**Log out** opens **Sign out?** with "You'll need your email and password to get back in. Anywhere else you're signed in stays signed in." The buttons are **Stay signed in** and **Yes, sign out**. Signing out also forgets what was last chosen from the search on that device.

## Preview as

The Owner or an Admin can see which pages and buttons another kind of person gets, without borrowing their phone.

**Preview as** unfolds to **Church Member**, **Team Member…**, **Team Coordinator…**, **Assisting Head…**, **Team Head…**, **Overwatch** and **Pastor**, and for the Owner **Admin**. The four that end in dots ask which team first, for example **Head of which team?**, with **Back** to go back a step. Choosing one takes you to the Dashboard.

While a preview is on, an orange strip stands at the very top of every page:

> **Previewing as the Head of (team).** Pages and buttons are what they would get; the data is still read with your own access, so lists can show more than theirs would. Anything you save is saved for real, as you.

**Exit preview** is on the strip and leaves you on the page you are on. It is in the account menu too, under **Previewing as**, and there it takes you to the Dashboard.

:::caution
A preview is for looking. A button pressed in a preview really does what it says, and it is recorded under your own name.
:::

The preview belongs to the browser tab it was started in. It survives a reload and ends when the tab is closed. While it is on, the cards that would ask you things (finish setting up, check your phone number, what is new) stay away. More is on [Previews](/access/previews).

## Pull to refresh, and staying up to date

Pulling a page down does nothing. The app does not need it, for three reasons:

1. While the app is open, the database tells it when something changes, and the page reads that part again by itself. A change usually shows within a second or so.
2. When you come back to the app after being away, it reads the page again.
3. **Reload** in the account menu starts everything afresh.

To save data and battery, the app stops listening one minute after it goes out of sight. When it is back in front, it listens again and checks everything it is showing.

```mermaid
flowchart TD
  A["Somebody saves a change"] --> B["The database says which list moved"]
  B --> C{"Is your app in front of you?"}
  C -->|"Yes"| D["Your page reads that list again"]
  C -->|"No, for over a minute"| E["Nothing is sent"]
  E --> F["You come back"]
  F --> G["Your page reads everything again"]
```

What is sent is only the name of the list that changed, never what was written. Each app then asks for it, and the database answers with what that person may see. More is on [Live updates](/database/live-updates).

## Who is online

Beside people's names, almost everywhere in the app, there is a small sign:

| Sign | Meaning |
|---|---|
| A filled green dot | **Online**: they have the app open in front of them, or did within the last minute |
| An empty grey ring | **Offline** |
| Nothing | This phone cannot tell, because it has no signal or has not connected yet |

- The sign also appears after a name inside a sentence, such as "Approved by (name)".
- A name that two people share gets no sign where the app has only the words to go by, because it cannot say which of them is meant.
- On a [person's page](/screens/person) the sign has the word beside it.
- Everybody signed in sees it. There is no setting to hide yourself.
- Nothing is stored. There is no record of when somebody was last online.

## Messages above the page

### The church's notices

A notice is a box at the top of every page for as long as it is true. They are written in [App Notices](/settings/app-notices).

| Kind | Colour | Can you put it away? |
|---|---|---|
| **Notice** | Blue | With the cross, if the writer allowed it |
| **Warning** | Orange | No |
| **Maintenance** | Orange | No. It also says when the app will close and open |

The heaviest is on top: maintenance, then warnings, then notices, and the newest first within each. A notice you put away stays away on that device, unless it is changed afterwards. Notices start and stop by the clock without anybody pressing anything.

### Alerts

An alert stops the page. A card in the middle says **From the church** or **From your team**, the message, how long ago it was sent, and **Okay**. The app looks for new ones every minute. If there are several, it says how many come after this one. Only **Okay** puts it away, not Escape and not a tap outside.

Pressing **Okay** marks it as read, and it does not come back on any device. If you are offline it cannot be marked, so it stays until the signal is back.

### A new logo or name

On a device where the app is installed, a box headed **This device** says when the church has changed the app's icon or name, and what that device will do about it. An Android phone usually changes it by itself within a day or two. A computer usually offers the change within a day, as **Review app update** in the menu at the top of its window. An iPhone or iPad never does, so the box has **Show me how** with the steps for removing the app and adding it again. Some other browsers need the same. **Got it**, or the cross, puts the box away until the next change.

### Cards that may open by themselves

| Card | Who gets it | More |
|---|---|---|
| The tour | Somebody new, or somebody the church has sent it to | [Tour and news](/screens/tour-and-news) |
| **A few things are left to set up** | Somebody the church has asked to finish setting up | [Onboarding](/settings/onboarding) |
| **Check your phone number** | Somebody whose saved number has no country code. **Save number** keeps it, **Not now** asks again next visit | [Profile](/settings/profile) |

The last two wait for the tour to finish. The setting up card also waits while a new version is ready to load, and goes away by itself once nothing on it is left to do.

## Messages near the foot

### No signal

When the phone loses its connection, a small rounded notice with an orange dot appears at the foot of the screen, over the bottom bar:

| Words | When |
|---|---|
| "Offline. You can read what's here; nothing saves until the signal is back." | Nothing is waiting |
| "Waiting for signal: 2 changes are held until it is back. Keep the app open." | You pressed something that could not be sent yet |

What was already on the page stays and can be read. A change made without a signal is not lost: it is held in the open app and sent when the signal returns. Closing the app loses it.

```mermaid
flowchart TD
  A["You save something with no signal"] --> B["It is held in the open app"]
  B --> C["The app says it is waiting"]
  C --> D{"Signal back, app still open?"}
  D -->|"Yes"| E{"Did it save?"}
  E -->|"Yes"| F["The app says it is saved"]
  E -->|"No"| G["The app says to check it and try again"]
  D -->|"App was closed"| H["The change is gone"]
```

| Message | When | How long |
|---|---|---|
| "No signal. This is waiting, and saves when the signal is back. Keep the app open." | At the moment of pressing | 10 seconds |
| "The signal is back, and what was waiting is saved." | All of it went through | 5 seconds |
| "The signal is back, but a change that was waiting did not save. Check it and try again." With more than one it says how many | Something was refused | 8 seconds |

A few things are refused at once instead of being held, because sending them late would be wrong. An [alert to people](/settings/send-an-alert) is one, and so are posting a church update, and sending out or changing a poll.

### A new version

The app looks for a new version every two minutes while it is open, and when you come back to it. When one has been downloaded, a small pill stands above the bar: **New version ready**.

| Button | What it does |
|---|---|
| **Reload** | Opens the new version. It takes a moment, because it is already on the phone. It says **Reloading…** |
| **Show details** | Opens **What's new**, with the changes you have not been told about, or "Fixes and small improvements. Nothing you need to learn." **Done** closes it |
| **Later** | Puts the pill away until you next come back to the app |

It never reloads by itself in the middle of what you are doing. An app that is closed and opened again takes the new version on its own. After an update, a pill says **The app was updated**, with **Show details** and **Dismiss**, once for each person. See [Tour and news](/screens/tour-and-news).

If the app is ahead of its database for a few minutes during an update, a page saying so takes over. See [Closed, blocked, updating](/screens/closed-blocked-updating).

### Toasts

A toast is a short line that says something happened, such as "Saved", and goes away by itself. It is dark with a tick, or red with a warning sign when something failed.

| Part | What it does |
|---|---|
| The ring with a number | Counts down the seconds left. Press it to put the toast away |
| Sliding it to either side | Puts it away |
| A finger or the mouse on it | Stops its clock, so it can be read. It runs on when you let go |
| **Undo**, on some | Takes the thing back |

A toast stays 3 seconds out of the box. The church can choose from 2 to 20 seconds in [General](/settings/general). One with **Undo** on it, or one about something that went wrong, keeps its own longer time when that is longer. After a delete, **Undo** is there for at least 10 seconds. The same words twice replace each other, and at most three with something to press are kept at once.

**Undo** on a toast is offered after these:

| Page | What it takes back |
|---|---|
| [Expense Claims](/screens/expense-claims) | A claim withdrawn or deleted |
| [Call Requests](/screens/call-requests) | A request deleted |
| [Pastor's Diary](/screens/pastors-diary) | An entry deleted, or days taken out of a repeat |
| [Guest Pastors](/screens/guest-pastors) | A pastor or a visit removed |
| [Registrations](/screens/registration-event) and [Reception](/screens/reception) | A check-in, a payment mark, a walk-in and other changes to one booking |

The first four also wait under **Recently deleted**, 30 days out of the box, so missing the toast loses nothing. If **Undo** cannot put it back, the app says **It could not be put back from here. Find it under Recently deleted.** See [Recently deleted](/data/recently-deleted). The stage plan has its own Undo button on its page.

## A page's access and settings

At the foot of every page is a folded card named after it, such as **Calendar: access and settings**. It holds what [Settings](/settings/hall) has about that one page, so the Owner can see and change it without leaving.

| What you see | What it does |
|---|---|
| The heading, and a line under it | Opens and folds the card. The line says what is inside: **Who can open this page, what each role may do on it, and its settings**, or the part of that which is there |
| Who can open the page, and what each role may do on it | The same rules as **By page** in [Access & Privileges](/settings/access-and-privileges), for this page only, saved with the same **Save permissions** |
| The page's own settings | The same as its card on [Page by Page](/settings/page-by-page), with links to the other rooms of Settings that are about it, saved with **Save settings**. Left out where a page has none |
| **Changes here are not saved yet.**, in orange | The card was folded with something in it still to save |

- It is on every page that has a place in the list of pages. A page under another carries that page's card: one team's page shows **Teams**. Settings has none.
- **Who sees it.** The right is `app.page_controls`, **See each page's access and settings at the foot of the page**. It starts at No for everybody, an Admin too, and only the Owner can give it, to a role or to one person by name.
- **It shows, and does not let anybody change more.** The access half is there only for somebody who also has `app.permissions`, and the settings half only for somebody who also has `settings.pages`.
- There is one editor. A change made here is the same change in Settings.
- Leaving the page with something not saved asks first: **Leave this page?** with "The access or settings you changed at the foot of this page are not saved. Leaving now discards them."

## Your file is ready

When somebody who may email exports makes one, the app asks what to do with it. The heading is **Your file is ready**, with the file's name and size.

| What you see | What it does |
|---|---|
| **Download** | Saves the file on the device, and closes |
| **Email it to** | Takes up to 10 addresses |
| **Email it** | Sends the file as an attachment, from the church's own address |
| **Close** | Does neither. The file is gone, and can be exported again |

For everybody else the file downloads at once, with no question. Everything about it is on [Emailing a file](/data/exports#emailing-a-file).

## Leaving a form with unsaved changes

On the longer forms, going to another page before saving opens **Leave this page?** with "Your changes here haven't been saved yet. Leaving now discards them." The buttons are **Cancel** and **Discard changes**. Closing the tab brings up the browser's own question instead.

## Windows that open over a page

Every dialog behaves the same way:

- The page behind it is dimmed and does not scroll, and goes back to where it was.
- Tapping outside it closes it, unless it has to be answered, as an alert has.
- Escape closes the one on top, and only that one. With a menu open inside it, Escape closes the menu first.
- With a keyboard, Tab stays inside it. When it closes you are back where you were on the page.
- Most have a cross at the top right of the screen, which stays there however long the form is.

## Colour and season

Each part of the app is lit with its own soft colour behind the page: blue for the Dashboard, services, the rota and church updates, green for availability, checklists, registrations, giving, purchases, calls and church feedback, indigo for teams, people, messages, polls and Settings, and orange for inventory and issues. If the church has turned on a season in [App look](/settings/app-look), small shapes drift behind the page. On a device set to show less motion they stand still.

## When a page cannot be shown

| What you see | Why | What to press |
|---|---|---|
| **Page not found**, with **Error 404** and the address | Nothing is at that address | **Back to the Dashboard**, or **Go back** if there is a page to go back to |
| **This page couldn't be loaded** | The app was updated since it was opened, or the connection dropped. The app has already tried reloading once by itself | **Reload the app**, or **Back to the Dashboard** |
| **This page ran into a problem** | Something in the page failed. It is reported to the church by itself, with a short reference to read out. **Technical details** unfolds to what failed | **Back to the Dashboard**, or **Try again**. On the Dashboard itself, **Reload the app** |
| A red strip with a reason, on part of a page | One list could not be read | **Try again**, which reads everything on the page that failed, or **Dashboard** |
| **Can't reach the server** | The app could not check who you are | **Try again**, or **Clear this app's data and reload** |
| **Loading…** for more than five seconds | Something is slow | The page then offers **Clear this app's data and reload** |

**Clear this app's data and reload** throws away the copy of the app on that device and signs you out. Light or dark and the other choices for that device stay. Nothing saved in the church's records is touched. Reports of failed pages are in [App Health](/settings/app-health).

Somebody who opens a page that is closed to them is taken to the Dashboard with no message.

## What is kept, and where

| What | Where | For how long |
|---|---|---|
| The menu's arrangement and names | The database, one for the whole church | Until changed. See [Settings table](/database/settings-table) |
| Notices | The database | See [Platform](/database/platform) |
| Light or dark, team colours, pinch to zoom | This device | Until changed |
| Notices you put away (the last 50) | This device | Until the browser's data is cleared |
| A preview | This browser tab | Until it is closed |
| Who is online | Nowhere | Known only while it is happening |
| Changes waiting for a signal | The open app | Until sent, or the app is closed |

## Settings that change the frame

| Setting | What it changes |
|---|---|
| [Menu](/settings/menu) | The order, headings and names in the bar and in **More**. A page's name can be up to 30 letters |
| [Access & Privileges](/settings/access-and-privileges) | Which pages each person finds there, who has the card at the foot of the page, and who may email an export |
| [App logo](/settings/app-logo) | The mark at the top left, and the installed icon |
| [App look](/settings/app-look) | How the app is drawn for everybody who has not chosen a look of their own. Colour and season are each person's own, in [Appearance](/settings/appearance) |
| [General](/settings/general) | How long a toast stays, and how long deleted things can be put back |
| [App notices](/settings/app-notices) | The boxes at the top of pages |
| [Video tutorial](/settings/video-tutorial) | The line in the account menu |

A page added to the app later takes its place under the heading it was made for. If the church has no heading of that name, it goes at the top.

## Where it lives in the code

- `frontend/src/components/AppShell.tsx`
- `frontend/src/components/DockNav.tsx`
- `frontend/src/components/QuickNav.tsx`
- `frontend/src/components/PageTabs.tsx`
- `frontend/src/components/AccountMenu.tsx`
- `frontend/src/components/ViewAsBanner.tsx`
- `frontend/src/components/PwaBanners.tsx`
- `frontend/src/components/UpdateNotice.tsx`
- `frontend/src/components/FloatingNotice.tsx`
- `frontend/src/components/WhatsNew.tsx`
- `frontend/src/components/Toaster.tsx`
- `frontend/src/components/Named.tsx`
- `frontend/src/components/AppNoticeBanner.tsx`
- `frontend/src/components/AlertBanner.tsx`
- `frontend/src/components/AppIdentityNotice.tsx`
- `frontend/src/components/InstallApp.tsx`
- `frontend/src/components/UnsavedChangesGuard.tsx`
- `frontend/src/components/PageControls.tsx`
- `frontend/src/components/FileOffer.tsx`
- `frontend/src/components/ErrorScreen.tsx`
- `frontend/src/components/ProtectedRoute.tsx`
- `frontend/src/components/PageGate.tsx`
- `frontend/src/lib/navItems.ts`
- `frontend/src/lib/navLayout.ts`
- `frontend/src/lib/dockWindow.ts`
- `frontend/src/lib/useLiveData.ts`
- `frontend/src/lib/online.ts`
- `frontend/src/lib/heldSaves.ts`
- `frontend/src/lib/toast.ts`
- `frontend/src/lib/giveFile.ts`
- `frontend/src/lib/pageSettings.ts`
- `frontend/src/lib/recycleBin.ts`
- `frontend/src/lib/pwa.ts`
