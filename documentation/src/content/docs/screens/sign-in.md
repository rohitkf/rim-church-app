---
title: Sign in
description: The page where somebody gives their email and password to get into the app, and everything that happens between pressing the button and seeing the Dashboard.
sidebar:
  order: 55
---

Sign in is the way into the app for everybody who has an account. Its address is `/login`. Anybody who opens a page of the app without being signed in is sent here, and once they are in they carry on to the page they asked for.

A new person starts at [Sign up](/screens/sign-up) instead. A forgotten password is dealt with on [Reset password](/screens/reset-password).

## Who can open it

| Who | Can open it |
|---|---|
| Owner, Admin, Overwatch, Pastor | Yes, while signed out |
| Team Head, Assisting Head, Team Coordinator | Yes, while signed out |
| Team Member, Church Member | Yes, while signed out |
| Signed out | Yes |

There is no right for this page and the church cannot close it. Somebody already signed in never sees it: they go straight on to the page they were headed for, or to the [Dashboard](/screens/dashboard).

## Who can do what

What is on this page is the same for every kind of person, because the app does not yet know who is there.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Sign in with their own email and password | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | none needed |
| Ask for a link to a new password | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | none needed |
| Read what the app keeps | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | none needed |
| Sign in as somebody else | No | No | No | No | No | No | No | No | No | nobody can |

Nobody, the Owner included, can read somebody's password or sign in as them. The Owner sees the app as a role would see it with [previews](/access/previews), which is a different thing.

## What is on the page

One card in the middle of the screen, on every size of device.

### The card

| What you see | What it does | When it shows |
|---|---|---|
| A square mark reading **RIM**, with the church's name beside it | Says whose app this is | Always |
| **Sign in** | Names the page, and the browser's tab | Always |
| A grey box above the form | Says why somebody has been brought here. The five things it can say are below | Only when there is a reason |
| **Email** with a red star | The account's email address. The browser may offer the one it remembers | Always |
| **Password** with a red star | The account's password | Always |
| An eye inside the password box | Shows what is typed, and hides it again. A screen reader calls it **Show password** and **Hide password** | Always |
| **Forgot?** beside the word Password | Opens [Reset password](/screens/reset-password), with the email already typed carried across | Always |
| A red box under the password | Says why signing in did not work | After a failed try |
| **Sign in**, the full width of the card | Signs in. It reads **Signing in…** and cannot be pressed again while it works. Pressing Enter in either box does the same | Always |
| **No account yet? Sign up** | Opens [Sign up](/screens/sign-up) | Always |
| **What the app keeps about you** | Opens [the privacy page](/screens/privacy-page) | Always |

If a box is empty, or the email has no @ in it, the browser's own message points to it and nothing is sent.

### The grey box

| What it says | Why |
|---|---|
| **Your account has been removed, and what was only yours went with it. The church keeps its own records, such as expense claims and giving.** | They have just removed their own account in [Settings › Your account](/settings/your-account). It shows for two minutes after |
| **Your account is no longer active. Speak to a church Admin if you think that is wrong.** | Their account was removed by somebody else. If they had the app open at the time, the next thing they do in it brings them here |
| **This device had not been used for 30 days, so it was signed out. Sign in again to carry on.** | See [Staying signed in](#staying-signed-in). It is said once |
| **That link has expired, or has already been used. If you have confirmed your email, sign in below. If not, sign up again with the same address and a new link is sent.** | They pressed the link in a confirmation email too late, or a second time |
| **That link did not work. Sign in below, or sign up again with the same address for a new one.** | The link failed for some other reason |

A message about a removed account takes the place of the others, so nobody reads two reasons at once.

### The red box

| What it says | What it means |
|---|---|
| **That email and password don't match.** then **Check the email address first. If the password is the part you're not sure of, trying it again won't help — set a new one instead.** and a link, **Reset my password** | No account has that email with that password. The sign-in service does not say which of the two is wrong |
| **That email and password don't match.** then what is wrong with the address, and **Did you mean** with a corrected address to press | The address typed cannot be a real one, for example it ends in ".con". Pressing the corrected address puts it in the box |
| **Too many wrong passwords. Try again in 1 minute, or press “Forgot?” to choose a new one.** | They pressed again during the wait that follows five wrong passwords, see below. Each press shows the time that is left |
| **Could not reach the server. Check your connection and try again.** | The device is offline, or nothing answered |
| **The server took too long to respond. Check your connection and try again.** | The answer never came |

Under a "nothing answered" message there is often a second line of advice. It is one of these:

- **The server is reachable, so the sign-in request itself is being stopped before it gets there — usually a browser extension, a VPN, or a network that filters traffic. Try a private window with extensions off, or a different network such as your phone's hotspot.**
- **The server can't be reached from this device at all. Check your connection, then try again.**

### While the app opens

After the password is accepted, and each time the app is opened, there is a short moment with **Loading…** in the middle of the screen. After 5 seconds it adds: **This is taking longer than it should. If it doesn't come back, clearing the app's stored copy usually fixes it — nothing you've saved is kept there.** with a button, **Clear this app's data and reload** (**Clearing…**).

If the app cannot find out whether anybody is signed in, because the question failed or 8 seconds went by, the screen reads **Can't reach the server** and **Your connection or the service is unavailable, so we couldn't check whether you're signed in.** The reason is under it in small type, such as **The server took too long to answer.** There are two buttons:

| Button | What it does |
|---|---|
| **Try again** | Loads the page again |
| **Clear this app's data and reload** | Throws away the copy of the app kept on this device and signs this device out, then starts afresh. Nothing in the church's records is touched |

## How it works

### From the button to the app

```mermaid
flowchart TD
  A["Press Sign in"] --> B{"Told to wait after five wrong passwords?"}
  B -- "Yes" --> C["Says how long to wait"]
  B -- "No" --> D["Ask the sign-in service"]
  D --> E{"What comes back?"}
  E -- "Refused" --> F["Says why, in a red box"]
  E -- "Nothing for 6 seconds" --> G["Ask a second way as well"]
  G --> E
  E -- "Accepted" --> H{"Anything in the way?"}
  H -- "Second step owed" --> I["The six-digit code page"]
  H -- "Blocked" --> J["The blocked page"]
  H -- "App closed" --> K["The closed page"]
  H -- "Details missing" --> L["The joining form"]
  H -- "Nothing" --> M["The page they asked for"]
```

The checks after a password is accepted are always made in that order:

1. **A code from an authenticator app**, if their account has one. See [Second step](/screens/second-step), which is switched off at present.
2. **A block** on their account. See [Closed, blocked and updating](/screens/closed-blocked-updating).
3. **The app being closed** for maintenance.
4. **The joining form**, if they have never filled it in or something the church asks for is missing. See [Joining form](/screens/joining-form).

### Where they land

If somebody opens a link to a page, for example from a notification or a message with a poll in it, and is not signed in, the app remembers the address, shows this page, and takes them to it after. This works only for pages of this app. With nowhere in particular to go, they land on the Dashboard.

### Two ways to the server

Some networks let a phone read the app and yet stop the sign-in itself. So the app has a second way to the same service, through its own web address.

- It asks the ordinary way first.
- If nothing has come back after **6 seconds**, it asks the second way at the same time. Whichever answers first is used.
- If nothing has come back after **20 seconds** it gives up on the first way and tries the second once more on its own.
- If the second way is the one that answered, the app keeps using it on that device.
- If neither answers, a small test tells the two kinds of trouble apart, and the page gives the advice above.

### Five wrong passwords

Wrong passwords are counted for each email address. Five within **15 minutes** and the page asks for a wait before it tries that address again. The fifth says so by itself: **That is 5 wrong passwords. Try again in 1 minute, or press “Forgot?” to choose a new one.**

| Which time | The wait |
|---|---|
| First | 1 minute |
| Second | 5 minutes |
| Third and after | 15 minutes |

Signing in properly sets the count back to nothing. Choosing a new password by email is open during a wait. These numbers are fixed in the app, not a setting. The sign-in service has its own limit on tries as well.

### Staying signed in

- Signing in lasts. Closing the app, or restarting the phone, does not sign anybody out.
- A device that has not been used for **30 days** is signed out the next time the app is opened on it. Using the app at all starts the 30 days again. The number is fixed in the app.
- **Sign out** in the [account menu](/screens/app-frame) signs out that one device. A phone and a computer are separate. It also forgets the recent searches on that device, and ends the Owner's pass to this documentation in that browser.

### What the database holds to

Signing in proves who somebody is. What they may then read or change is decided by the database on every single request, not by this page. Before it answers anything, it refuses an account that has been removed, one that is blocked, one that still owes a second step, and anybody not allowed in while the app is closed. See [How rights work](/access/how-rights-work).

## What it tells people

Signing in sends nothing to anybody. No email or notification says that somebody signed in, and no message goes out after wrong passwords.

When an invited person signs in for the first time, their invitation is marked as accepted in the [invitation history](/screens/volunteers), and they are put on the team the invitation named.

## What is kept, and for how long

| What | Where | How long |
|---|---|---|
| The email, and the password in a scrambled form nobody can turn back | The sign-in service that comes with the database | Until the account is removed |
| When the account last signed in | The same place. It can be seen in the [volunteers export](/data/exports) by somebody with `people.contacts` | Until the account is removed |
| That this device is signed in | On the device | Until sign-out, 30 days unused, or **Clear this app's data and reload** |
| When this device was last used, and which way to the server works | On the device | Until the browser's stored data is cleared. Being signed out for 30 days unused starts the first one afresh |
| The person's name, roles and standing | Read from the database as the app opens, see [People](/database/people) and [Permissions](/database/permissions) | Read again as they use the app |

## Settings that change this page

None. The words, the waits and the 30 days are part of the app. What changes who gets past it:

| Where | What it changes |
|---|---|
| [Settings › App notices](/settings/app-notices) | A maintenance notice can close the app between two times |
| [Volunteers](/screens/volunteers) or a [person's page](/screens/person) | Block, unblock or remove an account |
| [Settings › Your account](/settings/your-account) | Download what is held about you, or remove your own account |

## When something goes wrong

| What happens | What to do |
|---|---|
| The password is refused again and again | Press **Forgot?** and choose a new one. Check the email first: a wrong address looks the same as a wrong password |
| They signed up but never pressed the link in the email | The page shows the sign-in service's own message that the email is not confirmed. Find the email, or [sign up](/screens/sign-up) again with the same address to be sent a new one |
| It works on mobile data and not on the church's wifi | The network is stopping it. The advice line says so |
| The app keeps opening on **Loading…** | Wait for the button **Clear this app's data and reload**, press it, and sign in again |
| They are signed out with no message | They signed out on that device, or the browser's stored data was cleared |

## Where it lives in the code

- `frontend/src/pages/LoginPage.tsx`
- `frontend/src/components/AuthCard.tsx`
- `frontend/src/components/PasswordInput.tsx`
- `frontend/src/components/ProtectedRoute.tsx`
- `frontend/src/auth/AuthContext.tsx`
- `frontend/src/lib/afterSignIn.ts`
- `frontend/src/lib/authLinks.ts`
- `frontend/src/lib/authProbe.ts`
- `frontend/src/lib/documentation.ts`
- `frontend/src/lib/emailAddress.ts`
- `frontend/src/lib/idleSignOut.ts`
- `frontend/src/lib/resetApp.ts`
- `frontend/src/lib/signInFallback.ts`
- `frontend/src/lib/signInHedge.ts`
- `frontend/src/lib/signInTries.ts`
- `frontend/src/lib/signInWords.ts`
- `frontend/src/lib/supabaseRoute.ts`
- The database function `reject_removed_user`
