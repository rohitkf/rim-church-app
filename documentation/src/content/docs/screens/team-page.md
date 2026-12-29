---
title: A team's page
description: One team's own page, with who is on it, its handbook, its roles, each role's checklist and its permanent people.
sidebar:
  order: 19
---

Every team has a page of its own. It says who is on the team and who leads it, holds the team's handbook, and, for a service team, keeps the roles the team fills at a service, the checklist of each role, and the people who hold a role permanently. It is where a Team Head adds and removes people, and where somebody new is invited straight onto the team.

The address is `/departments/` followed by the team's own code, for example the address you land on after pressing a card on [Teams](/screens/teams). The app's search and a person's page lead here too. The browser's tab is named after the team.

## Who can open it

It opens with the same right as the list of teams, `page.departments`.

| Kind of person | Out of the box | Can the church change it? |
| --- | --- | --- |
| Owner | Yes, every team | No, always yes |
| Admin | Yes, every team | Yes |
| Overwatch | Yes, every team | Yes, in [Settings › Overwatch](/settings/overwatch) |
| Pastor | No | Yes, it can be given |
| Team Head | Yes | Yes |
| Assisting Head | Yes | Yes |
| Team Coordinator | Yes, as the Team Member they are | It follows the Team Member's cell |
| Team Member | Yes | Yes |
| Church Member | No | Yes, it can be opened to them |
| Signed out | No | No |

- The **page** enforces this. Somebody who may not open it is taken to the Dashboard.
- **Who is on the team and its handbook are held by the database.** They are given to the Owner, Admins, Overwatch, the team's Heads and Assisting Heads, and its members, core and guest. Whoever may open [Volunteers](/screens/volunteers) can also read who is on any team.
- Somebody who opens the page of a team they are not on sees its name and its roles, and an empty list of members.
- The names of a team's roles, groups and checklists can be read by anybody signed in. The rota and the running order need them.
- Who is permanent on a role can be read by anybody on a team, and by whoever may open the [Team Rota](/screens/team-rota). A Church Member given only this page does not see it.

## Who can do what

| What | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | The right |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| See who is on the team | Yes | Yes | Yes | No | Own team | Own team | Own team | Own team | No | Being on the team, or seeing every team |
| Open the handbook | Yes | Yes | Yes | No | Own team | Own team | Own team | Own team | No | The same |
| See roles, checklists and permanent people | Yes | Yes | Yes | No | Yes | Yes | Yes | Yes | No | `page.departments` |
| See the **Under 18** mark | Yes | Yes | No | No | Yes | Yes | No | No | No | `people.minors` |
| See how old people are | Yes | Yes | No | No | No | No | No | No | No | `people.ages` |
| See email addresses | Yes | Yes | No | No | No | No | No | No | No | `people.contacts` |
| See DBS standing | Yes | Yes | No | Yes, on a page they can open | No | No | No | No | No | `people.compliance` |
| Add, remove, and change core or guest | Yes | Yes | No | No | Own team | Own team | No | No | No | `team.members` |
| Invite somebody by email | Yes | Yes | No | No | Own team | Own team | No | No | No | `people.invite` |
| Upload, replace or remove the handbook | Yes | Yes | No | No | Own team | Own team | No | No | No | `team.edit` |
| Add, rename, move, order and delete roles | Yes | Yes | No | No | Own team | Own team | No | No | No | `team.roles` |
| Add, rename and delete groups | Yes | Yes | No | No | Own team | Own team | No | No | No | `team.groups` |
| Change a role's checklist | Yes | Yes | No | No | Own team | Own team | No | No | No | `team.checklists` |
| Choose permanent people | Yes | Yes | No | No | Own team | Own team | No | No | No | `rota.assign` |
| Choose the permanent Team Coordinator | Yes | Yes | No | No | Own team | Own team | No | No | No | `rota.assign`, and being an Admin or leading the team |
| Open **What this team may do** | Yes | Yes | No | No | No | No | No | No | No | `app.permissions` |

- "Own team" for a Team Head or Assisting Head is the team they lead.
- Every one of these can be given or taken away in [Access & Privileges](/settings/access-and-privileges): for a kind of person, for one team, or for one person by name.
- The database checks the right again on every save.
- Making somebody a Team Head or Assisting Head is not done here. It is done on [Volunteers](/screens/volunteers).

## What is on the page

### The top

| What you see | What it does | Who sees it |
| --- | --- | --- |
| The team's name | The page's title | Everybody on the page |
| **In Media** | The group the team is under on [Teams](/screens/teams), when it is under one | Everybody on the page |
| "Who is on this team, who else can see it, and the roles it fills." | Explains the page. For a church team it reads "A church team: who is on it, and who else can see it." | Everybody |
| **Open handbook (PDF)** or **Open handbook (Word)** | Opens the handbook in a new tab | People on the team, Admins and Overwatch, when there is one |
| **What this team may do** | Opens this team's rights in [Access & Privileges](/settings/access-and-privileges) | `app.permissions` |
| **Invite someone** | Opens the invitation, described below | `people.invite` for this team |
| **Upload handbook** or **Replace handbook** | Opens the upload window | `team.edit` for this team |
| **Remove** | Asks, then takes the handbook away | `team.edit` for this team, when there is one |
| A box reading "Find somebody on this team" | Narrows both lists as you type | When the team has two or more people with accounts |

The search looks at names, at the words head, assisting and member, and at the email address for a reader who is shown emails. Under it: "4 core, 1 guest found", or "Nobody on this team matches “…”. Try fewer letters." People from the guest roll with no account are always shown, whatever is typed. The search is not remembered.

### Core members

A core member is one of the team's own people. The badge beside the heading, for example **12 Active**, counts core members with an account.

The Team Head comes first, then Assisting Heads, then everybody else from A to Z. Where there is room it is a table, and its headings stay in sight as you scroll. On a phone each person is a card with the same facts.

| What you see | What it means | Who sees it |
| --- | --- | --- |
| Name, with a small sign beside it | A green dot is **Online**, a grey ring is **Offline**: whether they have the app open now | Everybody who sees the list |
| **Under 18** | An orange mark | `people.minors` |
| **Age** | Their age, for people whose date of birth is known. A card says "34 years old". The date itself is not on this page | `people.ages` |
| **On this team** | **Team Head**, **Assisting Head** or **Team Member**. On a card, only **Head** and **Assisting** are marked | Everybody who sees the list |
| **Contact** | Their email address | `people.contacts` |
| **Compliance** | Their DBS standing, in the table below | `people.compliance` |
| **Make a guest** | Moves them to the guest members | `team.members` for this team |
| **Remove** | Takes them off the team | `team.members` for this team |

The DBS label is one of these. [DBS Checks](/screens/dbs-checks) explains them.

| Label | Meaning |
| --- | --- |
| **DBS verified** | Somebody has checked the details |
| **DBS to check** | They gave the details, and nobody has checked them yet |
| **DBS: no details** | They said they have one, and gave no details |
| **No DBS** | They said they have none |
| **DBS not given** | They have not said |

A person whose profile cannot be found is listed as **Unknown user**. With nobody at all, the card says "No core members yet."

### People with no account

Somebody who helps and has no account can still be listed on a team. They come from the church's **guest roll**. They are marked **No account yet**, with "On the guest roll. Link them there once they sign up." under their name. They sit after the people with accounts, in the core or the guest card.

- They can be put on the rota. They are not asked for availability, because there is nobody to ask.
- They have the same two buttons as everybody else. Removing one says "They come off this team’s coming rotas. They stay on the guest roll and can be added back at any time."
- When they sign up and are linked on the roll, which is on [Volunteers](/screens/volunteers), they become an ordinary member of the team. Their availability and their place on services still to come move to their account. This happens for each team whose members the person doing the linking may change.

### Adding somebody

At the foot of **Core members**, for whoever may change who is on the team (`team.members`).

| Field or button | What it does |
| --- | --- |
| **Add by name, or their full email** | Required. The grey words say "Start typing a name…". After two letters and a short pause it suggests up to 8 people with accounts, leaving out those already on the team |
| **Type** | **Core** or **Guest**. It starts on **Core** |
| **Add** | Puts them on the team. It says **Adding…** while it works |

- After choosing a suggestion it says "Adding (name)", so you know which person was understood.
- While it looks it says **Searching…**. With nobody found it says "No matching registered user." and offers **Add “…” to the guest roll instead**.
- An email address has to be the whole address of an account. If there is none, nobody is added and the page says "No registered user matches that — pick someone from the suggestions."
- Pressing **Add** with a name nobody has does not fail. A box says "(name) has no account here." and asks "Add them to the guest roll and to this team as a core member? They can be put on the rota, but are not asked for availability until they sign up and are linked on the roll." Press **Add to the roll**, or **Not now** to leave it. The name stays in the box.
- If the name is already on the guest roll, that person is used rather than a second one made. Capitals do not matter.
- A name may have letters, spaces, hyphens, apostrophes and full stops, and has to start with a letter.

### Guest members

"People from other teams who can see this team's pages." A guest helps now and then. They are listed from A to Z, with the same marks for age, email and under 18 where you may see them. The buttons are **Make core** and **Remove**. With nobody, it says "No guests yet."

### The questions it asks about people

| Question | What it says | Button |
| --- | --- | --- |
| **Make (name) a guest?** | "Guests are not counted when the team looks short, and are not chased for an answer on availability." | **Make a guest** |
| **Make (name) a core member?** | "Core members are counted when the team looks short, and are asked whether they can serve." | **Make core** |
| **Make (name) a guest?**, for somebody with no account | "Guests are not counted when the team looks short." | **Make a guest** |
| **Make (name) a core member?**, for somebody with no account | "Core members are counted when the team looks short. With no account, they are not asked for availability." | **Make core** |
| Any of these, on a church team | "It says who the team is made of. Nothing else changes." | The same |
| **Remove (name) from the team?** | "They come off this team’s coming rotas. They keep their account and can be added back at any time." For somebody with no account: "They come off this team’s coming rotas. They stay on the guest roll and can be added back at any time." | **Remove** |

Each has **Cancel**, and the Escape key does the same.

### Inviting somebody new

**Invite someone** opens **Invite somebody**: "They get an email with a link to set a password and sign in. Nothing happens to their account until they follow it."

| Field | Required | Notes |
| --- | --- | --- |
| **Their email** | Yes | Up to 320 characters |
| **First name (optional)** | No | Up to 80 letters. "Saves them filling it in when they arrive." |
| **Last name (optional)** | No | Up to 80 letters |
| **On the team as** | Yes | **Core member** or **Guest**. It starts on **Core member**. "Core is somebody the team is short of when they cannot serve. A guest helps when they are about, and is not counted." |

**Send invite** sends it (**Sending** while it works). Then it says "Invitation sent to (email)." and **Cancel** becomes **Done**, so several people can be invited one after another.

The account is made when the invitation is sent, so an address in use cannot be invited: the app says "That address already has an account." An invitation nobody has answered yet can be sent again to the same address. To put that person on another team, or to change core or guest, use **Add** on the team's page. When the person follows the link and comes in for the first time, they are put on this team by themselves, as the type you chose. The link opens the page where they [set a password](/screens/reset-password).

### The handbook

"One document per team, PDF or Word (.docx), up to 10 MB."

| What you see | What it does |
| --- | --- |
| **Upload the (team) handbook** or **Replace the (team) handbook** | The window's title |
| "Drag the handbook here, or **browse**" | Drop a file on it, or press to choose one. The upload starts as soon as a file is chosen |
| A turning ring, with **Uploading…** | The file is on its way. Its name and size are under the ring. The ring does not measure how much is left |
| **Handbook uploaded**, with a green tick | It is saved. **Done** shuts the window |
| **That didn't work**, with a red cross | The reason is under it. **Try another file** starts again |
| **Cancel** | Shuts the window before a file is chosen, or after one failed. Escape does the same |

- A new handbook replaces the old one: "Uploading a new one replaces what is there now." The old file is not kept.
- The window cannot be shut while a file is on its way.
- **Remove** asks **Remove this handbook?** "The team loses access to it straight away. You can upload a new one at any time." The buttons are **Cancel** and **Yes, remove** (**Removing…** while it works).
- The handbook is private. The link behind the button is good for five minutes. The app asks for a new one every four minutes while the page is open.

### Roles

Shown for service teams only. The text reads: "The jobs this team fills at a service. These are the options offered when building the Team Rota. A role can have permanent people, who are on the rota of every service without being chosen each time."

**Team Coordinator** stands at the top in its own coloured box, marked **Built in**. Every service team has it. It cannot be renamed or deleted, but it can have a checklist and permanent people.

| What you see on a role | What it does | Who sees it |
| --- | --- | --- |
| A grip at the left | Hold and drag to change the order, within its group. With the keyboard, choose the grip and press Arrow Up or Arrow Down | `team.roles` |
| The role's name | | Everybody on the page |
| "Permanent: …" | Who holds it permanently. One kind of service is named in brackets | Everybody on the page, when somebody does |
| **Permanent**, with a number | Opens the list of permanent people | Whoever may choose them, or everybody when somebody is on it |
| **Checklist**, with a number | Opens the role's checklist | Everybody on the page |
| **Edit** | Opens **Name** and **Group**. The group is saved as soon as it is chosen. The name is saved by **Save** | `team.roles` |
| **Delete** | Asks **Delete the role (role)?** "Its checklist goes with it, and anyone assigned to it on a future service loses that assignment." | `team.roles` |

With a mouse, **Edit** and **Delete** appear when you point at the role. On a touch screen they are always there.

At the foot of the card:

| Field or button | What it does | Who sees it |
| --- | --- | --- |
| **New role** | The role's name. Required. The grey words say "Cameraman, Sound Desk, Usher…" | `team.roles` |
| **Group** | Which group to put it in, if the team has groups | `team.roles` |
| **Permanent person (optional)** | Somebody on the team who will hold it at every service. It starts on **Nobody yet** | Also needs `rota.assign` |
| **Add** | Makes the role | `team.roles` |
| **Add a group** | Opens **New group** ("Worship Leaders, Backing Vocals, Band…"), with **Add group** and **Cancel** | `team.groups` |

With no roles, the card says "No roles yet — add the first one below." to people who may add one, and "No roles defined yet." to others.

### Groups of roles

A group is a heading that keeps like roles together. Each heading shows how many roles are under it.

- **Rename** sits beside the heading, for `team.groups`. With a mouse it appears when you point at the heading. On a touch screen it is always there.
- It turns the heading into a box, with **Save**, **Cancel** and **Delete group**. That is the only place a group is deleted.
- An empty group says "Nothing filed here yet — move a role in with its group dropdown."
- A group's name can be 60 characters long, and a team cannot have two of the same name.
- Roles in no group are under **Everything else**, when the team has groups.
- **Delete the group (group)?** "The 3 roles in it are kept — they just stop being filed under this name."

### A role's checklist

What the person holding the role has to do at every service. It is copied to them on [Checklists](/screens/checklists).

| Column | What belongs there |
| --- | --- |
| **Before the service** | "Done before the doors open." |
| **During the service** | "Done while the service runs." |
| **After the service** | "Done once everyone has gone." |

Each column shows its number of lines, or "Nothing here yet." For people with `team.checklists`, a line has these:

| What you see | What it does |
| --- | --- |
| A grip | Drag, or press Arrow Up and Arrow Down, to change the order |
| **Make optional** / **Make required** | An optional line is marked **Optional** and "Only counts towards readiness once the person holding the role ticks it". A required one "Counts towards readiness at every service" |
| **Edit** | Turns the line into a box. Enter or **Save** keeps it, Escape or **Cancel** does not |
| **Remove** | Asks **Remove this checklist line?** and says the line comes off this role for every service |
| A box and **Add** at the foot of the column | Adds a line |
| **Already on another role** | As you type, up to five lines that other roles of this team have in the same column. Press one to add it at once. Beside each is the role that has it, or how many roles when it is more than two |

**Copy from…** opens **Copy a checklist**, to take lines from another role of the team. It is there only when another role has a checklist. Beside it: "Take another role’s checklist, all of it or the parts you pick."

1. Choose the **Role to copy from**. Each is shown with its number of lines.
2. Every line this role does not have is already ticked. Untick the ones to leave. **Select all** and **Select none** do a whole column. Lines this role already has are grey and say "already here". A column with no lines says "(role) has nothing here."
3. Press **Copy 5 items** (it says how many).

It then says "Copied 5 items from (role)." or "Nothing new to take from (role) — this role already has all of it." The window says what to expect: "It is a copy: once the lines are here they are this role’s, and changing them changes nothing anywhere else."

### Permanent people

A permanent person holds a role as a matter of course. The panel says: "On the rota of every service to come, without being chosen each time. Take somebody off one service on the Team Rota and they stay off that one; say “can’t serve” and they come off as anybody would."

| Field or button | What it does |
| --- | --- |
| **Person** | Somebody on the team who is not already permanent on this role. When there is nobody left it says "Everybody on the team already is" |
| **At** | **Every service**, or one kind of service. The kinds offered are those of the services coming up |
| **Make permanent** | Saves it, and puts them on the rota of the services to come. It says **Adding…** while it works |
| The list beside a person's name | Changes which services they are permanent at. Saved at once. Going from every service to one kind takes them off the other services to come that this had put them on. Somebody who may only read sees the words, not a list |
| **Remove** | Asks **Stop (name) being permanent on (role)?** "They come off the services still to come that this put them on. Services already held, and any they were put on by hand, stay as they are." The buttons are **Delete** and **Cancel** |

- A message says what happened, for example "(name) is permanent on (role): on the rota for 6 services to come", "(name) is permanent on (role). No service to come needed changing", or "(name) is no longer permanent on (role): off 3 services to come".
- A person with no account cannot be permanent.
- With nobody, it says "Nobody is permanent on this role."

### Loading and not found

| When | What you see |
| --- | --- |
| Loading | Three grey bars |
| There is no such team, or the link is wrong | **Team not found**, "It may have been removed, the link may be wrong, or it may not be open to you.", with **All teams** and **Back to the Dashboard** |
| Something could not be read | What went wrong, with **Try again** and **Dashboard** |

## How it works

### Getting onto a team

```mermaid
flowchart TD
    A["Somebody is to join the team"] --> B{"Do they have an account?"}
    B -->|"Yes"| C["Add by name or email"]
    B -->|"Yes, and they ask"| D["A request, answered on Teams"]
    B -->|"No, but they will"| E["Invite someone"]
    B -->|"No, and may never"| F["Add to the guest roll"]
    E --> G["They follow the link and set a password"]
    F --> H["Listed as No account yet"]
    H --> I["They sign up and are linked on the roll"]
    C --> J["On the team, core or guest"]
    D --> J
    G --> J
    I --> J
```

### Core and guest

| | Core member | Guest |
| --- | --- | --- |
| Sees the team's page and handbook | Yes | Yes |
| Can be put on the rota | Yes | Yes |
| Asked and reminded whether they can serve | Yes, on a service team | No |
| Counted when the team looks short | Yes | No |

A Team Head is on the list like anybody else, as core or guest. Leading the team is a separate standing, so taking a Head off this list does not stop them being its Head.

### Taking somebody off a team

- They lose the team's page, handbook and chat at once, unless they lead it or see every team for another reason.
- If they were permanent on a role, that ends, and they come off the services still to come that it put them on.
- A place on the rota somebody gave them by hand stays. Take it off on the [Team Rota](/screens/team-rota).
- For somebody with no account, every answer and every place on the rota for this team goes with them.

### How a permanent person reaches the rota

```mermaid
flowchart TD
    A["A service is coming up"] --> B{"Is the role theirs at this kind of service?"}
    B -->|"No"| X["Left off"]
    B -->|"Yes"| C{"Have they said they cannot serve?"}
    C -->|"Yes"| X
    C -->|"No"| D{"Do they already hold a role at it?"}
    D -->|"Yes"| Y["Left as it is"]
    D -->|"No"| E["Put on the rota"]
```

- It covers services from today on that have not finished.
- If a person is permanent on two roles that meet at one service, the older of the two holds.
- Only an Admin, or the team's Head or Assisting Head, can choose a permanent Team Coordinator, because the coordinator verifies the team's checklist. Only they can name a role "Coordinator" or "Team Coordinator" too.

### Being up to date

Somebody else's change to the members, roles, checklists or permanent people appears on an open page by itself. See [Live updates](/database/live-updates).

## What it tells people

| When | Who is told | How |
| --- | --- | --- |
| Somebody is invited | The person invited | An email with a link to set a password. See [Emails](/messages/emails) |
| Somebody is added, removed, or changed between core and guest here | Nobody | Tell them yourself |
| A handbook is uploaded, replaced or removed | Nobody | |
| A role, group or checklist changes | Nobody | |

Being added by answering a request does tell the person. That is on [Teams](/screens/teams).

## What is kept, and for how long

| What | Table | How long |
| --- | --- | --- |
| Members, core or guest | `department_members` | Until taken off, or the team or the account goes |
| People from the guest roll on this team | `department_guests` | The same. Their entry on the roll stays |
| Roles and groups | `department_roles`, `department_role_groups` | Until deleted. Deleting a group keeps its roles |
| Checklist lines | `department_role_checklist_items` | Until removed, or the role goes. A line's ticks at past services go with it |
| Permanent people | `department_role_permanents` | Until removed, or they leave the team, or the role goes |
| Invitations sent | `invitations` | Until cleared on [Volunteers](/screens/volunteers) |
| The handbook | A private file store named `handbooks` | Until replaced or removed |

- Nothing removed here goes to [Recently deleted](/data/recently-deleted), and nothing can be undone. Add it again instead.
- When a role is deleted, everybody in it comes off the services still to come. Places on services that have finished stay, and keep the role's old name. Look over the coming rotas after deleting a role.
- There is no export button on this page. Members can be exported from [Volunteers](/screens/volunteers).
- The tables are described in [Teams in the database](/database/teams), [Rota in the database](/database/rota) and [People in the database](/database/people). The file store is in [File rules](/database/file-rules).

## Settings that change this page

| Setting | Where | What it does |
| --- | --- | --- |
| Who can open Teams | [Access & Privileges](/settings/access-and-privileges) | Opens or shuts this page along with the list |
| The rights in the table above | [Access & Privileges](/settings/access-and-privileges). **What this team may do** goes straight to this team's own | Who may change the team, and who sees ages, emails and DBS |
| Whether Overwatch sees Teams | [Settings › Overwatch](/settings/overwatch) | Shuts the page to Overwatch |
| Service team or church team | The team's card on [Teams](/screens/teams) | Whether the roles are here, and whether members are asked to serve |

The handbook's limit of 10 MB is fixed. It is shown in [Page by Page](/settings/page-by-page).

## When something goes wrong

| What happened | What you see |
| --- | --- |
| Adding somebody already on the team | "They are already on that team.", or "That already exists." for somebody on the guest roll |
| Adding somebody failed, or no account has that email address | "Could not add member.", or "Could not add them to the roll." |
| Core or guest did not change | "Could not change that membership." |
| A person with no account could not be removed | "Could not remove them." |
| Your right was taken away while the page was open | "You don't have permission to do that.", or "You cannot change who is on this team." |
| The invited address has an account | "That address already has an account." Add them by name instead |
| The address is not an address | "That doesn't look like an email address." |
| Too many invitations | "Too many invitations have gone out in the last hour — that is a limit on the account, not on this address. Try again shortly." |
| You may not invite to this team | "Inviting people to that team is not open to you." |
| Any other trouble inviting | "Could not check that address." or "Could not send that invitation." |
| The wrong sort of file | "That file type isn’t allowed — upload a PDF or a Word .docx." |
| An empty file, or one too large | "That file is empty.", or how big it is and that the limit is 10 MB |
| The upload broke off | "Upload failed." |
| The handbook could not be removed | "Could not remove the handbook." |
| No handbook button, though the card on Teams says there is one | You are not on this team, or the link could not be made. Reload the page |
| Two roles or groups with one name | "That already exists." |
| Naming a role Coordinator without leading the team | "Only an Admin, or the team's Head or Assisting Head, can name a Coordinator role." |
| The role was made and its permanent person was not saved | "(role) was added, but (name) could not be made permanent on it." Open **Permanent** on the role and try again |
| Permanent people did not save | "Could not make them permanent.", "Could not change that." or "Could not remove them." |
| Choosing permanent people without the right | "Choosing who is permanently on a role is for whoever arranges this team's rota.", or, for the coordinator, "Only an Admin, the team's Head or Assisting Head can name its permanent Coordinator." |
| Somebody deleted the role meanwhile | "That role is no longer here." |
| The person left the team meanwhile | "They are not on this team. Add them to the team first." |
| A role did not save | "Could not add that role.", "Could not rename that role.", "Could not move that role.", "Could not delete that role." or "Could not reorder the roles." |
| A group did not save | "Could not add that group.", "Could not rename that group." or "Could not delete that group." |
| A checklist line did not save | "Could not add that item.", "Could not change that item.", "Could not delete that item." or "Could not reorder the checklist." |
| Copying a checklist failed | "Could not copy that checklist." |
| No connection | "Could not reach the server. Check your connection and try again." |

An Admin is also shown the database's own message, to help find the cause.

## Where it lives in the code

- `frontend/src/pages/DepartmentDetailPage.tsx`
- `frontend/src/components/DepartmentRolesCard.tsx`
- `frontend/src/components/RolePermanents.tsx`
- `frontend/src/components/InviteDialog.tsx`
- `frontend/src/components/HandbookUploadModal.tsx`
- `frontend/src/lib/designation.ts`
- `frontend/src/lib/guests.ts`
- `frontend/src/lib/handbookFile.ts`
- `frontend/src/lib/useHandbookUrl.ts`
- `frontend/src/lib/uploadLimits.ts`
- `frontend/src/lib/roleGroups.ts`
- `frontend/src/lib/rolePermanents.ts`
- `frontend/src/lib/copyChecklist.ts`
- `frontend/src/lib/checklistSuggestions.ts`
- `frontend/src/lib/checklistPhase.ts`
- `frontend/src/lib/useDragReorder.ts`
- `frontend/src/lib/dbs.ts`
- `frontend/src/lib/minors.ts`
- `frontend/src/lib/birthDates.ts`
- `supabase/functions/invite/index.ts`
- `supabase/migrations/0135_teams_and_roles_reads_the_grid.sql`
- `supabase/migrations/0161_a_team_can_list_somebody_with_no_account.sql`
- `supabase/migrations/0282_a_role_can_have_permanent_people.sql`
- `supabase/migrations/0421_church_teams_and_who_approves_a_category_first.sql`
