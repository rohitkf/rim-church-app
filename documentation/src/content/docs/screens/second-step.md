---
title: Second step
description: The page that asks for a six-digit code after the password, which is built but switched off.
sidebar:
  order: 58
---

A second step is a code from an app on somebody's phone, asked for after the password. Somebody who learns the password alone then still cannot get in. This page asks for that code. It has no address of its own: it stands in place of the whole app until the code is right.

:::note
The second step is switched off. Nobody is offered it, so nobody can set one up, and in ordinary use nobody sees this page. It is described here because the page and the rules behind it are part of the app.
:::

## Who can open it

| Who | Sees it |
|---|---|
| Owner, Admin, Overwatch, Pastor, Team Head, Assisting Head, Team Coordinator, Team Member, Church Member | Only when their own account has an authenticator app set up, and only after the password is accepted |
| Signed out | No |

No right decides it, and no role is made to have one. It belongs to the account.

The database holds to it as well as the page. While a code is owed, it refuses every request from that account except the one that asks what is in the way.

## Who can do what

What each person could do if it were switched on:

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Type their own code | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | none needed |
| See who has a second step | Yes | No | No | No | No | No | No | No | No | The Owner's alone |
| Clear somebody's second step | Yes | No | No | No | No | No | No | No | No | The Owner's alone |

The last two are not cells in the grid and cannot be given to anybody.

## What is on the page

| What you see | What it does | When it shows |
|---|---|---|
| A padlock and **Second step** | | Always |
| **Enter the code from your authenticator app** | Names the page. The browser's tab says **Enter your code** | Always |
| **Your password was right. Open the authenticator app on your phone and type the six digits it shows for this account** with their email | Says what to do, and which account | Always |
| **Six-digit code** | Takes digits only. The page checks the code by itself when the sixth digit is typed | Always |
| **Finish signing in** | Checks the code. It reads **Checking…**, and is grey until there are six digits | Always |
| **Sign out** (**Signing out…**) | Goes back to [Sign in](/screens/sign-in) | Always |
| **Lost the phone it is on? Ask the church's Owner to clear your second step. Your password alone will sign you in again, and you can set a new one up.** | | Always |

When a code is not taken, the box is emptied for the next one, and it says why:

| Message | Why |
|---|---|
| **That code was not accepted. Codes change every 30 seconds: enter the one showing now.** | A wrong or old code |
| **Too many tries. Wait a minute, then enter a new code.** | The sign-in service is slowing the guesses |
| **That took too long. Enter the code showing now.** | The try ran out of time |
| The sign-in service's own words, or **The code could not be checked. Try again.** when it gives none | Anything else |

### In Settings, under Your account

Two cards would stand at the top of [Your account](/settings/your-account). Neither is drawn while the second step is switched off.

**A second step at sign-in** is for everybody, about their own account.

| When | What you see | What it does |
|---|---|---|
| Off | **Off. Your password alone signs you in.** | |
| Off | **Set up an authenticator app** (**Starting…**) | Opens the setting up |
| Setting up | Three numbered steps, a QR code, and **No camera? Type this in instead:** with the same code in letters, in groups of four | The authenticator app on the phone reads one or the other |
| Setting up | **The six digits it shows** | Takes digits only. It has to be filled in |
| Setting up | **Turn it on** (**Checking…**) | Checks the digits and says **Second step is on**. It is grey until there are six. A wrong code gets the same messages as the page above |
| Setting up | **Cancel** | Throws the setting up away. Nothing changes until a code has been accepted |
| On | **On since** and the date, then what to do about a lost or a new phone | |
| On | **Turn it off** (**Turning it off…**) | Asks **Turn the second step off?**, "Your password alone will sign you in. You can set it up again at any time." Then it says **Second step is off** |

Once it is on, the person's other devices are signed out, and each asks for a code.

**Other people’s second step** is for the Owner. It lists by name everybody else who has set one up, or says **Nobody else has set one up.** Somebody without a name is **Somebody with no name yet**. **Clear** asks **Clear (name)’s second step?**, "Only do this when they have asked you themselves. Their password alone will sign them in until they set a new one up." **Clear it** does it, and says **Second step cleared**. In a [preview](/access/previews) of another role this card is not there.

If something fails, the card says **Could not start setting it up.**, **Could not turn it off.** or **Could not clear it.**

## How it works

```mermaid
flowchart TD
  A["Password accepted"] --> B{"Does the account have an authenticator?"}
  B -- "No" --> E["On to the other checks"]
  B -- "Yes" --> C["This page"]
  C --> D{"Is the code right?"}
  D -- "No" --> C
  D -- "Yes" --> F["The app starts afresh"]
  F --> E
```

- It comes before the [blocked and closed pages](/screens/closed-blocked-updating) and before the [joining form](/screens/joining-form).
- With the right code the whole app is loaded again, so that nothing half-read stays on the screen.
- If the app cannot find out in a moment and a half whether a code is owed, it goes on. The database still refuses until the code is given, and the page then appears.
- While it is switched off, [Settings › Your account](/settings/your-account) shows neither the card for setting one up nor the Owner's list of who has one.

## What it tells people

Nothing. No notification, push or email comes from this page.

## What is kept, and for how long

The link between an account and an authenticator app is kept by the sign-in service, not in the church's own tables, and goes with the account. The code itself is never kept.

## Settings that change this page

None. Switching the second step on is a change to the app and to the sign-in service's own configuration, made by a developer.

## Where it lives in the code

- `frontend/src/pages/SecondStepPage.tsx`
- `frontend/src/components/ProtectedRoute.tsx`
- `frontend/src/components/SecondStepCard.tsx`
- `frontend/src/components/SecondStepPeopleCard.tsx`
- `frontend/src/lib/secondStep.ts`
- `frontend/src/lib/useSecondStep.ts`
- `frontend/src/pages/SettingsPage.tsx`
- The database functions `reject_removed_user`, `my_standing`, `second_step_people` and `second_step_clear`
