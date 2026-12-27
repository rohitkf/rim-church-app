---
title: The registration form
description: The public page of an event, where anybody with the link reads about it and registers for tickets without an account.
sidebar:
  order: 35
---

This is an event's public page. Anybody with the link can read about the event, choose tickets and register. No account and no sign-in are needed. The address is `/register/` followed by the event's own short name, for example `/register/summer-conference`. An invitation link is the same address with `?invite=` and a token of 12 letters and digits after it.

The page is made from what the office puts in [the event's editor](/screens/registration-editor). Registering makes a registration in the list on [the event's own page](/screens/registration-event), and gives the person [a ticket page](/screens/ticket). The office reaches all events from [Registrations](/screens/registrations).

## Who can open it

| Person | Out of the box | How it is decided |
|---|---|---|
| Signed out | Yes | Anybody with the link |
| Owner, Admin, Overwatch, Pastor, Team Head, Assisting Head, Team Coordinator, Team Member, Church Member | Yes | Anybody with the link |

- No right is needed, and there is no cell in the grid that closes this page. What opens and closes it is the event itself: draft, published, closed or cancelled.
- A **draft** is the exception. It opens only for somebody signed in who works in the office side of registrations. That means at least one of `reg.view`, `reg.edit`, `reg.approve`, `reg.refund`, `reg.cancel`, `reg.verify`, `reg.email` or `reg.manage`. Out of the box that is the Owner, an Admin and a Pastor (a Pastor holds `reg.view` and `reg.verify`). Everybody else sees **No such event**.
- The database decides this, not only the page. A draft's details are never sent to anybody else.

## Who can do what

| Action | Signed out | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Decided by |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Read a published, closed or cancelled event | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Having the link |
| Register, when registration is open | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Having the link |
| Use a promo code or an invitation | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | The code or link itself |
| Ask for a lost ticket again | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | It goes to the address that registered |
| Message the organisers | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Having the link |
| Look at a draft | No | Yes | Yes | No | Yes | No | No | No | No | No | Any office right, such as `reg.view` |
| See the team's bar at the top | No | Yes | Yes | No | Yes | No | No | No | No | No | Being able to open [Registrations](/screens/registrations) |

The last two rows say what is true out of the box. Every one of the other kinds of person can be given an office right in [Settings › Access & Privileges](/settings/access-and-privileges).

Registering while signed in is the same as registering signed out. The registration belongs to the name and email typed in the form, not to the account.

## What is on the page

The page has the church's logo and name at the top and the name again at the foot. It has none of the app's own menus. The browser tab shows the event's title and the church's name.

### The team's bar

Shown only to somebody signed in who can open Registrations.

| What you see | What it does | When |
|---|---|---|
| **← Back to registrations** | Opens this event in Registrations. On **No such event** it opens the list of events | They can open Registrations |
| **Reception** | Opens [Reception](/screens/reception) at this event | They can open Reception too |
| **Only the team sees this bar.** | | With the buttons |

The bar follows [Preview as](/access/previews): a preview of somebody who cannot open Registrations does not show it. It is also shown above **No such event**, so the team is not left on a dead page.

### About the event

From top to bottom:

| What you see | What it does | When |
|---|---|---|
| The event's picture | A wide picture, cropped round the point the office chose | The event has a picture |
| **Draft — only you can see this** (orange) | | The event is a draft |
| **Sold out** (red) | | Every kind of ticket has a limit, and none are left |
| **12 tickets left** (green) | All kinds added together. Where people pick one date, it is for the date chosen | Every kind of ticket has a limit, some are left, and the event is not closed, cancelled or past its closing time |
| The title | | Always |
| **Registration closes in**, with days, hours, minutes and seconds | Counts down each second. Blue. In the last 24 hours it is orange and leaves the days out. At zero it says **Registration has closed.** | Registration is open and not sold out |
| **When** | Every date with its times, and its label if it has one | Always |
| **Online** | **In the hall, or join online.** or **This event is online.**, then **The link to join is on your ticket once you register.** | The event can be joined online |
| **Where** | The place's name and address | It is not online only, and a place was given |
| A map with a pin | A picture to look at: it cannot be moved | The office set the pin |
| **Open directions ↗** | Opens Apple Maps on an iPhone and Google Maps on anything else, in a new tab. It uses the pin, or the address if there is no pin | There is a pin, a name or an address |
| **About** | The description. Web addresses in it can be pressed | There is a description |
| **Agenda** | What happens and when. A heading for each day, and **Each day** for things that are on every day | The event has an agenda |

Dates and times under **When** are shown by the clock of the phone or computer being used. Times in the agenda are the venue's own clock, just as the office typed them.

### Instead of the form

When registration is not open, one sentence stands where the form would be.

| What it says | When |
|---|---|
| **Registration opens** and the date and time | The office set an opening time that has not come |
| **Registration has closed.** | The office closed the event |
| **Registration has closed.** | The closing time has passed, and the event has not started |
| **Registration closed when the event started.** | The event has started |
| **This event has been cancelled.** and the office's note, if there is one | The event was cancelled |

A draft does show the form, so the office can see it, but the button cannot be pressed. Under the order it says **A draft takes no registrations. Publish it first.**

### Your invitation

Shown at the top of the form when the link carries an invitation.

| What you see | What it means |
|---|---|
| **Checking your invitation…** | The page is asking. The Register button waits for the answer |
| **You’re invited** (green) | The invitation works. Below is what it gives, for example 1 free ticket, 50% off up to 2 tickets, or an amount off, with **taken off for you below. There is no code to type.** An invitation with no money off says **Register below as usual.** |
| **This invitation is for one person: register with the email address it was sent to. Your ticket is emailed there.** | A personal invitation. **Register without it** beside it sets the invitation aside and goes on at the usual price |
| **This invitation has already been used.** (orange) | Its uses are gone. It tells anybody who used it to press **Get your ticket again** at the foot of the page |
| **This invitation is no longer open.** (orange) | The office switched it off, or its last day has passed. It says to ask whoever sent it for a new link |
| **This invitation link isn’t one we know.** (orange) | It may have been cut short when it was copied. It says to ask whoever sent it for a new link |
| **Your invitation could not be checked.** (orange) | No answer came. **Check it again** asks once more. Registering now would be at the usual price |

In every orange case the person can still register at the usual price.

### Choosing tickets

The form is headed **Register**. At its top is **Anything marked \* has to be filled in.** The cards below stand under **Tickets**.

| What you see | What it does | When |
|---|---|---|
| **Which date** | One round button for each date. The first date that has not started is already chosen. Dates that have started are grey, with **· started** | The event asks people to pick one date |
| A card for each kind of ticket | Its name, its price, how many are left, and its description | Always |
| **Free**, a price, or **Donation · at least £5.00** | The price of one | Always |
| **12 left**, or **Sold out** in red | What is left of that kind | That kind has a limit |
| **−** and **+** | Take one away, add one. **−** stops at none. **+** stops when that kind has run out, or when the order holds as many as the event allows | Always |
| **How much for** and the ticket's name, **each** | What the person wants to give for each one. The grey example is the least allowed, or 10.00 | A donation ticket was chosen |
| **Who are they for? (optional)** | One box for a name for each ticket, up to 120 letters each | Two or more of one kind were chosen |
| **At least 2 and at most 6 tickets per order.** or **Up to 6 tickets per order.** | The event's own limits | The least is more than 1, or the most is under 10 |

### Your details

| Field | Kind | Needed | Limit | Words beside it |
|---|---|---|---|---|
| **Your name** | Text | Yes | 120 letters | |
| **Email** | Email address | Yes | 254 letters | **Your ticket is sent here.** With a personal invitation: **The address your invitation was sent to. Your ticket is sent here.** |
| **Confirm email** | Email address | Yes | 254 letters | **Type it again, so a slip in either shows.** When the two agree: **The same as the one above.** in green |
| **Phone** | A country and a number | Yes | A real number for that country | **We’ll save it as** and the full number |
| **Promo code (optional)** | Text, turned into capitals | No | 30 letters | The answer appears beside **Apply** |

About **Confirm email**: capital letters and spaces at the ends do not count as a difference. If the two are different, the page says so as soon as the person leaves the second box. Pasting is allowed.

About **Phone**: the country starts at the United Kingdom. The United Kingdom, India, Ireland and the United States are at the top of the list, then every country. Typing a number that starts with `+` changes the country by itself. When the number is wrong it says **Use digits only — spaces and dashes are fine.**, **That looks too short.**, **That looks too long.**, or that it is not one from that country, for example **That doesn’t look like a United Kingdom number.**

About **Promo code**: the box is shown only when the event has a ticket that is not free, and there is no working invitation. **Apply** checks the code. The answer is one of these:

| Answer | Colour |
|---|---|
| For example **10% off**, **£5.00 off** or **10% off the tickets it covers** | Green |
| The same with **, on one ticket of your order** or **, on up to 3 tickets of your order** | Green |
| **That code isn’t valid.** Wrong, switched off or used up: it does not say which | Red |
| **Could not check that code.** | Red |

Changing the letters in the box takes the code off again until **Apply** is pressed.

### Your order

A box that adds up as tickets are chosen.

| What you see | When |
|---|---|
| **No tickets chosen yet**, and a dash for the price | Nothing chosen |
| The number of tickets, and their price or **Free** | Something chosen |
| **Promo code** or **Invitation**, with the money off, in green | There is money off |
| **Total** | Always |
| **Registering holds your place. It is not a ticket until it is paid: the next page shows how to pay, or you can pay at reception.** | There is something to pay. The part about reception is there only if the event allows it |
| Three steps, **Register**, **Pay** and **Ticket**, with **Step 1 of 3: register. Next you pay £10.00, and then it is your ticket.** | There is something to pay |

### The Register button

The button says **Register**, or **Register, then pay £10.00**. While it is sending it says **Registering…**.

It is never grey because something was left out. When it is pressed with something wrong, three things happen. The page goes to the first thing that is wrong and puts the cursor there. Each wrong field gets a red ring and a reason. A red box by the button lists everything, and each line can be pressed to go to its field. The box is headed **One thing to put right before you can register** or **3 things to put right before you can register**.

| What it says | Why |
|---|---|
| **Choose a date.** | No date is chosen |
| **Choose at least one ticket.** | No ticket is chosen |
| **Choose at least 2 tickets: an order here takes no fewer.** | Under the event's least |
| **Choose no more than 6 tickets: an order here takes no more.** | Over the event's most |
| **Say how much for** and the ticket's name | A donation with no amount |
| **The least for** the ticket's name **is £5.00.** | A donation under its least |
| **Enter your name.** | |
| **Enter your email address.** | |
| **That email address doesn’t look right. It should be like name@example.com.** | |
| **Enter your email address a second time.** | |
| **The two email addresses are different. They have to be the same.** | |
| **Enter your phone number.** or **That phone number doesn’t look right.** | |

The button is grey only while it is sending, while an invitation is being checked, when the event is sold out, and on a draft.

### Is this your email address?

This box opens when everything on the form is right. Nothing has been sent yet.

| What you see | What it does |
|---|---|
| The address, in large letters | |
| **Your ticket is sent here, and nowhere else. Check each letter: one slip and it never arrives.** | |
| **Did you mean** and another address, with **Yes, use that one** | Shown when the end of the address looks like a slip in a well-known one. Pressing it puts the better spelling in both boxes, and the count starts again |
| **Check the address… 5** | Counts down for 5 seconds and cannot be pressed |
| **Yes, it’s right — Register**, or the same with **Register, then pay £10.00** | The same button after the count. This is what registers. While it sends it says **Registering…**, and both buttons are grey |
| **No, change it** | Goes back to the form with the cursor in **Email**. Pressing Escape or outside the box does the same |

If the database refuses, the box closes and the reason is in red above the button. See [When something goes wrong](#when-something-goes-wrong).

### After registering

**Usually** the page turns into [the ticket page](/screens/ticket) at once. The email is asked for in the background and nobody waits for it. The browser's Back button does not return to the filled-in form.

**With a personal invitation** the ticket is not shown here. It goes only to the address the invitation was kept for. The form is replaced by a green box:

- **You’re registered**
- **Your ticket is being sent to** the address while the email is being sent, then **Your ticket is on its way to** the address. It says to open that email. If there is something to pay, it says that page shows how to pay, and is the ticket once it is paid.
- **This invitation is for one person, so the ticket goes to their email address rather than onto this screen. It can take a minute; if it is not there, look in your spam folder, or use “Get your ticket again” below.**
- If it fails: **the email could not be sent just now. In about ten minutes, use “Get your ticket again” below with that address; the church office can send it too.**

### Get your ticket again

At the foot, whatever state the event is in: **Already registered and lost your ticket? Get your ticket again**. Pressing it opens a small form.

| What you see | What it does |
|---|---|
| **The email address you registered with. Your ticket link goes there and nowhere else.** | |
| **Email** | Needed. Up to 254 letters. A wrong one says **That email address doesn’t look right. It should be like name@example.com.** |
| **Send my ticket** | Sends one email with every live registration that address holds for this event. It is grey until something is typed, and says **Sending…** while it works |

The answer is always the same, whether or not that address has a registration: **If that address has a registration for this event, its ticket link is on its way. Check your inbox and junk folder.** That way nobody can find out who is coming. Two other answers are about the email service itself: **Tickets cannot be emailed just now. Ask the church for your ticket link.** and **Could not send just now. Try again in a few minutes.**

### Message the organisers

**Need help? Message the organisers** is at the very foot, also on a closed or cancelled event. It opens a box that says which event it is about, and **They answer by email.**

| Field | Needed | Limit | When it is wrong |
|---|---|---|---|
| **Your name** | Yes | 120 letters | **Your name is missing.** |
| **Your email** | Yes | 254 letters | **Your email address is missing — it is how they answer you.** or **That email address doesn’t look right. It should be like name@example.com.** |
| **Your message** | Yes | 2,000 letters. The count is shown for the last 200 | **Your message is empty.** or **Your message is too long: 2,000 characters at most.** |

**Send message** sends it, saying **Sending…** while it works, and **Cancel** closes the box. If something is wrong, the reasons are listed under **Not sent yet:**. Afterwards the page says **Your message has been sent. They will answer by email.**

The church can refuse with one of these:

- **This event is no longer taking messages.**
- **Several messages have just been sent. Please wait a few minutes before sending another.** One address can send 3 messages about an event in 10 minutes, and an event takes 200 messages in a day.
- **That could not be sent. Please try again.**

### Loading, failing and remembering

- While it loads the page says **Loading…**.
- If there is no such event, or it could not be read, it says **No such event** and **This link doesn’t lead to an event. Check it with whoever sent it.**
- What was typed is not kept. Closing or reloading the page empties the form.
- Escape, or pressing outside a box, closes it.

## How it works

```mermaid
flowchart TD
  A["Open the link"] --> B{"Is registration open?"}
  B -->|"No"| C["Read about it, and why it is closed"]
  B -->|"Yes"| D["Choose tickets and fill in details"]
  D --> E{"Anything wrong?"}
  E -->|"Yes"| D
  E -->|"No"| F["Is this your email address?"]
  F -->|"No, change it"| D
  F -->|"Yes"| G["The database checks everything again"]
  G -->|"Refused"| D
  G -->|"Taken"| H{"Personal invitation?"}
  H -->|"Yes"| I["The ticket goes only to that address by email"]
  H -->|"No"| J["The ticket page opens, and an email follows"]
```

### When registration is open

Registration is open when all of these are true:

1. The event is published.
2. Its opening time has come, or it has none.
3. Its closing time has not come. If the office set no closing time, it closes when the event starts. For an event where people pick one date, it closes when the last date starts, and each date stops being offered when it starts.

### How places are counted

- A place is taken the moment somebody registers, paid or not. It is given back when the registration is cancelled.
- A registration that is never paid keeps its place until somebody cancels it. Nothing cancels it by itself.
- Where people pick one date, a limit is for each date. Otherwise it is for the whole event.
- A kind of ticket with no limit never sells out, and no number is shown.
- If two people press the button for the last ticket at the same moment, one gets it. The other is told how many are left.

### How money off is worked out

- An invitation and a promo code are never used together. An invitation takes the place of a code.
- Money off applies only to tickets with a fixed price. It never applies to donation tickets.
- A code or invitation can be for some kinds of ticket only, and can cover a set number of tickets. It then comes off the dearest ones it covers.
- A percentage is worked out to the nearest penny. Nothing goes below nothing to pay.
- A code's uses are the live registrations that carry it. When one is cancelled, that use is given back. Invitations work the same way.
- If money off brings the total to nothing, the person has a ticket at once.

### What the database checks again

The page's sums are never trusted. When **Register** is pressed the database checks everything itself: that the event is open, the date, how many are left, the prices, the code or invitation, the least and the most in an order, and the details. It works out the total from its own prices. One donation ticket can be at most £10,000. One address can hold at most 5 live registrations for one event.

Each registration gets a code of 12 letters and digits. It leaves out letters and digits that look alike. That code is the ticket's address and the payment reference.

If the answer is lost on a bad connection and the person presses again, they are registered once and not twice. The app remembers an unanswered press for 10 minutes in that browser tab, and the database remembers it for at least an hour.

### What a pasted link shows

When the link is pasted into WhatsApp, Facebook, Telegram, Slack, Discord, LinkedIn, iMessage and the like, they draw a small card. Search engines such as Google and Bing are given the same short version. The card has:

- the event's title, with **Cancelled:** in front if it is off
- the first 180 letters or so of the description, or **Register for** and the title
- the event's picture, or the app's icon if it has none

People who open the link never see that version. If the event cannot be read within 3 seconds, or there is no such event, the card has only the church's name, **Registration** and the icon. A changed title or picture shows on newly pasted links within about 5 to 15 minutes. A card already in a chat may stay as it was.

## What it tells people

| What | To whom | When | Words |
|---|---|---|---|
| Email with the ticket | The address on the form | Straight after registering, when there is nothing to pay | Subject **Your ticket:** and the event |
| Email about paying | The address on the form | Straight after registering, when there is something to pay | Subject **Payment needed:** and the event. It says they are registered but do not have a ticket yet, how much to pay, and that their place is held |
| Email with tickets again | The address typed in **Get your ticket again**, if it holds any | When asked for | **Your ticket:**, **Your tickets for**, **Payment needed:**, **Your registration:** or **Your registrations for** and the event. Once the event is cancelled it is **Cancelled:** |
| Notice in the bell, and phone push | Everybody who can edit events (`reg.edit` or `reg.manage`): the Owner and Admins out of the box | The last ticket of a kind goes | `"Adult" has sold out for Summer Conference.` with the day added where people pick a date. The same words at most once a day |
| Notice in the bell, and phone push | The same people | Somebody messages the organisers | A name, then **asked for help with** and the event. If they still have an unread one for that event, no second one is sent |

- The office is not told about each registration. It sees them on the event's page.
- An email to the same address with nothing new in it is not sent twice within 10 minutes.
- Times in emails are in the church's own time zone, from [Settings › General](/settings/general).
- The full wording is on [Emails](/messages/emails). How pushes reach phones is on [Phone push](/messages/phone-push).

## What is kept, and for how long

| What | Where | How long |
|---|---|---|
| The registration: name, email, phone, tickets, sums | `registration_orders` and `registration_order_tickets` | The personal details are blanked 90 days after the event's last date. The code, tickets and sums stay until the event is deleted |
| Names typed for each ticket | `registration_order_tickets` | Blanked at the same time |
| Messages to the organisers | `registration_messages` | Deleted at the same time, or with the event |
| Who an invitation was for | `registration_invites` | Blanked at the same time, and the invitation is switched off |

The 90 days is a setting, and it counts from the end of the last date. The blanking is done by a job that runs each night, listed on [Timed jobs](/database/timed-jobs). The tables are described on [Registrations in the database](/database/registrations), and all the church's times are on [How long things are kept](/data/how-long-things-are-kept). The office can take the list out as a file first: see [Exports](/data/exports).

## Settings that change this page

Almost everything is set on the event itself, in [the editor](/screens/registration-editor).

| Setting | Where | What it does here |
|---|---|---|
| Title, picture, description, place, pin, dates, agenda | The event | What the page shows |
| **Opens (optional)** and **Closes (optional)** | The event | When the form is there |
| Published, closed, cancelled | The event | The same |
| **How the dates work**: **Covers all dates** or **Pick a date** | The event | Whether **Which date** is asked |
| **How people attend**: **In person**, **Online** or **Both** | The event | **Online** and **Where** |
| Each ticket's name, kind (**Free**, **Paid** or **Donation**), **Quantity**, **Price (£)** or **At least (£, optional)**, and description | The event | The cards |
| **Fewest tickets per order** and **Most tickets per order** | The event | How far **+** goes, and what is refused |
| **People may choose to pay at reception** | The event | The words about reception |
| Promo codes and invitation links | The event | The money off |
| The church's logo | [Settings › App Logo](/settings/app-logo) | The mark at the top |
| Time zone | [Settings › General](/settings/general) | The times in emails |
| **Registration details are kept for** | [Settings › Page by Page](/settings/page-by-page), under Registrations | When personal details are blanked. It starts at 90 days and can be for ever |

## When something goes wrong

| What happens | What the person sees |
|---|---|
| The last tickets went while they were typing | How many are left, for example `Only 3 of "Adult" left.` They can change the number and try again |
| Registration closed meanwhile, or its opening time was moved | **Registration has closed.**, **Registration is not open for this event.** or **Registration has not opened yet.** |
| The date they chose has started | **Please choose a date that has not started yet.** |
| A kind of ticket was taken away by the office | **One of those tickets is no longer offered.** |
| The code was used up or switched off | **That promo code is not valid.** |
| The invitation was used or switched off | **This invitation has already been used. You can still register without it.** or **This invitation is no longer valid. You can still register without it.** The page also asks about the invitation again, so the price shown is right |
| A personal invitation with another address | **This invitation was sent to a different email address. Use that address, or register without the invitation.** |
| 5 live registrations already under the address | **There are already several registrations under this email address. Please contact the church.** |
| The server gives no answer | **Could not reach the server. Check your connection and try again.** or **The server took too long to respond. Check your connection and try again.** Pressing again is safe |
| Anything else | **Could not register. Try again.** |
| The email never arrives | The ticket page watches for that and offers to put the address right. See [The ticket page](/screens/ticket) |
| The app is being updated and the database is behind it | The page [The app is being updated](/screens/closed-blocked-updating) is shown instead, here as everywhere |

## Where it lives in the code

- `frontend/src/pages/RegisterPage.tsx`
- `frontend/src/components/PublicShell.tsx`
- `frontend/src/components/StaffBackBar.tsx`
- `frontend/src/components/ConfirmEmailDialog.tsx`
- `frontend/src/components/ContactOrganisers.tsx`
- `frontend/src/components/EventAgenda.tsx`
- `frontend/src/components/PhoneField.tsx`
- `frontend/src/components/Countdown.tsx`
- `frontend/src/components/PlaceMap.tsx`
- `frontend/src/lib/registrations.ts`
- `frontend/src/lib/registrationInvites.ts`
- `frontend/src/lib/registrationSteps.ts`
- `frontend/src/lib/saveOnce.ts`
- `frontend/api/register-preview.js`
- `frontend/api/_linkPreview.js`
- `frontend/vercel.json`
- `supabase/functions/registration-email/index.ts`
- Database functions: `registration_public_event`, `registration_register`, `registration_promo_check`, `registration_invite_check`, `registration_contact`, `registration_sold_out_notify`
- Tests: `frontend/src/pages/RegisterPage.test.tsx`
