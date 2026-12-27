---
title: Debriefs
description: What each team said after a service, written as a list of points that can be ticked off.
sidebar:
  order: 14
---

Debriefs is where each team writes down what happened at a service: what went well, what did not, and what somebody has to do before the next one. Each team has its own list for each service. Everybody who can open the page can read every team's list. The lists are deleted after a while. The address is `/debriefs`, and the page is in the menu under **Services**, just after Issues.

A single line in a list is called a **point** here. The page itself calls it an "item".

## Who can open it

| Person | Out of the box | Can the church change it? |
|---|---|---|
| Owner | Yes | No, the Owner always can |
| Admin | Yes | Yes |
| Overwatch | Yes | Yes, with its own switch in [Settings › Overwatch](/settings/overwatch) |
| Pastor | No, unless they are also on a team | Yes |
| Team Head | Yes | Yes |
| Assisting Head | Yes | Yes |
| Team Coordinator | Yes, as a Team Member. The coordinator's own cell is fixed at No | Through the Team Member cell |
| Team Member | Yes | Yes |
| Church Member | No. This cell is fixed | No |
| Signed out | No | No |

- The right is `page.debriefs`. The church chooses the level in Settings: anybody on a team, Heads, Admins only, or the Owner only. See [Who may open a page](/access/page-access).
- The page can also be given to one person or one team by name. It cannot be refused to one person by name.
- Somebody who may not open it is sent back to the Dashboard. Nothing is drawn until the app knows the answer.
- **The database enforces this too.** It hands out no debrief to somebody who may not open the page, however they ask.

## Who can do what

These are the answers out of the box. "Own team" means the teams that person is on or leads.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Read every team's debrief | Yes | Yes | Yes | No | Yes | Yes | Yes | Yes | No | `page.debriefs` |
| Add a point at any time | Yes | Yes | No | No | Own team | Own team | No | No | No | `debrief.manage` |
| Add a point while the team's window is open | Yes | Yes | No | No | Own team | Own team | Own team, as a Team Member | Own team | No | `debrief.manage` or `debrief.contribute` |
| Change or remove anybody's point, any time | Yes | Yes | No | No | Own team | Own team | No | No | No | `debrief.manage` |
| Change or remove a point they wrote | Yes | Yes | No | No | Own team | Own team | Own only | Own only | No | `debrief.contribute`, in the window, until it is ticked |
| Tick a point off, or put it back | Yes | Yes | No | No | Own team | Own team | No | No | No | `debrief.manage` |
| Remove a team's whole debrief | Yes | Yes | No | No | Own team | Own team | No | No | No | `debrief.manage` |
| Write, tick and remove in Overwatch's own list, in the window | No | No | Yes | No | No | No | No | No | No | `debrief.as_overwatch` |

The cells the church can choose from:

| Right | Admin | Team Head, Assisting Head | Team Member | Team Coordinator, Pastor, Church Member, Overwatch |
|---|---|---|---|---|
| `debrief.manage` | Starts at everywhere | Start at own team | Starts at No. Can be own team or everywhere | Start at No. Can be everywhere |
| `debrief.contribute` | Starts at everywhere | Start at No, as `debrief.manage` already covers them | Starts at own team | Start at No. Coordinator can be own team or everywhere, the others everywhere |
| `debrief.as_overwatch` | Fixed at No | Fixed at No | Fixed at No | Overwatch starts at Yes and can be turned off. The others are fixed at No |

`debrief.as_overwatch` also needs the Debriefs page to be open to Overwatch. The database checks every one of these rules again when something is saved.

## What is on the page

### The top of the page

| What you see | What it does | When it shows |
|---|---|---|
| **Debriefs** | The title. If the church has renamed the page in [Settings › Menu](/settings/menu), the new name | Always |
| **What each team said afterwards — written by whoever runs the team, read by everybody, and kept for a while.** | Says what the page is for | Always |
| A small clock and a quiet line: **A team can write its debrief for 12 hours after the service ends (Heads and Admins, any time). Minutes are deleted 2 weeks after their service.** | Says the two time limits. The numbers come from the settings, and the second is the shorter of how long debriefs and services are kept | Always |
| A red strip with a message | Says why the last save was refused. It goes when the next save works | After a save that was refused with a message |

### The sections

Services are put under up to four headings. A heading with nothing under it is left out.

| Heading | What is under it | Open or folded |
|---|---|---|
| **Today’s services** | Services dated today, while their window has not closed | Open |
| **Next service** | The next service day after today | Open |
| **Upcoming services** | Later ones, as far ahead as the page looks (21 days out of the box) | Folded, unless the church has set them to start open, or a link points at a service in it |
| **Finished services** | Services from an earlier day, and today's once their window has closed | Folded, unless the church has set them to start open. It also arrives open while a team can still write in any service in it, or when a link points at one |

- The two folding headings have a count and a small arrow. Press the heading to open or fold it.
- Under **Finished services** a line says, for example, **Each is deleted 14 days after its date, with everything about it — the oldest here goes in 3 days.** It shows even when the section is folded.
- Inside each section the newest date comes first.
- With no service to show at all, the page says **Nothing to debrief yet — minutes appear here once a service has happened.**

### Each day

| What you see | What it does |
|---|---|
| The date, for example **Today, Sunday 6 September 2026** | Names the day. "Today" is only there on the day |
| **1 service** or **2 services**, on the right | How many services that day has on the page |
| **Kept until 21 Sept · 14 days left** (as read on 7 September, for a service on 6 September) | The date they go, at the first midnight of that day, and how many days are left, counting today |
| In orange: **Deleted after today — 6 Sept minutes are on their last day.** | Takes the place of the line above on the last day |

Dates and clocks are written the way the reader's own browser writes them.

### Each service

A service is a card. Pressing its heading opens it or shuts it.

| What you see | What it does | When it shows or who sees it |
|---|---|---|
| The service's name | Opens and shuts the card | Always |
| **3/8 written** | How many service teams have at least one point, out of all of them. Overwatch's own list is not counted | Always |
| A small arrow | Points down when the card is open | Always |
| **Open to the team for 12 hours once the service has ended.** | The service has no running order yet, so there is no end time to count to | People on a team |
| A running clock, then **until the team can write**, then the time it opens | Counts down to the end of the service | People on a team, before the service ends |
| A running clock, then **left for the team to write**, then the time it closes | Counts down to the end of the window | People on a team, while it is open |
| **Closed to the team 3 hours ago** | Says when the window shut | People on a team, afterwards |
| A small floating label with the service's name and day | Reminds you which service you are in | While an open card is scrolled past its heading |

"On a team" here means being on a team's list of members. An Admin, a Head or somebody in Overwatch who is on no list does not see the clock lines.

The clock counts in days, hours, minutes and seconds. It is hidden when the moment is more than 100 days away.

One card is open when you arrive: today's first service. If there is none today, it is a finished one whose team can still write. If there is none of those, it is the next one. A card you came to from a running order's **Debriefs** link, which is there from the day of the service, is open as well, and the page scrolls to it. Which cards you opened is not remembered for the next visit.

If a link brings you to a service that is not on the page, it says **The service you came from is not on this page: it is further ahead, or longer ago, than this page lists.**

### Each team's list

Inside a card there is one box for every **service team**. Teams that do not serve at services, such as an office team, are not listed. Overwatch's own box comes last.

| What you see | What it does | When it shows or who sees it |
|---|---|---|
| The team's colour and name | Says whose list it is. The colour is a dot, or a bar if the church chose that look | Always |
| **1/2 done** | How many points are ticked, out of all of them | When there is at least one point |
| **Remove all** | Asks, then deletes the team's whole debrief | Whoever has `debrief.manage` for the team, when there are points. In Overwatch's box, Overwatch, while the window is open |
| A tick box beside each point | Ticks it off, or puts it back | Everybody sees it. It is greyed out for people who may not tick |
| The words of the point | A ticked point has a line through it and stays readable | Always |
| The name of the person who wrote it | Shown under the point. A green dot beside it means they are using the app now, a grey ring means they are not. There is no sign when the app cannot tell, for example with no signal | When their account still exists |
| **Edit** | Turns the point into a box you can type in | Whoever may change that point |
| **Remove** | Deletes the point **at once, with no question** | Whoever may change that point |
| A block of plain text under the list | Minutes written in an older form, as one text. Nothing writes these any more | Only if a debrief has some |
| **Overwatch** | Overwatch's own list, the last box | To Overwatch always. To everybody else once Overwatch has written something |

The page does not show who ticked a point.

Points that are not done come first, then the done ones. Within each group they are in the order they were added.

When a list is empty it says one of these:

| Words | Who sees it |
|---|---|
| **Nothing written up yet.** | Anybody who has a box to add points in this list, even while that box is greyed |
| **Nothing from Overwatch yet.** | Others, in Overwatch's box |
| **Nothing written up yet — anyone on the team can add to it for 12 hours after the service.** | Everybody else |

### The box to add a point

It is at the foot of each list the reader may write in.

| Part | Details |
|---|---|
| Text box | One line, needed, up to 1000 characters. In grey before you type: **What went well, what did not, or what somebody has to do.** |
| **Add** | Saves the point. It is greyed until something is typed and reads **Adding…** while it saves. Enter on the keyboard does the same |

After each point the box empties and stays ready for the next one. While the window is shut the box is greyed, and a line above it says why:

| Words | When |
|---|---|
| **You can add to this once the service ends.** | Before the end of the service, or while it has no running order |
| **Closed to the team — their Head can still add to it.** | After the window has closed |
| **Closed to Overwatch.** | After the window has closed, in Overwatch's list |

### Changing a point

**Edit** swaps the point for a one-line box holding its words, up to 1000 characters, ready to type in. **Save** keeps the change and is greyed while the box is empty. **Cancel** puts the old words back. Enter does not save here. The point keeps the name of whoever first wrote it, whoever rewords it.

### Removing a whole debrief

| Part | Words |
|---|---|
| Question | **Remove Media's debrief?** (with the team's own name) |
| Explanation | **Every item on it goes, for everybody. Nothing else about the service changes.** |
| Buttons | **Cancel** and **Remove** |

**Cancel** is chosen first, so pressing Enter by mistake removes nothing. The Escape key, or a press outside the box, also cancels.

### Loading and failing

- While the services and teams load, three grey bars show.
- If they cannot be read, a red strip gives the reason with **Try again** and **Dashboard**. **Try again** reads **Trying…** while it works.

## How it works

### When a team can write

The window opens when the service **ends** and stays open for 12 hours. The end is the moment **End service** was pressed on the running order. If nobody pressed it, it is the planned end of the last session.

```mermaid
stateDiagram-v2
    state "No running order: no window yet" as none
    state "Before the end: the team's box is greyed" as before
    state "Open: anybody on the team adds points" as open
    state "Closed: only a Head or an Admin writes" as closed
    state "Deleted" as gone
    [*] --> none
    none --> before: "A running order is made"
    before --> open: "The service ends"
    open --> closed: "12 hours pass"
    closed --> gone: "14 days after the service's date"
```

- Heads, Assisting Heads and Admins are not held to the window. They can write before the service, during it and long after it.
- Overwatch is held to the window in its own list, and there it may do everything: add, change, tick and remove.
- The page looks at the clock every 5 seconds, so a box opens or shuts by itself while you watch.
- A service that ends late on Saturday is under **Finished services** on Sunday morning, and that section arrives open while its team can still write.

### What may happen to one point

```mermaid
flowchart TD
    A["Somebody wants to change a point"] --> B{"Do they manage this team's debrief?"}
    B -->|"Yes"| C["Allowed, at any time"]
    B -->|"No"| D{"Did they write it, and is the window open?"}
    D -->|"No"| E["Not offered, and refused by the database"]
    D -->|"Yes"| F{"Has it been ticked?"}
    F -->|"Yes"| E
    F -->|"No"| G["Allowed"]
```

### Other rules

- The first point makes the team's debrief. There is only ever one for each team at each service.
- When somebody with `debrief.manage` removes the last point, the empty debrief goes with it. The same is true for Overwatch in its own list.
- If a point is sent twice because the first answer never came back, it is saved once.
- Everybody's open page is updated by itself when anybody adds, ticks or removes something. See [Live updates](/database/live-updates).

## What it tells people

Debriefs send **no notification, no phone message and no email**.

They do add lines to the **Live activity** list on the [Dashboard](/screens/dashboard), under the service, with the name of whoever did it. The lines about a point end with the team's name. The list can be read by anybody on a team and by Overwatch.

| What happened | What the line says |
|---|---|
| A team's debrief is started, changed or removed | **wrote up (team)'s debrief**, **updated (team)'s debrief**, **took (team)'s debrief down** |
| A point is added | **added a debrief item — (team)** |
| A point is reworded | **reworded a debrief item — (team)** |
| A point is ticked, or put back | **ticked a debrief item off — (team)**, **put a debrief item back — (team)** |
| A point is removed | **removed a debrief item — (team)** |

## What is kept, and for how long

The two tables are described in [Checklists, debriefs and issues](/database/checklists).

| Table | What it holds |
|---|---|
| `service_debriefs` | One row for each team at each service, or for Overwatch. Who started it and when |
| `service_debrief_items` | The points: the words, who wrote each, who ticked it and when, and the order |

| What | How long |
|---|---|
| A debrief and its points | 14 days out of the box, counted from the **date of the service**, not from when it was written. A job run every night at 02:30 [UTC](/start/words#keeping-and-clearing) deletes them |
| A debrief whose service is deleted | It goes with the service. Services are kept 14 days out of the box, and are deleted at 03:00 UTC, so a longer time for debriefs changes nothing on its own |
| A debrief whose team is deleted | It goes with the team |
| Points by somebody whose account is deleted | They stay, without a name |
| The lines in Live activity | Until the message board next clears itself, each Tuesday out of the box, or until the service is deleted |

Nothing removed here can be put back: debriefs are not in [Recently deleted](/data/recently-deleted). There is no export button on the page, and the words of a debrief are not found by [Search](/screens/search).

See [How long things are kept](/data/how-long-things-are-kept) and [Jobs that run by themselves](/database/timed-jobs).

## Settings that change this page

| Setting | Where | What it does |
|---|---|---|
| **Teams can write their debrief for** | [Page by Page](/settings/page-by-page), Debriefs | How long the window stays open after the service. 12 hours out of the box, from 0 to 24 hours |
| **Debriefs lists services ahead** | Page by Page, Debriefs | How many days ahead the page looks. 21 out of the box, from 1 to 120 |
| **Debrief minutes are kept for** | Page by Page, Debriefs | 14 days out of the box, from 1 to 365. Never longer than the service itself |
| **Services are kept for** | Page by Page, Services | 14 days out of the box, from 7 to 365. A deleted service takes its debriefs with it |
| **Upcoming services start open** | Page by Page, Services | Off out of the box |
| **Finished services start open** | Page by Page, Services | Off out of the box |
| Who may open the page | [Access & Privileges](/settings/access-and-privileges) | The level for `page.debriefs` |
| Who may write | The same | `debrief.manage` and `debrief.contribute`, for the whole church or for one team |
| The page switch, and **Overwatch may write its own debrief** | [Settings › Overwatch](/settings/overwatch) | Whether Overwatch sees the page, and whether it has a list of its own |
| The page's name | [Settings › Menu](/settings/menu) | Renames it in the menu and at the top of the page |

## When something goes wrong

| What happened | What the page does |
|---|---|
| There is no signal when you save | A message at the foot of the screen says **No signal. This is waiting, and saves when the signal is back. Keep the app open.** When it has gone through: **The signal is back, and what was waiting is saved.** If it was then refused: **The signal is back, but a change that was waiting did not save. Check it and try again.** |
| The server did not answer | **Could not reach the server. Check your connection and try again.**, or **The server took too long to respond. Check your connection and try again.** |
| You add a point, but you no longer have the right or the window closed as you pressed | **You don't have permission to do that.** Nothing is saved |
| You change, tick or remove a point in the same case | **That was not saved.** or **That was not removed.**, and why. What you were typing stays |
| The team or the service was deleted while you typed | **Something this depends on is missing — it may have been deleted while you were working.**, or the permission message above |
| Two people add a team's very first point at the same moment | The second is told **That already exists.** Adding it again works |
| Any other refusal | One of **Could not add that item.**, **Could not change that item.**, **Could not tick that item off.**, **Could not remove that item.** or **Could not remove those minutes.** |

Apart from the two about the signal, these messages show in the red strip at the top of the page. An Admin also sees the database's own words. They also show at the foot of the screen for a few seconds. The box to add a point empties only once the point is saved, so a point that was refused is still there to send again.

## Where it lives in the code

- `frontend/src/pages/DebriefsPage.tsx`
- `frontend/src/pages/DebriefsPage.test.tsx`
- `frontend/src/lib/debriefs.ts`
- `frontend/src/lib/debriefs.test.ts`
- `frontend/src/lib/lifespan.ts`
- `frontend/src/lib/serviceSections.ts`
- `frontend/src/lib/useFinishedServices.ts`
- `frontend/src/lib/serviceState.ts`
- `frontend/src/lib/serviceLinks.ts`
- `frontend/src/lib/teamKind.ts`
- `frontend/src/lib/permissions.ts`
- `frontend/src/lib/usePermissions.ts`
- `frontend/src/lib/activity.ts`
- `frontend/src/lib/saveOnce.ts`
- `frontend/src/lib/heldSaves.ts`
- `frontend/src/lib/humanError.ts`
- `frontend/src/lib/overwatch.ts`
- `frontend/src/lib/pageAccess.ts`
- `frontend/src/lib/settingsCatalog.ts`
- `frontend/src/components/ServiceSections.tsx`
- `frontend/src/components/FinishedServices.tsx`
- `frontend/src/components/ServiceCountdown.tsx`
- `frontend/src/components/FloatingServiceTitle.tsx`
- `frontend/src/components/DayHeading.tsx`
- `frontend/src/components/Lifespan.tsx`
- `frontend/src/components/ConfirmAction.tsx`
- `frontend/src/components/QueryState.tsx`
- `frontend/src/components/PageGate.tsx`
- `supabase/migrations/0099_what_was_said_after_the_service.sql`
- `supabase/migrations/0102_a_debrief_is_a_list_of_things_not_a_paragraph.sql`
- `supabase/migrations/0120_a_team_writes_its_own_debrief_after_the_service.sql`
- `supabase/migrations/0142_after_the_service_reads_the_grid.sql`
- `supabase/migrations/0187_overwatch_sees_everything_and_changes_almost_nothing.sql`
