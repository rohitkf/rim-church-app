---
title: Exports, prints and copies
description: Every spreadsheet, PDF, image, label, link and copy the app can make, who can make it, and what is in it.
sidebar:
  order: 6
---

This page lists everything the app can hand to somebody as a file, a sheet of paper, a link or a copied line. For each it says where the button is, who has it, what the file is called and what is inside. Most files can also be [emailed from the app](#emailing-a-file) by whoever may.

## The whole list

"Everybody who can open it" means whoever can open that page. Which roles that is out of the box is on [Page access](/access/page-access). A right with a key can be given or taken away in [Access & Privileges](/settings/access-and-privileges).

### Files

| What | Kind | Where | Who, out of the box |
|---|---|---|---|
| [Volunteers](#volunteers) | Excel | [Volunteers](/screens/volunteers) | Owner, Admin |
| [Inventory](#inventory) | Excel | [Inventory](/screens/inventory), and a team's own inventory | Everybody who can open it |
| [Inventory labels](#inventory-labels) | PDF, or straight to print | [A team's inventory](/screens/inventory-team) | Owner, Admin, Team Head and Assisting Head for their own team (`inv.items`, or `inv.stock` for one item at a time) |
| [Running order](#running-order-and-stage-layout) | PDF or JPG | [Running order](/screens/running-order) | Everybody who can open it |
| [Stage layout](#running-order-and-stage-layout) | PDF or JPG | [Stage layout](/screens/stage-layout) | Everybody who can open it |
| [Expense claims](#expense-claims) | Excel | [Expense Claims](/screens/expense-claims) | Owner, Admin, Pastor (`claims.handle` or `claims.decide`) |
| [One expense claim](#one-claim-as-a-pdf) | PDF | [Expense Claims](/screens/expense-claims) | Everybody who can read that claim |
| [Newcomers](#newcomers) | Excel | [Newcomers list](/screens/newcomers#newcomers-list) | Owner, Admin (`newcomers.view` or `newcomers.manage`) |
| [Purchase requests](#purchase-requests) | Excel | [Purchase Requests](/screens/purchase-requests) | Everybody who can open it |
| [Staff time sheets](#staff-time-sheets) | Excel | [Staff rota](/screens/staff-rota) | Owner, Pastor (`staff.manage`) |
| [Givers](#giving-records) | CSV | [Giving records](/screens/giving-records) | Owner, Admin, Pastor (`giving.records`) |
| [Gift Aid declarations](#giving-records) | CSV | The same | The same |
| [Gift Aid claim schedule](#giving-records) | CSV | The same | The same |
| [Written record of a declaration](#giving-records) | Text | The same | The same |
| [My giving statement](#my-own-giving-statement) | CSV | [Giving](/screens/giving) | The person, for their own giving |
| [Registrations for an event](#registrations) | Excel | [A registration event](/screens/registration-event) | Owner, Admin, Pastor (any office right for registrations) |
| [QR code for an event](#qr-codes) | PNG | The same | The same |
| [QR code for an invitation](#qr-codes) | PNG | The same | The same |
| [A copy of what is kept about you](#a-copy-of-your-own-details) | HTML or JSON | [Your account](/settings/your-account) | Everybody with an account, for themselves |

### Links and lines to copy

| What | Where | Who |
|---|---|---|
| Bank details of the church, one line at a time | [Giving](/screens/giving) | Everybody who can open it |
| My giving reference | [Giving](/screens/giving) | The person |
| Link to register for an event | [Registrations](/screens/registrations) and the event's page | Whoever can open them |
| Link of an invitation | [A registration event](/screens/registration-event) | The same |
| Payment reference of a ticket | [Ticket](/screens/ticket) | Whoever has the ticket's link |
| Link to a poll | [Polls](/screens/polls) | Everybody who can see that poll |
| Status link of a guest's claim | [Expense Claims](/screens/expense-claims) | Whoever raised it, and whoever deals with claims |
| Open link of the guest pastor form, and the link of one visit | [Guest Pastors](/screens/guest-pastors) | Owner, Admin, Pastor (`guests.pastors`) |
| A guest pastor's own link | [Guest form](/screens/guest-form) | The guest |
| DBS certificate number, for checking online | [DBS checks](/screens/dbs-checks) | Owner, Admin, Pastor (`people.compliance`) |

### What the app does not make

- **No calendar file.** The app has no `.ics` file and no calendar feed, so services and events cannot be sent to a phone's own calendar.
- **No print button on ordinary pages.** Only labels have **Print**. For the rest, save the PDF and print that.
- **No export of prayer requests, call requests, the Pastor's diary, messages, team chat, polls, checklists, debriefs, clock-ins, availability or feedback, about the app or the church.** A person's own part in most of these is in [their own copy](#a-copy-of-your-own-details).
- **No copy of the whole database** from inside the app.

## How it works for every file

```mermaid
flowchart TD
  A["Somebody presses the button"] --> B["The browser reads the details, as that person"]
  B --> C{"Does the database let them read it?"}
  C -- "Yes" --> D["It goes in the file"]
  C -- "No" --> E["It is left out"]
  D --> F["The browser builds the file"]
  E --> F
  F --> G{"May they email exports?"}
  G -- "No" --> H["Saved on their own device"]
  G -- "Yes" --> I["Your file is ready"]
  I -- "Download" --> H
  I -- "Email it" --> J["Sent from the church's address"]
```

- **The file is made on the person's own phone or computer.** The one exception is the PDF of an expense claim, which the server puts together.
- **The app keeps no copy of any file, and no list of what was downloaded.** It does keep a line for each file that was emailed from it: see [what is kept](#what-is-kept-of-an-emailed-file).
- **A file never holds more than the person could read on screen.** Whoever may not read a detail does not get it in the file either.
- **A file is a picture of one moment.** It does not change when the app does.
- **Dates in file names** are written year, month, day, so files sort in order.
- **Files have no password.** Whoever has the file can read it. Keep one with personal details somewhere safe, and delete it when it has done its job. The app cannot reach it any more.

### The kinds of file

| Ending | What it is |
|---|---|
| `.xlsx` | An Excel workbook. It opens in Excel, Google Sheets, Numbers and LibreOffice. It can have several sheets, and the top row of each is bold and stays put while you scroll |
| `.csv` | A plain table with commas between the columns. Any spreadsheet opens it, and so do banks and tax forms |
| `.pdf` | A document that looks the same everywhere, for printing or an email |
| `.jpg` and `.png` | Pictures |
| `.html` | A web page saved as a file. It opens in the browser |
| `.json` | Details laid out for another program to read |
| `.txt` | Plain words |

In the CSV files, words that begin like a sum are written so that a spreadsheet shows them as words and does not work them out.

### Emailing a file

Somebody who holds `app.email_exports`, **Email an export to any address**, is asked what to do with a file as soon as it is made. Out of the box that is the Owner and every Admin. The church can give it to anybody else, or take it away, in [Access & Privileges](/settings/access-and-privileges). It opens no export by itself: it is for the ones somebody can already make. For everybody else the file downloads at once, with no question.

The sheet is headed **Your file is ready**, with the file's name and its size, such as "84 KB".

| What you see | What it does |
|---|---|
| **Download** | Saves the file on the device, and closes the sheet |
| **Email it to** | One address or several, up to 10. A comma, a space, a semicolon or a new line between them all work |
| **Did you mean** and an address | Shows when an address looks mistyped. Press it to put it right |
| **+ Me** | Adds your own address |
| **+** and an address | Up to six addresses you sent an export to before |
| **Email it** | Sends it (**Sending…** while it works). Then the sheet closes and a line says **Emailed to** the address, or how many addresses |
| **Close** | Neither. The file is gone, and can be exported again |

Under the box it says: **Up to 10, with a comma between them. They see each other’s addresses, and a reply comes to you. Send it only to people who should have what is in it.**

The email comes from the church's own address, with the file attached. The app writes the words, and nobody can add to them. What it says is on [Emails](/messages/emails#an-export-you-email).

| Limit | How much |
|---|---|
| Addresses at once | 10 |
| Size of the file | 10 MB. A bigger one can only be downloaded, and the sheet says **This file is too big to email: the most is 10.0 MB. Download it instead.** |
| Emails in a day, for one person | 30. After that: **You have emailed 30 exports in a day, which is the most. Download this one instead.** |

What it says when something is wrong:

| It says | Why |
|---|---|
| **Add an email address to send it to.** | The box is empty |
| An address, and **is not an email address.** | What was typed is not one |
| **Send it to 10 addresses at most.** | There are more |
| **Emailing an export is not open to you.** | The right was taken away while the sheet was open |
| **The email service is not set up. Download the file instead.** | The mail settings are missing on the server |
| **The email service did not take it. Try again, or download the file instead.** | The mail company refused it |
| **There was no answer, so it may or may not have been sent. Check your connection, and ask whether it came before you send it again.** | The signal was lost part way |
| **It could not be emailed. Try again, or download it instead.** | Another fault |

#### Which files can be emailed

| Asked what to do | Always downloads |
|---|---|
| [Volunteers](#volunteers), [Inventory](#inventory), [Expense claims](#expense-claims), [Purchase requests](#purchase-requests), [Staff time sheets](#staff-time-sheets) and [Registrations](#registrations) | [One expense claim](#one-claim-as-a-pdf), which has its own **Email it to me** |
| [Running order and stage layout](#running-order-and-stage-layout), as PDF or JPG | [Inventory labels](#inventory-labels) |
| [Givers, Gift Aid declarations and the HMRC schedule](#giving-records) | The written record of a declaration, [my own giving statement](#my-own-giving-statement), [QR codes](#qr-codes), and [a copy of your own details](#a-copy-of-your-own-details) |

#### What is kept of an emailed file

One line for each: who sent it, to which addresses, the file's name and size, when it was sent, and why it failed if it did. **Never the file itself.** Only the person who sent it can read their lines in the app, and no page lists them. They are in the table `export_emails` and in that person's [copy of their own details](#a-copy-of-your-own-details). Lines older than 180 days are deleted when anybody next emails an export.

:::caution
An email cannot be taken back. A spreadsheet of people is personal, so check the addresses before you press **Email it**.
:::

### Where the file goes

When it is downloaded: on a computer it goes to the downloads folder. On a phone it goes where that phone keeps downloads, or the phone asks what to do with it. Printing labels opens the PDF in a new tab. If the browser blocks the new tab, the file is saved instead.

## People

### Volunteers

Press **Export** on [Volunteers](/screens/volunteers). It is for the Owner and Admins. The sheet that opens is called **Export volunteers**.

| Choice | Starts | What it does |
|---|---|---|
| **All teams**, and one tick for each team | All ticked | Which teams' people go in |
| **Also include people on no team yet** | Off | Adds accounts that are on no team |
| **Include compliance details** | On, for whoever holds `people.compliance` | Adds the **Compliance** sheet |
| **Include families and addresses** | On, for whoever holds `people.contacts` | Adds the **Families** and **Children** sheets |

The button says **Export**, **Building…** while it works, or **Pick a team** when no team is ticked. If it goes wrong the window says **Could not build the export.** The file is `rim-volunteers-<date>.xlsx`.

| Sheet | One line for each | Columns |
|---|---|---|
| **Volunteers** | Person | Names, email, phone, emergency contact, date of birth, age, under 18, marital status, wedding anniversary, address, core and guest teams, roles, when the account was made, whether the email is confirmed, last signed in, whether their details are complete and what is missing, notifications, whether they are blocked and why, times on the rota, when they last served and when they are next on |
| **Team members** | Person on a team | Team, core or guest, what they are on it, names, email, phone, since when, under 18 |
| **Teams** | Team | Core members, guests, Heads and Assisting Heads |
| **Compliance** | Person | Visa type, whether it ends, the date, the comment, and every detail of the DBS check with who verified it and how |
| **Families** | Person | Name, date of birth, age, address, husband or wife with their date of birth and age, children, parents |
| **Children** | Child | Name, date of birth, age, gender, school year, school, parents, address, and whether they are on the app |
| **Serving** | Time on the rota | Date, service, team, role, shadowing, name, and when |
| **Guests** | Name on the guest list | Name, title, note, teams, and whether they have joined since |

A column the person may not read is left out of the file. **Date of birth** is the exception: the column stays, and is empty for somebody without `people.ages`.

The count of times on the rota looks back as many days as the church keeps a service, and the column's name says how many. The rota in the app goes with its service, so **Serving** and the counts cover only the services the app still holds. See [How long things are kept](/data/how-long-things-are-kept).

If one part could not be read, the file is still made and the page says "The file was made without …: that could not be read just now. Export again to try for it." **Cancel** then turns into **Done**.

:::caution
This is the most personal file the app can make. It can hold addresses, children and DBS details together. Untick what the job does not need.
:::

### Newcomers

Press **Export to Excel** on the [Newcomers list](/screens/newcomers#newcomers-list). Everybody who can open the list has it. The file is `newcomers-` and the day, with one sheet and one line for each person shown. If the list is narrowed by a search, by days or by how they heard, only those people are in it.

Its columns are: Date Of Registration, First Name, Last Name, Phone, Email, Heard From, Referrer, Other Details, Location, Member Of Another Church, Photo Consent, Prayer Request, Second Phone, First Visit, Service, May Contact, Contact By, Age Group, Came With Children and How They Registered.

The same page takes a file in. See [Importing a file](/screens/newcomers#importing-a-file).

## Equipment

### Inventory

Press **Export**. From the front page of Inventory it covers all the teams that can be seen. From one team's page it covers that team. The sheet that opens is called **Export inventory**.

| Choice | What it does |
|---|---|
| The teams | Which teams go in. Only on the front page |
| **Everything**, **Assets**, **Consumables**, **Signed out**, **Needs attention** | Narrows the items |
| The search box | The same |
| The shelf, which starts at **Every shelf** | The same. Only from one team's page |
| **Every item listed**, and a tick for each item | Leaves out single items |
| **Include the wishlist** | Off at the start. Adds a sheet of what teams have asked to buy, with ticks for **Asked for**, **Approved**, **Bought** and **Declined**. The first two start ticked |

The button names what will be saved, such as **Export 12 items + wishlist**. It says **Building…** while it works and **Nothing to export** when nothing is chosen. If no item fits, the list says "Nothing matches these filters." If it goes wrong the window says **Could not build the export.** The file is `rim-inventory-<team or all-teams>-<date>.xlsx`.

| Sheet | Columns |
|---|---|
| Items | Team (when there is more than one), Shelf, Tag, Name, Kind, Status, Condition, Brand, Model, Serial number, Quantity, Reorder at, Cost each, Value in service, Location, Signed out to, Due back, Needs attention, Last checked, Notes, Product link |
| Wishlist | Team, Item, Kind, Quantity, Cost each, Total, Status, Asked for by, Asked on, Why, Decision note, Link |

Handbooks and photos of items are not in the file.

### Inventory labels

A label is a sticker for one item, with a square code that a phone can scan. There are two ways to make them on [a team's inventory](/screens/inventory-team):

- **A sheet for several items.** Press **Print QR codes**, tick the items, then press **Preview labels**. This is for whoever holds `inv.items`.
- **One label.** Open the item's QR code from its menu and press **Preview label**. This is for whoever holds `inv.items` or `inv.stock`.

The window shows the stickers as they will come out. It draws them from the same page as the PDF, with arrows when there is more than one page. If it cannot, it says "The preview could not be drawn. The PDF can still be downloaded."

| Button | What it does |
|---|---|
| **Save PDF** | Saves the sheet. One item's file is named after its tag, and several are `<number>-labels.pdf` |
| **Print** | Opens the PDF in a new tab, ready to print. It says **Preparing…** while it works |

It is A4 paper with 8 stickers on a page, two across and four down. Each sticker has the item's tag, label number and name, with its Brand, Product (the model) and Serial. An item with no tag says "NO CODE". The code holds the label number and nothing else, so a lost item tells a stranger nothing about the church. [Scanning](/screens/inventory-scan) a label opens the item for somebody who is signed in and may see it.

## Services

### Running order and stage layout

Both use the same window.

| | Running order | Stage layout |
|---|---|---|
| Where | The **⋯** menu, then **Export** | **Export**, once there is at least one block |
| The window's title | **Export the running order** | **Export this layout** |
| Who | Everybody who can open the page | Everybody who can open the page |
| File | `<date>-<service>-<theme>.pdf` or `.jpg` | `<date>-<service>-layout-<theme>.pdf` or `.jpg` |

| Choice | What it does |
|---|---|
| **Dark** or **Light** | The colours of the sheet. It starts as the app looks now. The button says **Preparing…** while the file is made |
| **Include the team rotas** | Running order only, and only when the service shows rotas. Ticked at the start |
| **PDF** | "To print, or to attach to an email." |
| **JPG image** | "To drop straight into a chat or a group." |

The **running order** sheet has the service's name and date, and for each session its time, minutes, name, who leads it, who is standing in, the translator and the note shown to everyone. A guest's own note is under their name. Three boxes at the top say when it **starts**, when it **ends** and how long it **runs for**, and a line says the day it was exported. The rotas have names and what each person is doing. A session that was skipped is left out. A note written for one person is never on the sheet.

The **stage layout** sheet has the areas, the blocks and the names on them. The foot of the page says how many blocks there are, who changed it last and when, and the day it was exported.

If it goes wrong, the window says **Could not build that file.**

## Money

### Expense claims

Press **Export** on [Expense Claims](/screens/expense-claims). It is there for whoever holds `claims.handle` or `claims.decide`, once there is a claim. It holds every claim that person may read. The file is `expense-claims-<date>.xlsx`.

| Sheet | One line for each | What is on it |
|---|---|---|
| Expense claims | Claim | Number, when and by whom it was raised, who is owed, team, date spent, what for, category, amount, status, who approved it first and last, who paid it, when and with what reference, the account, how many receipts, why there is no receipt, why it was not approved, the tax declaration, who confirmed that the claim is true, and the proof of payment |
| Items | Line of a claim | Date, kind, what for, and for a journey the start, end, miles, vehicle, passengers and rate. Then category, team, amount, status and receipts |
| By category | Category | How many claims, and how much is paid, approved to pay, waiting, not approved and self sponsored |

**Account** has the name on the account and the last four numbers only. It is empty for a claim on the church's card. The sort code and the whole number are never in this file.

If it goes wrong, the page says **The spreadsheet could not be made.**

### One claim as a PDF

Open a claim and choose **Preview PDF** or **Download PDF**. The file is `Expense claim <number>.pdf`. It is for everybody who can read that claim, and it does not work while previewing another role.

It has the claim, each line, what happened and when, the tax declaration, and then the receipts, one to a page. Receipts can add up to 12 megabytes. One that would go over that is named instead, and a smaller one after it can still go in.

| Who downloads it | What it shows of the bank account |
|---|---|
| The person who raised it, whoever holds `claims.handle` or `claims.decide`, the Owner | The whole account, until it is wiped 30 days after the claim is paid or turned down. After that, the name and the last four numbers |
| Whoever gives the first approval, such as the Team Head | Nothing |

**Email it to me** sends the PDF, with every receipt attached, to an address of the person's own. It is offered to whoever raised the claim, and to those who deal with claims, if they have an address listed for claims. The page then says "On its way to your address", or how many addresses if there are several. It can be sent once every two minutes. Sooner than that it says "It went a moment ago; give it a minute to arrive."

The bank account is shown differently in an email. Whoever raised the claim gets the name on the account and the last four numbers. Those who deal with claims get what the church chose in its settings: nothing, the last four, or all of it.

A guest who is owed the money gets the claim as a PDF by email when it is sent, approved or paid. It has their own account name and sort code, and the last four numbers. See [Emails](/messages/emails).

If it goes wrong, the page says **The PDF could not be made. Try again in a moment.** or, in the preview, **The PDF could not be shown. Try again in a moment.**

### Purchase requests

Press **Export to Excel** on [Purchase Requests](/screens/purchase-requests). Everybody who can open the page has it. The file is `purchase-requests.xlsx`, with one line for each request on the page. If a search is on, only what it found goes in.

Its columns are: Request, Sent, Team, Asked for by, What, How many, Specification, Why, Responsible, Kept at, Insurance or protection, Expected, Who is paying, Stage, Price checked by, Price checked, Best place to buy, Why there, Approved by, Approved, Bought by, Bought, Paid, Receipts, and Sent back because. **Receipts** is how many there are, not the pictures. If it goes wrong, the page says **The spreadsheet could not be made. Try again.**

### Staff time sheets

Press **Export** on the [Staff rota](/screens/staff-rota). It is for whoever holds `staff.manage`, which an Admin does not out of the box. The window is called **Export the time sheets** and asks for a **First day** and a **Last day**. It starts with the week on the page. If the days are the wrong way round it says "The last day has to be on or after the first."

The file is `staff-time-sheets-<first day>-to-<last day>.xlsx`.

| Sheet | One line for each | Columns |
|---|---|---|
| Time sheet | Day of each person | Name, Day, What, Planned start, Planned end, Planned break, Planned hours, Started, Finished, Break taken, Hours worked, Note, Signed off by |
| Totals | Person | Name, Job title, Contracted hours a week, Planned hours, Hours worked, Holiday days, Sick days, Shifts to fill in, Weeks signed off |

It has hours, not pay. If it goes wrong, the page says **The spreadsheet could not be made.**

### Giving records

All of these are on [Giving records](/screens/giving-records), for whoever holds `giving.records`.

| Button | File | What is in it |
|---|---|---|
| **Download as a spreadsheet**, on the list of givers | `givers-<tax year>.csv` | Giver, Reference, what they gave that year, Gifts, Gift Aid declaration, House, Postcode, Email, Phone |
| **Download as a spreadsheet**, on the declarations | `gift-aid-declarations-<date>.csv` | Giver, Reference, Status, Made on, How, Covers gifts from, Written record sent, Last said to be right, Cancelled on, House, Postcode, Lives |
| **Download HMRC schedule**, on a claim | `gift-aid-claim-<number>.csv` | The columns of the tax office's own form: Title, First name or initial, Last name, House name or number, Postcode, Aggregated donations, Sponsored event, Donation date, Amount. Dates are day, month and a two-figure year |
| **Copy** or **Download it**, on a declaration somebody said out loud | `gift-aid-record-<reference>.txt` | The written record the giver has to be sent |

The list of givers always holds every giver, whatever is typed in the search box. Its button is greyed out while there are none.

HMRC is the tax office of the United Kingdom. The schedule is a list of gifts the church claims tax back on. The church copies its lines into the spreadsheet HMRC provides, which takes up to 1,000 rows at a time. For a giver who lives outside the United Kingdom the whole address goes in the house column and the postcode is an X, as HMRC asks. The app does not send anything to HMRC.

A bank statement in CSV form can be read **in** on this page. That is an import, and it works the other way.

### My own giving statement

On [Giving](/screens/giving), a person whose gifts the church has recorded sees **Download my statement**. It saves `giving-<tax year>.csv` for the year they chose, with the date, amount, how it came, what for, and a total. Nobody needs a right for it, and it only ever has their own gifts.

## Events

### Registrations

Press **Export to Excel** on [a registration event](/screens/registration-event). It is for whoever may see the event's figures, and greyed out while nobody has registered. It says **Exporting…** and then **The spreadsheet is ready**, or for somebody who may email it the sheet [Your file is ready](#emailing-a-file) opens. The file is `registrations-<link>-<date>.xlsx`, where the link is the short name in the event's web address.

It always holds the whole event, however many have registered and whatever the list on the page is narrowed to. A sheet with nothing on it is left out.

| Sheet | What is on it |
|---|---|
| **Orders** | A line for each registration: code, name, email, phone, date, tickets, money, promo code, invitation, how and whether it was paid, status, arrivals, who received, verified or refunded it, notes, names of those coming, how often they corrected their email address, the receipt and the link to the ticket |
| **Tickets** | A line for each ticket |
| **Summary** and **Money** | The figures of the event, and what each one means |
| **Accounts**, **Money by day**, **Taken by**, **Income by ticket type** | The money, sorted in ways a treasurer asks for |
| **Outstanding** | Who still has to pay, when somebody does |
| **Refunds** | What was refunded or is owed back, when there is any |
| **Event**, **Dates**, **Ticket types**, **Agenda** | How the event was set up, with a link to its picture and who made it |
| **Check-ins** | Who arrived, on which day and when, and who let them in |
| **Promo codes** and **Invitations** | Each code and link, what it gives, and how often it was used. For an invitation, who made it as well |
| **Messages** | Everything people wrote to the organisers. The page itself shows the latest 500 |

**The sheet Money** has each figure with a line beside it that says what it is. All sums are in pounds.

| Part of the sheet | Figure | What it is |
|---|---|---|
| Live registrations | **Value before discounts**, **Discounts given**, **Charged** | Every ticket at its listed price, what promo codes and invite links took off, and what is left |
| Live registrations | **Received**, **Still to come**, **Waived** | The three parts of **Charged**: marked as received, not paid or not checked yet, and let go by the church |
| Live registrations | **of Still to come: receipt sent, being checked** | They say they have paid, and nobody has confirmed it |
| Cancelled registrations | **Received on registrations since cancelled** | Came in before the registration was cancelled |
| Cancelled registrations | **Refunded**, **Refunds still owed** | Given back, and still to be given back. What is owed is split into money marked as received, and payments that were only reported |
| Cash position | **Total received, every registration**, **Less refunded**, **Money held now** | What came in, what went back, and what should be in the bank and the cash box for this event |
| Cash position | **Less refunds still owed on money received**, **Income to keep** | What stays with the church once the refunds it owes are paid |
| Checked against the bank | **Received and verified**, **Received, not yet verified** | Whether somebody who can see the accounts has confirmed that the money arrived |
| Received, by way of paying | One line for each way | Of everything received |

**Accounts** has the same sums for each registration, in the order the money came in. Its last column, **To look at**, is filled in for a refund on a payment nobody had marked as received. **Income by ticket type** shares an order's discount across its tickets in proportion to their prices.

- The ticket and invitation links in the file are the private ones. Whoever has the file can open them.
- Bank details somebody gave for a refund are never in the file. It only has the day they were sent.
- Once an event's names have been cleared, 90 days after it, the file has "Anonymised" in their place. The money stays.
- If a part could not be read, the page says "The spreadsheet is without …: that could not be read just now", and the file says so too. If nothing could, it says **Could not export the registrations.**

### QR codes

A QR code is a square pattern a phone's camera can read. These are pictures for a poster, a slide or a message.

| Button | File | What it opens |
|---|---|---|
| **Download QR code**, on the event | `<link>-qr.png` | The page where anybody registers |
| **QR code**, on an invitation | `<link>-invite-qr.png` | The same page, with that invitation in it |

The page then says **QR code downloaded**. If it goes wrong it says **Could not make the QR code.**

A ticket has a code of its own, shown on the [ticket](/screens/ticket) page and scanned at the door. It has no download button. The email with the ticket links to it.

## A copy of your own details

In [Settings › Your account](/settings/your-account), the card **A copy of what is kept about you** is for everybody.

| Button | File |
|---|---|
| **Download a copy** | `my-data-<date>.html`, to read or print |
| **As a data file** | `my-data-<date>.json`, for another program |

It says **Gathering…** while it works, and afterwards names the file, how many entries it holds and under how many headings. What is in it, and what is not, is on [Personal details and privacy](/data/privacy#getting-a-copy). If it goes wrong the card says **Could not make the copy.**

## Copying a line or a link

A **Copy** button puts words on the clipboard, ready to paste. It tells the truth about whether it worked:

| It says | What it means |
|---|---|
| **Copied** | It is on the clipboard. The word shows for a second and a half |
| **Not copied** | The browser refused. The word shows for four seconds. Select the words by hand instead |

| Button | What is copied |
|---|---|
| **Copy**, beside each line of the church's account on Giving | That line. The spaces in a sort code or account number are taken out |
| **Copy**, beside my reference | The reference that tells the church whose gift it is |
| **Copy link** | The page to register for an event, or an invitation's own link |
| **Copy reference**, on a ticket | The ticket's code, to use as the payment reference |
| **Copy name**, when deleting or cancelling an event | The name that has to be typed to confirm |
| **Copy their status link**, on a guest's claim | The page where the guest follows their claim |
| **Copy the link**, on Guest Pastors | The open form, or one visit's own form |
| **Copy my link**, on the guest form | The link to come back to that form later |
| **Copy**, on a DBS check | The certificate number. This button only says **Copied**. If the browser refuses, it does not change |

The links on Guest Pastors answer with a line on the page and not on the button. If the browser refuses, they say so there.

**Share** on a poll is a little different. On a phone it opens the phone's own list of ways to share. On a computer it copies the link and says "Link copied. It opens this poll for the people it was asked of, once they are signed in." If it cannot, it shows the link to copy by hand. Whoever opens the link still has to sign in, and only sees the poll if it was meant for them.

:::note
Some links are private keys. Whoever has the link of a ticket, a guest's claim or a guest pastor's visit can open that page without signing in. Send each one only to the person it belongs to.
:::

## Opening a file somebody added

Receipts, proofs of payment, handbooks, photos of items and guest pastors' files were put there by people. The app does not make them, it only shows them. Pressing one opens it through a link that works for a short time, five minutes for receipts and handbooks, ten for a receipt sent for a ticket, and an hour for a guest pastor's files. From there it can be saved like any other file. See [Files](/data/files).

## Where this is in the code

- `frontend/src/lib/giveFile.ts`
- `frontend/src/components/FileOffer.tsx`
- `supabase/functions/export-email/index.ts`
- `supabase/functions/export-email/file.ts`
- `frontend/src/lib/downloadFile.ts`
- `frontend/src/lib/writeWorkbook.ts`
- `frontend/src/lib/everyRow.ts`
- `frontend/src/lib/useCopied.ts`
- `frontend/src/lib/shareLink.ts`
- `frontend/src/lib/qrPng.ts`
- `frontend/src/lib/volunteerExport.ts`
- `frontend/src/lib/volunteerExportData.ts`
- `frontend/src/components/ExportVolunteersDialog.tsx`
- `frontend/src/lib/inventoryExport.ts`
- `frontend/src/components/ExportInventoryDialog.tsx`
- `frontend/src/lib/itemLabelPdf.ts`
- `frontend/src/components/LabelSheetDialog.tsx`
- `frontend/src/components/ExportSheetDialog.tsx`
- `frontend/src/components/ExportServiceDialog.tsx`
- `frontend/src/components/ClaimPdfPreview.tsx`
- `frontend/src/lib/expenses.ts`
- `frontend/src/lib/purchases.ts`
- `frontend/src/pages/StaffRotaPage.tsx`
- `frontend/src/pages/GivingRecordsPage.tsx`
- `frontend/src/components/GiftAidDeclarations.tsx`
- `frontend/src/components/MyGiving.tsx`
- `frontend/src/lib/registrationExport.ts`
- `frontend/src/lib/myData.ts`
- `supabase/functions/push-notify/index.ts`
