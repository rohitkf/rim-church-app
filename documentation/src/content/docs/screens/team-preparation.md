---
title: Team preparation
description: One team's own list of tasks for one service, each given to a person and signed off in three steps.
sidebar:
  order: 13
---

This page holds one team's task list for one service. A Team Head writes the tasks, gives each to somebody on the team, and follows them through three signatures. Its address is `/checklists/` followed by the team's id and the service's id. Nothing in the app links to it: it opens only from its full address, for example one kept as a bookmark.

It is **not** the same list as the one on [Checklists](/screens/checklists):

| | Checklists | Team preparation |
|---|---|---|
| What the jobs belong to | A role. The same jobs come back at every service | One team at one service. The list starts empty each time |
| Who does a job | Whoever the rota puts on the role | The person chosen for the task |
| Where the jobs are written | On the team's page | Here |
| Parts | Before, during and after | **Before the service** only |
| Counts towards the Dashboard's readiness | Yes | No |

A tick on one never shows on the other.

## Who can open it

It goes by the same right as Checklists, **`page.checklists`**.

| Person | Out of the box |
|---|---|
| Owner | Yes, always |
| Admin | Yes |
| Overwatch | Yes, unless Checklists is switched off in [Overwatch](/settings/overwatch) |
| Pastor | No. The church can give it |
| Team Head | Yes |
| Assisting Head | Yes |
| Team Coordinator | Yes, as a member of a team |
| Team Member | Yes |
| Church Member | No |
| Signed out | No. The sign-in page comes first |

- The church can change it, in [Access & Privileges](/settings/access-and-privileges). Changing it changes both pages.
- **What is on the list is protected by the database.** It gives a team's list only to that team's members and leaders, the Heads and Assisting Heads of any team, the sign-off team, Admins and Overwatch. Anybody else who opens the address sees an empty page for that team, as if no list had been made.

## Who can do what

These are the rules the database applies, and out of the box where a right is named.

| Action | Right | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|---|
| Read the list | Being on the team, or as above | Yes | Yes | Yes | No | Yes | Yes | Own team | Own team | No |
| Create the list | Leading the team | Yes | Yes | No | No | Own team | Own team | No | No | No |
| Add or delete a task | Leading the team | Yes | Yes | No | No | Own team | Own team | No | No | No |
| Mark a task done | Being given the task | Own only | Own only | No | No | Own only | Own only | Own only | Own only | No |
| **Verify as head** | `day.verify` | Yes | Yes | No | No | Own team | Own team | No | No | No |
| **Verify as coordinator** | Being on the sign-off team | Yes | Yes | No | No | No | No | No | No | No |
| Download the handbook | Being on the team | Yes | Yes | Yes | No | Own team | Own team | Own team | Own team | No |

- The button **Mark it done** is shown only to the person the task was given to, whoever they are.
- **Verify as coordinator** is offered to Admins, to the Head and Assisting Heads of the sign-off team, and to whoever the rota puts on that team at this service. Which team that is is chosen on the [Teams](/screens/teams) page.
- People named for the final approval on Checklists have no part in this list.

## What is on the page

### The top

| What you see | What it does | When it shows |
|---|---|---|
| **Checklists**, with an arrow | Goes back to [Checklists](/screens/checklists) | Always |
| The team's name and "checklist" | The title | Always |
| The service's name and its day | Says which service this is | Always |
| **Download the handbook (PDF)** | Opens the team's handbook in a new tab | When the team has one and you may read it. It is put there on the [team's page](/screens/team-page) |
| **View only — this checklist can be worked on** and a day | Everything is read-only | On any day but the service's own, to everybody except Admins and the Owner |
| **This checklist opens at** a time **on** a day, **when your team is called in.** and a countdown | Everything is read-only for now | On the day itself, before the team's call time, to everybody except Admins and the Owner |

While the page is loading it shows three grey bars. If it cannot be read, it says why, with **Try again** and **Dashboard**.

If the team or the service does not exist, or you may not see it, the page is a single panel: **Checklist not found**, "It may have been removed, the link may be wrong, or it may not be open to you.", with the buttons **Checklists** and **Back to the Dashboard**.

### Before the service

| What you see | What it does | When it shows |
|---|---|---|
| **No checklist exists for this service yet.** | | Until the list is created |
| **Create the checklist** | Makes an empty list. Says **Creating…** while it works | To whoever runs the list, when there is none |
| **No tasks added yet.** | | When the list is empty |
| A task's words, and a name or **Unassigned** | What is to be done and by whom. **Unassigned** means the person's account has gone | One row a task, in the order they were added |
| **Pending**, **Member Complete**, **Head Verified** or **Coordinator Verified** | How far the task has got | On every task |
| **Mark it done** | Moves it to **Member Complete** | To the person it was given to, while it is pending |
| **Verify as head** | Moves it to **Head Verified** | Once it is done, to whoever runs the list |
| **Verify as coordinator** | Moves it to **Coordinator Verified** | Once the Head has checked it, to whoever gives the final signature |
| **Delete**, in red | Asks first, then removes the task | To whoever runs the list |
| A red message | Says what went wrong | After something is refused |

There is no button to take a step back, and none to delete the whole list. A task ticked by mistake is deleted and added again.

### Adding a task

A small form under the tasks, shown to whoever runs the list once it exists.

| Field | Kind | Needed | Limits |
|---|---|---|---|
| **Task** | One line of text. The faint example reads "Test all microphone batteries" | Yes | No limit on length. Spaces at either end are removed |
| **Assign to** | A choice, starting at **Select…** | Yes | The team's core members only, not its guests |

**Add** saves it, and says **Adding…** meanwhile. If either field is empty, pressing **Add** does nothing. A new task always starts at **Pending**. After it is saved both fields are cleared for the next one.

### Deleting a task

| What you see | What it does |
|---|---|
| **Delete this checklist item?** | The question |
| **The row for** the task **comes off this checklist, along with whatever has been ticked against it.** | What will happen |
| **Cancel** | Closes the question and changes nothing. It is the button chosen when the question opens, so pressing Enter by accident deletes nothing. Escape, or pressing outside the question, does the same |
| **Delete** | Deletes the task. It cannot be brought back |

### Team readiness

A coloured bar with three figures: **Verified**, **Checked** and **Pending**, each as a percentage of the tasks. It counts tasks, one each: a task with the final signature is under **Verified**, one the Head has checked is under **Checked**, and one nobody has done is under **Pending**. A task that is done and waiting for its check has its own colour in the bar and no figure. It is this list's own figure and has nothing to do with the team's ready light on Checklists.

## How it works

```mermaid
flowchart TD
  A["A Head creates the checklist"] --> B["Adds a task and picks a person"]
  B --> C["Pending"]
  C -- "Mark it done" --> D["Member Complete"]
  D -- "Verify as head" --> E["Head Verified"]
  E -- "Verify as coordinator" --> F["Coordinator Verified"]
```

- **The list can be worked on only on the day of the service**, from the team's call time. A team with no call time for the day is taken to be called at **07:00**. Admins and the Owner may work on it on other days too.
- **Once the service has finished**, the database refuses any further step, except from Admins and the Owner. That is the end of the service plus the time in **Editing stays open for**.
- The steps go in order. Each needs the one before it.
- The database writes down who signed each step and when, from who is signed in. The page cannot say it was somebody else.
- There is at most one list for each team at each service.
- The link to the handbook works for 5 minutes and is renewed every 4 minutes while the page is open.
- The page follows changes made on other screens by itself. See [Live updates](/database/live-updates).

## What it tells people

Nothing. Being given a task, ticking one or signing one sends no notification, push or email, so the person has to be told another way.

Creating a list writes one line in the activity panel on the [Dashboard](/screens/dashboard): the person's name and "started" the team's checklist. The tasks themselves are not written there.

## What is kept, and for how long

| What | Table | Kept until |
|---|---|---|
| The list | `checklists` | The service or the team is deleted |
| Its tasks, with each signature and its time | `checklist_items` | The task is deleted, or the list goes |

Their columns and rules are in [Checklists in the database](/database/checklists).

- **The whole list goes with its service, once 14 full days have passed since the service's date** in a new church. The number is **Services are kept for**.
- A deleted task cannot be brought back.
- When a person's account is deleted, their tasks stay and read **Unassigned**. Their name is also removed from what they signed.
- [Erase Data](/settings/erase-data) deletes every list and task, with the services.
- Nothing here can be exported.

## Settings that change this page

| Setting | Where | What it changes | Starts at |
|---|---|---|---|
| **Editing stays open for** | [Page by Page](/settings/page-by-page) › Services | How long after the end the database still accepts a step | 60 minutes |
| **Services are kept for** | Page by Page › Services | When the list is deleted with its service | 14 days |
| `page.checklists` | [Access & Privileges](/settings/access-and-privileges) | Who may open the page | Anyone on a team |
| `day.verify` | Access & Privileges | Who may check a task for the team | Admins, and Heads and Assisting Heads for their own team |
| Call times | [Team Rota](/screens/team-rota) | When the list opens on the day | 07:00 |
| **Team that signs checklists off** | [Teams](/screens/teams) | Who gives the final signature | None chosen |

## When something goes wrong

| What you see | Why |
|---|---|
| **Only the person holding this task can mark it complete** | The task was given to somebody else |
| **Only whoever may verify for this team can verify this task** | You do not hold `day.verify` for the team |
| **Only Service Flow can give final sign-off** | You are not on the sign-off team |
| A message beginning **This checklist opens at your team's call time** | It is too early |
| **That service has finished — its checklist is closed.** | It is too late |
| **Could not create the checklist.** | The list was not made |
| **That already exists.** | Somebody else created this list a moment ago. It appears by itself |
| **Could not add item.** | The task was not saved |
| **Could not delete item.** | The task is still there |
| **Could not update the task.** | The step was not saved |
| **You don't have permission to do that.** | The database refused a right you do not have |
| **No signal. This is waiting, and saves when the signal is back. Keep the app open.** | The device is offline. What you pressed is sent when the signal is back, as long as the app stays open |
| **The signal is back, and what was waiting is saved.** | It went through |
| **The signal is back, but a change that was waiting did not save. Check it and try again.** | The signal came back and the change was refused |
| **Could not reach the server. Check your connection and try again.** | The connection dropped on the way. Press it again |
| **The server took too long to respond. Check your connection and try again.** | A slow connection |

Admins and the Owner may also see the database's own words under a message.

## Where it lives in the code

- `frontend/src/pages/DepartmentPrepPage.tsx`
- `frontend/src/components/DepartmentChecklistPanel.tsx`
- `frontend/src/components/ChecklistStatus.tsx`
- `frontend/src/components/ConfirmAction.tsx`
- `frontend/src/lib/checklistWindow.ts`
- `frontend/src/lib/useServiceFlowSigner.ts`
- `frontend/src/lib/useTeamCoordinator.ts`
- `frontend/src/lib/useHandbookUrl.ts`
- `frontend/src/lib/heldSaves.ts`
