---
title: Purchase requests
description: Where a team asks for something to be bought, and where it is checked, approved, bought and claimed back.
sidebar:
  order: 40
---

This page is for asking the church to buy something. A team sends a request. The Team Head checks the price, a Secondary Approver approves it, and the Purchasing Team buys it. Every step, question and file stays on the request.

The address is `/purchases`. In the menu it is **Purchase Requests**, under **Giving & Finance**. If the church renames the menu entry, the page's heading follows.

`/purchases?request=<id>` goes to one request and opens it, with every other request shut. **Share**, notifications, emails and the [Dashboard](/screens/dashboard) use this.

These words are used on this page:

| Word | What it means |
| --- | --- |
| Request | One thing a team wants bought, with its own number |
| Wish | Something on a team's wishlist that has not been sent as a request. Wishes are on the [team's inventory](/screens/inventory-team) |
| Secondary Approver | Somebody who gives the second approval, after the price is checked |
| Purchasing Team | Whoever buys what has been approved |
| Church Office | Whoever is sent the receipt and the details once it is bought |
| Self sponsored | The person pays for it and does not want the money back |

## Who can open it

The page has no cell of its own in Access & Privileges. It opens to anybody who holds one of the five rights a request needs, for the whole church or for a team they are on, and to anybody named on a request that was sent.

| Kind of person | Out of the box | Why | Can the church change it? |
| --- | --- | --- | --- |
| Owner | Yes | The Owner has everything | No |
| Admin | Yes | Holds all five rights | Yes |
| Overwatch | Yes, to read only | The page is open in [Overwatch](/settings/overwatch) | Yes, with the page's switch there |
| Pastor | Yes | Holds `buy.approve` | Yes |
| Team Head | Yes | Holds `inv.purchase_ask` and `inv.purchase_decide` for their team | Yes |
| Assisting Head | Yes | The same as a Team Head | Yes |
| Team Coordinator | Yes, as the Team Member they are | Coordinating by itself gives none of the five rights | Yes |
| Team Member | Yes | Holds `inv.purchase_ask` for their team | Yes |
| Church Member | No | Holds none of the five rights | Yes |
| Signed out | No | The page needs an account | No |

The five rights, and what each gives:

| Right | What it gives | Who has it out of the box |
| --- | --- | --- |
| `inv.purchase_ask` | Ask for something for a team, and read that team's requests | Admins for every team. Team Heads, Assisting Heads and Team Members for their own |
| `inv.purchase_decide` | Read a team's requests, correct one before its price is checked, and check the price for a team they lead | Admins for every team. Team Heads and Assisting Heads for their own |
| `buy.approve` | Read every request that has been sent, and give the second approval | Admins and Pastors |
| `buy.purchase` | Read what is being bought or has been bought, and buy it | Admins |
| `buy.office` | Read what has been bought | Admins |

A right can also be given to one team or one named person. See [How rights work](/access/how-rights-work).

Being named on a request that was sent, as responsible for it or as whoever asked, opens the page too, and shows the requests they are named on. Anybody else the page is closed to is taken to the Dashboard.

### Which requests a person sees

The database decides this for each request. The page only shows what the database hands over.

| Person | Sees |
| --- | --- |
| Whoever asked for it, sent it, or is responsible for it | That request |
| Anybody with `inv.purchase_ask` or `inv.purchase_decide` for a team | That team's requests |
| Anybody with `buy.approve` | Every request that has been sent |
| Anybody with `buy.purchase` | Requests being bought, and bought ones |
| Anybody with `buy.office` | Bought ones |
| Overwatch | Every request that has been sent. Overwatch by itself only reads |
| A blocked account | None |

## Who can do what

**Yes** means out of the box. The database checks every one of these again when the button is pressed.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | The right |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Ask for something | Yes | Yes | No | No | Own team | Own team | Own team, as a Team Member | Own team | No | `inv.purchase_ask` |
| Check the price | Yes | Only when it falls to them | No | Only when it falls to them | Own team | Own team, not their own request | No | No | No | `inv.purchase_decide`, and leading the team |
| Approve | Yes | Yes | No | Yes | No | No | No | No | No | `buy.approve` |
| Buy it, and add a receipt later | Yes | Yes | No | No | No | No | No | No | No | `buy.purchase` |
| Ask a question | Yes | When it is with them | No | When it is with them | When it is with them | When it is with them | No | No | No | Whoever has the request now |
| Send it back | Yes | When it is with them | No | When it is with them | When it is with them | When it is with them | No | No | No | Whoever has the request now |
| Answer, or write a message | If they have a part in it | If they have a part in it | If they have a part in it | If they have a part in it | If they have a part in it | If they have a part in it | If they have a part in it | If they have a part in it | No | None. A part in it means they asked for it, sent it, are responsible for it, or were sent the question |
| Change it before the price is checked | Yes | Yes | No | No | Own team | Own team | Their own | Their own | No | Whoever asked or sent it, or `inv.purchase_decide` |
| Change one that was sent back, and send it again | Yes | Yes | No | No | Own team | Own team | Their own | Their own | No | As above, with `inv.purchase_ask` |
| Put it in the inventory | Yes | Yes | No | No | Own team | Own team | No | No | No | `inv.items` and `inv.purchase_decide` |
| Claim the money back | Yes | If they have a part in it | No | If they are responsible for it | If they have a part in it | If they have a part in it | If they have a part in it | If they have a part in it | No | `claims.raise`, and having asked for it, sent it, bought it or being responsible for it |
| Delete it | Yes, any | Their own, early on | No | No | Their own, early on | Their own, early on | Their own, early on | Their own, early on | No | See [Deleting](#deleting) |
| Share a link to a request | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | No | Whoever can see the request |
| Export to Excel | Yes | Yes | Yes | Yes | Yes | Yes | Yes, as a Team Member | Yes | No | Opening the page |
| Change **Who requests go to** | Yes | Yes | No | No | No | No | No | No | No | `app.permissions` |
| See **Who does what, and who is emailed** | Yes | No | No | No | No | No | No | No | No | Being the Owner |

### Nobody approves their own

- The second approval is never given by whoever asked for the request, sent it or checked its price. The Owner is the only exception.
- An Assisting Head cannot check the price of a request they asked for or sent.
- A Team Head who sends a request checks its price themselves. It goes to that Head and to nobody else, so **Ask a question**, **Write a message** and **Send back** are not shown to them while they check it.
- If the team has nobody to check it, it goes to the Secondary Approvers. If there is nobody there either, it goes to the Owner.

## What is on the page

From top to bottom:

| Part | What it does | Who sees it |
| --- | --- | --- |
| Heading and one line | "Ask for something to be bought for your team. Your Team Head checks the price, a Secondary Approver approves it, and the Purchasing Team buys it." | Everybody |
| **New purchase request** | Opens the [request form](#the-request-form) on the page | Anybody with a team they may ask for |
| "How a purchase request goes" | A line of five steps: Sent, Team check, Approve, Buying, Bought. Under it: "Each request shows this line: where it has got to, and who it goes to next." | Shown while a new form is open, and when there are no requests yet |
| The form | Titled **New purchase request**, or **Change purchase request** with its number | Whoever opened it |
| **Who requests go to** | [The three lists of people](#who-requests-go-to) | Holders of `app.permissions` |
| Search box | "Find by item, team or person". It shows once there are two requests or more | Everybody |
| **Group by** | **Team**, **Category** or **One list**. Sets the requests in each section below out under headings, each with how many there are and what they come to. The page starts on **Team**. **Category** is the one written on the request, and requests without one are under **No category**. When everything would go under one heading, there is none | Everybody, when there are two requests or more |
| **Export to Excel** | Downloads a spreadsheet of what is on the page | Everybody |
| **Waiting on you** | Requests this person has to do something about. When there are none: "Nothing waiting on you." During a search it is hidden if nothing in it matches | Everybody |
| **In progress** | Other requests on their way | Everybody, when there is one |
| **Finished** | Bought ones, and those sent back to somebody else | Everybody, when there is one |
| **Who does what, and who is emailed** | [The Owner's list](#who-does-what-and-who-is-emailed) | Owner |

Each section shows the newest first. While the list loads, grey bars stand in for it. With no requests, the page says "Nothing has been asked for yet." and the search box, **Export to Excel** and the three sections are not there.

The search looks at the item, its specification, the reason, the team, the supplier, who asked, who is responsible, and words like "request 12". It says how many it found. If there are none it says "Nothing matches", what was typed, and "Try fewer letters." While searching, the best match comes first.

The page remembers only the **Group by** choice, on that device. A search, an open card and a half-filled form are gone after leaving it. A link from a notification or an email opens one request and scrolls to it.

### Who requests go to

A card that opens and shuts. Its hint is "Each team’s Head and Assisting Heads check its requests first." It holds three lists. Each is one line until pressed, such as "2 teams, 1 person" or "Nobody yet".

| List | What it says | When nobody is named |
| --- | --- | --- |
| **Secondary Approvers** | "Once the Team Head has checked the price, one of them approves it." | "Nobody is named here. The Pastors are asked, or the Owner and the Admins if there are none." |
| **Purchasing Team** | "They are emailed to buy it once it is approved." | "Nobody is named here. The Owner and every Admin are asked to buy it." |
| **Church Office** | "They are emailed the receipt and the details once it is bought." | The list shows no message. The Owner and the Admins are emailed |

Each open list has a line for every team or person on it, marked **Team** or **Person**, with **Remove**. Below are a menu, **Add a team…**, and a box, **Add a person…**, which offers up to six names as somebody types. An empty list says "Nobody yet."

Nothing changes until **Save** is pressed. A list with a change in it says "not saved yet", and **What saving would do** names who would gain or lose the right. One **Save** at the foot of the card saves every list that was changed, and then says "Saved."

A team added here means everybody on that team, not only its Head.

These are the same grants as in [Access & Privileges](/settings/access-and-privileges). A change in one place shows in the other.

### A request while it is shut

| What it shows | Meaning |
| --- | --- |
| Who sent it | |
| An amount | What was paid. Before that, the checked price. Before that, the expected price |
| What is asked for | The item, how many when it is more than one, the team, the date it was sent, "self sponsored" if it is, and up to two lines of why |
| A coloured bar | One piece for each step. Green for steps done, the main colour for the step it is on, orange for a question, red for sent back, grey for steps to come |
| One line of words | Where the request is now |

The line is one of: "Waiting for the team’s price check", "Waiting for secondary approval", "Approved, waiting to be bought", "Bought", "Sent back", "Waiting for an answer", or "Waiting for your answer".

Pressing the line opens the request, and pressing it again shuts it. Shutting it keeps what was half typed in it.

### A request while it is open

| Part | What it shows |
| --- | --- |
| The item | Its name, and how many when it is more than one |
| Badge | **Price check**, **Waiting for approval**, **Being bought**, **Bought** or **Sent back** |
| Details line | The request number, team, who asked, the date, and "self sponsored" if it is |
| Step line | The steps, with a sentence saying who it goes to next. Where a step goes to a list, it says the team's name, "the Pastors", "the Owner" or "the Admins", or the person's name. With more than five names it gives four, then how many others |
| **Share** | Sends the request's link. See [Sharing a request](#sharing-a-request) |
| **Why it was sent back** | A red box with the reason |
| Messages | Every question, answer and message, and each time it was sent back a step, with who wrote it and when. A question or a message also says to whom. A question still waiting is orange |
| The amount | Marked "paid", "in all, price checked" or "expected in all" |
| Facts | Specification, why it is needed, who will be responsible, where it will be kept, insurance or protection, expected price, who is paying, where to buy it, and the other links to look at. Each of those says its shop and the page of the shop it leads to |
| Facts added later | The best and cheapest place and who checked it, who approved it, who bought it, and the expense claim if there is one |
| **Pictures and quotes**, **Proof of the price**, **Receipt** | The files. A picture shows small, and a PDF shows its name. Each opens in a new tab. Once there is new proof of the price, proof from before the request was sent again is not shown |
| Buttons | Only those this person may use. See below |
| **History** | A fold with every step, change, file and email, oldest first |

If somebody is left out of a step because of what they already did, the step line says so. For example, whoever checked the price is not asked to approve it as well.

A link to a shop shows the shop's web address and opens in a new tab.

Each line of the **History** starts with one of these, then who and when: Sent, Changed, Price checked, Approved, Sent back, Sent back to the Team Head, Sent back to the Secondary Approvers, Bought, File added, Asked, Answered, Wrote, Put in the inventory, Left out of the inventory, Claimed back, Emailed, or "The email did not go to".

### The buttons on a request

| Button | When it shows | What it does | What it says after |
| --- | --- | --- | --- |
| **Check the price** | It waits for a price check | Opens [the price check](#checking-the-price) | "Approved. It goes to the Secondary Approvers." |
| **Approve** | It waits for the second approval | Approves at once, with no second question | "Approved. It goes to the Purchasing Team." |
| **Mark bought** | It is being bought | Opens [the buying panel](#marking-it-bought) | "Marked bought. Everybody who had a part in it is told." |
| **Answer** | A question waits for this person | Opens a box for the answer | "Answer sent" |
| **Write a message** | No question waits for this person | Opens a box for a message, with a choice of who it goes to | "Message sent" |
| **Ask a question** | The request is with this person | Opens [the question panel](#asking-and-answering) | "Question sent" |
| **Send back** | The request is with this person | Opens [the send back panel](#sending-it-back) | "Sent back" |
| **Change** | The price is not checked yet | Opens the form with what was written | "Changes saved" |
| **Change and send again** | It was sent back | Opens the form, then sends it from the start | "Request sent. It says who it goes to next." |
| **Put it in the inventory** | It is bought and not in the inventory | Makes a new item for the team | "It is in the inventory" |
| **Claim the money back** | It is bought, not self sponsored, and not claimed | Opens [Expense claims](/screens/expense-claims) with the claim filled in | |
| **Add a receipt** | It is bought | Adds one more receipt | "Receipt added" |
| **Delete** | See [Deleting](#deleting) | Asks first, then deletes | "Purchase request deleted" |

A Secondary Approver can also ask a question about a request that is being bought, or send it back.

**Write a message** is for whoever asked for the request, sent it or is responsible for it, and only until it is bought or sent back.

Above the buttons, when **Claim the money back** is there, it says "Paid with your own money and not the church card? Claim it back: the receipt and the amount go with it."

Opening a panel hides the buttons and puts the keyboard in its first box. **Cancel** shuts it and goes back to the button. While something is being sent, no button can be pressed twice. If somebody else moves the request on while a panel is open, the panel goes, and why it was refused is shown.

### Sharing a request

**Share** is on every open request, for everybody who can see it.

- On a phone it opens the phone's own share sheet, with "Purchase request 14", what is asked for, and the link.
- On a computer it copies the link and says "Link copied. It opens this request for anybody who can already see it, once they are signed in."
- If the browser will not copy it, the page says "This browser would not copy it. Here is the link, to copy by hand:" and shows the link.

Whoever follows the link signs in if they need to, and the page then goes to that request. It is open and every other request is shut, also for somebody who was on the page already. Nothing half written in the others is lost.

The link lets nobody in. Somebody who may open the page but not see that request reads "The purchase request that link was for isn’t one you can see. It is for other people, or it has been deleted. Ask whoever sent you the link." Somebody who may not open the page at all goes to the Dashboard.

### The request form

The same form is used for a new request, a correction, and one being sent again.

| Field | Needed? | Limit | What it says when it is wrong |
| --- | --- | --- | --- |
| **Team** | Yes, on a new request | Teams this person may ask for. Filled in when there is only one | "Choose the team it is for." |
| **Kind** | Only on a new request | **To keep** or **Gets used up**. Starts at **To keep** | |
| **What is needed** | Yes | 160 letters | "Say what is needed." |
| **How many** | Yes | 1 to 999. Starts at 1. Drag the ruler, press the number to type it, or use the arrow keys, Page Up, Page Down, Home and End | |
| **Roughly what one costs, in pounds** | Yes | The total may be £1,000,000 at most. With more than one, the total shows beside it | "Say roughly what one costs, like 149.99." |
| **Who is paying** | Yes | **The church** or **Self sponsored**. Starts at **The church**. **Self sponsored** adds "You pay for it yourself and don’t want the money back." | |
| **Detailed specification** | Yes | 3,000 letters | "Describe exactly what is needed." |
| **Why it is needed** | Yes | 1,000 letters | "Say why it is needed." |
| **Link to it** | This or the shop | A web address | "A link starts with https://" |
| **Shop or supplier** | This or the link | 200 letters | "Give a link to it, or the name of the shop." |
| **Other links to look at** | No | 10 at most, a [setting](/settings/page-by-page). **Add a link** adds a box and **Remove** takes one out. The same link twice is kept once | "Other link 2 has to start with https://" |
| **Who will be responsible for it** | Yes | One person with an account, found by typing two letters or more. Six names at most are offered. **Change** beside the name chooses somebody else | "Choose who will be responsible for it." |
| **Where it will be kept** | Yes | 160 letters | "Say where it will be kept." |
| **Insurance or protection** | Yes | 1,000 letters. "Say none if it needs none." | "Say what insurance or protection it needs, or that it needs none." |
| **Pictures or quotes** | No | JPEG, PNG, WebP or PDF, 5 MB each | "… is over 5 MB." or "… is not a photo, a screenshot or a PDF." |

Several files can be chosen at once. Each shows as a small label with a cross that takes it off, and the button then reads **Add another**. The same way of adding files is used for the proof of the price and the receipt. Photos are made smaller before they are sent, to 1600 pixels on the long side, so the 5 MB limit is mostly about PDFs.

The button at the end is **Send request**, **Send it again** or **Save changes**, with **Cancel** beside it. If something is missing, a red list titled **Not sent yet** or **Not saved yet** appears. Pressing a line in it goes to that field.

:::note
A new request is saved on the team's wishlist first, and then sent. If sending fails, it stays on the wishlist. Trying again sends the same one, so there are never two. The team and the kind cannot be changed by then.
:::

### Checking the price

| Field | Needed? | Limit | What it says when it is wrong |
| --- | --- | --- | --- |
| **Total price, with delivery, in pounds** | Yes. Starts at the expected total | £1,000,000 | "Give the total price you found, like 149.99." |
| **Link to buy it from** | Yes, unless a shop is named. A line then says to leave it empty to buy from that shop. Starts with the link on the request | A web address | "Give the link to buy it from." or "A link starts with https://" |
| **Why this is the best and cheapest place** | Yes | 10 to 2,000 letters | "Say why this is the best and cheapest place to buy it." |
| **Proof of the price** | Yes | A picture or PDF, 5 MB each | "Add proof of the price: a screenshot of the prices you compared, or a quote." |

The button is **Approve**. What is missing is listed under **Not approved yet**. When a request has been changed and sent again, the proof must be newer than that sending. When it only came back a step to have its price checked again, the proof already on it still counts.

If somebody changes the request while the panel is open, it says "This was changed while you were checking it. Read it again, then approve it."

### Marking it bought

| Field | Needed? | Limit | What it says when it is wrong |
| --- | --- | --- | --- |
| **What was paid in all, in pounds** | Yes. Starts at the approved price | £1,000,000 | "Say what was paid, like 149.99." |
| **Receipt** | Yes | A picture or PDF, 5 MB each | "Add the receipt." |
| **Note** | No | 1,000 letters | |
| **Why it cost more** | Yes, when more was paid than the checked price. It takes the place of **Note** | 1,000 letters | "That is more than the £20.00 approved. Say why." (with the real amount) |

The button is **Mark bought**. What is missing is listed under **Not marked bought yet**.

### Asking and answering

| Panel | Box | Who it goes to | Button |
| --- | --- | --- | --- |
| **Ask a question** | **What would you like to know?** | People ticked in a list. Whoever asked and whoever is responsible start ticked | **Send the question** |
| **Answer the question** | **Your answer** | Whoever asked it. "Whoever asked is told and emailed." | **Send the answer** |
| **Write a message** | **Your message** | People ticked in the same list. Whoever has the request now starts ticked | **Send the message** |

Each box holds 1,000 letters. Left empty, it says "Write the question.", "Write your answer." or "Write your message."

The list is headed **Who it goes to**, and gives each person's part in the request. It can hold whoever asked, whoever is responsible, the team's Head and Assisting Heads, whoever checked the price, the Secondary Approvers, whoever approved it, the Purchasing Team, and whoever has it now. Only people who can open the request at this step are in it, so the Purchasing Team is usually not there until it is being bought. With nobody ticked, it says "Choose who it goes to." If there is nobody to choose, it says "Nobody else can open this request yet."

### Sending it back

| Field | What it holds |
| --- | --- |
| **Who it goes back to** | Shown only when there is more than one choice |
| **Why it is sent back** | Needed, 1,000 letters. Left empty, it says "Say why it is sent back." |

The button is **Send back**. Each choice names who it would go to.

| Choice | Offered while | What happens |
| --- | --- | --- |
| **Whoever asked for it** | Always | "They can change it and send it again, from the start." |
| **The Team Head** | Waiting for approval, or being bought | "To check the price again. The rest of the request stays as it is." |
| **The Secondary Approvers** | Being bought | "To look at it again before it is bought." |

### Deleting

The box asks "Delete purchase request 12?" (with its own number) and says "It goes for good, with its files and its history." The button is **Delete**.

- The Owner can delete any request.
- Whoever asked for or sent a request can delete it while it waits for its price check, or once it is sent back to them.
- They cannot delete one that has ever had the second approval. That is the church's record.

### Who does what, and who is emailed

A card only the Owner sees. It opens and shuts, and loads when it is opened. Its hint is "Every step, and the people and teams it is open to now. Only you see this."

It lists the four stages: Team Head, Secondary Approvers, Purchasing Team and Church Office. Under each it names the people, and why they are there: by name, through a team, as a Pastor, or by their role. People who may act but are not emailed are marked "May too, not emailed". A team with no Head is pointed out, because its requests go to the Secondary Approvers. If nobody is on a list, it says "Nobody on a list may do this yet, so it goes to whoever else may." The card ends with **Who is emailed, and when**. With no signal it says "This needs a signal. It loads as soon as there is one."

## How it works

### The steps

```mermaid
flowchart TD
  A["Request sent"] --> B["Price check by the team's Heads"]
  B -->|"Approve"| C["Second approval"]
  C -->|"Approve"| D["Being bought"]
  D -->|"Mark bought"| E["Bought"]
  B -->|"Send back"| F["Back with whoever asked"]
  C -->|"Send back"| F
  D -->|"Send back"| F
  F -->|"Change and send again"| A
  C -->|"Back to the Team Head"| B
  D -->|"Back to the Team Head"| B
  D -->|"Back to the approvers"| C
```

- A request gets its number the first time it is sent, and keeps it if it is sent again.
- Sending it again starts from the beginning. The old price check and approval are cleared.
- Sending it back to the Team Head clears the price check, and the approval if it had one. What was asked for stays as it is.
- Sending it back to the Secondary Approvers clears the approval and keeps the price check.
- Once the price is checked, the request cannot be corrected. It has to be sent back first.
- A correction before the price check is written in the history, with the old words and the new. Nobody is notified of it.

### Who checks the price

```mermaid
flowchart TD
  A["A request is sent"] --> B{"Did a Head of the team send it?"}
  B -->|"Yes"| C["That Head checks it"]
  B -->|"No"| D{"Is there a Head or Assisting Head who may check it?"}
  D -->|"Yes"| E["They check it, except an Assisting Head whose own request it is"]
  D -->|"No"| F{"Is there a Secondary Approver who did not ask for it?"}
  F -->|"Yes"| G["The Secondary Approvers check it"]
  F -->|"No"| H["The Owner checks it"]
```

The Owner may take any step at any time.

### Who is on a list

For approving, buying and the Church Office, the app asks the people on the list first. A person is on a list if they were given the right by name or through a team, or if they are a Pastor who has the right, or if they have it from another role. The Owner and the Admins have the right but do not count as being on the list.

If nobody is on a list, everybody with the right is asked: the Owner and the Admins. An Admin who is not on a list can still act, and sees the request under **Waiting on you**, but is not emailed or reminded.

### Questions

A question does not stop a request. It waits on whoever was asked, and only they can answer it. Words from anybody else are kept as a message, and the question still waits. If the request moves to another step, the question is over. There is one open question at a time: a new one takes the place of the last, and both stay in the messages.

While a question is open, the request sits under **Waiting on you** for whoever has to answer it, and not for whoever has the next step. They find it under **In progress**, with its buttons still there.

### Into the inventory

**Put it in the inventory** makes a new item for the team with a new tag. The name, whether it is to keep or gets used up, how many, and where it is kept come from the request. The cost of one is what was paid, divided by how many. The link is the one from the price check, if there is one. The reason for wanting it becomes the item's notes. Pressing twice cannot add it twice. If the item is later deleted, the request can put it in again.

### Claiming the money back

This is for somebody who paid with their own money. The person must have asked for it, sent it, be responsible for it or have bought it, or be the Owner. The claim starts with the team, the amount paid, the date, the item and copies of the receipts.

One request has one claim at a time. If that claim is turned down or withdrawn, the request can be claimed again. The request then shows the claim's number and where it has got to. See [Expense claims](/screens/expense-claims).

### The numbers

| Number | What it is |
| --- | --- |
| 999 | The most of one thing in a request |
| £1,000,000 | The largest total |
| 20 | The most files on one request |
| 5 MB | The largest file |
| 5 minutes | How long a private link to a file works |

### While the page is open

A change made by somebody else appears without reloading. See [Live updates](/database/live-updates).

### In a preview

In [a preview](/access/previews), the list, the buttons and **Waiting on you** show what that kind of person would have. The Owner's card is hidden.

### The spreadsheet

**Export to Excel** makes `purchase-requests.xlsx`, with one row for each request on the page, and it downloads. Somebody who may email exports is asked what to do with the file first: see [Emailing a file](/data/exports#emailing-a-file). If a search is on, only what it found goes in. The 27 columns cover the request with its links, the price check, the approval, the buying, how many receipts there are, and why it was sent back.

## What it tells people

A notification shows in the [bell](/screens/notifications-bell) and goes to the person's phone if they allow it. Pressing it opens the request. Nobody is notified of what they did themselves. If nobody is there to approve or to buy, the Owner is told. A blocked account is told nothing. This kind of notification has no switch of its own to turn off.

### Notifications

In these, N is the request's number and X is the item.

| When | Who | What it says |
| --- | --- | --- |
| Sent | Whoever checks the price | "… sent purchase request N for X. Check its price and link." |
| Sent | Whoever is responsible | "… named you as responsible for X, on purchase request N." |
| Price checked | The Secondary Approvers | "… checked the price of purchase request N, X (£20.00). It needs your approval." |
| Price checked | Whoever asked | "Purchase request N for X was approved by …. It is now with the Secondary Approvers." |
| Approved | The Purchasing Team | "Purchase request N is approved and ready to buy", with the item, how many and the price |
| Approved | Whoever asked, sent it or checked it | "… was approved by …. The Purchasing Team will buy it." |
| Bought | The same people as the **Bought** email below | "… bought X", with how many, what was paid and the request number |
| A question | Whoever was asked | "… has a question about purchase request N, X", with the start of the question |
| An answer | Whoever asked the question | That it was answered, with the start of the answer |
| A message | Whoever was chosen | That somebody wrote about it, with the start of the message |
| Sent back to whoever asked | Whoever asked, sent, checked or approved it | "Purchase request N for X was sent back by …", with why |
| Sent back a step | Whoever has it now, and whoever asked, sent, checked or approved it | That it is back for its price to be checked again, or to be approved again, with why |

A self sponsored request says so to the Purchasing Team, so nobody pays for it with church money.

### Emails

The subject is one of the titles below, then "purchase request", its number and the item. Each email has a table of what the request says so far, and a button, **Open the request**.

| Title | Who gets it | Files attached? |
| --- | --- | --- |
| **To check** | Whoever checks the price. Not whoever sent it | Yes |
| **To approve** | The Secondary Approvers | Yes |
| **To buy** | The Purchasing Team | Yes |
| **Bought** | The team's Heads and Assisting Heads, everybody who took a step, whoever asked, whoever is responsible, the Secondary Approvers, the Purchasing Team, the Church Office and every Pastor | Yes |
| **Question** | Whoever was asked | No |
| **Answer** | Whoever asked the question | No |
| **Message** | Whoever was chosen | No |
| **Sent back** | Whoever asked for it or sent it | No |
| **To check again** | Whoever checks the price | No |
| **To approve again** | The Secondary Approvers | No |

The files on one email can weigh 10 MB together. The receipt goes first, then the proof of the price. What does not fit stays in the app, and the email says so.

**To approve** leaves out a Secondary Approver who asked for the request, sent it or checked its price. **To buy** and **Bought** go to everybody named, even if one of them has just taken the step before. A blocked account gets no email.

Being named as responsible sends a notification and no email. Correcting a request sends neither.

Every email is written in the request's **History**. If one is refused, the history says so, a note goes to [App Health](/settings/app-health), and it is not tried again. One that was never tried is picked up by a job that runs every five minutes, until it is a day old. See [Emails](/messages/emails).

### Reminders on the Dashboard

These stay on the [Dashboard](/screens/dashboard) until the thing is done. Each shows the amount and the item. Under that is the team and who asked, the question, or "Change it and send it again". The button is **Open**, or **Answer** for a question. While a question is open, only whoever was asked is reminded.

| Reminder | Who sees it |
| --- | --- |
| **A price to check** | Whoever checks the price, and the Owner |
| **A purchase to approve** | The Secondary Approvers who may approve this one, and the Owner |
| **Something to buy** | The Purchasing Team, and the Owner |
| **A question about a purchase request** | Whoever was asked |
| **A purchase request sent back to you** | Whoever asked for it, for 30 days |
| **Bought. Does it go in the inventory?** | The team's Head and Assisting Heads who may add items. If there are none, the Owner |

The last one has **Open**, **Remind me later** and **Dismiss**. **Remind me later** puts it off for a week, for that person. **Dismiss** ends it for the whole team, and the request can still put the item in the inventory. The notes after them are "You will be reminded in a week" and "Dismissed for the whole team. The request can still put it in the inventory."

## What is kept, and for how long

| What | How long | Can it be undone? |
| --- | --- | --- |
| A request, its history and its files | Until somebody deletes it. No timed job clears them | No. It does not go to Recently deleted |
| A record of each email sent | 30 days | No |
| Notifications | The newest 10 for each person. The church can change the number. See [How long things are kept](/data/how-long-things-are-kept) | No |
| An expense claim made from a request | It stays if the request is deleted | |
| An inventory item made from a request | It stays if the request is deleted | |

When an account is removed, the history keeps the names it was written with.

Deleting a team takes its requests with it. If any of them has passed its price check and not been sent back, only the Owner can delete that team. [Erase data](/settings/erase-data) can take every request at once.

The tables are in [Purchases in the database](/database/purchases). The files are in [Files](/data/files).

## Settings that change this page

| Setting | What it changes |
| --- | --- |
| **Who requests go to**, on this page | Who approves, who buys, and who is sent the receipt |
| [Access & Privileges](/settings/access-and-privileges) | The five rights, and `inv.items`, `claims.raise` and `app.permissions` |
| [Overwatch](/settings/overwatch) | Whether Overwatch can open this page |
| [Menu](/settings/menu) | The page's name and its place in the menu |

The limits on this page are part of the app and are not settings.

## When something goes wrong

| What you see | Why | What to do |
| --- | --- | --- |
| "Something went wrong loading this." | The list did not arrive. If a list is on the page already, it stays and this is not shown | Press **Try again**, or **Dashboard** to leave |
| "You are offline, so names cannot be looked up." | There is no signal | Choose the person when the signal is back |
| "Could not look that name up. Try again in a moment." | The names did not arrive | Type it again in a moment |
| "Nobody on the app matches …" | Nobody has that name | Try another spelling |
| "That comes to more than £1,000,000. Check the price and how many." | The total is too large | Check both numbers |
| "Only somebody on the team may send its purchase requests." | The person does not have `inv.purchase_ask` for that team | Ask the Team Head to send it |
| "This has been sent already." | It was sent a moment ago, perhaps from another device | Look for it under **In progress** |
| "There is nobody to check this request yet. Ask the Owner to add Secondary Approvers." | Nobody can take the first step | Add people in **Who requests go to** |
| "This is not waiting for its price to be checked." or "This is not waiting for that approval." | Somebody else did it first | Look at where the request is now |
| "You asked for this or checked its price, so somebody else approves it." | One person may not take both steps | Another approver, or the Owner, approves it |
| "Checking this is for …" with names | It falls to somebody else to check | Leave it to them |
| "This is not waiting to be bought." | Somebody else marked it bought, or sent it back | Look at where the request is now |
| "That is not yours to send back." or "Asking about this is for whoever it is with." | The request is with somebody else now | Leave it to them |
| "Buying this is for the Purchasing Team." | The person does not have `buy.purchase` | Ask somebody on the list |
| "It has been approved as it is. Ask for it to be sent back to change it." | The price has been checked | Ask whoever has it to send it back |
| "Somebody you chose cannot open this request now. Choose again." | Their rights changed | Choose somebody else |
| "This is settled already." | It is bought or sent back | Nothing to do |
| "That file cannot go on this purchase request now." | It has 20 files, or this person cannot add to it at this step | Leave the file out |
| "That receipt could not be opened. Check your signal and try again." | The private link was not made | Try again with signal |
| "This is claimed back already, on expense claim …" | It has a claim | Open that claim |
| "The spreadsheet could not be made. Try again." | The file was not built | Try again |
| "It was sent, but a file did not upload. Add it with Change." | The request went, without one of its files | Press **Change** and add the file |
| "The request was not sent. Try again." or "Those changes were not saved. Try again." | The form did not get through | Press the button again. What was typed is still there |
| "It was not approved. Try again.", "It was not sent back. Try again.", "The question was not sent. Try again.", "It was not sent. Try again.", "The receipt could not be added. Try again.", "It did not go in the inventory. Try again." or "It was not deleted. Try again." | That step failed, and the app has no better words for it | Try again |
| "That was not saved. Try again.", "It was not approved. Try again.", "It was not sent back. Try again.", "It was not deleted. Try again.", "It was not sent. Try again.", "The question was not sent. Try again.", "The receipt could not be added. Try again." or "It did not go in the inventory. Try again." | The step did not go through, and the app has no better reason to give | Press the button again |
| "Could not reach the server. Check your connection and try again." | No signal, or the server did not answer | Try again when there is signal |

When a step fails, the panel stays open with what was typed still in it.

## Where it lives in the code

- `frontend/src/pages/PurchaseRequestsPage.tsx`
- `frontend/src/components/PurchaseRequestCard.tsx`
- `frontend/src/components/PurchaseRequestForm.tsx`
- `frontend/src/components/PurchaseFiles.tsx`
- `frontend/src/components/PurchaseListsCard.tsx`
- `frontend/src/components/PurchaseRequests.tsx`
- `frontend/src/components/ApprovalBreakdownCard.tsx`
- `frontend/src/components/GrantListsCard.tsx`
- `frontend/src/components/RequestTile.tsx`
- `frontend/src/components/ShareLink.tsx`
- `frontend/src/components/PersonPicker.tsx`
- `frontend/src/components/AudienceEditor.tsx`
- `frontend/src/components/NumberDial.tsx`
- `frontend/src/components/ReminderBanner.tsx`
- `frontend/src/lib/purchases.ts`
- `frontend/src/lib/purchaseRequest.ts`
- `frontend/src/lib/shareLink.ts`
- `frontend/src/lib/useNamed.ts`
- `frontend/src/lib/usePurchaseFiles.ts`
- `frontend/src/lib/approvals.ts`
- `frontend/src/lib/useGrantList.ts`
- `frontend/src/lib/reminders.ts`
- `frontend/src/lib/pageOpening.ts`
- `frontend/src/lib/expenses.ts`
- `supabase/functions/push-notify/index.ts`
- `supabase/functions/push-notify/staffMail.ts`
- `supabase/migrations/0417_a_wish_becomes_a_purchase_request.sql`
- `supabase/migrations/0420_final_approvers_questions_and_who_was_told.sql`
- `supabase/migrations/0422_who_it_goes_to_as_the_lists_say_it.sql`
- `supabase/migrations/0423_what_is_bought_is_asked_about_for_the_inventory.sql`
- `supabase/migrations/0424_a_team_head_approves_their_own_for_the_team.sql`
- `supabase/migrations/0425_overwatch_reads_every_purchase_request.sql`
- `supabase/migrations/0426_who_a_message_or_a_send_back_goes_to.sql`
- `supabase/migrations/0427_what_was_bought_is_claimed_back.sql`
- `supabase/migrations/0428_the_last_email_reaches_whoever_approved.sql`
- `supabase/migrations/0431_the_owner_sees_who_does_each_step.sql`
- `supabase/migrations/0434_self_sponsored.sql`
- `frontend/src/pages/PurchaseRequestsPage.test.tsx`
- `frontend/src/components/PurchaseRequestCard.test.tsx`
- `frontend/src/components/PurchaseRequestForm.test.tsx`
- `frontend/src/lib/purchases.test.ts`
- `frontend/src/lib/purchaseRequest.test.ts`
