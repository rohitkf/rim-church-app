---
title: Giving Records
description: The church's giving books, holding every gift and giver, Gift Aid declarations, bank statements, and claims to HMRC.
sidebar:
  order: 46
---

Giving Records is where the church keeps its giving books: who gave what, who has a Gift Aid declaration, what came in on the bank statement, and what has been claimed from HMRC, the UK tax office. It works on one tax year at a time. The app takes no money and sends nothing to HMRC. It prepares the figures, and a person submits them. The address is `/giving-records`. It is the second tab on [Giving](/screens/giving), not an entry of its own in the menu.

## Who can open it

One right decides: `giving.records`, "Keep the giving records: every gift and giver, Gift Aid declarations, bank statements and claims to HMRC".

| Person | Out of the box | Can the church change it |
|---|---|---|
| Owner | Yes | No, always yes |
| Admin | Yes | Yes |
| Overwatch | No | Yes |
| Pastor | Yes | Yes |
| Team Head | No | Yes |
| Assisting Head | No | Yes |
| Team Coordinator | No | Yes |
| Team Member | No | Yes |
| Church Member | No | Yes |
| Signed out | No. They are asked to sign in | No |

- The usual way to let a treasurer in is to give this right to them by name in [Settings › Access & Privileges](/settings/access-and-privileges).
- It is a right, not a page level. The choices "Everyone signed in", "Anyone on a team" and so on do not apply to it.
- Without the right there is no second tab, and typing the address leads to the [Dashboard](/screens/dashboard).
- The database enforces it. Every change is refused without the right: "Only whoever keeps the giving records can do that." Reading is held too: a giver can read their own record, gifts and declaration, and nobody can read the claims or the collections without the right.

## Who can do what

Everybody with the right can do everything on the page. There are no smaller steps inside it.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Read the overview, gifts, givers, declarations and claims | Yes | Yes | No | Yes | No | No | No | No | No | `giving.records` |
| Confirm or turn down a gift somebody reported | Yes | Yes | No | Yes | No | No | No | No | No | `giving.records` |
| Add, change or remove a gift | Yes | Yes | No | Yes | No | No | No | No | No | `giving.records` |
| Bring in a bank statement | Yes | Yes | No | Yes | No | No | No | No | No | `giving.records` |
| Add, change or remove a giver, or remake a reference | Yes | Yes | No | Yes | No | No | No | No | No | `giving.records` |
| Record, check or cancel somebody's declaration | Yes | Yes | No | Yes | No | No | No | No | No | `giving.records` |
| Make, undo or mark sent a Gift Aid claim | Yes | Yes | No | Yes | No | No | No | No | No | `giving.records` |
| Record a collection, and make a small donations claim | Yes | Yes | No | Yes | No | No | No | No | No | `giving.records` |
| Download any of the files | Yes | Yes | No | Yes | No | No | No | No | No | `giving.records` |

Each person looks after their own giving on [Giving](/screens/giving), and needs no right from here for it.

## What is on the page

### The top

| What you see | What it does |
|---|---|
| Tabs **Giving** and **Giving Records** | Moves between the two pages |
| **Giving Records** | The page's name, with "What was given, by whom, and the Gift Aid the church can claim on it. Only the people who keep the books see this page." |
| **Tax year** | This tax year and the six before, written "2026–27". A tax year runs from 6 April to 5 April |
| Tabs **Overview**, **Gifts**, **Givers**, **Gift Aid**, **Declarations** | The five parts of the page |

The page opens on **Overview** and on this tax year each time. The year, the tab and what was typed in a search box are not remembered between visits.

While the records load there are three grey bars. If they cannot be read, a red strip gives the reason, with **Try again** and **Dashboard**.

### Gifts to confirm

An orange box at the top of **Overview** and **Gifts**. It shows only while a giver has told the church about a gift and nobody has dealt with it. It holds reports from every tax year, oldest first.

It is headed "One gift to confirm" or "(number) gifts to confirm", and says "Givers told the church about these. None is on the records yet: check each against PayPal or the bank, then confirm it, or say it was not found."

| What you see | What it does | When it shows |
|---|---|---|
| Name, amount, and a line with the date, how, through which link, what for, when it was said, and the reference | What the giver said, with their note in quotes | Always |
| "Already on the records, it looks like:" and up to two gifts | Gifts from the same giver, for the same amount, within five days either side, that no other report is tied to. Nearest day first | When there are any |
| **It is this one** | Ties the report to that gift, so it is not counted twice. Says "Tied to the gift already recorded" | Beside each of those |
| **Confirm** | Opens the fields below | Always |
| **Not found** | Opens the reason box | Always |

**Confirm** says "Put right anything that differs from what came in. This makes the gift."

| Field | Needed | Limits |
|---|---|---|
| **Amount (£)** | Yes | "Say how much came in, in pounds." when it cannot be read |
| **Given on** | Yes | Not in the future |
| **How it came** | Yes | The same list as for any gift |
| **What it was for** | No | 40 letters. Left empty, it stays as the giver said |

The buttons are **Add the gift** and **Cancel**. After: "Added to (name)'s gifts". The new gift has Gift Aid allowed on it and a note saying it was told to the church by the giver.

**Not found** asks **Why it was not found**. It is needed, up to 300 letters, and the box suggests "Nothing came in on that day. Could it have been a different amount?" Under it: "(name) reads this on their Giving page." The buttons are **Say it was not found**, which is off until a reason is written, and **Cancel**. After: "Turned down, with why".

The database can refuse with "That report has already been dealt with.", "Another report is already tied to that gift." or "Say why: the giver reads it."

### Overview

| What you see | What it shows |
|---|---|
| **Given** | The year's total, and how many gifts |
| **Givers** | How many people gave, and "(number) gifts not matched yet" or "Every gift matched" |
| **Gift Aid to claim** | What can be claimed now, and on how much |
| **Gift Aid claimed** | What is already in claims, and on how much |
| **Month by month, (year)** | A bar for each of the twelve months, April first |
| **What it was for** | A bar for each purpose, largest first |
| **How it came** | A bar for each way of giving, largest first |
| **Still to do** | What stands between the church and its Gift Aid |

**Still to do** can hold these lines. Each has **Show them**, which goes to **Gifts** with only those shown.

| Line | What to do |
|---|---|
| Nobody matched yet | Open each gift and say who gave it |
| "address missing. HMRC needs the house and postcode, or the address in full for a home outside the UK." | Complete the giver's address |
| "written record not sent. The giver made their declaration out loud: send them its written record, then mark it sent on their record under Givers." | Send it |
| "no declaration. Gift Aid can be claimed once the giver makes a declaration covering it." | Ask them to make one |

If there are cash gifts of £30 or less that are not in a claim, a line explains the small donations scheme and points to [Small donations](#small-donations). With nothing left it says "Nothing: every gift is matched and accounted for."

An empty year says "No gifts are recorded for (year) yet." and "Add them under Gifts: one at a time, or a whole bank statement at once."

### Gifts

| What you see | What it does |
|---|---|
| **Add a gift** | Opens [the gift sheet](#the-gift-sheet) |
| **Bring in a bank statement** | Opens [the statement sheet](#bringing-in-a-bank-statement) |
| "Search by name, reference, fund…" | Narrows the list as you type. It also looks in the bank's words, the note and the amount. The count and total under it follow |
| A menu starting at **Every gift** | Shows only gifts of one standing |
| The list | Newest first: who gave (or the bank's words, or "Nobody matched yet"), the date, how, what for, the amount and a coloured label. Press a row to open the gift |

| Label | Colour | What it means |
|---|---|---|
| **Gift Aid can be claimed** | Green | Ready for the next claim |
| **In a claim** | Blue | Already in a Gift Aid claim |
| **No Gift Aid on this gift** | Grey | Somebody said it does not qualify |
| **Nobody matched yet** | Orange | The church does not know who gave it |
| **No declaration** | Grey | The giver has none covering that day |
| **Written record not sent** | Orange | The declaration was spoken, and HMRC does not count it yet |
| **Address missing** | Orange | HMRC would refuse it |

With nothing to show it says "No gifts in this tax year yet." or "No gift matches that."

### The gift sheet

Headed **Add a gift**, or **The gift** for one already there. A gift from a statement shows "On the statement: (the bank's words)" at the top.

| Field | Kind | Needed | Limits and what it starts as |
|---|---|---|---|
| **From** | Menu with search | No | "Surname, First" with the reference. Starts at **Nobody yet** |
| **Amount (£)** | Amount | Yes | More than nothing, at most £100,000 |
| **Given on** | Date | Yes | Not in the future |
| **How it came** | Menu | Yes | Bank transfer, Standing order, Card, Cash, Cheque, Other. Starts at Cash |
| **What it was for** | Text with suggestions | No | 40 letters. Starts at Offering, and is saved as General if left empty. Suggests the usual purposes and any already in use |
| **Gift Aid may be claimed on it** | Switch | | On. "Off for a ticket, a raffle, a company's money, or money collected for somebody else." |
| **Note** | Text | No | 300 letters |

The buttons are **Add the gift** or **Save the changes**, **Cancel**, and **Remove** on a gift that is already there. Removing asks "Remove this gift of £…?" with "It is taken off the records. A gift that came from a bank statement comes back if the same statement is brought in again." The button is **Remove it**.

A gift in a claim says "This gift is in a Gift Aid claim. Undo the claim under Gift Aid to change it." Its fields are shut, apart from **Note**, and there is no **Remove**. Nothing on it can be saved until the claim is undone.

| What it says when it does not save |
|---|
| "Say how much was given, in pounds and pence." |
| "Say which day it was given." |
| "A gift is more than nothing." |
| "A gift is given on a day that has come." |
| "That gift is no longer on the records." |
| "This gift is in Gift Aid claim (number). Undo the claim first." |
| "The gift could not be saved." |

### Bringing in a bank statement

A CSV file is a plain table that any bank can export and any spreadsheet can open. The sheet explains itself: "Download the statement from online banking as a CSV file and choose it here. Each line of money in becomes a gift. A line with a giver's reference on it (RIM-GRACEF-0042) is put with that giver; the rest wait to be matched by hand. A line brought in before is left out, so statements that overlap can be brought in whole."

| Field | Kind | Needed | Notes |
|---|---|---|---|
| **Statement file (CSV)** | File | Yes | Up to 5 MB. Shows the file's name and how many lines it holds |
| **The date** | Menu of the file's columns | Yes | Guessed from the headings |
| **Money paid in** | Menu of the file's columns | Yes | Guessed from the headings |
| **The bank's words for the line** | Buttons, one for each column | No | "Where the reference is: description, reference, payee. Choose as many as hold it." |
| **How they came** | Menu | Yes | Starts at Bank transfer |
| **What for** | Text | No | 40 letters. Starts at General, and is General if left empty |

Before anything is saved, a line says how many lines of money in there are, their total, how many carry a giver's reference, and how many are left out because the money is going out or it is not a line. The button is **Bring in (number) gifts**. After, a message says "(number) gifts brought in, (number) matched to a giver; (number) left out (seen before, or not money in)."

| What it says when it cannot | Why |
|---|---|
| "That file is larger than a statement would be. Choose the CSV from online banking." | Over 5 MB |
| "There is nothing in that file to bring in. Choose a CSV with a heading row and the lines under it." | Empty, or not a CSV |
| "No money in was found. Check which column holds the date and which the money paid in." | The wrong columns are chosen |
| "Bring in at most 5,000 lines at a time." | Too long |
| "The statement could not be brought in." | Anything else |

Dates can be written `03/12/2026`, `3/12/26`, `2026-12-03`, `03 Dec 2026` or `3-Dec-26`. Amounts can have commas and a pound sign. An amount with a minus sign or in brackets is money going out, and is left out.

### Givers

| What you see | What it does |
|---|---|
| **Add a giver** | Opens [the giver sheet](#the-giver-sheet) |
| **Download as a spreadsheet** | Saves `givers-(year).csv`: name, reference, given this year, number of gifts, declaration, house, postcode, email, phone. Off when nobody is on the records |
| "Every member has a giving reference on their Giving page to put on a bank transfer; a statement line carrying it is matched to them. Add anybody else who gives here." | Explains who needs adding by hand |
| "Search by name, reference, postcode…" | Narrows the list. It looks in the email too |
| The list | Most given this year first, then by surname: name, reference, how many gifts and the last date (or "nothing this year"), the amount, and labels. Press a row to open the giver |

The labels are **Gift Aid** (green), **No Gift Aid** (grey) or **Record to send** (orange), and **Check due** (orange) when nobody has said the declaration is still right for 24 months.

With nothing to show: "Nobody is on the records yet." or "Nobody matches that."

### The giver sheet

For somebody already there it starts with "Reference (theirs)", and "a member of the app" if the record belongs to an account.

| Field | Needed | Limits and notes |
|---|---|---|
| **Title** | No | 20 letters |
| **First name** | Yes | 60 letters. "A giver needs a first and a last name." |
| **Last name** | Yes | 60 letters |
| **Where their home is** | Yes | In the UK, Channel Islands or Isle of Man, Outside the UK |
| **House name or number** | For Gift Aid | 60 letters |
| **Postcode** | For Gift Aid in the UK | 10 letters. Must look like a UK postcode |
| **Rest of the address** | For Gift Aid outside the UK | 300 letters. In the UK: "Not needed for Gift Aid: HMRC asks only for the house and postcode." |
| **Postal or ZIP code** | No | 10 letters. Only for "Outside the UK" |
| **Country** | For Gift Aid outside the UK | 60 letters |
| **Which island** | No | Only for the islands. "Jersey, Guernsey, the Isle of Man. No postcode is kept: HMRC does not take one for these." |
| **Email** | No | 254 letters |
| **Phone** | No | 30 letters |
| **Notes** | No | 1,000 letters |

The buttons are **Add the giver** or **Save the changes**, **Cancel**, and **Remove**. Removing asks "Remove (name)?" with "Only a giver with no gifts on the records can be removed: HMRC wants gifts kept for six years." If they have gifts: "This giver has gifts on the records, which HMRC wants kept. Move or remove the gifts first." Removing a giver takes their declarations and reports with them.

**Remaking a reference.** When the name no longer matches the reference, a box says what the name would give now, with **Remake the reference**. It asks "Remake the reference as (new one)?" and explains that the old one still finds the person on a bank statement, so a standing order does not need changing. The button is **Remake it**. After: "The reference is now (new one)." References they had before are listed. While a name is being changed the box says to save first, then open the giver again.

**Moving into or out of the UK** with a declaration in place shows a note: cancel the declaration from today after saving, and ask for a new one, because HMRC wants the words to say where they live.

### A giver's declaration

This is the lower part of the giver sheet.

**With none**, it says "None. A member can make their own on the Giving page; somebody who filled in a form, or said so, is recorded here." **Record a declaration** opens:

| Field | Needed | Notes |
|---|---|---|
| **How it was made** | Yes | **On paper** ("Keep the signed form: HMRC can ask to see it.") or **Said out loud** ("HMRC does not count a declaration made out loud until a written record of it has been sent to the giver. After saving, open the giver again: the record to send is there.") |
| **Made on** | Yes | Not in the future |
| **Covers the past four years too** | | A switch, on to begin with |

It is saved when the giver is saved. The database asks for the address first: "Add (name)'s house name or number first: HMRC needs it.", and the same for the postcode, the full home address and the country. A second one is refused: "(name) already has a Gift Aid declaration."

**With one**, it says how it was made, when, and from which day it covers gifts.

| What you see | What it does | When it shows |
|---|---|---|
| "Not counted yet. HMRC counts a declaration made out loud only once a written record of it has been sent to the giver…" | Says that the record is still to be sent. The record is a letter with what was declared, the name and address, the gifts covered, the tax rule, the giver's right to cancel, and both dates. It is not shown on the sheet | Spoken, and no record sent |
| **Copy** and **Download it** | Puts the letter's words on the clipboard, or saves it as `gift-aid-record-(reference).txt` | The same |
| **Sent on** and **Mark the record as sent** | From then on HMRC counts the declaration. The day starts at today, and can be any day from the one it was made on up to today | The same. Afterwards: "Written record sent on …." |
| "Last said to be still right on …." or "Nobody has said it is still right since it was made." | When it was last checked. After two years it adds that HMRC suggests checking every two years. For a member of the app it adds "They are asked once a year on their own Giving page." | Once the declaration counts |
| **I checked with them today** | Puts today's date on it | Once the declaration counts |
| **The words they agreed to** | Unfolds the exact words | Always |
| **Cancel the declaration** | Asks "Cancel this declaration from today?" with "Gifts from today on are not claimed on. Gifts before today still are." For one made out loud, before its written record has gone or within 30 days of it, asks "Cancel this declaration, as if it had never been made?" and says that no gift is claimed on under it. Buttons **Cancel it** and **Keep it** | Always |

These buttons act at once and close the sheet. They do not wait for **Save the changes**.

### Gift Aid

**Make a claim.** The panel explains: "A claim puts together every gift in the period that Gift Aid can be claimed on, so none is claimed twice. Download its schedule, copy the rows into HMRC's Gift Aid spreadsheet in Charities Online (it takes up to 1,000 rows at a time) and submit it there; then mark the claim sent here. Claims can go back four years from the end of the church's accounting period."

| What you see | What it does |
|---|---|
| **From** and **To** | The period. It starts as the chosen tax year, up to today. Not later than today |
| "(number) gifts, £…: Gift Aid of £…." or "No gift in this period can be claimed on yet." | Every gift between those dates that can be claimed on, whichever tax year it fell in. While it counts: "Counting the gifts in this period…" |
| **Make the claim** | Makes it, with no question first. Off when that line finds no gift. After: "The claim is made. Download its schedule below." |

**Claims** lists every claim from every year, newest first, or "None yet."

| What you see | What it does | When it shows |
|---|---|---|
| "Claim (number): (from) to (to)" | Names it | Always |
| **Sent** (green) or **Not sent yet** (orange) | Whether it went to HMRC | Always |
| A line with the number of gifts, their total, the Gift Aid, who made it and when, and HMRC's reference | The detail | Always |
| **Download HMRC schedule** | Saves `gift-aid-claim-(number).csv` with HMRC's own columns, one row for each gift, in date order. If it fails: "The schedule could not be made." | Always |
| **Mark it sent** | Opens the sheet below | Not sent yet |
| **Undo** | Asks "Undo claim (number)?" with "Its gifts can be claimed again, in another claim." Button **Undo it**. After: "Claim (number) is undone." | Not sent yet |

**Claim (number) sent to HMRC** is a small sheet: "Once it is marked sent it stays: its gifts cannot be changed or claimed again."

| Field | Needed | Notes |
|---|---|---|
| **Sent on** | Yes | Starts at today. Not in the future |
| **HMRC's reference** | No | 40 letters. "The submission reference Charities Online gave, if you have it." |

After: "Claim (number) is marked sent."

### Small donations

This panel is on the **Gift Aid** tab, headed **Small donations, (year)**. "The Gift Aid Small Donations Scheme. The church can claim 25% on cash, and on contactless card gifts, of £30 or less, with no declaration from anybody: the plate on a Sunday. Record each collection here, with what HMRC asks to be kept."

| What you see | What it shows |
|---|---|
| **Collected** | The year's collections |
| **Can be claimed on** | What a claim would take now |
| **Top-up to claim** | A quarter of that |
| **Already claimed on** | What claims already hold |
| A line on cash not paid in | "£… in cash is not paid into the bank yet. Open the collection and say when it was, and it can be claimed on." |
| A line on a limit | Shown when the ten times rule or the yearly £8,000 holds the claim back |
| "Claim by (date)…" | The last day: 5 April, two years after the tax year ends. Later it says it is too late |
| **Add a collection** | Opens [the collection sheet](#the-collection-sheet) |
| **Make the claim** | Makes the small donations claim. Off when there is nothing to claim. After: "The claim is made. It is below, with the total to give HMRC." |
| The collections | Newest first: the day, cash or contactless, what it was, where, "paid in (date)" or "not paid in yet" for cash, and the amount, with **In a claim** (blue), **Ready to claim** (green) or **To be paid in** (orange). Press one to open it. Empty: "None recorded for (year) yet." |
| The claims | "Small donations claim (number): £…", the top-up, how many collections, whether a limit cut it, who made it and when, and **Sent** (green) or **Not sent yet** (orange). Until it is sent it also says what to type into Charities Online, with the buttons **Mark it sent** and **Undo** |

**Undo** asks "Undo small donations claim (number)?" with "Its collections can be claimed on again, in another claim." The button is **Undo it**. After: "Small donations claim (number) is undone."

**Mark it sent** opens the same small sheet as an ordinary claim, with **Sent on** and **HMRC's reference**. After: "Small donations claim (number) is marked sent."

### The collection sheet

Headed **Add a collection**, or **Collection (number)** for one already there.

| Field | Needed | Limits and notes |
|---|---|---|
| **How it was given** | Yes | **Cash** or **Contactless** |
| **Total (£)** | Yes | At most £50,000. "Only the gifts of £30 or less." For contactless: "Only the taps of £30 or less: the card reader's report has them." |
| **Collected on** | Yes | Starts at today, or at the last day of an earlier tax year. Not in the future |
| **Paid into the bank on** | No | Cash only. Not before the day it was collected. "HMRC counts cash once it is banked. Leave it empty until it is." |
| **Count the notes and coins** | No | Cash only. Unfolds a box for each of £20, £10, £5, £2, £1, 50p, 20p, 10p, 5p, 2p and 1p. There is no £50, because one of those is a gift over £30. It adds them up as "Counted: £…", and **Use it as the total** fills in the total from that |
| **What it was** | No | 80 letters. Starts at Sunday service |
| **About how many were there** | No | A number, up to 100,000 |
| **Where it was collected** | No | 120 letters. Starts at At the church, and is saved as that if left empty |
| **Counted by** | No | Cash only. 120 letters. "HMRC suggests two people count it together." |
| **Note** | No | 300 letters |
| **Every gift in it was £30 or less, and none came with a Gift Aid declaration** | Yes | A switch, off on a new collection and on for one already there |

The buttons are **Add the collection** or **Save the changes**, **Cancel**, and **Remove** on one that is already there.

| What it says when it does not save |
|---|
| "Say how much was collected, in pounds and pence." |
| "Say which day it was collected." |
| "The notes and coins counted come to £…, not £…. Put one of them right." |
| "Say about how many people were there, as a number." |
| "Only gifts of £30 or less, with no Gift Aid declaration, count as small donations. Tick the box to say this is all of those." |
| "The collection could not be saved." |

**Remove** asks "Remove this collection of £…?" with "It is taken off the records." The button is **Remove it**. A collection in a claim says "This collection is in a small donations claim. Undo the claim to change it." Its fields are shut, and the buttons are **Done** and **Cancel**.

### Declarations

Everybody's Gift Aid declarations. This tab is the same whichever tax year is chosen, because a declaration runs until it is cancelled.

At the top it says how many people have a declaration, how many count with HMRC today, how many need something doing, how many givers have none, and how many were cancelled.

| What you see | What it does |
|---|---|
| **Declared** | Everybody with one in place |
| **To do** | A written record to send, or a check that is due |
| **Cancelled** | Declarations that ended |
| **None** | Givers with no declaration |
| **Download as a spreadsheet** | Saves `gift-aid-declarations-(date).csv`: every declaration, cancelled ones included, with its dates and the giver's house and postcode. Off when there are none |
| Search | Narrows the list. Only when the list holds somebody |
| The rows | By surname: name, reference, when and how it was made, what it covers, and a label. Press one to open the giver |

The labels are **In force** (green), **Record to send** and **Check due** (orange), **Cancelled** and **No Gift Aid** (grey).

| Empty | What it says |
|---|---|
| **Declared** | "Nobody has made a Gift Aid declaration yet. A member makes one on their Giving page; for anybody else, open them under Givers and record it there." |
| **To do** | "Nothing to do: no written record is waiting to be sent, and no declaration is due its check." |
| **Cancelled** | "No declaration has been cancelled." |
| **None** | "Everybody on the records has a declaration." |
| A search with no match | "Nobody matches that." |

## How it works

### Which gifts Gift Aid can be claimed on

The database checks each gift in this order and stops at the first answer.

```mermaid
flowchart TD
  A["A gift"] --> B{"Already in a claim?"}
  B -->|"Yes"| B1["In a claim"]
  B -->|"No"| C{"Gift Aid allowed on it?"}
  C -->|"No"| C1["No Gift Aid on this gift"]
  C -->|"Yes"| D{"Is the giver known?"}
  D -->|"No"| D1["Nobody matched yet"]
  D -->|"Yes"| E{"A declaration covering that day?"}
  E -->|"No"| E1["No declaration"]
  E -->|"Only spoken, no record sent"| E2["Written record not sent"]
  E -->|"Yes"| F{"Address complete for HMRC?"}
  F -->|"No"| F1["Address missing"]
  F -->|"Yes"| G["Gift Aid can be claimed"]
```

- A declaration covers a gift given on or after the day it starts and before the day it was cancelled. One made out loud and cancelled within 30 days of its written record covers none. Cancelling takes the gifts it no longer covers out of a claim that has not been sent.
- A complete address is the house and postcode in the UK, the house and the rest of the address for the islands, and the country as well for a home abroad.
- A spoken declaration counts for its gifts once its written record is marked as sent.
- Gift Aid is 25p on each £1. It is worked out on the total and rounded down to the penny.

### From gifts to money from HMRC

```mermaid
flowchart TD
  A["Gifts that can be claimed"] --> B["Make the claim"]
  B --> C["Claim, not sent yet"]
  C -->|"Undo"| A
  C --> D["Download HMRC schedule"]
  D --> E["A person submits it in Charities Online"]
  E --> F["Mark it sent"]
  F --> G["The claim stays, and its gifts are locked"]
```

A gift can only be in one claim. Two people pressing **Make the claim** at the same moment do not make two claims of the same gifts: the second waits for the first. A claim marked sent cannot be undone: "Claim (number) was sent to HMRC on …, so it stays."

The schedule follows HMRC's form. A title is cut to 4 letters, names to 35, and the house to 40. Only the first word of the first name is used. For a home outside the UK, the Channel Islands and the Isle of Man included, the whole address goes in the house column and the postcode is `X`.

### Matching a bank statement

1. The app looks in the bank's words for a giving reference. Hyphens and spaces do not matter.
2. The four digit number finds the giver.
3. If the words carry a name as well, it must be the name in that giver's reference, now or before. If it is not, the gift is left unmatched for a person to decide.
4. A line that was brought in before is left out. Two lines are the same when the day, the amount and the bank's words are the same. Two real gifts that look alike on one day are both kept, because the app counts which one of them it is.
5. Lines dated in the future, and lines of more than £100,000, are left out.

The first 200 letters of the bank's words are kept with the gift.

### How much of a small donations claim is allowed

The claim is the smallest of three figures.

| Figure | What it is |
|---|---|
| What is ready | Collections of that year, not in a claim. Cash counts once it is paid into the bank |
| The yearly limit | £8,000 of small donations a tax year, less what is already claimed on |
| The ten times rule | Ten times the gifts claimed with ordinary Gift Aid for the same tax year, less what is already claimed on |

So the ordinary Gift Aid claim comes first. A claim takes in every collection that is ready, even when a limit cuts the amount.

| What it says when it refuses |
|---|
| "No collection of that tax year can be claimed on yet. Cash counts once it is paid into the bank." |
| "Claim Gift Aid on that tax year's gifts first: a small donations claim can be no more than ten times it." |
| "Nothing more can be claimed for that tax year: the limit is reached." |
| "It is too late to claim on that tax year: HMRC takes a small donations claim for two years after it ends." |

:::note
The £8,000, the £30, the ten times and the two years are written into the app. If HMRC changes them, a developer has to change the app.
:::

### A gift somebody reported

```mermaid
stateDiagram-v2
  state "Waiting" as w
  state "Confirmed, as a new gift" as n
  state "Tied to a gift already recorded" as t
  state "Turned down, with the reason" as d
  state "Withdrawn by the giver" as x
  [*] --> w
  w --> n: Confirm
  w --> t: It is this one
  w --> d: Not found
  w --> x: Withdraw
```

## What it tells people

This page sends no push notification, no email and no line in the bell. One reminder is under **Waiting on you** on the [Dashboard](/screens/dashboard).

| Who | When | What it says | Button |
|---|---|---|---|
| Everybody with `giving.records` | While a reported gift waits | **Gifts to confirm**: "1 gift a giver told the church about is waiting to be confirmed", or the number of them, on one line however many | **Open** |

A giver sees a confirmed or turned down gift on their own [Giving](/screens/giving) page. The written record of a spoken declaration is not sent by the app: a person posts or emails it.

## What is kept, and for how long

The tables are described in [the giving part of the database](/database/giving).

| What | Where | How long |
|---|---|---|
| Givers, with former references | `givers` | Until removed by hand, which is refused while they have gifts |
| Declarations, with the words agreed to | `gift_aid_declarations` | With the giver. A cancelled one is kept |
| Gifts | `gifts` | Until removed by hand, which is refused while in a claim |
| Reported gifts | `gift_reports` | With the giver |
| Gift Aid claims | `gift_aid_claims` | For good once sent. Undoing an unsent one deletes it |
| Collections | `giving_collections` | Until removed by hand, which is refused while in a claim |
| Small donations claims | `giving_small_claims` | For good once sent |

- No timed job deletes anything here. HMRC asks a charity to keep these records for six years.
- Closing an account leaves the giving record with the church, with no account tied to it.
- [Settings › Erase data](/settings/erase-data) does not touch the giving records.
- A gift, giver or collection that is removed is gone. It does not go to [Recently deleted](/data/recently-deleted).
- The bank statement file is not kept. It is read on the device, and only its lines of money in are saved.
- When somebody else changes the records, the page updates by itself.

| Download | Holds |
|---|---|
| `givers-(year).csv` | Every giver, with the year's total |
| `gift-aid-declarations-(date).csv` | Every declaration |
| `gift-aid-claim-(number).csv` | HMRC's schedule for one claim |
| `gift-aid-record-(reference).txt` | The written record of a spoken declaration |

The first three are made ready to download. Somebody who may email exports is asked what to do with the file first: see [Emailing a file](/data/exports#emailing-a-file). The written record always downloads.

:::caution
These files hold names and home addresses. Once downloaded or emailed they are outside the app, and keeping them safe is up to whoever has them.
:::

## Settings that change this page

| Setting | Where | What it changes |
|---|---|---|
| **Name for Gift Aid** | [Settings › Giving](/settings/giving) | The name in new declarations |
| **Keep the giving records** | [Settings › Access & Privileges](/settings/access-and-privileges) | Who can open the page |
| The page's name | [Settings › Menu](/settings/menu) | The title and the tab |

## When something goes wrong

| What happens | What it means | What to do |
|---|---|---|
| A bank gift is **Nobody matched yet** | No reference on it, or the name beside the number is not that giver's | Open it and choose who it is from |
| A statement brings in nothing | Every line was brought in before, or the wrong columns are chosen | Read the line that counts them, and check the date and money columns |
| Gift Aid to claim is lower than expected | Some gifts are held back | Follow **Still to do** on the Overview |
| A gift cannot be changed | It is in a claim | Undo the claim if it is not sent. A sent claim stays |
| The small donations claim is off | Cash is not marked as banked, or no ordinary Gift Aid is claimed for that year | Read the lines above the button |
| "That did not go through." | The claim was refused or the connection dropped | Look at the list of claims before trying again |
| The page does not load | A red strip gives the reason, with **Try again** | Try again, then check the connection |

An Owner or an Admin sees the exact reason the database gave. Everybody else sees it in plain words.

## Where it lives in the code

- `frontend/src/pages/GivingRecordsPage.tsx`
- `frontend/src/components/GivingSheets.tsx`
- `frontend/src/components/GiftAidDeclarations.tsx`
- `frontend/src/components/GiftReports.tsx`
- `frontend/src/components/SmallDonations.tsx`
- `frontend/src/components/FormSheet.tsx`
- `frontend/src/components/PageTabs.tsx`
- `frontend/src/lib/givingRecords.ts`
- `frontend/src/lib/giftReports.ts`
- `frontend/src/lib/smallDonations.ts`
- `frontend/src/lib/money.ts`
- `frontend/src/lib/reminders.ts`
- `frontend/src/components/GivingSheets.test.tsx`
- `frontend/src/components/GiftAidDeclarations.test.tsx`
- `frontend/src/components/SmallDonations.test.tsx`
- `frontend/src/lib/givingRecords.test.ts`
- `frontend/src/lib/giftReports.test.ts`
- `supabase/migrations/0364_giving_records_and_gift_aid.sql`
- `supabase/migrations/0387_a_giving_reference_remade_from_a_corrected_name.sql`
- `supabase/migrations/0389_a_giving_reference_adds_the_surnames_initial.sql`
- `supabase/migrations/0390_gift_aid_as_hmrc_asks_spoken_abroad_and_checked.sql`
- `supabase/migrations/0391_the_small_donations_scheme.sql`
- `supabase/migrations/0395_a_giver_says_what_they_gave_and_the_church_confirms_it.sql`
