---
title: Reset password
description: How somebody who has forgotten their password gets a new one by email, and how an invited person sets their first.
sidebar:
  order: 57
---

Two small pages work together here. The first, `/forgot-password`, sends a link to an email address. The second, `/reset-password`, is where that link lands, and where a new password is chosen. The second page also welcomes somebody who was invited, because setting a first password is the same act.

This is the only place a password is changed. Settings has no box for it: somebody who knows their password and wants a different one uses these pages too.

## Who can open it

| Who | Asking for a link (`/forgot-password`) | Choosing a password (`/reset-password`) |
|---|---|---|
| Signed out | Yes | Yes, but it only works by way of a link that is still good |
| Owner, Admin, Overwatch, Pastor, Team Head, Assisting Head, Team Coordinator, Team Member, Church Member | Yes | Yes, for their own account |

No right decides this and the church cannot change it. A link works for one account: the one whose email address it was sent to. The sign-in service holds to that, not the page.

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Ask for a link | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | none needed |
| Set a new password | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | none needed |
| Set or see somebody else's password | No | No | No | No | No | No | No | No | No | nobody can |

An Admin or the Owner who is asked for help tells the person to press **Forgot?** on [Sign in](/screens/sign-in). There is no button to do it for them.

## What is on the page

### Reset your password

| What you see | What it does |
|---|---|
| **Reset your password** | Names the page and the browser's tab |
| **Enter the email you signed up with and we'll send you a reset link.** | |
| **Email**, needed | Already filled in when they come from Sign in or Sign up with an address typed |
| **Send reset link** | Sends the email. It reads **Sending…** while it works |
| **Back to sign in** | Opens [Sign in](/screens/sign-in) |

An address that cannot be a real one is refused before anything is sent, with the same words the [sign-up form](/screens/sign-up) uses.

Afterwards the card is headed **Check your email** and says **If an account exists for** the address typed, **we've sent a link to reset the password. Use it soon: it only works for a short time, and once.** It says exactly this whether or not there is an account, so the page never tells a stranger who belongs to the church.

### Choose a new password

What the page looks like depends on the link.

| The heading | What it means | What can be done |
|---|---|---|
| **Checking your link…** with **One moment.** | The link is being read | Wait |
| **Link expired** with **This link no longer works. A link lasts a short time and can only be used once.** Under it: **If it was your invitation to the app, ask whoever invited you to send another. If you were resetting your password, request a new link here.** | The link is old, was used already, or the page was opened without one | **Reset my password** goes back to the first page. Somebody invited asks for a new invitation |
| **Choose a new password** | The link is good | The form below |
| **Welcome — finish setting up** | The link is good, and the account has no name on it yet | The welcome, further down |
| **Password updated** with **You're signed in with your new password.** | Done | **Go to Dashboard** |

| Box | Needed | Limits | What it says when wrong |
|---|---|---|---|
| **New password** | Yes | At least 8 characters | **Choose a password.** or **The password needs at least 8 characters.** |
| **Re-enter new password** | Yes | The same again | **Enter the password a second time.** or **The two passwords are different. They have to be the same.** |

- Each box has an eye that shows what is typed.
- The four bars and the words **Too weak** to **Strong** work as they do on [Sign up](/screens/sign-up#the-passwords-strength).
- Under the second box it says **Passwords match** or **Passwords don't match**.
- **Update password** saves it (**Updating…**). It is never grey for a missing answer: pressed too soon, it lists what is wrong under **Not changed yet:**, and each line jumps to its box.

### The welcome for an invited person

Somebody invited without a name sees **Welcome — finish setting up**, and: **You've been invited to the church's app. Tell us your name and choose a password — your name is what the rota and the team lists will show.**

| Box | Needed | Limits | What it says when wrong |
|---|---|---|---|
| **First name** | Yes | 80 letters, written as a name | **Enter your first name.** or what is wrong with it |
| **Last name** | No | 80 letters, written as a name | What is wrong with it |
| **Choose a password** | Yes | At least 8 characters | As above |
| **Re-enter password** | Yes | The same again | As above |

**Set password and continue** saves both (**Setting up…**). Missing things are listed under **Not set up yet:**. The name is saved first and the password after, so nobody ends up inside with no name. Then it says **You're all set** and **Good to have you,** with their first name, **You're signed in.** and **Go to Dashboard**.

When the person who invited them already gave a name, there is nothing to ask, and the invited person sees **Choose a new password** instead.

## How it works

```mermaid
flowchart TD
  A["Forgot? on the sign-in page"] --> B["Type the email, press Send reset link"]
  B --> C{"Is there an account?"}
  C -- "Yes" --> D["An email with a link goes out"]
  C -- "No" --> E["Nothing is sent"]
  D --> F["The page says Check your email either way"]
  E --> F
  D --> G{"Link pressed soon enough, for the first time?"}
  G -- "No" --> H["Link expired"]
  H --> B
  G -- "Yes" --> I["Choose a new password"]
  I --> J{"Known from a breach?"}
  J -- "Yes" --> I
  J -- "No" --> K["Saved, and signed in"]
```

- **The link signs them in.** Opening it is what lets the page change the password. That is why the page can offer **Go to Dashboard** at the end with no second sign-in.
- **The password is checked against known leaks** before it is saved, exactly as at sign-up. A leaked one is refused with **That password has turned up in a known data breach, so it is among the first anybody guessing would try. Choose a different one.** Only five characters of a fingerprint of it are sent to ask. If the question cannot be answered, nobody is stopped.
- **Somebody already signed in** who opens `/reset-password` sees the form for their own account.
- **What comes after.** A new person who presses **Go to Dashboard** meets the [joining form](/screens/joining-form) first.
- **An invitation puts them on a team.** If the invitation named one, they are on it from the first moment they sign in.

## What it tells people

| What happens | Who is told | How |
|---|---|---|
| **Send reset link**, and the address has an account | The person at that address | An email with a link |
| **Send reset link**, and it has none | Nobody | |

No notification and no push is sent, and nobody in the church is told that a password was changed. See [Emails](/messages/emails).

## What is kept, and for how long

| What | Where | How long |
|---|---|---|
| The new password, scrambled so that nobody can read it | The sign-in service. The old one is replaced | Until it is changed again or the account is removed |
| The name an invited person gives | `profiles`, see [People](/database/people) | Until the account is removed |
| That an invitation was taken up, and when | `invitations` | Until the line or the account is removed |

A password cannot be put back to the one before.

## Settings that change this page

None. The eight characters, the check against leaks and how long a link lasts are not church settings. The sign-in service holds how long a link lasts.

## When something goes wrong

| What happens | What to do |
|---|---|
| No email comes | The page cannot say that there is no account, so think first about the address: perhaps they signed up with another one. Then look in spam |
| The sign-in service says too many emails were asked for | Its own message is shown. Wait, then try again |
| **Could not reach the server. Check your connection and try again.** | Nothing was sent. Try again with a signal |
| **Link expired** | Press **Reset my password** and use the email that comes next. After an invitation, ask for a new invitation |
| **Your link has expired. Ask for another one.** | The page stood open too long before an invited person saved |
| **Could not save your name.** | Nothing was changed. Try again |
| The email programme opened the link by itself first | A link works once. Ask for a new one |

## Where it lives in the code

- `frontend/src/pages/ForgotPasswordPage.tsx`
- `frontend/src/pages/ResetPasswordPage.tsx`
- `frontend/src/components/AuthCard.tsx`
- `frontend/src/components/PasswordInput.tsx`
- `frontend/src/components/PutRight.tsx`
- `frontend/src/lib/breachedPassword.ts`
- `frontend/src/lib/emailAddress.ts`
- `frontend/src/lib/passwordStrength.ts`
- `frontend/src/lib/personName.ts`
- `supabase/functions/invite/index.ts`
