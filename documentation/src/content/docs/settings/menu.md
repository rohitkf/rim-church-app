---
title: Menu
description: How the More menu is arranged for everybody, with its groups, their names, the order of the pages and what each page is called.
sidebar:
  order: 9
---

This room arranges the **More** menu for the whole church. You can move pages about, rename them, and make, rename, reorder or remove the headings they sit under. There is one menu for everybody. Nobody has an arrangement of their own. Its address is `/settings/menu`. In Settings it is the row **Menu**, "How the More menu is arranged, for everybody."

It never changes who can open a page. A page somebody cannot open is left out of their menu, wherever it is put here.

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

- One right opens the room and saves it: `settings.menu`. In [Access & Privileges](/settings/access-and-privileges) its row reads "Arrange the menu — its groups, their names, and the order of pages".
- The church can change it. The Owner can take it from Admins, and it can be given to another role, a team or one person by name.
- Somebody without it does not see the row. If they go to the address, they are sent to the front of Settings.
- The database checks the save again.

## Who can do what

| Action | Right | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Move a page, or a whole group | `settings.menu` | Yes | Yes | No | No | No | No | No | No | No |
| Rename a page or a group | `settings.menu` | Yes | Yes | No | No | No | No | No | No | No |
| Add or remove a group | `settings.menu` | Yes | Yes | No | No | No | No | No | No | No |
| Go back to the app's own menu | `settings.menu` | Yes | Yes | No | No | No | No | No | No | No |
| See the menu as arranged | None | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |

## What is on the page

At the top it says how it works: "Drag a page by its grip to move it, or rename it — the new name shows in the menu, the search box and on the page itself. A page that holds others as tabs has a second name, for its entry in the menu. Who can open each page does not change."

Under that is one long list. The headings are rows in it, and the pages under a heading belong to that group. Pages above the first heading stand at the top of the menu with no heading.

### A heading

| What you see | What it does | When |
| --- | --- | --- |
| A box with the group's name | Type to rename it. 40 letters at most. Left empty, it is saved as "Untitled" | Always |
| The up and down arrows | Move the whole group, with its pages, one place | The first group cannot go up, nor the last one down |
| The cross | Removes the group | Only when no page is left in it. Until then it says **Move its pages out first** |

**Add group** at the bottom puts a new heading, "New group", at the end of the list. Rename it, then drag pages under it.

### A page

| What you see | What it does | When |
| --- | --- | --- |
| The grip, on the left | Drag it to move the page, with a finger or a mouse. With the keyboard, choose the grip and press the up or down arrow | Always |
| The page's picture and name | What it is called now | Always |
| "was …" | The name the app gives it | The church has renamed it |
| A small label: **Teams**, **Heads**, **Admins** or **Owner** | Who may open it. It is only there to remind you, and cannot be changed here. On a phone it stands under the name | The page is not open to everyone |
| **Rename** | Opens a box for the name. 30 letters at most. Press Enter or Escape, or press somewhere else, to close it. What you typed stays. Left empty, the page goes back to the app's own name | Always |
| The arrow that turns back, **Call it … again** | Gives the page its own name back | It has been renamed |

### Pages that belong together

Some pages are one entry in the menu and are drawn as tabs inside it. They still have a row each here.

| The page | What its row says |
| --- | --- |
| The page that holds the others | "In the menu as …, with its tabs." It has a second button, **Rename entry**, for the name in the menu. The name of the page and the name of the entry can be different. A renamed entry also says "Was …", with an arrow that turns back, **Call the entry … again** |
| A page that is a tab of another | "A tab of …. In the menu on its own only for somebody … is closed to." |
| Service Planner | "Opens from …. In the menu only for somebody … is closed to." It opens from the Calendar |

These are the pages that come together out of the box:

| Entry in the menu | Pages in it |
| --- | --- |
| **Calendar** | [Calendar](/screens/calendar), and the [Service Planner](/screens/service-planner) opens from it |
| **Set Lists** | [Set Lists](/screens/set-lists), [Songs](/screens/songs) |
| **Chat** | [Messages](/screens/messages), [Team Chat](/screens/team-chat) |
| **Giving** | [Giving](/screens/giving), [Giving Records](/screens/giving-records) |
| **People** | [Volunteers](/screens/volunteers), [DBS Checks](/screens/dbs-checks) |
| **Registrations** | [Registrations](/screens/registrations), [Reception](/screens/reception) |

### The buttons at the bottom

| Button | What it does | When |
| --- | --- | --- |
| **Save menu** | Saves the arrangement for everybody. It reads **Saving…** while it works | Something has changed, and no two names are the same. Capital letters make no difference: "Songs" and "songs" are the same name |
| **Undo changes** | Puts the list back to what is saved | Something has changed |
| **Use the app's own menu** | Throws the church's arrangement away and goes back to the one the app comes with. It acts at once and does not ask | The church has saved an arrangement, and nothing is waiting to be saved |

:::caution
**Use the app's own menu** removes the church's names as well as its order. There is no undo for it.
:::

If you leave the page before saving, your changes are lost.

## How it works

```mermaid
flowchart TD
  A["You press Save menu"] --> B{"Do two groups, pages or entries share a name?"}
  B -->|"Yes"| C["The page says which, and nothing is saved"]
  B -->|"No"| D["The database checks the right"]
  D -->|"Not held"| E["Nothing is saved, and the page says so"]
  D -->|"Held"| F["The arrangement is kept for the church"]
  F --> G["Every open app reads it again"]
  G --> H["Each person's menu leaves out the pages closed to them"]
```

- **A new name reaches everywhere the app says the page's name**: the menu, the search box, the title of the page and the list in [Page by Page](/settings/page-by-page). The address of the page does not change, so old links and bookmarks still work.
- **A group with nothing in it for somebody is not drawn.** If every page in "Giving & Finance" is closed to a person, they do not see the heading.
- **A page added to the app later** goes under the heading the app would have given it, if the church still has a heading of that name. If not, it goes at the top. Nobody has to come here for a new page to appear.
- **A page taken out of the app** drops out of the saved arrangement by itself.
- If the saved arrangement could ever not be read, the app draws its own menu. It never draws none.

### The app's own menu

| Heading | Pages, in order |
| --- | --- |
| None, at the top | Dashboard, Calendar, Countdown |
| **Teams & Rota** | Availability, Team Rota, Checklists, Teams, Inventory |
| **Services** | Service Planner, Set Lists, Songs, Stage Layout, Issues, Debriefs |
| **Communications** | Church Updates, Messages, Team Chat, Polls, Church Feedback, Feedback |
| **Pastoral Care** | Prayer Requests, Call Requests, Pastor's Diary |
| **Giving & Finance** | Giving, Expense Claims, Giving Records, Purchase Requests, Church Card Tracker |
| **Attendance** | Arrivals, Clock In, Register newcomers, Newcomers by day, Newcomers list |
| **People & Guests** | Volunteers, Families, DBS Checks, Guest Pastors, Registrations, Reception, Staff Rota |

Settings is not in the list. It opens from the account menu, and cannot be moved or renamed.

## What it tells people

Nobody is sent a notification, a push or an email. Menus that are open change by themselves.

| Message | Why |
| --- | --- |
| **Saved — everybody's menu now looks like this.** | The arrangement was saved |
| **Back to the app's own menu.** | The church's arrangement was removed |

## What is kept, and for how long

- One arrangement is kept: the pages at the top, the groups with their pages, and the new names. It stays until it is changed or removed.
- The one before is not kept. To go back to it, you arrange it again by hand.
- It is part of the church's one row of settings. See [the settings table](/database/settings-table).

## Settings that change this page

| Setting | Where |
| --- | --- |
| Who may open each page, and so who sees it in the menu | [Access & Privileges](/settings/access-and-privileges), By page |
| Who may arrange the menu | [Access & Privileges](/settings/access-and-privileges) |

## When something goes wrong

| What you see | What it means | What to do |
| --- | --- | --- |
| **Two groups have the same name — give each its own.** | **Save menu** cannot be pressed until each has its own name | Rename one |
| **Two pages have the same name — give each its own.** | The same, for two pages | Rename one |
| **Two entries in the menu have the same name — give each its own.** | A page's name and the name of an entry, or two entries, are the same | Rename one |
| "No signal. This is waiting, and saves when the signal is back. Keep the app open." | You pressed the button with no signal. The save is held in the open app | Keep the app open. When the signal is back it says "The signal is back, and what was waiting is saved." or that the change did not save |
| **Could not reach the server. Check your connection and try again.** | The save got no answer, though the phone thought it had a signal | Look at your connection and press the button again |
| **Could not save the menu.** | The database refused the save for some other reason | Press **Save menu** again. The arrangement is still on the page |
| **The menu was not saved. Changing it is not open to you.** | You no longer hold any right to change settings | Ask the Owner, or whoever looks after Access & Privileges |
| **Changing that setting is not open to you.** | You hold the right to another room of Settings, but no longer this one | The same |
| The cross beside a group cannot be pressed | Pages are still in it | Drag them to another group first |
| Somebody cannot find a page you moved | They may not be allowed to open it, so it is not in their menu at all | Look at them by name in [Access & Privileges](/settings/access-and-privileges) |

## Where it lives in the code

- `frontend/src/components/NavLayoutCard.tsx`
- `frontend/src/components/DragHandle.tsx`
- `frontend/src/components/AppShell.tsx`
- `frontend/src/components/DockNav.tsx`
- `frontend/src/lib/navLayout.ts`
- `frontend/src/lib/navItems.ts`
- `frontend/src/lib/useDragReorder.ts`

In the database: the column `nav_layout` in the table `app_settings`, and the trigger `app_settings_guard_rooms`.
