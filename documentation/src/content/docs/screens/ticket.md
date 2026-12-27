---
title: The ticket page
description: The page somebody gets after registering for an event, which shows how to pay, becomes the ticket once paid, and is where they cancel or ask for a refund.
sidebar:
  order: 36
---

Every registration for an event has a page of its own. Until it is paid, the page is a **registration**: it says how much to pay and how. Once it is paid, or when there was nothing to pay, the same page is the **ticket**, with a QR code to show at the door. The address is `/ticket/` followed by the registration's code of 12 letters and digits. The page never moves, so the link in the first email always works.

People come here from [the registration form](/screens/register-form), or from an email. The church sees the same registration on [the event's page](/screens/registration-event) and at [Reception](/screens/reception).

## Who can open it

| Person | Out of the box | How it is decided |
|---|---|---|
| Signed out | Yes | Having the link |
| Owner, Admin, Overwatch, Pastor, Team Head, Assisting Head, Team Coordinator, Team Member, Church Member | Yes | Having the link |

No right is needed and there is no cell in the grid for it. The link is the ticket: whoever has it can see the page and use what is on it, so it should be shared only with somebody who is meant to have the ticket. There is no list of tickets anywhere for the public, and the code cannot be looked up from a name.

With a personal invitation the link is sent only by email, to the address the invitation was kept for.

## Who can do what

Everything here goes with the link and not with the person's place in the church.

| Action | Signed out | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Decided by |
|---|---|---|---|---|---|---|---|---|---|---|---|
| See the ticket, email it to its own address | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Having the link |
| Say how they are paying, and send a receipt | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Having the link |
| Use a promo code on it | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Having the link |
| Put right an address an email came back from | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Having the link, 3 times at most |
| Cancel the registration | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Having the link, before the event starts |
| Give bank details for a refund | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Having the link, when a refund is owed |
| Message the organisers | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Having the link |
| See the team's bar | No | Yes | Yes | No | Yes | No | No | No | No | No | Being able to open [Registrations](/screens/registrations) or [Reception](/screens/reception) |

Marking a payment as received, checking somebody in, letting a payment go and sending a refund are not done here. They are done by the church on the event's page and at Reception, and each has its own right (such as `reg.approve`, `reg.door` and `reg.refund`).

## What is on the page

The church's logo and name are at the top and its name is at the foot. There are no menus. The browser tab says **Registration** or **Ticket**, the event and the church's name.

What is shown depends on where the registration stands. The parts below are in the order they appear.

### The team's bar

Shown only to somebody signed in who can open Registrations or Reception. It has **← Back to registrations** and **Reception**, or only **← Back to Reception** for somebody who works the door alone. Beside them it says **Only the team sees this bar.** It follows [Preview as](/access/previews).

### The labels, the title and the steps

| Label | Colour | When |
|---|---|---|
| **Not a ticket yet** | Orange | There is something still to pay, or a payment is being checked |
| **Registered** | Green | It is a ticket. Also shown when the church cancelled the event |
| **Cancelled** | Red | This registration was cancelled |
| **Awaiting payment** | Orange | Nothing has been paid yet |
| **Receipt sent — being checked** | Blue | They sent a receipt and the church has not matched it yet |
| **Paid** | Green | The church has the money |
| **Paid (waived)** | Green | The church let the payment go |
| **Checked in** | Blue | Reception has checked them in |

A registration with nothing to pay has no payment label, and neither has a cancelled one.

Under the labels is the event's title. Below it is **2 tickets for** and the name, or **2 places held for** and the name while it is not paid.

Then a row of steps, for a registration with something to pay. A finished step has a tick.

| Steps | When | What it says |
|---|---|---|
| **Register**, **Pay**, **Receipt**, **Ticket** | There is a payment link or bank account to pay to | **Step 2 of 4: pay £10.00, then send your receipt.** |
| The same | They chose to pay at reception | **Step 2 of 4: pay £10.00 at reception — or pay online now, below.** |
| **Register**, **Pay**, **Ticket** | There is no way to pay online | **Step 2 of 3: pay £10.00 at reception.** The words **at reception** are left out if the event does not take payment there |
| **Register**, **Pay**, **Receipt**, **Ticket** | A receipt was sent | **Step 4 of 4: your receipt is being checked. It becomes your ticket once the church matches the payment.** |
| All ticked | It is paid. **Receipt** is among them only when they said they paid by a link or a bank transfer | Nothing |

There are no steps when there was nothing to pay, or when the registration or the event was cancelled.

### When the event is cancelled

A red box says **This event has been cancelled**, with the church's note if there is one. If no refund is owed it also says one of these:

- **There is nothing for you to do.**
- **You told us you had paid. Once the church has found your payment, your refund is arranged from this page.** This is for somebody who sent a receipt that has not been matched yet. The same sentence is shown when they cancelled their own registration in that state.

The QR code, the ways to pay and the countdown are then not shown. The same is true when only this registration was cancelled.

### When an email came back

A red box, **We could not email you**. It says the email to that address came back, so the ticket or registration has not reached their inbox, and asks them to check the address for a slip and put it right. It is not shown on a cancelled registration.

| What you see | What it does |
|---|---|
| **Your email address** | The address as it was typed, ready to be put right. Needed, up to 254 letters |
| **Did you mean** and another spelling | Shown when the end looks like a slip in a well-known address. Pressing it fills the box |
| **Send my ticket** or **Send my registration** | Changes the address and sends the email to it. It can be pressed only when the address looks right and is different from the one that failed |
| **This page is your ticket either way — keep its link, or take a screenshot.** | |

- After it is changed: **Thank you. Your ticket is on its way to** the new address. **Check your inbox, and the junk folder.**
- An address can be put right here 3 times. After that the box says **Please contact the church to put your email address right.**
- If the change fails it says **Could not change the address. Try again.**, and what was typed stays.
- It works only after an email has really come back. Until then an address is changed by the church.

For the first 3 minutes after the page is opened, and again after an email is asked for, the page looks every 5 seconds for what became of the email. That is so somebody who has just registered sees this box while they are still there.

### Your refund

Shown when a refund is owed or done.

| What you see | When |
|---|---|
| **Refunded** (green), with the amount and the date | The church has marked the refund as sent |
| **Refund on its way** (orange), and that the church will refund the amount **through PayPal, to the account you paid from** or **to the bank account you paid from**. **It usually shows within 5–7 working days of being sent, and there is nothing you need to send.** | They paid online |
| **Give bank details to send it to**, after **Not back after 5–7 working days, or would you rather have it in another account?** | They paid online. Giving details is a choice. The form then asks **Where should the church send £10.00 instead?** |
| The bank details form, already open, with **You paid £10.00 at reception. Where should the church send it back?** | They paid at reception. The church needs somewhere to send it |
| **Thank you — the church has your bank details and will send £10.00 to that account.** and **Change the bank details** | Details were sent |

The form says **Only whoever runs refunds can see these, and they are deleted once the refund is sent.** Its fields are:

| Field | Needed | Limits | When it is wrong |
|---|---|---|---|
| **Name on the account** | Yes | 120 letters. Filled in with the name on the registration | **Give the name on the account.** |
| **Sort code** | Yes, for a UK account | 6 digits. Dashes are fine | **A sort code is six digits.** |
| **Account number** | Yes, for a UK account | 8 digits | **An account number is eight digits.** |
| **IBAN** | Yes, for an account abroad | Two letters, two digits, then 10 to 30 letters and digits. Spaces are fine | **That IBAN does not look right.** |

**Not a UK account? Give an IBAN** changes the form to one box, and **Use a UK sort code and account number** changes it back. **Send my bank details** sends them. **Not now** closes the form, when details are a choice or were already sent. The church can refuse with **Give the sort code and account number, or an IBAN.** If it cannot be sent for another reason it says **Could not send that. Check the details and try again.**

### Paying

A box headed **Pay £10.00 to get your ticket**, for a registration that is not paid. It is orange until a receipt is sent. It says **You are registered, but you do not have a ticket yet. Your place is held; it becomes a ticket once the payment is in.**

| What you see | What it does | When |
|---|---|---|
| **Have a promo code? Use it on this registration** | Opens a box for a code. See below | Nothing is paid, there is no money off yet, and the event has a code that still works |
| **You chose to pay at reception; you can still pay another way below.** | | They pressed that button before |
| Two numbered instructions | Pay with one of the buttons and put the code as the payment reference. Then **Come back here and send a screenshot** | There is a way to pay online |
| The code, with **Copy reference** | Copies the code. It says **Copied**, or **Not copied** if the browser would not | The same |
| The church's own note about paying | | The office wrote one for the event |
| A button for each payment link, with **↗** | Opens the payment page in a new tab | The event has payment links |
| **Bank transfer** | Shows the bank accounts, and becomes **Hide bank details** | The event has bank accounts |
| **I’ve paid — send my screenshot** (green) | Opens **Send your receipt** | There is a way to pay online, and the bank details are not open |
| **I’ll pay at reception** | Remembers that choice, so Reception and the page know | The event allows it, and it is not chosen yet |

Under **Bank transfer** each account is a card with the account name, bank, sort code, account number, IBAN, BIC / SWIFT and the reference, as far as each was filled in, with a **Copy** beside each. Below them is **I’ve sent the transfer — send my screenshot**.

The app takes no card payments itself. Payment links lead to the payment company's own page, such as PayPal.

Once a receipt was sent, the box is headed **Thank you — your receipt is being checked**. It says how they said they paid and the reference they gave, and **Once the church matches it, this becomes your ticket, and you will get an email to say so.** The button **Send another receipt** opens the same form again.

#### A promo code afterwards

The box has **Promo code** (up to 30 letters, turned into capitals) and **Apply**, which says **Applying…** while it works. It says **It comes off this registration. You do not need to register again.**

| What it says | When |
|---|---|
| **Your promo code has been applied. There is £5.00 left to pay.** | It worked |
| **Your promo code has been applied. There is nothing left to pay: this is your ticket.** | It took off everything |
| **Enter your promo code.** | The box was empty |
| **That promo code is not valid.** | Wrong, switched off or used up |
| **That code takes nothing off the tickets on this registration.** | It is for other tickets. No use of it is spent |
| **This registration already has a discount.** | One discount to a registration |
| **A payment has already been recorded on this registration.** | It is too late |
| **This registration was cancelled.** or **This event was cancelled.** | It was called off while the page was open |
| **That code could not be applied. Check it and try again.** | Anything else |

### Did you complete the payment?

When somebody pressed a payment link and comes back to this tab, a box asks **Did you complete the payment?** It says **If so, send the receipt next, so the church can match it. If not, you can still pay another way.**

| Button | What it does |
|---|---|
| **Yes, I’ve paid** | Opens **Send your receipt** |
| **Not yet** | Closes the box. They can still pay another way |

Pressing Escape or outside the box closes it without an answer, and it asks again the next time they come back to the tab.

### Send your receipt

| Field | Needed | Limits | When it is wrong |
|---|---|---|---|
| **Screenshot of the payment — quickest** | One of the two | A PNG, JPEG or WebP picture, or a PDF, up to 5 MB. The name of the file they chose is shown | **That file is over 5 MB. A screenshot of the receipt is enough.** It is said at once, and the file is not taken |
| **No screenshot? The payment’s own reference** | One of the two | 120 letters | |

- The box repeats what the reference on the payment should be.
- With neither, it says **Attach a screenshot of the payment, or type its reference — one or the other, so the church can match it.**
- Under the reference box it says **The transaction number your bank or the payment page shows. Matching it takes longer than a screenshot.**
- **Send** sends it, saying **Sending…** while it works, and **Not now** closes the box.
- If it fails, or the file is of another kind: **Could not send that. Try again, or type the reference instead.**
- One registration can hold at most 5 receipt files.

### The countdown

**Starts in**, with days, hours, minutes and seconds, to the date on the ticket, or to the event's next date. It is blue. In the last 24 hours it is orange and leaves the days out. When it reaches nothing it says **It has started — see you there.** Then, if the date has an end time, it says **Happening now** in green until that time. With no end time the countdown goes away once the date has started. After the last date it is gone.

### The ticket

A white card, for a registration that is paid or had nothing to pay.

| What you see | What it does |
|---|---|
| **Ticket** and the QR code | The code holds the address of this page. [Reception](/screens/reception) scans it to check them in |
| The 12 letters and digits | Reception can type them if the code will not scan |
| **Show this at the door. Save this page’s link — it is your ticket.** | For an event that is online only: **Save this page’s link — it is your ticket, and the way in is below.** |
| **Email me this ticket** | Sends it to the address on the registration. Not shown when there is no address |

After **Email me this ticket**, one of these is shown:

- **On its way to** the address.
- **Already sent to** the address **in the last few minutes. Check the junk folder.**
- **Email is not set up yet — save this page’s link instead.**
- **Could not send just now. Save this page’s link instead.**

### The registration, before it is a ticket

A plainer card stands in the same place, so nobody takes it for a ticket.

| Where it stands | What the card shows |
|---|---|
| Nothing paid yet | **Payment reference** and the code, with **Use this as the reference when you pay, or give it at Reception.** The part about Reception is there only when the event takes payment there. The button **At the event? Show my code** shows a small QR code, with **Reception scans this to find your registration. It is not a ticket until it is paid.** |
| Receipt being checked | **Not a ticket yet — payment being checked**, **Registration code**, the code and a small QR code, with **This is not a ticket. Once the church matches your payment it becomes one, and you will get an email to say so.** |

Both have **Email me this registration**, which works as above.

### About the event and the booking

| What you see | When |
|---|---|
| The event's picture | It has one |
| **When**: the date booked, or every date | Always |
| **Joining online**, with **Join online ↗** and any details, such as a meeting code | The event can be joined online, and it is paid |
| **The church will put the link to join here before the event.** | Paid, but the office has not given a link yet |
| **The link to join appears here once your payment is confirmed.** | Not paid yet |
| **Where**, with **Open directions ↗** | It is not online only, and a place was given. There is no map here |
| **Agenda** | The event has one. A ticket for one date shows only that day |
| **Tickets**: each ticket's kind, the name on it and its price | Always |
| **Promo code**, **Invitation** or **Discount** with the money off | There is money off, and something was left to pay after it. Which code was used is not said |
| **Total** | There was something to pay after any money off |
| **Booked by**: name, email and phone | Always |

### At the foot

| What you see | What it does | When |
|---|---|---|
| **Need help? Message the organisers** | The same box as on [the registration form](/screens/register-form#message-the-organisers). The name and email are filled in, and the message is tied to this registration | Always |
| **Event page** | Opens the event's public page | Always |
| **Cancel my registration** | Asks first. See below | Not cancelled, not checked in, the event is not off, and it has not started |

### Cancel your registration?

| What it says | When |
|---|---|
| **Your tickets go back on sale.** | Nothing was paid |
| **Your tickets go back on sale. This page will then say how your money comes back.** | It was paid |
| **Your tickets go back on sale. You told us you had paid: once the church has found your payment, this page will say how the money comes back.** | A receipt is being checked |

**Cancel it** cancels, and **Keep it** closes the box. The person cannot take a cancellation back on this page. The church can put the registration back if there are still places, any promo code or invitation on it still has a use left, the event is not cancelled and the refund has not been sent.

### Loading, failing and remembering

- While it loads the page says **Loading…**.
- A wrong code, or a page that could not be read, says **No such ticket** and **This link doesn’t lead to a ticket. Check it against the one you were given.**
- Everything that matters is kept by the church and not on the phone, so the page is the same on any device. Half-filled forms are not kept.
- If the agenda cannot be loaded it is left out, and the ticket still works.
- Escape, or pressing outside a box, closes it.

## How it works

### From registering to a ticket

```mermaid
stateDiagram-v2
  state "Awaiting payment" as awaiting
  state "Receipt being checked" as reported
  state "Paid: a ticket" as paid
  state "Nothing to pay: a ticket" as free
  [*] --> free: No money due
  [*] --> awaiting: Money due
  awaiting --> reported: They send a receipt
  awaiting --> paid: The church takes the money, or lets it go
  awaiting --> free: A promo code takes off everything
  reported --> paid: The church matches it
  reported --> awaiting: The church puts it back to not paid
```

1. The place is held from the moment of registering, paid or not. Nothing cancels an unpaid registration by itself.
2. Only the church can make it paid. Sending a receipt does not. It puts the registration on the list to be checked.
3. If the church cannot find the payment, it puts the registration back to not paid, and an email asks for the receipt again.
4. Nobody can be checked in while money is still due.

### Which ways to pay are offered

These are set on the event: its own payment links and bank accounts, the church's own from [Giving](/screens/giving) if the office ticked that, and paying at reception. Only links that begin with `https://` are shown.

### Cancelling and refunds

```mermaid
flowchart TD
  A["Registration or event is cancelled"] --> B{"Has the church confirmed the money came in?"}
  B -->|"No money was due or paid"| C["Nothing more to do"]
  B -->|"They sent a receipt, not matched yet"| D["The page says so and waits"]
  D -->|"The church finds the payment"| E["A refund is owed"]
  B -->|"Yes"| E
  E --> F{"How did they pay?"}
  F -->|"At reception"| G["The page asks for bank details"]
  F -->|"Online"| H["It goes back the way it came, or to an account they give"]
  G --> I["The church sends it and marks it refunded"]
  H --> I
  I --> J["The bank details are deleted, and the page says Refunded"]
```

- Somebody can cancel here until their date starts, or the event's first date if the ticket is for all of them. After that, and once they are checked in, only the church can.
- Their places, and the use of a promo code or invitation, are given back at once.
- The app does not move any money. The church sends the refund itself, and then marks it.

### Emails to the same address

**Email me this ticket** sends nothing if every ticket it would send was emailed within the last 10 minutes. The emails the church sends on purpose, such as **Your ticket is confirmed**, are not held back.

## What it tells people

All of these are emails to the address on the registration. They come through the church's email service, and the button in them is **Open your ticket** or **Open your registration**.

| Subject begins | When | What it says |
|---|---|---|
| **Your ticket:** | Registered with nothing to pay, or asked for again | They are registered, and here is the ticket |
| **Payment needed:** | Registered with something to pay, or asked for again while unpaid | They do not have a ticket yet, how much to pay, and that the place is held |
| **Your registration:** | Asked for while a receipt is being checked | It becomes the ticket once it is matched |
| **Your ticket is confirmed:** | The church, in the office or at Reception, marked the payment as received. It goes by itself, once the 10 seconds the church is offered **Undo** have passed | The amount was received, and here is the ticket |
| **About your payment for** | The church could not find the payment, and put the registration back to not paid | To send the receipt again with its reference, or to pay from the same page. The place is still held |
| **Cancelled:** | The church cancelled the event, or any email asked for after that. Each address gets one email. It goes to live registrations, and to cancelled ones still owed a refund | The church's note, and how the refund comes, if one is owed |

- An email that was asked for and carries more than one registration begins **Your tickets for** or **Your registrations for** instead.
- The church can also send the email again, for example after it corrects an address or puts a promo code on or takes one off.
- Each email has the dates, the place, the tickets and the code. The link to join online is in it only once the ticket is paid.
- Nobody in the church gets a notice when a receipt is sent, when somebody cancels, or when bank details are given. The office sees them on [the event's page](/screens/registration-event).
- A message to the organisers does send a notice in the bell and a phone push to everybody who can edit events. See [The registration form](/screens/register-form#what-it-tells-people).
- The full wording is on [Emails](/messages/emails).

## What is kept, and for how long

| What | Where | How long |
|---|---|---|
| Name, email, phone, the names on tickets | `registration_orders`, `registration_order_tickets` | Blanked 90 days after the event's last date |
| The code, tickets, sums, and whether it was paid | The same | Until the event is deleted |
| The receipt's reference, and the link to its file | `registration_orders` | Blanked with the personal details |
| The receipt files | The private file store `registration-proofs`. Only whoever works registrations or Reception for every event can open them | Removed with the event when it is deleted. Any other file that no registration points at, and that is more than a day old, is cleared when somebody who may run or delete registration events opens Registrations |
| Bank details for a refund | `registration_refund_details`. Only whoever holds `reg.refund` or `reg.manage` can read them | Deleted when the refund is marked as sent. The church's own Undo can bring them back for 10 minutes |
| Messages to the organisers | `registration_messages` | Deleted 90 days after the event's last date, or with the event |

- After the details are blanked the link still opens, and the name reads **Anonymised**. The church's notes on the registration and the history of its emails go at the same time. After the event is deleted it says **No such ticket**.
- The 90 days is a setting. A job does the blanking each night. See [Timed jobs](/database/timed-jobs) and [How long things are kept](/data/how-long-things-are-kept).
- The tables are described on [Registrations in the database](/database/registrations), and who may open files on [File rules](/database/file-rules).

## Settings that change this page

| Setting | Where | What it does here |
|---|---|---|
| **This event’s own payment links (optional)**, **This event’s own bank account (optional)** and **Offer the church’s own links and bank accounts from Settings › Giving** | [The event's editor](/screens/registration-editor) | The buttons under **Pay** |
| **People may choose to pay at reception** | The event's editor | **I’ll pay at reception**, and the words about it |
| **A note about paying (optional)** | The event's editor | Shown in the paying box, and in every email about the registration except the one that says the ticket is confirmed |
| **How people attend**, **Link to join (optional until you have it)** and **Meeting ID, passcode, anything else (optional)** | The event's editor | **Joining online** and **Where** |
| Promo codes | The event's editor | Whether **Have a promo code?** is shown |
| The church's payment links and bank accounts | [Settings › Giving](/settings/giving) | Used when the event says to use them |
| The church's logo | [Settings › App Logo](/settings/app-logo) | The mark at the top |
| Time zone | [Settings › General](/settings/general) | The times in emails. The page itself uses the clock of the device it is read on |
| **Registration details are kept for** | [Settings › Page by Page](/settings/page-by-page), under Registrations | When personal details are blanked. It starts at 90 days and can be for ever |

## When something goes wrong

| What happens | What the person sees |
|---|---|
| No signal, or no answer | **Could not reach the server. Check your connection and try again.** or **The server took too long to respond. Check your connection and try again.** |
| The payment was marked while they were pressing | **This order does not need a payment.** Opening the page again shows the ticket |
| The registration was cancelled meanwhile | **That ticket is not open.** |
| Reception stopped taking payments for this event | **Paying at reception is not offered for this event.** |
| They cancel after being checked in | **This ticket has been checked in, so it can no longer be cancelled.** |
| They cancel after the start | **The event has started; this ticket can no longer be cancelled.** |
| Saving how they pay fails for another reason | **Could not save that.** |
| Cancelling fails for another reason | **Could not cancel this ticket.** |
| The refund was already sent | **There is no refund owed on this registration.** |
| The link is lost | **Get your ticket again** at the foot of [the registration form](/screens/register-form#get-your-ticket-again) |
| The app is being updated and the database is behind it | The page [The app is being updated](/screens/closed-blocked-updating) is shown instead |

## Where it lives in the code

- `frontend/src/pages/TicketPage.tsx`
- `frontend/src/components/TicketEmailFix.tsx`
- `frontend/src/components/TicketPromoCode.tsx`
- `frontend/src/components/StaffBackBar.tsx`
- `frontend/src/components/PublicShell.tsx`
- `frontend/src/components/QrCode.tsx`
- `frontend/src/components/Countdown.tsx`
- `frontend/src/components/EventAgenda.tsx`
- `frontend/src/components/ContactOrganisers.tsx`
- `frontend/src/pages/GivingPage.tsx` (the bank account cards)
- `frontend/src/lib/registrations.ts`
- `frontend/src/lib/registrationSteps.ts`
- `frontend/src/lib/emailDelivery.ts`
- `frontend/src/lib/promoLater.ts`
- `frontend/src/lib/directions.ts`
- `supabase/functions/registration-email/index.ts`
- `supabase/functions/registration-email-status/index.ts`
- Database functions: `registration_order_view`, `registration_order_payment`, `registration_order_promo`, `registration_order_cancel`, `registration_refund_request`, `registration_order_fix_email`, `registration_proof_allowed`
- Tests: `frontend/src/pages/TicketPage.test.tsx`
