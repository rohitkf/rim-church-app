---
title: Making or editing an event
description: The one form that holds everything about an event people register for, from its picture and dates to its tickets, codes and how to pay.
sidebar:
  order: 33
---

This is the form for one event that people can register for. Everything about the event is on a single page: its picture and title, its dates, its agenda, its tickets and promo codes, where it is, when registration opens and closes, and how people pay. A new event is made at `/registrations/new`, which **+ New event** on [Registrations](/screens/registrations) opens. An event that exists is changed at `/registrations/<id>/edit`, which **Edit** on [the event's page](/screens/registration-event) opens. The form has no place of its own in the menu.

Saving a new event makes a **draft**. Nobody outside the office can see a draft. Opening the event to people is a separate step, **Publish**, on the event's page.

## Who can open it

The right is **Make & edit events**, key `reg.edit`, a row in [Settings › Access & Privileges](/settings/access-and-privileges). **Run registrations (all of it)**, key `reg.manage`, gives it too.

| Who | Out of the box | Can the church change it |
|---|---|---|
| Owner | Yes | No, always yes |
| Admin | Yes | Yes |
| Overwatch | No | Yes |
| Pastor | No. They can look at events but not change them | Yes |
| Team Head | No | Yes |
| Assisting Head | No | Yes |
| Team Coordinator | No | Yes |
| Team Member | No | Yes |
| Church Member | No | Yes |
| Signed out | No. They are asked to sign in | No |

Somebody who may look at events but not make them, and types the address, sees the heading and this instead of the form: **Making and editing events is not one of your rights. Whoever runs the app can give it to you in Access & Privileges (“Make & edit events”).** with a **Back** link.

Somebody with none of the registrations rights cannot open any page under `/registrations`.

**The database enforces this.** A save by somebody without the right is refused there, whatever the screen shows.

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Key |
|---|---|---|---|---|---|---|---|---|---|---|
| Make a new event | Yes | Yes | No | No | No | No | No | No | No | `reg.edit` |
| Change an event | Yes | Yes | No | No | No | No | No | No | No | `reg.edit` |
| Add or change its picture | Yes | Yes | No | No | No | No | No | No | No | `reg.edit` |
| Change its dates, agenda, tickets and promo codes | Yes | Yes | No | No | No | No | No | No | No | `reg.edit` |
| Put it in the church diary | Yes | Yes | No | No | No | No | No | No | No | `reg.edit` |
| Change the link while it is a draft | Yes | Yes | No | No | No | No | No | No | No | `reg.edit` |
| Change the link after it is published | No | No | No | No | No | No | No | No | No | Nobody. The link is already out |

Publishing, closing, cancelling and deleting an event are done on [its own page](/screens/registration-event).

## What is on the page

The heading is **New event** or **Edit event**. Under it: **Everything on one page. Save keeps it as a draft until you publish it from the event's page.** Below that is one card for each part, in this order.

Fields that must be filled in are marked as required. The rest say **(optional)**.

### Picture

The picture is at the top of the event's public page. It is always shown in a wide shape (16 across by 9 down), cropped to fit.

| What you see | What it does | When it shows |
|---|---|---|
| A preview | How the picture will be cropped on the event's page | When there is a picture |
| **Choose a picture** / **Change picture** | Opens your files. PNG, JPEG or WebP, up to 2 MB. Says **Uploading…** while it works | Always |
| **Position the picture** | Opens the dialog below | When there is a picture |
| **Remove picture** | Takes it off the event. Nothing asks first, and the event keeps it until you save | When there is a picture |

A new picture starts with its middle in view. A file that is too large is refused with **That picture is over 2 MB. Choose a smaller one.** A failed upload says **Could not upload that picture.**

The picture is stored as soon as you choose it, before you save the event. One that is never used is tidied away later (see [What is kept](#what-is-kept-and-for-how-long)).

### Position the picture

A dialog that opens over the form. It says **The event’s page shows it 16:9, cropped to fit. Pick the part that must stay in view.**

| What you see | What it does |
|---|---|
| The whole picture with a dot on it | Drag the dot onto the part that must stay in view |
| **Left to right** and **Top to bottom** | Sliders from 0 to 100 that move the same dot. They can be used from the keyboard |
| **How it will show** | The crop, changing as you move the dot |
| **Back to the middle** | Puts the dot in the middle again |
| **Done** | Closes the dialog. The position is saved with the event |

### What it is

| Field | What to put | Rules |
|---|---|---|
| **Title** | The event's name | Required. Up to 200 characters |
| **Link** | The last part of the public address | Required. 3 to 80 characters: small letters, digits and dashes. The whole address is shown beneath as you type |
| **Description (optional)** | What it is, who it is for, what to bring | Plain text, any number of lines, up to 20,000 characters |

The link writes itself from the title until you type in it. After that the title no longer changes it. Capital letters become small, and spaces and other signs become dashes.

Once the event has been published, the link is greyed out and says **The link is out, in emails and on posters, so it cannot change now.** It stays that way when registration is closed. The database refuses a change too.

### Dates and times

First, how the dates work:

| Choice | What it means |
|---|---|
| **Covers all dates** | **One ticket admits to every date — a conference, a course.** |
| **Pick a date** | **People choose one date when they register, and each ticket type’s quantity is per date — the same evening run twice.** |

Then a tick, **Every date has the same start and end time**. It is off on a new event. With it on, one **Starts** and one **Ends (optional)** are asked for the whole event. With it off, each date has its own.

| Field on each date | Rules |
|---|---|
| **Date 1**, **Date 2** and so on | Required |
| **Starts** | Required. Shown on each date only when the times are not shared |
| **Ends (optional)** | Must be after the start |
| **Ends on another day (optional)** | For something that runs past midnight or over a weekend. Only when the times are not shared |
| **Label (optional)** | Up to 100 characters, such as "Day 1" or "Evening session" |

**+ Add a date** adds another. **Remove this date** takes one away, together with anything the agenda has on that day. It shows once there is more than one date.

:::note
Times are read in the clock of the device you are typing on. If you are abroad, check the times on the event's page after saving.
:::

### Agenda

**Optional. The running order of the day, shown on the event's page: one for the whole event, or one for each of its days.**

| Choice | When it is offered | What it means |
|---|---|---|
| **No agenda** | Always | Nothing about an agenda is shown to people |
| **Add an agenda** | The event has one date | One running order |
| **One agenda** | The event has more than one date | One running order for the whole event, shown once |
| **One per day** | The event has more than one date | A running order for each day. A day left empty shows nothing |

Changing the choice does not throw your items away:

- From one agenda to one for each day, everything goes onto the first day.
- Back to one agenda, the days are joined in order.
- With **No agenda**, the items wait out of sight. The page says **Nothing about an agenda will be shown. The 3 items written here are kept until you save — saving removes them.**
- If dates are removed until one is left, the agendas for each day become one.

With **One per day**, each day has a heading of its own, with its date and its label. An empty one says **Nothing for this day. It can stay that way.** A heading **Each day** shows above them only when some items belong to no day in particular.

| Field on each item | Rules |
|---|---|
| **Item 1** and so on, the title | Required. Up to 120 characters |
| **Starts (optional)** | Clearing it clears the end time too |
| **Ends (optional)** | Cannot be filled in until there is a start |
| **Detail (optional)** | Up to 300 characters, such as who is speaking or which room |

**↑ Up** and **↓ Down** move an item among the items of its own day. **Remove** takes it away. **+ Add an item** adds one at the end of that day. There can be 60 items in all. At that number the button stops working and the page says **An agenda holds 60 items at most.** The items are shown to people in the order they stand here, not sorted by time.

### Tickets

A new event starts with one ticket type, **General admission**, free and with no limit.

| Field | When it shows | Rules |
|---|---|---|
| **Name** | Always | Required. Up to 100 characters |
| **Quantity** | Always | Blank means no limit. A whole number, up to 100,000. For **Pick a date** it is the number for each date |
| **Free**, **Paid** or **Donation** | Always | What kind of ticket it is |
| **Price (£)** | **Paid** | Required, more than nothing, up to £10,000 |
| **At least (£, optional)** | **Donation** | The least somebody may give. Blank means any amount |
| **Description (optional)** | Always | Up to 1,000 characters, such as "Includes lunch" |

**+ Add a ticket type** adds another. **Remove this ticket type** shows when there is more than one.

### Promo codes

**Money off paid tickets. A code with no tickets ticked covers every paid ticket.** A code never takes money off a donation.

| Field | Rules |
|---|---|
| **Code** | Required. 2 to 30 letters, digits or dashes. Typed in capitals for you. Not twice on one event |
| **Percent off** or **Amount off** | Which kind of discount it is |
| **Percent off** or **Pounds off**, the number | Required. A percentage from 1 to 100, or an amount above nothing |
| **Uses (optional)** | How many registrations may use it. Blank means no limit |
| **Tickets covered (optional)** | From 1 to 100. The discount is then on that many tickets of each order, the dearest first, and any more are at full price. Blank means every ticket |
| **Applies to** | **Every paid ticket**, or **Only these tickets** with a tick beside each one. Shown when the event has a paid ticket |
| **Active** | On to begin with. Turned off, the code is refused, and registrations that already used it keep their discount |

A code of 100 percent with **Tickets covered** left blank shows a warning in orange: **With no number here, this code makes every ticket in an order free. Put 1 for one free ticket an order.**

With a number there, the page says what it means: **The discount is on one ticket of each order, the dearest first. Any more are at full price.**

**+ Add a promo code** adds one. **Remove this code** takes it away. With no paid ticket on the event, the page says **A code takes money off paid tickets only. Make a ticket type paid above, and you can choose which tickets this code is for.**

A code's uses are counted from the live registrations that carry it. When one of those is cancelled, its use is given back.

### Where

First, how people attend: **In person**, **Online** or **Both**.

For **In person** and **Both**:

| What you see | What it does |
|---|---|
| **Place (optional)** | The name of the venue, up to 200 characters |
| **Address (optional)** | Up to 500 characters. **Shown as typed, on the event’s page and the ticket.** |
| **Pin on the map** | Where directions and the page's map go. The pin and the address are separate, so the pin can be at the right door while the address stays as people know it |
| The search box, **Postcode, street or place** | Offers up to five places once you have typed four letters and paused for a moment. Choosing one drops the pin. With none it says **Nothing matches that yet — keep typing, or try the postcode.** |
| **Find** | Looks for what is in the box. With the box empty it looks for the place and address typed above. Pressing Enter in the box does the same. Says **Looking…** while it works |
| The map | Drag the pin, or tap the map, to put it exactly. It shows once there is a pin |
| **Pin at** and two numbers | The pin's position, latitude first |
| **Found:** and a name | What the map calls the place you chose |
| **Use as the address** | Copies the found place into the address box. Shows when the two differ |
| **Clear the pin** | Takes the pin away. The event's page then has no map |

The map and the search come from OpenStreetMap, a free public map. The words you search for go from your browser to that service.

For **Online** and **Both**:

| Field | Rules |
|---|---|
| **Link to join (optional until you have it)** | Must start with `https://`. Up to 500 characters |
| **Meeting ID, passcode, anything else (optional)** | Up to 1,000 characters |

These two are never on the public page, which says only that the event is online. They are shown only on the ticket of somebody who has registered. For an event that costs something, that is once the payment is confirmed.

:::caution
Saving an event as **Online** clears its place, address and pin. Saving it as **In person** clears the link to join. Use **Both** to keep them all.
:::

### Registration

| Field | Left blank | Rules |
|---|---|---|
| **Opens (optional)**, a day and a time | Opens when you publish | A day with no time means the start of that day, 00:00 |
| **Closes (optional)**, a day and a time | Closes when the event starts. For **Pick a date** that is when the last date starts | A day with no time means the end of that day, 23:59 |
| **Fewest tickets per order** | Required. Starts at 1 | 1 to 100 |
| **Most tickets per order** | Required. Starts at 10 | 1 to 100, and not fewer than the fewest |

A time needs its day. Fill in the day as well, or the time is not used.

### Paying

**Only needed when a ticket costs something. No payment passes through the app: people pay by a link or a bank transfer, with their order code as the reference, or at reception, and you mark it received.**

| What you see | What it does |
|---|---|
| **Offer the church’s own links and bank accounts from Settings › Giving** | On to begin with. People are offered what is set up in [Settings › Giving](/settings/giving) |
| **This event’s own payment links (optional)** | Each has **Button says** (up to 60 characters, and "Pay online" if left blank) and **Link** (required, starting `https://`). **+ Add a payment link**, **Remove**. Up to 10 |
| **This event’s own bank account (optional)** | Each has **Label**, **Account name**, **Bank (optional)**, **Sort code**, **Account number** and **IBAN (optional)**. **+ Add a bank account**, **Remove this account**. Up to 10 |
| **A note about paying (optional)** | Up to 2,000 characters, such as when to pay by |
| **People may choose to pay at reception** | On to begin with. Turned off, paying at the door is not offered |

### Church diary

One tick, off to begin with: **Put it in the church diary (Calendar) while it is published, one entry a date, with a Register link**. See [How the diary entry works](#how-the-diary-entry-works).

### Saving

| What you see | What it does |
|---|---|
| **Cancel** | Goes back without saving and without asking. A new event goes back to the list, an existing one to its page |
| **Save as draft** | On a new event. Saves it and opens its page, with **Event saved as a draft** |
| **Save changes** | On an existing event. Saves it and opens its page, with **Saved** |

Either button says **Saving…** while it works.

If something is missing, nothing is saved. A red box above the buttons lists everything to put right. The list shortens as you fix each one. It appears only once you have pressed save.

:::caution
What you type is kept only while the page is open. It is not remembered on the device, and leaving the page does not warn you. Save a draft early and come back to it.
:::

### Loading and failing

| What you see | When |
|---|---|
| Three grey bars | An existing event is being fetched |
| **No such event.** in a red strip, with **Try again** and **Dashboard** | The event was deleted, or the address is wrong |
| A red strip with other words | The event could not be fetched |

## How it works

### What happens when you press save

```mermaid
flowchart TD
  A["Press save"] --> B{"Anything missing or wrong?"}
  B -->|"Yes"| C["The list of what to put right. Nothing is saved"]
  B -->|"No"| D{"Removing a date or ticket type with registrations on it?"}
  D -->|"Yes"| E["Refused, and nothing is changed"]
  D -->|"No"| F
  F["The event is saved, with its dates, agenda, ticket types and promo codes"] --> H{"Is it published?"}
  H -->|"Yes"| I["Its diary entries are brought up to date"]
  H -->|"No"| J["Its page opens"]
  I --> J
```

The event and everything on it is saved in one go: all of it, or none. If the save fails, press the button again. It does not make a second event.

### What is checked

These are the messages the red box can show.

| Part | Message |
|---|---|
| Title | **Give the event a title.** |
| Description | **The description is too long: 20,000 letters at most.** |
| Link | **The link needs at least three letters or digits, joined by dashes.** |
| Joining online | **The link to join must start with https://.** |
| Dates | **Date 1 needs a day and a start time.** · **Date 1 has an end time that is not a time.** · **Date 1 ends before it starts.** · **Add at least one date.** |
| Agenda | **Agenda item 1 needs a title, or remove it.** · **Agenda item 1 has an end time and no start time.** · **Agenda item 1 ends when it starts.** · **Agenda item 1 is on a day that is no longer one of the dates.** · **An agenda holds 60 items at most.** |
| Tickets | **Ticket 1 needs a name.** · **Ticket 1 needs a price.** · **Ticket 1: the least to give is not a price.** · **Ticket 1: the quantity is not a number.** · **Ticket 1: the quantity is 100,000 at most.** · **Ticket 1: the price is £10,000 at most.** · **Ticket 1: the least to give is £10,000 at most.** · **Add at least one ticket type.** |
| Promo codes | **Promo code 1 needs 2 to 30 letters, digits or dashes.** · **Promo code EARLYBIRD is listed twice.** · **Promo code 1 needs a percentage from 1 to 100.** · **Promo code 1 needs an amount off.** · **Promo code 1: the number of uses is not a number.** · **Promo code 1: the number of uses is from 1 to 1,000,000, or blank for no limit.** · **Promo code 1: tickets covered is a number from 1 to 100, or blank for every ticket.** · **Promo code 1: tick the tickets it is for, or choose every paid ticket.** |
| Opening and closing | **Registration opens on a day that is not a date.** · **Registration closes on a day that is not a date.** · **Registration opens at a time with no day. Add the day, or clear the time.** · **Registration closes at a time with no day. Add the day, or clear the time.** · **Registration closes before it opens.** |
| Tickets per order | **The fewest tickets per order must be from 1 to 100.** · **The most tickets per order must be from 1 to 100.** · **The most tickets per order is fewer than the fewest.** |
| Payment links and accounts | **The payment link "Pay online" must start with https://** · **An event has 10 payment links at most.** · **An event has 10 bank accounts at most.** |

### Changing an event people have already registered for

An event can be edited after it is published. What is changed shows on the public page at once.

- **Prices.** A new price is for new registrations. An order already made keeps the total it was given.
- **Quantity.** Setting it at or below what has gone means no more are taken. Nobody already registered loses a place.
- **Removing a ticket type.** Not possible once any registration is on it, including a cancelled one. Set its quantity to what has been sold instead.
- **Removing a date.** With **Pick a date**, not possible once anybody has chosen it, even if they cancelled. With **Covers all dates** a registration is not tied to one date, so a date can be removed. Tell people yourself.
- **Promo codes.** Removing or turning off a code does not change the registrations that used it.
- **Nobody is told.** Saving a change sends no email. If the date or the place moves, tell people yourself. The ticket page shows the new date and place.

### How the diary entry works

With the tick on, the church diary, [Calendar](/screens/calendar), follows the event:

1. When the event is published, one diary entry is made for each date. It has the event's title, the first 1,000 characters of its description, its times, its place, and a link called "Register".
2. When a published event is saved, its entries are changed to match.
3. When registration is closed, the event is cancelled, or the tick is taken off, the entries are removed. Reopening the event puts them back.
4. Removing a date, or deleting the event, removes its entry.

The entry is for the whole church and not for any one team. The times are shown in the church's time zone, which is set in [Settings › General](/settings/general).

## What it tells people

Saving tells nobody. No email, notification or phone alert goes out when an event is made, published or changed. What does go out later is on [the event's page](/screens/registration-event#what-it-tells-people).

## What is kept, and for how long

| What is saved | Table | How long |
|---|---|---|
| The event itself | `registration_events` | Until it is deleted |
| Its dates | `registration_event_dates` | Until the date or the event is removed |
| Its agenda | `registration_event_agenda` | Until the item, its date or the event is removed |
| Its ticket types | `registration_ticket_types` | Until the type or the event is removed |
| Its promo codes | `registration_promo_codes` | Until the code or the event is removed |
| Its diary entries | `church_events` | While the event is published with the tick on |
| Its picture | The file store `registration-images`, which is public because the event's page is | Until the event is deleted. A picture that was replaced or never used is removed in the night, once it is more than 7 days old |

The tables are described in [Registrations in the database](/database/registrations) and [Calendar in the database](/database/calendar).

If two people have the form open, the last to save wins on whatever both changed. A date, agenda item, ticket type or promo code that one of them has taken out stays out when the other saves.

There is no undo for a saved change, and no history of what an event used to say.

## Settings that change this page

| Setting | Where | What it changes |
|---|---|---|
| **Make & edit events** and **Run registrations (all of it)** | [Access & Privileges](/settings/access-and-privileges) | Who can use the form |
| The church's payment links and bank accounts | [Giving](/settings/giving) | What is offered when the first tick under Paying is on |
| The church's time zone | [General](/settings/general) | The times on the diary entries |

## When something goes wrong

| Message or problem | Why | What to do |
|---|---|---|
| **Another event already uses that link. Change it.** | Every event's link is its own, and that one is taken. It may be a draft | Change the **Link** and save again. If it is a draft of the same event, open that one from the list |
| **“Early ticket” has registrations on it, so it cannot be removed. Set how many there are to what is sold instead.** | Somebody has registered with that ticket type, even if they cancelled | Put it back and set its **Quantity** to the number that have gone |
| A date **has registrations on it, so it cannot be removed.** | The same, for a date people chose | Leave the date in. Set the quantities so no more are taken |
| **A date or ticket type that has registrations on it — cancelled ones too — cannot be removed. Set its quantity to what has been sold instead, so no more are taken.** | Somebody registered while you were editing | Open the form again. Keep the date or ticket type, and set its quantity |
| **Somebody else has taken out one of the days you gave something to in the agenda. Open the event again to see its days as they are now.** | A new agenda item is on a day that has been removed since you opened the form | Open the event again and put the item on a day that is there |
| **Somebody else has changed this event since you opened it, and this would leave it with no date or no ticket. Open it again to see it as it is now.** | You each took out what the other kept | Open the event again and choose what stays |
| **Could not save this event.** | The database or the connection refused | Try again. If it still fails, note what you changed last and tell whoever looks after the app |
| **Nothing on the map matches that. Try the postcode or a nearby street, then drag the pin to the spot.** | The map service does not know that address | Search for the postcode alone, then move the pin |
| **Could not reach the map service just now.** | The map service or the connection is down | The event can be saved without a pin and one added later |
| A discount code does nothing | It is not **Active**, it has run out of uses, or it is for other tickets | Check those three on the code |
| People say the link does not work | The event is still a draft | Open its page and press **Publish** |

## Where it lives in the code

- `frontend/src/pages/RegistrationEditorPage.tsx`
- `frontend/src/lib/registrations.ts`
- `frontend/src/lib/registrationRights.ts`
- `frontend/src/components/FocalPointPicker.tsx`
- `frontend/src/components/PlaceMap.tsx`
- `frontend/src/lib/geocode.ts`
- `docs/registrations.md`
