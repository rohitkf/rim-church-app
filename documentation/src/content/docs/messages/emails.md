---
title: Emails
description: Every email the app and its sign-in service can send, who gets each one, what is in it, and what happens when one fails.
sidebar:
  order: 1
---

Most of what the app tells people goes to the bell and to their phones. Email is used for five things only: event tickets, money (expense claims and purchase requests), guest pastors, an export that somebody chooses to email, and getting into an account. This page lists every one of those emails.

For the bell see [Notifications](/messages/notifications), and for messages on a locked phone see [Phone push](/messages/phone-push).

## Who sends them

Two services write the church's emails. Both hand them to the same mail company, Resend, which delivers them.

| Service | What it sends | Where its wording lives |
|---|---|---|
| **The app** | Tickets, expense claims, purchase requests, guest pastors, exports | In the app's own code, in the server functions `registration-email`, `push-notify` and `export-email` |
| **Supabase Auth**, the sign-in service | The four account emails: confirm your address, the same again, reset your password, and the invitation to join | In the sign-in service's own settings, not in the app's code |

A server function is a small program that runs on the server and not in somebody's browser. The keys that let it send email stay there.

## Every email in one table

### Tickets for events

| Email | Who gets it | What sets it off | Attached |
|---|---|---|---|
| [Your ticket, or your registration](#your-ticket-or-your-registration) | The address on the registration | Registering, or **Email me this ticket** on the ticket page | Nothing |
| [Your tickets again](#your-tickets-again) | The address typed, if it has a registration | **Get your ticket again** on the register page | Nothing |
| [Your ticket is confirmed](#your-ticket-is-confirmed) | The address on the registration | The church marks the payment received | Nothing |
| [We could not find your payment](#we-could-not-find-your-payment) | The address on the registration | The church marks the payment not received | Nothing |
| [Sent again by the church](#sent-again-by-the-church) | The address on the registration, old or new | **Send it again** or **Save and send**, or a promo code put on or taken off | Nothing |
| [The event is cancelled](#the-event-is-cancelled) | Every address on the event | The church cancels the event | Nothing |

### Expense claims, to people in the app

| Email | Who gets it | What sets it off | Attached |
|---|---|---|---|
| [A claim needs you, or has moved on](#a-claim-needs-you-or-has-moved-on) | Whoever the claim is with, whoever raised it when it is answered, and anybody who listed an address | Each step of a claim | The claim as a PDF, and receipts |
| [A copy of a claim](#a-copy-of-a-claim) | The person who asked | **Email it to me** | The claim as a PDF, and every receipt |
| [A test](#a-test) | The person who asked | **Send a test** | Nothing |
| [The claim is paid, or closed](#the-claim-is-paid-or-closed) | The final approvers, whoever raised it and everybody who approved it first | **Paid**, or closed when nothing is owed | The claim as a PDF, and proof of payment for some |
| [Proof of payment was added](#proof-of-payment-was-added) | The final approvers and whoever raised it | Proof is added after a claim is paid | The claim as a PDF, and the proof |

### Expense claims, to a guest

| Email | Who gets it | What sets it off | Attached |
|---|---|---|---|
| [Sent](#a-claim-was-sent-for-you) | A guest owed money | The claim is sent, or their address is given | The claim as a PDF |
| [Approved](#your-claim-is-approved) | The same guest | The final approval | The claim as a PDF |
| [Paid](#your-claim-is-paid) | The same guest | The claim is marked paid | A payment confirmation as a PDF |
| [Not approved](#your-claim-was-not-approved) | The same guest | The claim is refused | Nothing |
| [Withdrawn](#your-claim-was-withdrawn) | The same guest | The claim is deleted before it is finished | Nothing |

### Purchase requests

| Email | Who gets it | What sets it off | Attached |
|---|---|---|---|
| [To check](#to-check) | The team's Heads | A request is sent | The request's files |
| [To approve](#to-approve) | The Secondary Approvers | A Head approves the price | The request's files |
| [To buy](#to-buy) | The Purchasing Team | A Secondary Approver approves it | The request's files |
| [Question](#question) | Whoever the question is put to | Somebody asks about the request | Nothing |
| [Answer, or Message](#answer-or-message) | Whoever asked, or whoever is written to | An answer or a message | Nothing |
| [To check again, To approve again](#to-check-again-and-to-approve-again) | Whoever it goes back to | It is sent back, but not all the way | Nothing |
| [Sent back](#sent-back) | Whoever asked for it | It is sent back to be changed | Nothing |
| [Bought](#bought) | Everybody who had a part in it | It is marked bought | The receipt and the other files |

### Guest pastors

| Email | Who gets it | What sets it off | Attached |
|---|---|---|---|
| [The link to their form](#the-link-to-their-form) | The pastor | **Email them the link** | Nothing |
| [A reminder](#a-reminder-about-the-form) | The pastor | **Email a reminder** | Nothing |
| [Thank you](#thank-you-we-have-your-details) | The pastor | They send the form for the first time | Nothing |
| [The details of the visit](#the-details-of-your-visit) | The pastor | **Email them the details** | Nothing |

### Exports

| Email | Who gets it | What sets it off | Attached |
|---|---|---|---|
| [An export](#an-export-you-email) | Up to 10 addresses, typed by whoever sends it | **Email it**, after an export is made | The file |

### Accounts and signing in

| Email | Who gets it | What sets it off | Attached |
|---|---|---|---|
| [Confirm your email](#confirm-your-email) | Somebody signing up | **Sign up** | Nothing the app adds |
| [Confirm your email, again](#confirm-your-email-again) | The same person | **Send it again** | Nothing the app adds |
| [Reset your password](#reset-your-password) | The account's address | **Send reset link** | Nothing the app adds |
| [An invitation to join](#an-invitation-to-join) | The address typed | **Send invite** | Nothing the app adds |

## What is true of every app email

This part is about the emails the app sends itself. The sign-in emails have [rules of their own](#accounts-and-signing-in-1).

| Subject | How it is |
|---|---|
| **From** | One sender for all of them: a name and an address kept in the setting `REGISTRATION_FROM` on the server. It cannot be changed inside the app |
| **Reply-To** | None is set, but for an export: a reply to that goes to whoever sent it. A reply to any other email goes to the From address. Nothing sent there comes into the app |
| **To** | Usually one address. A claim update to somebody who listed several addresses is one email with all of them on it, and so is an export sent to several. Nothing is ever sent as a copy (Cc) or a hidden copy (Bcc) |
| **Form** | Each email is sent twice over in one: laid out with a button, and as plain text for mail programs that show only that. An export's email has no button |
| **Links** | Every button opens the app at the address in the setting `SITE_URL` |
| **Turning them off** | There is no switch for emails, and switching off phone push does not stop one. Somebody with no address listed under **Email me about claims** gets only the claim emails that need them or answer them, and the record when a claim is finished. Beyond that, who is emailed follows who holds a right or is named on a list |
| **Blocked accounts** | A blocked person gets no email about claims or purchase requests, and can send no export |
| **Language** | English only |

### How an email leaves

Tickets take one road and an export takes another like it. Everything else takes a third.

```mermaid
flowchart TD
  A["Somebody registers, or the church presses a button"] --> B["The app asks the ticket email function"]
  B --> C{"Allowed, and not sent in the last 10 minutes?"}
  C -->|"No"| D["Nothing is sent"]
  C -->|"Yes"| E["One try through the mail company"]
  E -->|"Taken"| F["Marked as sent, then watched until it arrives"]
  E -->|"Refused"| G["Marked as not sent, for the church to send again"]
```

The 10 minutes hold back only the emails anybody can ask for. The church's own presses are sent at once.

```mermaid
flowchart TD
  A["A claim, a purchase or a visit moves on"] --> B["The database writes down who is to be emailed"]
  B --> C["The database calls the sending function"]
  C --> D["Up to three tries through the mail company"]
  D -->|"Taken"| E["Marked as sent"]
  D -->|"Refused"| F["Marked as failed, and a note in App Health"]
```

This road does not depend on anybody's phone or browser. If the person who pressed the button closes the app at once, the email still goes.

An export is made in the browser of whoever sends it, so it goes from there to the function `export-email`, once, while they wait. The function asks the database whether they may send it, and to how many and how often, before anything goes out.

### When an email cannot be sent

For claims, purchase requests and guest pastors:

1. The function asks the mail company to take the email and waits up to 20 seconds for an answer.
2. If the mail company is busy, has a fault of its own or does not answer, it waits a second or two and asks again. It asks three times in all. If the mail company says how long to wait, it waits that long, up to 5 seconds.
3. If the mail company refuses for any other reason, such as an address it will not take, it stops at once. Asking again would not help.
4. A note is put in [App Health](/settings/app-health), such as **2 expense claim emails could not be sent.** At most 20 such notes are kept in an hour. The next morning's line in the bell counts them in with the notifications that could not be sent to phones.

Each email carries a mark of its own, so the mail company does not send the same one twice if it is asked twice within a day.

Emails about purchase requests and claims, to whoever a claim pays back and to a guest pastor have a second chance as well. Every 5 minutes a job looks for any that were never tried or never finished, from 5 minutes to 1 day old, and asks for up to 20 of them again. One that was refused is not tried again, and only the latest one about the same claim or visit goes.

Tickets are different. They are tried once, and the result is shown on the registration, where the church can send it again. An export is tried once too, and the sheet says at once whether it went.

### When email is not set up

Two secret settings on the server must be there before the app can send anything: `RESEND_API_KEY` and `REGISTRATION_FROM`. Without them:

- the register and ticket pages say that tickets cannot be emailed, and tell people to save the page's link,
- an export cannot be emailed: **The email service is not set up. Download the file instead.**
- App Health gets a note for the others. It begins **Expense claim emails could not go**, **A guest's claim email could not go**, **Emails about claims and purchases could not go** or **An email to a guest pastor could not go**, and ends **the email service is not set up (RESEND_API_KEY, REGISTRATION_FROM).**

The database also needs to know where the sending function is. It reads that from two entries in its own safe store, `push_notify_url` and `push_notify_key`. If they are missing, App Health says so: **An email about a claim or a purchase could not go: Vault has no push_notify_url or push_notify_key.**

### How the app knows an email arrived

Only ticket emails are followed all the way. For every other email, **sent** means that the mail company took it. Whether it reached the inbox is not known to the app.

The mail company reports back on each ticket email to a third function, `registration-email-status`. Each report is signed, and the app refuses one that is not signed properly or is more than 5 minutes old. This needs the secret `RESEND_WEBHOOK_SECRET`.

```mermaid
stateDiagram-v2
  state "Email sent" as sent
  state "Email delayed" as delayed
  state "Email delivered" as delivered
  state "Marked as spam" as spam
  state "Email bounced" as bounced
  state "Email not sent" as failed
  [*] --> sent
  [*] --> failed
  sent --> delayed
  sent --> delivered
  sent --> bounced
  sent --> failed
  delayed --> delivered
  delayed --> bounced
  delivered --> spam
```

A report can only move the story forward. A late "delayed" never replaces "delivered".

| On the registration | What it says |
|---|---|
| **Not emailed** | No email has gone to this address yet. |
| **Email sent** | Sent. Waiting to hear whether it arrived. |
| **Email delayed** | Their mail server has not taken it yet. It is still being tried. |
| **Email delivered** | Their email arrived. After a report of spam it says **Their email arrived, and was then marked as spam.** |
| **Email bounced** | It could not be delivered. The address is probably wrong. |
| **Email bounced**, for an address that bounced before | Not sent: an earlier email to this address bounced, so the email service is holding it back. The address is probably wrong. |
| **Email not sent** | The email service did not send it. Send it again. |
| **Emailed** | Emailed before delivery was being recorded, so whether it arrived is not known. |

Only the story of the latest email is kept for each registration. The [event's page](/screens/registration-event) counts those that did not arrive and can show only them. The Excel file has a column **Email status**. The attendee sees it too: see [When an email came back](/screens/ticket#when-an-email-came-back).

## Tickets for events

These six emails share one layout. They go to the address on the registration. **From** is the church's one sender, there is no Reply-To, and nothing is attached. Times are shown in the church's own time zone.

What is in each one, from the top:

| Part | What it says |
|---|---|
| Greeting | "Hello" and the name on the registration |
| Opening | One or two sentences, different for each email. See below |
| **When** | The day and time, with a label if it has one. If the person chose one day, that day. If not, every day of the event |
| **Where** | The place and its address, if the event has them |
| A note about paying | The event's own payment note. Left out when the payment has just been received |
| "2 tickets for" a name | Then a line for each ticket: its type, who it is for, and its price or **Free** |
| **Total** | The amount and where the payment stands: **Awaiting payment**, **Receipt sent — being checked**, **Paid** or **Paid (waived)**. Left out when the total is nothing, or when the event is cancelled |
| How to pay | Only when payment is still awaited: pay from the registration page with the code as the reference, then send the receipt from there |
| **Join online** | A link and the joining details. Only for an event that is online, or both online and in person, and only when nothing is left to pay |
| **Ticket code** or **Registration code** | The code |
| A blue button | **Open your ticket** when nothing is left to pay, otherwise **Open your registration**. It opens the [ticket page](/screens/ticket) for that code |
| Last line | What to do at the door, or why this is not a ticket yet. Then "The link is your ticket — keep this email.", or "The link is your registration — keep this email." while it is not a ticket |
| Sign-off | The church's name |

The square code that is scanned at the door is not in the email. It is on the page the button opens.

If the event has been cancelled, any ticket email asked for afterwards reads as the cancellation. The total, how to pay and the link to join are left out of it.

### Your ticket, or your registration

**What sets it off.** Any of these:

- somebody registers on the [public form](/screens/register-form),
- somebody presses **Email me this ticket** or **Email me this registration** on the ticket page,
- [Reception](/screens/reception) registers somebody at the door and takes an address. It waits ten seconds, while **Undo** is offered,
- an attendee whose email bounced corrects the address on the ticket page and presses **Send my ticket** or **Send my registration**. This can be done 3 times for a registration. After that they are told to ask the church.

**Who gets it.** The address on the registration, and nobody else. A registration with no address gets none. A cancelled registration gets none.

**Subject and opening.** These follow the money:

| Where the payment stands | Subject | Opening |
|---|---|---|
| Nothing to pay, received or waived | "Your ticket: (event)" | "You are registered for (event). Here is your ticket." |
| Still to pay | "Payment needed: (event)" | "You are registered for (event), but you do not have a ticket yet. Pay £20 to get your ticket — how to pay is on your registration page, below…" It adds "or you can pay at reception on the day" when the event allows that, and "Your place is held until then." |
| Receipt sent, being checked | "Your registration: (event)" | "You are registered for (event). Your payment is being checked; this becomes your ticket once it is matched." |

**What stops it.** If the same registration was emailed in the last 10 minutes, nothing is sent and the page says **Already sent to** the address **in the last few minutes. Check the junk folder.**

**When it fails.** One try. The registration itself is safe: the page shows it, and says **Could not send just now. Save this page’s link instead.** The 10 minutes do not count against a failed try, so it can be asked for again at once.

If email is not set up, the ticket page says **Email is not set up yet — save this page’s link instead.**

### Your tickets again

**What sets it off.** Somebody opens the event's page, types an address under **Get your ticket again** and presses **Send my ticket**. It is also how a person who registered with a personal invitation gets the ticket: it goes to their address and is not shown on the screen.

**Who gets it.** The address typed, and only if it has a live registration for that event. All of that address's registrations for the event go in one email.

**What the page says.** Always the same, so nobody can use it to find out who is coming: **If that address has a registration for this event, its ticket link is on its way. Check your inbox and junk folder.**

**Subject.** As above. With several registrations it is "Your tickets for (event)" or "Your registrations for (event)".

**What stops it.** The same 10 minutes. It is held back only when every registration in it was emailed in that time.

**When it fails.** The page says one of these:

| What it says | Why |
|---|---|
| **That email address doesn’t look right. It should be like name@example.com.** | It cannot be an email address |
| **Tickets cannot be emailed just now. Ask the church for your ticket link.** | Email is not set up |
| **Could not send just now. Try again in a few minutes.** | The server could not be reached, or could not look the address up |

If the mail company refuses the email, the page does not say so. It gives its usual answer, because anything else would show that the address has a registration. The church sees **Email not sent** on the registration.

After registering with a personal invitation the same email is asked for at once. If email is not set up or the server cannot be reached, the page says where the ticket was to go, and to use **Get your ticket again** in about ten minutes.

### Your ticket is confirmed

**What sets it off.** Somebody at the church marks a payment as received, on the event's page or at Reception. The email waits ten seconds while **Undo** is offered. If they undo it, nothing is sent. If they leave the page or put it in the background first, it is sent straight away.

**Who may set it off.** Somebody with `reg.manage` or `reg.approve`, or with `reg.door_pay` while Reception is open. Out of the box that is the Owner and an Admin. Somebody who works Reception for some events only can do it for those events only.

**Subject.** "Your ticket is confirmed: (event)"

**Opening.** "Thank you — your payment of £20 has been received. Here is your ticket."

**Who does not get it.** A registration whose payment is waived, and one with no address.

**When it fails.** One try, and no message pops up. The registration shows **Email not sent**, and it can be [sent again](#sent-again-by-the-church).

### We could not find your payment

**What sets it off.** Somebody with `reg.manage` or `reg.approve` says a payment was not received. The page says **Back to not paid — they will be emailed**. It also waits ten seconds for **Undo**.

**Subject.** "About your payment for (event)"

**Opening.** "We could not find a payment matching your registration", with the reference they gave. It asks them to send the receipt again with the reference their bank shows, or to pay from the same page. It ends "Your place is still held."

**When it fails.** As above: no message pops up, and the registration shows **Email not sent**.

### Sent again by the church

**What sets it off.** Any of these:

- **Send it again** in the dialog about a registration's address. It goes at once,
- **Save and send** in the same dialog, after putting the address right. It goes to the new address, after ten seconds for **Undo**,
- a promo code is put on a registration afterwards, or one that gave a discount is taken off. Taking off a code that took nothing off sends nothing.

The dialog shows what became of the last email, with the mail server's own reason if it gave one, and who changed the address before. If the address looks mistyped it suggests a better one after **Did you mean**.

A cancelled registration is not emailed. The dialog says so, and its button is **Save**, which only puts the address right.

**Who may set it off.** Somebody with `reg.manage` or `reg.email`, or with `reg.door_fix` while Reception is open. If somebody without that right puts a promo code on, the email goes by the ordinary road instead, and the 10 minutes apply.

**Subject and content.** The same as [your ticket, or your registration](#your-ticket-or-your-registration). The 10 minutes do not hold it back.

**When it fails.** What the person who pressed is told:

| Where | What it says |
|---|---|
| The event's page | **The email to** (name) **could not be sent. Try “Send it again” from their menu.** |
| Reception | **The email to** (name) **could not be sent. Try again from their menu in a few minutes.** |

After a promo code the page says that the person **was not emailed about this. Tell them, or send their email again in a few minutes.**

### The event is cancelled

**What sets it off.** Somebody with `reg.manage` or `reg.cancel` cancels an event. It goes at once, and it cannot be called back.

**Who gets it.** Every address with a live registration, and every address that is owed a refund. One email for each address, with all its registrations in it. Registrations without an address get nothing.

**Subject.** "Cancelled: (event)"

**Opening.** "We are sorry — (event) has been cancelled." Then the note the church wrote, if there is one.

**What it says about money**, for each registration:

| The registration | What it says |
|---|---|
| Paid at reception | The amount will be refunded, and please open the ticket and send the bank details to refund it to |
| Paid by PayPal or bank | The amount will be refunded through PayPal, or to the account they paid from, "usually within 5–7 working days of being sent". If it has not come back by then, or they would like it in another account, they can send other details from the ticket |
| Nothing owed | "There is nothing for you to do." |

**When it fails.** One try for each address. Each registration shows whether its email went and arrived, so the ones that did not can be found on the event's page.

## Expense claims: people in the app

These come from [Expense Claims](/screens/expense-claims). The addresses used are the ones a person listed there under **Email me about claims**. Without a list, the address on their account is used.

### A claim needs you, or has moved on

**What sets it off.** Every claim notification that reaches the bell can also be an email. The table shows them.

| What happened | Who is told |
|---|---|
| A claim is sent | Whoever approves it first: the category's approvers, or the Team Head and Assisting Heads, or the final approvers when there is nobody before them. Whoever raised it gets a line of their own: **You will be told at each step.** |
| Somebody raises a claim for another person in the app | That person |
| The first approval is given | Whoever is next: the Team Head after a category's approvers, then the final approvers. Whoever raised it is told too |
| Whoever raised it says the Team Head is away | The final approvers, to choose who stands in |
| A stand-in is chosen | The stand-in, and whoever raised it |
| The final approvers decide that nobody stands in | Whoever raised it: who the claim stays with |
| A question is asked | Whoever raised it |
| The question is answered | Whoever asked |
| The claim is approved | Whoever raised it, the person in the app who is owed it, and the people who pay it |
| It is refused | Whoever raised it, and the person in the app who is owed it |
| It is paid | Whoever is owed it, and whoever raised it. The final approvers are told as well |
| Whoever raised it changes it after it was sent | Whoever deals with it. Not in the first 10 minutes after it was sent, and then at most once in 10 minutes |
| A guest confirms their details, or says something is wrong | Whoever raised it, and whoever deals with it |
| Whoever raised it withdraws it, or puts it back | Whoever deals with it |
| Somebody else removes it, or puts it back | Whoever raised it |

A claim is held back until its receipts have been added, so the first email has them. If the phone goes away in between, a job sends the claim out after 5 minutes.

**Who is emailed, and who only gets the bell.** This is the rule:

```mermaid
flowchart TD
  A["Somebody gets a claim notification"] --> B{"Is their account blocked?"}
  B -->|"Yes"| N["No email"]
  B -->|"No"| C{"Were they sent the full record in the same moment?"}
  C -->|"Yes"| N
  C -->|"No"| D{"Have they listed addresses?"}
  D -->|"Yes"| E["One email to all of them"]
  D -->|"No"| F{"Is the claim waiting for them now?"}
  F -->|"Yes"| G["One email to their account's address"]
  F -->|"No"| H{"Is it a yes or no to a claim they raised?"}
  H -->|"Yes"| G
  H -->|"No"| N
```

- **Waiting for them** means: a question to whoever raised it, a first approval to whoever gives it, a final approval to the final approvers, and a payment to the people who pay.
- Nobody is asked to deal with their own claim. The final approvers who raised it, are owed it or gave its first approval are left out, and so are payers who raised it or are owed it.
- News that a claim was changed is emailed only to people who listed an address.
- Final approvers are the people who hold `claims.decide`, which starts with Admins and Pastors. Payers are the people who hold `claims.handle`, which starts with Admins. The Owner holds both.
- An Owner or Admin who holds one of these only because of who they are is left out while anybody else holds it. They count if they are also a Pastor, or were given it by name or by team. If nobody else holds it, they are all emailed.
- If nobody at all is on the list of payers, the claim waits for everybody who may pay or approve.

**Subject.** The claim, the amount, who raised it and where it stands: "Expense claim 14: £20 from (name) — waiting for approval". The last part is one of **waiting for approval**, **checked, ready to approve**, **a question to answer**, **approved, ready to pay**, **approved** (for the church card), **not approved**, **paid** or **closed**.

**What is in it.**

| Line | What it says |
|---|---|
| The heading | The same words as the notification |
| **Claim**, **Amount**, **Status** | Its number, its total, where it stands |
| **Raised by** | Who, and on what day |
| **Paid with** | Only for the church card or a self sponsored claim: nothing to pay back |
| **Owed to** | Only when it is for somebody else. A guest is marked "(a guest)" |
| **Team** | When it has one |
| **Spent on** and **What for** | For a claim with one thing on it |
| **Item 1**, **Item 2** and so on | For a claim with several things, or a journey: what, when, how much, and the mileage rate |
| **Reason** | Only when it was refused |
| **Receipts** | How many are on the claim |
| **Pay into** | The bank account, as far as the church allows. See below |

**Bank details.** They are shown only to people who see every claim. How much is shown is a setting, [Bank details in claim emails](#settings-that-change-emails). What the email says about the rest:

| Who, and the setting | What it says |
|---|---|
| Somebody who sees every claim, with **Name and last four digits** | The name and the last four, then **The sort code and full account number are on the claim in the app.** |
| The same person, with **Full details** | The name, the sort code and the account number |
| Everybody else, whoever raised it included, and everybody when it is **Nothing** | **Bank details are not sent by email; they are on the claim in the app.** |

An email about a claim on the church card has no such line.

**Attached.**

- The claim as a PDF called "Expense claim 14.pdf", for anybody who may read the claim. Its receipts are drawn inside it, up to 12 MB of them. If it cannot be drawn, the email goes without it.
- The receipts as files of their own, oldest first, up to 10 MB in one email. Each receipt goes to each person once, so a later email does not carry it again.
- What did not fit is counted: **2 more receipts are on the claim in the app.**

What the PDF holds is on [Expense Claims](/screens/expense-claims#the-pdf).

**Button.** **Open Expense Claims** opens that claim. The last line says why they were sent it, and where to choose the addresses.

**When it fails.** Three tries, then a note in App Health. It is not tried again later. The bell still has the message, and **Email it to me** sends the claim again.

**How the app knows.** Under a claim's receipts it says who has them: **Receipts emailed to** and names, or **Receipts not emailed to anybody yet**. That means the mail company took the email, not that it was opened.

### A copy of a claim

**What sets it off.** **Email it to me** on a claim. The button is for somebody who has listed at least one address and may read the claim.

**Who gets it.** Only the person who pressed it, at all the addresses they listed. It goes to their bell and phone too.

**What is in it.** The same as above, with the heading "A copy of expense claim 14 (£20), as you asked." It carries **every** receipt, whether or not they were sent before, up to the same 10 MB.

**What stops it.** Once every 2 minutes for a claim: **It went a moment ago; give it a minute to arrive.** With no address listed: **Add an address under Email me about claims first.**

### A test

**What sets it off.** **Send a test** under **Email me about claims**. It shows once an address is listed.

**Who gets it.** The person who pressed it, at every address listed. It also goes to their bell and phone, so the whole way is tried.

**Subject.** "Expense claims" and the church's name.

**What is in it.** "A test of expense claim emails. If this reached your inbox, claims will too." and the button **Open Expense Claims**. There are no claim details and nothing is attached.

**What stops it.** Once every 2 minutes: **A test went a moment ago; give it a minute to arrive.** With no address listed: **Add an address first.**

### The claim is paid, or closed

This is the full record of a claim, sent once it is finished.

**What sets it off.** A claim is marked **Paid**. A claim paid with the church card, or one that is self sponsored, sends it when it is closed, because nothing is paid back.

**Who gets it.**

- the final approvers, by the same rule about who is named,
- whoever raised it,
- whoever gave the final approval,
- everybody it came to for a first approval, and whoever gave it.

It goes to each address a person listed, as an email of its own, or else to the one on their account. Blocked accounts are left out. The people asked for a first approval are included only if one was given.

**Subject.** "Paid: expense claim 14, £20 from (name)" or "Closed: expense claim 14, £20 from (name)".

**Heading.** "Expense claim 14 has been paid." For the others, "Expense claim 14 is closed." and then "The church card paid for it." or "It is self sponsored, so nothing is paid back."

**What is in it.** Claim, Amount, Raised by, Paid to or Paid with, Team, What for, Approved for, First approval, Final approval, and Marked paid by or Closed by. The last four digits of the account are shown to the final approvers and to whoever raised it, unless the church's setting is **Nothing**. First approval can also say **Not needed: no Team Head for this claim**. The last line says why this person was sent it.

**Attached.** The claim as a PDF with its receipts, as much of it as that person may see. The proof of payment goes only to the final approvers and to whoever raised it.

**Button.** **Open the claim**.

**When it fails.** Three tries, and the 5-minute job behind them. The claim's history says **Emailed** and the names as they are sent out, and adds **The email did not go to** with a name if one is refused.

### Proof of payment was added

**What sets it off.** A file showing the payment, such as a picture of the transfer, is added after the claim was marked paid.

**Who gets it.** The final approvers and whoever raised it. The people who gave the first approval are not sent it.

**Subject.** "Proof of payment for expense claim 14, £20 from (name)"

**Heading.** "Proof of payment was added to expense claim 14."

Everything else is as in the email before it.

## Expense claims: a guest

Somebody who is owed money but has no account can be told by email, if whoever raised the claim typed the guest's address. Without an address the guest gets none of these, and whoever raised it can copy the link and send it themselves.

All five share a layout: "Dear (name),", a heading, a sentence or two, then **Claim**, **For**, **Amount** and **What for**. The last line says who gave their address and that they do not need an account.

- **Subject.** The church's name, then "your expense claim for £20 — " and one word: **sent**, **approved**, **paid**, **not approved** or **withdrawn**.
- **Button.** It opens the guest's own [claim page](/screens/claim-status), which needs no signing in.
- **Bank details.** Never more than the last four digits.
- **When it fails.** Three tries, then a note in App Health. It is not tried again later.
- **What a guest is not told.** That a question was asked, that a first approval was given, that details were changed, or that the claim was closed.

### A claim was sent for you

**What sets it off.** The claim is sent, its address is added or changed later, or the claim is brought back from [Recently deleted](/data/recently-deleted).

**Heading.** "(Name) has sent an expense claim for you."

**What it asks.** To check the name, the amount and the bank details on the page, and to confirm them or say what is wrong. It says that this does not hold up the payment.

**Button.** **Check and confirm your details**. **Attached:** the claim as a PDF, without the church's own notes or names of who approved it.

### Your claim is approved

**What sets it off.** The final approval. It is not sent a second time when a question asked after it is answered. **Heading:** "Your expense claim has been approved." Then "It will be paid soon. You will be emailed when it is."

**Button.** **See where it stands**. **Attached:** the claim as a PDF.

### Your claim is paid

**What sets it off.** The claim is marked paid. **Heading:** "Your expense claim has been paid." Then the amount, the last four digits of the account, and that it can take a working day or two to show.

**Button.** **See where it stands**. **Attached:** a PDF called "Payment confirmation - claim 14.pdf", for their records.

### Your claim was not approved

**What sets it off.** The claim is refused. **Heading:** "Your expense claim was not approved." Then the first name of whoever raised it, who "can tell you more". The reason is not in the email.

**Button.** **See where it stands**. Nothing is attached.

### Your claim was withdrawn

**What sets it off.** The claim is deleted before it was paid, closed or refused. **Heading:** "Your expense claim has been withdrawn." Then "Nothing more will happen with it." and the first name of whoever raised it, who "can tell you more".

There is no button, because the page is gone. Nothing is attached.

## Purchase requests

These come from [Purchase Requests](/screens/purchase-requests) and always go to the address on the person's account. The addresses listed for claims are not used.

**Subject.** The kind of email, then the request: "To check: purchase request 14, Microphone stand".

**What is in each one.** A heading, then a table. Lines with nothing in them are left out.

| Line | What it says |
|---|---|
| **Request** | Its number and the team |
| **What** | The item, and how many |
| **Specification** and **Why** | What was written on the form |
| **Asked for by**, **Responsible for it** | Names |
| **Where it will be kept**, **Insurance or protection** | What was written on the form |
| **Expected price** | Each, and in all |
| **Who is paying** | Only when it is self sponsored |
| **Where to buy** and **Link** | The shop, and the page it is on |
| **Price checked by**, **Best place to buy**, **Why there** | Once a Head has checked it |
| **Approved by** | Once it is approved, with their note |
| **Bought by**, **Paid** and **Note** | Once it is bought. It says how much more than approved it was, if it was more |

When somebody wrote something, such as a question or the reason for sending it back, their words come first and in full.

**Button.** **Open the request** opens that request.

**Attached.** The request's files, up to 10 MB together: the receipt first, then the proof of price, newest first. A proof of price older than the last time the request was sent is left out. The email says how many are attached and how many were too big. Questions, answers, messages and requests sent back carry no files.

**When it fails.** Three tries, and the 5-minute job behind them. The request's history says who was **Emailed**, or **The email did not go to** somebody.

**Who is left out.** The person whose press set it off, unless it says otherwise below, and blocked accounts.

Who a list means: everybody who holds the right, except an Owner or Admin who holds it only because of who they are. Those two count if they are also a Pastor, or were given it by name or by team. If nobody else holds it, it goes to the Owner and every Admin who holds the right. When everybody on a list has been left out, it goes to the Owner. Out of the box `buy.approve` is with Admins and Pastors, and `buy.purchase` and `buy.office` with Admins.

```mermaid
flowchart TD
  A["Request sent"] -->|"To check"| B["The team's Heads"]
  B -->|"To approve"| C["Secondary Approvers"]
  C -->|"To buy"| D["Purchasing Team"]
  D -->|"Bought"| E["Everybody who had a part"]
  B -->|"Sent back"| F["Whoever asked"]
  C -->|"Sent back"| F
  D -->|"Sent back"| F
```

### To check

**What sets it off.** A request is sent. **Who gets it:** the Head and Assisting Heads of the team it is for, if they hold `inv.purchase_decide`. If the team has nobody, the Secondary Approvers, but not one who asked for it or sent it. Not whoever sent it, and not an Assisting Head who asked for it. Out of the box `inv.purchase_decide` is with a Team Head and an Assisting Head for their own team, and with Admins for every team.

**When nobody is emailed.** A Team Head sends a request themselves. It is then with that Head, who checks their own price.

**Heading.** "(Name) sent purchase request 14 for (item). Check its price and link."

### To approve

**What sets it off.** A Head approves the price. **Who gets it:** the Secondary Approvers, but not anybody who asked for it, sent it or checked its price.

**Heading.** "(Name) checked the price of purchase request 14, (item) (£20). It needs your approval."

### To buy

**What sets it off.** A Secondary Approver approves it. **Who gets it:** the Purchasing Team, including the person who approved it if they are on that list too.

**Heading.** "Purchase request 14 is approved and ready to buy", with the item, how many and the price. If it is self sponsored, it says who pays and that the church does not.

### Question

**What sets it off.** Whoever the request is with asks about it. **Who gets it:** the people they choose, or else whoever asked for it, sent it and is responsible for it.

**Heading.** "(Name) has a question about purchase request 14. Answer it on the request." The question is the first line.

### Answer, or Message

**What sets it off.** Somebody answers a question, or writes when no question is open. **Who gets it:** an answer goes to whoever asked. A message goes to the people chosen, or else to whoever the request is with now.

**Heading.** "(Name) answered the question about purchase request 14. It waits on you." or "(Name) wrote about purchase request 14." A message to whoever the request is with also says "It waits on you." The words are the first line.

### To check again, and To approve again

**What sets it off.** Somebody further along sends the request back one or two steps, but not all the way. **Who gets it:** the Heads who check that team's requests, or the Secondary Approvers.

**Heading.** "(Name) sent back purchase request 14." and then "Check its price again." or "It needs your approval again." The first line is **Why it was sent back**.

### Sent back

**What sets it off.** The request is sent back to whoever asked. **Who gets it:** whoever sent it and whoever it was asked for by.

**Heading.** "(Name) sent back purchase request 14. Change it and send it again." The first line is **Why it was sent back**.

### Bought

**What sets it off.** Somebody on the Purchasing Team marks it bought, with what was paid and the receipt.

**Who gets it.** Everybody who had a part, one email each:

- whoever asked for it, sent it and is responsible for it,
- the team's Heads and Assisting Heads,
- whoever checked it, approved it and bought it,
- the Secondary Approvers, the Purchasing Team and the Church Office,
- every Pastor.

Whoever pressed the button gets it as well.

**Heading.** "(Name) bought (item) for £20 (purchase request 14)."

### Steps that are not emailed

These reach the bell and the phone only: being named as responsible for something, the news to whoever asked that a request passed one step and is now with the next people, and the news to a Head or a Secondary Approver who had a request that it was sent back.

## Guest pastors

These go to a visiting speaker, from the page about them: see [A guest pastor](/screens/guest-pastor). Only somebody with `guests.pastors` can send them. Out of the box that is the Owner, an Admin and a Pastor.

All four begin "Dear (name),". Nothing is attached. The button opens the pastor's own [form](/screens/guest-form) for that visit, which needs no signing in. The last line says who at the church is arranging the visit, that no account is needed, and "the link is yours alone: please do not pass it on." The thank-you says instead that it came because they filled in the form.

**Limits.** These apply to the emails with the link:

| Limit | What it says |
|---|---|
| No email address for the pastor | The button is greyed out, with **Add their email first** |
| Less than a minute since the last | **It was sent a moment ago.** |
| Six for one visit | **The link has been emailed six times for this visit. Copy it and send it another way.** |
| The visit is over, or a visit without days is more than 180 days old | The buttons are gone, and the link has stopped working |

The details of the visit have the same one minute and the same limit of six, counted on their own. At six it says **The visit details have been emailed six times. Copy the link and send it another way.** With nothing arranged yet they cannot be sent.

**When it fails.** Three tries, then a note in App Health. The page says **The last email, on** a day, **could not be sent to** the address. It is not tried again by itself: press the button again. When it went, the page says **Last emailed to** the address **on** the day.

### The link to their form

**What sets it off.** **Email them the link**, the first time. The page says **The link is on its way to** the address.

**Subject.** The church's name, then "your visit" and the days, such as "your visit, 5 to 7 June 2027". The days are left out if the pastor is to choose them.

**What is in it.** "We are looking forward to having you with us." Then what the form asks: when they arrive and leave, how they travel, where they would like to stay, what they eat and anything else. For somebody who came before: "What you told us last time is already filled in; please check it and change what is different."

**Button.** **Fill in the form**.

### A reminder about the form

**What sets it off.** **Email a reminder**, which is what the same button says from the second time on. The page says **A reminder is on its way to** the address. Nothing sends a reminder by itself.

**Subject.** The church's name, then "a reminder about your visit" and the days. **Heading:** "A gentle reminder about your visit." **Button:** **Fill in the form**.

### Thank you, we have your details

**What sets it off.** The pastor sends the form themselves, the first time only. It goes to the address they typed on the form.

**Who does not get it.** Somebody who came by the church's open link and has not been approved yet. A form that the church filled in for them sends none.

**Subject.** The church's name, then "thank you, we have your details". It says that the same link can be used to change anything, up to the end of the visit. **Button:** **Change my details**.

### The details of your visit

**What sets it off.** **Email them the details**, later **Email the details again**. The button shows once something is arranged or a service is written down. The page says **The visit’s details are on their way to** the address.

**Subject.** The church's name, then "the details of your visit" and the days.

**What is in it.** "Here is what we have arranged for your visit." Then the parts that have something in them: **When you are speaking**, **Where you are staying**, **Who to call**, **Travel and pickup**, **Meals**, **Also planned** and **From the church**. It says that the page behind the link is kept up to date, and that they can change there what they told the church. **Button:** **See your visit**.

If the church changes the plan later, nothing is sent by itself. The page behind the link is always up to date.

## Exports

### An export you email

**What sets it off.** Somebody makes an export, such as the list of volunteers, and presses **Email it** on the sheet **Your file is ready**. [Emailing a file](/data/exports#emailing-a-file) has the whole sheet and which files it works for.

**Who may send it.** Whoever holds `app.email_exports`. Out of the box that is the Owner and every Admin. The server checks this, not only the page.

**Who gets it.** The addresses typed, 10 at most. They do not have to belong to anybody in the app. It is one email, so they see each other's addresses.

**Subject.** The file's name, then "from" and the name of whoever sent it.

**What is in it.** "(Name) sent you this file from the (church) app: (the file's name)", and under it "It may hold people’s personal details, so please keep it to yourself. If you were not expecting it, reply to say so and delete it." There is no button and no link. Nobody can add words of their own.

**Attached.** The file, up to 10 MB. Only a spreadsheet, a CSV, a PDF or a JPG with a name like the ones the app gives is taken.

**A reply** goes to the address on the sender's account.

**What stops it.** 30 in a day for one person, more than 10 addresses, or a file over 10 MB.

**When it fails.** It is tried once, for up to 40 seconds, and the sheet says **The email service did not take it. Try again, or download the file instead.** If the phone got no answer at all it says that the email may or may not have been sent.

## Accounts and signing in

Supabase Auth, the sign-in service, writes these and hands them to the mail company. The app only asks it to. That makes them different:

| Subject | How it is |
|---|---|
| **From, Reply-To, subject and wording** | Set in the sign-in service's own dashboard. The app's code does not hold them and cannot change them |
| **Limits** | The service has a limit of its own on how many emails go out in an hour |
| **Whether it arrived** | Not shown in the app. The mail company's reports about these emails are not kept |
| **When it fails** | On signing up and inviting, a refusal is shown on the screen. For a forgotten password see [below](#reset-your-password). The app does not try again |

### Confirm your email

**What sets it off.** Somebody signs up on the [sign-up page](/screens/sign-up). A dialog **Check your email** opens and shows the address. It offers **Open email**, or the person's own mail site when the app knows it, and **Wrong address? Go back**.

**Who gets it.** The address typed. If it already has an account, no email goes and the page says so. Before asking, the app checks that the part after the @ can take email at all. Only a definite no stops the sign-up.

**The link.** It confirms the address and opens the [sign-in page](/screens/sign-in). A link that is used or too old opens the same page with **That link has expired, or has already been used.** It goes on to say: sign in if the email is confirmed, and if not, sign up again with the same address for a new link.

**How long they have.** 7 days from the last time the link was sent. After that a daily job removes an account that was never confirmed and has nothing in it, and the person can sign up again. An account made by an invitation is not removed by this job.

### Confirm your email, again

**What sets it off.** **Send it again** in the same dialog. The button counts down from 60 seconds before it can be pressed. Then it says **Sent again. Give it a minute, and check spam.** If the service refuses, its own words are shown.

### Reset your password

**What sets it off.** Somebody types their address on [the page for a forgotten password](/screens/reset-password) and presses **Send reset link**.

**Who gets it.** The address, if it has an account. The page says the same either way, so it cannot be used to find out who has one: **If an account exists for** the address, **we’ve sent a link to reset the password. The link expires after an hour.**

**When it fails.** An address that cannot be one is refused before anything is asked. If too many links were asked for, or the service cannot be reached, the page says so. After any other refusal it shows the same message as above.

**The link.** It opens the page where a new password is set.

### An invitation to join

**What sets it off.** **Send invite** in the **Invite somebody** dialog, on [Volunteers](/screens/volunteers) or on a team's page.

**Who may send it.** Somebody with `people.invite`. Out of the box the Owner and an Admin may invite to any team, and a Team Head and an Assisting Head to their own. The server checks this, not only the page.

**Who gets it.** The address typed. The account is made at that moment, with the name if one was given. The invitation is written down with who sent it, which team it was for and whether they join as **Core member** or **Guest**. There is one line for each address. The dialog says **Invitation sent to** the address.

**The link.** It opens the page where they [set a password](/screens/reset-password). They join the team the first time they sign in.

**What stops it.**

| What it says | Why |
|---|---|
| **That doesn't look like an email address.** | There is no @, or it is too long |
| **Inviting people to that team is not open to you.** | They may not invite to that team |
| **That address already has an account.** | The person is in the app already |
| **Too many invitations have gone out in the last hour — that is a limit on the account, not on this address. Try again shortly.** | The sign-in service's hourly limit |

**Send again** on the [invitation history](/screens/volunteers#invitation-history) asks for the same invitation and meets the same checks. Taking a line off that list does not call the email back: the link in it can still be used.

## What is never emailed

- The rota, availability, checklists, clock-in, call times, chats, polls, church updates and alerts. They use the bell and the phone.
- Prayer requests and call requests.
- Giving. No receipt or thank-you goes out by email.
- A reminder before an event somebody registered for.
- A registration that is cancelled one by one, by the attendee or by the church.
- A refund that has been sent, a receipt that has been uploaded, and a payment that is waived.
- A changed password: the app asks for no email about it.
- The [second step](/screens/second-step) of signing in. It uses an authenticator app.
- An export, unless somebody presses **Email it**. No report goes out by itself.
- [Feedback](/screens/feedback) and [Church Feedback](/screens/church-feedback), and the answers to them.

## Settings that change emails

| Setting | Where | What it does |
|---|---|---|
| **Bank details in claim emails** | [Settings › Page by Page](/settings/page-by-page), under Expense Claims | **Name and last four digits** (as it starts), **Full details** or **Nothing**. It decides how much of the bank account is shown to people who deal with claims. With **Full details** the number stays in every inbox the email reached, even after the app has removed its own copy |
| **Email me about claims** | On [Expense Claims](/screens/expense-claims#email-me-about-claims), for each person | Up to 5 addresses of their own, used in place of the one on their account. With any listed, every claim notification is emailed, except in a moment when the full record goes to them |
| Who claims and requests go to | On [Expense Claims](/screens/expense-claims#who-claims-go-to) and [Purchase Requests](/screens/purchase-requests#who-requests-go-to) | The people named there are the ones who are emailed |
| The rights `claims.*`, `buy.*`, `reg.*`, `guests.pastors`, `people.invite` and `app.email_exports` | [Access & Privileges](/settings/access-and-privileges) | Who can set an email off, and who is asked to approve |
| The church's time zone | [General](/settings/general) | The times in ticket emails |
| `REGISTRATION_FROM`, `RESEND_API_KEY`, `SITE_URL`, `RESEND_WEBHOOK_SECRET` | On the server, not in the app | The sender, the key to the mail company, the address links open, and the check on delivery reports |
| The sign-in emails | In the sign-in service's dashboard | Their sender, wording and limits |

The Owner can read exactly who is emailed at each step, with names, under **Who does what, and who is emailed** at the foot of Expense Claims and of Purchase Requests.

## What is kept, and for how long

The app keeps a note that an email was sent, not a picture of it.

| What | Table | How long |
|---|---|---|
| The latest ticket email for each registration, and what became of it | `registration_orders` | Until people's details are removed, 90 days after the event's last day unless the church changes it |
| Emails about finished claims and purchase requests, as written | `staff_mail` | 30 days |
| Emails to a guest about a claim | `expense_claim_payee_news` | 30 days |
| Which receipts went to whom | `expense_claim_file_emails` | As long as the claim |
| The addresses somebody listed for claims | `expense_claim_email_to` | Until they take them off, or their account goes |
| Emails to a guest pastor | `guest_pastor_mail` | No date by which they go |
| Exports that were emailed: who sent it, to whom, the file's name and size, and whether it went. Never the file | `export_emails` | 180 days, then until anybody next emails an export |
| Invitations | `invitations` | Until somebody removes the line |
| Notes that emails failed | `health_events` | 30 days |

An email that has been delivered is in somebody else's inbox. Nothing in the app can take it back or delete it there.

See [How long things are kept](/data/how-long-things-are-kept).

## When something goes wrong

| What you notice | What it usually is | What to do |
|---|---|---|
| Somebody did not get their ticket | A wrong address, or the junk folder | Look at the email line on their registration. Put the address right with **Save and send** |
| **Email bounced** | The address does not exist or is full | Ask for another address. The attendee can also correct it on their ticket page, up to 3 times |
| No claim email came | The claim is not with you, or a list of other addresses is used | Look at **Email me about claims**, and press **Send a test** |
| **The email did not go to** a name, on a claim or a request | The mail company refused it | Check the address on that person's account. The message is on their bell as well |
| An export did not arrive | The junk folder, a mistyped address, or a mailbox that turns away attachments | Ask for another address, or download the file and send it yourself |
| No app email goes to anybody | The mail settings are missing, or the mail company has a fault | [App Health](/settings/app-health) has a note that says which |
| No sign-in email comes | The junk folder, or the hourly limit | Wait, then ask again. The app has no record of these |
| A phone lost its signal just after a press | Claims, purchases and guest pastors: nothing, the server sends them. Tickets: the page has to ask | Look at the email line on the registration, and send it again |

## Where it lives in the code

- `supabase/functions/registration-email/index.ts`
- `supabase/functions/registration-email/quiet.ts`
- `supabase/functions/registration-email-status/index.ts`
- `supabase/functions/registration-email-status/news.ts`
- `supabase/functions/push-notify/index.ts`
- `supabase/functions/push-notify/staffMail.ts`
- `supabase/functions/push-notify/payee.ts`
- `supabase/functions/push-notify/guestPastor.ts`
- `supabase/functions/push-notify/claimPdf.ts`
- `supabase/functions/invite/index.ts`
- `supabase/functions/export-email/index.ts`
- `supabase/functions/export-email/file.ts`
- `supabase/config.toml`
- `frontend/src/lib/registrations.ts`
- `frontend/src/lib/registrationUndo.ts`
- `frontend/src/lib/emailDelivery.ts`
- `frontend/src/lib/promoLater.ts`
- `frontend/src/lib/useDoorTools.tsx`
- `frontend/src/lib/expenses.ts`
- `frontend/src/lib/guestPastors.ts`
- `frontend/src/lib/authLinks.ts`
- `frontend/src/lib/unconfirmedAccounts.ts`
- `frontend/src/lib/giveFile.ts`
- `frontend/src/components/FileOffer.tsx`
- `frontend/src/components/OrderEmailDialog.tsx`
- `frontend/src/components/TicketEmailFix.tsx`
- `frontend/src/components/ClaimEmailsCard.tsx`
- `frontend/src/components/ApprovalBreakdownCard.tsx`
- `frontend/src/components/GuestVisitCard.tsx`
- `frontend/src/components/CheckEmailDialog.tsx`
- `frontend/src/components/InviteDialog.tsx`
- `frontend/src/components/InvitationHistory.tsx`
- `frontend/src/pages/SignupPage.tsx`
- `frontend/src/pages/ForgotPasswordPage.tsx`
- `frontend/api/mail-domain.js`
- Database functions: `registration_email_begin`, `registration_email_end`, `registration_email_event`, `expense_claim_emails_for`, `expense_claim_mail_record`, `purchase_mail`, `staff_mail_again`, `guest_visit_send`, `guest_visit_send_plan`
