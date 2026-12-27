---
title: Search
description: One box over everything in the app, opened from any page, that finds pages, people, services, songs, equipment and messages.
sidebar:
  order: 51
---

The search is one box over everything. It is in the strip at the top of every page, and it opens over the page you are on. It finds places in the app, things with a name (people, teams, services, songs, equipment) and words somebody has written (messages, church updates, issues). It has no address of its own.

Choosing a result takes you there. The search itself changes nothing.

## Who can use it

Everybody signed in. There is no right for it. What it finds is different for each person, for two reasons:

- **The database** only gives each person the rows they may read. Something hidden from you never reaches the search.
- **The app** then leaves out any result whose page you may not open.

So a Church Member and an Admin who type the same word can see different lists.

| What it finds | Who finds it | Out of the box |
|---|---|---|
| Pages | Whoever may open the page | Follows [page access](/access/page-access) |
| Rooms in Settings | Whoever holds that room's key | Your own rooms for everybody. All the church's rooms for the Owner, most of them for an Admin, and **Call Requests** for a Pastor |
| People, opening on Volunteers | Whoever may open Volunteers (`page.volunteers`) | Owner, Admin |
| People, opening on a team they are on | Whoever may open Teams (`page.departments`) and not Volunteers | People on a team |
| People, by email address or phone number | Whoever holds `people.contacts` | Owner, Admin |
| Teams and roles | Whoever may open Teams | People on a team |
| Services, running orders and service templates | Whoever may open the Service Planner (`page.service_planner`) | Everybody |
| Songs in the library | Whoever may open Songs (`page.songs`) | Everybody |
| Events | Whoever may open the Calendar (`page.events`), for events they may see | Everybody |
| Equipment | Whoever may open Inventory (`page.inventory`), in every team's register | People on a team |
| Guests who speak or lead | Whoever may open Volunteers | Owner, Admin |
| Event registrations | Whoever may open Registrations (`reg.view` or another office right) | Owner, Admin, Pastor |
| Messages | Whoever may open Messages (`page.messages`) | People on a team |
| Team chat | Whoever may open Team Chat (`page.team_chat`), in the rooms they may read (`msg.chat`) | People on a team |
| Alerts already sent | Whoever may send one to any team (`msg.alert`) and open Messages | Owner, Admin |
| Church updates, polls | Whoever may open that page, for polls that are for them and not yet cleared | Everybody |
| Issues | Whoever may open Issues | People on a team |

"People on a team" is Team Members, Team Coordinators, Assisting Heads, Team Heads, Admins and the Owner. Overwatch finds what Settings › Overwatch leaves open to it.

It does not look in expense claims, purchase requests, giving, prayer requests, call requests, diaries, families, DBS details or private notes. Their pages are found by name, but what is in them is not.

## Opening it

| Way | Where |
|---|---|
| Press **Search** in the strip at the top | Any page |
| `⌘K` on a Mac, `Ctrl K` on other computers | Any page. The same keys close it again. Both work on either kind of computer; the button shows the one your keyboard has |

The box opens in the middle of the screen with the cursor in it. The page behind is dimmed and stays still.

## What is in the box

| What you see | What it does | When it shows |
|---|---|---|
| The field, with **Search** in it | Type here. The list changes with each letter | Always |
| **Clear** | Empties the field | When something is typed |
| `esc` | A reminder that Escape closes the box | On a computer |
| **Chosen lately** | The last six things you chose from the search | When nothing is typed, and you have chosen something before |
| **Forget these** | Empties that list | With **Chosen lately** |
| A sentence that starts "People, teams, services, kit, songs, messages" and ends "A few letters will do, in any order." | Says what can be found | When nothing is typed and nothing was chosen before |
| Headings with results under them | See [The results](#the-results) | When something matches |
| **Searching…** | Still reading, with nothing found so far | While it reads |
| **Still looking in what people have written…** | The names are done, the messages are still coming | While it reads |
| "Nothing matches "(your words)". Try fewer letters, or another word for it." | Nothing was found | When it has finished |
| "↑ ↓ to move · ↵ to open · esc to close" | The keys | On a computer, when there are results |

### Keys

| Key | What it does |
|---|---|
| Down and up arrows | Move along the list. Past the end it goes round to the start |
| Enter | Opens the marked result. The first one is already marked |
| Home and End | The first and last line, when nothing is typed |
| Escape, or a tap outside | Closes the box |

### The results

Each line has a name and, under it, something that tells it from others of the same name: a person's teams, a service's date, an item's tag and make. The letters you typed are underlined.

| Heading | Where choosing one goes |
|---|---|
| **Pages** | The page, by the name the church has given it |
| **Settings** | The room |
| **People** | [Volunteers](/screens/volunteers), already narrowed to that name, or a team they are on |
| **Teams** | The [team's page](/screens/team-page) |
| **Roles** | The page of the team the role belongs to |
| **Guests** | The guests on Volunteers |
| **Services**, **Running orders** | The [running order](/screens/running-order) |
| **Service templates** | [Service templates](/screens/service-templates) |
| **Calendar** | The [Calendar](/screens/calendar) |
| **Songs** | [Songs](/screens/songs), narrowed to that title, or the [set list](/screens/set-lists) it is on if it is not in the library |
| **Inventory** | The [item itself](/screens/inventory-team) |
| **Event registrations** | The [event](/screens/registration-event) |
| **Messages**, **Alerts** | The [message board](/screens/messages) |
| **Team chat** | That [team's room](/screens/team-chat) |
| **Church updates** | [Church Updates](/screens/church-updates) |
| **Polls** | [Polls](/screens/polls) |
| **Issues** | [Issues](/screens/issues), at that service |

At most five are listed under each heading. The heading with the best match comes first. A page comes before its own room in Settings when both match equally.

A few places inside a page have a line of their own: **Service templates**, **Settings**, and in Access & Privileges **Access, by person**, **Access, by team** and **Permissions history**.

Something that happens again and again is one line, not fifty. A weekly event or a session called "Worship" shows the next time it happens, and a session says how many more there are.

## How it works

### Three searches in one

```mermaid
flowchart TD
  A["You open the search"] --> B["The names of things are read once"]
  C["You type"] --> D["Pages and rooms, found at once"]
  C --> E["Names, found at once"]
  C --> F{"Three letters or more?"}
  F -->|"Yes, after a short pause"| G["The database looks in what people wrote"]
  F -->|"No"| H["Not asked"]
  B --> E
  D --> I["One list, best first"]
  E --> I
  G --> I
```

1. **Pages and rooms** come from the same lists the menu and Settings are drawn from, so a new page is in the search from its first day.
2. **Names** are read when the box opens and kept for five minutes. Up to 1,000 of each kind are held: the newest services, sessions and events.
3. **What people wrote** is asked of the database about a fifth of a second after you stop typing, from three letters up. It looks in messages, team chat, alerts, church updates, polls, issues, the words of songs, and the details of events.

If one of these cannot be read, the others still work.

### What counts as a match

| You type | What happens |
|---|---|
| Two words | Both must be there, in any order. They may be in different parts, such as a first name and a team |
| Capital letters or accents | Ignored, both ways |
| The start of a word | Counts for more than letters in the middle of one |
| A small slip | Forgiven: one wrong, missing, extra or swapped letter in a word of four to seven letters, and two in a longer one. Words of three letters or fewer must be right |
| The first letters of a name | Work: `tr` finds Team Rota |
| Part of a phone number | Four digits or more, with or without spaces, a leading 0 or +44. Only for people who hold `people.contacts` |
| A day, such as `30 nov` | Finds the service on it |
| An item's label number, tag or serial number | Finds the item. A number has to be exact |
| A page's old name | Still finds it after the church has renamed it |

In what people wrote, each word has to appear as it was typed. Slips are not forgiven there.

A match in a thing's name counts most, then the line under it, then hidden words such as "home" for the Dashboard or "roster" for the Team Rota. A match in something written counts for less than a good match in a name, and less the older it is. When two are equal, the nearest day comes first, and days to come before days gone.

## What is kept, and for how long

| What | Where | For how long |
|---|---|---|
| The last six things you chose | This device only | Until you press **Forget these** or sign out |
| The names read when the box opened | The open app | Five minutes |
| What you typed | Nowhere | It is gone when the box closes |

A line from a message, team chat, alert, update, poll or issue is never put in **Chosen lately**, so words somebody wrote are not left on the phone. If a page has since been closed to you, what you chose from it is left out.

The search keeps no list of its own in the database. It reads the tables behind each page: see [People](/database/people), [Teams](/database/teams), [Services](/database/services), [Songs](/database/songs), [Inventory](/database/inventory), [Calendar](/database/calendar), [Registrations](/database/registrations) and [Talk](/database/talk).

## Settings that change it

There is no setting for the search itself. These change what it finds:

- [Menu](/settings/menu): the names pages are found by.
- [Access & Privileges](/settings/access-and-privileges): which pages and rooms each person can open.
- [Overwatch](/settings/overwatch): what Overwatch can open.

## Search boxes on a page

Many pages have their own box above a list, such as **Find a team**. It is a different thing: it narrows the list on that page and does not look anywhere else. It forgives the same slips and takes words in any order. A line under it says how many were found, for example **3 teams found**, or **Nothing matches "(your words)". Try fewer letters.** A cross empties it. The box is left out when the list has only one thing in it.

## When something goes wrong

| What happens | What you see |
|---|---|
| No signal | Pages and rooms are still found, and names if they were already read. What people wrote is not |
| The database does not answer for one kind | That kind is missing from the list. There is no message, except that **Nothing matches** may stand there |
| Something was deleted after the names were read | Its page says it is not there, with a way back |
| A song, person or item is not found | Check the spelling of short words and numbers, which must be exact |

## Where it lives in the code

- `frontend/src/components/GlobalSearch.tsx`
- `frontend/src/lib/globalSearch.ts`
- `frontend/src/lib/searchMatch.ts`
- `frontend/src/lib/searchRecent.ts`
- `frontend/src/lib/shortcutKey.ts`
- `frontend/src/lib/navItems.ts`
- `frontend/src/lib/settingsSections.ts`
- `frontend/src/components/ListSearch.tsx`
- `frontend/src/components/SearchField.tsx`
