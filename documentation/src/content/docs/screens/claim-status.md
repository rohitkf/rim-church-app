---
title: Your expense claim (a guest's page)
description: The page a guest opens from their email to see where their expense claim stands and confirm their details.
sidebar:
  order: 39
---

This is the page for somebody who is owed money by the church but has no account in the app, such as a visiting speaker. Somebody in the app raises an [expense claim](/screens/expense-claims) for them. The guest gets a link to this page, where they see how far the claim has got, check the account it will be paid into, and confirm it or say that something is wrong. Its address is `/claim/:token`, where the last part is a private code of 32 letters and numbers that belongs to that one claim.

## Who can open it

There is no right for this page. It opens to **anybody who has the link**, signed in or not.

| Who | Can open it |
|---|---|
| Signed out, with the link | Yes. This is who it is made for |
| Owner, Admin, Overwatch, Pastor, Team Head, Assisting Head, Team Coordinator, Team Member, Church Member | Yes, with the link. Being signed in changes nothing on it |
| Anybody without the link | No |

The church cannot change this in Access & Privileges. The database checks the code itself. It answers only when the code is right, the claim is owed to a guest, and the claim has been sent. The link is to that one claim and nothing else.

A guest gets the link when an email address was given for them:

- it is in each email about the claim, except the one that says it was withdrawn, and, until they confirm, in the PDF that comes with it,
- whoever raised the claim, or anybody who sees every claim, can also press **Copy their status link** on it and pass the link on.

Without an address there is no email and no button to copy the link. The raiser can add an address later with **Change**, and the guest is then emailed.

## Who can do what

Everything here belongs to the link, not to a role, so it is the same for all nine kinds of person and for somebody signed out.

| Action | Anybody with the link | Key |
|---|---|---|
| See where the claim stands | Yes | None |
| Confirm the details | Yes, once, until the claim is refused or closed | None |
| Say that something is not right | Yes, up to 5 times for a claim, until the details are confirmed | None |
| Change the claim, its amount or its account | No. Whoever raised it does that | None |

## What is on the page

The page has the church's logo and name at the top and the church's name at the bottom. There are no menus and no way into the rest of the app. The browser tab says **Your expense claim** and the church's name.

| What you see | What it is |
|---|---|
| "Expense claim 14" | The claim's number |
| A headline and a sentence | Where it stands and what happens next. See below |
| Steps | **Sent**, **Approved**, **Paid**. A refused claim shows **Sent**, **Not approved** |
| **Claim** | Its number |
| **For** | The guest's name |
| **Amount** | The total |
| **What for** | What it was for |
| **Kind** | The category, when it has one |
| **Spent on** | The day |
| **Sent by** | Who raised it, and the day |
| **Check your details** | The part to confirm. See below |
| **You are emailed as it moves on. Keep this link: it is how you look it up, and you need no account.** | The last line |

The headline is one of these:

| Headline | The sentence under it | When |
|---|---|---|
| **Sent, and waiting to be approved** | **The church checks and approves claims. You will be emailed when it is approved.** | Until the final approval. The first approval inside the church is not shown as a step of its own |
| **Waiting on a question** | The church has asked the person who raised it something, and it moves on once they answer | A question is open |
| **Approved** | **It will be paid soon. You will be emailed when it is.** | After the final approval |
| **Paid** | The amount, the day and the account's last four digits. **It can take a working day or two to show.** | Paid or closed |
| **Not approved** | The person who raised it "can tell you more" | Refused. The reason is not shown here |

While it is being read, the page says **Loading…**.

If the link is wrong, or the claim was withdrawn or deleted, the page is headed **No such claim**. It says that the link doesn't lead to an expense claim, and that whoever raised it can tell them more.

### Check your details

This part is there until the guest confirms, or the claim is refused or closed.

| What you see | What it does |
|---|---|
| A short introduction | Asks them to check the name, the amount and the account, and to read the declaration. It says that confirming doesn't hold up the payment |
| **Name on account**, **Sort code**, **Account** | The account it will be paid into. Only the last four digits of the account number are shown. These lines go once the bank details have been wiped, 30 days after it is paid or turned down |
| **Tax declaration** | Four points: they are not employed by the church and this is not a wage, the church takes no tax off it, they tell HMRC and pay any tax due, and the church keeps a record |
| **These details are right, and I agree to the declaration** | A tick. It is needed before the button works |
| **Confirm my details** | Confirms. It reads **Confirming…** while it is sent |
| **Something’s not right?** | Opens the box below. It goes once a note is sent, and is back when the page is opened again |

Afterwards there is a green tick with **You confirmed these details on** and the day, then **Thank you.** It can be confirmed once and not taken back.

### What isn't right?

| What you see | What it does |
|---|---|
| **What isn’t right?** | A box for a few words. Needed, up to 500 characters. The example is "The sort code is wrong, for example" |
| **Send** | Sends it (**Sending…**). It works once something is typed |
| **Cancel** | Shuts the box |

Then the page says **Sent.**, and that the person who raised it and the church have been told and will be in touch. The guest can still confirm afterwards, and can confirm after the claim is paid, until it is closed.

## How it works

```mermaid
flowchart TD
  A["Somebody raises a claim for a guest"] --> B{"Was an email address given?"}
  B -->|"Yes"| C["The guest is emailed the link"]
  B -->|"No"| D["The guest has no link until the raiser adds an address"]
  D --> C
  C --> E["The guest opens this page"]
  E --> F{"Are the details right?"}
  F -->|"Yes"| G["Confirm my details"]
  F -->|"No"| H["Something’s not right?"]
  G --> I["The raiser and the church are told"]
  H --> I
  I --> J["The church puts right what is wrong"]
```

- The church approves and pays the claim in its own steps. Those carry on whether or not the guest does anything here. See [The life of a claim](/screens/expense-claims#the-life-of-a-claim).
- What the guest agreed to is kept on the claim, word for word, with the time. It is also on the claim's PDF.
- Saying something is wrong changes nothing on the claim by itself. It tells people, and the claim's history keeps the words.
- The link goes on working after the claim is paid, for as long as the claim is kept. It stops when the claim is deleted, and works again if the claim is put back.

## What it tells people

What the guest does here is told to the person who raised the claim and to the people reviewing it, by the bell and on their phones:

| When | What it says, with "14" and "£20" as examples |
|---|---|
| The guest confirms | The guest's name, then "confirmed their details for claim 14 (£20)." |
| The guest says something is wrong | The guest's name, then "says something is not right with claim 14:" and the first 120 characters of what they wrote |

Somebody who listed addresses on the Expense Claims page is emailed these as well. So is whoever the claim is with at that moment, at the address on their account, if they listed none.

The guest is emailed when the claim is sent, approved, paid, not approved or withdrawn, if an address was given. The button in the first email is **Check and confirm your details**. In the later ones it is **See where it stands**. The email that says it was withdrawn has no link. The full list is in [Emails to a guest](/screens/expense-claims#emails-to-a-guest).

## What is kept, and for how long

| What | Where | How long |
|---|---|---|
| The confirmation, its words and its time | `expense_claims` | With the claim |
| How many times something was said to be wrong | `expense_claims` | With the claim |
| What was said | `expense_claim_events`, the claim's history | With the claim |
| The guest's email address | `expense_claims` | With the claim, or until the raiser takes it off |
| The emails sent to them | `expense_claim_payee_news` | 30 days. Older ones are cleared when the next guest email is written |

Nothing is saved on the guest's own phone or computer by this page. The tables are in [the claims part of the database](/database/claims).

## Settings that change this page

No setting is only for this page. The logo at the top is the church's own, from [Settings › App logo](/settings/app-logo). The wording of the page and of the tax declaration is fixed in the code.

The setting **Bank details in claim emails** is about emails to people in the church who deal with claims. It does not change what a guest sees here.

## When something goes wrong

| What happens | What the page says |
|---|---|
| The link is wrong, or the claim is gone | **No such claim** |
| There is no signal when the page opens, or it could not be read | **Your claim could not be loaded**, with **Try again** |
| Confirming fails | **That could not be confirmed. Try again in a moment.**, or the reason the database gave |
| Sending the note fails | **That could not be sent. Try again in a moment.**, or the reason |
| Something has been said to be wrong 5 times already | **That has been said already: whoever raised it will be in touch.** |
| The claim is refused or closed while the page is open | **This claim is finished.** |
| It was confirmed already, in another window | Nothing changes. The first confirmation stays |

## Where it lives in the code

- `frontend/src/pages/ClaimStatusPage.tsx`
- `frontend/src/components/PublicShell.tsx`
- `frontend/src/lib/expenses.ts`
- `supabase/functions/push-notify/payee.ts`
- `supabase/functions/push-notify/claimPdf.ts`
- `supabase/migrations/0360_claims_tell_of_changes_carry_a_pdf_and_the_guest_confirms.sql`
