---
title: The tour and what is new
description: The guided tour, the guides on single pages, the note about what has changed in the app, and the list of things left to set up.
sidebar:
  order: 53
---

These are the parts of the app that explain the app. They open over whatever page you are on: the guided tour, the notes about what is new, the list of things left to set up, and a small card that checks your phone number. None of them has an address of its own. What the church sends out is sent from [Settings › Onboarding](/settings/onboarding), at `/settings/onboarding`.

| Part | What it is for | When it opens |
|---|---|---|
| The tour | A walk round the pages you can open | The first time you open the app, when you gain new pages by joining a team, when the church sends it, or when you ask for it |
| A guide | One job, walked through on its own page | When you press **How it works** on that page |
| What is new | What has changed in the app since you last looked | After the app has been updated |
| Things left to set up | What still needs doing on this phone | When the church has asked you to finish |
| Check your phone number | Puts a country code on an older number | Once a visit, until the number has one |

## Who can open it

Everybody signed in: the Owner, Admin, Overwatch, Pastor, Team Head, Assisting Head, Team Coordinator, Team Member and Church Member. There is no right for it. Somebody signed out gets none of these, except the pill that says a new version is ready.

What each person is shown follows what they may open. The tour leaves out every step about a page or a room in Settings that is closed to you, and the notes about what is new leave out the pages and rights you do not have.

## Who can do what

| What | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Take the tour, skip it, take it again | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | None needed |
| Read what is new | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | None needed |
| Send the tour to people | Yes | Yes | No | No | No | No | No | No | No | `people.onboard` |
| Ask people to finish setting up | Yes | Yes | No | No | No | No | No | No | No | `people.onboard` |
| See who has set up what | Yes | Yes | No | No | No | No | No | No | No | `people.onboard` |

That is how it is out of the box. The Owner can change `people.onboard` in [Access & Privileges](/settings/access-and-privileges). A Team Head, Assisting Head or Team Member can be given it for their own team only, and then they see and send to that team only. The database checks this for every person on the list, so a list with one person outside your reach is refused whole.

## The tour

### When it starts

It starts by itself when all of these are true:

- the [joining form](/screens/joining-form) is done;
- the app knows your teams and which pages are open to you;
- you are not looking at the app as somebody else ([previews](/access/previews));
- there is a chapter you have not seen, or the church has sent the tour since you saw it.

If the app is already open when one of these becomes true, the tour starts there and then. It starts each chapter by itself only once in each visit.

**Take the tour**, in the menu under your initials, starts the whole of it at any time, seen or not.

```mermaid
flowchart TD
  A["You open the app"] --> B{"Is the joining form done?"}
  B -- "No" --> C["The joining form first"]
  B -- "Yes" --> D{"Has the church sent the tour since you saw it?"}
  D -- "Yes" --> E["The whole tour for your standing"]
  D -- "No" --> F{"Is there a chapter you have not seen?"}
  F -- "Yes" --> G["Only those chapters"]
  F -- "No" --> H["No tour"]
  E --> I["Each chapter is marked seen when you finish or skip it"]
  G --> I
```

### Which chapters you get

The tour is a ladder. You get the chapters for your own standing and for every one below it. Team Heads and Assisting Heads count the same. A person on a team counts as a Team Member here, whatever other role they have.

| Chapter | Who it is for | Its steps |
|---|---|---|
| **Welcome** | Everybody | The welcome, **How a Sunday works here** |
| **Finding your way** | Everybody | The bar at the bottom, the search, what wants you, your account, the dashboard, saying whether you are at church, a notice from the church |
| **What's on** | Everybody | Calendar, planning a service, Church Updates, Polls, Stage Layout, Giving, Prayer Requests, Call Requests, Church Feedback, Feedback, your profile, your account, and finding a team if you are not on one |
| **Your Sunday** | On a team | Availability, Team Rota, your sessions, clocking in, Checklists |
| **Your team** | On a team | Teams, Set Lists, Songs, Countdown, Inventory, Debriefs, Issues |
| **Talking** | On a team | Message Board, Team Chat |
| **Events, families, DBS, claims and the diary** | Whoever may open any of them | Registrations, Reception, who works the door, Families, DBS Checks, Expense Claims, Purchase Requests, Church Card Tracker, Register newcomers, Newcomers by day, Newcomers list, Church Staff Rota, Pastor's Diary |
| **Leading a team** | Team Head or Assisting Head | Building the rota, chasing answers, Ready for service, call times, who has arrived, Arrivals, Guest Pastors, Giving Records, your team's page, sending an alert |
| **Running the app** | Admin | Settings, Access & Privileges, General, Page by Page, Menu, Onboarding, Clock In, Volunteers, emailing an export, Teams, previewing as somebody else |
| **The Owner's keys** | Owner | The contact book, ownership, everyone's feedback, everyone's church feedback, the settings at the foot of every page, previewing as an Admin, App Notices, App Health, App Look, the app's mark, the video tutorial, Documentation, Check all, Erase Data |

A chapter with nothing left in it for you is not shown. When you are added to a team, the team chapters are new to you, so they open by themselves, at once if the app is open.

A step is 60 words at most. A step that is added to a chapter you have already seen is not shown to you until the church sends the tour again or you start it yourself.

### The welcome

The first card says **Welcome,** and your first name, or only **Welcome.** if the app does not have one. When the tour started by itself, paper confetti falls. It falls again on the last card of every tour. The second, **How a Sunday works here**, says "Three things, and that is all of it.":

1. **Say if you can serve**
2. **Know when to be there**
3. **Work the list on the day**

### The card

The tour goes to each page by itself, puts a ring round the thing it is talking about, and dims the rest. Nothing under the dimming can be pressed while the tour is on. On a phone the card sits at the top or the bottom, out of the way of the thing it points at.

| What you see | What it does | When it shows |
|---|---|---|
| The chapter and "Part 2 of 5" | Where you are. The last card says **That's the tour** instead | On every step |
| "7/24" | Which step, of how many | On every step |
| The title and the words | What the page is for. Long words scroll inside the card | On every step |
| **Back** | The step before | From the second step |
| **Skip** | Asks **Skip what?** | On every step |
| **This part** | Leaves the rest of this chapter and goes to the next. In the last chapter it goes to the end | After **Skip** |
| **The whole tour** | Leaves all of it | After **Skip** |
| **Keep going** | Back to the step you were on | After **Skip** |
| **Next** | The next step | On every step |
| **That's the tour.** and **Done** | The end. It says "You can take it again any time from the menu under your initials. Everything in it is live for you now." **Back** goes to the last step | After the last step |

The left and right arrow keys go back and forward, and on the last card the right one closes the tour. Escape asks **Skip what?**, and pressed again goes back to the step.

If the thing a step is about is not on the page (there may be no rota yet), the ring goes round the page's title, or the card stands in the middle of the screen. The ring goes to the title after about a second. The tour never waits more than 4 seconds.

### Skipping and coming back

A chapter is marked seen when you finish it or skip it. If you close the app halfway, the tour starts next time at the chapter you had not finished. If you skip all of it, a message says "Tour skipped. Take it any time from the menu under your initials."

## Guides on single pages

A guide looks like the tour, but it is about one job. There is one: **How it works** on [Expense Claims](/screens/expense-claims), called **How to raise a claim**.

It has eight steps: **Whose claim it is**, **What you spent**, **The receipt**, **More than one thing**, **Where to pay it**, **Confirm it is true**, **Send it**, and **Then it is approved and paid**. It opens the claim form for you to look at. Nothing is typed, sent or saved.

Its buttons are **Back**, **Close**, **Next** and **Done**, and Escape closes it. It ends with **That's all of it.** and "Press How it works on this page whenever you want to be walked through it again." It is never marked as seen, so it is there every time.

## What is new

### After an update

A small pill above the bar says **The app was updated**. It comes once for each person, whichever device they use.

| Button | What it does |
|---|---|
| **Show details** | Opens the **What's new** sheet |
| **Dismiss** | Puts it away. The same news is not offered again |

It waits its turn. It does not show during the tour, before the joining form is done, while you are previewing as somebody else, or while a newer version is waiting. It does not show at all when nothing in the update is about a page you can open or a right you hold.

### The What's new sheet

| What you see | What it does | When it shows |
|---|---|---|
| **What's new** | The heading | Always |
| A note: its date, title, one line, and up to a few points | Says what changed | Up to five, newest first |
| A button on a note | Closes the sheet and opens the page the note is about | When the note is about a page, and the version is already on your device |
| "And 3 earlier changes." | How many more there are | When there are more than five |
| "Fixes and small improvements. Nothing you need to learn." | There is no note for you | When a new version has nothing to tell |
| **Done** | Closes the sheet. Pressing outside it does the same | Always |

The notes are written with each change to the app and are part of the app itself. The church cannot write or edit them. There is no page of old notes: once you have been told, the note is not offered again. To tell people something in the church's own words, use a [church update](/screens/church-updates) or [App Notices](/settings/app-notices).

### Before an update

When a newer version is ready while the app is open, the pill says **New version ready**.

| Button | What it does |
|---|---|
| **Reload** | Takes the new version. It says **Reloading…** meanwhile |
| **Show details** | Opens the same sheet with the notes of the version that is waiting, before you take it. These have no page buttons, and having read them you are not told again after the reload |
| **Later** | Puts the pill away until you next come back to the app |

The app does not reload by itself to take a new version while you are using it. The one exception is a page that can no longer be fetched because a newer version has replaced it: then the app reloads once, to get the page. Closing the app and opening it again also takes the new version. Somebody signed out sees this pill too, with the newest three notes.

## Things left to set up

When the church asks you to finish setting up, a card opens over the page the next time you open the app, about a second and a half after the page. If the app is open already, it opens straight away, unless you have put the card away in this visit.

It is headed **A few things are left to set up**, and says: "The church has asked you to finish these on this phone. None of them stops you using the app — but each one is why something works on a Sunday."

It lists only what is left on the phone in your hand:

| Line | Button | What the button does |
|---|---|---|
| **Take the tour** | **Start the tour** | Closes the card and starts the tour |
| **Allow location** | **Show me how** | Opens `/location`, which shows how to allow it on your phone |
| **Turn on notifications** | **Turn on notifications** | The phone asks its own question, and the device is registered |
| **Turn on notifications**, when blocked | None | It says "They are blocked for this site. Your browser's site settings can undo that." |
| **Add the app to your home screen** | **Show me how** | Opens the steps for your phone and browser |

On an iPhone in a browser there is no notifications line. Apple only allows them once the app is on the home screen, and the home screen line says so.

**Not now**, or pressing outside the card, closes it for good on every device, until the church asks again. **Start the tour** and the location button only put it away for now: if something is still left, it is back the next time you open the app. The other two leave it open, and a line goes when its job is done. When nothing is left on the phone, it closes itself, and its line in the bell is marked read.

It waits until the joining form is done, while the tour is running, while you are previewing as somebody else, and while a new version is waiting.

### How to install the app

**Show me how** on the last line opens **Keep this on your home screen**. The same steps open from **Install app** at the top of every page, which is there until the app runs from the home screen.

| What you see | What it does | When it shows |
|---|---|---|
| **Install now** | The browser adds the app by itself | Only in a browser that can do it |
| **Steps for** and the name of your browser | The steps, one by one | Always |
| **Not this one?** | Opens a list of every phone, computer and browser there are steps for, so you can help somebody else. It then says **Never mind** | Always |
| The cross (**Close**) | Closes the steps | Always |

## Check your phone number

If your number has no country code, a card headed **Check your phone number** opens once in each visit. It waits for the tour, and never opens while you are previewing as somebody else. It says "Numbers now carry a country code, so a church with people from many places can ring them. Is this right?" and shows your number with a country beside it.

| Button | What it does |
|---|---|
| **Save number** | Works once the number is a real one for its country. Saves it and says "Phone number saved." It says **Saving…** meanwhile |
| **Not now** | Puts it away for this visit |

## Sending the tour, and asking people to finish

This is the room **Onboarding** in Settings, for whoever holds `people.onboard`. It is described in full in [Settings › Onboarding](/settings/onboarding).

### Send the tour

| Button | What it does |
|---|---|
| **Send to everyone** | Asks **Send the tour to everyone?** first, then sends it to every account |
| **Send to those ticked below** | Sends it to the people ticked in the table. With people ticked it says how many |

Each person but you gets a notification. The whole tour for their standing opens the next time they open the app, or straight away if it is open and has not toured them in this visit. It opens whether or not they have seen it. You are told **Tour sent to everyone** or how many people it went to.

### Getting set up

| Button | What it does |
|---|---|
| **Ask everyone not yet set up** | Asks **Ask everyone not yet set up?** first, then asks everybody who has something left |
| **Ask the people ticked below** | Asks those people. Anybody with nothing left is passed over |
| **Everyone**, **Something left**, **All done** | Choose which people the table lists |
| **Find somebody** | Narrows the table by name. It says **Nobody by that name.** when there is none |

When it is sent, it says how many people were asked.

The table has one line for each person and a tick for each thing done. The ticks are the app's own record and cannot be set by hand. The box beside a name only picks that person for the buttons.

| Column | What a tick means |
|---|---|
| Profile | Every question of the joining form is answered |
| Phone, Birthday, Marital, Status, Address, Emergency | Their phone number, date of birth, marital status, status in the UK, home address or emergency contact is on their profile. The table never says what it is |
| Tour | They have finished or skipped a chapter since the tour was last sent to them |
| Location | Their phone last said that location is allowed |
| Alerts | At least one of their devices is registered and working |
| App | The app was last opened from a home screen |

Under a name there can be a small line: when their details were completed, when the tour was sent and not yet opened, and when they were last asked.

Nobody has to be asked for missing details. Whoever has one missing is shown the joining form before the app opens.

An Admin also sees a link here to [Clock In's settings](/settings/clock-in), where the list of which phone and browser each person uses is, with buttons that ask people to allow location.

## What it tells people

| When | Who | What the notification says |
|---|---|---|
| The tour is sent | Each person it is sent to | "A tour of the app is waiting for you. It opens the next time you open the app." |
| People are asked to finish setting up | Each person who has something left | "A few things are still to do to finish setting up the app. Open it to see them." |
| People are asked to allow location, from Clock In's settings | Each person asked, or everybody whose phone does not allow it yet | "Please allow location for the app on this phone, so you can clock in on Sunday. Tap to see how." |

Whoever sends it is not told. The tour's line is not sent again within 6 hours while the first is unread, though the tour itself is. The other two replace the older line.

All of them go to the [bell](/screens/notifications-bell) and to the phone. No email is sent. What is new in the app sends nothing at all: it is only said inside the app.

## What is kept, and for how long

| What | How long |
|---|---|
| Which chapters you have seen, and when | As long as the account |
| When the tour was last sent to you, and by whom | As long as the account. Only the last time is kept |
| Which notes about the app you have been told | As long as the account |
| When you were last asked to finish setting up, by whom, and when you closed the card | As long as the account |
| Whether your phone allows location, what kind of phone and browser it is, and whether the app is installed | As long as the account |
| When you finished answering the joining form | As long as the account |

All of it is kept on the account and not in the browser, so a new phone does not start the tour again. It is read by you and by whoever may send you the tour. The first four are one row in the table `onboarding`, in [The database: dashboard](/database/dashboard).

## Settings that change this page

There is no switch that turns the tour or the notes off. These change what they show:

| Setting | Where | What it changes |
|---|---|---|
| Who may open each page | [Access & Privileges](/settings/access-and-privileges) | Which steps and notes a person gets |
| `people.onboard` | [Access & Privileges](/settings/access-and-privileges) | Who may send the tour and ask people to finish |

## When something goes wrong

| What you see | Why | What to do |
|---|---|---|
| The tour opens again though you finished it | The app could not save that you had seen it, or the church has sent it again | Finish or skip it while you are online |
| **Could not send the tour.** or **Could not send that.** | The database refused it, or there is no connection | Try again. If you may only send to your own team, tick only people on it |
| "Nobody to ask — they have nothing left" | Everybody ticked is already set up | Nothing |
| **Could not save your number.** | The number was not saved | Check the country and the digits, and try again |
| The setup card comes back | Something on it is still not done on this phone, or the church has asked again | Do it, or press **Not now** |

## Where it lives in the code

- `frontend/src/components/Tour.tsx`
- `frontend/src/lib/tour.ts`
- `frontend/src/lib/guides.ts`
- `frontend/src/lib/onboarding.ts`
- `frontend/src/components/WhatsNew.tsx`
- `frontend/src/components/ReleaseDetails.tsx`
- `frontend/src/components/UpdateNotice.tsx`
- `frontend/src/lib/releases.ts`
- `frontend/src/lib/latestReleases.ts`
- `frontend/build/releasesFile.ts`
- `frontend/src/components/SetupPrompt.tsx`
- `frontend/src/lib/gettingSetUp.ts`
- `frontend/src/components/InstallApp.tsx`
- `frontend/src/components/PhoneCheckDialog.tsx`
- `frontend/src/components/OnboardingCard.tsx`
- `frontend/src/components/LocationAccessCard.tsx`
- `frontend/src/lib/useStartTour.ts`
- `frontend/src/lib/useUnseenReleases.ts`
