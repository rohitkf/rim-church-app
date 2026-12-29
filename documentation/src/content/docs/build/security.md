---
title: Security
description: What protects the church's information, from signing in to the rules in the database, private links, private files and what the browser is told.
sidebar:
  order: 9
---

This page describes the protections, one after another, in the order somebody meets them. The most important one comes first.

:::note[The one idea behind it all]
**The database decides, never the page.** A page hides a button that somebody may not use, but that is only for tidiness. Every question and every change is checked again by the database, whoever sent it and however it got there.
:::

## The layers

```mermaid
flowchart TD
  A["A request from a phone"] --> B["Encrypted on the way"]
  B --> C{"Who is it?"}
  C -- "A signed pass" --> D{"Removed, blocked, or shut out?"}
  C -- "Nobody signed in" --> E["Only the few public functions"]
  D -- "Yes" --> F["Refused"]
  D -- "No" --> G["The rule on each row, or the function's own check"]
  E --> H["Each checks its link or code"]
  G -- "Allowed" --> I["The answer"]
  G -- "Not allowed" --> F
  H --> I
```

| Layer | What it stops |
|---|---|
| Encryption | Somebody listening on the network |
| [Signing in](#signing-in) | A stranger pretending to be a member |
| [The guard at the door](#the-guard-at-the-door) | An account that should no longer get in |
| [Row rules](#row-rules-and-rights) | A member reading or changing what is not theirs |
| [Private links](#private-links) | Guessing somebody else's ticket or claim |
| [Private files](#files) | Opening a receipt without the right to |
| [What the browser is told](#what-the-browser-is-told) | A script from elsewhere running in the page |
| [Limits](#limits) | Flooding a form or an inbox |
| [Keys](#keys-and-secrets) | Going round the rules |

## Signing in

There is one kind of account: an email and a password.

| Protection | How it is |
|---|---|
| The email is proved | A new account works only after the link sent to the address has been pressed. An account that somebody made by signing up and never confirmed is deleted 7 days after its last link was sent |
| Password length | 8 characters at least. The form and the sign-in service both hold to it |
| Known passwords | A new password is looked up in a public list of passwords that have leaked elsewhere (Have I Been Pwned). Only the first 5 characters of the password's fingerprint are sent, never the password. One that is on the list is refused |
| How it is kept | Scrambled, so that it cannot be turned back. Nobody can read it, the Owner included |
| Guessing | After 5 wrong passwords for one email in 15 minutes the form waits 1 minute, then 5, then 15. The sign-in service limits tries as well |
| It does not say which was wrong | A wrong email and a wrong password get the same message, and asking for a new password gives the same answer whether or not there is an account |
| Links by email | A link to set a new password works once and for an hour |
| A forgotten device | One that has not used the app for 30 days is signed out when it is next opened |
| After signing in | The app only goes on to a page of its own, never to another website |

**Sign out** signs out the one device it is pressed on. [Sign in](/screens/sign-in) and [Sign up](/screens/sign-up) describe the pages.

Signing in gives the device a **token**, a pass signed by the sign-in service. It says who the person is and runs out after a while. The app renews it quietly. If a renewal gets no answer, the app does not ask for anything as a stranger meanwhile: each request waits for the renewal to be tried again, and if there is still no answer the page says it could not reach the server. Nobody is signed out for want of a signal. Nobody can change what is in it without breaking the signature.

### The second step

A second step is a code from an app on somebody's phone, asked for after the password. It is not in use at present. For an account that has one, the database refuses everything until the code is given. See [Second step](/screens/second-step).

## The guard at the door

Before the database looks at any request from the app, it runs one function, `reject_removed_user`. It asks four things about whoever is signed in:

| It asks | If so, the answer is |
|---|---|
| Has the account been removed? | **Your account is no longer active.** The app signs the device out |
| Is it blocked? (Never true of the Owner) | **Your account has been blocked by an administrator.** |
| Is a second step owed? | **Enter the code from your authenticator app to finish signing in.** |
| Is the app closed, and may this person not work through it? | **The app is closed for maintenance.** |

- This matters because a token stays valid for a while after an account is removed or blocked. With the guard, the change counts from the next request.
- While somebody is shut out, one question is still answered: the one that tells the app why. [Closed, blocked and updating](/screens/closed-blocked-updating) shows what they see.
- The Owner can never be blocked.
- The guard also refuses anybody who calls the database's own small helper functions directly. Those are for the rules to use and not for people.

A blocked account is refused in two more places: the function that answers every question about rights says no to it, and the file store gives it nothing.

## Row rules and rights

### Row rules

Every table that the app uses has **row rules** (Row Level Security): conditions that the database checks on each line before it hands it over or lets it be changed. A line that somebody may not read is simply not in the answer.

Some tables are closed altogether. They can only be reached through a function that checks who is asking.

### Rights

Most rules ask one question, `may`: may this person do this thing, for this team? It looks at, in order:

1. Is it the Owner? Then yes.
2. Is the account blocked? Then no.
3. Has this person been refused this one thing by name? Then no. An Admin cannot be refused in this way.
4. What does the grid say for each kind of person they are, with the team's own rules where there are any?
5. Have they been given this thing as an extra?

If none of them says yes, the answer is no. [How rights work](/access/how-rights-work) explains it in full.

### Details that are closed even to a table's readers

Everybody signed in can read names from the table of people. The database does not hand out the columns for email, phone, date of birth, marital status and emergency contact, not even with a row rule that allows the line. They come only through functions that first ask whether the caller holds the right, such as `people.contacts`.

### Functions that act for the database

Many things are done by functions that run with the database's own power, because they touch several tables at once. Three habits keep them safe:

- each asks who is calling and whether they may, before it does anything,
- each names the exact place where it looks for tables, so that nobody can put a false one in the way,
- a new function is closed to people who are signed out unless it is opened on purpose.

A change or a delete that does not say which rows it means is refused when it comes from the app.

### Live updates

A page that is open hears when something has changed, so that it can read it again. What it hears is only which table changed, never what was in it. Reading it again goes through the same row rules. Somebody hears that they have a new notification on a line of their own.

### What somebody signed out can reach

Only what a visitor needs, and each checks its own code or link:

| What | Where it is used |
|---|---|
| A public event, registering, writing to its organisers, and one's own ticket by its code | [Registration form](/screens/register-form), [Ticket](/screens/ticket) |
| The state of one claim, by its link | [Claim status](/screens/claim-status) |
| A guest pastor's form, by its link | [Guest form](/screens/guest-form) |
| The church's logo and look, and what the privacy page says | [Sign in](/screens/sign-in), [Privacy page](/screens/privacy-page) |
| Whether the app is well, and which version of the database it has | [Monitoring](/build/monitoring) |
| Reporting an error | [Monitoring](/build/monitoring#errors-on-peoples-devices) |

## Private links

Some people have no account and still need to see something of their own. They get a link with a long random code in it. The code is the key.

| Link | The code | What ends it |
|---|---|---|
| A ticket | 12 letters and digits | It no longer says whose it was once the registration is made nameless, some time after the event |
| The state of a claim, for a guest | 32 | When the claim is removed. The bank details on it go 30 days after the claim is paid or turned down |
| A guest pastor's form | 32 | The day after the visit ends. With no dates, 180 days after it was made |
| The open form for a new guest pastor | 32 | When the church replaces or closes it |
| An invitation to an event | 12 letters and digits | An end date, a number of uses, or the church switching it off |

- The codes are made at random by the database, and are far too long to guess.
- A code that leads nowhere gets the same answer as one that never was.
- Codes are taken out of the page's address before an error report is sent.
- When somebody follows a link from the app to another website, the other site is told only the app's address, not which page. So a code in the address does not travel.
- A ticket's page never shows the promo code or the invitation it came by, because people pass tickets on.

:::caution
A private link opens for whoever holds it. Send it only to the person it is for.
:::

## Files

Files are kept in ten **buckets**, each a folder with its own rules.

| Protection | How it is |
|---|---|
| Private | One bucket has plain addresses: the pictures on public events. The rest do not |
| Who may see, add and remove | Rules in the database, bucket by bucket, that ask the same question about rights |
| Links that run out | To open a private file the app asks for a signed link. It works for 5 minutes for receipts, purchase files, inventory documents and handbooks, 10 minutes for proof of payment, and an hour for pictures |
| Size and kind | Each bucket refuses files that are too large or of another kind, whatever the page sent |
| Uploads with no account | Proof of payment and a guest pastor's photo. The file must go into the folder of a live ticket or an open form, and there may be 5 at most |
| Blocked accounts | No files at all |

[Files](/data/files) has every bucket and every time limit. [Rules for files](/database/file-rules) has the rules themselves.

## What the browser is told

With every page, the website sends instructions that the browser holds to. They are a second wall in case something got past the first.

| Instruction | What it does |
|---|---|
| **Content security policy** | A list of what the page may load. Scripts may come only from the app's own files: none from another site, and none typed into the page |
| No framing | No other website can show the app inside its own page and trick somebody into pressing a button |
| Forms | A form can only be sent to the app itself |
| No guessing | The browser may not treat a file as another kind than it says it is |
| Referrer | Other websites learn the app's address and not the page |
| Permissions | Only the app itself may ask for the camera, the microphone and the location. Payment, USB, Bluetooth and motion sensors are switched off |

What the policy allows, by kind:

| Kind | May come from |
|---|---|
| Scripts | The app only |
| Styles | The app, and styles set on the page itself |
| Pictures, sound and video | The app, and secure addresses |
| Fonts | The app |
| Connections | The app, and secure addresses |
| Pages inside the page | The app |
| Old kinds of plug-in | Nowhere |

Two parts of the address have stricter rules of their own. Answers that come by the second road to the database (`/sb`) may run nothing at all. This documentation may load only from the app.

When a browser refuses something, it is reported to [App Health](/settings/app-health) like any other error.

**What people type is never run.** The app draws text as text: a name with code in it shows as that name. The same is done in emails, in the PDF of a claim and in link previews.

## Limits

These hold back a script, or somebody with a grudge, without getting in the way of ordinary use.

| What | Limit |
|---|---|
| Live registrations for one event under one email address | 5 |
| Tickets in one registration | The event's own limit, and never more than 100 of one kind |
| A ticket email asked for by a visitor | Once in 10 minutes |
| Correcting the email on a ticket whose email came back | 3 times |
| Messages to an event's organisers | 3 in 10 minutes from one address, and 200 a day for the event |
| Proof of payment for one ticket | 5 files |
| New guest pastors through the open form | 5 in 10 minutes, and 30 waiting to be looked at |
| Sending one guest pastor's form | 30 times |
| A guest pastor's photo | 5 files |
| A guest saying that something is wrong with their claim | 5 times |
| Emailing an [export](/data/exports#emailing-a-file) | 10 addresses at once, 30 emails a day from one person, and 10 MB. Only a file of a kind the app makes, and the words of the email are the app's own |
| Church feedback | 20 a day from one person |
| Error reports | See [Monitoring](/build/monitoring#errors-on-peoples-devices) |
| Emails for signing up, invitations and passwords | The sign-in service's own hourly limit |

The public registration form also tells most robots from people, and a robot's registration goes nowhere.

**The same save, twice.** Where it matters, a save carries a mark of its own. If the signal drops and the phone sends it again, the database sees the mark and answers as it did the first time, so nothing is made twice. Marks are kept for an hour.

## Keys and secrets

| Key | Where it is | What it can do |
|---|---|---|
| The public key | In the app, for everybody to see | Nothing by itself. Row rules decide |
| The service key, which goes past the row rules | In the [server functions](/build/server-functions) and the database's safe store | Everything. So each server function checks its caller itself |
| Keys to the mail company and for phone messages | On the server | Send as the church |

- No secret is in the code. A test looks through the files the app is built from for anything shaped like one, and the checks fail if it finds something.
- The [web functions](/build/web-functions) hold only the public key.
- The mail company's reports are signed, and a report without a good signature is refused.
- The address of a phone's push service must be a real, secure one before anything is sent to it.
- The link in an invitation always leads to the church's own address. Whoever asks for the invitation cannot change it.

## Extra care for some details

| Detail | What is done |
|---|---|
| Bank details on a claim | Wiped 30 days after it is paid or turned down, from a deleted claim in Recently deleted too. In emails, the church chooses whether they show none, the last four digits or all, and only people who deal with claims get any. In the PDF that comes with the email, whoever raised the claim sees the last four digits, unless the church chose none |
| DBS details | Read only with `people.compliance`. Nobody but the Owner can check their own. The mark goes only on the details that the checker was looking at: if they changed in between, it is refused |
| Whoever has the last word | Rights that the Owner keeps, such as handing the app on, are not in the grid and cannot be given away by mistake |
| Who sent anonymous [church feedback](/screens/church-feedback) | Nobody signed in can read the table, not even a count of it. The page asks a function, which leaves the name out for everybody but the Owner and the sender |
| Changes to rights | Written down with who made them, and kept |
| A person's own data | They can download it and remove their account in [Your account](/settings/your-account) |
| This documentation | Only the Owner can open it in the app |

[Privacy](/data/privacy) goes through every kind of personal detail and who reads it.

## Keeping it so

| What | How |
|---|---|
| Rules in the app and the database agree | A test compares the two lists of rights |
| Every database function still fits its tables, and none changes rows without saying which | Checked each time work is sent to GitHub |
| Packages | Newer versions are offered every Monday, and known weaknesses are looked for every week and whenever the packages change |
| The browser's instructions | A test fails if the policy on scripts is loosened |
| `main` | Protected. It changes only by a pull request that has passed every check |

[Deploying](/build/deploying) and [Testing](/build/testing) have the details.

## If you think something is wrong

| What | What to do |
|---|---|
| Somebody has another person's password | That person sets a new one with **Forgot?** on [Sign in](/screens/sign-in). Until then, block the account from their [person's page](/screens/person) |
| A phone is lost | Block the account from the [person's page](/screens/person): while it is blocked it gets nothing on any device. A device that is not used is signed out after 30 days |
| A private link went to the wrong person | Tell whoever looks after that event, claim or visit |
| Somebody can see something they should not | Look at what they hold in [Access & Privileges](/settings/access-and-privileges), and use [previews](/access/previews) to see the app as their role does |
| A key may have leaked | A developer replaces it with the company it belongs to, and sets the new one on the server |

## Where it lives in the code

- `docs/security.md`
- `frontend/vercel.json`
- `frontend/src/lib/contentPolicy.test.ts`
- `frontend/src/lib/signInTries.ts`
- `frontend/src/lib/breachedPassword.ts`
- `frontend/src/lib/idleSignOut.ts`
- `frontend/src/lib/afterSignIn.ts`
- `frontend/src/lib/signOutScope.ts`
- `frontend/src/lib/secondStep.ts`
- `frontend/src/lib/standing.ts`
- `frontend/src/lib/accountRemoved.ts`
- `frontend/src/lib/saveOnce.ts`
- `frontend/src/lib/uploadLimits.ts`
- `frontend/src/lib/clientErrors.ts`
- `frontend/api/_documentation.js`
- `supabase/functions/`
- `supabase/checks/`
- The database functions `reject_removed_user`, `may`, `account_is_blocked`, `my_standing`, `registration_proof_allowed` and `guest_form_may_upload`
