---
title: Sign up
description: Where a new person makes their own account, how their email address is checked three times over, and how an invited person arrives instead.
sidebar:
  order: 56
---

Sign up is where somebody makes their own account. It asks for a name, an email address and a password, and nothing else: everything more is asked by the [joining form](/screens/joining-form) once they are in. Its address is `/signup`, and it is reached from **Sign up** on [Sign in](/screens/sign-in).

Nobody needs an invitation to sign up, and nobody has to approve it. A new account is a Church Member: it can open the app, and is on no team until somebody puts it on one.

## Who can open it

| Who | Can open it |
|---|---|
| Signed out | Yes, anybody at all |
| Owner, Admin, Overwatch, Pastor, Team Head, Assisting Head, Team Coordinator, Team Member, Church Member | Not while signed in: they are taken to the [Dashboard](/screens/dashboard) |

There is no right for this page. The church cannot close it from inside the app. What a new account may see is another matter: that is the **Church Member** column in [Access & Privileges](/settings/access-and-privileges).

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Make an account for themselves, while signed out | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | none needed |
| Invite somebody else by email | Yes | Yes | No | No | Own team | Own team | No | No | No | `people.invite` |

One email address has one account. Somebody who already has one is told so and makes nothing new.

## What is on the page

### The form

| What you see | What it does |
|---|---|
| **Create an account** | Names the page and the browser's tab |
| **Anything marked \* has to be filled in.** | Explains the red star |
| The boxes, below | What an account needs |
| **Sign up**, full width | Starts the checks. It reads **Checking the address…** and then **Creating account…** while it works |
| **Already have an account? Sign in** | Opens [Sign in](/screens/sign-in) |
| **What the app keeps about you** | Opens [the privacy page](/screens/privacy-page), so it can be read before anything is given |

| Box | Needed | Limits | What it says when wrong |
|---|---|---|---|
| **First name** | Yes | Letters, with a space, hyphen, apostrophe or full stop between them. It has to start with a letter | **Enter your first name.**, **First name can only have letters in it.** and what to take out, or **First name has to start with a letter.** |
| **Last name** | Yes, unless the tick below is on | The same | **Enter your last name, or tick that you only have one name.** |
| **I only have one name**, a tick box: "Tick this if you have no last name. You will not be asked for one." | No | Ticking it empties and greys the last name | |
| **Email** | Yes | 254 letters | **Enter your email address.**, **That email address doesn't look right. It should be like name@example.com.** or **Email addresses do not end in “.con”. Check the end of yours.** |
| **Confirm email** | Yes | The same address again. Capitals and spaces at the ends make no difference | **Enter your email address a second time.** or **The two email addresses are different. They have to be the same.** |
| **Password** | Yes | At least 8 characters | **Choose a password.** or **The password needs at least 8 characters.** |
| **Re-enter password** | Yes | The same password again | **Enter the password a second time.** or **The two passwords are different. They have to be the same.** |

Small things the form does while it is filled in:

- **Names are tidied** when the box is left: capitals where a name has them, extra spaces out. The database applies the same rule.
- Under **Confirm email** it says **Type it again, so a slip in either shows.**, and in green **The same as the one above.** once the two agree.
- When an address has a slip in it that can be put right, such as a wrong ending, a space, a comma for a dot or two dots together, it asks **Did you mean** and the corrected address. Pressing it corrects the box, and the second box too if the same slip was typed there.
- Under **Re-enter password** it says **Passwords match** in green or **Passwords don't match** in red.
- The eye in each password box shows what is typed.

### The password's strength

Four small bars and a word appear once a password is being typed. One bar is lit for each of these:

- **8+ characters**
- **Upper & lower case**
- **A number**
- **A symbol**

| Bars lit | The word | Colour |
|---|---|---|
| 0 | **Too weak** | None lit |
| 1 | **Weak** | Red |
| 2 | **Fair** | Amber |
| 3 | **Good** | Green |
| 4 | **Strong** | Green |

Only the first, 8 characters, has to be met. The other three are advice.

### When something is missing

**Sign up** is never grey for a missing answer. Pressing it with something wrong puts a red ring round each box, a reason under it, and a red list by the button headed **No account made yet:**. Each line of the list jumps to its box, and the page goes to the first by itself.

### Is this your email address?

This opens over the form once everything on it is right. No account exists yet.

| What you see | What it does |
|---|---|
| **Is this your email address?** and the address in large letters | To be read, letter by letter |
| **The link to confirm your account is sent here, and nowhere else. Check each letter: one slip and it never arrives.** | Says why it matters |
| **Did you mean** and another spelling, in an orange box, with **Yes, use that one** | Shows when the address is one of about thirty common slips, such as two letters of a well-known email service the wrong way round. Pressing it changes both boxes and starts the count again |
| **Check the address…** and a number counting down from 5 | The Yes button. It cannot be pressed for 5 seconds |
| **Yes, it's right — Sign up** | Makes the account. It reads **Creating account…** |
| **No, change it** | Back to the form, with everything still typed. It never waits |

### Check your email

This opens once the account is made.

| What you see | What it does |
|---|---|
| **We've sent a confirmation email to** and the address | |
| **Open it and tap the link to finish. Then come back and sign in.** | |
| **Confirm within 7 days. An account that is not confirmed by then is removed, and you can sign up again.** | |
| **Can't see it? Check your spam or junk folder too. It can take a minute or two to arrive.** | In an orange box |
| **Open email** | On an Android phone, opens the phone's own choice of email apps. On an iPhone, opens the service the address belongs to when the app knows it, and otherwise the phone's Mail. On a computer, opens the service's website in a new tab. It is left out on a computer when the app does not know the service |
| **Open** (the service) **in the browser** | A second way, on Android, for an address at a service the app knows |
| **Send it again** | Sends another email. It counts down 60 seconds first, **Send it again (60s)**, then can be pressed. It reads **Sending…** while it works. Afterwards it says **Sent again. Give it a minute, and check spam.** and the 60 seconds start again |
| **Wrong address? Go back** | Closes the message and shows the form with everything still typed |

### There is already an account

If the address has an account, a red box says **There's already an account for** and the address. **Nothing new was made and no email was sent. Sign in with it, or set a new password if you've forgotten yours.** with two links, **Sign in** and **Reset my password**.

## How it works

### From the form to the app

```mermaid
flowchart TD
  A["Fill in the form, press Sign up"] --> B{"Every box right?"}
  B -- "No" --> A
  B -- "Yes" --> C["Two questions are asked at once"]
  C --> D{"Can that address get mail, and is the password safe?"}
  D -- "No" --> A
  D -- "Yes" --> E["Is this your email address?"]
  E -- "No, change it" --> A
  E -- "Yes" --> F["The account is made and an email sent"]
  F --> G{"Link pressed within 7 days?"}
  G -- "No" --> H["The account is removed"]
  G -- "Yes" --> I["Signed in, then the joining form"]
```

### The two questions

They are asked at the same moment, and each has 4 seconds. If a question cannot be answered in time, nobody is stopped for it.

| The question | How it is asked | If the answer is bad |
|---|---|---|
| Can anything receive email at the part of the address after the @? | The app's own web function looks that part up in the internet's address book (the DNS). The part before the @ is never sent | **Nothing can receive email at** that name. **Check the part after the @.** A well-known service that is spelled nearly the same is offered |
| Has the password been in a known breach? | A fingerprint of the password is made on the device and only its first five characters are sent to Have I Been Pwned, a public list of leaked passwords. The password never leaves for this | **That password has turned up in a known data breach, so it is among the first anybody guessing would try. Choose a different one.** |

### Confirming the address

- The email holds a link. Pressing it proves the address is theirs, opens the app and signs them in.
- A link pressed too late, or twice, opens [Sign in](/screens/sign-in) with a message saying so.
- Until the link is pressed, the password does not let them in.
- Signing up again with the same address before confirming sends a new link.

### Accounts nobody confirms

Every night at 03:25 [UTC](/start/words#keeping-and-clearing) a job removes accounts that were never confirmed, once **7 days** have passed since the last link was sent. It leaves alone:

- anybody who has ever signed in,
- anybody who was invited rather than signing up,
- an account that somebody has already given something to, such as a place on a team.

### The first time in

A new person goes straight to the [joining form](/screens/joining-form), and after it to the app and its [tour](/screens/tour-and-news).

### Arriving by invitation

Somebody with `people.invite` can send an invitation from [Volunteers](/screens/volunteers) or from a [team's page](/screens/team-page). An invited person does not use this page at all.

```mermaid
sequenceDiagram
  participant H as Whoever invites
  participant S as The invite function
  participant P as The new person
  H->>S: Email, and perhaps a name and a team
  S->>S: May they invite to that team? Does the address have an account?
  S->>P: An email with a link
  P->>P: Opens the link, gives a name, chooses a password
  P->>P: Is put on the team, and fills in the joining form
```

- The link opens [the page that sets a password](/screens/reset-password#the-welcome-for-an-invited-person).
- They join the team on the invitation the first time they sign in, as a **Core member** or a **Guest**, whichever was chosen. Before that they are not on it.
- One address has one invitation on record. Inviting it again takes the place of the first: the team, the kind of member, who asked and when.

What the person inviting may be told:

| What it says | Why |
|---|---|
| **That doesn't look like an email address.** | There is no @ in it |
| **Inviting people to that team is not open to you.** | They hold `people.invite` for their own team and asked for another |
| **That address already has an account.** | Nothing is sent. An invitation nobody has answered yet can be sent again. So can one that was removed, as long as nobody ever signed in with it |
| **First name can only have letters in it.** and what to take out | A name was given that cannot be one. The last name is held to the same rule |
| **Too many invitations have gone out in the last hour — that is a limit on the account, not on this address. Try again shortly.** | The sign-in service limits how many emails go out |
| **Could not send that invitation.** | It failed and gave no reason of its own |

## What it tells people

| What happens | Who is told | How |
|---|---|---|
| An account is made | The new person | An email with a link to confirm the address |
| **Send it again** | The new person | The same email, with a new link |
| An invitation is sent | The invited person | An email with a link to set a password |

Nobody in the church is told that somebody has signed up. New people appear in [Volunteers](/screens/volunteers) under **Church Members not on a team yet**. See [Emails](/messages/emails).

## What is kept, and for how long

| What | Where | How long |
|---|---|---|
| The email and the scrambled password | The sign-in service | Until the account is removed |
| First name, last name, whether they have only one name, email | `profiles`, see [People](/database/people) | Until the account is removed |
| An empty row waiting for the private answers | `profile_sensitive` | Until the account is removed |
| Who was invited, by whom, to which team, core or guest, and when they came | `invitations` | Until somebody with `people.clear_records` removes the line, or the account is removed |
| An account that is never confirmed | The sign-in service, its `profiles` row and its private row | 7 days after the last link |

Nothing typed on the form is kept if the person leaves before the account is made.

## Settings that change this page

None. The rules on names, addresses and passwords are part of the app. Around it:

| Where | What it changes |
|---|---|
| [Settings › Access & Privileges](/settings/access-and-privileges) | What a Church Member, and so a new account, may open. Who may invite (`people.invite`) |
| [Settings › General](/settings/general) | The church's own words on the privacy page linked from here |
| [Settings › Onboarding](/settings/onboarding) | Who has finished setting up, and asking those who have not |

## When something goes wrong

| What happens | What to do |
|---|---|
| The email never comes | Look in spam. Press **Send it again** after a minute. Check each letter of the address in the message |
| The address was wrong | **Wrong address? Go back**, correct it in both boxes and sign up again. The first account goes by itself after 7 days |
| **Could not reach the server. Check your connection and try again.** | No account was made. What they typed is still there |
| Too many emails were asked for | The sign-in service's own message shows. Wait and try again |
| The link opened in a different browser | That is fine: the address is confirmed. They sign in wherever they like |

## Where it lives in the code

- `frontend/src/pages/SignupPage.tsx`
- `frontend/src/components/AuthCard.tsx`
- `frontend/src/components/ConfirmEmailDialog.tsx`
- `frontend/src/components/CheckEmailDialog.tsx`
- `frontend/src/components/InviteDialog.tsx`
- `frontend/src/components/OneNameBox.tsx`
- `frontend/src/components/PasswordInput.tsx`
- `frontend/src/components/PutRight.tsx`
- `frontend/src/lib/authLinks.ts`
- `frontend/src/lib/breachedPassword.ts`
- `frontend/src/lib/emailAddress.ts`
- `frontend/src/lib/emailDelivery.ts`
- `frontend/src/lib/mailApp.ts`
- `frontend/src/lib/mailDomain.ts`
- `frontend/src/lib/passwordStrength.ts`
- `frontend/src/lib/personName.ts`
- `frontend/src/lib/unconfirmedAccounts.ts`
- `frontend/api/mail-domain.js`
- `frontend/api/_mailDomain.js`
- `supabase/functions/invite/index.ts`
- The database functions `handle_new_user`, `join_invited_team`, `close_invitation_on_signin` and `delete_unconfirmed_accounts`
