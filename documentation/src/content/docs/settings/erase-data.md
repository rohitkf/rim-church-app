---
title: Settings › Erase Data
description: Two buttons that delete the church's records for good, for starting again after trying the app out.
sidebar:
  order: 26
---

This room deletes the church's records so that you can start again, for example after trying the app out. There are two buttons: a smaller one that clears what was done, and a larger one that also clears the teams and the accounts. Its address is `/settings/data`. In the settings hall it is the red card **Erase Data** under **The app itself**, with the line **Clear the app back to an empty diary.**

:::caution
Neither button can be undone, and [Recently deleted](/data/recently-deleted) cannot bring any of it back. Take a copy of what you need first: see [Exports](/data/exports).
:::

## Who can open it

| Who | Out of the box |
|---|---|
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

- The right is `settings.erase`. In the grid it is the row "Erase the app’s data — Erase Data". The Owner can take it from Admins, or give it to anybody else, in [Access & Privileges](/settings/access-and-privileges).
- Somebody without it does not see the card, and the address takes them back to the settings hall.
- **The database enforces it.** Without the right it refuses with **Erasing the app's data is not open to you.**

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Clear activity | Yes | Yes | No | No | No | No | No | No | No | `settings.erase` |
| Clear everything | Yes | Yes, but see below | No | No | No | No | No | No | No | `settings.erase` |
| Remove the Owner's account | No | No | No | No | No | No | No | No | No | Nobody. It stays, whoever presses the button |

Somebody who is not the Owner is refused **Clear everything**, and nothing is deleted, when:

- a [purchase request](/screens/purchase-requests) has got as far as **Waiting for approval**, **Being bought** or **Bought**, because it is the church's record of what was approved, or
- somebody else is an Admin, and the Owner has taken "Take Admin away from somebody else" from the person pressing.

The Owner is not held up by either.

## What is on the page

At the top is a red strip: "For trying features out on a clean slate. These delete real records, and there is no undo."

| What you see | Kind | What it does |
|---|---|---|
| **Clear activity** | A tile with a red button of the same name | Opens the question **Clear activity?** |
| **Clear everything** | A red tile with a red button of the same name | Opens the question **Clear everything?** |

Each tile says in short what it does:

| Tile | Words |
|---|---|
| **Clear activity** | "Services and their running orders, rota, checklist progress, availability, attendance and the message board." and "Teams, roles, members, service templates and inventory all stay, so you can test again straight away." |
| **Clear everything** | "All of the above, plus every team, role, checklist, template, inventory item and every other account." and "Expense claims, giving records, registrations, guest pastors, the staff rota, songs and settings stay, and so do your own account and the Owner's. Any team made afterwards still comes with its Coordinator role." To the Owner it says only "your own account". Somebody who may not take Admin away also reads that it is refused while anybody else is an Admin |

After it has worked, a green line at the top says so:

| Message | After |
|---|---|
| **Activity cleared. Teams, roles, members, templates and inventory are untouched.** | Clear activity |
| **Cleared. Expense claims, giving records, registrations, guest pastors, the staff rota, songs and settings are still here, and so are your own account and the Owner's.** | Clear everything. To the Owner it says "and so is your own account" |

### The dialog Clear activity?

| Part | Words or use |
|---|---|
| Text | "This deletes every service and everything recorded against it, plus the message board. Teams, roles, members, templates and inventory are left alone. There's no undo." |
| **Cancel** | Closes it. Nothing is deleted |
| **Yes, clear activity** | Deletes. It says **Resetting…** while it works |

### The dialog Clear everything?

| Part | Words or use |
|---|---|
| Text | "This deletes every service, team, role, checklist, template, inventory item and account except" those that stay, then what else stays, and "There's no undo and no backup, so export anything you still need first." |
| "Type RESET to confirm" | A box. You have to type the word. Small letters are fine |
| **Cancel** | Closes it. Nothing is deleted |
| **Yes, clear everything** | Grey until the word is right. Then it deletes, and says **Resetting…** while it works |

Escape, a tap outside, or the cross closes either dialog and deletes nothing.

## How it works

```mermaid
flowchart TD
  A["A red button is pressed"] --> B{"Which one?"}
  B -->|"Clear activity"| C["Yes, clear activity"]
  B -->|"Clear everything"| D["Type RESET, then Yes, clear everything"]
  C --> E{"Does the database allow it?"}
  D --> E
  E -->|"No"| F["Refused. Nothing is deleted"]
  E -->|"Yes"| G["Activity is deleted"]
  G --> H{"Clear everything?"}
  H -->|"Yes"| I["Teams, templates, inventory and accounts are deleted"]
  H -->|"No"| J["Done. The app reads itself afresh"]
  I --> J
```

It is all or nothing. If any part of it fails, nothing is deleted at all.

Deleting a record also deletes what belongs to it. So both buttons take away more than the words on them name. The full lists are below.

### What Clear activity deletes

| Part of the app | What goes |
|---|---|
| Services | Every service, past and to come, with its running order, comments, notes and special call times, and its lines in **Live activity** on the [Dashboard](/screens/dashboard) |
| [Team Rota](/screens/team-rota) | Every place on the rota, every request to be let off, guests asked to serve, and who was named Team Coordinator for a service |
| [Availability](/screens/availability) | Every answer, and every request to change one |
| [Checklists](/screens/checklists) | The checklists of each service and who ticked what |
| [Team preparation](/screens/team-preparation) | What each team marked as ready |
| [Set lists](/screens/set-lists) and [stage layouts](/screens/stage-layout) | All those made for a service. The songs stay |
| [Debriefs](/screens/debriefs), [issues](/screens/issues) and [polls](/screens/polls) | Those that belong to a service |
| Attendance | All of it |
| [Messages](/screens/messages) | The message board |
| [Notifications](/screens/notifications-bell) | Everybody's bell is emptied |

Teams, roles, members, service templates, inventory, accounts, clock-ins and team chat stay. A service team that has no Team Coordinator role is given one again.

### What Clear everything deletes as well

| Part of the app | What goes |
|---|---|
| [Teams](/screens/teams) | Every team, its members, roles, role checklists, permanent places, chat, polls, issues and debriefs, requests to join it, and its own access rules. Guests come off the team, but stay on the list of guests |
| [Service templates](/screens/service-templates) | All of them |
| [Calendar](/screens/calendar) | Events that belong to a team. An event shared by several teams goes with the last of them |
| [Inventory](/screens/inventory) | Every item, its history, its papers and its categories |
| [Purchase requests](/screens/purchase-requests) | All of them |
| [Accounts](/screens/volunteers) | Every account except yours and the Owner's, with the person's details, DBS record, clock-ins, devices and choices |
| What people asked for | The [prayer requests](/screens/prayer-requests), [call requests](/screens/call-requests), [feedback](/screens/feedback) and [church feedback](/screens/church-feedback) of those accounts |
| [Pastor's diary](/screens/pastors-diary) | The diaries of those accounts, and the meetings they asked for |
| What those accounts sent or were given | [Alerts](/settings/send-an-alert) they sent, their place among those who give the final approval on checklists, and the addresses their claim emails go to |

### What stays, even then

| Stays | Note |
|---|---|
| All settings, the logo and the look | Nothing in the settings hall is put back to how the app ships |
| The rights of each role in [Access & Privileges](/settings/access-and-privileges) | Rights given to a team or a person go with that team or person |
| [Groups of teams](/screens/teams) | The names stay on the Teams page, with nothing under them. They can be deleted there |
| [Songs](/screens/songs) | The whole library |
| [Prayer lists](/screens/prayer-requests) | The lists stay, without the requests of the accounts that are gone |
| [Church updates](/screens/church-updates), [app notices](/settings/app-notices) and events for the whole church | They are not tied to a team |
| [Registrations](/screens/registrations) | Events, answers and tickets |
| [Expense claims](/screens/expense-claims) | They lose their link to the team and the person |
| [Giving records](/screens/giving-records) | All of them |
| [Guest pastors](/screens/guest-pastors) and the [staff rota](/screens/staff-rota) | All of them |
| The [church card's record](/screens/church-card) | The cards and every line. A name stays when its account goes |
| The [newcomers list](/screens/newcomers) | Everybody on it, and what the form says. The name of whoever registered somebody goes with that account |
| Invitations and [households](/screens/families) | A household loses the members whose accounts are gone |
| Uploaded files | Pictures and papers in the [file store](/data/files) are not touched by this room |

Repeating services are remembered too. The app fills them in eight weeks ahead, and it does not fill in again the weeks it has already done. So as the weeks go by, new services in the series start to appear again. After **Clear everything** they come with an empty running order, because the template is gone. To stop that, press **Stop repeating** on one of its services in the [Service Planner](/screens/service-planner) before you clear anything.

### People who lose their account

Everybody whose account is deleted loses their sign-in. To come back they have to be invited or sign up again. See [Sign up](/screens/sign-up).

## What it tells people

Nobody is told what was cleared, by bell, phone or email. There is one exception: if you or the Owner had a meeting to come in the diary of somebody whose account goes, that one of you is told it was cancelled. Tell people yourself before you press **Clear everything**.

## What is kept, and for how long

There is no list of what went, and no copy in the app that can be put back. The entries in the diaries of removed accounts stay listed in [Recently deleted](/data/recently-deleted) until their time there runs out, but they cannot be restored, because the account is gone.

What stays follows its usual clock: see [How long things are kept](/data/how-long-things-are-kept). The tables are listed in the [database overview](/database/overview).

## Settings that change this page

| Setting | Where | What it does |
|---|---|---|
| Who can open this room | [Settings › Access & Privileges](/settings/access-and-privileges) | `settings.erase` |

## When something goes wrong

| What happens | What you see |
|---|---|
| You do not hold the right | **Erasing the app's data is not open to you.** |
| **Clear everything** is refused because of a purchase request | A message that names the request and ends "Only the Owner removes it, or the team it is for." Ask the Owner to press the button |
| **Clear everything** is refused because of another Admin | **Taking Admin away from somebody else is not open to you.** |
| There is no signal when you press | It is refused at once with **Could not reach the server. Check your connection and try again.** Nothing was deleted, and it does not go ahead later by itself |
| It could not be done | **Could not reset the data.** or the reason, in the dialog. Nothing was deleted |
| The connection drops part way | **Could not reach the server. Check your connection and try again.** Look at the calendar before you press again, as it may have gone through |
| **Yes, clear everything** stays grey | The word in the box is not RESET |
| You pressed the wrong button | It cannot be undone from the app |

## Where it lives in the code

- `frontend/src/pages/SettingsPage.tsx`
- `frontend/src/components/AdminResetCard.tsx`
- `frontend/src/components/Surface.tsx`
- `frontend/src/lib/settingsSections.ts`
- Database functions: `admin_reset_data`, `profiles_guard_admin_removal`, `user_roles_guard_admin_removal`, `purchase_request_kept`, `extend_service_series`
