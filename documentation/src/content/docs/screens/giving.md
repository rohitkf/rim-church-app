---
title: Giving
description: The page that shows people how to give to the church, and where each person looks after their own giving reference, Gift Aid and gifts.
sidebar:
  order: 45
---

Giving starts with each person's own payment reference, to use whenever they send a tithe or an offering. Then it shows every way to give to the church: links that open a card or giving provider, a QR picture, and bank details with a copy button on each number. Below that, each person looks after the rest of their own side of giving: a Gift Aid declaration, telling the church about a gift, and a statement of what they have given. No money passes through the app. The address is `/giving`. In the menu it is **Giving**, under **Giving & Finance**.

People who keep the church's giving records see a second tab at the top, **Giving Records**. That page has [its own description](/screens/giving-records).

## Who can open it

One right decides: `page.giving`, the page's own row in [Settings › Access & Privileges](/settings/access-and-privileges).

| Person | Out of the box | Why |
|---|---|---|
| Owner | Yes | Always |
| Admin | Yes | Its cell starts at Yes |
| Overwatch | Yes | The Church Member's Yes covers everybody signed in, and [Settings › Overwatch](/settings/overwatch) also leaves the page open to them |
| Pastor | Yes | The Church Member's Yes covers everybody signed in |
| Team Head | Yes | Its cell starts at Yes |
| Assisting Head | Yes | Its cell starts at Yes |
| Team Coordinator | Yes | As the Team Member they are |
| Team Member | Yes | Its cell starts at Yes |
| Church Member | Yes | Its cell starts at Yes |
| Signed out | No | They are asked to sign in |

- The church can change this. The choices are everyone signed in, anyone on a team, Team Heads and Admins, Admins only, or the Owner only. The page can also be given to one team or one person by name.
- The database enforces it. The links, the bank details and the QR picture are only handed to somebody the page is open to.
- Somebody the page is closed to does not see it in the menu, and is taken to the [Dashboard](/screens/dashboard) if they type the address.

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| See the links, the QR picture and the bank details | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | `page.giving` |
| Get a giving reference | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | `page.giving` |
| Make, confirm, change or cancel a Gift Aid declaration | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | `page.giving` |
| Tell the church about a gift, or withdraw what was said | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | `page.giving` |
| See what was given, and download a statement | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | `page.giving` |
| Change the links, QR picture, bank details and welcome line | Yes | Yes | No | No | No | No | No | No | No | `give.edit` |
| See everybody's gifts and declarations | Yes | Yes | No | Yes | No | No | No | No | No | `giving.records` |

"Own only" means a person's own record and nobody else's. The database decides whose record it is from who is signed in, so there is no way on this page to act for another person. Somebody with `giving.records` does that on [Giving Records](/screens/giving-records).

`give.edit` and `giving.records` can each be given to any role, any team or one person, for example a treasurer.

## What is on the page

### The top

| What you see | What it does | When it shows |
|---|---|---|
| Tabs **Giving** and **Giving Records** | Moves between the two pages | Only for somebody who may open both |
| **Giving** | The page's name, or the name the church gave it in [Settings › Menu](/settings/menu) | Always |
| A line under the name | The church's welcome line. If none is written: "Thank you for giving. Choose whichever way suits you — every one reaches the church directly." | Always |

### Your giving reference

The first thing on the page, above every way to give. A giving reference is a short code that belongs to one person. When it is on a bank transfer, the church knows whose gift it is.

| State | Title | What you see |
|---|---|---|
| No reference yet | **Get your reference before you give** | What it is for, and the button **Get my giving reference** |
| Has a reference | **Use this reference for your tithes and offerings** | The reference in large letters, a **Copy** button, and "Every time you send a tithe or an offering by bank transfer or standing order, type this as the payment reference. It is how the church knows the gift is yours." |

Pressing **Get my giving reference** puts the person on the church's giving records, with the name, email and phone from their profile. If it fails, the panel says "Your reference could not be made."

### Give online

This panel shows when the church has at least one link, or a QR picture. There is one card for each link.

| What you see | What it does | When it shows |
|---|---|---|
| The link's name | Says what it is, for example "Give by card" | Always |
| A line of explanation | The note the church wrote under the link | When one is written |
| A QR code | Opens the same link when another phone's camera is pointed at it. Press it to see it large | When the church left it switched on for this link |
| A button with the link's name and an arrow, **↗** | Opens the provider's own page in a new tab | Always |
| A card headed **Scan to give**, or the church's caption | A QR picture the church uploaded. Press it to see it large | When one is uploaded. It is a grey block while it loads |

Pressing a QR code opens it across the screen, where it can be scanned from further away. A small magnifier on its corner shows that it can be pressed.

| In the large view | What it does |
|---|---|
| **Zoom in** and **Zoom out** | Makes the code bigger, then drag to move around. A double tap does the same |
| **Open full size ↗** | Opens the picture in a new tab. Only on the uploaded picture |
| The close button | Goes back to the page |

A link whose address does not start with `https://` is never drawn.

### Bank transfer

This panel shows when the church has at least one bank account. There is one card for each account, with its name (for example "Tithes and offerings") and the bank's name. Only the lines the church filled in are shown.

| Line | How it is shown |
|---|---|
| **Account name** | As written |
| **Sort code** | As `12-34-56` |
| **Account number** | As written |
| **IBAN** | In groups of four. An IBAN is the long account number used for payments from abroad |
| **BIC / SWIFT** | As written. This is the code that names the bank abroad |
| **Your reference** | Your own giving reference, once you have one. Until then it is **Reference**, the word the church asks everybody to use on that account |

Each line has a **Copy** button that puts it on the clipboard. Spaces are taken out of a number as it is copied, so it can be pasted straight into a banking app. The button says **Copied** for a moment, or **Not copied** when the browser does not allow it. Anything else the church wrote about the account is at the foot of the card.

### Gift Aid

Gift Aid is a UK scheme. When a UK taxpayer gives to a charity and signs a declaration, the charity can claim 25p from HMRC, the tax office, on every £1.

**With no declaration**, the panel says "If you pay UK Income Tax, the church can claim an extra 25p from HMRC on every £1 you give. It costs you nothing." The button is **Make a Gift Aid declaration**. It opens [the form](#the-gift-aid-form) in place.

**With a declaration**, the panel shows:

| What you see | What it does | When it shows |
|---|---|---|
| "You have a Gift Aid declaration. Thank you: the church can claim 25p from HMRC on every £1 you give." | Says it is in place | Always |
| "Made on …, covering gifts from …." and, once confirmed, "You last said it was still right on …." | The dates | Always |
| "You made it out loud. HMRC counts it once the church has sent you a written record of it, which whoever keeps the giving records will do." | Explains why it does not count yet | When it was recorded as spoken and no written record has been sent |
| A box asking **Is your declaration still right?** | See below | Twelve months after it was made or last confirmed |
| **What you agreed to** | Unfolds the exact words agreed to | When the form is closed |
| **Change my name or address** | Opens the form with the details filled in | When the form is closed and the yearly box is not showing |
| **Cancel my declaration** | Asks first, then cancels | When the form is closed |

Two reminders are shown with it, on telling the church about changes and on claiming higher rate relief. They are in the form too, under the words being agreed to:

- "Tell the church if you want to cancel this declaration, change your name or home address, or no longer pay enough tax on your income or capital gains."
- "If you pay Income Tax at the higher or additional rate, the extra relief is yours to claim: include your Gift Aid donations on your Self Assessment tax return, or ask HMRC to adjust your tax code."

**The yearly box** says "Is it still right? Each tax year you pay at least as much Income Tax or Capital Gains Tax as the Gift Aid claimed on your gifts, and your name and home address are the same."

| Button | What it does | What it says after |
|---|---|---|
| **Yes, still right** | Puts today's date on the declaration | "Thank you. Your declaration is confirmed." If it fails: "It could not be confirmed." |
| **My details have changed** | Opens the form | See the form |

**Cancelling** asks "Cancel your Gift Aid declaration?" with "Gift Aid is not claimed on what you give from today. What you gave before today still counts." For one made out loud, before its written record has gone or within 30 days of it, it says "It is as if you had never made it: Gift Aid is not claimed on any gift it covers." The buttons are **Cancel it** and **Keep it**. After: "Your declaration is cancelled." If it fails: "It could not be cancelled."

### The Gift Aid form

It opens inside the panel. At the top: "Gift Aid is claimed from the tax you pay in the current tax year. HMRC asks for your name as it is on your tax records, and your home address, which is how it knows you as a UK taxpayer." The boxes start filled in from the giving record, or from the person's profile.

| Field | Kind | Needed | Limits and notes |
|---|---|---|---|
| **Title** | Text | No | 20 letters. Shows "Mr" as an example |
| **First name** | Text | Yes | 60 letters |
| **Last name** | Text | Yes | 60 letters |
| **Where your home is** | Menu | Yes | **In the UK**, **Channel Islands or Isle of Man**, **Outside the UK**. For the last two: "You can still Gift Aid if you pay UK Income Tax or Capital Gains Tax. Your declaration will say you are a non-UK donor." |
| **House name or number** | Text | Yes | 60 letters |
| **Postcode** | Text | Yes, in the UK | 10 letters. Must look like a UK postcode |
| **Rest of your address** | Text | Yes, outside the UK | 300 letters. "Street, town or city, and region. HMRC asks for it in full for a home outside the UK." |
| **Postal or ZIP code** | Text | No | 10 letters. Only for "Outside the UK" |
| **Country** | Text | Yes, for "Outside the UK" | 60 letters |
| **Include what I gave in the past four years** | Switch | No | On to begin with. Only for a first declaration, not for a new one after moving into or out of the UK |

For the Channel Islands and the Isle of Man the form says "No postcode is asked for: HMRC does not take one for the Channel Islands or the Isle of Man."

Under the fields the form quotes the words being agreed to:

> I want to Gift Aid my donation and any donations I make in the future or have made in the past 4 years to (the church's name for Gift Aid). I am a UK taxpayer and understand that if I pay less Income Tax and/or Capital Gains Tax than the amount of Gift Aid claimed on all my donations in that tax year it is my responsibility to pay any difference.

"or have made in the past 4 years" goes when the switch is off. For a home outside the UK it adds "I am a non-UK donor: my home address is outside the UK."

| Button | When it shows |
|---|---|
| **I agree: make my declaration** | No declaration yet |
| **Save my details** | Changing details while the declaration stands. The form says "Your declaration stays as it is: a new name or address needs no new one." |
| **I agree: make a new one** | The home moved into or out of the UK, which needs new words |
| **Not now** | Always. Closes the form and saves nothing |

While it saves the button says **Saving…**. An agree button stays off until the words to agree to have loaded.

| What it says when something is missing or wrong |
|---|
| "HMRC needs your first and last name." |
| "HMRC needs your house name or number and your postcode." |
| "HMRC needs your house name or number." |
| "HMRC needs the rest of your home address: street, town and region." |
| "HMRC needs the country your home is in." |
| "That postcode does not look like a UK one: …" |
| "Keep the postal code to ten characters." |
| "Your declaration could not be made." or "Your details could not be saved.", when there is no better reason to give |

When it works, a short message says "Thank you. Your Gift Aid declaration is made.", "Thank you. Your new declaration is made." or "Your details are up to date."

### Given something?

Everybody sees this panel. It says "Giving through a link or by bank transfer does not show here by itself. Tell the church what you gave, and it is matched to you once whoever keeps the giving records has confirmed it." The button is **Tell the church about a gift**.

Under it is a list of what the person has said that is not on the records, newest first.

| What you see | What it means |
|---|---|
| The amount, and a line with the date, how it was given (and through which link) and what it was for | What was said |
| **Waiting to be confirmed** (orange) | Nobody has checked it yet |
| **Not found** (red), with "The church says: …" | It was turned down, with the reason |
| **Withdraw** | Takes back a report that is still waiting. It asks nothing first, and says "Withdrawn". If somebody dealt with it in the meantime: "It has already been looked at." |

A confirmed gift leaves this list and appears in **What you have given**. A withdrawn report leaves it too.

### Telling the church about a gift

This sheet opens from the button, or by itself when somebody comes back from a giving link. From the button it is headed **Tell the church about a gift**. After a link it is headed "Did you give through (the link's name)?" and has a button **I did not give**.

It explains: "A link or a bank transfer does not tell the app by itself. Say what you gave and it is matched to you. It shows as yours once whoever keeps the giving records has seen the money and confirmed it." After a link the first sentence is "(The link's name) does not tell the app what was paid, so the church asks you."

| Field | Kind | Needed | Limits and what it starts as |
|---|---|---|---|
| **How much (£)** | Amount | Yes | More than nothing, at most £100,000 |
| **Given on** | Date | Yes | Starts at today. Not in the future, and not more than a year ago |
| **How you gave it** | Menu | Yes | **Bank transfer**, **Standing order**, **Card**, **Cash**, **Cheque**, **Other**. Starts at Card after a link, otherwise at Bank transfer |
| **What it was for** | Text with suggestions | Yes | 40 letters. Starts at Offering. Suggests Tithe, Offering, Building fund, Missions, Thanksgiving, General |
| **A note, if you like** | Text | No | 300 letters. "Anything that helps find it" |

The buttons are **Tell the church** and **Cancel**. When it works: "Thank you. The church has been told."

| What it says when it does not go through | Why |
|---|---|
| "Say how much you gave, in pounds: 20 or 20.00." | The amount cannot be read |
| "Say what it was for: Tithe, Offering, or your own words." | It is blank |
| "A gift is given on a day that has come." | The date is in the future |
| "That is more than a year ago. Ask whoever keeps the giving records to add it." | Too long ago to tell this way |
| "That is more than one gift is recorded as here. Ask whoever keeps the giving records to add it." | Over £100,000 |
| "You have ten gifts waiting to be confirmed already. Give the church time to catch up." | Ten is the most that can wait at once |
| "Giving is not open to you." | The page was closed to them while it was open on their screen |
| "That did not go through." | Anything else |

Telling the church twice about a gift of the same amount, on the same day, given the same way, for the same thing and through the same link, while the first is waiting, keeps one report.

### What you have given

This panel shows once the church has recorded at least one gift as this person's.

| What you see | What it does |
|---|---|
| **Tax year** | Picks one of seven tax years: this one and the six before. A tax year runs from 6 April to 5 April |
| **Download my statement** | Saves `giving-(year).csv`, a file any spreadsheet opens: who gave, their reference, then the date, amount, how and what for of each gift, and the total. Off when the year is empty |
| "£… in … gifts.", or "Nothing recorded for (year)." | The year's total. "Gift Aid of £… has been claimed on it." is added once a claim holds any of them |
| The list | Date, how it was given, what it was for, and the amount |

At the foot: "This is what the church has recorded so far. Put your giving reference on a bank transfer and it is matched to you. Something missing? Tell the church about it above."

### Empty, loading and failed

| State | What you see |
|---|---|
| Loading | Three grey bars |
| Nothing set up | "Nothing has been set up here yet." For somebody who may change the page: "Add the church's bank details and giving links in Settings › Giving.", with a link. For everybody else: "Ask somebody at church how to give for now." |
| Could not load | A red strip with the reason, **Try again** (which says **Trying…**) and **Dashboard** |

The church's details and the person's own part load separately. A person's own part is shown even when the church has set nothing up, and one can fail while the other works.

Nothing on this page is remembered on the device, except which giving link was just pressed, and that only for one hour in the same browser tab.

## How it works

### From a gift to a line under your name

```mermaid
flowchart TD
  A["Give by bank transfer or through a link"] --> B{"Was your giving reference on it?"}
  B -->|"Yes"| C["The church brings in its bank statement"]
  C --> D["The gift is matched to you by the reference"]
  B -->|"No, or a link"| E["Tell the church about the gift"]
  E --> F["Waiting to be confirmed"]
  F --> G{"Is the money there?"}
  G -->|"Yes"| H["Confirmed, and added to the records"]
  G -->|"No"| I["Not found, with the reason"]
  D --> J["Shown under What you have given"]
  H --> J
```

A provider does not tell the app what somebody paid. That is why the app asks.

### Being asked after a link

1. Pressing a link's button notes which link it was, in that browser tab only.
2. When the person comes back to the page, the app asks "Did you give through …?". It asks only if they were away for at least four seconds and came back within one hour.
3. It asks once for each press. Answering, or closing the sheet, forgets it.

### The giving reference

A reference looks like `RIM-GRACEF-0042`.

| Part | Where it comes from |
|---|---|
| `RIM` | The same for everybody |
| `GRACEF` | The first word of the first name, up to seven letters, then the first letter of the last word of the surname. Accents are dropped |
| `0042` | The giver's own number. No two people share one |

If the name has no letters that can be used, the middle part is left out. The reference is made once and does not change when the name does. Whoever keeps the records can make it again from a corrected name, and the old one still finds the person on a bank statement.

### A Gift Aid declaration

```mermaid
stateDiagram-v2
  state "No declaration" as none
  state "In force" as live
  state "Cancelled from a day" as gone
  none --> live: I agree
  live --> live: Confirmed, or details changed
  live --> gone: Cancelled
  gone --> live: A new declaration
```

- A declaration covers gifts from the day it is made, or from four years before when the switch is on.
- A new address or name does not need a new declaration. Saving it also counts as the yearly check.
- Moving into or out of the UK does. The old declaration is cancelled from today and the new one starts today. The form says "The one you have still covers what you gave before today."
- The words agreed to are kept with the declaration, as they were on the day. Changing the church's name for Gift Aid later does not change them.
- Cancelling does not undo Gift Aid on gifts made before that day, except for one made out loud within 30 days of its written record, which is as if it had never been made.

### Who is on the giving records

Opening this page puts nobody on the records. A person is added when they ask for a reference, make a declaration, or tell the church about a gift, or when whoever keeps the records adds them.

## What it tells people

Nothing on this page sends a push notification, an email or a line in the bell. Two reminders appear under **Waiting on you** on the [Dashboard](/screens/dashboard).

| Who | When | What it says | Button | Until |
|---|---|---|---|---|
| The giver | A year after their declaration was made or last confirmed | **Once a year, on Giving**: "Your Gift Aid declaration". "Is it still right? You pay enough UK tax, and your name and address are the same" | **Check it** | They confirm it, change their details, or cancel it |
| Everybody with `giving.records` | While a giver's report waits | **Gifts to confirm**: "1 gift a giver told the church about is waiting to be confirmed", or the number of them | **Open** | Each one is confirmed, turned down or withdrawn |

The giver is not sent anything when a gift is confirmed or turned down. They see it here.

## What is kept, and for how long

The tables are described in [the giving part of the database](/database/giving).

| What | Where | How long | Who can read it |
|---|---|---|---|
| Name, home, reference | `givers` | Until removed by whoever keeps the records. A giver with gifts cannot be removed | The person, and people with `giving.records` |
| Declarations, with their words | `gift_aid_declarations` | With the giver | The same |
| Gifts | `gifts` | Until removed by hand. HMRC asks for six years | The same |
| What a giver told the church | `gift_reports` | With the giver. The last 50 are read here | The same |
| Links, bank details, welcome line | `giving_links`, `giving_bank_accounts`, `giving_page` | Until removed in Settings | Anybody the page is open to |

- No timed job deletes any of this.
- Closing an account does not delete the giving record. It loses its tie to the account and stays with the church, because HMRC asks for the records.
- The copy of a person's data offered in [Settings › Your account](/settings/your-account) holds what is deleted with an account, so giving records are not in it. The statement here is the way to download them.
- The page updates by itself when a link, a bank detail or one of the person's own gifts changes.

## Settings that change this page

| Setting | Where | What it changes |
|---|---|---|
| Welcome line, name for Gift Aid, links, QR picture, bank accounts | [Settings › Giving](/settings/giving) | Everything in the top half, and the name in the declaration |
| Who may open the page, change it, or keep the records | [Settings › Access & Privileges](/settings/access-and-privileges) | `page.giving`, `give.edit`, `giving.records` |
| The page's name in the menu | [Settings › Menu](/settings/menu) | The title and the tab |
| How long short messages stay | [Settings › General](/settings/general) | The messages after saving. Three seconds unless changed |

## When something goes wrong

| What happens | What it means | What to do |
|---|---|---|
| "Nothing has been set up here yet." | No link, bank account or QR picture | Add one in [Settings › Giving](/settings/giving) |
| A gift does not show under **What you have given** | It has not been recorded, or not matched to the person | Tell the church about it, or put the reference on the next transfer |
| A report says **Not found** | Whoever keeps the records could not find the money | Read the reason, then tell the church again with the right amount or day |
| "You made it out loud…" stays | The written record has not been marked as sent | Whoever keeps the records sends it from [Giving Records](/screens/giving-records) |
| The app never asked about a link | The person came back in under four seconds, after more than an hour, or in another tab | Press **Tell the church about a gift** |

An Owner or an Admin sees the exact reason the database gave. Everybody else sees it in plain words.

## Where it lives in the code

- `frontend/src/pages/GivingPage.tsx`
- `frontend/src/components/MyGiving.tsx`
- `frontend/src/components/GiftReports.tsx`
- `frontend/src/components/FormSheet.tsx`
- `frontend/src/components/PageTabs.tsx`
- `frontend/src/components/Zoomable.tsx`
- `frontend/src/components/CopyButton.tsx`
- `frontend/src/components/ReminderBanner.tsx`
- `frontend/src/lib/giving.ts`
- `frontend/src/lib/givingRecords.ts`
- `frontend/src/lib/giftReports.ts`
- `frontend/src/lib/useGaveThroughLink.ts`
- `frontend/src/lib/reminders.ts`
- `frontend/src/pages/GivingPage.test.tsx`
- `frontend/src/components/MyGiving.test.tsx`
- `frontend/src/components/GiftReports.test.tsx`
- `supabase/migrations/0108_tithes_and_offerings.sql`
- `supabase/migrations/0364_giving_records_and_gift_aid.sql`
- `supabase/migrations/0389_a_giving_reference_adds_the_surnames_initial.sql`
- `supabase/migrations/0390_gift_aid_as_hmrc_asks_spoken_abroad_and_checked.sql`
- `supabase/migrations/0395_a_giver_says_what_they_gave_and_the_church_confirms_it.sql`
