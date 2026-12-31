---
title: Volunteers
description: Everybody with an account, the teams they are on and what they hold, with the buttons to invite, give roles, block and remove.
sidebar: {order: 28}
---

Volunteers lists everybody who has an account, filed under their teams. It is where somebody is invited, put on a team, made a Head, an Admin, Overwatch or a Pastor, blocked, or removed. It also holds the guest list (people who take part without an account) and the record of who has been invited. The address is `/volunteers`. In the menu it is called **People** when the person can also open [DBS Checks](/screens/dbs-checks), and **Volunteers** when they cannot. A name on the page opens that person's [full profile](/screens/person).

## Who can open it

One right decides: `page.volunteers`, called **Open Volunteers** in Access & Privileges.

| Person | Out of the box | Can the church change it |
|---|---|---|
| Owner | Yes | No, always yes |
| Admin | Yes | Yes, the Owner can take it away |
| Overwatch | No | Yes, by the switch for this page in Settings › Overwatch, which starts off |
| Pastor | No | Yes |
| Team Head | No | Yes |
| Assisting Head | No | Yes |
| Team Coordinator | No | Not as a role. It can be given to a person or a team by name |
| Team Member | No | Yes |
| Church Member | No | Not as a role. It can be given to a person by name |
| Signed out | No | No, the page needs a sign-in |

- Somebody who may not open it is taken to the Dashboard.
- The database asks the same question for the lists that would give the page away: who is on which team, across every team, and who holds which role. People's names are readable by everybody signed in, because the whole app shows them.
- Opening the page gives none of the buttons on it. Each button has its own right, below.

## Who can do what

This is what each kind of person may do out of the box. Only the Owner and an Admin can open the page to begin with, so for the others a Yes here counts on this page only once they have been given the page.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| See everybody, their teams and roles | Yes | Yes | No | No | No | No | No | No | No | `page.volunteers` |
| See email addresses, and who to ring in an emergency | Yes | Yes | No | No | No | No | No | No | No | `people.contacts` |
| See ages | Yes | Yes | No | No | No | No | No | No | No | `people.ages` |
| See the **Under 18** mark | Yes | Yes | No | No | Yes | Yes | No | No | No | `people.minors` |
| Invite somebody, and see invitations in the history | Yes | Yes | No | No | Own team | Own team | No | No | No | `people.invite` |
| Remove an unanswered invitation from the history | Yes | Yes | No | No | Own team | Own team | No | No | No | `people.invite` or `people.clear_records` |
| Remove an accepted invitation from the history | Yes | Yes | No | No | No | No | No | No | No | `people.clear_records` |
| Put somebody on a team from here | Yes | Yes | No | No | No | No | No | No | No | An Admin's or the Owner's, with `team.members` |
| Make or step down a Head or Assisting Head | Yes | Yes | No | No | No | No | No | No | No | `people.roles` |
| Make or remove Overwatch and Pastor | Yes | Yes | No | No | No | No | No | No | No | `people.roles` |
| Make somebody an Admin | Yes | Yes | No | No | No | No | No | No | No | `people.admins` |
| Take Admin away from somebody else | Yes | Yes | No | No | No | No | No | No | No | `people.unadmin` |
| Offer ownership of the app | Yes | No | No | No | No | No | No | No | No | The Owner's alone, not in the grid |
| Block and unblock an account | Yes | Yes | No | No | No | No | No | No | No | `people.block` |
| Block, unblock or remove somebody who is an Admin | Yes | Not until Admin is taken away | No | No | No | No | No | No | No | The Owner's alone while they are an Admin |
| Remove an account | Yes | Yes | No | No | No | No | No | No | No | `people.remove` |
| Link a family | Yes | Yes | No | Yes | No | No | No | No | No | `people.family` |
| See somebody's DBS, and mark it verified | Yes | Yes | No | Yes | No | No | No | No | No | `people.compliance` |
| Add, change, link or remove a guest | Yes | Yes | No | No | No | No | No | No | No | `svc.guests` |
| Open **What they can do** | Yes | Yes | No | No | No | No | No | No | No | `app.permissions` |
| Export to a spreadsheet | Yes | Yes | No | No | No | No | No | No | No | An Admin's or the Owner's, not in the grid |

- Every right in the last column that has a key is a cell in [the grid](/access/the-grid). The church can change it, and can give it to one person or one team by name.
- A Pastor has families and DBS out of the box on the [Families](/screens/families) and [DBS Checks](/screens/dbs-checks) pages. On this page they need the page as well.
- Heads and Assisting Heads add people to their own team, and invite people to it, on the [team's own page](/screens/team-page). The **Invite** button on this page shows only to somebody who may invite to the whole church.
- The database enforces these rights. The export collects only what the person may already read. Contact details, ages, visa, DBS and block reasons are never sent to somebody without the right.

Four limits hold whatever the grid says:

- Nobody can block or remove the Owner's account, or take Admin away from the Owner.
- Nobody can block or remove their own account here. Removing your own is in [Settings › Your account](/settings/your-account).
- While somebody is an Admin, only the Owner can block, unblock or remove them. Whoever may take Admin away can do that first, and then do the rest.
- Nobody but the Owner can mark their own DBS verified.

## What is on the page

### The top

| What you see | What it does | When it shows or who sees it |
|---|---|---|
| Two tabs, **Volunteers** and **DBS Checks** | Moves between the two pages | When the person may open both |
| **Volunteers** | The page's name, or the name the church gave it in [Settings › Menu](/settings/menu) | Always |
| "The teams they're on, and what they're allowed to do. Roles granted here control what each person can see and change." | Explains the page | Always |
| **Export** | Opens the export sheet, below | Owner and Admins. Grey until the page has loaded |
| **Invite**, with an envelope | Opens the invite form, below | `people.invite` for the whole church |
| A red strip | Says why the last action did not work | Until the next one works or is started |
| **Ownership** | An offer of ownership that is waiting, below | Only the Owner who made it and the person it was made to |

### Finding somebody

One box, called "Find somebody", sits above the teams.

| What you see | When |
|---|---|
| **Find somebody: name, email, phone or team** | For somebody who may see contact details |
| **Find somebody: name or team** | For everybody else |
| **3 people found · 1 on the guest list, below** | Something is typed and it is found. Either half is left out when it is nothing |
| **Nobody matches “…”. Try fewer letters.** | Nothing is found, on the page or on the guest list |
| A cross at the end of the box | Something is typed. It clears the box |

- It looks at names first, then at teams and what somebody is on each ("Media Team Head"), then at standing: Owner, Admin, Overwatch, Pastor, Blocked, or "No team".
- For somebody who may see contact details it also finds by email address, phone number, and the name or number of the emergency contact.
- Capitals and accents do not matter, the words can be in any order, and a small slip in a longer word is forgiven.
- While something is typed, the teams step aside and each person is shown once, best match first. The same words look through the guest list, whose card opens if it finds somebody.
- What is typed is kept in the address, as in `/volunteers?q=name`. A reload keeps it, and the app's own [search](/screens/search) opens this page on a person that way.

### The sections

With nothing typed, the page is a list of sections, in this order:

| Section | Who is in it | To begin with |
|---|---|---|
| Your own card, tinted blue | You | Always shown |
| One band for each team, in its colour, from A to Z | Everybody on the team, or leading it. A team with nobody is left out | Shut |
| **Admins** | The Owner and Admins who are on no team | Shut |
| **Overwatch** | Overwatch who are on no team | Shut |
| **Church Members not on a team yet** | Everybody else on no team | Open |

- Each heading says how many people are in it. Pressing it opens or shuts it. What you opened is forgotten when you leave the page.
- Inside a team the order is Head, Assisting Head, core members, then guest members, and by first name within each.
- Somebody on two teams has a card under both.

### A person's card

On a phone each card is one short row: the initials, the name with its labels, and one line of the teams they are on, such as "Audio (Team Head), Welcome". The arrow at the end of the row opens the rest of the card and shuts it again. From a tablet up, the whole card is always there. What you opened is forgotten when you leave the page.

| What you see | What it does or means | When it shows or who sees it |
|---|---|---|
| Two letters in a circle | Their initials | Always |
| Their name | Opens their [full profile](/screens/person). A green dot beside it means they have the app open now, a grey ring that they do not | The name always. The sign while the phone is connected |
| **Under 18**, in orange | They are under 18 | `people.minors` |
| **You** | It is your own card | On your card |
| **Blocked**, in red | The account is blocked | `people.block` |
| **Owner**, **Admin**, **Overwatch**, **Pastor** | What they hold across the whole app. The Owner shows both **Owner** and **Admin** | When they hold it |
| **Age 34** | Their age today | `people.ages`, when a date of birth is given |
| **Date of birth to correct**, in red | The date would make them under 5 or over 110, so it cannot be theirs | `people.ages` |
| Their email address | Plain text, to copy | `people.contacts` |
| **In an emergency:** a name, what they are to them, and a number | Pressing the number dials it | `people.contacts`, when they have given one |
| **Full profile** | The same as pressing the name | Always |
| **What they can do** | Opens [Access & Privileges](/settings/access-and-privileges) on this person: everything they can open and do, and why | `app.permissions` |
| **Blocked** with a day and time, by whom, and the reason | The record of the block | `people.block`, while blocked |

Below that are two columns.

| Column | What it lists |
|---|---|
| **Core teams** | Each team they are a core member of, or lead, with a label: **Team Head**, **Assisting Head** or **Team Member**. **Not on a team yet.** when there is none |
| **Guest teams** | Teams they help on as a guest member. **None.** when there is none |

Beside each core team, for whoever holds `people.roles`:

| Button | What it does |
|---|---|
| **Make head** | Makes them that team's Head at once, with no question asked |
| **Make assisting** | Makes them its Assisting Head at once, with no question asked |
| **Step down**, in red | Shown instead of the two above for somebody who leads the team. It asks first: "They stay on the team as a member, but lose everything a head can see and change." |

To turn a Head into an Assisting Head, step them down first, then press **Make assisting**. A team can have more than one of each.

At the foot of the card:

| What you see | What it does | Who sees it |
|---|---|---|
| **Add to a team…** | A list of the teams they are not on. Choosing one shows **Add**, which puts them on it as a core member at once | Owner and Admins |
| **Family** | Opens their family, below | `people.family` |
| **No DBS**, **DBS: not answered**, **DBS: no details**, **DBS to check** or **DBS verified** | Says where their DBS stands, and opens it, below. A DBS check is the official check of somebody's criminal record | `people.compliance` |
| Three dots | Opens the menu of things done to the account itself, next | Whoever has at least one of them |

### The three-dots menu

Each line shows only to somebody who may do it, and only when it makes sense for that person.

| Line | What it asks before it is done | Right |
|---|---|---|
| **Make admin** | Nothing. It is done at once | `people.admins` |
| **Remove admin** | "They keep their account and their teams, but lose every app-wide privilege." | `people.unadmin`. Not on your own card or the Owner's |
| **Make Overwatch**, with "Sees every team, changes almost nothing" under it | "They will see every team — rotas, availability, checklists, chats, debriefs and issues — and change almost nothing. What they may post or raise is in Settings › Overwatch." | `people.roles`. Not for somebody who is already an Admin |
| **Remove Overwatch** | "They keep their account and their own teams, and stop seeing everybody else’s." | `people.roles` |
| **Make Pastor**, with "Reads private prayer requests, giving, claims and more" under it | Asks first, and names what a Pastor may do out of the box: private prayer requests and who wrote an anonymous one, expense claims with their bank details, giving records, visa and DBS details, families, guest pastors, call requests and the staff rota. It says where the list is: Access & Privileges | `people.roles` |
| **Remove Pastor** | Asks first, and says that they stop reading private prayer requests and lose everything else being a Pastor gave them. "Their own requests and teams stay as they are." | `people.roles` |
| **Transfer ownership** | Opens the offer, below | The Owner, on an Admin's card |
| **Block**, with "Stops them using the app until unblocked" under it | Opens the block form, below | `people.block` |
| **Unblock** | "They can use the app again straight away, exactly as they could before." | `people.block` |
| **Remove**, with "Deletes their account" under it | Opens the removal question, below | `people.remove` |

Every question has **Cancel**, where the cursor starts, and a button named after the action.

On a keyboard, the arrow keys move through the menu, Home and End go to its ends, Enter chooses, and Escape or Tab closes it.

### Inviting somebody

**Invite** opens a form headed **Invite somebody**. It says: "They get an email with a link to set a password and sign in. Nothing happens to their account until they follow it."

| Field | Kind | Needed | Limits and what it does |
|---|---|---|---|
| **Their email** | One line | Yes | Up to 320 characters, and it must have an @. Otherwise: **That doesn't look like an email address.** |
| **First name (optional)** | One line | No | 80 characters. Letters only, with spaces, hyphens, apostrophes and full stops. Capitals are put right when you leave the box. "Saves them filling it in when they arrive." |
| **Last name (optional)** | One line | No | The same |
| **Team (optional)** | A list: **No team yet**, then every team. Left out when the church has no teams | No | "They join it the first time they sign in — not before." |
| **On the team as** | **Core member** or **Guest** | Shown once a team is chosen. Starts on **Core member** | "Core is somebody the team is short of when they cannot serve. A guest helps when they are about, and is not counted." |

**Send invite** sends it (**Sending**), and is grey until there is an address. When it has gone the form says **Invitation sent to** and the address, empties the address and names, and stays open for the next person. **Cancel** becomes **Done**.

### Blocking an account

The form is headed **Block** and the person's name. It explains that they can still sign in, but meet a page saying the account is blocked and to contact an Admin, and that nothing of theirs is removed.

| Field | Kind | Needed | Limits |
|---|---|---|---|
| **Reason (optional)** | A box of three lines, "For your own record" | No | 300 characters. Only people who can block accounts see it. The person blocked never does |

**Block account** does it (**Blocking…**). **Cancel** does not.

### Removing an account

The question is **Remove** and the person's name. It says: "This deletes their account entirely — their sign-in, profile, team memberships, roles, availability answers, rota assignments and message board posts all go with it. It can't be undone, and they'd have to sign up again from scratch." **Yes, remove permanently** does it (**Removing…**). **Cancel** does not. There is no putting it back from [Recently deleted](/data/recently-deleted). To stop somebody using the app and keep their record, block them instead.

### Handing over ownership

**Transfer ownership** opens **Offer ownership to** the person. It says: "They will be asked to accept. If they do, they become the one account that can grant and remove Admin, and you stay an Admin — you would need them to offer it back." Nothing changes until they say yes. **Send the offer** (**Sending…**) makes the offer. **Cancel** does not.

While an offer waits, a panel called **Ownership** is at the top of this page for the two people it is about.

| Who | What it says | Buttons |
|---|---|---|
| The person offered it | Who has offered them ownership of the app, and that the Owner who offers it stays an Admin | **Accept ownership** and **Decline** (**Working…**). **Decline** opens a line, **Why not?**, for a reason that can be left empty; the Owner reads it in their notification |
| The Owner who offered it | "You have offered ownership to" the person. "It moves only when they accept." | **Withdraw the offer** (**Withdrawing…**) |

It also says **Offered** and how long ago. After an answer the page loads again, so that everything on it is drawn for the new Owner.

### Somebody's family

**Family** opens a box headed with the person's name and "family". The same thing, drawn as a tree, is on the [Families](/screens/families) page. Links made here take effect at once and nobody has to confirm. The family is told of each change.

It has four lists: **Husband or wife**, **Children**, **Parents** and **Brothers and sisters**. An empty one says **Nobody listed.**

| Beside somebody | What it does |
|---|---|
| A small list of two words, such as **Husband** and **Wife** | Says which they are. It changes no link and tells nobody |
| **Unlink** | For somebody with an account. It says what the unlinking takes away, then offers **Keep the link** and **Unlink** |
| **No account** | They are written in by hand |
| **Change** | Opens the form below, for somebody written in |
| **Remove** | Takes somebody written in off the family, after asking. It cannot be undone. The buttons are **Keep them** and **Remove** |

To add somebody, use the list under **Add somebody**, which reads **Choose what they are** (husband, wife, son, daughter, father, mother, brother or sister). Then type their name. From two letters on, it offers:

| Offer | What pressing it does |
|---|---|
| Somebody **On the app** | Shows what is about to be linked, and anything else that moves with it. **Link** does it (**Linking…**) |
| Somebody **On the guest list** (up to 6) | Opens the form to write them in, with their name filled in |
| **Not on the app? Add “…” by hand** | The same form, for somebody the app does not know |

If the person being linked also seems to be on the guest list, a tick offers to mark that guest as a member in the same step. It needs `svc.guests`.

After each change the box says what was done and who was told, such as "… is no longer linked to …. They have both been told."

The form for somebody written in:

| Field | Kind | Needed | Limits | When |
|---|---|---|---|---|
| **First name** | One line | Yes | 60 characters | Always |
| **Last name** | One line | No | 60 characters | Always |
| **Date of birth** | A date | No | Not in the future | Always |
| **Gender** | **Boy** or **Girl** | No | | Children, brothers and sisters |
| **School** | One line | No | 120 characters | The same |
| **Year group** | One line, "e.g. Year 6" | No | 40 characters | The same |

**Save** keeps it and **Cancel** does not. When somebody written in joins the app, link their account here and it takes the written entry's place. **Done** closes the box.

### Somebody's DBS

The DBS button opens what the person has said about their check. [DBS Checks](/screens/dbs-checks) shows the same record for everybody in one list. The app does not run the check: it holds what a check needs, and records that somebody did it.

| What you see | What it means |
|---|---|
| "… says they do not have a DBS check." | They answered no |
| "… has not answered yet. The joining form asks." | They have not finished joining |
| "… has not given its details yet. The app asks for them the next time they open it, and does not let them past until they are given." | They answered yes and gave nothing more |
| **Not checked yet.** | Details are given, and nobody has marked them |
| **Verified**, with a date, by whom and what was looked at | Somebody has checked it |
| The facts: **Check**, **Issued**, **Certificate number** (with **Copy**), **Share code**, **Surname on the certificate**, **Date of birth**, **Workforce**, **On the Update Service** | What the person gave. A Basic check has no workforce or Update Service line |
| **Permission given on …** | When they agreed to be checked, and the words they agreed to |
| **How to check it** | What to do for this kind of check. For one on the Update Service there is a link to GOV.UK |
| **History** | Every permission, check, check taken back and removal of details, with dates |

To mark it, tick what you did under **What you checked**: **Checked online, and it is current** (for a Basic check, **Seen the shared certificate online**), **Seen the original certificate**, **Seen their photo ID**. At least one tick is needed before **Mark as verified** works (**Saving…**). **Take the check back** undoes it (**Taking it back…**). **Done** closes the box.

- On your own DBS there are no ticks. It says **Somebody else has to check your own DBS**, and who can. The Owner does have the ticks on their own, with the note "This is your own. As the Owner you can mark it yourself; the record will show your name against it."
- When a check is marked verified, its share code is deleted, as long as there is a certificate number.

### The export sheet

**Export** makes an Excel file on your own device, named `rim-volunteers-` and the date. The sheet is headed **Export volunteers**. When the file is made it downloads. Somebody who may email exports is asked what to do with the file first: see [Emailing a file](/data/exports#emailing-a-file).

| Choice | Starts | What it does |
|---|---|---|
| **All teams**, with a count such as **3/8** | All ticked | Ticks or unticks every team |
| Each team, with how many are on it | Ticked | Puts that team's people in the file |
| **Also include people on no team yet** | Off | Adds "Accounts that exist but haven’t been added to any team’s roster." |
| **Include compliance details** | On, for `people.compliance` | Adds a sheet of visa and DBS details |
| **Include families and addresses** | On, for `people.contacts` | Adds a **Families** and a **Children** sheet |

The button says **Export**, **Building…** while it works, or **Pick a team** when no team is ticked. **Cancel** closes the sheet. It becomes **Done** when the file was made without a part that could not be read.

| Sheet | One line for each | What is on it |
|---|---|---|
| **Volunteers** | Person | Name, contact details, emergency contact, date of birth and age, marital status, anniversary, address, teams, whether they are Owner, Admin, Overwatch, Pastor, a Head, an Assisting Head or a Service Flow Coordinator, the account's dates, what is still missing from their details, notifications, block, and how often they have served |
| **Team members** | Person on a team | Team, core or guest, what they are on it, and since when |
| **Teams** | Team | How many core and guest members, and who leads it |
| **Compliance** | Person | Visa type, expiry and comment, and the DBS details, without the share code |
| **Families** | Person | Address, husband or wife with their date of birth and age, children, and parents |
| **Children** | Child of somebody in the file | Date of birth and age, boy or girl, year group, school, parents, address, and whether they are on the app |
| **Serving** | Time on the rota | Date, service, team, role, shadowing, and whether it is coming, today or past |
| **Guests** | Guest | Name, designation, note, teams, and whether they have since joined |

A column the person may not read is left out of the file altogether, not left blank. The file is not protected by a password, so keep it somewhere safe. More on every export is in [Exports](/data/exports).

### The Guests card

Below the sections. A guest here is somebody who takes part without an account, such as a visiting preacher. Added once, they are offered wherever the app asks for a name, until they have an account of their own. The link `/volunteers#guests` goes straight to it.

| What you see | What it does |
|---|---|
| **Guests** and a number | How many have not joined yet. While searching it reads, for example, **2 of 9** |
| The arrow | Opens and shuts the card. It starts shut, and opens by itself when the search at the top of the page finds a guest |
| **+ Add guest** | Opens the form at the top of the card, with **Cancel** and **Add** (**Adding…**) |
| **Find a guest: name, designation or note** | Narrows the list, and says **3 guests found**, or **Nobody on the guest list matches “…”. Try fewer letters.** Shown when there are two guests or more |
| **Edit** | Turns the line into the same form, with **Cancel** and **Save** (**Saving…**) |
| **Now a member** | Links the guest to the account they now have, below |
| **Remove** | Asks first: "They come off every team, and off every rota and running order that names them, past services too. Their availability answers go. There is no undo. If they have simply joined the app, use “Now a member” instead: that keeps the record." |
| **Now members** | Guests who have joined, each with **Undo**, which breaks the link to the account at once, with no question asked |
| **Nobody on the list yet.** | There are no guests |

| Field | Kind | Needed | What it does |
|---|---|---|---|
| Designation | One line. It suggests Pastor, Ps, Apostle, Evangelist, Bishop, Rev, Br and Sr, and takes anything | No | Goes in front of the name |
| Name | One line, letters only | Yes | One line for each person. When adding, a name already there is refused: **… is already on the list.** |
| Note | One line | No | Shown under the name, such as where they are from |

Everybody who opens the page can read the list. Changing it needs `svc.guests`, and the buttons show only to whoever has it.

**Now a member** opens a box asking whether the guest has an account. It lists up to eight people, with the guest's name already in **Search people…**, or says **Nobody by that name.** Pressing one links them. If somebody of that name is also written into a family, it first shows that entry with a tick, and offers **Link both** (or **Link the guest only**) and **Back** (**Linking…**). Both are linked together, or neither is, and the family is told. That part needs `people.family`.

### Invitation history

At the foot of the page. It starts shut. Its counts show even then, once there is an invitation: how many are **outstanding**, in orange when some have waited a long time and blue otherwise, and how many **joined**, in green. **Show** and **Hide** open and shut it. Everybody who opens the page has the panel, and it lists only the invitations they could have made themselves: a Head given the page sees those to their own team.

| What you see | What it does |
|---|---|
| **All**, **Outstanding**, **Accepted**, each with a number | Chooses which invitations are listed |
| **Accepted**, in green | They have signed in at least once |
| **Waiting**, in blue | Not answered yet |
| **No reply**, in orange | Not answered, and 14 days or more have passed. The church can change the 14 |
| The team, **Invited by** a name and how long ago, and when they **joined** | The facts of the invitation. The name reads "somebody since removed" when that account has gone |
| **Send again** | Asks for the same address and team to be invited again (**Sending…**) |
| **Remove** | Takes an unanswered one off the list, after asking. **Remove it** does it (**Removing…**), and **Cancel** does not. It clears the line from this list and does not take back the email. The address can be invited again. Needs `people.invite` for that team, or `people.clear_records` |
| **Remove record** | The same for an accepted one. Their account is not touched. Needs `people.clear_records` |

Unanswered invitations come first, then the newest. With nothing to list it says **Nobody has been invited yet.**, **Nobody has accepted an invitation yet.**, or **No invitations are outstanding — everybody who was asked has arrived.**

### Empty, loading and failed

| What you see | When |
|---|---|
| Three grey bars | The people are being read |
| A red strip with **Try again** and **Dashboard** | They could not be read |
| **Nobody has signed up yet.** | There are no accounts |

## How it works

### From invitation to team

```mermaid
flowchart TD
  A["Somebody presses Send invite"] --> B{"May they invite to that team?"}
  B -->|"No"| C["Refused, nothing is sent"]
  B -->|"Yes"| D{"Does the address have an account?"}
  D -->|"Yes"| E["Refused, nothing is sent"]
  D -->|"No"| F["An account is made and the email goes"]
  F --> G["Their card is under Church Members, no team yet"]
  G --> H["They follow the link, which is their first sign-in"]
  H --> J["They join the team, if one was chosen"]
  H --> K["The invitation is marked accepted"]
  H --> L["They set a password, then fill in the joining form"]
```

- The link in the email opens the [page where a password is set](/screens/reset-password). After that comes the [joining form](/screens/joining-form).
- The history keeps one line for each address.
- Somebody can also sign up without an invitation. They too appear under **Church Members not on a team yet**.

### What a role changes

A role works from the moment it is given. The person does not have to sign out: their app hears of the change and draws its menu and buttons again. What each role may do is in [People and roles](/start/people-and-roles) and in [the grid](/access/the-grid).

- A Head or Assisting Head is always of one team. Admin, Overwatch and Pastor are for the whole church.
- One person can hold several roles, and has everything each of them gives.
- Nobody can take their own Admin away on this page. The database never lets the Owner's be taken.

### What blocking does

Blocking takes effect at once. The database refuses everything a blocked person asks for, and phone messages stop going to them. They stay on their teams and on the rota, so somebody needs to take them off a coming service if they were due to serve. Unblocking puts everything back as it was. What they see is on [Closed, blocked and updating](/screens/closed-blocked-updating).

### Ownership

```mermaid
stateDiagram-v2
  state "Waiting for an answer" as W
  state "Accepted" as A
  state "Declined" as D
  state "Withdrawn" as X
  [*] --> W: "The Owner sends the offer"
  W --> A: "Accept ownership"
  W --> D: "Decline"
  W --> X: "Withdraw the offer"
```

There is one Owner and one offer at a time. On acceptance the other person becomes the Owner in the same moment, and both hold Admin afterwards. An offer has no end date.

### When a guest joins

Linking a guest to an account moves what they had to the account:

- Their teams, as core or guest, if the person linking may change those teams' members.
- Their answers about coming services, and their places on coming rotas, unless the account already has one at that service.
- Every session they were named on, past ones too.

Their answers and rota places at services that have finished are not carried over. Once linked, the guest's own places on teams, answers and rota places are deleted.

**Undo** breaks the link. It does not move those things back.

### Family links

A family is one household. That has effects the box tells you about before you link:

- A child linked to one of a married couple is the child of both.
- A brother or sister becomes the child of the same parents.
- A household holds at most two adults, so somebody who already has a husband or wife linked has to be unlinked first.
- Linking yourself to a family needs `people.contacts` as well. Otherwise, link your own from [your profile](/settings/profile), where the other person confirms it.

### DBS marks

A mark is for the details that were looked at. If the person changes their details while you have them open, the mark is refused and you are asked to look again. If they say they no longer have a DBS, the details are deleted and the history says so.

### Changes made by others

A role, team, name, guest, invitation or block changed by somebody else appears on the page by itself. See [Live updates](/database/live-updates).

## What it tells people

| What happens | Who is told | How | The words |
|---|---|---|---|
| Somebody is invited | The person invited | Email, at once | See [Emails](/messages/emails) |
| Ownership is offered | The person it is offered to | A line in the bell, and a phone message | The phone message says **Something needs you in the app.** The offer itself is on this page |
| The offer is accepted or declined | The Owner who made it | The same | The same |
| A family link is made or taken away, or somebody is written in, changed or taken off | The people the change is about who have an account, and the adults of the household. Never the person who did it | A line in the bell, and a phone message | **A church Admin has updated your family in the app. Open your profile to see.** |

- A person who has not read a family message is not sent another about the same family for 6 hours.
- Nobody is told when a role is given or taken, when they are put on a team here, when a DBS is marked, when a guest is linked to their account, or when an account is blocked or removed. If they should know, tell them.

How phone messages work is in [Phone messages](/messages/phone-push).

## What is kept, and for how long

| What | Where | How long | More |
|---|---|---|---|
| Accounts and their details | `profiles` | Until the account is removed | [People](/database/people) |
| Roles | `user_roles` | Until taken away, or the account or team is removed | [People](/database/people) |
| Who is the Owner, and past offers | `app_owner`, `ownership_transfers` | Offers stay until one of the two accounts is removed | [People](/database/people) |
| Blocks, with the reason and who did it | `account_blocks` | Deleted when the account is unblocked or removed | [People](/database/people) |
| Invitations | `invitations` | Until the line is removed, or the account is | [People](/database/people) |
| Team membership | `department_members` | Until taken off the team, or the account or team is removed | [Teams](/database/teams) |
| Guests | `guests` | Until removed, with their places on teams, on the rota and on sessions. One who joined is kept, under **Now members** | [Teams](/database/teams) |
| Families | `households`, `household_members` | Until unlinked or removed. A household with no account left in it is deleted, with whoever was written into it | [Families](/database/families) |
| DBS details and their history | `dbs_details`, `dbs_log` | Details until the person says they have none, or the account goes. The history until the account goes | [Families](/database/families) |
| The export | Nowhere in the app. It is on your device, and with whoever it was emailed to | Yours to delete | [Exports](/data/exports) |

## Settings that change this page

| Setting | Where | Starts at | What it changes |
|---|---|---|---|
| **An invitation is stale after** | [Settings › Page by Page](/settings/page-by-page) | 14 days, from 1 to 120 | When an unanswered invitation reads **No reply** |
| The Volunteers switch | [Settings › Overwatch](/settings/overwatch) | Off | Whether Overwatch can open the page |
| Every right in the tables above | [Settings › Access & Privileges](/settings/access-and-privileges) | As above | Who sees which buttons and facts |
| The names of the page and of its menu entry | [Settings › Menu](/settings/menu) | Volunteers, People | The heading, the tab and the menu |

## When something goes wrong

Messages from the invite form:

| What went wrong | What they see |
|---|---|
| The address has an account. One that was invited, and has never signed in, can be sent the invitation again | **That address already has an account.** |
| They may not invite to that team | **Inviting people to that team is not open to you.** |
| Too many emails in an hour | **Too many invitations have gone out in the last hour — that is a limit on the account, not on this address. Try again shortly.** |
| Anything else | **Could not send that invitation.**, or **Could not send that invitation again.** from the history |

Messages from the rest of the page:

| What went wrong | What they see |
|---|---|
| Removing your own account | **You cannot remove your own account** |
| Blocking your own account | **You cannot block your own account** |
| Removing, blocking or unblocking somebody who is an Admin, without being the Owner | **That person is an Admin. Take their Admin role away first, or ask the Owner to remove the account.** For a block it ends "to block the account" or "to unblock the account" |
| Blocking the Owner | **The owner's account cannot be blocked** |
| Removing the Owner | **The owner's account cannot be removed — transfer ownership first** |
| A second offer of ownership while one waits | **There is already an offer outstanding — cancel it first** |
| Answering an offer that has been withdrawn | **That offer is no longer open** |
| They already hold the role, or are on the team | **They already hold that role.**, **They are already on that team.** |
| A name with numbers or symbols | A message saying a name is letters, with a space, a hyphen, an apostrophe or a full stop between them |
| DBS details changed while they were open | **These details were changed after you opened them. Look at them again before you mark them verified.** |
| Marking your own DBS, when you are not the Owner | **Somebody else has to check your own DBS.** |
| No right to do it, taken away while the page was open | **You don't have permission to do that.** |
| The server did not answer | **Could not reach the server. Check your connection and try again.** |
| No signal while looking for a family member | **You are offline, so names cannot be looked up.** |
| A name could not be looked up for another reason | **Could not look that name up. Try again in a moment.** |
| Linking a husband or wife to somebody who already has one | A message saying they already have a husband or wife linked, and to unlink them first |
| Linking a child who already has a parent in another household | A message saying the child is already linked to a parent, and what to do |
| Part of the export could not be read | "The file was made without …: that could not be read just now. Export again to try for it." |
| An answer to an offer of ownership, or its withdrawal, did not work | **That did not go through.** |
| Anything else with a guest | **Could not add that guest.**, **Could not save that change.**, **Could not link that guest.**, **Could not remove that guest — they may still be named on a service.** |
| Anything else with a DBS or an invitation | **Could not mark it verified.**, **Could not take the check back.**, **Could not remove that invitation.** |
| Anything else | **Could not grant that role.**, **Could not remove that role.**, **Could not add them to that team.**, **Could not block that account.**, **Could not unblock that account.**, **Could not remove that person.**, **Could not send that offer.**, **Could not link them.**, **Could not build the export.** and others like them |

An Admin is also shown the database's own message, to help find the cause.

## Where it lives in the code

- `frontend/src/pages/VolunteersPage.tsx`
- `frontend/src/pages/VolunteersPage.test.tsx`
- `frontend/src/components/InviteDialog.tsx`
- `frontend/src/components/InvitationHistory.tsx`
- `frontend/src/components/OwnershipTransfer.tsx`
- `frontend/src/components/BlockAccountDialog.tsx`
- `frontend/src/components/FamilyLinksDialog.tsx`
- `frontend/src/components/PersonPicker.tsx`
- `frontend/src/components/DbsCheckDialog.tsx`
- `frontend/src/components/ExportVolunteersDialog.tsx`
- `frontend/src/components/GuestRollCard.tsx`
- `frontend/src/components/ActionMenu.tsx`
- `frontend/src/components/ConfirmAction.tsx`
- `frontend/src/lib/volunteerExport.ts`
- `frontend/src/lib/volunteerExportData.ts`
- `frontend/src/lib/invitations.ts`
- `frontend/src/lib/accountBlocks.ts`
- `frontend/src/lib/familyLinks.ts`
- `frontend/src/lib/personJoined.ts`
- `frontend/src/lib/guests.ts`
- `frontend/src/lib/dbs.ts`
- `frontend/src/lib/overwatch.ts`
- `frontend/src/lib/pageOpening.ts`
- `frontend/src/lib/searchMatch.ts`
- `supabase/functions/invite/index.ts`
- `supabase/migrations/0033_ownership.sql`
- `supabase/migrations/0086_the_team_on_the_invitation_was_only_a_label.sql`
- `supabase/migrations/0144_people_reads_the_grid.sql`
- `supabase/migrations/0277_nothing_in_settings_is_fixed.sql`
- `supabase/migrations/0279_an_account_can_be_blocked_without_being_removed.sql`
- `supabase/migrations/0328_a_link_says_husband_wife_son_or_sister.sql`
- `supabase/migrations/0332_somebody_who_joins_is_linked_once.sql`
- `supabase/migrations/0335_a_dbs_mark_is_for_the_details_that_were_checked.sql`
