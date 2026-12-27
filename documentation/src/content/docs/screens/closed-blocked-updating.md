---
title: Closed, blocked and updating
description: The pages that stand in place of the app when it is closed, being updated or broken, when an account is blocked, or when an address leads nowhere.
sidebar:
  order: 60
---

These are the pages somebody meets when the page they asked for cannot be shown. None has an address of its own. Each one appears in place of what was asked for, says why in plain words, and offers a way on. As soon as the reason has gone, the app comes back.

| The page | When it appears |
|---|---|
| [Closed for maintenance](#closed-for-maintenance) | A notice has closed the app for a while |
| [Account blocked](#account-blocked) | This one account has been blocked |
| [The app is being updated](#the-app-is-being-updated) | A new version is half way out |
| [Can't reach the server](#cant-reach-the-server) | The app cannot find out who is there |
| [Page not found](#page-not-found) | The address leads nowhere |
| [This page couldn't be loaded](#this-page-couldnt-be-loaded) | The app was updated while a tab stood open, or the connection dropped |
| [This page ran into a problem](#this-page-ran-into-a-problem) | Something in the app went wrong |
| [Missing configuration](#missing-configuration) | A developer's copy is not set up |

## Who can open it

Nobody opens these by choice. This is who can meet each one, out of the box:

| Page | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Signed out |
|---|---|---|---|---|---|---|---|---|---|---|
| Closed | No | No | Yes | Yes | Yes | Yes | Yes | Yes | Yes | No |
| Blocked | No | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | No |
| All the others | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |

- Who may carry on while the app is closed is a right the church can change: `app.open_when_closed`. Whoever may write notices, `settings.notices`, is let in as well, so that somebody can always open the app again.
- The Owner can never be shut out by a closure or a block.
- **Closed and blocked are enforced by the database.** While either is in force it refuses every request from that person but the one that asks what is in the way. The page is only the explanation.

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Close the app, and open it again | Yes | Yes | No | No | No | No | No | No | No | `settings.notices` |
| Use the app while it is closed | Yes | Yes | No | No | No | No | No | No | No | `app.open_when_closed` or `settings.notices` |
| Block and unblock somebody | Yes | Yes | No | No | No | No | No | No | No | `people.block` |
| Block or unblock somebody who is an Admin | Yes | Not until Admin is taken away | No | No | No | No | No | No | No | The Owner's alone while they are an Admin |
| Read what went wrong on people's devices | Yes | Yes | No | No | No | No | No | No | No | `settings.health` |

Those with a key are cells in [Access & Privileges](/settings/access-and-privileges), so the Owner can give them to other people or take them from Admins.

## Which comes first

```mermaid
flowchart TD
  A["Somebody opens the app"] --> B{"Is a new version half way out?"}
  B -- "Yes" --> C["The app is being updated"]
  B -- "No" --> D{"Signed in?"}
  D -- "Cannot tell" --> E["Can't reach the server"]
  D -- "No" --> F["Sign in"]
  D -- "Yes" --> G{"Blocked?"}
  G -- "Yes" --> H["Account blocked"]
  G -- "No" --> I{"Closed, and not let in?"}
  I -- "Yes" --> J["Closed for maintenance"]
  I -- "No" --> K["The joining form if owed, then the app"]
```

Between signing in and the question of a block comes the [second step](/screens/second-step), for an account that has one. The app waits a second and a half at most to hear whether somebody is blocked or shut out. If it has not heard by then it opens, and the database still refuses what it should. The page then takes over as soon as the answer comes.

## Closed for maintenance

| What you see | What it does |
|---|---|
| An orange cog and **Closed for maintenance** | |
| A heading, and words under it | The title and message of the notice that closes the app, just as they were written. Up to 80 and 600 letters |
| **The app opens again on** a day and time | When the closing ends, in the reader's own clock, such as "Sat 15 Nov, 9:00 am" |
| **Nothing of yours is lost. This page looks again by itself every minute and opens the app as soon as it can.** | |
| **Try again** (**Checking…**) | Asks at once |
| **Sign out** (**Signing out…**) | Signs this device out |

How closing works:

- The app is closed from [Settings › App notices](/settings/app-notices), by a notice of the kind **Maintenance** with a time to close and a time to open again.
- It closes and opens by the clock. Nobody has to be there. Stopping or deleting the notice opens the app at once.
- Somebody in the middle of something when it closes meets this page the next time the app asks the database for anything. What they had typed and not saved is lost, unless that page keeps a draft.
- If two closings overlap, the page shows the one that ends last.
- When the app opens again, the page loads it afresh, so nothing old is left on the screen.
- Pages that need no account, such as [Sign in](/screens/sign-in), [a registration form](/screens/register-form) and [a ticket](/screens/ticket), stay open to people who are signed out.

## Account blocked

| What you see | What it does |
|---|---|
| A red padlock and **Account blocked** | |
| **Your account has been blocked by an administrator** | |
| **You can't use the app while the block is in place. Please contact a church Admin to resolve this.** | |
| **Signed in as** and their email | So they can say which account it is |
| **Blocked on** a day and time | |
| **Nothing of yours has been removed. This page checks again by itself every minute and opens the app as soon as the block is lifted.** | |
| **Try again** (**Checking…**) | Asks at once |
| **Sign out** (**Signing out…**) | Signs this device out |

How blocking works:

- It is done from [Volunteers](/screens/volunteers) or from a [person's page](/screens/person), with an optional reason of up to 300 letters. Only people with `people.block` can read the reason. The page never says who blocked them or why.
- A blocked person can still sign in. This page is all they get, whatever roles they hold.
- They stay on their teams and on the rota, and all that is theirs stays. Unblocking gives everything back as it was.
- Nobody can block themselves or the Owner. While somebody is an Admin, only the Owner can block or unblock them.
- Blocking is not removing. Removing an account deletes it, and that person is sent to [Sign in](/screens/sign-in) with a message.

## The app is being updated

An update has two parts: the app itself, and the database behind it. If the app arrives a moment before the database is ready, this page fills the gap.

| What you see | What it does | When |
|---|---|---|
| **One moment** and **The app is being updated** | | Always |
| **A new version is going out and its last part has not arrived yet. It usually takes a minute or two.** | | Always |
| **Nothing of yours is lost. This page looks again by itself every few seconds and opens the app as soon as it can.** | It looks every 15 seconds | Always |
| **Try now** (**Checking…**) | Looks at once | Always |
| **Open the app anyway** | Opens the app as it is, until the page is next loaded | After 45 seconds |
| **Still waiting? You can carry on: most of the app works, and anything new may not until the update finishes.** | | After 45 seconds |

- It covers every page of the app, those that need no account included.
- Each version of the app knows which database it needs. The page shows only when the database has clearly answered with an older number. If it cannot be asked, the app opens.
- An answer that all is well is believed for 5 minutes. The app asks again sooner if the database says that something it asked for does not exist.
- This is not the message about a new version being ready to load. That one is part of the [app's frame](/screens/app-frame).

## Can't reach the server

When the app cannot find out whether anybody is signed in, because the question failed or 8 seconds went by, it says **Can't reach the server** and **Your connection or the service is unavailable, so we couldn't check whether you're signed in.**, with the reason under it, such as **The server took too long to answer.**

| What you see | What it does |
|---|---|
| **Try again** | Loads the page again |
| **Clear this app's data and reload** (**Clearing…**) | Throws away the copy of the app on this device, and signs this device out. Nothing in the church's records is touched |

While it is still trying, the screen says **Loading…**. After 5 seconds it adds that this is taking longer than it should, with the same button.

## Page not found

| What you see | What it does |
|---|---|
| **Error 404** and **Page not found** | 404 is the web's number for "no such page" |
| **There's nothing at this address. It may have been mistyped, or the page has moved or been removed.** | |
| The address, in a grey box | So a slip in it can be seen |
| **Back to the Dashboard** | Opens the [Dashboard](/screens/dashboard) |
| **Go back** | One page back. It shows only when there is a page to go back to |

- It shows to anybody, signed in or not.
- An address inside Settings that does not exist goes to [the front page of Settings](/settings/hall) instead.
- A page that exists but is not open to that person is a different thing. See [Page access](/access/page-access).

## This page couldn't be loaded

The app is fetched in pieces. After an update, a tab that has stood open may ask for a piece that is no longer there.

The app first loads itself again without asking, and that nearly always settles it. It does this once in a minute at most, so it can never go round in circles. If it did not help, this page shows:

| What you see | What it does |
|---|---|
| **This page couldn't be loaded** | |
| **The app has been updated since this tab was opened, or the connection dropped while the page was loading. Reloading brings in the current version.** | |
| **Nothing you have saved is affected.** | |
| **Reload the app** | Loads the current version |
| **Back to the Dashboard** | Not shown when they are on the Dashboard already |

## This page ran into a problem

| What you see | What it does |
|---|---|
| **This page ran into a problem** | |
| **It couldn't be shown, and it isn't something you did. Going back to the Dashboard usually clears it. If it keeps happening, please tell an Admin which page it was.** | On the Dashboard itself it says **Reloading usually clears it.** |
| **It has been reported. Reference** and eight characters | The number to read out to whoever looks into it. It appears a moment after the page, and not at all with no connection |
| **Technical details** | Opens to show the error in one line, the address, and which build of the app it was |
| **Back to the Dashboard** and **Try again** | On the Dashboard itself there is one button, **Reload the app** |

What is reported, and how it is held back:

- The report holds the error, the page, the build, the kind of device and the size of its window, whether the app is installed on it, and who was signed in. The reference finds it in [Settings › App health](/settings/app-health).
- Private codes in the address of a ticket, a claim or a guest's page are taken out before it is sent.
- The same error from the same person on the same page and build within an hour is counted, not written again.
- There is a ceiling on how many reports are taken, from one person and in all.
- Some errors never bring up this page and are reported all the same: one behind the scenes, or a read or a save that failed because the app and the database do not agree.
- No signal, an old tab, a blocked or removed account and a closed app are not errors, and are not reported.

## Missing configuration

**Missing configuration** is for developers. It shows when a copy of the app was built without being told which database to use, names the two missing values, `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, and says to copy `.env.example` to `.env`. Nobody using the church's own app should ever see it. If they do, the last [deployment](/build/deploying) went out without its settings.

## What it tells people

- Closing the app sends nothing by itself. The notice shows at the top of every page beforehand, from whenever it is set to start, so people have warning. To tell people directly, [send an alert](/settings/send-an-alert) as well.
- Blocking and unblocking send nothing. While a block is in place, pushes to that person's phone stop.
- An error report sends nothing to the person who met it. [App health](/settings/app-health) is where the church sees them.

## What is kept, and for how long

| What | Table | How long |
|---|---|---|
| The notice that closes the app | `app_notices`, see [Platform](/database/platform) | Until somebody deletes it |
| A block: who, when, by whom, and the reason | `account_blocks`, see [People](/database/people) | Until they are unblocked, or the account is removed. No history of old blocks is kept |
| Error reports | `client_errors`, see [Platform](/database/platform) | 30 days after the error was last seen |

A device remembers only that it reloaded itself a moment ago.

## Settings that change this page

| Where | What it changes |
|---|---|
| [Settings › App notices](/settings/app-notices) | When the app is closed, when it opens, and the words on the closed page |
| [Settings › Access & Privileges](/settings/access-and-privileges) | Who may use the app while it is closed, who may write notices, who may block |
| [Settings › App health](/settings/app-health) | Nothing on these pages, but the errors they report are read there |

## When something goes wrong

| What happens | What to do |
|---|---|
| The app was closed by mistake | The Owner, an Admin or anybody with `settings.notices` can still get in. Stop the notice in [App notices](/settings/app-notices) |
| Somebody is still on the closed page after it opened | It looks every minute. **Try again** asks at once |
| Somebody blocked says they do not know why | The reason, if one was given, is on their [person's page](/screens/person) for whoever may block |
| **The app is being updated** stays for many minutes | **Open the app anyway** is safe to press. Then tell a developer |
| The same page breaks again and again | Give the eight-character reference to an Admin |

## Where it lives in the code

- `frontend/src/pages/ClosedPage.tsx`
- `frontend/src/pages/BlockedPage.tsx`
- `frontend/src/pages/UpdatingPage.tsx`
- `frontend/src/pages/NotFoundPage.tsx`
- `frontend/src/pages/RouteErrorPage.tsx`
- `frontend/src/pages/ConfigErrorPage.tsx`
- `frontend/src/components/ErrorScreen.tsx`
- `frontend/src/components/ErrorBoundary.tsx`
- `frontend/src/components/ProtectedRoute.tsx`
- `frontend/src/components/DatabaseGate.tsx`
- `frontend/src/components/BlockAccountDialog.tsx`
- `frontend/src/lib/accountBlocks.ts`
- `frontend/src/lib/appNotices.ts`
- `frontend/src/lib/clientErrors.ts`
- `frontend/src/lib/databaseVersion.ts`
- `frontend/src/lib/pageErrors.ts`
- `frontend/src/lib/schemaNeeds.ts`
- `frontend/src/lib/standing.ts`
- `frontend/src/lib/useDatabaseVersion.ts`
- `frontend/src/lib/useStanding.ts`
- The database functions `reject_removed_user`, `my_standing`, `block_account`, `unblock_account`, `report_client_error` and `health`
