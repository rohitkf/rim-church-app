---
title: Teams
description: The list of the church's teams, with who can join, make, rename, recolour and delete them, and who signs checklists off.
sidebar:
  order: 18
---

Teams is the list of every team in the church that you are part of, or, for an Admin, every team there is. Each team has a card with its name, its colour and how many people are on it. Press a card to open [the team's own page](/screens/team-page). This is also where a new team is made, where a team is renamed, recoloured, moved to the other kind or deleted, where people ask to join a team, and where a head answers them.

The address is `/departments`. In the menu it is **Teams**, in the group **Teams & Rota**. In the code a team is called a "department", which is why the address says so.

There are two kinds of team:

| Kind | What it means |
| --- | --- |
| **Service team** | "On the rota, asked who can serve, and called for a time." |
| **Church team** | "The rest of church life: the office, food, missions. Never on the rota or asked to serve." |

## Who can open it

The right that opens this page, and every team's own page, is `page.departments`.

| Kind of person | Out of the box | Can the church change it? |
| --- | --- | --- |
| Owner | Yes | No, always yes |
| Admin | Yes | Yes |
| Overwatch | Yes | Yes, in [Settings › Overwatch](/settings/overwatch) |
| Pastor | No | Yes, it can be given |
| Team Head | Yes | Yes |
| Assisting Head | Yes | Yes |
| Team Coordinator | Yes, as the Team Member they are | Not for a coordinator alone. It follows the Team Member's cell |
| Team Member | Yes | Yes |
| Church Member | No | Yes, it can be opened to them |
| Signed out | No | No |

- A person with two standings has both. A Pastor who is also on a team opens the page as a Team Member.
- The church can set the page to everyone, people on a team, Heads and Admins, Admins, or the Owner. See [Page access](/access/page-access) and [Access & Privileges](/settings/access-and-privileges).
- Somebody who may not open it is taken to the Dashboard and does not find it in their menu. The teams' names and colours are shared with the rota, the calendar and other pages, so everybody signed in can read them.
- What is **inside** a team, meaning who is on it and its handbook, is held by the database. So is every change made from this page.

## Who can do what

| What | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | The right |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| See the cards | Yes, every team | Yes, every team | Yes, every team | No | Own team | Own team | Own team | Own team | No | `page.departments` |
| Make a team | Yes | Yes | No | No | No | No | No | No | No | `team.create` |
| Make, change or delete a group of teams | Yes | Yes | No | No | No | No | No | No | No | `team.create` |
| Delete a team | Yes | Yes | No | No | No | No | No | No | No | `team.create` |
| Rename or recolour a team | Yes | Yes | No | No | Own team | Own team | No | No | No | `team.edit` |
| Move a team between service and church | Yes | Yes | No | No | Own team | Own team | No | No | No | `team.edit` |
| Choose the team that signs checklists off | Yes | Yes | No | No | No | No | No | No | No | `team.create` and `team.edit` for every team |
| Name people who also give the final approval | Yes | Yes | No | No | No | No | No | No | No | `team.create` and `team.edit` for every team |
| Open **What it may do** | Yes | Yes | No | No | No | No | No | No | No | `app.permissions` |
| Ask to join a team | No need | No need | No | No | Yes | Yes | As a Team Member | Yes | No | `team.request_join` |
| Withdraw a request | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | None needed |
| Answer requests to join | Yes | Yes | No | No | Own team | Own team | No | No | No | `team.join` |
| Clear answered requests | Yes | Yes | No | No | No | No | No | No | No | `people.clear_records` |

- "Own team" for a Team Head or Assisting Head means the team they lead. A Head of one team is an ordinary member on another.
- The Owner, an Admin and Overwatch are not shown the panel for asking to join, because they already see every team. An Admin joins a team by adding themselves on its page.
- `team.request_join` cannot be given to Overwatch. A Team Head can still add them by name.
- For a Church Member to ask, two things have to be opened to them: the page, and `team.request_join`. Out of the box a Team Head adds them instead.
- All the other rights can be given or taken away in [Access & Privileges](/settings/access-and-privileges), for a kind of person, for one team, or for one person by name. See [How rights work](/access/how-rights-work).
- The database checks each of these rights again when a button is pressed.

## What is on the page

From top to bottom.

### The top

| What you see | What it does | Who sees it |
| --- | --- | --- |
| **Teams** | The page's name, or the one the church gave it in [Settings › Menu](/settings/menu) | Everybody on the page |
| "The teams that serve at services, and the teams for the rest of church life. You see the ones you are on or lead; an Admin sees them all." | Explains the page | Everybody |

### Team setup

A panel for people who may make teams (`team.create`). It starts folded to its heading and one line, "New teams, groups of teams, and who signs checklists off". Press it to open it. Inside, the first line says "Each team’s colour, name, kind and removal are on its card."

| What you see | What it does | Who sees it |
| --- | --- | --- |
| **New team** | The new team's name. Required. The grey example says "Like: Welcome Team". Spaces at either end are taken off | `team.create` |
| **Service team** / **Church team** | Which kind to make. It starts on **Service team**. A line under it says what the chosen kind means | `team.create` |
| **Create** | Makes the team. It says **Creating** while it works. The box is then emptied, and the list turns to the tab for that kind so the new card is in sight | `team.create` |
| **Groups of teams** | One name with several teams under it, described below | `team.create` |
| **Team that signs checklists off** | A list with **No team chosen** and every service team. A choice is saved at once | Also needs `team.edit` for every team |
| **People who can also give the final approval** | A list of named people, described below | Also needs `team.edit` for every team |

Under the sign-off list it says: "The Service Flow Coordinator team: after a member ticks an item and their head verifies it, this team gives the last signature. Until one is chosen, only Admins and the people named below can."

- Two teams cannot have the same name.
- A new team has no members and no handbook. A new service team is given one role by itself, **Team Coordinator**.
- A red strip at the top of the panel says why something did not save.

### Groups of teams

A group is one name with several teams under it: **Media**, with a livestream team and a social media team under it. It is a heading and nothing more. It has no members, no Head, no rota and no rights. Each team under it keeps its own.

| What you see | What it does |
| --- | --- |
| **New group** | Opens a form: **Group name** (up to 60 characters) and a box to tick for each team, service and church alike |
| **Make the group** | Saves it. With no name it says "Give the group a name." |
| A group's name, with its teams under it | The groups there are. One with no team says "No teams under it yet" |
| **Change** | The same form, with the name and the ticks as they are. **Save** keeps exactly the teams ticked |
| **Delete** | Asks **Delete the group (group)?** "Only the name goes. The teams under it stay, with everybody and everything on them." |

- A team is under one group at most. Beside a team in another group it says "Now under (group). Ticking moves it."
- Two groups cannot have the same name, whatever the capitals. A group may have the same name as a team.
- To turn a team called Media into a group of that name: press **Rename** on its card and give it its new name, then make the group **Media** and tick the teams.

### People who can also give the final approval

This list sits at the foot of **Team setup**. It is for people who should sign checklists off without being on the sign-off team. The text reads: "Beside the team above. Add a person, then open their name to tick which part of a checklist they sign and whether they may take an approval back. They see every team's checklist, and need not be on a team."

| What you see | What it does |
| --- | --- |
| "Nobody is named yet. The team above signs alone." | The list is empty |
| A name with a small arrow | Press it to open or shut that person's boxes |
| **Before the service**, **During the service**, **After the service** | Which parts of a checklist they sign. Each is saved as it is pressed |
| **May undo an approval** | Whether they can take a final approval back, for the parts they sign |
| **Remove** | Takes them off the list at once. It does not ask first |
| **Add a person** | A box, with the grey words "Start typing their name", that suggests accounts after two letters. Choosing one adds them straight away |

- Somebody newly added starts with **After the service** only, and their boxes open by themselves so they can be changed.
- The last ticked part cannot be unticked. It says "They sign at least one part. To take the last one away, remove them."
- Messages: "(name) can now give the final approval", "(name) no longer gives the final approval", "(name) is already named".
- The box says "You are offline, so names cannot be looked up." with no signal, **Looking…** when an answer is slow, "Could not look that name up. Try again in a moment." when it fails, and "Nobody else on the app matches “…”." when there is no such account.
- How the final approval is used is told in [Checklists](/screens/checklists).

### Requests to join

Shown only when somebody is waiting for an answer you can give. A badge reads, for example, **2 waiting**. The newest request is first.

| What you see | What it does |
| --- | --- |
| Their photo, or their initial on the team's colour | Who is asking |
| Their name, then the team and how long ago they asked | |
| Words in quotation marks | A note sent with the request, if there is one. The app's own button does not send a note |
| **Add as core member** | Puts them on the team as a core member |
| **Add as guest** | Puts them on the team as a guest |
| **Decline** | Turns the request down. Pressing it opens a line, **Why not?**, to give a reason, and the button again sends the no. The reason can be left empty. Whoever asked reads it in their notification and under the team on **Join a team**. **Back** puts the line away with nothing sent |

None of the three asks "are you sure". Your own request is never shown to you here. If it cannot be saved, the panel says why, or "Could not answer that request."

### Answered requests

For people with `people.clear_records`, when there are answered requests on file. It says, for example, "4 answered join requests are kept as a record." with **Clear them** beside it. Pressing it asks:

- **Clear answered join requests?** "The record of every approved and turned-down request goes. Nobody is taken off a team, and requests still waiting on a Head stay."
- **Clear** does it, **Cancel** leaves them. The button says **Clearing…** while it works.

Requests people withdrew themselves go too.

### Finding a team

| What you see | What it does | When it shows |
| --- | --- | --- |
| A box reading "Find a team" | Narrows the cards as you type, by the team's name or its group's. It looks through both kinds at once | When there are two teams or more |
| "3 teams found" | How many match | While something is typed |
| "Nothing matches “…”. Try fewer letters." | No team matches | While something is typed |
| A small cross | Clears the search | While something is typed |
| **Service teams · 8** and **Church teams · 3** | Two tabs, each with its number of teams. A line under them says what that kind is | When you have teams of both kinds and are not searching |

The chosen tab is kept in the address (`/departments?kind=church`), so a link can open the church teams. The page starts on service teams. The search is not remembered when you leave.

### A team's card

When any of your teams is under a group, the cards are set out under headings: each group by name with how many of its teams are here, then **Other teams**. A group shows only on the tab that has a team of it, and only if you can see one of its teams. While something is typed the headings step aside and each card says **In (group)** instead.

Cards are in order of name: one across on a phone, two on a tablet, three on a wide screen.

On a phone each card is one short row: the team's tile, its name, and one line such as "8 core, 2 guests · signs checklists off". The buttons for changing the team are behind the three dots at the end of the row, for whoever has any of them. From a tablet up, the card is as in the table below.

| What you see | What it does | Who sees it |
| --- | --- | --- |
| A tile with the first two letters of the name, in the team's colour | With the name and the counts, opens the team's page | Everybody |
| The team's name | Opens the team's page | Everybody |
| **Handbook on file** or **No handbook yet** | Whether a handbook has been uploaded. It is opened on the team's page | Everybody |
| **Core**, **Guests**, **Total** | How many accounts are on the team as core members, as guests (**Guest** when there is one), and together. They appear once counted | Everybody |
| **Signs checklists off** | A blue label on the one team that gives the last signature | Everybody |
| A round button in the team's colour | Opens **Team colour** | `team.edit` for that team |
| **Rename** | Turns the row into a box with the name in it | `team.edit` for that team |
| **Make a church team** or **Make a service team** | Moves the team to the other kind | `team.edit` for that team. Not shown on the sign-off team or the worship team |
| **What it may do** | Opens that team's rights in [Access & Privileges](/settings/access-and-privileges) | `app.permissions` |
| **Delete** | Opens the question below | `team.create` |

The three numbers count people with an account. People on the guest roll who are listed on a team are shown on the team's page, and are not counted here.

A card is washed with its team's colour. In [Appearance](/settings/appearance) each person can choose for their own device to have teams drawn with a dot instead.

### Renaming a team

The box is called **Team name**. **Save** or Enter keeps the new name, **Cancel** leaves the old one. An empty name does nothing. The new name shows on the card at once, and everywhere else in the app the next time it is read.

### Team colour

A panel with the team's name, a cross to shut it, and 18 colours in rows of six: Indigo, Blue, Sky, Aqua, Mint, Green, Lime, Butter, Yellow, Orange, Apricot, Coral, Pink, Rose, Purple, Tan, Grey and Ice. A team that already has another colour keeps it until a new one is chosen, and that colour is shown first, marked "(current)". **Preview** shows the team in the colour being tried, with the colour's name, "used on tiles, rota & checklists", and its code. **Set colour** saves it (**Saving…** while it works). **Cancel** changes nothing.

### Moving a team to the other kind

| Question | What it says | Buttons |
| --- | --- | --- |
| **Make (team) a church team?** | "It leaves the rota: its members are no longer asked whether they can serve, nor told a call time. Its members, roles and rights are kept." | **Make a church team**, **Cancel** |
| **Make (team) a service team?** | "It joins the rota, and its core members are asked whether they can serve and told their call times." | **Make a service team**, **Cancel** |

The sign-off team and the worship team have to be service teams. The database holds that rule as well.

### Deleting a team

**Delete (team)?** "Everything of the team’s goes with it: its members, roles, checklists, rota and availability, its chat, polls, debriefs, issues and attendance, its whole inventory register and its purchase requests, and the events that are only its own. Nobody loses their account. There’s no undo." The buttons are **Cancel** and **Yes, delete** (**Deleting…** while it works). The whole list is under [What is kept](#what-is-kept-and-for-how-long).

### Join a team

At the foot of the page, for people who may ask (`team.request_join`) and do not already see every team. At its side it says "The team’s head decides, and whether you join as a core member or a guest." It lists every team you are not on, under two headings when there are both kinds. If you are on them all, the panel is not there.

| What you see beside a team | What it means | What you can press |
| --- | --- | --- |
| **Request to join** | You have not asked | It sends the request, and says **Sending…** |
| "Waiting on the head" | Your request is not answered yet | **Withdraw**, which says **Withdrawing…** |
| "Not this time. You can ask again on Monday after 14:05", with the day and time that are true for you | The request was declined within the last day | Nothing until then |
| "Not this time: “(the Head's reason)” You can ask again on Monday after 14:05" | The same, and whoever declined it gave a reason | Nothing until then. Once the day has passed it ends "You can ask again." and **Ask again** is there |
| "Not this time — you can ask again" | The request was declined, and a day has passed | **Ask again** |

A request declined or withdrawn within the last day cannot be sent again until that day has passed.

### Empty, loading and failed

| When | What you see |
| --- | --- |
| Loading | Three grey bars |
| No teams at all, for somebody who sees them all | "No teams yet." |
| You are on no team | "You're not on a team yet — ask to join one below." |
| The list cannot be read | What went wrong, with **Try again** and **Dashboard** |

## How it works

### Asking to join

```mermaid
stateDiagram-v2
    state "Not asked" as none
    state "Waiting on the head" as waiting
    state "On the team" as joined
    state "Declined" as declined
    state "Withdrawn" as withdrawn
    [*] --> none
    none --> waiting: "Request to join"
    waiting --> joined: "Add as core member, or Add as guest"
    waiting --> declined: "Decline"
    waiting --> withdrawn: "Withdraw"
    declined --> waiting: "Ask again, a day later"
    withdrawn --> waiting: "Request to join, a day later"
```

- One person can have one request waiting for each team. They can ask several teams at once.
- Two people can answer. The first answer counts, and the second person is told "That request is no longer open".
- Only the person who asked can withdraw a request, and only while it is waiting.
- A core member is counted when the team looks short and is asked whether they can serve. A guest is not. Either can be changed later on the team's page.

### Who gives the last signature on a checklist

```mermaid
flowchart TD
    A["A member ticks an item"] --> B["Their Head or Team Coordinator verifies it"]
    B --> C{"Who may give the last signature?"}
    C --> D["Members of the team chosen in Team setup"]
    C --> E["People named beside it, for the parts ticked for them"]
    C --> F["The Owner and Admins"]
    D --> G["The item is signed off"]
    E --> G
    F --> G
```

- There is one sign-off team at most. Choosing another moves the job to it.
- With **No team chosen**, the named people, the Owner and Admins still sign.
- The full story is in [Checklists](/screens/checklists).

### Moving between the two kinds

- A church team keeps its members, Heads, rights, roles and checklists. The roles are not shown on its page while it is a church team, and come back if it is made a service team again.
- When a church team becomes a service team, it is given its **Team Coordinator** role if it does not have one.

### Being up to date

A change somebody else makes to a team, its members or its requests appears on an open page by itself. See [Live updates](/database/live-updates).

## What it tells people

| When | Who is told | The words | Pressing it opens |
| --- | --- | --- | --- |
| Somebody asks to join a team | That team's Heads and Assisting Heads, and every Admin, but not the person who asked | "Someone has asked to join your team" | Teams |
| A request is accepted | The person who asked | "You have been added to a team" | The Teams pages |
| A request is declined | The person who asked | "Your request to join a team was declined" | Teams |

Somebody else who has been given `team.join` sees the request on this page, but is not sent a notification.

Each goes to the bell in the app and, for people who have it switched on, to their phone. No email is sent for any of them. Withdrawing a request, making a team, renaming, recolouring, moving and deleting tell nobody. None of these kinds has a switch of its own. See [Notifications](/messages/notifications).

## What is kept, and for how long

| What | Table | How long |
| --- | --- | --- |
| The teams: name, colour, kind, where the handbook is | `departments` | Until the team is deleted |
| Who is on each team | `department_members` | Until they are taken off, or the team or the account goes |
| Requests to join, with who answered, when and how | `team_join_requests` | Until somebody presses **Clear them**, or the team or the person's account goes. Nothing removes them on a timer |
| People named for the final approval | `checklist_final_approvers` | Until they are removed |

The tables are described in [Teams in the database](/database/teams) and [Checklists in the database](/database/checklists).

**Deleting a team cannot be undone.** It does not go to [Recently deleted](/data/recently-deleted). These go with it, straight away:

| Part of the app | What goes |
| --- | --- |
| The team itself | Members, people from the guest roll listed on it, Heads' and Assisting Heads' standing on it, requests to join, and the rights set for that team |
| Rota | Its roles, groups, role checklists, permanent people, call times, everybody's place on past and coming rotas for that team, and the requests it made to borrow somebody |
| Availability | Every answer given for that team, their history, and requests to change an answer |
| Services | Its readiness, debriefs and attendance records, and the issues raised for it |
| Inventory | Its whole register: items, categories and documents, and its purchase requests |
| Talk | Its team chat and its polls |
| Calendar | Events that are only that team's. An event shared with other teams stays, without this one |

These stay, with the team's name taken off them: expense claims, posts on [Messages](/screens/messages), invitations, issues the team raised for other teams, lines in the activity list, and sessions of a service that were tied to the team.

If a team is only finished with for now, take its members off or make it a church team instead. Nothing is lost that way.

There is no export button on this page. Members can be exported from [Volunteers](/screens/volunteers).

## Settings that change this page

| Setting | Where | What it does |
| --- | --- | --- |
| Who can open Teams | [Access & Privileges](/settings/access-and-privileges) | Who has the page in their menu |
| The rights in the table above | [Access & Privileges](/settings/access-and-privileges) | Who may make, change, answer and clear |
| Whether Overwatch sees Teams | [Settings › Overwatch](/settings/overwatch) | Shuts the page, and the reading of join requests, to Overwatch |
| The page's name and place in the menu | [Settings › Menu](/settings/menu) | What it is called |
| How a team's colour is drawn | [Appearance](/settings/appearance) | A colour wash or a dot, for each person's own device |

## When something goes wrong

| What happened | What you see |
| --- | --- |
| Two teams with one name | "That already exists." |
| Your right was taken away while the page was open | "You don't have permission to do that.", or one of the messages in the next row. An Admin is told "That change did not save — you may not have permission to edit this team." |
| A team could not be made, renamed, moved, recoloured or deleted | "Could not create that team.", "Could not rename that team.", "Could not move that team.", "Could not save that colour." or "Could not delete that team." |
| The sign-off team could not be set | "Could not set the sign-off team." Look at the list again: the old team may already have been cleared |
| The named people cannot be read | "Could not load who is named. Reload the page to try again." |
| A named person's boxes did not save | "Could not save that.", or "Could not take them off." |
| Naming somebody without the right | "Naming who gives the final approval is for whoever may change every team." |
| Asking twice | "You have already asked to join that team — the head has it" |
| Asking again too soon | "You asked to join that team today — ask again tomorrow" |
| Asking without the right | "A team head adds people to their team — ask them to add you" |
| Asking for a team you were just added to | "You are already on that team" |
| The team was deleted meanwhile | "That team no longer exists" |
| No answer within 15 seconds of asking or withdrawing | "Could not send that request." or "Could not withdraw that request." |
| No connection | "Could not reach the server. Check your connection and try again." |
| Answering without the right | "Answering requests to join that team is not open to you." |
| Answering a request somebody else has answered | "That request is no longer open" |
| Any other trouble with a request | "Could not send that request.", "Could not withdraw that request.", "Could not answer that request." or "Could not clear those requests." |

An Admin is also shown the database's own message under the plain one, to help find the cause.

## Where it lives in the code

- `frontend/src/pages/DepartmentsPage.tsx`
- `frontend/src/components/ManageTeamsCard.tsx`
- `frontend/src/components/FinalApproversCard.tsx`
- `frontend/src/components/JoinRequestsPanel.tsx`
- `frontend/src/components/AnsweredJoinRequests.tsx`
- `frontend/src/components/JoinTeamPanel.tsx`
- `frontend/src/components/TeamCardActions.tsx`
- `frontend/src/components/TeamColorSheet.tsx`
- `frontend/src/components/PageGate.tsx`
- `frontend/src/lib/teamKind.ts`
- `frontend/src/lib/teamHeadcount.ts`
- `frontend/src/lib/teamColors.ts`
- `frontend/src/lib/joinRequests.ts`
- `frontend/src/lib/finalApprovers.ts`
- `frontend/src/lib/pageAccess.ts`
- `frontend/src/lib/permissions.ts`
- `frontend/src/lib/notificationLink.ts`
- `supabase/functions/push-notify/index.ts`
- `supabase/migrations/0038_team_join_requests.sql`
- `supabase/migrations/0135_teams_and_roles_reads_the_grid.sql`
- `supabase/migrations/0421_church_teams_and_who_approves_a_category_first.sql`
