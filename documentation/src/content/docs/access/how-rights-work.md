---
title: How rights work
description: What a right is, where a yes can come from, what wins when two answers disagree, and how the database holds it all.
sidebar:
  order: 1
---

Almost everything somebody can do in the app is decided by a **right**. A right is one action with a name, such as "Create, edit or delete a service". Behind the name is a short key, such as `svc.manage`, which the code and the database use. This page explains how a right turns into a yes or a no for one person at one moment.

The list of every right is on [The grid](/access/the-grid). Who opens which page is on [Page access](/access/page-access). The screen where rights are changed is [Access & Privileges](/settings/access-and-privileges).

## The short version

1. The Owner may always do everything.
2. Everybody else gets a yes from the kinds of person they are: Admin, Pastor, Team Head and so on.
3. A yes from any one of them is enough. The widest answer wins.
4. One person, or one team, can be given something extra on top. That is a **grant**.
5. One person can be refused something by name. That is a **block**, and it beats every yes.
6. The database checks all of this each time something is read or saved. The buttons on the screen only follow it.

## The kinds of person

| Kind of person | How somebody becomes one | Where it counts |
|---|---|---|
| Owner | One account. The Owner hands it on, and the other person accepts | Everywhere |
| Admin | Made on the [Volunteers](/screens/volunteers) page | Everywhere |
| Overwatch | Made on the Volunteers page | Looks at every team, changes almost nothing |
| Pastor | Made on the Volunteers page | Everywhere, for the rights a Pastor holds |
| Team Head | Made on the Volunteers page, once they are on the team | Their own team |
| Assisting Head | The same | Their own team |
| Team Coordinator | Put in the Team Coordinator role on the [Team Rota](/screens/team-rota) | That team, at that one service |
| Team Member | Added to a team | Their own team |
| Church Member | Signs in. Everybody signed in is one | Their own things, and what is open to the whole church |

A person can be several of these at once. A Pastor may also be a Team Member. Somebody can head one team and be a member of another. Each kind is asked in turn, so holding two never takes anything away.

A Team Coordinator is not a lasting role. The rota makes somebody one for a single service, and it ends with that service.

:::note
Somebody who is signed out has no rights at all. The few pages that open from a link without signing in have their own rules, told on each page, such as [the registration form](/screens/register-form) and [the ticket](/screens/ticket).
:::

## The four answers

A right is not only yes or no. For each kind of person it holds one of four answers. The code calls this the **reach**.

| Answer | On screen | In the database | What it means |
|---|---|---|---|
| No | **No** | `none` | This kind of person gets nothing from this right |
| Own only | **Their own** | `own` | Only for things that are theirs |
| Own team | **Their team** | `team` | Only on teams they belong to |
| Yes | **Everywhere** | `all` | For the whole church |

Not every right offers all four. "Create or delete a team" can only be No or Everywhere, because there is no "own team" to create. The database holds, for each right and each kind of person, which answers may be chosen and which one the app starts with. It refuses any other.

### What "own team" means for each kind

| Kind of person | Their team is |
|---|---|
| Team Head | The team they head |
| Assisting Head | The team they assist |
| Team Member | Any team they are on |
| Team Coordinator | The team they coordinate, at the service in question and no other |

## Where a yes can come from

The database has one function that answers every question about rights. It is called `may()`. It is asked with a person and a right, and when it matters also with a team, a service, or the person the thing belongs to. It goes through these steps in this order and stops at the first clear answer.

```mermaid
flowchart TD
  A["Somebody asks to do something"] --> B{"Signed in?"}
  B -- "No" --> N["No"]
  B -- "Yes" --> C{"Are they the Owner?"}
  C -- "Yes" --> Y["Yes"]
  C -- "No" --> D{"Is their account blocked?"}
  D -- "Yes" --> N
  D -- "No" --> E{"Blocked from this right by name, and not an Admin?"}
  E -- "Yes" --> N
  E -- "No" --> F{"Does any kind of person they are say yes here?"}
  F -- "Yes" --> Y
  F -- "No" --> G{"Is there a grant that covers it and has not run out?"}
  G -- "Yes" --> Y
  G -- "No" --> N
```

Inside the step about kinds of person, they are read in this order: Church Member, Admin, Pastor, Overwatch, Team Head, Assisting Head, Team Member, Team Coordinator. The order makes no difference to the answer, because one yes is enough.

### Three layers of rule

For one kind of person, the answer itself is found in up to three places.

| Layer | What it is | Who it covers | Where it is kept |
|---|---|---|---|
| The app's own start | What a new church begins with | Everybody | `permission_catalog` |
| The church's choice | A cell somebody changed in Settings | Everybody of that kind | `role_permissions` |
| A team's own rule | A cell changed for one team only | People of that kind on that team | `department_permissions` |

The narrowest layer that has something to say wins. A team's own rule beats the church's choice, and the church's choice beats the app's start. Only cells that differ from the start are stored. Setting a cell back to its start removes the row.

A team's own rule:

- exists only for Team Head, Assisting Head, Team Coordinator and Team Member
- exists only for rights that can be "own team"
- can never reach wider than the team, so **Everywhere** is not offered
- may be narrower than the church's rule, or give the team something the church's rule does not

If a stored answer is ever one that the right no longer offers, it is passed over and the next layer down is used.

### Grants: something extra

A grant gives one right to somebody who does not have it from who they are.

| Part of a grant | Choices |
|---|---|
| Who | One person by name, or one team |
| For a team | Everybody on it, or **Its Heads only**, which means its Team Head and Assisting Heads |
| How far | On the teams they are on, or everywhere, where the right allows each |
| Until when | For good, or up to the end of a day that is chosen |

A grant only adds. It never narrows anything. There is one grant for each right and person, and one for each right and team, so giving it again changes the one that is there.

When its date passes the grant stops working at that moment, because `may()` looks at the clock. The row itself is cleared at night, at 02:45 [UTC](/start/words#keeping-and-clearing).

### Blocks: refused by name

A block refuses one right to one person, whatever their roles or their team would give them. A grant does not get round it.

| Who | Can they be blocked from a right? |
|---|---|
| Owner | No |
| Admin | No. Take the Admin role away first |
| Everybody else | Yes |

A block is for an action, so opening a page is not on the list of things to block. Nor, for somebody who is Overwatch, are the five things that are its own. Those are switched off for all of Overwatch in [Settings › Overwatch](/settings/overwatch).

A block on one right is different from a blocked **account**. Somebody whose account is blocked can sign in and sees one page saying so, and every right is a No until the account is unblocked. That is done on the [person's page](/screens/person) and needs the right `people.block`. The Owner's account cannot be blocked, only the Owner can block an Admin's, and nobody can block their own.

## Worked examples

| Situation | Answer | Why |
|---|---|---|
| A Team Member of Media wants to change the Media rota | No | `rota.assign` is No for a Team Member out of the box |
| The Team Head of Media wants to do the same | Yes | The Team Head's answer is "own team", and Media is theirs |
| The same Team Head opens the Welcome team's rota and wants to change it | No | Welcome is not their team |
| Media sets `rota.assign` to "own team" for its members | Yes for Media's members | Media's own rule beats the church's for Media |
| A Team Member is given `rota.assign`, everywhere, until Sunday | Yes until the end of Sunday, then No | A grant by name with an end date |
| A Team Head is blocked by name from `rota.assign` | No | A block beats the role |
| A Pastor is also on the Worship team | Whatever either gives | The wider answer wins |
| An Admin's cell for `giving.records` is set to No | No for Admins | An Admin's cell can be turned off. The Owner still may |

## The kinds that work a little differently

### Owner

Passes every question before any other rule is read. No setting can take anything from the Owner, and that is how a wrong setting can always be put right. There are two exceptions in words only: raising an issue *as Overwatch* and writing *Overwatch's* debrief are done by Overwatch and by nobody else. The Owner has the ordinary form of both.

### Admin

Starts at Yes on every right that an Admin can be given. The Owner, or whoever holds `app.permissions`, can turn any of them off. Three are off from the beginning: `staff.manage`, the [church staff's rota and time sheets](/screens/staff-rota); `card.manage`, keeping the [Church Card Tracker](/screens/church-card); and `app.page_controls`, [the card at the foot of each page](/screens/app-frame#a-pages-access-and-settings). Only the Owner can give the last two. An Admin is not limited to teams, so the Admin's choice is only No or Everywhere.

### Pastor

Has a choice of No or Everywhere on nearly every right. These are Yes out of the box:

| Area | Rights |
|---|---|
| Prayer | `prayer.pastoral`, `prayer.assign`, `prayer.lists` |
| Calls and diary | `calls.ask`, `calls.take`, `calls.oversee`, `calls.help`, `diary.keep`, `diary.book` |
| Church feedback | `voice.send` |
| People | `people.compliance`, `people.family`, `guests.pastors` |
| Money | `claims.raise`, `claims.decide`, `buy.approve`, `giving.records` |
| Registrations | `reg.view`, `reg.verify`, `reg.door_view` |
| Other | `svc.comment`, `staff.manage`, `page.on_my_way` |

A Pastor always opens Prayer Requests. A No in the Pastor's column only means that being a Pastor adds nothing there. Whatever else they are still counts.

### Overwatch

Overwatch looks at every team. What it sees is set page by page in [Settings › Overwatch](/settings/overwatch), not in the grid. Two functions answer for it: `overwatch_sees()` for pages and `overwatch_may()` for its five actions. Those five are posting on the message board, posting in team chats, asking polls, raising issues as Overwatch, and writing Overwatch's own debrief. Each needs its cell to be on **and** its page to be open to Overwatch.

Opening pages, seeing clock-ins and seeing the history of answers follow the pages left open to Overwatch, so those have no cell for it either. Asking to join a team is always No, because Overwatch already sees them all. On every other right that can be changed Overwatch has an ordinary No or Everywhere cell. Three start at Yes, as they do for everybody signed in: asking for a call back (`calls.ask`), asking for time in the Pastor's Diary (`diary.book`) and sending church feedback (`voice.send`).

### Team Coordinator

Two rights are theirs for their team at the service they coordinate: ticking off and verifying the team's checklists (`day.verify`) and marking the team ready (`day.ready`). A Team Coordinator opens pages as the Team Member they are, so the grid has no page choice for them.

### Church Member

This column is everybody who is signed in. A Yes here is a Yes for the whole church, whatever else somebody is. Out of the box it holds asking for a call back, asking for time in the Pastor's Diary, sending church feedback, and opening the pages that are for everyone.

## Opening a page is a right too

Most pages have a right of their own that opens them, such as `page.rota` for the Team Rota. In Settings they are shown as one choice with up to five levels: **Everyone**, **Teams**, **Heads**, **Admins**, **Owner**. Choosing a level sets the cells for each kind of person in one go.

Other pages have no level. They open to whoever holds one of the rights the page is for. Expense Claims opens to anybody who may raise, handle or decide a claim. [Page access](/access/page-access) lists them all.

Being able to do something is no use while its page is closed, so Access & Privileges warns when a change gives a right to people who cannot reach the page.

## Where it is enforced

There are three places a right is looked at. The first two hold the rule. The third follows them, so that nobody is shown a button they cannot use.

| Place | What it does | What happens without the right |
|---|---|---|
| Row rules in the database | Each table says who may read, add, change or remove a row. The rule is checked on every row, every time. This is called Row Level Security | Rows are left out when reading. A change is refused |
| Functions in the database | Actions that touch several things, or that must happen as one step, go through a function that asks `may()` first | The function stops with a plain message and nothing is saved |
| The app on the phone | Asks the same question with its own copy of the rules (`can()`), to decide which pages and buttons to draw | The button or page is not shown |

Because the database does the checking, it makes no difference how a request reaches it: the app, the [assistant](/screens/assistant), or anything else signed in as that person gets the same answer.

```mermaid
sequenceDiagram
  participant P as Person
  participant A as The app
  participant D as The database
  P->>A: Opens a page
  A->>D: Which cells, grants and blocks are there?
  D-->>A: The current rules
  A-->>P: Draws only the buttons they may use
  P->>A: Presses Save
  A->>D: Save this
  D->>D: Asks may() again
  D-->>A: Saved, or refused with a reason
```

The app holds its own list of the rights and their starting answers so that it can draw the first screen without waiting. A test compares that list with the database's list, and the build fails if they differ.

### When a change takes effect

A saved change works at once for everybody, because the next question to the database is answered with the new rule. Open screens hear that the rules changed and redraw their buttons without a reload. Nobody has to sign out.

## What is not a right

Some limits are not about who somebody is, so they are not in the grid.

| Kind of limit | Example |
|---|---|
| Your own things | Changing your own profile, giving your own availability, withdrawing your own request |
| Belonging to a team | Seeing your team's roster and its working |
| Time | A finished service can no longer be changed, and answers close before a service |
| Handing over ownership | Only the Owner can start it, and the other person has to accept |
| How the app looks for the whole church | Only the Owner, in [App Look](/settings/app-look) |
| A promise the app has made | Only the Owner sees who sent anonymous [church feedback](/screens/church-feedback). No right can show it to anybody else |

## Who can change the rules

| What | Right needed |
|---|---|
| Any cell, team rule, grant or block, but the two lines below | `app.permissions` |
| Who sees the card at the foot of each page, `app.page_controls` | The Owner alone |
| The rights for the church card, `card.hold` and `card.manage` | The Owner. Whoever holds `card.manage` adds people to the card list |
| Overwatch's five actions | `app.permissions` or `settings.overwatch` |
| Which pages Overwatch opens | `settings.overwatch` |
| Grants for prayer | `app.permissions` or `settings.prayer` |
| Grants for clocking in | `app.permissions` or `settings.clockin` |
| Grants for the stage | `app.permissions` or `settings.stage` |
| Grants for the Service Planner's buttons | `app.permissions` or `settings.pages` |
| Who a call can be handed to | `app.permissions` or `calls.oversee` |
| Making somebody an Admin | `people.admins` |
| Taking Admin away from somebody else | `people.unadmin`. Anybody can give up their own |
| Making somebody a Head, Assisting Head, Overwatch or Pastor, or taking it away | `people.roles` |

All of these are the Owner's, always, and an Admin's out of the box, but for the two lines that name the Owner. A Pastor has `calls.oversee` out of the box too.

:::caution
`app.permissions` is the right behind all the others. Give it as you would give the keys to the building.
:::

## What is kept

| Table | Holds | How long |
|---|---|---|
| `permission_catalog` | Every right, for each kind of person: the answers allowed and the one it starts with | Changed only by a new version of the app |
| `role_permissions` | The church's changed cells | Until the cell is set back to its start |
| `department_permissions` | Teams' own rules | Until the team goes back to the church's rule, or the team is deleted |
| `permission_grants` | Grants | Until taken back, until the end date, or until the person or team is removed |
| `permission_blocks` | Blocks by name | Until unblocked, or until the person is removed |
| `permission_changes` | Who changed what, and when | Kept, with no clearing job |

More about these tables is on [Permissions in the database](/database/permissions).

## For whoever builds the app

A new right needs all of these in the same change:

1. An entry in the app's list, `CATALOG` in `lib/permissions.ts`, with the answers each kind of person can have.
2. The same rows in `permission_catalog`, in a new database change file. The Admin's row starts at `all`.
3. A row rule or a function in the database that asks `may()` with the new key. This is the part that protects anything.
4. A row with plain words in `lib/permissionMatrix.ts`, so that it appears in Settings.
5. A `can()` around the button, so that it is drawn only for people who may press it. [Previews](/access/previews) then narrow it without more work.

Rules to keep:

- The Owner is never left out, in a page's opening rule or in a row rule.
- An Admin starts at Yes. The Owner takes away.
- A right for one person or one team is a grant, never a new list kept somewhere else.
- A function that saves on somebody's behalf checks `may()` itself and works out for itself who is meant. It does not trust a list sent by the app.

## Where it lives in the code

- `frontend/src/lib/permissions.ts`
- `frontend/src/lib/usePermissions.ts`
- `frontend/src/lib/permissionMatrix.ts`
- `frontend/src/lib/pageCells.ts`
- `frontend/src/lib/pageAccess.ts`
- `frontend/src/lib/pageOpening.ts`
- `frontend/src/lib/overwatch.ts`
- `frontend/src/lib/liveTables.ts`
- `frontend/src/lib/permissions.test.ts`
- `frontend/src/lib/permissionCatalog.test.ts`
- `supabase/migrations/0133_the_church_writes_its_own_permissions.sql`
- `supabase/migrations/0208_a_person_or_a_team_can_be_given_one_thing_more.sql`
- `supabase/migrations/0218_a_grant_can_have_an_end_date.sql`
- `supabase/migrations/0273_one_person_can_be_refused_one_thing.sql`
- `supabase/migrations/0277_nothing_in_settings_is_fixed.sql`
