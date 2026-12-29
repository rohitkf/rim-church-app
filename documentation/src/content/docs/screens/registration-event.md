---
title: One event's registrations
description: Everything about one event in one place, its link, its money, and each person who has registered.
sidebar:
  order: 34
---

This is the page for one event that people register for. It holds the link to share, how many tickets have gone, how much money has come in and how, the messages people sent, the invitation links, and a card for every registration. Payments are matched here, refunds are worked through here, and the event is published, closed, cancelled or deleted here. Its address is `/registrations/<id>`. It is opened from the list on [Registrations](/screens/registrations), from [Search](/screens/search) by the event's name, or from a line in [the bell](/screens/notifications-bell).

What the event *says* is changed on [the form for it](/screens/registration-editor). The work at the door on the day is usually done on [Reception](/screens/reception), which shows the same registrations in a simpler way.

## Who can open it

Any one of the eight **office rights** opens the page. They are rows in [Settings › Access & Privileges](/settings/access-and-privileges), listed on [Registrations](/screens/registrations#who-can-open-it).

| Who | Out of the box | Can the church change it |
|---|---|---|
| Owner | Yes | No, always yes |
| Admin | Yes | Yes |
| Overwatch | No | Yes |
| Pastor | Yes, to look, to export and to verify payments | Yes |
| Team Head | No | Yes |
| Assisting Head | No | Yes |
| Team Coordinator | No | Yes |
| Team Member | No | Yes |
| Church Member | No | Yes |
| Signed out | No. They are asked to sign in | No |

**The database enforces this.** Somebody with neither an office right nor a door right is given no rows at all. Each button that changes something is checked again there. The bank details people send for a refund are kept apart: only somebody with the **Refunds** right is given them, not everybody who can open the page.

## Who can do what

Out of the box. Every right is for all events or for none, so there is no "own team" in this table.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Key |
|---|---|---|---|---|---|---|---|---|---|---|
| See the event, its figures and everybody registered | Yes | Yes | No | Yes | No | No | No | No | No | Any office right |
| Copy the link, download the QR code | Yes | Yes | No | Yes | No | No | No | No | No | Any office right |
| Open a receipt somebody sent | Yes | Yes | No | Yes | No | No | No | No | No | Any office right |
| Export to Excel | Yes | Yes | No | Yes | No | No | No | No | No | Any office right |
| Read messages, and mark one dealt with | Yes | Yes | No | Yes | No | No | No | No | No | Any office right |
| See and copy the invite links | Yes | Yes | No | Yes | No | No | No | No | No | Any office right |
| Write a note on a registration | Yes | Yes | No | Yes | No | No | No | No | No | Any office right, or `reg.door_fix` |
| Edit, publish, close or reopen the event | Yes | Yes | No | No | No | No | No | No | No | `reg.edit` |
| Make, turn off or delete an invite link | Yes | Yes | No | No | No | No | No | No | No | `reg.edit` |
| Mark as paid | Yes | Yes | No | No | No | No | No | No | No | `reg.approve` or `reg.door_pay` |
| Say a payment was not received | Yes | Yes | No | No | No | No | No | No | No | `reg.approve` |
| Waive a payment, or put it back to not paid | Yes | Yes | No | No | No | No | No | No | No | `reg.approve` or `reg.door_fix` |
| Apply a promo code to a registration | Yes | Yes | No | No | No | No | No | No | No | `reg.approve` or `reg.door_fix` |
| Remove a promo code from a registration | Yes | Yes | No | No | No | No | No | No | No | `reg.approve` |
| Verify a payment, or take that back | Yes | Yes | No | Yes | No | No | No | No | No | `reg.verify` |
| Check somebody in, scan tickets | Yes | Yes | No | No | No | No | No | No | No | `reg.door`, `reg.door_pay` or `reg.walk_in` |
| Correct an email address, send the email again | Yes | Yes | No | No | No | No | No | No | No | `reg.email` or `reg.door_fix` |
| Cancel one registration, or put it back | Yes | Yes | No | No | No | No | No | No | No | `reg.cancel` or `reg.door_fix` |
| See where a refund goes, and mark it refunded | Yes | Yes | No | No | No | No | No | No | No | `reg.refund` |
| Cancel the event | Yes | Yes | No | No | No | No | No | No | No | `reg.cancel` |
| Delete the event | Yes | Yes | No | No | No | No | No | No | No | `reg.cancel` |
| Undo what you have just done | Yes | Yes | No | Yes | No | No | No | No | No | Whoever did it, for 10 minutes |

Some notes on the table:

- **Run registrations** (`reg.manage`) gives every row except two. Deleting an event needs **Cancel & delete**, and verifying a payment needs **Verify payments**.
- The keys that begin `reg.door`, and `reg.walk_in`, are given for work at [Reception](/screens/reception). They do nothing while Reception is locked.
- Somebody who holds only door rights cannot open this page. They do the same things on Reception.

## What is on the page

From top to bottom.

### The heading

| What you see | What it does | When it shows |
|---|---|---|
| **Registrations**, with an arrow | Goes back to the list | Always |
| **Draft**, **Taking registrations**, **Closed** or **Cancelled** | Where the event stands | Always |
| The title, and its dates beneath | **No dates yet** when there are none | Always |
| **Edit** | Opens [the form](/screens/registration-editor) | With the right to edit, unless the event is cancelled |
| **Publish** | Opens the link to everybody, at once. Says **Published — share the link**, with **Undo** for ten seconds | On a draft, with the right to edit. Greyed out until there is a date and a ticket type, with **Add at least one date and one ticket type before publishing.** beneath |
| **Close registration** | Nobody new can register. Says **Registration closed**, with **Undo** for ten seconds | On a published event, with the right to edit |
| **Reopen** | Opens it again. Says **Published — share the link**, with **Undo** for ten seconds | On a closed event, with the right to edit |
| The three dots | The rest of what can be done to the event | Always |

Publishing, closing and reopening do not ask "are you sure". Each offers **Undo** for ten seconds instead. After those ten seconds a published event has no way back to being a draft. To stop people registering, close it.

The menu behind the three dots:

| Item | What it does | When it can be pressed |
|---|---|---|
| **Download QR code** | Saves a picture of the code, for a poster or a slide | Always |
| **Export to Excel** | Makes a spreadsheet of everything. See [The Excel file](#the-excel-file) | Once somebody has registered |
| **Cancel event** | Opens [Cancel the event](#cancel-the-event) | With the right, on an event that is published or closed |
| **Delete event** | Opens [Delete the event](#delete-the-event) | With the right. Greyed out while anybody has paid, or says they have, and is not refunded. It says how many |

### When people's details go

After the last date has passed, a notice says what will happen to people's details.

| What it says | When |
|---|---|
| **Names and contact details are removed in**, with a countdown in orange, then which night it is and what stays | While the days run down |
| **Names and contact details are removed tonight.** | When the countdown has reached nothing and the names are still there. The next night's run takes them |
| **Names and contact details have been removed** from this event's registrations | Afterwards |
| **This event has finished. Names and contact details are kept until the event is deleted** | When the church keeps details for ever |

### If the event is cancelled

A red box says the day it was cancelled, the words that were sent to everybody, and either how many refunds are still owed and how much, or **Nothing is owed back.**

While the event is still ahead it also says when somebody was not emailed, for example **2 people have not been emailed about this.** Whoever may cancel an event has **Send the emails again** beside it. It writes only to those who were not told.

### The link

| What you see | What it does | When it shows |
|---|---|---|
| **Share this link**, or **The link, once published** | Which of the two it is | Always |
| The address | Opens the public page in a new tab | Always |
| A QR code | Says the same address. A phone camera opens the page from it | Always |
| **Copy link** | **Copied**, or **Not copied** if the browser refuses | Always |
| **Download QR code** | Saves it as `<link>-qr.png` and says **QR code downloaded** | Always |
| **Open Reception** | Opens [Reception](/screens/reception) at this event | On an event that is published or closed, to somebody who may open Reception. A Pastor may, to look |

While the event is a draft, the link shows a preview to people in the office and nothing to anybody else. Beneath it the page says **Only you can open it while it is a draft — a preview.** After that it says what the QR code is for.

### The four figures

| Figure | What it counts |
|---|---|
| **orders** | Live registrations. Cancelled ones are not counted |
| **tickets** | The tickets on them |
| **received** | Money marked as paid. Anything waived is said beneath, **plus £20.00 waived**, and not counted |
| **still to come**, or **refunds owed** | Money not marked as paid yet. When any refund is owed, the tile turns orange and says that sum instead |

### What wants doing

A row of buttons, each with a number. Pressing one narrows the list below to those registrations and scrolls down to it. A button with nothing behind it is not shown. At a cancelled event **payments to verify**, **not paid yet** and **registrations share an email** are left out.

| Button | Who is behind it |
|---|---|
| **receipts to check** | People who say they have paid and wait for the office |
| **payments to look for** | People whose registration or event was cancelled after they said they had paid. Nobody has found the money yet, so no refund is owed yet |
| **payments to verify** | Payments nobody has yet seen in the account. Only to somebody who may verify |
| **not paid yet** | Money still to come, with nothing sent |
| **refunds owed** | Money to give back |
| **emails not delivered** | Their ticket did not reach them |
| **registrations share an email** | Two or more live registrations under one address, often the same person twice |

### Ticket types

One line for each: its name, **Free**, its price or **Donation**, and how many have gone out of how many there are. A thin bar fills as it sells, blue and then orange when it is full. Where people pick one date, the number says **per date** and there is no bar, because the limit is for each date.

### How the tickets are paid for

A table that counts every live registration once, by the way it is paid for. It is not drawn until somebody has registered. The columns are **How**, **Orders**, **Tickets** and **Money**. The money is said with what it is: **in**, **to come**, **off** or **waived**. On a phone it sits under the name.

| Group | What is in it |
|---|---|
| **Nothing to pay** | **Free tickets**, **Free with code …** for each code, and **Free by an invite link** |
| Bank transfer | People who chose to pay by bank |
| The online link | Called by its own name when all the event's links share one |
| At reception | People who chose to pay at the door, or whose payment was taken there |
| **Way of paying not chosen** | They have not said yet |
| **Payment waived** | **Let go by the church** |

Under each way it says how far the payments have got: **Paid and verified**, **Paid, not verified yet**, **Verified, not marked paid yet**, **Receipt sent, to check** and **Not paid yet**. The last row is **All live registrations**.

### Messages

What people wrote to the organisers, from the event's public page or from their ticket. The section is not drawn while there are none. Its heading says how many are **waiting**, or **All dealt with**.

| What you see | What it does |
|---|---|
| The name | Who wrote |
| Their email address | Opens your own email with a reply begun. The app does not send the answer itself |
| The message, when it was sent, and the ticket code if it came from a ticket | |
| **Dealt with** | Marks it done, for everybody in the office. It moves below the ones that wait |
| **Put back** | Marks it as waiting again |

Waiting messages come first, newest at the top. The newest 500 are shown.

### Invite links

An invite link takes its discount off by itself. Whoever opens it types nothing and sees no code. A link can be for one person or for a group. The section shows to somebody who may edit the event, and to anybody else in the office once there is a link.

| What you see | What it means or does | When it shows |
|---|---|---|
| **+ New invite link** | Opens [the form for one](#new-invite-link) | With the right to edit, unless the event is cancelled |
| The name, and the email it is for | The name is for your list only | On each link |
| **Personal** or **Group** | Who it is for | On each |
| **1 free ticket**, **50% off up to 2 tickets**, **£10.00 off** or **No discount** | What it gives | On each |
| **Not used yet** or **Used** for one person. **14 of 20 used** for a group, or **9 used** when it has no limit | Counted from live registrations | On each |
| **Turned off**, **Ended**, **Used up** or **Details removed** | Why it no longer works. A personal link that has been used says only **Used** | When it does not |
| **Works until** and a day | Its last day | When it has one |
| **Registered:** and names | Who came by it. Three names, then how many more | Once somebody has |
| **Copy link** | Copies it. If the browser refuses, it says so and the link can be copied by hand | On each |
| **QR code** | Saves a picture of it | On each |
| **Turn off** / **Turn on** | Stops it working, or lets it work again. Says **Link turned off** or **Link turned back on** | With the right to edit |
| **Delete** | Asks **Delete the link for …?**, then removes it and says **Link deleted** | With the right to edit, and only when nobody has ever registered with it |

A link whose details have been removed has no buttons.

With none made it says **None yet.** The links open the event's page, which takes registrations only once the event is published.

### New invite link

| Field | What to put | Rules |
|---|---|---|
| **One person** or **A group** | Who can use it | One person: only their email address can use it, once. A group: whoever has the link, up to the number you set |
| **Who it is for** / **Name of the group** | A name for your list | Required. Up to 80 characters. Whoever opens the link never sees it |
| **Their email** | Their address | Required for one person. They must register with it, and their ticket is emailed there |
| **What it gives** | **Percent off**, **Amount off** or **No discount** | Begins at 100 percent off. With **No discount** the link only records who came by it |
| **Percent off** / **Pounds off** | The number | A percentage from 1 to 100, or an amount above nothing |
| **Tickets covered** | How many tickets of one registration it is for | 1 to 100. Begins at 1 |
| **Every paid ticket** or **Only these tickets** | Which kinds | At least one tick with the second |
| **How many times it can be used**, with **(optional)** when there is no discount | For a group | Required when there is a discount. Up to 10,000, and at most 20 for a link that makes tickets free |
| **Last day it works (optional)** | A day | Today or later. It works to the end of that day |

An event with no paid tickets has nothing to take money off, and the form says so.

An amount off comes off each registration once, and never takes more than the tickets it covers cost.

**Make the link** saves it and says **Link made and copied**. The link is ready to paste into a message. If the browser refuses the clipboard it says **Link made**, and the link can be copied from the list. If something is missing, the form lists it, such as **Say who it is for.** or **Give a percentage from 1 to 100.**, and pressing a line goes to that field. **Cancel** closes the form.

A link's discount cannot be changed once it is made. Turn it off and make another.

### Who has registered

| What you see | What it does | When it shows |
|---|---|---|
| **12 checked in** | How many have arrived. On an event of several days, one for each day | Once somebody has |
| **Scan tickets** | Opens [the scanner](#scan-tickets) | With the right to check in, on an event that is published or closed, once somebody has registered |
| **Export to Excel** | The same as in the menu above | Always. Greyed out while nobody has registered |
| **Name, email, phone or code** | Finds registrations as you type | Once somebody has registered |
| The status list | Narrows to one kind | The same |
| The payment method list | Narrows to one way of paying | When anybody pays |
| **Clear**, and **Showing 3 of 40** | Takes the search and both lists off | When something is narrowed |
| **Cards** or **Table** | How the list is shown | Once somebody has registered |

**The search** looks at the name, the names of the people attending, the email, the note and the phone number, and forgives small slips. A ticket code or a promo code must be typed exactly.

**The status list** has these choices, each with its number. A choice that nobody is in is left out. One that would show nobody together with the other list is greyed.

| Heading | Choices |
|---|---|
| | **All registrations** |
| Payment | **Not paid yet**, **Receipt to check**, **Paid**, **Free**, **Waived** |
| To do | **Payment to verify**, **Payment to look for**, **Refunds**, **Email not delivered**, **Same email twice** |
| Attendance | **Checked in**, **Cancelled** |

**The payment method list** has **Any payment method**, **Bank transfer**, the online link by its own name, **At reception** and **Not chosen yet**.

**Cards or Table** is remembered on the device. Until you choose, a screen at least 1280 pixels wide shows the table and a narrower one shows cards. The search, the lists and the order of the table are not remembered.

With nobody registered it says **Nobody yet.** With nobody matching it says **Nobody matches.**

### The table

Its columns are **Name** (the email beneath), **Tickets**, **Amount**, **Status**, **Payment method** and **Registered**.

- Press a heading to sort by it. Press again to turn it round. It begins with the newest first.
- The first press puts names from A, tickets and amounts from the most, and the status with what is not paid first and cancelled last. Where two are the same, the newer comes first.
- Somebody who came on more than one day says **Checked in · 2 days**.
- Each row has the first of its next steps as a button, **Details** and the three dots.
- **Details** opens the whole card under the row. **Hide** closes it.
- On a narrow screen the table scrolls sideways.

### A registration's card

| What you see | What it means |
|---|---|
| The name, how many tickets, and the sum or **Free** | Who registered and what it comes to |
| Their email and phone | |
| **Email delivered**, **Email sent**, **Emailed** | What became of the last email to them |
| **Email bounced**, **Email not sent** | It did not reach them. A line beneath says why |
| **Email delayed** | Their mail server has not taken it yet, and it is still being tried. Nothing to do |
| **Not paid yet**, **Receipt to check**, **Paid** or **Waived** | Where the payment stands |
| How they pay | By bank, by the online link's name, or at reception |
| **Code EARLYBIRD**, **Free with code …**, **Free by invitation** | The discount they used |
| **Verified payment** | Somebody has seen the money in the account |
| **Refund owed** or **Refunded** | Whether money is to go back |
| **Checked in 10:42 am** | They have arrived. One for each day on a longer event |
| **Walk-in** | Registered at the door by [Reception](/screens/reception) |
| **Invited:** and a name | The invite link they came by |
| **Same email as another** | Another live registration has the same address |
| **Cancelled**, with the card faded | The registration was called off |
| **Said they paid** | Cancelled after they said they had paid, with nothing found yet. A line beneath says **No refund is owed until the payment is found in the account.** |
| **Open the receipt**, and a reference | What they sent to show they paid |
| Lines such as "Received 14 Nov, 10:20 am by …" | Who marked it paid, verified it, refunded it or changed the email, and when |
| **For** and names | The people attending, when the names were given |
| A shaded box | The office's note |
| Buttons | The next step, see below |
| The day they registered, the code, and **Ticket** | **Ticket** opens their [ticket](/screens/ticket) in a new tab |

### The next step

Each card offers only what it is waiting for.

| The registration | The buttons |
|---|---|
| Has sent a receipt | **Verify payment** to somebody who may, then **Mark as paid**, then **Not received** |
| Has not paid, and has sent nothing | **Mark as paid** |
| Is marked paid but not verified | **Verify payment**, to somebody who may |
| Is paid, free or waived, and has not arrived | **Check in** |
| Is owed a refund | **Mark as refunded**, **Where to send it** |
| Was cancelled, or is at a cancelled event, after saying they had paid | **The payment did arrive** |
| Did not get their email | **Correct email address** |

### The menu on a registration

The three dots hold everything else. An item shows only to somebody who may do it, and only when it makes sense.

| Item | What it does |
|---|---|
| **Undo** | Puts back exactly the last thing you did to this registration. For ten minutes |
| **Where to send the refund** | Opens [the refund details](#refund-for-somebody) |
| **Mark as refunded** | Says the money has been sent back. Deletes the bank details they gave. **Undo** brings both back, for ten minutes |
| **Verify payment** | Says you have seen the money in the bank account or online |
| **Take back the verification** | It was verified by mistake |
| **Mark as paid** | The money has come. Their ticket is confirmed by email |
| **Apply a promo code** | For somebody who forgot to use one. Shows when the registration is not paid, has no discount, and the event has a code that can still be used |
| **Not received, ask again** | Nothing in the account matches. They are emailed. Asks first |
| **Waive the payment** | Lets it go. Their ticket is valid and the money is not counted as received. It is offered on a paid registration too |
| **Back to not paid** | It was marked paid or waived by mistake |
| **Check in** / **Undo check-in** | They have arrived, or it was pressed by mistake. On an event of several days, **Undo check-in** is for today's, and once the event is over for the last one. Greyed out while they owe: **Not until it is paid: mark it paid or waive it first** |
| **Remove promo code** | Takes the discount off again. Greyed out when they are checked in, have said they paid, or have a payment recorded |
| **The payment did arrive** | For a cancelled registration, or a cancelled event: the money was found, so a refund is now owed |
| **Put back** | Brings a cancelled registration back, if its tickets still fit. Not one that was refunded |
| **Change email address** / **Add an email address** | Opens [the address](#an-email-address). Also sends their email again |
| **Add a note** / **Edit the note** | Opens a box of up to 2,000 characters. **For whoever runs registrations; the attendee never sees it.** |
| **Cancel registration** | Calls it off. Asks first |

At a cancelled event the menu has only what is still useful: refunds, saying a payment arrived, the email address and the note.

### Undo

After most presses a line at the bottom of the screen says what was done, with **Undo** on it, for ten seconds. An email that goes with the press waits for those ten seconds. If you undo in time, the person never hears of it. If you close the page, or switch to another tab or app, the email goes at once. Moving to another page of the app does not send it early.

The line says what you did: **Marked as paid**, **Payment waived**, **Back to not paid**, **Payment verified**, **Verification taken back**, **Checked in**, **Check-in undone**, **Registration cancelled**, **Registration put back**, **Marked as refunded** or **Note saved**.

After that, **Undo** stays in the registration's own menu for ten minutes. Only the browser you pressed in offers it, and reloading the page takes it away. It takes back only the last change, only your own, and never over somebody else's.

### Cancel a registration

**Cancel …’s registration?** The box says **Their ticket goes back on sale. If they have paid, the refund is yours to arrange.** Press **Cancel it** or **Keep it**. No email goes to them. Tell them yourself.

### Not received

**Not received from …?** **Their registration goes back to not paid**, and an email says the payment could not be matched. It asks them to check, or to pay at reception. Press **Ask again** or **Keep it**. Their place is still held.

### Remove a promo code

**Remove the promo code from …’s registration?** The code has its use back. The box says what the price goes back to, and whether an email will ask them for it. Press **Remove it** or **Keep it**. If the code had taken nothing off, the price stays and nobody is told.

### Apply a promo code

Lists the codes on this event that can still be used, each with what it would take off and what would be left to pay. One that takes nothing off cannot be chosen, and says **Takes nothing off the tickets on this registration.** If only one is of use, it is chosen already. Press **Apply EARLYBIRD** (the button names the code) or **Cancel**. If the code brings the price to nothing, their ticket is valid at once.

### An email address

**…’s email address** shows what became of the last email to them, with the reason if it failed, and who last changed the address.

| What you see | What it does |
|---|---|
| **Email address** | The address, up to 254 characters |
| **Did you mean …?** | Offered for a common slip in the ending |
| **Save and send** | Saves the new address. Their email goes to it ten seconds later, so **Undo** can stop it |
| **Send it again** | The address was not changed: sends their email once more, at once, as the registration stands now |
| **Save** | On a cancelled registration. The address is kept and nothing is emailed |
| **Cancel** | Closes it |

### Receipt from somebody

A picture is shown over the page. A PDF has an **Open the PDF** button. It says the sum, the reference they gave and when it was sent. **Done** closes it. The address behind the picture works for ten minutes only.

### Refund for somebody

Says how much, how it was paid, and where to send it.

- **Paid at reception**: there is no account to send it back to, so their ticket page asks for their bank details. Until they send them it says **They have not sent their bank details yet.**
- **Paid by a link or by bank**: send it back the way it came. Somebody whose refund has not come after 5 to 7 working days can give another account on their ticket page, and that shows here.

When details have been sent it lists **Name**, **Sort code**, **Account**, **IBAN**, **Note**, **Reference** and **Sent**. **Any details they send are wiped when you mark it refunded.** The app sends no money itself. Make the payment first, then press **Mark as refunded**.

### Scan tickets

**Point the camera at the QR code on a ticket.** The camera starts at once.

- A ticket that is paid or free, for today, is checked in straight away and the phone buzzes.
- One that still owes says **Payment needed** and how much, and offers **Paid & check in**, to somebody who may take payments, for taking the money at the same time.
- One whose payment has been verified but not marked says **To mark as paid**. There is nothing to collect.
- One for another day says **For another day:** with the date. It is not checked in by itself. The button **Check in** is there if you want it, or **Check in all 3** for three tickets.
- The others say **Not a ticket for this event**, **Cancelled — not valid**, or that they are already checked in and when. One that came on an earlier day says **not yet today**.
- It says **Checking in…** until the check-in is saved, and **Not checked in** in red if it was not. **Check in** tries again.
- **Undo check-in** takes back a scan. **Next** goes on to the next ticket. **Done** closes the scanner.
- With no camera, use **Or type the code** and **Enter code**. If the camera was refused, the page says how to allow it. A browser with no camera to give says **This browser will not give the page a camera. Type the code below.**

[Reception](/screens/reception#scan) has the same scanner with more room around it, and is the better place on the day.

### Cancel the event

**Registration closes for good and the event leaves the church diary. Every order is kept. Everyone who registered is emailed, and their ticket says the event was cancelled.**

When people have paid, and the payment has been marked or seen in the account, the box also says how many orders that touches.

1. Write **A word to everyone (optional)**, up to 1,000 characters. It goes in the email.
2. Under **Type the event’s name to cancel it**, type the name. **Copy name** saves you the typing.
3. Press **Cancel the event**, or **Keep it on** to leave it.

It says **Event cancelled**, with how many refunds are owed. If any of the emails did not go, a message says how many, with **Send the emails again**. A cancelled event cannot be opened again.

### Delete the event

**For a test or a duplicate. The event, every registration on it and its link go for good, and cannot be brought back. Export to Excel first if you might need them.** Under **Type the event’s name to delete it**, type the name, then press **Delete for good**, or **Keep it**. Nobody is told.

The database refuses while any payment on the event is marked as paid, or said to be, and is not refunded. So an event people paid for stays, unless every payment is given back.

### Loading and failing

| What you see | When |
|---|---|
| Three grey bars | The page or its list is being fetched |
| **Event not found**, with **It may have been removed, the link may be wrong, or it may not be open to you.** | There is no such event, or you may not see it |
| A red strip with **Try again** | Something could not be fetched |
| A red line under the heading | A press was refused. It says why |

## How it works

### Where a payment can stand

```mermaid
stateDiagram-v2
  state "Nothing to pay" as free
  state "Not paid yet" as awaiting
  state "Receipt to check" as reported
  state "Paid" as received
  state "Waived" as waived
  [*] --> free: "The total is nothing"
  [*] --> awaiting: "There is something to pay"
  awaiting --> reported: "They say they have paid"
  reported --> received: "Mark as paid"
  reported --> awaiting: "Not received"
  awaiting --> received: "Mark as paid"
  awaiting --> waived: "Waive the payment"
  reported --> waived: "Waive the payment"
  received --> awaiting: "Back to not paid"
  waived --> awaiting: "Back to not paid"
  received --> waived: "Waive the payment"
  waived --> received: "Mark as paid"
  awaiting --> free: "A promo code covers it all"
  free --> awaiting: "That promo code is removed"
```

- A place is held from the moment somebody registers, paid or not. Nothing cancels an unpaid registration by itself.
- The ticket is valid once the payment is **Paid** or **Waived**, or when there was nothing to pay.
- Nobody can be checked in while they owe. The database refuses with **This registration is not paid yet. Take the payment, or mark it received, before checking them in.**
- Marking somebody as paid who never said how they would pay records it as paid at reception.

### Paid and verified are two things

**Mark as paid** is the office's word that the person has paid. **Verify payment** is a second person's word that the money was seen in the account. It is a right of its own, so a church can have one person take payments and another check them.

- Verifying does not make a ticket valid. The payment still has to be marked as paid.
- It does not have to be done before anything else.
- If the payment is put back to not paid, or waived, the verification goes too.

### When a refund is owed

```mermaid
flowchart TD
  A["A registration or the event is cancelled"] --> B{"Was the money confirmed?"}
  B -->|"Marked as paid"| C["Refund owed"]
  B -->|"They said so, and it is verified"| C
  B -->|"They said so, and nobody has found it"| D["Payment to look for"]
  B -->|"Not paid, free or waived"| E["Nothing is owed"]
  D -->|"The payment did arrive"| C
  C -->|"You send it, then Mark as refunded"| F["Refunded, and the bank details are deleted"]
```

Putting a cancelled registration back takes away the refund it was owed. One that has been refunded cannot be put back. Register them again instead.

### Coming on more than one day

A check-in is kept for each day, in the church's own time. On an event of several days the same ticket is scanned again each morning, and the page counts each day on its own.

### Putting a registration back

It comes back only if it still fits:

- There are enough tickets left. If not: **Not enough "…" left to put this registration back.**
- The invite link or promo code it used still has a use left. If not, the page says so and asks you to register them again.

### The Excel file

**Export to Excel** makes `registrations-<link>-<date>.xlsx`, and it downloads. Somebody who may email exports is asked what to do with the file first: see [Emailing a file](/data/exports#emailing-a-file). It always holds the whole event, however many have registered and whatever the list is narrowed to. A sheet with nothing on it is left out.

| Sheet | What is on it |
|---|---|
| Orders | One row for each registration, live and cancelled: who, what they paid and how, who marked and verified it, check-ins, refunds, notes, what became of their email, and how many times they corrected the address |
| Tickets | One row for each ticket |
| Summary, Money, Accounts, Money by day, Taken by, Income by ticket type | The sums, cut in different ways for the accounts |
| Outstanding, Refunds | What is still owed, each way |
| Event, Dates, Ticket types, Promo codes, Agenda | How the event was set up, with its picture and who made it |
| Check-ins, Invitations, Messages | Who came and when, the invite links and who made each, and every message people wrote |

The bank details people send for a refund are never in the file. The orders sheet says only when they were sent.

The button says **Exporting…** while it works. After that a line says **The spreadsheet is ready**, or the app asks what to do with it. If one part could not be read, the file is still made, and both the page and the Event sheet say which part is missing.

:::caution
The file holds people's names, emails and phone numbers. Once it is on a computer, the app can no longer remove them after the days the church has set.
:::

### When people's details are removed

Each night at 03:35 [UTC](/start/words#keeping-and-clearing) the database looks for events whose last date is further back than **Registration details are kept for**. That is 90 days out of the box. For each one it:

1. Deletes the messages people sent.
2. Changes each name to "Anonymised", and blanks the phone number, the attendee names, the note, the receipt and its reference, and what became of their email. The email address is changed to one that goes nowhere.
3. Blanks who the invite links were for, and turns them off.

The orders, their codes, the sums and the check-ins stay, so the event's totals are still right. The receipt files themselves are removed from the store the next time somebody with **Run registrations** or **Cancel & delete** opens [Registrations](/screens/registrations).

### Staying up to date

The page follows the database. A registration, a payment taken at the door or a scan on another phone shows here without a refresh.

## What it tells people

### The people who run events

These go to the bell and, for somebody who has turned it on, to their phone. They go to everybody who may edit events: out of the box the Owner and Admins.

| When | What it says | Where it opens |
|---|---|---|
| A ticket type has gone | The type's name, "has sold out for" and the event and, where people pick one, "on" and the date | This page. From a phone, [Registrations](/screens/registrations) |
| Somebody writes to the organisers | Their name, "asked for help with" and the event | The messages on this page. From a phone, Registrations |

The same ticket type is said once in a day at most. Several messages on one event make one unread line, not many. Nobody is notified of each new registration.

### The person who registered

By email, to the address on the registration.

| When | Subject | What it says |
|---|---|---|
| They register, and there is nothing to pay | "Your ticket: …" | When and where, the tickets, and a button to the ticket |
| They register, and there is something to pay | "Payment needed: …" | The same, and how to pay |
| **Mark as paid** | "Your ticket is confirmed: …" | The payment has been received, and here is the ticket |
| **Not received** | "About your payment for …" | No payment could be matched. Their place is still held |
| **Send it again**, a corrected address, or a promo code put on or taken off | As it now stands. "Your registration: …" while a receipt is being checked | Their ticket, or what is left to pay |
| **Cancel the event** | "Cancelled: …" | That it is off, your words, and what happens about a refund or that there is nothing to do. One email for each address, to live registrations and to cancelled ones still owed a refund |
| **The payment did arrive**, at a cancelled event | "Cancelled: …" | That their money will be refunded, and how |

These send **no** email: cancelling one registration, waiving a payment, verifying, checking in, marking as refunded, and changing the event's date or place.

The email service reports back whether each email arrived. That is where **Email delivered** and **Email bounced** come from. If the church has not set up sending (`RESEND_API_KEY` and `REGISTRATION_FROM`), no email goes, and the person has only the ticket on their screen.

More is on [Emails](/messages/emails) and [Notifications](/messages/notifications).

## What is kept, and for how long

| What | Table | How long |
|---|---|---|
| The event and how it is set up | `registration_events` and the tables on [the form's page](/screens/registration-editor#what-is-kept-and-for-how-long) | Until it is deleted |
| Each registration | `registration_orders` | Until the event is deleted. Personal details are blanked after 90 days, or what the setting says. Somebody still owed a refund keeps theirs until it is marked as sent |
| Each ticket | `registration_order_tickets` | The same |
| Each day's check-in | `registration_check_ins` | Until the event is deleted |
| Invite links | `registration_invites` | Until deleted, by hand or with the event. Who they were for is blanked with the rest |
| Messages | `registration_messages` | Deleted when personal details are blanked, or with the event. 500 are shown |
| Bank details for a refund | `registration_refund_details` | Until it is marked refunded, the registration is put back, or the event is deleted. After it is marked refunded or put back, a copy is kept for 10 minutes so that **Undo** can put it back |
| How a registration was before your last change | `registration_order_undos` | 10 minutes. Cleared every 5 minutes |
| Receipts people sent | The private file store `registration-proofs` | Until details are blanked or the event is deleted |
| Cards or Table | On your own device | Until you change it, or clear the browser |

A deleted event does not go to [Recently deleted](/data/recently-deleted). There is no way back. Export first if the accounts may need it.

The tables are described in [Registrations in the database](/database/registrations). The night jobs are on [Timed jobs](/database/timed-jobs).

## Settings that change this page

| Setting | Where | What it changes |
|---|---|---|
| The registrations rights | [Access & Privileges](/settings/access-and-privileges) | Which buttons each person has |
| **Registration details are kept for** | [Page by Page](/settings/page-by-page), under Registrations | When names and contact details are removed. A number of days, or for ever |
| Who works Reception, and its lock | [Reception](/settings/reception) | Who can check in and take payments with a door right |
| The church's payment links and bank accounts | [Giving](/settings/giving) | What people are offered when they pay |
| The church's time zone | [General](/settings/general) | Which day a check-in counts for |
| Which notifications you get | [Notifications](/settings/notifications) | Whether your phone rings for them |

## When something goes wrong

| Message or problem | Why | What to do |
|---|---|---|
| **Publish** is greyed out | The event has no date or no ticket type | Press **Edit** and add them |
| **Delete event** is greyed out | Somebody has paid, or says they have, and has not been refunded | Cancel the event, work through the refunds, then delete it |
| **A cancelled event cannot be reopened.** | Everybody has been told it is off | Make a new event with a new link |
| **There is nothing to undo on this registration.** | More than one change ago, or it was already undone | Use the menu to put it right |
| **That was somebody else's change. Only they can undo it; use the menu to put it right.** | Undo is only for your own last change | Use the menu |
| **That was too long ago to undo. Use the menu to put it right.** | More than ten minutes have passed | Use the menu |
| **That code takes nothing off the tickets on this registration.** | The code is for other kinds of ticket | Choose another code |
| An email was not sent | The address is wrong, or the sending service refused | Open **Change email address**, correct it, and press **Save and send** |
| **The camera was refused. Allow camera access for this site, or type the code below.** | The browser has been told no | Allow the camera in the browser's settings, or type the code |
| Somebody is in the list twice | They registered again | Press **registrations share an email**, and cancel the one that is not needed |
| **Could not open the receipt.** | The connection failed, or the file is gone | Close it and open it again |
| Another line beginning **Could not** | What was pressed did not get through, and the app has no better words for it. The next table has them all. An Admin sees the database's own words as well | Look at what the page shows now, then try again |

| While | The line |
|---|---|
| Publishing, closing or reopening | **Could not change that.** |
| Changing a registration's payment, refund or check-in, cancelling it or putting it back | **Could not change that registration.** |
| Putting a promo code on a registration, or taking it off | **The code could not be put on that registration.** or **The code could not be taken off that registration.** The page then reads the registration again |
| Writing a note, or correcting an email address | **Could not save the note.** or **Could not change the address.** |
| Pressing **Undo** | **Could not undo that.** |
| Marking a message as dealt with | **That could not be saved.** |
| Making an invite link | **The link could not be made. Try again.** |
| Turning an invite link off or on, or deleting it | **Could not change that link.** or **Could not delete that link.** |
| Reading the invite links | **The invite links could not be loaded.** |
| Making a QR code | **Could not make the QR code.** |
| Exporting | **Could not export the registrations.** |
| Cancelling or deleting the event | **Could not cancel the event.** or **Could not delete this event.** |

## Where it lives in the code

- `frontend/src/pages/RegistrationEventPage.tsx`
- `frontend/src/components/RegistrationClearing.tsx`
- `frontend/src/components/RegistrationBreakdown.tsx`
- `frontend/src/components/RegistrationMessages.tsx`
- `frontend/src/components/RegistrationInvites.tsx`
- `frontend/src/components/OrderFilterBar.tsx`
- `frontend/src/components/OrderTable.tsx`
- `frontend/src/components/OrderEmailDialog.tsx`
- `frontend/src/components/ApplyPromoDialog.tsx`
- `frontend/src/components/TicketScanner.tsx`
- `frontend/src/lib/registrations.ts`
- `frontend/src/lib/registrationRights.ts`
- `frontend/src/lib/registrationInvites.ts`
- `frontend/src/lib/registrationUndo.ts`
- `frontend/src/lib/registrationExport.ts`
- `frontend/src/lib/registrationBreakdown.ts`
- `frontend/src/lib/orderActions.ts`
- `frontend/src/lib/orderFilters.ts`
- `frontend/src/lib/emailDelivery.ts`
- `supabase/functions/registration-email/index.ts`
- `supabase/functions/registration-email-status/index.ts`
- `docs/registrations.md`
