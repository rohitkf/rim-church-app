---
title: Church Card Tracker
description: Who has the church's bank card now, handing it over with a yes from the other person, and the record of everybody who has had it.
sidebar:
  order: 41
---

The church's bank card is passed from person to person. The Church Card Tracker says who has it now, and keeps everybody who has had it, back to the first. The card moves into somebody's name only once they say yes on their own phone, and each time somebody has to say what it is for.

Its address is `/church-card`. In the menu it is **Church Card Tracker**, in the group **Giving & Finance**. If the church gives the page another name in [Settings › Menu](/settings/menu), the heading and the browser tab follow that name.

[Search](/screens/search) finds the page by words such as "bank card", "who has it", "hand over", "scan", "safe" and "lost".

:::caution
The app cannot stop a card. If the card is lost, call the bank as well as pressing **I've lost it**.
:::

## Who can open it

Nobody sees this page until they are on the card list. Two rights decide, both under **Church card** in [Settings › Access & Privileges](/settings/access-and-privileges):

- **Be given the church's bank card, and see who has it now**, key `card.hold`. This is the card list.
- **Keep the church card tracker: the cards, the whole record, and who is on the card list**, key `card.manage`.

| Who | On the card list | Keeps the tracker | Can it be changed |
|---|---|---|---|
| Owner | Yes | Yes | No, always yes |
| Admin | Yes | No | Yes, by the Owner |
| Overwatch | No | No | Yes, by the Owner |
| Pastor | Yes | Yes | Yes, by the Owner |
| Team Head, Assisting Head, Team Coordinator, Team Member, Church Member | Once added by name | Once the Owner adds them by name | Yes |
| Signed out | No. They are asked to sign in | No | No |

- **Adding people to the card list** is for the Owner, the Pastors, and whoever the Owner chose under **Can add people**. An Admin cannot, unless the Owner chose them.
- **Choosing who can add people** is for the Owner alone.
- Only the Owner may change what a whole role gets for these two rights.

**Both the page and the database hold these rules.** The menu hides the page from everybody else, somebody who types the address is sent to the [Dashboard](/screens/dashboard), and the database refuses to read the tables or take a step.

## Who can do what

| Action | Whoever has the card | Others on the card list | Whoever keeps the tracker |
|---|---|---|---|
| See who has the card now | Yes | Yes | Yes |
| Show their own code | Yes | Yes | Yes, if on the card list |
| Give the card to somebody | Yes | No | Only when they have it |
| Say "I have the card now" | They have it already | Yes | Yes, if on the card list |
| Put it in the safe | Yes | No | Through **Put it right** |
| Take it from the safe | | Yes | Yes, if on the card list |
| Say it is lost, or found | Yes | Only when it should be in the safe | Yes |
| See the record and what was bought | No | No | Yes |
| Add a card, change its details, put it away | No | No | Yes |
| Put a mistake right | No | No | Yes |
| Add people to the card list | No | No | Yes |
| Choose how long the record is kept | No | No | Only the Owner |

The Owner and the Pastors keep the tracker out of the box, and are on the card list too.

## What is on the page

### The heading

| What you see | What it does | When it shows |
|---|---|---|
| **Show my code** | Opens [My code](#my-code) | For somebody on the card list, once there is a card |

With no card yet, the page says **No card is being tracked yet.** Whoever keeps the tracker is asked to add it.

### A card

Each card in use has a tile. It says what the card is called and its last four digits, who has it, and since when.

| What you see | What it means or does | When it shows |
|---|---|---|
| **You have the card**, **(Name) has it**, or **In the office safe** | Where it is now | Always, unless it is lost |
| **Give it to somebody**: **Scan their code** | Asks [what it is for](#what-it-is-for), then opens the camera. See [Handing it over](#handing-it-over) | You have the card, and nobody is being asked |
| **Give it to somebody**: **Search by name** | Asks what it is for, then opens the card list to choose from | The same |
| **Put it back in the safe** | Asks whether it is there, then moves it. No reason is needed | The same |
| **Claim for what you bought** | Opens [Expense Claims](/screens/expense-claims) | You have the card, and may raise a claim |
| **Take it from the safe** | Asks **Have you got the card in your hand?** and what you need it for, then puts it in your name | It is in the safe |
| **I have the card now** | Asks what you need it for, then asks whoever has it whether that is right | Somebody else has it, and nobody is being asked |
| **Waiting for (Name)**, with **Cancel** | A handover nobody has answered. **Cancel** takes it back | For the one who asked, and whoever keeps the tracker |
| **I've lost it**, **It is lost** or **It isn't in the safe** | Reports it lost, after asking | See the table above |
| **It has been found** | Takes that back | The card is reported lost |
| An orange note that somebody is no longer on the card list | They cannot hand it over here. Get the card back, then press **Put it right** | For whoever keeps the tracker |

A lost card's tile is red and says **Reported lost. Do not use it.** and **Call the bank now.** Nobody can hand it over until it is found.

### The question

When somebody gives you the card, a question opens over the page: **(Name) is giving you the church card**, with **Yes, I have it** and **No, I don't have it**. Say yes only once it is in your hand.

When somebody says they have the card and it is in your name, the question is **(Name) says they have the church card now. Is that right?**, with **Yes, they have it** and **No, I still have it**.

Either no, **No, I don’t have it** or **No, I still have it**, opens a line, **Why not?**, for a reason that can be left empty, and the button again sends the no. The reason goes to whoever is told of the no, and into the card's record after what the handover was for, as **Said no because:**.

Under the question is **For:** and what the other person wrote. Read it before saying yes.

Closing the question answers nothing. It stays on the card's tile, and on the [Dashboard](/screens/dashboard) under what is waiting on you.

### My code

A QR code that belongs to you alone. Keep it open while the other person scans it: the question comes up on your phone.

- A copy of your code gives nobody the card. You still have to say yes.
- **Make a new code** asks first, then replaces it. The old one stops working.

### The record

For whoever keeps the tracker. Each card has a folded section, newest line first.

| What you see | What it does |
|---|---|
| **Who had it then?** | Put in the date and time from a line on the bank statement. It says who had the card at that moment |
| A line for each time it changed hands | Who, from when to when, how it came to them, and what it was for |
| What was bought | Items from [Expense Claims](/screens/expense-claims) marked as paid with the church card, by whoever had it that day. Pressing one opens its claim. **No purchase recorded** when there is none |
| Smaller lines | A no (with what the card was wanted for), a card lost or found, details changed, put away or brought back |
| **Show all (number) lines** | Shows the older ones. The first 15 are shown at once |
| **Put it right** | For when the tracker is wrong. Asks who really has it, and why. It adds a line, takes nothing out, and tells both people |
| **Add an earlier handover** | Who had the card before it was tracked here. The line says it was written in from memory |
| **Change the card's details** | Its name, last four digits, the name on it, and where it is kept |
| **No longer used** / **Use it again** | Puts a card away, or brings it back. The record is kept |

A claim that cannot be matched to one person is not shown in the record, and a line under the cards says how many there are.

### Add a card

| Field | Needed | Limits and rules |
|---|---|---|
| **What you call it** | Yes | 60 characters |
| **Last four digits** | Yes | Four digits. The whole number is never kept |
| **Name on the card** | No | 80 characters |
| **Where it is kept when nobody has it** | No | Starts as "The office safe" |
| **Who has it now** | Yes | The safe, or somebody on the card list. This is the first line of the record |
| **Since when, if you know** | No | Both a day and a time, or neither. Not in the future |

### Who can use the card

For whoever keeps the tracker. It says who the page is open to already, and has the lists:

| List | Who changes it | What it gives |
|---|---|---|
| **Card list** | The Owner, the Pastors and whoever can add people | They can be given the card, and see who has it now |
| **Can add people** | Only the Owner. Nobody else sees this list | They add people to the card list. They also see the whole record, add cards, put mistakes right, and are told when the card is lost |

### How long the record is kept

For whoever keeps the tracker, in a folded section at the bottom. Only the Owner can change it.

| What you see | What it does |
|---|---|
| **Keep it for** | **For ever**, which is how it starts, or 6 months, 1, 2, 3, 5, 7 or 10 years |
| **Save** | If lines would go, it first says how many and up to what day, and asks. They are deleted that night and cannot be brought back |

- Lines older than that are deleted each night at 03:00 UTC.
- **Whoever had the card when the kept time starts always stays**, however long ago they were given it. The record never opens with nobody, and a card that has not moved keeps its line.
- Expense claims are not touched. A purchase from before the record starts is no longer shown beside a name here.
- Making it longer again does not bring anything back.

## How it works

### What it is for

Every time the card comes into somebody's name, whoever presses the button has to say what it is for: scanning a code, choosing a name, taking it from the safe, and **I have the card now**. It cannot be left out: the database refuses it too.

- Up to 200 characters, such as "Food for Sunday lunch".
- The other person reads it before they say yes, in the notification, on their Dashboard and on the page.
- It stays in the record, beside that turn with the card.
- Putting the card back in the safe needs no reason. **Put it right** has its own, **Why**.

### Handing it over

```mermaid
flowchart TD
  A["You have the card"] --> R["Say what it is for"]
  R --> B{"Are they beside you?"}
  B -->|"Yes"| C["They press Show my code, you scan it"]
  B -->|"No"| D["Search by name"]
  C --> E["They are asked on their phone"]
  D --> E
  E -->|"Yes, I have it"| F["The card is in their name"]
  E -->|"No"| G["It stays in your name"]
```

1. **The card stays in your name until they say yes.**
2. **One handover at a time.** While one is waiting, the card cannot be given to anybody else. **Cancel** takes it back.
3. **A camera is not needed.** Searching by name does the same.

### When somebody forgot to hand it over

Whoever has the card in their hand presses **I have the card now**. The person whose name it is in is asked. If they say no, the card stays in their name, the record says so, and whoever keeps the tracker is told that both say they have it.

If the person it is in the name of is no longer on the card list, they are not asked. The card moves at once, and whoever keeps the tracker is told.

### What each step needs

Every step needs a signal. Two people pressing at the same moment are taken one after the other, and the second is told what changed.

### Live changes

The page reads itself again when something changes. While your code is open, or a handover is waiting, it also asks every few seconds. See [Live updates](/database/live-updates).

## What it tells people

Everything has the key `church_card`, comes in the bell and as a phone push, and opens this page. No email is sent. The wording of each is in [Notifications](/messages/notifications).

## What is kept, and for how long

| Table | What it holds |
|---|---|
| `church_cards` | Each card, and who has it now |
| `church_card_events` | The record |
| `church_card_offers` | A handover waiting for an answer |
| `church_card_codes` | Each person's own code |

The tables are described in [The church card](/database/church-card).

- **The record is kept for ever**, unless the Owner chooses a time under [How long the record is kept](#how-long-the-record-is-kept). Nobody can change a line, or delete one by hand.
- **A name stays** in the record when somebody's account goes.
- **Clear everything** in [Settings › Erase Data](/settings/erase-data) leaves the cards and the record.

## Settings that change this page

| Setting | Where | What it does here |
|---|---|---|
| The two rights | **Who can use the card**, on the page itself. By role: [Settings › Access & Privileges](/settings/access-and-privileges), for the Owner | Who opens the page and what they do |
| **How long the record is kept** | On the page itself, for the Owner | When old lines are deleted |
| **The church's time zone** | [Settings › General](/settings/general) | The times in the record, and in **Who had it then?** |
| The page's name and place in the menu | [Settings › Menu](/settings/menu) | What it is called and where it is |

## When something goes wrong

| It says | Why | What to do |
|---|---|---|
| **The camera was refused. Allow it for this site, or search for their name instead.** | The phone does not let the page use the camera | Allow it, or press **Search by name** |
| **That is not somebody's card code.** | Another kind of QR code was scanned | Ask them to press **Show my code** on this page |
| **That code is not in use any more.** | They made a new one, and an old picture was scanned | Ask them to open their code again |
| **Say what the card is for.** | Nothing was written in the box | Write a few words. If there is no box, close the app and open it again: it is an old version |
| **That is further back than the record is kept.** | An earlier handover from before the kept time | Leave it out, or ask the Owner to keep the record for longer |
| **(Name) is not on the card list.** | They were taken off, or never added | Ask whoever keeps the tracker to add them |
| **That has already been answered or cancelled.** | Somebody was quicker | Look at the card: it shows what is true now |
| **(Name) has the card now.** | It moved while your page was open | Nothing, or **I have the card now** if you have it |
| **That card is reported lost. Do not use it.** | Somebody reported it lost | If you have it, tell whoever keeps the tracker |
| **Nobody on the card list matches** | The name is not on the list, or is spelt another way | Try another spelling, or ask for them to be added |

## Where it lives in the code

- `frontend/src/pages/ChurchCardPage.tsx`
- `frontend/src/components/ChurchCardTile.tsx`, `CardScanSheet.tsx`, `CardCodeSheet.tsx`, `CardNameSheet.tsx`
- `frontend/src/components/CardRecord.tsx`, `CardForms.tsx`, `CardPeopleCard.tsx`, `CardReasonSheet.tsx`, `CardKeepCard.tsx`
- `frontend/src/lib/churchCard.ts` (reading, saving, and working out who had it when)
- `frontend/src/lib/qrCamera.ts` (the camera)
- `supabase/migrations/0447_the_church_card_is_tracked_from_hand_to_hand.sql`
- `supabase/migrations/0448_a_reason_for_each_handover_and_how_long_the_record_is_kept.sql`
- `supabase/migrations/0449_the_dashboard_says_what_the_church_card_is_for.sql`

The tests are `frontend/src/pages/ChurchCardPage.test.tsx` and `frontend/src/lib/churchCard.test.ts`.
