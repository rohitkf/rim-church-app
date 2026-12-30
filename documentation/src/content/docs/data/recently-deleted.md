---
title: Recently deleted
description: What waits for 30 days after it is deleted, who can put it back, and what is gone at once.
sidebar:
  order: 5
---

Six kinds of thing are not gone when somebody deletes them. They wait in **Recently deleted** for 30 days, unless the church has set another number. In that time they can be put back as they were. After that a job in the night removes them for good.

There is no single page for it. Each kind waits on the page it was deleted from.

## What goes in

| What | What is kept with it | Where it waits |
|---|---|---|
| An expense claim | Its items, receipts, history, and who the receipts were emailed to | [Expense Claims](/screens/expense-claims) |
| A call request | Its history | [Call Requests](/screens/call-requests) |
| An entry in a pastor's diary | The whole entry, with its repeat | [Pastor's Diary](/screens/pastors-diary) |
| A guest pastor | Every visit, talk, gift and cost, file, and which emails were about which visit. The record of the emails goes when these are gone for good | [Guest Pastors](/screens/guest-pastors), under **Recently removed** |
| One visit of a guest pastor | Its talks, gifts and costs, files, and which emails were about it | [Guest Pastors](/screens/guest-pastors), and [the pastor's own page](/screens/guest-pastor) |
| Somebody on the newcomers list | Everything they gave, with what they said about photographs | [Newcomers list](/screens/newcomers#newcomers-list) |

It does not matter how the thing is deleted. The Owner's deletions go there too.

```mermaid
flowchart TD
  A["Somebody deletes it"] --> B["Message with Undo for 10 seconds"]
  B -->|"Undo"| C["Back as it was"]
  B -->|"No press"| D["Recently deleted"]
  D -->|"Put back"| C
  D -->|"Delete for good"| E["Gone"]
  D -->|"30 days pass"| F["Night job at 03:50 UTC"]
  F --> E
  E --> G["Its files go when the page is next opened by whoever looks after it"]
```

## Who sees it

A person sees only what they may put back. Nobody can read the list any other way. A blocked account sees nothing.

| What | Who may see it, put it back, or delete it for good |
|---|---|
| An expense claim | Whoever deleted it, whoever raised it, and whoever has `claims.decide` (an Admin and a Pastor, out of the box) |
| A call request | Whoever deleted it, and whoever asked for the call |
| A diary entry | Whoever deleted it, the person whose diary it is, and whoever has `diary.others` (an Admin, out of the box). An Admin does not see this for the Owner's diary |
| A guest pastor, or a visit | Whoever has `guests.pastors` (an Admin and a Pastor, out of the box) |
| Somebody on the newcomers list | Whoever has `newcomers.manage` (an Admin, out of the box), and not whoever removed them once they no longer have it |

The Owner sees all of it, and may do all of it.

There is one limit. **A claim that was paid or closed can be deleted for good only by the Owner.** Others who may see it can still put it back.

## Who can delete each one

| What | Who may delete it | What the app asks |
|---|---|---|
| Their own expense claim | Whoever raised it, until it is approved or turned down. After that it counts as any other claim, and they cannot delete it themselves | **Withdraw claim …?**, then **Withdraw the claim** |
| Any other claim | Somebody with `claims.decide`, until it is paid or closed. If the church's card paid, or it is self sponsored, only until it is approved. Not a claim they are owed themselves. After that, only the Owner | **Delete claim …?**, then **Delete the claim** |
| A call request | Whoever asked for the call, and the Owner | **Delete this request?**, then **Delete it** |
| A diary entry | The person whose diary it is, and somebody with `diary.others`. Only the Owner deletes from the Owner's diary | **Delete …?**, then **Delete it** |
| A guest pastor | Somebody with `guests.pastors` | **Remove … from the directory?**, then **Remove them** |
| A visit | Somebody with `guests.pastors` | **Remove the visit of …?**, or **Remove this visit?** when it has no date, then **Remove the visit**. The link to its form stops working |

## Undo, just after deleting

For at least 10 seconds after deleting, the message at the edge of the screen has **Undo** on it.

| What was deleted | The message |
|---|---|
| Your own claim, before it is approved or turned down | **Claim withdrawn** |
| Any other claim | **Claim deleted** |
| A call request, or a diary entry | **Deleted** |
| A guest pastor | Their name, then **is removed from the directory.** |
| A visit | **The visit is removed.** |

Pressing **Undo** does the same as **Put back**, and says **Put back**. If it cannot, it says **It could not be put back from here. Find it under Recently deleted.**

## Where it is on the screen

### Expense Claims, Call Requests and Pastor's Diary

A folded card called **Recently deleted** is near the foot of the page. It is there only when there is something in it for you.

Under the name it says how many there are and how long they are kept: "One claim. Kept for 30 days, then gone for good: put back anything deleted by mistake, or delete it for good now." The number of days is the church's own setting.

Each line shows:

| What | How the line names it |
|---|---|
| A claim | Its number, its amount, what it was for, and who for if it was for somebody else |
| A call request | Its number and what it was about |
| A diary entry | Its title and day |

Under that is when it was deleted, by whom, and the day it is kept until.

| Button | What it does |
|---|---|
| **Put back** | Puts it back at once, without asking. The message is **Put back** |
| **Delete for good** | Asks first, then removes it now. The message is **Deleted for good** |

While either one works, **Put back** says **Working…**, and no button in the list can be pressed.

### Guest Pastors

Press the three dots at the top and choose **Recently removed**. The line under it says **Put back, or delete for good** with a count, or **Nothing waiting**.

A sheet opens with two lists, **Pastors** and **Visits**. At the top it says: "A removed pastor or visit is kept for 30 days, then gone for good. Put back anything removed by mistake, or delete it for good now." When both lists are empty it says **Nothing has been removed in the last 30 days.** The number of days is the church's own setting. Press **Done** to close it.

At the foot of a pastor's own page is **Recently removed visits**, for that pastor only.

The newest 100 of each kind are listed.

## Putting something back

What comes back is the same record, with the same number and the same history. Links to it work again.

| What | What happens when it is put back |
|---|---|
| A claim | It returns at the step it was at. Its history gains the line "Put back after being deleted." Whoever raised it is told. If they put it back themselves, whoever is reviewing it is told. A guest who is owed the money gets an email again, unless the claim is already paid, closed or turned down |
| A call request | It returns with its history. If it still needs a call, whoever was to call is told, or everybody who takes calls if nobody was |
| A diary entry | It returns to the diary. A meeting that somebody booked is booked again, and they are told it is on after all. If somebody else has been given that time since, it is refused until theirs is moved. One deleted before 27 December 2026 stays cancelled |
| A guest pastor | They return with every visit that went with them. A visit removed on its own earlier stays where it is |
| A visit | It returns to its pastor. The pastor has to be in the directory first |

If a person, a guest or a service has gone from the app since, a guest pastor or a visit comes back without that link. A claim, a call request and a diary entry come back only if everybody and everything they name is still there. A purchase request is the exception: a claim comes back without it.

### When it cannot be put back

| Message | What it means |
|---|---|
| **That is no longer in Recently deleted.** | Its time ran out, or somebody else dealt with it first |
| **That is not yours to put back.** | You may not do this one |
| **It is already back.** | Somebody put it back already |
| **Their pastor is not in the directory. Put the pastor back first, then the visit.** | A visit cannot stand without its pastor |
| **Somebody else has a meeting booked at that time now. Move theirs first, then put this one back.** | A pastor gave the time of a deleted meeting to somebody else | Move the other meeting in the diary, then press **Put back** again |
| **It can't be put back: somebody or something it names is no longer in the app.** | It needs something that is gone, such as an account that was removed or a team that was deleted |
| **This is claimed back already, on expense claim** and its number | The purchase was claimed again on another claim while this one was deleted |
| **It could not be put back.** | Something else went wrong. Try again |

## Deleting for good

The app asks first: **Delete … for good?** The words depend on what it is.

| What | What it says goes |
|---|---|
| A claim | **The claim, its history and its receipts go. It cannot be put back after this.** |
| A call request | **The request and everything that was done about it go. It cannot be put back after this.** |
| A diary entry | **The entry goes. It cannot be put back after this.** |
| A guest pastor | **Their record, every visit, what they spoke at, what they were given and their files go with them, and so do any of their visits removed on their own. It cannot be put back after this.** |
| A visit | **The visit, the form they sent for it and its files go. It cannot be put back after this.** |

Press **Delete for good** to go on. Deleting a pastor also takes the visits of theirs that were removed on their own. The message then counts them: "Deleted for good, with 2 removed visits of theirs".

| Message when it is refused | What it means |
|---|---|
| **That is not yours to delete.** | You may not do this one |
| **A claim that was paid is the church's record, and only the Owner can delete it for good.** | It was paid or closed. Ask the Owner, or put it back |
| **It could not be deleted.** | Something else went wrong. Try again |

## Who is told when something is deleted

| What | Who hears |
|---|---|
| A claim its raiser withdrew | The people who were to approve it |
| A claim somebody else deleted | Whoever raised it |
| A claim for a guest who had been told of it | The guest, by email, unless the claim was already paid, closed or turned down |
| A call request that still needed a call | Whoever had taken it, or everybody who takes calls |
| A diary entry that was a booked meeting | Whoever booked it. They are told it is cancelled |
| A guest pastor or a visit | Nobody |

Nobody is told when something is deleted for good, or when its time runs out.

## How long, and its files

The job `empty-recycle-bin` runs every night at 03:50 [UTC](/start/words#keeping-and-clearing). It removes what has waited longer than the setting.

| Setting | Starts at | Limits | Where |
|---|---|---|---|
| **Deleted things can be put back for** | 30 days | 1 to 90 | [Settings › General](/settings/general) |

A smaller number counts for what is already waiting. It takes effect the same night.

Files, such as receipts and photos, stay in storage as long as the record waits. The database cannot remove files itself. After the record is gone, its files are removed the next time the page is opened by somebody who looks after it: `claims.decide` for receipts, `guests.pastors` for a pastor's files. A receipt has to be an hour old by then, and a pastor's file a day old. See [How long things are kept](/data/how-long-things-are-kept).

## What does not go there

Everything else is gone at once when it is deleted. The app asks first for the big ones. Many have a gentler way.

| What | What to do instead of deleting |
|---|---|
| Services, sessions, templates, set lists and songs | |
| Teams, roles, members, guests and rota places | |
| Equipment in the inventory | **Retire instead** keeps the item and its history |
| Purchase requests and wishes | |
| Registration events | Cancel the event. Every order is kept |
| One registration | A change has its own **Undo**, for 10 minutes |
| Church events in the calendar | |
| Board posts, team chat, church updates and polls | |
| Issues, debriefs and feedback | Mark an issue resolved |
| Prayer requests | Close it. It can be opened again until it is cleared |
| Call requests | Withdraw it. It stays on record |
| Gifts, givers and collections | |
| Staff on the staff list | They cannot be deleted. **Take off the list** keeps their hours, and they can be put back |
| Stage blocks, stage areas and stage templates | |
| Categories of claims and calls | Hide them. They cannot be deleted |
| Accounts and invitations | Block the account. It can be unblocked |
| Bank accounts and links on the Giving page | |
| Notices at the top of the app | |

Some parts of the six kinds do not go there either:

- a file, a talk, a service or a line of money taken off a guest pastor on its own
- a guest pastor joined to another as the same person
- one day taken out of a repeating diary entry (**Taken out**), or a repeat that is ended from a day on (**Ended**). The message has its own **Undo**. If that does not work it says **It could not be put back. Open the entry and change when it repeats.**
- a booked meeting that the person who booked it cancels
- the call requests and the diary of an account that is removed. Diary entries of theirs already there go for good

Nothing cleared by a timed job goes there. What [Erase data](/settings/erase-data) clears cannot be put back.

## How it is stored

One table, `recycle_bin`, holds them all. Each row has the kind of thing, its name for the list, who deleted it and when, and a full copy of the record with everything that belonged to it. Putting it back writes the copy into the tables it came from and removes the row.

No screen reads that table itself. The app goes through four functions, and each checks who is asking.

| Function | What it does |
|---|---|
| `recycle_bin_list` | Lists what this person may put back, newest first |
| `recycle_bin_restore` | Puts one back, from the list |
| `recycle_bin_restore_item` | Puts one back, from **Undo** |
| `recycle_bin_delete` | Deletes one for good |

The table is on [The app itself](/database/platform), and the job on [Timed jobs](/database/timed-jobs).

## Where it lives in the code

- `frontend/src/lib/recycleBin.ts`
- `frontend/src/components/RecentlyDeleted.tsx`
- `frontend/src/components/ExpenseClaimCard.tsx`
- `frontend/src/components/DiaryEntrySheet.tsx`
- `frontend/src/components/GuestVisitCard.tsx`
- `frontend/src/pages/ExpenseClaimsPage.tsx`
- `frontend/src/pages/CallRequestsPage.tsx`
- `frontend/src/pages/PastorDiaryPage.tsx`
- `frontend/src/pages/GuestPastorsPage.tsx`
- `frontend/src/pages/GuestPastorPage.tsx`
- `supabase/migrations/0359_a_recycle_bin_for_thirty_days.sql`
- `supabase/migrations/0373_a_guest_pastor_removed_can_be_put_back.sql`
- `supabase/migrations/0397_a_removed_guest_pastor_or_visit_can_be_deleted_for_good.sql`
- `supabase/migrations/0400_anything_in_recently_deleted_can_be_deleted_for_good.sql`
