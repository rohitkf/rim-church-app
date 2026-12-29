---
title: Expense Claims
description: Where money spent for the church is claimed back, approved, paid and kept on record.
sidebar:
  order: 38
---

Expense Claims is where somebody who spent money for the church asks for it back. They say what they bought, add the receipts and give the account to pay into. The claim is then approved, paid, and closed. Two different people approve it whenever there is somebody who can give a first approval. Without one, a final approver alone does. It also takes mileage (journeys paid by the mile), what the church's own card paid for, what somebody paid for and does not want back, and money owed to a guest who has no account. Its address is `/expenses`. In the menu it is **Expense Claims**, in the group **Giving & Finance**.

The page also answers to three longer addresses:

| Address | What it does |
|---|---|
| `/expenses?claim=<id>` | Goes to one claim and opens it, with every other claim shut. **Share**, notifications, emails and the [Dashboard](/screens/dashboard) use this |
| `/expenses?purchase=<id>` | Opens a new claim filled in from a bought [purchase request](/screens/purchase-requests) |
| `/expenses?guide=raise` | Opens an empty form while the **How it works** guide is showing |

## Who can open it

There is no separate right for opening the page. It opens to anybody who holds at least one of the three claims rights:

| Right | What it is called in the grid | What it gives |
|---|---|---|
| `claims.raise` | **Raise an expense claim, for themselves or somebody on their team** | Raise claims, and see their own |
| `claims.handle` | **See every expense claim, ask a question about it, and mark it paid with proof** | The accounts: see every claim, ask, and pay |
| `claims.decide` | **Give the final approval, reject and close expense claims, as well as everything handling them does** | The final approvers |

| Who | Opens it out of the box | Because of |
|---|---|---|
| Owner | Yes, always | The Owner may do everything |
| Admin | Yes | All three rights |
| Overwatch | No, unless they are also on a team | None of the three |
| Pastor | Yes | `claims.raise` and `claims.decide` |
| Team Head | Yes | `claims.raise` |
| Assisting Head | Yes | `claims.raise` |
| Team Coordinator | Yes, as the Team Member they also are | The Team Coordinator column itself says No |
| Team Member | Yes | `claims.raise` |
| Church Member | No | None of the three |
| Signed out | No. A guest who is owed money has [a page of their own](/screens/claim-status) | |

The church can change every one of these cells in [Settings › Access & Privileges](/settings/access-and-privileges), except the Owner's. Each is simply Yes or No: there is no "own team only" choice. A right can also be given to one person or one team by name, on that page or in the card **Who claims go to** at the foot of this one.

**The database enforces all of it.** The page hides what a person may not do, and the database refuses it as well. Claims can only be changed through the database's own functions, and each function checks who is asking.

### Which claims a person sees

| Who | Claims they can read | Bank details |
|---|---|---|
| Whoever raised it | Their own claims | In full |
| Somebody asked for the first approval | The claims waiting for them, and afterwards the ones they approved or refused | Never |
| Whoever holds `claims.handle` or `claims.decide` | Every claim | In full, until they are wiped |
| The person the money is owed to, when somebody else raised it | None. They are told by notification when it is sent, approved or not, and paid | No |

When a first approver reads a claim, the database leaves out the account, the guest's email address, the guest's link and the words the guest agreed to. The day the guest confirmed is still shown. The proof of payment is left out too, because it can show the account.

## Who can do what

These are the settings out of the box.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Key or rule |
|---|---|---|---|---|---|---|---|---|---|---|
| Raise a claim for a team they are on | Yes | Yes | No | Yes | Yes | Yes | Yes | Yes | No | `claims.raise` |
| Raise a claim for any team, or for none | Yes | Yes | No | Yes | No | No | No | No | No | `claims.handle` or `claims.decide`, with `claims.raise` |
| Change a claim, or answer a question | Own only | Own only | No | Own only | Own only | Own only | Own only | Own only | No | Whoever raised it |
| Add a receipt to a claim | Yes | Yes | No | Yes | Own only | Own only | Own only | Own only | No | Whoever raised it, or `claims.handle` or `claims.decide` |
| Share a link to a claim | Yes | Yes | No | Yes | Own, and claims that came to them | The same | Own only | Own only | No | Whoever can read the claim |
| Preview or download the PDF | Yes | Yes | No | Yes | Own, and claims that came to them | The same | Own only | Own only | No | Whoever can read the claim |
| Have a claim emailed to them again | Yes | Yes | No | Yes | Own only | Own only | Own only | Own only | No | Whoever raised it, or sees every claim, with an address listed |
| Accept the tax declaration | Own only | Own only | No | Own only | Own only | Own only | Own only | Own only | No | Whoever raised it |
| Say that a Team Head is not available | No need | Own only | No | Own only | Own only | Own only | Own only | Own only | No | Whoever raised it |
| Give the first approval | Yes | No | No | No | Own team | Own team | No | No | No | Being that team's Head, a category's approver, or the stand-in |
| Give the final approval | Yes | Yes | No | Yes | No | No | No | No | No | `claims.decide` |
| Ask a question | Yes | Yes | No | Yes | Own team | Own team | No | No | No | Either office right, or the first approver while it is with them |
| Reject | Yes | Yes | No | Yes | Own team | Own team | No | No | No | `claims.decide`, or the first approver while it is with them |
| Mark paid, and add proof of payment | Yes | Yes | No | Yes | No | No | No | No | No | `claims.handle` or `claims.decide` |
| Close | Yes | Yes | No | Yes | No | No | No | No | No | `claims.decide` |
| Choose who stands in for a Team Head | Yes | Yes | No | Yes | No | No | No | No | No | `claims.decide` |
| Change the category on somebody's claim | Yes | Yes | No | Yes | No | No | No | No | No | `claims.handle` or `claims.decide` |
| See every claim, and export them | Yes | Yes | No | Yes | No | No | No | No | No | `claims.handle` or `claims.decide` |
| Withdraw their own claim before it is approved | Yes | Yes | No | Yes | Yes | Yes | Yes | Yes | No | Whoever raised it |
| Delete somebody else's claim before it is paid | Yes | Yes | No | Yes | No | No | No | No | No | `claims.decide` |
| Delete a paid or closed claim | Yes | No | No | No | No | No | No | No | No | Owner only |
| Put back a deleted claim, or delete it for good | Yes | Yes | No | Yes | Own only | Own only | Own only | Own only | No | Whoever deleted or raised it, or `claims.decide`. Only the Owner deletes a paid one for good |
| Add, change or hide a category | Yes | Yes | No | Yes | No | No | No | No | No | `claims.decide` |
| Name the final approvers and the accounts | Yes | Yes | No | No | No | No | No | No | No | `app.permissions` |
| See who does each step | Yes | No | No | No | No | No | No | No | No | Owner only |
| List addresses to be emailed at | Yes | Yes | No | Yes | Yes | Yes | Yes | Yes | No | Any of the three rights |

Three rules cut across the table:

- **Nobody deals with a claim they raised or are owed.** An Admin's own claim is approved and paid by somebody else. The Owner is the one exception.
- **Whoever gave the first approval does not give the final one.** Again the Owner is the exception.
- **Whoever approved a claim may also pay it.**

"Team Coordinator" is Yes where the person is a Team Member too, which a Team Coordinator is. An Admin or a Pastor gives the first approval only when they are a Head of the team, are named on the category, or are chosen to stand in.

## What is on the page

From top to bottom. What a person sees depends on which of the three rights they hold, and somebody can hold all three.

### The heading

| What you see | What it does | Who sees it |
|---|---|---|
| **Expense Claims** | The page's name | Everybody |
| **Every claim for money spent for the church: check it, ask about it, approve it, pay it, close it.** | Says what the page is | Whoever sees every claim |
| **Claim back what you spent for the church. Your team approves it first, then the final approvers, and you are told at each step.** | The same, for everybody else | Everybody else |
| **How it works** | Starts a guide of eight steps that points at each part of the form in turn. It opens an empty form to point at, and sends nothing. It is there every time | Whoever may raise a claim |

The guide's steps are headed **Whose claim it is**, **What you spent**, **The receipt**, **More than one thing**, **Where to pay it**, **Confirm it is true**, **Send it** and **Then it is approved and paid**.

While the claims are being read, three grey bars hold the place. If they cannot be read, a red line says so with **Try again** and **Dashboard**.

### Your claims

For whoever may raise a claim.

| What you see | What it does | When |
|---|---|---|
| **Your claims** | Heading | When the form is not open |
| **Raise a claim** | Opens the form in the same place | When the form is not open |
| **Nothing claimed yet.** | The empty state | No claims raised |
| **Group by** | See [Grouping the list](#grouping-the-list). For somebody who sees every claim it is under **Everybody’s claims**, and sets out both lists | More than one claim |
| A list of claims | Each is a [claim card](#a-claim-shut) | When there are some |

The form's box is headed **Raise a claim**, **Change claim 14** or **Claim back purchase request 14**.

Opened from a purchase request that cannot be claimed, the box is headed **Claim it back** and says one of these, with a **Close** button:

- **Purchase request 14 is claimed back already, on expense claim 20.**
- **That purchase request is not here, or it has not been bought yet.**

### Your team's claims to approve

For a Team Head, an Assisting Head, a category's approver or a stand-in who does not see every claim. A Head or Assisting Head always has this section. Anybody else has it only when there is a claim in it.

| What you see | What it does |
|---|---|
| **Your team’s claims to approve** | Heading |
| The claims waiting for this person's first approval | Claim cards |
| **Nothing waiting on you.** | Nothing to approve now |
| **Not waiting on you · 3** | A fold with the claims they have dealt with, or that wait on a question. It opens by itself when a link names one of them |

### Everybody's claims

For whoever holds `claims.handle` or `claims.decide`. It is headed **Everybody’s claims**, or **Claims** for somebody who may not raise one. Their own claims are not listed twice: those are under **Your claims**.

| What you see | What it does | When |
|---|---|---|
| **Export** | Saves every claim this person may read, their own included, as a spreadsheet. See [The spreadsheet](#the-spreadsheet) | There is at least one claim |
| **To do · 4** | The claims waiting for this person. The page opens on it | Always |
| **Asked · 1** | Claims with a question waiting for an answer | Always |
| **All** | Every claim that is not their own | Always |
| A category menu | Narrows the list to **Every category**, one category, or **No category**. A claim with several items is listed under each item's category. A hidden category is offered while a claim still uses it | There is more than one category to choose from |
| **£20 approved and waiting to be paid.** | The total of what is ready to pay | On **To do**, for `claims.handle`, when there is something to pay |
| **Find a claim** | A search box: "Find a claim: who, what for, team or number". The best match comes first, and a small spelling slip is forgiven | More than three claims are listed |

Neither the tab nor the category is remembered between visits. **Group by** is.

What the list says when it is empty: **Nothing waiting on you.** (To do), **No questions waiting on an answer.** (Asked), **No claims yet.** (All), or **No claim matches that.** (a search).

**To do** holds a claim when:

- a link named it when the page was opened, wherever it has got to,
- it is with its team or category, and this person is one of its first approvers,
- somebody has asked for a stand-in, and this person may choose one,
- it is ready for this person to approve, pay or close,
- or this person gives final approvals and the claim still lacks a receipt.

### Grouping the list

**Group by** sets every list of claims on the page out under headings.

| Choice | What it does |
|---|---|
| **Category** | One heading for each category. The page starts on this |
| **Team** | One heading for each team |
| **One list** | No headings |

- Each heading says how many claims are under it and what they come to, such as "3 · £86.20".
- A claim whose items are in different categories is under **More than one category**, once, so no total counts it twice.
- Claims with no category or no team come last, under **No category** or **No team**.
- When everything would go under one heading, there is no heading.
- The choice is kept on that device.

### A claim, shut

Every claim starts as a short card. Press it anywhere to open it, and press the top again to shut it. What was half written inside is kept while the page stays open.

| What you see | What it means |
|---|---|
| The amount | The claim's total |
| A name, or **You** | Who raised it. **You** is used only for somebody who does not see every claim |
| What it is for | The first three items, each with its amount, then "and 2 more items". A claim of one thing says only what it was. A journey says **Mileage** and where it went |
| A small line | Who it is for when that is somebody else, **church card** or **self sponsored**, the category of a single item, the team, and the date it was raised |
| A bar in short pieces | One piece for each step. Green is done. The step it is on is in the app's main colour, orange when there is a question or something is needed from whoever raised it, or red when it was not approved. Grey is still to come |
| A line of words | What it waits for |

The line of words is one of these:

| Words | When |
|---|---|
| **Waiting for your answer** | You raised it and there is a question |
| **Waiting for your receipt** | You raised it, and something has no receipt and no reason |
| **Waiting for your tax declaration** | You raised it, and the declaration is not accepted |
| "Waiting for an answer" | A question is with the raiser |
| "Waiting for Travel approval" | With the approvers of that category |
| "Waiting for Team Head approval" | With the raiser's team |
| "Waiting for final approval" | With the final approvers |
| "Approved, waiting to be paid", or "to be closed" | Approved. Nothing is owed when it only waits to be closed |
| **Paid**, **Closed**, **Not approved** | As they say |

### A claim, open

From top to bottom:

| What you see | What it is | When |
|---|---|---|
| "Claim 14" and its date | Its number, counted up by the database, and the day it was raised | Always |
| A coloured chip | Where it stands. See the table below | Always |
| A line of steps | **Sent**, the category, **Team**, **Final**, then **Paid** or **Closed**. The category's step has the first word of its name when that is short and there is only one, and otherwise says **Category**. An older claim may have a step **Checked**. A step that this claim does not have is left out. A refused claim ends at **Not approved** | Always |
| A sentence under the steps | Who it is with and what they do. It names people, teams, "the Pastors", "the Owner" or "the Admins". When somebody who would usually be asked is left out, it says who and why, such as that they raised it | Always |
| **Share** | Sends the claim's link. See [Sharing a claim](#sharing-a-claim) | Always |
| What it was for, who raised it, who it is for, the category, the team and the day it was spent | The claim's facts. **(a guest)**, **church card** or **self sponsored** is added where it applies | Always |
| **For purchase request 14** | Opens that request | Raised from a purchase request |
| "Updates are emailed to" and an address, with **Copy their status link** | A guest's address, and a button that copies the link to their page | A guest is owed, and an address was given |
| A line saying the guest isn't emailed, because no email was given | Add one with **Change** | A guest is owed, with no address |
| A line saying the guest confirmed their details, with a green tick, or hasn't yet | It isn't needed to pay the claim | A guest is owed. The "hasn't yet" line goes once the claim is paid, closed or refused |
| A numbered list of items, and **Total** | Each item with its date, category, team, amount and receipts. A journey shows the route and how the amount was reached | More than one item, or a journey |
| Receipts | Small pictures, or a tile for a PDF. Press one to open it in a new tab | There are receipts |
| "Receipts emailed to" and names, or "Receipts not emailed to anybody yet" | Who has been sent them, with "you" for the reader and "(2 of 3)" after a name when only some have gone. A green tick means at least one person has them all | There are receipts |
| **Email it to me** | Sends the claim, with every receipt, to the addresses you listed | You listed an address, and you raised the claim or see every claim |
| **Preview PDF** | Shows the claim as a document. See [The PDF](#the-pdf) | Not in a preview of another role |
| **Download PDF** | Saves it as "Expense claim 14.pdf" | Not in a preview of another role |
| **Proof of payment** | Files that show the money went | Added when it was paid, or after. Hidden from first approvers |
| "No receipt:" and the reason | The raiser's words | A reason was given |
| An orange line that begins "No receipt yet." | It can't be approved until there is a receipt or a reason. Other people see "No receipt, and no reason given." and who can put it right | One is missing |
| "Confirmed true by" and a name | A fold with the exact words that were ticked | Always on a claim that carries them |
| "Tax declaration accepted by" and a name | A fold with the exact words | A declaration was accepted |
| An orange line that begins "This claim pays somebody" | **Read and accept it** opens the words, a tick, **Accept** and **Cancel**. Other people see that the claim waits for the raiser to accept it | The declaration is needed and missing. The button is for the raiser |
| The account's name and last four digits, with **Show the bank details** and **Hide** | The sort code and account number stay covered until pressed | For the raiser and whoever sees every claim |
| **The bank details are only for whoever pays it.** | In place of the account | For a first approver |
| **Paid with the church card: nothing to pay back.** or **Self sponsored: nothing to pay back.** | In place of the account | Nobody is owed |
| **Sort code and account number wiped.** | They are gone from the app | 30 days after it is paid or turned down |
| A red box that begins "Not approved:" | The reason | It was refused |
| An orange box with a name, "asks:" and a question | The question | A question is waiting |
| **History** | Everything that happened, with who and when | Always |

The history uses these words: **Raised**, **Changed**, **Receipt added**, **Checked** (on older claims), **Approved for its category**, **Approved for the team**, **Said the Head is not available**, **Chose who stands in**, **Left it with the Head**, **Asked**, **Answered**, **Approved**, **Not approved**, **Paid**, **Proof of payment added**, **Closed**, **Bank details wiped**, **Emailed** and **The email did not go to**. Each has who and when, and the words, reason or names that go with it.

The chips:

| Chip | Colour | In the database |
|---|---|---|
| **Waiting** | Blue | `raised` |
| **Approved by the team** | Blue | `checked` |
| **Question asked** | Orange | `question` |
| **Approved** | Green | `approved` |
| **Paid** | Green | `paid` |
| **Closed** | Grey | `closed` |
| **Not approved** | Red | `rejected` |

A receipt opens through a private link that works for 5 minutes. If it cannot be opened: **That receipt could not be opened. Check your signal and try again.**

### The buttons on a claim

Only the ones a person may use now are there.

| Button | Who | When | Asks for |
|---|---|---|---|
| **Answer** | Whoever raised it | A question is waiting | **Your answer**, needed |
| **Approve for the team** | The team's Head or Assisting Head, the stand-in, or the Owner | It is with the team, and no receipt is missing | Nothing |
| **Approve for Travel** (the category's name) | That category's approvers, the stand-in, or the Owner | It is with that category, and no receipt is missing | Nothing |
| **Approve** | A final approver | The first approvals are in, no receipt is missing, and any declaration is accepted | Nothing |
| **Mark paid** | The accounts or a final approver | Approved, and somebody is owed | **A payment reference, if you like**, and **Add proof of payment** |
| **Close** | A final approver | Paid, or approved when nothing is owed | Nothing |
| **Ask a question** | Whoever it is with, the accounts or a final approver | Waiting, approved by the team, or approved | **What would you like to know?**, needed |
| **Reject** | A final approver, or the first approver while it is with them | Any time before it is paid | **Why is it not approved?**, needed |

What is typed may be up to 1,000 characters. The buttons under the box are **Send the answer**, **Send the question**, **Reject** or **Mark paid**, each with **Cancel**.

Under **Mark paid** the page says who will be emailed the proof, and who will be told without the bank details. The proof is uploaded first. If a file will not go up, the claim is not marked paid, and pressing again does not add the same file twice.

Smaller buttons and links:

| What you see | Who | When |
|---|---|---|
| **Add a receipt**, or **Add a receipt for the claim** when it is a list of items | The raiser, or whoever sees every claim | Not refused or closed |
| **Add a receipt for item 2** | The raiser | An item on a list |
| **Add proof of payment** | The accounts or a final approver, not on their own claim | Paid, and somebody was owed. One file at a time |
| A category menu | The accounts or a final approver | Not refused or closed |
| **Say why there’s no receipt**, or **Change the reason** | The raiser | Until the first approval. Up to 500 characters, then **Save the reason** |
| **Change** | The raiser | Waiting, or a question is open |
| **Withdraw** or **Delete** | See [Deleting a claim](#deleting-a-claim) | |

Each press is answered by a short message:

| After | Message |
|---|---|
| Sending a claim | **Claim sent. It says who it goes to next.** |
| Changing one | **Claim changed**, or **Claim changed. It waits to be approved again.** |
| An approval, a refusal, a payment, closing | **Approved**, **Rejected**, **Marked paid**, **Closed** |
| A question or an answer | **Question sent**, **Answer sent** |
| Adding files | **Receipt added** or "2 receipts added", **Proof of payment added** |
| The smaller changes | **Reason saved**, **Category changed**, **Tax declaration accepted** |
| **Email it to me** | **On its way to your address** or "On its way to your 2 addresses" |
| Somebody to stand in | **The final approvers have been told**, **They have been asked to approve it first**, **Left with the Head it is with** |

### Sharing a claim

**Share** is on every open claim, for everybody who can see it.

- On a phone it opens the phone's own share sheet, with "Expense claim 14" and the link. Nothing else about the claim goes with it: not the amount, what it was for or who raised it.
- On a computer it copies the link and says **Link copied. It opens this claim for anybody who can already see it, once they are signed in.**
- If the browser will not copy it, the page says **This browser would not copy it. Here is the link, to copy by hand:** and shows the link.

Whoever follows the link signs in if they need to, and the page then goes to that claim. It is open and every other claim is shut, also for somebody who was on the page already. Nothing half written in the others is lost.

The link lets nobody in. Somebody who may open the page but not see that claim reads **The expense claim that link was for isn’t one you can see. It is for other people, or it has been deleted. Ask whoever sent you the link.** Somebody who may not open the page at all goes to the Dashboard.

### When the Team Head is away

A panel on the claim itself, while it waits for a first approval.

| What you see | What it does | Who sees it |
|---|---|---|
| **Is the Team Head not available?** | Opens a box for the reason. With a category's approvers, their category is named instead | Whoever raised it, but not the Owner. Only while the claim is **Waiting**, and nobody has been asked for or chosen yet |
| A box for the reason | Needed, up to 500 characters. The example is "Like: both are away until the 14th" | After pressing it |
| **Suggest somebody, if you like** | Finds a person by name. Not needed | The same |
| **Tell the final approvers** | Sends it. **The final approvers choose who approves it first. Your suggestion helps them; it does not decide it.** | The same |
| Who said it, the reason and the suggestion | Reads out the request | Everybody who can read the claim, until it is settled |
| **Ask** and the suggested name | Chooses the person who was suggested | A final approver |
| **Choose who stands in**, or **Choose somebody else** | Finds a person by name, then **Ask them to approve it first** | A final approver |
| **I’ll approve it first** | The final approver gives the first approval. Somebody else then gives the final one | A final approver other than the Owner, once the raiser has asked |
| **Leave it as it was** | Turns the request down, or takes the stand-in off. The raiser can then ask again | A final approver, when there is a request or a stand-in |

### The form

A red mark shows what is needed. The fields, in order:

| Field | Kind | Needed | Notes |
|---|---|---|---|
| **Team** | Menu | Yes, for anybody on a team who does not see every claim. Yes for everybody when somebody on the team is owed | Your own teams. Every team, for whoever sees every claim. Under it the page says who the claim goes to first, by name. Filled in already for somebody on one team. Changing it puts **Who is owed** back to **Me** when a person on the team had been chosen |
| **Who is owed** | Menu, with a search box when it is long | Starts at **Me** | **Me**, **Church card**, **Self sponsored**, the people on the team (**On the team**), and people on the guest list (**Guests**). The search box is there when there are more than eight |
| **Their email (optional)** | Email | No | Only for a guest. Filled in with the address used for them last time |

Who a claim can be owed to:

| Choice | What it means |
|---|---|
| **Me** | You spent it and want it back |
| **Church card** | The church has paid already. Nobody is owed, so no bank details are asked for |
| **Self sponsored** | You paid and do not want it back. No bank details are asked for |
| Somebody on the team | They are told when it is sent, when it is approved or not, and when it is paid. They do not need to open the page |
| A guest | Somebody on the guest list with no account. You are told at each step, and they are emailed if you gave an address |

A Team Member cannot claim for a Head or Assisting Head of the team. Another Head of the team can, and so can whoever sees every claim.

Opened from a purchase request, the form says **Filled in from what was bought. Check it, and say where to pay you.** The team is the request's and cannot be changed. If a receipt could not be copied from the request, the form says so.

Then the item. One item is one thing bought:

| Field | Kind | Needed | Limits |
|---|---|---|---|
| **Category** | Menu | Yes, when the church has any | The categories that are not hidden |
| **Amount** | Pounds, like 12.50 | Yes | 1p to £100,000 |
| **Spent on** | Date | Yes | Starts at today. Not in the future |
| **What it was for** | Text | Yes | 500 characters |
| **Team** | Menu | No | Only on a list of items or a journey, for somebody with more than one team to choose from: **Same as the claim**, or another team |
| **Receipts or screenshots** | Files | A receipt, or a reason | Up to 5 for an item: photos, screenshots or PDFs. A cross takes off a file that has not been sent. One that is already on the claim cannot be taken off here |
| **Why there is no receipt** | Text | Yes, when there is no receipt and the category expects one | 500 characters |

**Add another item** puts a second purchase on the claim. **Add a journey** adds a drive, paid by the mile. It is not offered for **Church card** or **Self sponsored**. Each item then has its own box with **Take off**, and **Total** is shown under them. A claim holds up to 20 items, 25 receipts when it is sent, and £100,000 in all.

A journey asks for:

| Field | Kind | Needed | Limits |
|---|---|---|---|
| **Category** | Menu | Yes, when the church has any | Starts at a category with "travel", "mileage" or "transport" in its name |
| **From** and **To** | Text | Yes | 120 characters each |
| **Miles, one way** | Number | Yes | More than 0, up to 1,000, with one decimal place |
| **There and back** | Tick | No | Counts the miles twice |
| **Date** | Date | Yes | Not in the future |
| **Vehicle** | Menu | Starts at a car | **Car or van**, **Motorcycle**, **Bicycle** |
| **Passengers** | Menu, none to 8 | No | Cars and vans only: people on church business with you |
| **What it was for** | Text | Yes | 500 characters |

Before the miles are given, a line says the rate, such as **Paid at 45p a mile, and 5p a mile for each passenger.** Then it shows the amount and how it was reached, such as "12 miles at 45p", as you type. For a car or van it adds the lower rate past a number of miles in the tax year. A journey needs no receipt.

**Pay it into**, unless nobody is owed:

| Field | Needed | Limits |
|---|---|---|
| **Name on the account** | Yes | 70 characters |
| **Sort code** | Yes | Six digits. The dashes are put in for you |
| **Account number** | Yes | Eight digits |

Under them: **Seen only by you and whoever deals with claims. The sort code and account number are wiped 30 days after it is paid or turned down.**

**Tax declaration** shows when a guest is owed, or when the category pays somebody for their time. It says that:

- the person paid is not employed by the church, and this is not a wage,
- the church will not take Income Tax or National Insurance off it,
- the person paid is responsible for telling HMRC and paying any tax due,
- the church keeps a record and may give it to HMRC if asked.

If somebody else is being paid, the raiser shows them the words and ticks once they agree. The tick is **I accept this declaration**, or says that the person agrees and that you accept it. Once it is accepted it is not asked for again.

Last comes a tick that the claim is true: the money was spent on church business, and is not being claimed anywhere else. The words change for somebody else's money ("as far as I know"), the church card and self sponsored. The claim keeps the words, who ticked them and when.

The buttons are **Send the claim** (**Sending…** while it goes) and **Cancel**. When changing a claim, the button is **Save the changes** (**Saving…**).

#### What the form says when something is wrong

Nothing is marked until you press the button. Then a red list headed **Not sent yet:** or **Not saved yet:** names each problem. Press a line to go to its field, which has a red ring. With several items, a line starts with "Item 2:".

| Field | What it says |
|---|---|
| Team | **Choose the team it was for: its Head approves it first.** or **Choose the team, to claim for somebody on it.** |
| Category | **Choose what kind of claim it is.** |
| Amount | **The amount is missing.** or **That is not an amount the app can read: write it like 12.50, up to £100,000.** |
| From, To | **Say where the journey started.** or **Say where the journey went.** |
| Miles | **The miles are missing.** or **Give the miles one way as a number, like 12 or 12.5, up to 1,000.** |
| Date | **The date is missing.** or **The date cannot be in the future.** |
| What it was for | **Say what it was for.** or **Say what the journey was for.** |
| No receipt | **There is no receipt: add one, or say why there isn’t one.** |
| Total | **A claim comes to £100,000 at most: send the rest as another claim.** |
| Receipts | **Send up to 25 receipts with one claim: add the rest from the claim once it is sent.** |
| Wrong kind of file | The file's name, then **only photos, screenshots and PDFs.** |
| Name on the account | **The name on the account to pay into is missing.** |
| Sort code | **The sort code is missing.** or **A sort code is six digits, like 12-34-56.** |
| Account number | **The account number is missing.** or **An account number is eight digits.** |
| Guest's email | **That email address doesn’t look right: like name@example.com.** |
| Declaration | **Accept the tax declaration: whoever is paid looks after their own tax.** |
| The last tick | **Tick to confirm the claim is true.** |
| A journey on a church card claim | **A journey is paid back by the mile, so it can’t go on a church card claim. Take it off, and send it as a claim of its own.** On a self sponsored claim it names that instead |

#### Changing a claim

The same form, with what was sent already in it. The team cannot be changed. **Who is owed** can only move between the same person, **Church card** and **Self sponsored**, and is not shown for a guest's claim. The tick that it is true is asked for again. A receipt that belonged to an item you take off stays on the claim.

If the claim had been approved before a question was asked, an orange line says that saving sends it back to be approved again.

### Recently deleted

A fold with claims this person may put back. It is not there when there are none. Each line has the claim's number, amount and what it was for, when and by whom it was deleted, and until when it is kept.

| Button | What it does |
|---|---|
| **Put back** | Brings the claim back with its number, items, receipts and history. The message is **Put back** |
| **Delete for good** | Asks once: "The claim, its history and its receipts go. It cannot be put back after this." Then **Deleted for good** |

See [Recently deleted](/data/recently-deleted).

### The PDF

**Preview PDF** opens a sheet headed "Expense claim 14" that shows each page as a picture, with **Download PDF** at the bottom. The document holds:

1. the amount and where it stands,
2. what it was for, or each item in turn,
3. who confirmed it is true,
4. who gave each approval and who paid it,
5. the account to pay into, as far as this reader may see it,
6. the receipts by name, the tax declaration and a guest's own confirmation,
7. the history,
8. each receipt, on a page of its own.

Receipts are put in up to 12 MB together, and the first 10 pages of any one PDF. When some receipts do not fit, the document says how many are only on the claim in the app. If it cannot be drawn: **The PDF could not be shown. Try again in a moment.** or **The PDF could not be made. Try again in a moment.**

### Who claims go to

A fold for whoever may give rights out (`app.permissions`). It holds two lists. Each is one line until it is pressed, such as **2 teams, 1 person** or **Nobody yet**, with "not saved yet" added while a change waits.

| Inside an open list | What it does |
|---|---|
| A few sentences | What being on the list lets somebody do and see |
| A row for each team or person, marked **Team** or **Person**, with **Remove** | Takes it off the list. An empty list says **Nobody yet.** |
| **Add a team…** | A menu of the teams that are not on it. It reads **Every team is added** when none are left |
| **Add a person…** | Type part of a name, then press **Add** and the name. **Nobody else by that name.** when nothing is found |
| An orange line that begins "Nobody is named here." | Who is asked instead while the list is empty: the last column of the table below |

Nothing changes until **Save** at the foot, which saves both lists. Until then **What saving would do** names who would gain the right and who would lose it.

| List | The right it gives | With nobody named |
|---|---|---|
| **Final approvers** | `claims.decide` | The Pastors are asked, or the Owner and the Admins if no Pastor may |
| **Accounts** | `claims.handle` | A Pastor who may is asked to pay, or the Owner and the Admins |

These are the same lists that [Access & Privileges](/settings/access-and-privileges) shows for the two rights.

### Categories

A fold for whoever holds `claims.decide`. Each category is one line with these marks:

| Mark | Meaning |
|---|---|
| **Receipt needed** or **No receipt needed** | Whether a claim must have a receipt, or a reason for none |
| **Tax declaration** | It pays somebody for their time |
| "Approved first by" and names | It has approvers of its own |

**Edit** opens one category, and **Add a category** opens an empty one:

| Field | Kind | Notes |
|---|---|---|
| **Name** | Text, needed | Up to 40 characters. If it is empty: **Give the category a name.** If it is taken, the page says there is already a category with that name. Capitals make no difference |
| **Needs a receipt** | Switch | On for a new category. Turn it off for something like an honorarium (a thank-you payment) |
| **Pays somebody for their time** | Switch | Off for a new category. Asks for the tax declaration |
| **Who approves it first** | The switch **The Pastors**, then teams and people | Any one of them is enough. A person named must be able to raise claims or see them all. For a team, its Head and Assisting Heads are asked, or everybody on it while it has no Head. Up to 50 teams and 50 people |

The buttons are **Save** or **Add it**, **Cancel**, and **Hide from new claims**. A hidden category goes under **Hidden (1)** with **Show again**. A category is never deleted, so every claim keeps the one it was given. Only one can be open for editing at a time. If a change does not go through: **The category could not be saved.**, **The category could not be added.** or **That could not be changed.**

### Email me about claims

A fold where a person lists up to five addresses of their own. It is not shown in a preview of another role. Nobody else sees the list.

| What you see | What it does |
|---|---|
| An address box and **Add** | Adds one. A wrong one gets **That is not an email address.** The box goes once there are five |
| An address with a cross | The cross takes it off |
| **Send a test** | Sends a test notification to the bell, the phone and every address. Once every 2 minutes. It shows once there is an address |

The messages are **Address added**, **Address taken off**, and **Test sent to that address** or "Test sent to all 2 addresses". If it fails: **The addresses could not be saved.** or **The test could not be sent.**

### Who does what, and who is emailed

A fold only the Owner sees, and not in a preview. It lists the four steps (category approvers, Team Head, final approvers, accounts) with the real people who hold each one now and where they have it from. It is read when the fold is opened, so with no signal it says **This needs a signal. It loads as soon as there is one.**

| What you see | What it means |
|---|---|
| **1. Category approvers** | A line for each category that has its own: the category, then where its approvers have it from. **Nobody yet, so this does not hold a claim up.** when that comes to nobody. **No category has its own approvers, so every claim starts with the Team Head.** when there are none |
| **2. Team Head** | Each team with its Head and Assisting Heads. **No Head yet** lists the teams without one: **Their claims go straight to the final approvers.** |
| **3. Final approvers** and **4. Accounts** | The names under where they have the right from: **By name**, a team, **Pastors**, **By their role**, **Owner** or **Admins** |
| **May too, not emailed** | People who may take the step but are not asked |
| An orange line, **Nobody on a list may do this yet, so it goes to whoever else may.** | The step has only the Owner and Admins |
| **Who is emailed, and when** | A line for each moment: a claim is sent, a first approval, a Team Head is away, a question, approved, not approved, paid or closed, every notification (whoever listed an address), and a guest owed the money |

### The spreadsheet

**Export** makes `expense-claims-` and the date, an Excel file with three sheets, and it downloads. Somebody who may email exports is asked what to do with the file first: see [Emailing a file](/data/exports#emailing-a-file).

| Sheet | One row for each | Holds |
|---|---|---|
| **Expense claims** | Claim | Who raised it, who is owed, team, date, category, amount, status, who approved and paid it, the payment reference, receipts, declaration, proof |
| **Items** | Item | Date, kind, what for, the journey and its rate, category, team, amount, status |
| **By category** | Category | How many claims, and the money that is paid, approved and to pay, waiting, not approved, and self sponsored |

It never holds a sort code or a full account number: only the name on the account and the last four digits. If it fails: **The spreadsheet could not be made.**

## How it works

### The life of a claim

```mermaid
flowchart TD
  A["Raised: Waiting"] --> B{"Anybody to approve it first?"}
  B -->|"Yes"| C["First approval"]
  C --> D["Approved by the team"]
  B -->|"No"| E["Final approval"]
  D --> E
  E --> F["Approved"]
  F --> G{"Is anybody owed?"}
  G -->|"Yes"| H["Marked paid"]
  H --> I["Closed"]
  G -->|"No, card or self sponsored"| I
  C -->|"Refused"| J["Not approved"]
  E -->|"Refused"| J
```

- A refusal is final. The raiser can send a new claim.
- An approved claim can still be refused, until it is paid.
- Closing is a last look by a final approver. Nothing more is done with a claim after it, except that the Owner may still delete it.

### Who gives the first approval

The database works this out each time, from the lists as they are now.

```mermaid
flowchart TD
  A["A claim is sent"] --> B{"Does a category on it have approvers of its own?"}
  B -->|"Yes"| C["One of that category's approvers says yes"]
  C --> D{"Another such category on the claim?"}
  D -->|"Yes"| C
  D -->|"No"| E{"Does the claim's team have a Head who can approve it?"}
  B -->|"No"| E
  E -->|"Yes"| F["The Head or an Assisting Head says yes"]
  E -->|"No, or the raiser leads the team"| G["Straight to the final approvers"]
  F --> G
```

- A category's approvers are the teams, people and Pastors it names. One yes is enough for each category.
- The raiser and the person who is owed are always left out. So is a blocked account.
- If that leaves nobody for a stage, the stage is skipped and does not hold the claim up.
- If the same person is asked for two stages in a row, one press gives both.
- If a category's approver says yes and there is no Team Head to ask after them, that counts as the first approval. Somebody else must give the final one.

### The final approval, paying and closing

```mermaid
flowchart TD
  A["The first approvals are in"] --> B{"A receipt or a reason for every item?"}
  B -->|"No"| C["The raiser adds one"]
  C --> B
  B -->|"Yes"| D{"Tax declaration needed and missing?"}
  D -->|"Yes"| E["The raiser accepts it"]
  E --> F["A final approver approves"]
  D -->|"No"| F
  F --> G["The accounts, or a final approver, pays it at the bank"]
  G --> H["Mark paid, with a reference and proof"]
  H --> I["The record is emailed"]
  I --> J["A final approver closes it"]
```

The app does not move money. Somebody pays from the church's bank, then presses **Mark paid**. A missing receipt stops the first approval as well as the final one. A missing declaration stops only the final one.

### Questions, and changing a claim after one

```mermaid
flowchart TD
  A["Waiting, approved by the team, or approved"] --> B["Somebody asks a question"]
  B --> C["The raiser is told"]
  C --> D{"What do they do?"}
  D -->|"Answer"| E["Back to where it was before the question"]
  D -->|"Change the claim"| F{"Was it approved already?"}
  F -->|"No"| G["Still waiting for an answer"]
  F -->|"Yes"| H["Every approval is cleared"]
  H --> I["Once answered, it starts again at Waiting"]
  G --> E
```

- A claim can be changed while it is waiting or has a question open, and only by whoever raised it. Once its team has approved it, a question has to be asked first. A claim that has only been approved for a category is still waiting, so it can still be changed.
- Changing the items clears any category approvals, because the money may now be for something else.
- The history says that the amount or items changed. When the account changed it says only that, never the details.

### When a Team Head is away

```mermaid
flowchart TD
  A["The raiser says the Head is not available"] --> B["The final approvers are told"]
  B --> C{"What does one of them choose?"}
  C -->|"A person"| D["That person is asked for the first approval"]
  C -->|"I’ll approve it first"| E["That final approver gives it"]
  C -->|"Leave it as it was"| F["It stays with the Head"]
  D --> G["Somebody else gives the final approval"]
  E --> G
```

The person chosen must be able to raise claims or see them all, and cannot be the raiser or the person owed. The Head can still approve it as well. If the request is turned down, the raiser is told whom it stays with. A stand-in is for one stage only. When the claim moves on to the next category, or to the team, the stand-in is cleared.

### Sending a claim with its receipts

```mermaid
sequenceDiagram
  participant R as Raiser
  participant D as Database
  participant A as Approvers
  R->>D: The claim and its items
  D->>D: Keeps it, and tells nobody yet
  R->>D: Each receipt, one by one
  R->>D: Everything is up
  D->>A: Bell, phone and email, with the receipts
```

The claim is held back so that the first email carries the receipts. If the phone loses its signal halfway, a job that runs every 5 minutes sends out any claim held for more than 5 minutes.

Photos are made smaller first: 1,600 dots on the longest side, saved as a JPEG. A file can be up to 5 MB, and a claim holds up to 30 files.

### Mileage

The app works out what a journey is paid. These are the numbers out of the box, and each is a setting:

| Vehicle | Rate a mile |
|---|---|
| Car or van, first 10,000 miles in a tax year | 45p |
| Car or van, after that | 25p |
| Each passenger, on top | 5p |
| Motorcycle | 24p |
| Bicycle | 20p |

The tax year runs from 6 April to 5 April. Miles are counted for each person owed, over all their claims that were not refused. A journey that crosses the line is split. A claim keeps the amount it was worked out at, even if a rate changes later.

### A claim from a purchase request

A bought request can be claimed back once. The form starts with its team, what was paid, the day and copies of its receipts. It can be raised by whoever asked for the item, sent the request, bought it or is responsible for it, or by the Owner. They need not be on that team. A self sponsored purchase cannot be claimed back. If the claim is refused, the request can be claimed again.

### A claim for a guest

A guest is somebody on the guest list with no account. The tax declaration is always needed for one. If an address was given, they are emailed a link to [their own status page](/screens/claim-status), where they can check and confirm their details. Their confirmation never holds up a payment.

### Deleting a claim

| Who | When they may |
|---|---|
| Whoever raised it | While it is waiting, approved by the team, or has a question open |
| A final approver | Anybody else's, until it is paid. Not one they are owed, and not a church card or self sponsored claim once it is approved |
| Owner | Always |

The page asks first, under **Withdraw claim 14?** or **Delete claim 14?**. It says how long the claim is kept, that its history and receipts go with it, who will be told, and, if it applies, that nobody has every receipt by email yet. The buttons are **Withdraw the claim** or **Delete the claim**. It then says **Claim withdrawn** or **Claim deleted**, with **Undo** for 10 seconds. The claim goes to **Recently deleted**. The people who may put it back are whoever deleted it, whoever raised it, the final approvers and the Owner. Only the Owner can delete a paid claim for good.

## What it tells people

A claims message goes to the bell and to the person's phone. The person who did the thing is never told about it. Pressing a message opens the claim. In the words below, "14" and "£20" are examples.

"The reviewers" are whoever the claim is with for a first approval. Once it is past that, or has none, they are everybody who holds `claims.handle` or `claims.decide`.

| When | To whom | What it says |
|---|---|---|
| A claim is sent | Its first approvers, or whoever holds either office right when there are none | "New expense claim 14: £20 from" and a name, "for you to approve first" when it is, and what it was for |
| The same | The person owed, if they have an account and did not raise it | Who claimed £20 back for them |
| The same | The raiser, only if they listed an address | "Your expense claim 14 (£20) has been sent. You will be told at each step." |
| A category approves it | The raiser | Which category, by whom, and who it is now with |
| Its category is changed, and that moves it to other approvers | Those approvers | Claim 14 "was changed and is now for you to approve." |
| The same | Whoever is next | It "is now for you to approve", or "needs your final approval" |
| The team approves it | The raiser | "It is now with the final approvers." |
| The same | Final approvers | It "needs your final approval" |
| A question is asked | The raiser | Who has a question, and the question |
| It is answered | Whoever asked | Who answered, and the answer |
| Final approval | The raiser | "Claim 14 (£20) was approved by" and a name |
| The same | The person owed | "The claim for your £20 was approved." |
| The same | The accounts | It "is approved and ready to pay", or there is nothing to pay back |
| It is refused | The raiser, with the reason. The person owed, without it | It "was not approved" |
| It is paid | The person owed | "£20 has been paid to the account ending" and four digits |
| The same | The raiser, when somebody else was owed | It has been paid |
| The same | Final approvers | Who paid it, and that it "is ready to close" |
| A card or self sponsored claim is closed | The raiser | It is closed, and why nothing was owed |
| Proof is added | The raiser | "Proof of payment was added to claim 14." |
| The raiser changes it | The reviewers | "Claim 14 (£20) from" a name "was updated". This covers an added receipt, a reason, the declaration and a guest's email too. At most once every 10 minutes for a claim, and not in the first 10 minutes after it was sent |
| It is changed after an approval | The reviewers | It needs approving again once the question is answered |
| It is withdrawn | The reviewers | Who withdrew it |
| Somebody else deletes it | The raiser | Who removed it |
| It is put back | The raiser, or the reviewers when the raiser did it | Who put it back |
| A Head is said to be away | Final approvers | Who says so, and "Choose who approves it first." |
| A stand-in is chosen | The stand-in, and the raiser | Who asked, and who will give the first approval |
| The request is turned down, or the stand-in taken off | The raiser | "Your claim 14 stays with" and names, "for its approval." |
| A guest confirms, or says something is wrong | The raiser and the reviewers | What they said |
| **Email it to me** is pressed | The person who pressed it | "A copy of expense claim 14 (£20), as you asked." |
| **Send a test** is pressed | The person who pressed it | "A test of expense claim emails. If this reached your inbox, claims will too." |

### Emails to people in the app

| Who | Which claims messages they are emailed |
|---|---|
| Somebody who listed addresses on this page | Every one, to every address they listed |
| Somebody who listed none | Only when the claim is with them now, or it is the answer (approved or not) to a claim they raised. It goes to the address on their account. A message that a claim was only updated is not emailed to them |

The subject gives the claim's number, the amount, who raised it and where it stands. The email holds what the notification said, the claim's facts, the claim as a PDF, and the button **Open Expense Claims**. Receipts are attached up to 10 MB, and each receipt is sent once to each person.

Somebody who is sent [the record](#the-record-once-it-is-paid) at the same moment gets that one email, not two.

**Email it to me** sends every receipt again. It works once every 2 minutes.

### The record, once it is paid

When a claim is paid, when a card or self sponsored claim is closed, and when proof is added to a paid claim, a fuller email goes out. Its subject begins "Paid: expense claim 14", "Closed: expense claim 14" or "Proof of payment for expense claim 14".

| Who | What they get |
|---|---|
| Everybody on the final approvers' list, and the raiser | The whole record, with the claim and the proof of payment |
| Everybody the claim came to for a first approval, whether or not they were the one who approved it | The same facts without the account or the proof. Not sent when only proof is added |
| Whoever gave the final approval, if they are not on the list | The same as a first approver |

The account is shown as its last four digits. If the setting **Bank details in claim emails** is **Nothing**, that is left out too.

It lists the amount, who raised it, who was paid, the team, what it was for, and who gave each approval and paid it. The button is **Open the claim**. The claim's history then says who it was emailed to, and names anybody the email did not go to.

### Emails to a guest

Only when an address was given. Every one but the last has a link to [their status page](/screens/claim-status).

| When | What it says | Attached |
|---|---|---|
| It is sent, put back after being deleted, or an address is added or changed | Who sent a claim for them, with **Check and confirm your details** | A copy of the claim |
| Approved | "Your expense claim has been approved." | A copy of the claim |
| Paid | "Your expense claim has been paid.", and the account's last four digits | A payment confirmation |
| Not approved | "Your expense claim was not approved.", and who can tell them more | Nothing |
| Withdrawn or deleted before it was paid, closed or turned down | "Your expense claim has been withdrawn." No link | Nothing |

Emails go through the service Resend, with the secrets `RESEND_API_KEY` and `REGISTRATION_FROM`. All the app's emails are listed in [Emails](/messages/emails).

## What is kept, and for how long

The tables are described in [the claims part of the database](/database/claims).

| What | Table | How long |
|---|---|---|
| The claim | `expense_claims` | Until somebody deletes it |
| Its items | `expense_claim_items` | With the claim |
| Which files it has | `expense_claim_files` | With the claim |
| Its history | `expense_claim_events` | With the claim |
| Sort code and account number | `expense_claims` | Wiped 30 days after it is paid or turned down, by a job each night at 03:15 ([UTC](/start/words#keeping-and-clearing)). The account's name and last four digits stay |
| Categories | `expense_claim_categories` | For good. They can be hidden |
| Addresses people listed | `expense_claim_email_to` | Until they take them off |
| Which receipts went to whom by email | `expense_claim_file_emails` | With the claim |
| Copies people asked for | `expense_claim_copies` | With the notification |
| Emails to guests | `expense_claim_payee_news` | 30 days. Older ones are cleared when the next guest email is written |
| The record emails | `staff_mail` | 30 days |
| Deleted claims | `recycle_bin` | 30 days out of the box, then removed by a job each night at 03:50 (UTC) |
| Receipts and proof | The private file store `expense-receipts` | With the claim |

When a deleted claim's time runs out, its files are cleared the next time a final approver opens this page.

A claim is not removed by age. To keep a copy outside the app, use **Export** or **Download PDF**. See [How long things are kept](/data/how-long-things-are-kept) and [Files](/data/files).

## Settings that change this page

These are in [Settings › Page by Page](/settings/page-by-page), under Expense Claims, unless it says otherwise.

| Setting | Out of the box | What it does |
|---|---|---|
| **Bank details in claim emails** | **Name and last four digits** | How much of the account an email shows to whoever deals with claims. The others are **Full details** and **Nothing**. Full details then stay in every inbox they reach, and are not wiped from there |
| **Mileage by car or van** | 45p | 1p to 100p |
| **Car miles a year at that rate** | 10,000 | 500 to 20,000 |
| **Mileage after that** | 25p | 1p to 100p |
| **Each passenger** | 5p | 0p to 20p |
| **Mileage by motorcycle** | 24p | 1p to 100p |
| **Mileage by bicycle** | 20p | 1p to 100p |
| **Deleted things can be put back for**, in [Settings › General](/settings/general) | 30 days | 1 to 90 days. It covers everything in Recently deleted, not only claims |
| The three claims rights, in [Access & Privileges](/settings/access-and-privileges) | See above | Who raises, pays and approves |

The categories, the final approvers, the accounts and your own email addresses are set on this page itself.

The 30 days before bank details are wiped, and the limits on items, files and amounts, are fixed in the code.

## When something goes wrong

| What happens | What the page does |
|---|---|
| Some receipts would not upload | The claim is still sent. The message names the files, and you add them from the claim |
| The tax declaration did not save | The claim is sent. The message asks you to accept it again on the claim |
| The guest's email did not save | The claim is sent. The message says to add it with **Change** |
| The phone lost its signal after sending | The claim is announced within about 5 to 10 minutes, with whatever arrived |
| A file is over 5 MB | It does not go up. When it is added to a claim already sent, the page gives its name and **is over 5 MB.** While sending, it is named with any others that would not upload |
| Somebody else approved, paid or refused it first | The database refuses the second press with a sentence, such as **Only a waiting claim is approved.** The list then shows where the claim has got to |
| You try to deal with your own claim | **Somebody else has to deal with a claim of your own.** |
| You gave the first approval and press for the final one | **You gave the first approval, so somebody else gives the final one.** |
| **Email it to me** is pressed twice | **It went a moment ago; give it a minute to arrive.** |
| **Send a test** is pressed twice | **A test went a moment ago; give it a minute to arrive.** |
| A sixth address is added | **Five addresses at most.** |
| Somebody other than the Owner deletes a paid claim for good | **A claim that was paid is the church's record, and only the Owner can delete it for good.** |
| A claim was put back already, by somebody else | **It is already back.** |
| An email could not be sent | It is tried up to three times when the email service is busy or does not answer. A record email that was never picked up is tried again every 5 minutes for a day. Then the failure is in [App Health](/settings/app-health) |
| A deleted claim cannot be put back from **Undo** | **It could not be put back from here. Find it under Recently deleted.** |
| Anything else is refused | A red line in the claim or the form gives the reason, and what you typed is kept. With no reason to give it says what failed: **That did not go through.**, **The claim could not be sent.**, **The receipt could not be added.**, **The proof could not be added.**, **The reason could not be saved.**, **The declaration could not be saved.**, **The category could not be changed.**, **It could not be emailed.** or **The claim could not be removed.** |

Another person's step, answer or receipt shows on an open page by itself. See [Live updates](/database/live-updates).

## Where it lives in the code

- `frontend/src/pages/ExpenseClaimsPage.tsx`
- `frontend/src/components/ExpenseClaimForm.tsx`
- `frontend/src/components/ExpenseClaimCard.tsx`
- `frontend/src/components/RequestTile.tsx`
- `frontend/src/components/ShareLink.tsx`
- `frontend/src/components/ClaimStandIn.tsx`
- `frontend/src/components/ClaimCategoriesCard.tsx`
- `frontend/src/components/ClaimListsCard.tsx`
- `frontend/src/components/GrantListsCard.tsx`
- `frontend/src/components/ClaimEmailsCard.tsx`
- `frontend/src/components/ClaimPdfPreview.tsx`
- `frontend/src/components/ApprovalBreakdownCard.tsx`
- `frontend/src/components/RecentlyDeleted.tsx`
- `frontend/src/lib/expenses.ts`
- `frontend/src/lib/approvals.ts`
- `frontend/src/lib/guides.ts`
- `frontend/src/lib/recycleBin.ts`
- `frontend/src/lib/shareLink.ts`
- `frontend/src/lib/sortCode.ts`
- `frontend/src/lib/useNamed.ts`
- `supabase/functions/push-notify/index.ts`
- `supabase/functions/push-notify/claimPdf.ts`
- `supabase/functions/push-notify/payee.ts`
- `supabase/functions/push-notify/staffMail.ts`
- `supabase/migrations/0434_self_sponsored.sql`
