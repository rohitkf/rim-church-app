---
title: Settings, the front page
description: The front page of Settings, every room behind it, who sees which room, and how to find one by searching.
sidebar:
  order: 1
---

Settings is where the app is adjusted. It is laid out as a hall with rooms off it: the front page, at `/settings`, lists the rooms you may open, and each room does one job at its own address. Some rooms are about you, such as your profile and what buzzes your phone. The others change the app for the whole church, and are only for the people given them.

There are three ways in: **Settings** in the round account menu at the top right of every page, the app-wide [search](/screens/search), and a link straight to a room.

## Who can open it

Everybody who is signed in can open the front page. There is no right for it, so it cannot be taken away. Somebody signed out is sent to the [sign-in page](/screens/sign-in).

What differs is which rooms are listed. Four rooms are always there for everybody. Each of the others belongs to a right, and is listed only for the people who hold it.

| Who | Rooms out of the box |
|---|---|
| Owner | All of them, always |
| Admin | All of them except App Look and Documentation |
| Overwatch | The four about themselves |
| Pastor | The four about themselves, and Call Requests |
| Team Head | The four about themselves |
| Assisting Head | The four about themselves |
| Team Coordinator | The four about themselves |
| Team Member | The four about themselves |
| Church Member | The four about themselves |
| Signed out | None |

- The church can change this. In [Access & Privileges](/settings/access-and-privileges) the right behind a room can be given to a kind of person, a team or somebody by name, and the room appears for them. The Owner can take a right away from Admins, and the room goes from their list.
- A right given to somebody by name can have an end date, and somebody can be kept from a right by name. The room comes and goes with it.
- **App Look** and **Documentation** are the exceptions. They are the Owner's only and are not in the grid of rights.
- **The page hides what you cannot open, and the database guards what is inside.** Each room's data has its own rules in the database, so a hidden room is not the only thing in the way.

## Who can do what

Each row is a room. "Yes" means the room is listed and opens.

| Room | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right that opens it |
|---|---|---|---|---|---|---|---|---|---|---|
| [Profile](/settings/profile) | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | None, everybody's |
| [Appearance](/settings/appearance) | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | None, everybody's |
| [Notifications](/settings/notifications) | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | None, everybody's |
| [Your account](/settings/your-account) | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | None, everybody's |
| [Access & Privileges](/settings/access-and-privileges) | Yes | Yes | No | No | No | No | No | No | No | `app.permissions` |
| [Overwatch](/settings/overwatch) | Yes | Yes | No | No | No | No | No | No | No | `settings.overwatch` or `app.permissions` |
| [General](/settings/general) | Yes | Yes | No | No | No | No | No | No | No | `settings.general` |
| [Menu](/settings/menu) | Yes | Yes | No | No | No | No | No | No | No | `settings.menu` |
| [Page by Page](/settings/page-by-page) | Yes | Yes | No | No | No | No | No | No | No | `settings.pages` or `app.permissions` |
| [Team Rota](/settings/team-rota) | Yes | Yes | No | No | No | No | No | No | No | `settings.rota` |
| [Giving](/settings/giving) | Yes | Yes | No | No | No | No | No | No | No | `give.edit` |
| [Stage Layout](/settings/stage-layout) | Yes | Yes | No | No | No | No | No | No | No | `settings.stage` or `app.permissions` |
| [Clock In](/settings/clock-in) | Yes | Yes | No | No | No | No | No | No | No | `settings.clockin`, `app.permissions` or `people.onboard` |
| [Reception](/settings/reception) | Yes | Yes | No | No | No | No | No | No | No | `reg.manage` or `app.permissions` |
| [Prayer](/settings/prayer) | Yes | Yes | No | No | No | No | No | No | No | `settings.prayer` or `app.permissions` |
| [Call Requests](/settings/call-requests) | Yes | Yes | No | Yes | No | No | No | No | No | `calls.oversee` or `app.permissions` |
| [Send an Alert](/settings/send-an-alert) | Yes | Yes | No | No | No | No | No | No | No | `msg.alert` |
| [App Notices](/settings/app-notices) | Yes | Yes | No | No | No | No | No | No | No | `settings.notices` |
| [Onboarding](/settings/onboarding) | Yes | Yes | No | No | No | No | No | No | No | `people.onboard` |
| [App Look](/settings/app-look) | Yes | No | No | No | No | No | No | No | No | None, the Owner's only |
| [App Logo](/settings/app-logo) | Yes | Yes | No | No | No | No | No | No | No | `settings.logo` |
| [Video Tutorial](/settings/video-tutorial) | Yes | Yes | No | No | No | No | No | No | No | `settings.video` |
| [Documentation](/settings/documentation) | Yes | No | No | No | No | No | No | No | No | None, the Owner's only |
| [Feedback](/settings/feedback) | Yes | Yes | No | No | No | No | No | No | No | `settings.feedback` |
| [App Health](/settings/app-health) | Yes | Yes | No | No | No | No | No | No | No | `settings.health` |
| [Erase Data](/settings/erase-data) | Yes | Yes | No | No | No | No | No | No | No | `settings.erase` |

Where two or three rights are named, any one of them opens the room. What somebody can change once inside may still depend on which one they hold, and the room's own page here says so.

A Team Head or Assisting Head may send an alert to their own team, by the right `msg.alert_team`. That right does not open **Send an Alert** in Settings.

## What is on the page

### The front page

| What you see | What it does | When it shows |
|---|---|---|
| **Settings** | The title | Always |
| **Pick a room. Each one does one job.** | The line under it | Always |
| A card with your initials in a circle, **Hi,** and your first name, your email address, and an arrow | Opens [your profile](/settings/profile). With no name to read, it says **Your profile** and the circle shows a question mark | Once your record has been read |
| Small headings: **You**, **Access**, **Church**, **Pages**, **Tools**, **The app itself** | Group the rooms | Only for a group with at least one room you may open |
| A row for each room: an icon in its own colour, the room's name, one line about it, and an arrow | Opens the room | Only for the rooms you may open |

A long email address wraps on to a second line. It is not cut short. The name **Erase Data** is red.

### The rooms, as the page names them

| Group | Room | Its line | Address |
|---|---|---|---|
| **You** | **Profile** | **Your name, how to reach you, and the dates we celebrate.** | `/settings/profile` |
| **You** | **Appearance** | **Light or dark, your look and colour, the season, and pinch to zoom.** | `/settings/appearance` |
| **You** | **Notifications** | **What buzzes your phone.** | `/settings/notifications` |
| **You** | **Your account** | **A copy of what is kept about you, and removing your account.** | `/settings/account` |
| **Access** | **Access & Privileges** | **Who can open each page, and who can do what.** | `/settings/access` |
| **Access** | **Overwatch** | **Which pages Overwatch sees, and what it may post or raise.** | `/settings/overwatch` |
| **Church** | **General** | **The church’s time zone, the bell, and how long deleted things can be put back.** | `/settings/general` |
| **Church** | **Menu** | **How the More menu is arranged, for everybody.** | `/settings/menu` |
| **Pages** | **Page by Page** | **Each page’s clocks, what it keeps and what it shows.** | `/settings/pages` |
| **Pages** | **Team Rota** | **Role tags, and how the Team Coordinator stands out.** | `/settings/rota` |
| **Pages** | **Giving** | **Links, a QR code and bank details for Tithes & offerings.** | `/settings/giving` |
| **Pages** | **Stage Layout** | **Which teams may draw the stage, and when layouts clear.** | `/settings/stage` |
| **Pages** | **Clock In** | **When it opens, how near counts, who sees it and who approves.** | `/settings/clock-in` |
| **Pages** | **Reception** | **Lock and unlock it, who works the door and what each may press.** | `/settings/reception` |
| **Pages** | **Prayer** | **Who reads private requests, asks people to pray, and runs prayer lists.** | `/settings/prayer` |
| **Pages** | **Call Requests** | **What a call can be about, and who a call can be handed to.** | `/settings/calls` |
| **Tools** | **Send an Alert** | **Interrupt everybody, a team, or a few people.** | `/settings/alerts` |
| **Tools** | **App Notices** | **A line at the top of every page for everybody: information, a warning, or maintenance that closes the app.** | `/settings/notices` |
| **Tools** | **Onboarding** | **Who has set up what — details, tour, location, notifications — and asking the rest. Send the tour.** | `/settings/onboarding` |
| **The app itself** | **App Look** | **How the app is drawn for everybody: nine looks to choose from.** | `/settings/look` |
| **The app itself** | **App Logo** | **The mark at the top of every page, and the installed app’s icon.** | `/settings/logo` |
| **The app itself** | **Video Tutorial** | **The link behind Video tutorial in everybody’s account menu.** | `/settings/video` |
| **The app itself** | **Documentation** | **Everything about the app written down: every page, right, email, table and what is kept.** | `/settings/documentation` |
| **The app itself** | **Feedback** | **How long settled feedback is kept.** | `/settings/feedback` |
| **The app itself** | **App Health** | **What has gone wrong: errors on people’s devices, timed jobs and notifications that failed.** | `/settings/health` |
| **The app itself** | **Erase Data** | **Clear the app back to an empty diary.** | `/settings/data` |

### Inside a room

Every room has the same frame round it.

| What you see | What it does | When it shows |
|---|---|---|
| **All settings**, with an arrow pointing left | Goes back to the front page | On a phone, a tablet and a narrow window |
| **Settings** at the top of a side list | Goes back to the front page | On a wide screen |
| The side list: the same groups and rooms, with the one you are in marked | Moves from room to room | On a wide screen. Lists only the rooms you may open. Erase Data is in red |
| The room's icon, name and one line | Says where you are | Always |

The browser's tab says the room's name and then Settings, for example "Menu · Settings".

### Finding a room by searching

The front page has no search box of its own. The search at the top of every page finds rooms, along with everything else in the app. Press **Search**, or Ctrl and K together (⌘ and K on a Mac).

- Each room you may open is found by its name and by its one line. It is also found by other words for it that are not shown, so typing "dark mode" finds **Appearance**.
- Rooms are listed under the heading **Settings**. A page comes before a room of the same name: "prayer" puts the page Prayer Requests above the room Prayer.
- The front page is found too, as **Settings**, with the line **Your account, and how the church’s app behaves**.
- Parts of [Access & Privileges](/settings/access-and-privileges), by person, by team and its history, have results of their own for the people who may open that room.
- A room you cannot open is not offered.

Capital letters and accents do not matter, the words can come in any order, and a small slip in a longer word is forgiven. [Search](/screens/search) has the rest.

## How it works

One list in the code holds every room: its name, its line, its icon, its address and the right that opens it. The front page, the side list and the search all read that list, so they always agree.

```mermaid
flowchart TD
  A["Somebody opens an address under /settings"] --> B{"Signed in?"}
  B -->|"No"| C["The sign-in page, then back to this address"]
  B -->|"Yes"| D{"Is it the address of a room?"}
  D -->|"No"| E["The front page"]
  D -->|"Yes"| F{"Does the room need a right?"}
  F -->|"No"| G["The room opens"]
  F -->|"Yes"| H{"Do they hold it, or another right that also opens it?"}
  H -->|"Yes"| G
  H -->|"No"| E
```

- The app waits until it has read somebody's rights before it turns them away, so a room given to one person by name still opens from a link. The room is blank for that moment.
- A room with something changed and not saved asks **Leave this page?** when you go to another room or another page. **Cancel** keeps you there with your changes, and **Discard changes** lets them go. Closing the tab brings up the browser's own question.
- A save that did not go through says why in the bar with **Save** in it, and what you changed stays as you left it.
- When the Owner or an Admin [previews the app](/access/previews) as somebody else, the list of rooms is that person's list.

### Older addresses

Links to earlier addresses still work.

| Address | Goes to |
|---|---|
| `/profile` | `/settings/profile` |
| `/settings/timings` and `/settings/retention` | `/settings/pages` |
| `/settings/display` | `/settings/pages`, at the Dashboard |
| `/settings/church` | `/settings/pages`, or to the Team Rota, Giving or Menu room when the link names that part |
| Any other address under `/settings` | The front page |

### Where a church-wide choice is found

Most plain choices, such as how long something is kept, are in **Page by Page**, under the page they change. Two rooms hold the plain choices that do not belong there: **General** has the time zone, the bell, how long deleted things can be put back, and what the privacy page says about who to ask, and **Feedback** has its one number. Bigger subjects, such as Clock In and Reception, have a room each. [Every value in the settings table](/database/settings-table) lists them all.

## What is kept, and for how long

The front page keeps nothing. Your name and email address on the card are from your own record, and the list of rooms comes from the rights you hold.

## When something goes wrong

| What happens | Why | What to do |
|---|---|---|
| A link to a room brings you to the front page | You do not hold the right for that room, or the address is not a room | Ask the Owner, or somebody who can open Access & Privileges |
| A room that was there has gone | The right was taken away, or you are previewing somebody else | Check for the preview bar, then ask the Owner |
| A room is blank for a moment | Your rights are still being read | Wait. It opens, or takes you to the front page |

## Where it lives in the code

- `frontend/src/pages/SettingsPage.tsx`
- `frontend/src/lib/settingsSections.ts`
- `frontend/src/lib/settingsCatalog.ts`
- `frontend/src/pages/ChurchSettingsRedirect.tsx`
- `frontend/src/App.tsx`
- `frontend/src/components/AccountMenu.tsx`
- `frontend/src/components/GlobalSearch.tsx`
- `frontend/src/lib/globalSearch.ts`
- `frontend/src/lib/searchMatch.ts`
- `frontend/src/lib/usePermissions.ts`
- `frontend/src/lib/permissions.ts`
