---
title: Issues
description: Something that went wrong at a service, raised for the team that needs to put it right, and what its Head decided.
sidebar:
  order: 15
---

Issues is where somebody at a service writes down a thing a team needs to fix, such as a microphone that crackles. Each issue belongs to one service and is **for** one team. That team is told at once, and its Head marks the issue resolved, not resolved, or persistent (it keeps coming back). The address is `/issues`, and the page is in the menu under **Services**, just before Debriefs.

## Who can open it

| Person | Out of the box | Can the church change it? |
|---|---|---|
| Owner | Yes | No, the Owner always can |
| Admin | Yes | No |
| Overwatch | Yes | Yes. A switch in [Settings › Overwatch](/settings/overwatch) decides what it can read |
| Pastor | No, unless they are also on a team | Yes, with **Who can raise one** |
| Team Head | Yes | No |
| Assisting Head | Yes | No |
| Team Coordinator | Yes, as they are on a team | No |
| Team Member | Yes | No |
| Church Member | No | Yes, with **Who can raise one** |
| Signed out | No | No |

- There is no `page.` right for this page. Anybody on a team can always see it.
- When the setting **Who can raise one** is **Everyone signed in**, everybody with an account can open it.
- Anybody else who opens the address is sent back to the Dashboard.
- **The database enforces this too.** It hands out issues only to somebody on a team, to somebody who may raise one, and to Overwatch while its switch for this page is on. With that switch off, the page also leaves Overwatch's menu.

## Who can do what

These are the answers out of the box.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | What decides |
|---|---|---|---|---|---|---|---|---|---|---|
| Read every issue | Yes | Yes | Yes | No | Yes | Yes | Yes | Yes | No | Being on a team, or the setting |
| Raise an issue while the service's window is open | Yes | Yes | Yes | No | Yes | Yes | Yes | Yes | No | The setting **Who can raise one** |
| Raise an issue at any other time | Yes | Yes | No | No | Yes | Yes | No | No | No | Being an Admin, or leading any team |
| Raise it as Overwatch | No | No | Yes | No | No | No | No | No | No | `issue.as_overwatch` |
| Mark an issue, change the mark, or reopen it | Yes | Yes | No | No | Own team | Own team | No | No | No | `issue.mark` |
| Delete any issue | Yes | Yes | No | No | No | No | No | No | No | `issue.delete` |
| Delete an issue they raised, until it is marked | Yes | Yes | Own only | No | Own only | Own only | Own only | Own only | No | Having raised it |

When the setting is **Everyone signed in**, a Pastor and a Church Member can also read every issue, raise one in the window, and delete their own until it is marked.

"Own team" is about the team the issue is **for**, not the team of whoever raised it. An issue can be raised for **any** team, including one that does not serve at services.

The cells the church can choose from:

| Right | Admin | Team Head, Assisting Head | Team Member | Team Coordinator, Pastor, Church Member, Overwatch |
|---|---|---|---|---|
| `issue.mark` | Starts at everywhere | Start at own team | Starts at No. Can be own team or everywhere | Start at No. Can be everywhere |
| `issue.delete` | Starts at everywhere | Start at No. Can be own team or everywhere | Starts at No. Can be own team or everywhere | Start at No. Can be everywhere |
| `issue.as_overwatch` | Fixed at No | Fixed at No | Fixed at No | Overwatch starts at Yes and can be turned off. The others are fixed at No |

The database checks every one of these rules again when something is saved.

## What is on the page

### The top of the page

| What you see | What it does | When it shows |
|---|---|---|
| **Issues** | The title. If the church has renamed the page in [Settings › Menu](/settings/menu), the new name | Always |
| **Something a team needs to put right — who noticed it at which service, and what its Head made of it.** | Says what the page is for | Always |
| A small clock and a quiet line: **Issues can be raised from 1 hour before a service starts until 2 hours after it ends (Heads and Admins, any time). A resolved issue is deleted 2 weeks after a Head marks it. Every issue, resolved or not, is deleted with its service 2 weeks after the service date; an Admin can delete one sooner.** | Says the time limits. The numbers come from the settings | Always |
| A red strip with a message | Says why the last mark or deletion was refused | After a refusal |
| **All teams** and **For my teams** | Two buttons. They show every issue, or only those for the teams you are on or lead. The counts on the cards follow. It starts on **All teams** each time | People on a team, or leading one |

### The sections

| Heading | What is under it | Open or folded |
|---|---|---|
| **Today’s services** | Today's services, until their window closes | Open |
| **Next service** | The next service day after today | Open |
| **Finished services** | Services whose window has closed, and earlier ones that never had a running order | Folded, unless the church has set them to start open. It also arrives open while a service in it still takes issues, or when a link or a notification points into it |

- The Finished heading has a count and a small arrow. Press it to open or fold the section.
- A heading with nothing under it is left out. There is no Upcoming section here: only the next service day is shown ahead.
- Finished services go back 14 days out of the box, and the heading says so on the right: **last 14 days**. A service that has an issue stays on the page as long as the service itself is kept.
- Under the Finished heading a line says, for example, **Each is deleted 14 days after its date, with everything about it — the oldest here goes in 3 days.** It shows even when the section is folded.
- Today's and the next day's services are in the order they start. Finished ones have the newest day first.
- With nothing today and nothing planned, the page says **Nothing planned yet. The next service day appears here as soon as it is, and takes issues from 1 hour before each service until 2 hours after it ends.**

Each day has a heading with the date, for example **Today, Sunday 6 September 2026**, and **1 service** or **2 services** on the right.

### Each service

A service is a card. Every card is shut when you arrive, except one that a notification, a search result or a running order's **Issues** link points at. Which cards you opened is not remembered for the next visit.

| What you see | What it does | When it shows |
|---|---|---|
| The service's name | Opens and shuts the card | Always |
| **1 open · 0 marked** | How many issues still wait for an answer, and how many have one | Always |
| A small arrow | Points down when the card is open | Always |
| A running clock, then **until issues open**, then the time it opens | Counts down to the window | Before the window |
| A running clock, then **until issues close**, then the time it closes | Counts down to the end of the window | While it is open |
| **Closed for issues 3 hours ago** | Says when it shut | Afterwards |
| **No running order yet, so it is not taking issues.** | There is no start or end to work from | A service today or later with no running order |
| **Closed — it never had a running order.** | The same, for a day that has passed | A past service with no running order |
| **Nothing raised at this service.** or **Nothing for your teams at this service.** | The list is empty. The second shows while **For my teams** is chosen | In an open card |
| **Raised by Overwatch** | A heading over the issues Overwatch raised, after everybody else's | When there are any |
| A small floating label with the service's name and day | Reminds you which service you are in | While an open card is scrolled past its heading |

The clock counts in days, hours, minutes and seconds. It is hidden when the moment is more than 100 days away.

Issues still open come first, newest first. Marked ones follow, the most recently marked first.

If a link brings you to a service that is not on the page, it says **The service you came from is not on this page: it is further ahead, or longer ago, than this page lists.**

### Each issue

| What you see | What it does | When it shows or who sees it |
|---|---|---|
| The team's colour, and **For Media** (with the team's own name) | The team that has to put it right | Always |
| **Open**, orange | Nobody has marked it yet | Until it is marked |
| **Resolved**, green | It has been put right | After that mark |
| **Not resolved**, red | It was looked at and is not fixed | After that mark |
| **Persistent**, indigo | It keeps coming back | After that mark |
| The title | What is wrong | Always |
| More words under it | The detail | If any was written |
| **Raised by** a name, then the team or **Overwatch**, then how long ago | Who noticed it. A green dot beside the name means they are using the app now, a grey ring means they are not. There is no sign when the app cannot tell, for example with no signal. The name is **Somebody** if the account is gone. No team is written if none was chosen | Always |
| **Marked resolved by** a name, and how long ago | Who gave the answer. The name is **somebody** if the account is gone | Once marked |
| Text with a line down its left side | The Head's remarks | If any were written |
| **Mark**, green | Opens the mark form | Whoever may mark it, while it is open |
| **Change** | Opens the same form with the present answer in it | Whoever may mark it, once marked |
| **Reopen** | Clears the answer, the remarks and the name of whoever marked it, **at once** | Whoever may mark it, once marked |
| **Delete** | Asks, then deletes the issue | Whoever may delete it |
| A ring round the issue | This is the one your notification was about. The page scrolls to it | When you came from a notification |

### Marking an issue

The form opens inside the issue, in place of its buttons.

| Field | Kind | Details |
|---|---|---|
| Outcome | Pick one of three | **Resolved**, **Not resolved** or **Persistent**. Starts on **Resolved**, or on the present answer |
| **Remarks (optional)** | Text, 2 lines | Up to 1000 characters. In grey before you type: **Swapped the cable; a new one is on order.** |

**Save** keeps it and **Cancel** closes the form without a change. Saving a changed answer puts your name and the time on it in place of the ones before, and a resolved issue's days are counted again from then.

### Deleting an issue

| Part | Words |
|---|---|
| Question | **Delete this issue?** |
| Explanation | The issue's title, then **goes for everybody.** |
| Buttons | **Cancel** and **Delete** |

**Cancel** is chosen first. The Escape key, or a press outside the box, also cancels.

### Raising an issue

The form **Raise an issue** is at the foot of every opened card, for people who may raise one. People held to the window do not see it once the window has closed. Before the window opens they see it greyed. A red star marks a field that is needed.

| Field | Kind | Needed? | Limits and help | If it is wrong |
|---|---|---|---|---|
| **Which team it is for** | Pick a team | Yes | Every team the church has. Starts on **Choose a team…** | **Choose which team it is for.** |
| **What is wrong** | One line | Yes | Up to 200 characters. In grey: **Mic 2 crackles when it moves** | **Say what is wrong.** |
| **More detail (optional)** | Text, 3 lines | No | Up to 2000 characters. In grey: **Left side of the stage, during worship.** | |
| **Raised as** | Pick one | No. Left alone, only your name goes on it | Shown only when there is a choice: your teams, and **Overwatch** for somebody in Overwatch. Starts on **Which of your teams?** | |

If you are on one team, it is raised as that team without asking. Somebody in Overwatch who is on no team raises it as Overwatch.

| What you see | When |
|---|---|
| **You can raise an issue here from 09:00 on Sunday 6 September.** The day is left out if it is today | Before the window opens. The form is greyed |
| **This opens once the service has a running order.** | The service has no running order. The form is greyed |
| **Outside the window — as a Head or Admin you can still raise one.** | A Head, an Assisting Head or an Admin, when the window is not open. The form works |
| **Your name and team go on it, and the team it is for is told — bell and phone.** It reads "Your name and Overwatch", or only "Your name", to match how it will be raised | Always, under the fields |
| **Raise issue**, or **Raising…** while it goes | The button |
| A red box, **Not raised yet:**, listing what is missing | After pressing with something missing. Each line takes you to its field |
| In green: **Raised — Media has been told.** (with the team's own name) | When it worked. The fields empty, ready for another |
| A red message above the button | When it was refused. The fields keep what you typed |

### Loading and failing

- While the issues and services load, three grey bars show under the top of the page.
- If the issues or services cannot be read, a red strip gives the reason with **Try again** and **Dashboard**. **Try again** reads **Trying…** while it works.

## How it works

### From raised to gone

```mermaid
stateDiagram-v2
    state "Open" as open
    state "Resolved" as resolved
    state "Not resolved or persistent" as standing
    state "Deleted" as gone
    [*] --> open: "Raised, and the team is told"
    open --> resolved: "Marked"
    open --> standing: "Marked"
    standing --> resolved: "Changed"
    resolved --> standing: "Changed"
    resolved --> open: "Reopened"
    standing --> open: "Reopened"
    resolved --> gone: "14 days after the mark, by hand, or with its service"
    open --> gone: "Deleted by hand, or with its service"
    standing --> gone: "Deleted by hand, or with its service"
```

### When an issue can be raised

The window opens **1 hour before the first session starts** and closes **2 hours after the service ends**. The end is the moment **End service** was pressed on the running order. If nobody pressed it, it is the planned end of the last session.

```mermaid
flowchart TD
    A["Somebody wants to raise an issue"] --> B{"Does the setting let them?"}
    B -->|"No"| C["No form is shown"]
    B -->|"Yes"| D{"An Admin, or a Head of any team?"}
    D -->|"Yes"| E["Allowed at any time"]
    D -->|"No"| F{"Is there a running order?"}
    F -->|"No"| G["The form is greyed"]
    F -->|"Yes"| H{"Where is the clock?"}
    H -->|"Before the window"| G
    H -->|"Inside it"| I["Allowed"]
    H -->|"After it"| C
```

- Overwatch may raise one whatever the setting says, while its own right is on. It is held to the window like a Team Member.
- "A Head of any team" includes an Assisting Head. They need not lead the team the issue is for.
- The page looks at the clock every 5 seconds, so the form opens and shuts by itself while you watch.
- You can only raise an issue as a team you are on or lead.

### Other rules

- Whoever raised an issue can delete it only until it is marked. After that it is a record, and only somebody with `issue.delete` can. If it is reopened, whoever raised it can delete it again.
- An issue cannot be reworded after it is raised. Delete it and raise it again.
- If the same issue is sent twice because the first answer never came back, it is saved once, and the team is told once.
- Everybody's open page is updated by itself when an issue is raised, marked or deleted. See [Live updates](/database/live-updates).
- [Search](/screens/search) finds issues by their title and detail, and opens the service they belong to.

## What it tells people

| When | Who is told | How | Words |
|---|---|---|---|
| An issue is raised | Everybody in the team it is for, with its Head and Assisting Heads. Never the person who raised it | The [bell](/screens/notifications-bell), and a [phone message](/messages/phone-push) to those who turned them on | The issue's title. On a phone the church's name stands over it |

- Pressing the notification opens the page on that issue: its section and card are open, and it has a ring round it. If the issue has been deleted since, the page opens as usual and nothing is ringed.
- How many notifications a bell keeps is on [The notifications bell](/screens/notifications-bell).
- This kind of phone message has no switch of its own in a person's notification settings.
- **Nobody is told** when an issue is marked, changed, reopened or deleted. No email is ever sent.
- Issues do not appear in the Dashboard's Live activity list.

## What is kept, and for how long

Issues are in the table `service_issues`, described in [Checklists, debriefs and issues](/database/checklists). Each row holds the service, the team it is for, the title and detail, who raised it and as what, and the outcome, remarks, time and name of the mark.

| What | How long |
|---|---|
| An issue marked **Resolved** | 14 days out of the box after it was marked. A job run every night at 02:45 [UTC](/start/words#keeping-and-clearing) deletes it |
| An issue that is open, not resolved or persistent | Until somebody deletes it, or its service is deleted |
| Every issue of a service | It goes with the service, 14 days after the service's date out of the box, at 03:00 UTC |
| Issues for a team that is deleted | They go with the team |
| Issues raised or marked by somebody whose account is deleted | They stay, without the name |

A deleted issue cannot be put back: issues are not in [Recently deleted](/data/recently-deleted). There is no export button on the page.

:::caution
A persistent issue is still deleted with its service. If it should outlast that, raise it again at the next service, or let **Services are kept for** be longer.
:::

See [How long things are kept](/data/how-long-things-are-kept) and [Jobs that run by themselves](/database/timed-jobs).

## Settings that change this page

| Setting | Where | What it does |
|---|---|---|
| **Who can raise one** | [Page by Page](/settings/page-by-page), Issues | **Anyone on a team** (out of the box), **Everyone signed in**, or **Heads and Admins only**. The second also lets everybody open the page. With the third, people on a team can still read |
| **Raising opens before the service** | Page by Page, Issues | 1 hour out of the box, from 0 to 4 hours |
| **Raising closes after the service** | Page by Page, Issues | 2 hours out of the box, from 0 to 6 hours |
| **Resolved issues are kept for** | Page by Page, Issues | 14 days out of the box, from 1 to 365. Never longer than the service itself. It is also how far back the Finished list goes |
| **Services are kept for** | Page by Page, Services | 14 days out of the box, from 7 to 365. A deleted service takes all its issues with it |
| **Finished services start open** | Page by Page, Services | Off out of the box |
| Who may mark and delete | [Access & Privileges](/settings/access-and-privileges) | `issue.mark` and `issue.delete`, for the whole church or for one team |
| The page switch, and **Overwatch may raise issues** | [Settings › Overwatch](/settings/overwatch) | Whether Overwatch reads the issues, and whether it raises them as Overwatch |
| The page's name | [Settings › Menu](/settings/menu) | Renames it in the menu and at the top of the page |

## When something goes wrong

What the database says when it refuses a new issue. These show in a red box just above the **Raise issue** button. Times in them are on the church's clock:

| Words | Why |
|---|---|
| **Raising issues is not open to you — App settings say who may.** | The setting changed, or you left your team |
| **Issues for this service can be raised from** a time and day | Too early |
| **This service closed for issues at** a time and day | Too late |
| **That service has no running order yet, so there is nothing to raise an issue against.** | The running order was removed while you typed |
| **That service is not there any more.** | The service was deleted |
| **An issue needs a line saying what is wrong.** | The title was empty |
| **You can only raise an issue as a team you are on.** | You left that team while the page was open |
| **Only Overwatch can raise an issue as Overwatch.** | That right was taken away |
| **Something this depends on is missing — it may have been deleted while you were working.** | The team it is for was deleted |

And when marking, in the red strip at the top of the page:

| Words | Why |
|---|---|
| **That issue is not there any more.** | Somebody deleted it first |
| **Marking issues for that team is not open to you.** | The right was taken away |

In any case:

| What happened | What the page says |
|---|---|
| There is no signal | **No signal. This is waiting, and saves when the signal is back. Keep the app open.** When it has gone through: **The signal is back, and what was waiting is saved.** If it was then refused: **The signal is back, but a change that was waiting did not save. Check it and try again.** |
| The server did not answer | **Could not reach the server. Check your connection and try again.**, or **The server took too long to respond. Check your connection and try again.** |
| You delete your own issue just after a Head marked it | **That issue was not deleted.**, and why. The list shows it with its mark |
| Any other refusal | **That issue did not go through.**, **Could not mark that issue.** or **Could not delete that issue.** |

A message is also shown at the foot of the screen for a few seconds, and remarks that were not saved stay in their box. An Admin also sees the database's own words with a refusal.

If two people mark the same issue, the later mark is the one that stays.

## Where it lives in the code

- `frontend/src/pages/IssuesPage.tsx`
- `frontend/src/pages/IssuesPage.test.tsx`
- `frontend/src/lib/issues.ts`
- `frontend/src/lib/lifespan.ts`
- `frontend/src/lib/useFinishedServices.ts`
- `frontend/src/lib/serviceState.ts`
- `frontend/src/lib/serviceLinks.ts`
- `frontend/src/lib/useMyTeams.ts`
- `frontend/src/lib/usePutRight.ts`
- `frontend/src/lib/permissions.ts`
- `frontend/src/lib/usePermissions.ts`
- `frontend/src/lib/overwatch.ts`
- `frontend/src/lib/notificationLink.ts`
- `frontend/src/lib/saveOnce.ts`
- `frontend/src/lib/heldSaves.ts`
- `frontend/src/lib/humanError.ts`
- `frontend/src/lib/pageAccess.ts`
- `frontend/src/lib/settingsCatalog.ts`
- `frontend/src/components/ServiceSections.tsx`
- `frontend/src/components/FinishedServices.tsx`
- `frontend/src/components/ServiceCountdown.tsx`
- `frontend/src/components/FloatingServiceTitle.tsx`
- `frontend/src/components/DayHeading.tsx`
- `frontend/src/components/Lifespan.tsx`
- `frontend/src/components/PutRight.tsx`
- `frontend/src/components/ConfirmAction.tsx`
- `frontend/src/components/QueryState.tsx`
- `supabase/functions/push-notify/index.ts`
- `supabase/migrations/0117_issues_raised_at_a_service.sql`
- `supabase/migrations/0118_issues_belong_to_a_service_window.sql`
- `supabase/migrations/0119_heads_and_admins_raise_issues_any_time.sql`
- `supabase/migrations/0140_issues_reads_the_grid.sql`
- `supabase/migrations/0187_overwatch_sees_everything_and_changes_almost_nothing.sql`
