---
title: Reception
description: The page used at the door of an event to scan tickets, check people in, take payments and register walk-ins.
sidebar:
  order: 37
---

Reception is the page the welcome team uses at the door of an event. It reads the QR code (the square barcode) on a ticket, checks people in, records a payment taken at the door, and registers somebody who turned up without a ticket (a walk-in). Its address is `/door`. In the menu it is **Reception**, in the group **People & Guests**, as a tab beside **Registrations**. Somebody who only works the door sees it on its own. An event's own page has a button that opens it on that event, and that address ends in `?event=` and the event's number.

Reception is for events made on [Registrations](/screens/registrations). It has nothing to do with [Clock In](/screens/clock-in), which is for volunteers on a service.

## Who can open it

| Person | Out of the box | How it is decided |
| --- | --- | --- |
| Owner | Yes, always | Cannot be taken away |
| Admin | Yes, everything on it | Has every registrations right until the Owner takes one away |
| Overwatch | No | Can be given a right, as a whole role or by name |
| Pastor | Yes, to look only | Has `reg.view`, `reg.verify` and `reg.door_view` |
| Team Head | No | Can be given a right, or be on a team that has one |
| Assisting Head | No | The same |
| Team Coordinator | No | The same |
| Team Member | No | The same |
| Church Member | No | Can be given a right, as a whole role or by name |
| Signed out | No | Sent to sign in |

There is no single "may open Reception" right. The page opens for anybody who holds **at least one** of these.

| Kind | Rights |
| --- | --- |
| The five door rights | `reg.door` (**Check people in**), `reg.door_pay` (**Take payments at the door**), `reg.walk_in` (**Register walk-ins**), `reg.door_fix` (**Sort out problems**), `reg.door_view` (**See Reception, read only**) |
| The office rights | `reg.manage` (run registrations), `reg.view`, `reg.edit`, `reg.approve`, `reg.refund`, `reg.cancel`, `reg.verify`, `reg.email` |

- The door rights open Reception and nothing else in the app. They are given to a team or a person in [Settings, Reception](/settings/reception), or to a whole role in [Access & Privileges](/settings/access-and-privileges).
- Somebody given the door can be kept to **chosen events**. They then see only those events here. This never applies to the Owner or to anybody with an office right.
- Reception can be **locked**. While it is, only somebody with `reg.manage` can use the page. See [When Reception is locked](#when-reception-is-locked).
- It is not only the screen that decides. The database checks the right, the lock and the event again on every read and every press.
- Reception has no level to choose in [Access & Privileges](/settings/access-and-privileges), so it cannot be opened to everybody at once. A right is the only way in.
- When the Owner or an Admin previews the app as somebody else, this page narrows in the same way. See [Previews](/access/previews).

## Who can do what

This is the state out of the box. Any cell but the Owner's can be changed.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right (any one is enough) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| See the list and the counts | Yes | Yes | No | Yes | No | No | No | No | No | Any door or office right |
| Check people in, by scan or by name, and undo a check-in | Yes | Yes | No | No | No | No | No | No | No | `reg.door`, `reg.door_pay`, `reg.walk_in`, `reg.manage` |
| Mark a registration as paid | Yes | Yes | No | No | No | No | No | No | No | `reg.door_pay`, `reg.approve`, `reg.manage` |
| Register a walk-in | Yes | Yes | No | No | No | No | No | No | No | `reg.walk_in`, `reg.manage` |
| Waive a payment, or put it back to not paid | Yes | Yes | No | No | No | No | No | No | No | `reg.door_fix`, `reg.approve`, `reg.manage` |
| Apply a promo code | Yes | Yes | No | No | No | No | No | No | No | `reg.door_fix`, `reg.approve`, `reg.manage` |
| Change an email address, or send their email again | Yes | Yes | No | No | No | No | No | No | No | `reg.door_fix`, `reg.email`, `reg.manage` |
| Cancel a registration, or put one back | Yes | Yes | No | No | No | No | No | No | No | `reg.door_fix`, `reg.cancel`, `reg.manage` |
| Write a note | Yes | Yes | No | Yes, from the event's page | No | No | No | No | No | `reg.door_fix`, or any office right |
| Undo what was just done | Own only | Own only | No | No | No | No | No | No | No | The person who did it |
| Lock and unlock Reception | Yes | Yes | No | No | No | No | No | No | No | `reg.manage` |

- **Take payments at the door** and **Register walk-ins** each bring checking in with them.
- A walk-in who pays needs both **Register walk-ins** and **Take payments at the door**. Without the second, the walk-in can still be registered as owing.
- Somebody with none of the rights that check people in is **here to look**: they see the list, with no **Scan** tab, no **Walk-in** tab and no buttons on the rows. If they hold **Sort out problems**, they still have the three-dots menu on each row.
- An office right on its own, such as `reg.approve`, `reg.email` or `reg.cancel`, is also here to look, with no menu. The table says what the right allows, and on this page its buttons come only with a right that checks people in, or with **Sort out problems**. Without one, do it on [the event's page](/screens/registration-event).
- Some things are never offered here, whoever is asking: marking a payment as seen in the account, asking for a payment again because it was not received, giving a refund, and taking a promo code off. Those are on [the event's page](/screens/registration-event).

## What is on the page

The heading is **Reception**, with "Scan tickets, check people in, take payments at the door, register a walk-in." under it.

Three grey bars show while the page finds out whether Reception is locked. Nothing is guessed in the meantime.

### When Reception is locked

Everybody who does not hold `reg.manage` sees one coloured tile with a padlock, and nothing else. That includes somebody with another office right, who still has [Registrations](/screens/registrations).

- The heading is **Reception is locked**.
- It says "Whoever runs registrations has locked it for now, so nothing here can be opened or pressed. Your access has not been taken away: this page opens again as soon as it is unlocked."
- Under that is the line left by whoever locked it, if they left one.

The page asks again every 20 seconds, so it opens by itself within about that time of being unlocked.

Whoever holds `reg.manage` is not held out. They see the lock card at the top of the page, with **Lock Reception** or **Unlock Reception** on it, and the page works under it as usual. The card is described in [Reception settings](/settings/reception#reception-lock).

### Choosing the event

| What you see | What it does | When |
| --- | --- | --- |
| **No event today, and none coming up. Events are made on the Registrations page.** | Nothing to press | There is no event you may work |
| **Event** | A list of events, each with its name and when it is | There is more than one |

The list holds events that are not drafts, are not cancelled, and have a last date of today or later. The nearest is first.

The page opens on the event in the address if there is one. Otherwise it opens on the event that is on today, and failing that on the next one coming. Choosing an event puts it in the address, so the link can be sent to somebody else on the door. An address naming an event that is not in the list is passed over.

### The event at a glance

| What you see | What it means |
| --- | --- |
| The event's name | |
| Its dates and times | Several dates are joined with a dot |
| **The event's page** | A link to [the event](/screens/registration-event). Only for somebody who can open Registrations |
| A figure and **here** | Tickets checked in **today** |
| A figure and **tickets** | All tickets on confirmed registrations |
| A figure and **still to pay** | Tickets on confirmed registrations where money is still owed |

All three count tickets, not registrations: a family of three on one registration counts as three.

### Messages and tabs

- A red strip under the tile says what could not be done. See [When something goes wrong](#when-something-goes-wrong).
- Somebody here to look sees "You are here to look: who has registered, who has paid and who is in. Checking people in and taking payments are for whoever works the door." They get the **Find** list and no tabs.
- Everybody else has the tabs **Scan**, **Find** and, if they may register walk-ins, **Walk-in**. The page always opens on **Scan**. The tab is not remembered.

### Scan

"Start scanning and point the camera at the QR code on a ticket, or type its code. A paid ticket is checked in as it is read; one that still owes is held up."

| What you see | What it does |
| --- | --- |
| **Start scanning**, "Opens the camera to read tickets" | Turns on the back camera. The camera never starts by itself |
| **Starting the camera…** | It is on its way |
| The camera picture with a white frame | Hold the code inside the frame. The camera stays on from one ticket to the next |
| **Stop camera** | Turns it off |
| **Or type the code** | For a ticket that will not scan. It takes the 12 letters and numbers on the ticket, in capitals as you type, or the whole ticket link |
| **Enter code** | Does what a scan does, checking in included. It is grey until the code is complete |

A phone that can vibrate gives one short buzz for a ticket it found, and a broken buzz for one it did not. A code held in front of the camera is read once, not over and over.

If the camera cannot be used, the page says one of these:

- **The camera was refused. Allow camera access for this site, or type the code below.**
- **This browser will not give the page a camera. Type the code below.**

### The ticket card

Reading a code brings up a card for that registration. A ticket that is confirmed, owes nothing, is not in yet and is not for another day is checked in at once, with nothing to press.

The badges at the top of the card:

| Badge | Colour | What it means |
| --- | --- | --- |
| **Not a ticket for this event** | Red | The code belongs to no registration on this event. The code is shown |
| **Cancelled — not valid** | Red | The registration was cancelled |
| **Checking in…** | Grey | The check-in is being saved. Wait for the green |
| **Checked in** | Green | It has just been checked in by this scan |
| **Not checked in** | Red | The check-in was not saved. Press **Check in** to try again |
| **Already checked in 6:42 pm** | Blue | They came in earlier today |
| **Checked in Fri · not yet today** | Grey | They came on an earlier day of the event and not today |
| **Payment needed** | Orange | It still owes money |
| **To mark as paid** | Orange | The money has been seen in the church's account, but the registration has not been marked as paid |
| **Valid** | Green | It is good to come in |
| **Verified payment** | Green, with a dot | Somebody in the office has seen the money in the account |
| **Free with code X** | Grey | A promo code made it free |
| **Paid**, **Waived**, **Not paid yet**, **Receipt to check** | Green for the first two, orange for the others | Where the payment stands |

Under the badges:

- The name and how many tickets.
- "For" and the attendees' names, if they were given.
- The date they booked. If it is not today it says "For another day" first.
- "£20.00 still to pay." If they have said they paid, it adds that they say so, with their reference, and that the office has not checked it yet.
- For money already seen: "£20.00 has been seen in the account. Nothing more to collect: it only wants marking as paid."
- For a registration that owes, one line saying what must happen first. If you may take payments: "Not a ticket yet: take the payment to check them in." or, for money already seen, "Not a ticket yet: mark it as paid to check them in." If you may not: "Not a ticket yet: they cannot be checked in until it is paid. Send them to whoever is taking payments.", or "until it is marked as paid" for money already seen.
- "Note:" and the church's note, if there is one.
- The code.

| Button | What it does | When |
| --- | --- | --- |
| **Check in**, or **Check in all 3** | Checks in the whole registration | It owes nothing and is not in today, and it was not done by the scan. A ticket for another day waits for this tap |
| **Paid & check in**, or **Paid & check in all 3** | Records the payment and checks them in, as one step | It owes, and you may take payments |
| **Undo check-in** | Takes today's check-in off | They are in today |
| **Next** | Clears the card for the next ticket. Reading another code does the same | Always |

### Find

A search box, **Name, email, phone or code**, stands over the list. The search looks at names in either order, attendees' names, email, phone, notes, the ticket code and the promo code. It forgives a small slip in a name. A ticket or promo code must be typed as written.

With nothing in the box, the list is in groups:

| Group | Who is in it | Order | Open or shut |
| --- | --- | --- | --- |
| **Not checked in yet**, with a count | Everybody still to come today | By name | Always open |
| **Checked in**, with a count | Those checked in today | Latest first | Shut until you press it |
| **Cancelled**, with a count | Cancelled registrations | By name | Shut until you press it |

A group with nobody in it is not drawn. The two shut groups are shut again each time the page opens. While you search, everybody is looked through at once, whichever group they are in.

| Message | When |
| --- | --- |
| **Everybody who registered is in.** | Nobody is left to check in |
| **Nobody has registered yet.** | The event has no registrations |
| **Nobody matches.** | The search found nobody |

Each row shows:

- The name and how many tickets.
- Badges: **Cancelled** (red, and the row is faded), **Checked in 6:42 pm** (blue), **Checked in Fri · not yet today** (grey), and where the payment stands: **Not paid yet** (orange), **Receipt to check** (blue), **Paid** or **Waived** (green). A registration with nothing to pay has no payment badge.
- **Verified payment**, **Free with code X** or **Free by invitation**, where they apply.
- The attendees' names, the date if people choose one, what is owed, the note, the code, the email and the phone number.
- A three-dots button, "Actions for" and the name, that opens [the menu](#the-menu-on-a-registration).

| Button | Colour | What it does | When |
| --- | --- | --- | --- |
| **Check in**, or **Check in all 3** | Green | Checks in the whole registration | It owes nothing and is not in today |
| **Paid & check in**, or **Paid & check in all 3** | Green | Records the payment and lets them in | It owes, they are not in, and you may take payments |
| **Mark as paid** | Blue | Records the money only | It owes, and you may take payments. For somebody who pays before they come in |
| **Undo check-in** | Plain | Takes today's check-in off | They are in today |

Green lets somebody in. Blue records money. Somebody who may check people in but not take payments sees "Cannot be checked in until it is paid. Send them to whoever is taking payments." where the buttons would be. For money already seen in the account it says "until it is marked as paid".

After you do something, the row carries **Just now:** and what was done, with **Undo** beside it, for ten minutes. Only the last thing done to a registration is offered.

### The menu on a registration

The three-dots menu holds what a door needs less often. You see only what you may do and what makes sense for that registration.

| Item | What it does | When it is there |
| --- | --- | --- |
| **Mark as paid** | Records the payment and confirms the ticket: "They have paid; their ticket is confirmed by email". If they sent a receipt: "The receipt matches the account; their ticket is confirmed by email" | There is something to pay and it is not marked as paid, so on a waived one too. You may take payments |
| **Apply a promo code** | Opens [a dialog](#apply-a-promo-code). "They were meant to use one: the price comes down on this registration" | The event has a code that can still be used, and the registration still owes, has sent no receipt, and has no code, discount or invitation on it |
| **Waive the payment** | Lets them in without paying. The ticket becomes good | There is something to pay, and it is not waived already. It is there on one marked as paid too |
| **Back to not paid** | Takes back a payment or a waiver put on by mistake: "It was marked paid or waived by mistake" | It is marked paid or waived |
| **Check in** | "They have arrived". Grey while money is owed, with "Not until it is paid: mark it paid or waive it first" | They are not in today |
| **Undo check-in** | Takes today's check-in off | They are in today |
| **The payment did arrive** | For a cancelled registration whose owner said they had paid: "They said they had paid. If it is in the account, this owes them a refund" | It is cancelled, that payment was never confirmed, and you may take payments |
| **Put back** | Brings a cancelled registration back, "If its tickets still fit" | It is cancelled and has not been refunded, and you may cancel registrations |
| **Change email address**, or **Add an email address** | Opens [a dialog](#change-an-email-address). The line under it is "Or send their email again", "Their ticket is emailed to it" when there is no address yet, or "Their email did not arrive: put the address right, or send it again" | You may put emails right, and their details have not been blanked |
| **Add a note**, or **Edit the note** | Opens [a dialog](#a-note) | You may write notes |
| **Cancel registration** | In red. Asks first | It is not cancelled, and you may cancel registrations |
| **Open their ticket** | Opens [their ticket page](/screens/ticket) in a new tab: "What they see, with its QR code" | Always |

**Check in** and **Undo check-in** in the menu need a right that checks people in. At an event over several days, somebody who came on an earlier day is offered **Check in** again, and that day's check-in is kept.

On a keyboard, the arrow keys, Home and End move through the menu, Enter or the space bar chooses, and Escape closes it.

### A note

"A note on Sam's registration". "For whoever works Reception or runs registrations; the attendee never sees it."

| Field | Needed | Limits |
| --- | --- | --- |
| **Note** | No. Saving it empty takes the note off | 2,000 letters |

Buttons: **Cancel** and **Save note**. The note shows on the row, on the scan card and on the event's page.

### Cancel a registration

A box asks, for example, **Cancel Sam's registration?** and says "Their ticket goes back on sale. If they have paid, the event’s page shows a refund is owed." For more than one it says, for example, "Their 3 tickets go back on sale." The buttons are **Keep it** and **Cancel it**. A refund is owed only when the payment had been confirmed: marked as paid, or seen in the account. It shows on [the event's page](/screens/registration-event), where the office deals with it.

### Change an email address

The heading is, for example, **Sam's email address**. The dialog first says how their last email got on, and when. It says nothing if there is no address yet.

| Badge | Colour | Meaning |
| --- | --- | --- |
| **Email delivered** | Green | "Their email arrived." or "Their email arrived, and was then marked as spam." |
| **Email sent** | Grey | "Sent. Waiting to hear whether it arrived." |
| **Email delayed** | Orange | "Their mail server has not taken it yet. It is still being tried." |
| **Email bounced** | Red | "It could not be delivered. The address is probably wrong." or "Not sent: an earlier email to this address bounced, so the email service is holding it back. The address is probably wrong." |
| **Email not sent** | Orange | "The email service did not send it. Send it again." |
| **Emailed** | Grey | "Emailed before delivery was being recorded, so whether it arrived is not known." |
| **Not emailed** | Grey | "No email has gone to this address yet." |

For one that bounced or was not sent, the reason follows, after "The mail server said:" or "The email service said:".

If the address was changed before, it says when, who by, and what it was. The attendee can change it too: then it says "the attendee, from their ticket page".

| Field | Needed | Limits |
| --- | --- | --- |
| **Email address** | Yes | 254 letters, and it must look like an email address |

A common slip, such as a misspelt provider, brings up **Did you mean** and the likely address. Press it to take it. A line under the box says what the button will do. The button is grey until the address looks right, and reads **Saving…** while it works.

| Button | What it does |
| --- | --- |
| **Cancel** | Closes, with nothing changed |
| **Save and send** | Saves the new address and emails their ticket to it, ten seconds later so that a slip can be undone first |
| **Send it again** | You did not change the address: the email goes to it again, as the registration stands now |
| **Save** | The registration is cancelled, so nothing is emailed. The address is kept. It is grey until you change the address |

A refusal reads **Could not change the address.**, or one of: "That email address does not look right." "This registration has been anonymised; there is nobody to email."

### Apply a promo code

The heading is, for example, **A promo code for Sam's registration**. Under it: "They registered without one and owe £20.00. Putting the code on this registration saves them registering again."

The codes that can still be used are listed with what each does: for example "100% off, one ticket" or "£5.00 off", and then "£5.00 off: £15.00 left to pay." or "£20.00 off: nothing left to pay." A code that would take nothing off is shown with "Takes nothing off the tickets on this registration." and cannot be chosen. If only one is of use, it is already chosen.

Buttons: **Cancel**, and **Apply the code**, which becomes **Apply** and the code's name once one is chosen, and **Applying…** while it works. The dialog says **Choose which code to put on.** if none is chosen, and **None of these codes takes anything off this registration.** if none would help. A refusal reads **The code could not be put on that registration.**, or the reason.

### Walk-in

"Somebody at the door who did nothing online. An email address gets them their ticket; a phone number is for the church."

| Field | Kind | Needed | Limits, and what it says |
| --- | --- | --- | --- |
| **Name** | Text | Yes | 120 letters |
| **Phone (optional)** | A country, and a number | No | If given, it must be a real number for that country. It shows how it will be saved |
| **Email (optional)** | Text | No | 254 letters. It must look like an email address |
| **Which date** | One choice | Yes, when the event lets people choose a date | Starts on today's date, or the next one to come. Each shows its times, and its own name if it has one |
| **Tickets** | **−** and **+** beside each type | At least one | Each type shows its price, **Free**, or **Donation · at least** and an amount. It shows how many are left, or **Sold out** in red. The number left is for the date chosen, when people choose one. No more than are left, and never more than 100 of one type |
| How much for a donation ticket, each | Money | Yes, for a donation ticket | At least the smallest donation the event allows, and no more than £10,000 |
| **Paid now**, with the total | Tick box, ticked at the start | No | Shown when there is something to pay and you may take payments |
| **Here now — check them in** | Tick box, ticked at the start | No | Grey and off while money is owed |

If the ticks leave money owing, the form says "They will owe £20.00, and cannot be checked in until it is paid. Their registration says so, and how to pay."

**Register** saves it, and reads **Registering…** while it works. If something is missing, a box headed **Still needed:** lists it:

- "Their name."
- "A phone number that looks right, or none."
- "An email address that looks right, or none."
- "Which date they are here for."
- "At least one ticket."
- "How much for" and the ticket type, or "At least" and the smallest amount.

Attendees' names are not asked for at the door. The event's opening and closing dates and its limits on tickets for each order are for [the public form](/screens/register-form). They do not hold up a walk-in: an event that has stopped taking registrations online still takes them here.

When it is done, a card shows **Registered**, the name, the code, and either "Their ticket is on its way to" and the address, or "No email address, so no ticket was sent; the code above is theirs."

| Button | What it does |
| --- | --- |
| **Another walk-in** | An empty form. The date chosen stays |
| **Open their ticket** | Their ticket page, in a new tab |
| **Undo this walk-in**, after "Registered by mistake?" | Removes the registration altogether, and brings the form back as you had typed it |

### Messages at the bottom of the screen

Each thing done brings up a short message with **Undo** on it, for ten seconds, or longer if the church shows its messages for longer. Up to three with **Undo** are kept at once. A second change to the same registration takes the first message down, because only the last change can be undone. Examples: **Checked in Sam**, **Check-in undone for Sam**, **Marked as paid, and checked in Sam**, **Marked as paid: Sam**, **Payment waived: Sam**, **Back to not paid: Sam**, **Registration cancelled: Sam**, **Registration put back: Sam**, **Note saved: Sam**, **Promo code WELCOME applied: Sam**, **Email address changed — their email goes to** and the address, **Registered Sam, and checked in**, **Registered Sam — not checked in until it is paid**, **Registered Sam**.

Sending an email again says **Sending their email again to** and the address, and has no **Undo**. After an undo it says **Undone**. An undo that is refused gives the reason, for at least six seconds.

## How it works

### Coming through the door

```mermaid
flowchart TD
  A["A code is scanned or typed"] --> B{"Is it on this event?"}
  B -- "No" --> X["Not a ticket for this event"]
  B -- "Yes" --> C{"Cancelled?"}
  C -- "Yes" --> Y["Not valid"]
  C -- "No" --> D{"In already today?"}
  D -- "Yes" --> Z["Says when they came in"]
  D -- "No" --> E{"Still owes money?"}
  E -- "Yes" --> F{"May you take payments?"}
  F -- "No" --> G["Send them to whoever is"]
  F -- "Yes" --> H["Paid and check in"]
  E -- "No" --> I{"Booked for another day?"}
  I -- "Yes" --> J["Waits for you to press Check in"]
  I -- "No" --> K["Checked in at once"]
  H --> L["In, and counted under here"]
  J --> L
  K --> L
```

- **A check-in is for the whole registration.** Three tickets on one registration come in together.
- **A check-in is for one day.** At an event over several days, the same ticket is checked in again each day. Each day is kept, so the event's page can say who came on which.
- **Nobody is checked in while they owe.** The database refuses it with "This registration is not paid yet. Take the payment, or mark it received, before checking them in." Marking it paid or waiving it are the two ways past.
- **Everybody on the door sees the same list.** A change made on one phone shows on the others without refreshing.

### What each payment step does

| Step | What changes |
| --- | --- |
| **Mark as paid** | The payment is recorded with who and when. The registration is confirmed. If they had chosen no way to pay, it is put down as paid at Reception. The app does not take the money: it records that you did |
| **Paid & check in** | Both at once. One **Undo** takes back both |
| **Waive the payment** | Nothing is owed any more and the ticket is good. No email goes |
| **Back to not paid** | Money is owed again. A mark that the money was seen in the account is taken off with it. It is refused while a refund is under way: "This registration is being refunded." |
| **Cancel registration** | The places go back on sale, a use of a promo code is given back, and any check-in comes off. If a payment had been confirmed, a refund is owed |
| **Put back** | Checked again first: the event is still on, nothing has been refunded, and there are still tickets, and uses of the code or invitation. If not, it says for example that not enough of that ticket are left |

### Undo

```mermaid
sequenceDiagram
  participant P as You at the door
  participant D as The database
  participant E as The attendee
  P->>D: Mark as paid
  D-->>P: Done, with Undo for 10 seconds
  Note over P: The row keeps Undo for 10 minutes
  P->>E: Ticket email goes after 10 seconds
  P->>D: Or, Undo pressed in time
  D-->>P: Put back as it was, and no email goes
```

- The database remembers the last change to each registration for **ten minutes**.
- Only the person who made the change can undo it.
- **Undo** on the message lasts ten seconds. **Undo** on the row lasts the rest of the ten minutes, in the browser that did it. Loading the page again loses it.
- Emails wait those ten seconds, so an undone slip never writes to anybody. If you close the app first, or it goes into the background, the email goes at once. An undo that is refused also lets the email go.
- After ten minutes, use the menu to put things right.

The database refuses an undo with one of these:

- "That was somebody else's change. Only they can undo it; use the menu to put it right."
- "That was too long ago to undo. Use the menu to put it right."
- "This registration has changed since. Use the menu to put it right."
- "There is nothing to undo on this registration."

## What it tells people

| What happened | Who is told | How | Subject or words |
| --- | --- | --- | --- |
| A registration was marked as paid | The attendee, if they gave an email address | Email, 10 seconds later | "Your ticket is confirmed:" and the event |
| A walk-in was registered, and owes nothing | The walk-in, if they gave an address | Email, 10 seconds later | "Your ticket:" and the event |
| A walk-in was registered, and owes | The walk-in, if they gave an address | Email, 10 seconds later | "Payment needed:" and the event |
| The address was changed, the email was sent again, or a promo code was applied | The attendee, unless the registration is cancelled | Email, as the registration now stands. 10 seconds later, but **Send it again** goes at once | "Your ticket:", "Payment needed:", or "Your registration:" while a receipt is being checked |
| A walk-in took the last of a ticket type | Everybody who may edit registrations: the Owner, and whoever has `reg.manage` or `reg.edit` | In the app and, where they have it on, on their phone | The ticket type "has sold out for" the event and date. At most once a day for the same one |

Each email holds when and where the event is, the tickets, the total, the code, and a button that opens their ticket page. They are sent through Resend, the church's email service. More in [Emails](/messages/emails).

Checking in, undoing, waiving, cancelling, putting back and writing a note send nothing to anybody. Nor does locking or unlocking Reception.

## What is kept, and for how long

| What | Table | How long |
| --- | --- | --- |
| Each registration: name, email, phone, payment, note | `registration_orders` | Until the event is deleted. The personal details go sooner: see below |
| Its tickets and attendees' names | `registration_order_tickets` | The same |
| Each day's check-in, with who did it | `registration_check_ins` | The same |
| What an undo would put back | `registration_order_undos` | Ten minutes. Cleared every five |
| Whether Reception is locked | `reception_lock` | Until it is changed |

The page also reads the event, its dates, its ticket types and its promo codes. The tables are described in [Registrations in the database](/database/registrations).

- **Personal details are blanked.** A set number of days after the event's last date, the name, email, phone number, note, payment reference, receipt and attendees' names are removed from every registration on it. It is 90 days unless the church changes it, or chooses to keep them for ever. It is done each night at 03:35 UTC. The registration, its code and its sums stay.
- **An undone walk-in is deleted**, not cancelled.
- **Nothing can be deleted from this page** in any other way. Deleting an event is on [Registrations](/screens/registrations).
- **There is no export here.** The Excel export is on [the event's page](/screens/registration-event).
- **The page remembers nothing between visits** except the event in its address.

## Settings that change this page

| Setting | Where | What it does |
| --- | --- | --- |
| Lock or unlock Reception, and the line left for people | [Settings, Reception](/settings/reception), or the top of this page | Shuts the page to everybody who does not hold `reg.manage` |
| Who works Reception, what each may press, and for which events | [Settings, Reception](/settings/reception) | Who sees the page, its tabs and its events |
| What a whole role may do | [Access & Privileges](/settings/access-and-privileges) | The same, for a role |
| Tickets, prices, dates and promo codes | [The event's form](/screens/registration-editor) | What a walk-in can be given |
| **Registration details are kept for** | [Page by Page](/settings/page-by-page), under Registrations | When personal details are blanked |

## When something goes wrong

| What you see | What it means | What to do |
| --- | --- | --- |
| **Could not check them in.** | The check-in was not saved | Try again. If they owe, take the payment first |
| **Could not undo that.** | The undo was not done | Read the reason beside it, and use the menu |
| **Could not take that payment.** | The payment was not recorded | Try again before you let them in |
| **Could not change that registration.** | A change from the menu was refused | Read the reason. Somebody else may have changed it first |
| **Could not save the note.** | The note was not saved | Try again |
| **Could not register them.** | The walk-in was not registered | Try again. Sending the same form twice registers them once |
| "That event is not one you work Reception for." | You are kept to chosen events | Ask whoever set up Reception |
| "That amount is not right." | A donation is over £10,000 each | Put the amount right |
| "That event is not taking registrations." | The event is a draft or is cancelled | Look at the event's page |
| "Only 2 of" a ticket type "left." | Somebody else took the others first | Choose fewer, or another type |
| "The email to Sam could not be sent. Try again from their menu in a few minutes." | The change was saved, but the email was not sent | Send it again from the menu, or show them the code |
| "Sam was not emailed about this. Tell them, or send their email again in a few minutes." | The same | The same |
| A strip with **Try again** and **Dashboard** | The event, or its registrations, could not be loaded. Nothing can be scanned until they are | Press **Try again** |

An Admin and the Owner also see the database's own words under a message, which help a developer.

**With no signal**, a press is held in the open page and sent when the signal is back. The message is "No signal. This is waiting, and saves when the signal is back. Keep the app open." It is followed by "The signal is back, and what was waiting is saved.", or by a message saying that something did not save. Until then, do not count anybody as checked in. A request that gets no answer says "Could not reach the server. Check your connection and try again."

## Where it lives in the code

- `frontend/src/pages/DoorPage.tsx`
- `frontend/src/components/TicketScanner.tsx`
- `frontend/src/components/ReceptionLockCard.tsx`
- `frontend/src/components/OrderEmailDialog.tsx`
- `frontend/src/components/ApplyPromoDialog.tsx`
- `frontend/src/components/ActionMenu.tsx`
- `frontend/src/lib/registrationRights.ts`
- `frontend/src/lib/receptionLock.ts`
- `frontend/src/lib/useDoorTools.tsx`
- `frontend/src/lib/orderActions.ts`
- `frontend/src/lib/registrationUndo.ts`
- `frontend/src/lib/registrations.ts`
- `frontend/src/lib/doorGroups.ts`
- `frontend/src/lib/orderFilters.ts`
- `frontend/src/lib/promoLater.ts`
- `frontend/src/lib/emailDelivery.ts`
- `frontend/src/lib/qrCamera.ts`
- `supabase/functions/registration-email/index.ts`
- `supabase/migrations/0247_reception_at_the_door.sql`, `0251`, `0266`, `0281`, `0288`, `0312`, `0313` and `0314` in the same folder
- Tests: `frontend/src/pages/DoorPage.test.tsx`, `frontend/src/pages/DoorPage.lock.test.tsx`, `frontend/src/components/TicketScanner.test.tsx`
