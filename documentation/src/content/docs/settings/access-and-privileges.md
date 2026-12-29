---
title: Access & Privileges
description: The Settings room that decides who can open each page and who can do what, for a kind of person, a team, or one person by name.
sidebar:
  order: 6
---

This room holds every choice about who may open a page and who may do something on it. A choice can be made for a kind of person, for one team, or for one person by name. The room also shows what each person can do and why, and keeps a list of every change. Its address is `/settings/access`. In the [Settings hall](/settings/hall) it is **Access & Privileges**, with the words **Who can open each page, and who can do what.**

How a right turns into a yes or a no is explained on [How rights work](/access/how-rights-work). Every right is listed on [The grid](/access/the-grid).

The rules of one page are also [at the foot of that page](/screens/app-frame#a-pages-access-and-settings), for whoever sees that card. It is the same editor with the same **Save permissions**, so a change made there is the change made here. It has no search, no list of what the colours mean, and no **Restore defaults** or **Copy a team's rules**: those need every page in sight.

## Who can open it

| Person | Out of the box |
|---|---|
| Owner | Yes, always |
| Admin | Yes. The Owner can take it away |
| Overwatch | No, can be given |
| Pastor | No, can be given |
| Team Head | No, can be given |
| Assisting Head | No, can be given |
| Team Coordinator | No, can be given |
| Team Member | No, can be given |
| Church Member | No, can be given |

The right is `app.permissions`, shown as **Change who can do what — Access & Privileges**. It is itself a row in this room, so it can be given to somebody else or taken from Admins. It is only ever No or Everywhere, for the whole church.

Somebody without the right who follows a link here is taken to the Settings hall. The database checks the same right each time something here is saved, and when the list of changes is read.

:::caution
Give this right only to people you would trust with everything in the room. The Owner cannot be shut out.
:::

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Choose who opens a page | Yes | Yes | No | No | No | No | No | No | No | `app.permissions` |
| Choose what a kind of person may do | Yes | Yes | No | No | No | No | No | No | No | `app.permissions` |
| Set or copy a team's own rules | Yes | Yes | No | No | No | No | No | No | No | `app.permissions` |
| Start from a preset, or restore defaults | Yes | Yes | No | No | No | No | No | No | No | `app.permissions` |
| Give one person or one team something more, and take it back | Yes | Yes | No | No | No | No | No | No | No | `app.permissions` |
| Block one person from something, and unblock | Yes | Yes | No | No | No | No | No | No | No | `app.permissions` |
| See what one person can do, and why | Yes | Yes | No | No | No | No | No | No | No | `app.permissions` |
| Read the history and put a change back | Yes | Yes | No | No | No | No | No | No | No | `app.permissions` |

This is how it stands out of the box. A few other places change a small part of the same rules, some of them with a right of their own instead of this one. They are listed under [Settings that change this page](#settings-that-change-this-page).

Roles are not given here. Making somebody a Team Head, an Admin, Overwatch or a Pastor is done on the [Volunteers](/screens/volunteers) page.

## What is on the page

### The search box

At the top is one box, **Find a page, an action, a role, a team or a person**. Typing shows up to 12 matches, with the typed words marked. Beside each match is what it is.

| Match | Words beside it | Where choosing it goes |
|---|---|---|
| A page | **Page** and its group in the menu, such as "Page · Services" | **By page**, with that page unfolded |
| An action | **On** and the page's name | **By page**, with that row marked and in view |
| A role | **Role** | **By role**, on that role |
| A team | **Team** | **By team**, on that team |
| A person | **Person** | **By person**, on that person |

When nothing fits it says **Nothing matches** and the words typed.

### The six tabs

| Tab | The line under it | Changes something? | How it saves |
|---|---|---|---|
| **By page** | **Everything about one page in one place: who can open it, and what each role may do there.** | Yes | With **Save permissions** |
| **By role** | **Everything one role may do, area by area, or every role side by side.** | Yes | With **Save permissions** |
| **By person** | **Give one person something extra without changing their role, for good or until a date. See everything they may do, and why.** | Yes | At once |
| **By team** | **What one team’s people may do, where it differs from the church’s rule.** | Yes, what is given to the team | At once |
| **Preview** | **Pick a role to see which pages it opens.** | No | |
| **History** | **Every change to who may do what: who made it, and when.** | Yes, a change can be put back | At once |

The open tab is kept in the address, and so are the person or the team chosen in it, so a link can lead straight to them. A link can also open one page or one role, as the search box does. Unfolding a page or pressing a role by hand does not change the address.

Choices that are not saved yet are shared by **By page** and **By role**, and are still there after a look at another tab. Leaving the room with a choice not saved asks **Leave this page?** first. **Cancel** keeps you there, and **Discard changes** lets the choices go.

Only the cells you changed are sent, for the church and for a team's own rules. If somebody else has changed another cell while your page was open, theirs stays.

### By page

This is the tab that opens first. At its top is a tile that explains the marks.

| What you see | What it does |
|---|---|
| **Show** | Narrows every table below to one role, or **Every role**. The Owner is left out, because the Owner may always do everything |
| **All** | **Anywhere in the church** |
| **Team** | **Only on teams they belong to** |
| **Own** | **Only their own things** |
| **No** | **Not at all** |
| A tick or a dash | The answer is set by the app and cannot be changed |
| An orange dot | The choice differs from the one the app starts with |

Below it every page of the app is listed under the same headings as the menu. The last group, **Everywhere**, holds the parts that are not pages: services in general, notifications, sending an alert, and the app itself. Each page is one folded line with its name, how it opens (such as "Opens to teams" or **Opens by a rule**), how many rules it has, and how many teams and people have something of their own on it, such as "1 team and 2 people with their own".

Press a page to unfold it.

| Part | What it does | When it is there |
|---|---|---|
| **Who can open it** | A row of choices: **Everyone**, **Teams**, **Heads**, **Admins**, **Owner**. A page offers only the levels that make sense for it. Inventory, for one, has no **Everyone** | Pages with a level. Others say how they open, and their rows below decide |
| A sentence under the choice | What the choice covers | Always |
| A note | Warns that Team Heads and their teams lose the page, or that Admins do too, and adds **One person can still be given it under By person.** | When **Admins** or **Owner** is chosen |
| **What each role may do** | One line for each action, one column for each role, a choice in each cell | Pages with rules |
| **Open the page** | The first line of that table. The same choice as above, one role at a time | Pages with a level |
| **Set by the app.** | Under an action that nobody can change here | Fixed actions |
| **Team by team** | Each team's own rules for this page | Pages with rules a team can set |
| **Give one person more** | Goes to **By person** | Always |
| The page's name and **settings** | Goes to that page in [Page by Page](/settings/page-by-page) | Pages with settings |

Above the table it says either **The church’s rule. Every team follows it unless it sets its own below.** or **One rule for the whole church.**

#### Team by team

Each team is a card with its colour, its name and a short summary for Head, Assisting Head, Coordinator and Member. The summary counts what each may do on this page: all, none, or a number such as "2 of 5". A team that has rules of its own carries **Own rules** with a blue dot. Unfolded, each cell offers:

| Choice | Meaning |
|---|---|
| **Church**, with the church's answer in brackets | Follow the church's rule, now and when it changes |
| **No** | People of that kind on this team may not |
| **Own** | Only their own things |
| **Team** | On this team |

A team's own rule can never reach wider than the team. A blue dot marks a cell where the team has chosen for itself.

#### Copy one team's rules to another

Shown when there are two teams or more. Choose the first team at **From…** and the second at **To…**, then press **Copy**. Before that, a line says how many rules of its own the first team has. The copy covers every page and replaces all the second team's own rules. If the first team has none, copying makes the second team follow the church everywhere. The copy goes into the draft, a line says that the rules are now the other team's **in the draft**, and it is saved with the rest.

### By role

At the top: **A change holds for everybody, on every phone, the moment it is saved. A row with no choice is set by the app and follows who can open the page.** Below it is a switch between two views.

**One role**

| What you see | What it does |
|---|---|
| **Who are you asking about?** | Nine buttons, one for each kind of person. It starts on Team Member |
| A sentence | Describes the kind of person chosen |
| **Only show what a Team Member can do** | A tick that hides every No. The name in it follows the kind of person chosen. A row you have changed and not saved stays in view |
| **By area** with **Open all** or **Fold all** | Folds or unfolds every area at once |
| An area | A green bar and a count, such as "4 of 12", then its rows. An area nobody can change carries a padlock and **Fixed**. An area with no rows left to show says **Nothing here for a Team Member.**, with the kind of person chosen |
| A row | The action, a note when it needs one, and a choice |

**Compare all**

Every kind of person side by side, one table for each area. A legend gives the words in the cells and adds **Somebody holding two profiles gets whichever reaches further.** Rows that the app sets are hidden. A button under each table, such as **Show 3 rows the app sets**, brings them back, and **Hide what the app sets** folds them away again.

#### Start from a preset

Three starting points. Each one fills the draft, and nothing changes until it is saved. A preset starts from what is saved, so it replaces any choice for a kind of person that is still waiting in the draft.

| Preset | In its own words |
|---|---|
| **Strict** | **Never more than the app’s defaults: each team’s Heads keep their own team, and everybody else gets the least each row allows.** |
| **Balanced** | **The app’s own defaults: Heads run their team, members do their own part of it.** |
| **Open** | **Never less than the app’s defaults: everybody on a team may do on it what its Heads may.** |

A preset changes the cells of Team Heads, Assisting Heads, Team Coordinators, Team Members and Church Members. It leaves alone Admins, Overwatch, Pastors, who opens which page, and every team's own rules.

### By person

**Who are you asking about?** is a list of everybody, starting at **Choose somebody…**. After choosing, the page shows:

| Part | What it shows or does |
|---|---|
| Labels under the name | Every kind of person they are, with the team. A guest member is marked as a guest. Somebody who is none of them is **Church Member** |
| A link to Volunteers | Where roles are given |
| **Pages they can open** | Every page, green or struck through, a count such as "18 of 35", and the reason for each |
| **What they can do** | Every action, area by area, with the answer and the reason |
| **Show what they can’t** | A tick that adds the actions answered No |
| **Given one thing more** | What has been given to them by name, and what reaches them through a team |
| **Blocked from** | What they are refused by name |

The answers under **What they can do** are **Everywhere**, **Their own**, **Every team**, a team's name or a number of teams, **No**, or **Blocked**. **All but** means everywhere except the teams named beside it, whose own rule keeps it from them. The reason is a few words, such as "As Team Head", "Given to them" or, for a block, "by name". A row the app sets answers **Yes**, **Their own**, **Their team** or **No**, and adds "fixed" to its reason.

#### Given one thing more

Each line names the action, how far it reaches, whether it is **By name** or **Through** a team, and its end date if it has one. The end date reads **Until** and the day. **Take back** ends one that was given by name. One that comes through a team is taken back from the team, and its label is a link to that team in **By team**. With nothing to show it says **Nothing more, by name or through a team.** **Give them more…** opens the window described [below](#the-window-for-giving-and-blocking).

For the Owner the button is not there, and a line says that they may already do everything a grant could give. An Admin has the same line, unless the church has set something to No for Admins. Then the window offers just those things, and one given by name works.

#### Blocked from

Each line has the action, the label **Blocked** and **Unblock**. **Block them from…** opens the same window. With no blocks it says **Nothing. They may do whatever their profiles give.** For the Owner the text is **The Owner cannot be blocked from anything.** For an Admin it is **An Admin cannot be blocked. To stop them, take their Admin role away in Volunteers first.**

Giving, taking back, blocking and unblocking are saved the moment they are pressed.

### The window for giving and blocking

The title says who it is for: giving the named person or the team more, or what the named person is blocked from. What is ticked is counted at the foot, such as "3 ticked".

| Part | What it is | Rules |
|---|---|---|
| Search | Has the hint **Search: rota, guests, inventory…** | Finds an action by its words or by its area, in any order, and opens every area it finds something in |
| Areas | Every action that can be given and is not given already, folded by area with a count. When blocking, every action that can be blocked and is not yet | **Tick all** with a number, and **Untick all**, work on one area. They are there when the area has more than one action |
| **Everywhere only** | Beside an action that cannot be given for one team | It is given everywhere, whatever is chosen below. An action that can only be given for a team says so in the same way |
| **Their teams** or **Everywhere** | How far the ticked actions reach. For a team it is **This team** or **Everywhere** | Giving only. It starts on the team choice |
| **Its Heads only** | Gives it to the team's Head and Assisting Heads and not to its members | Giving to a team only |
| **Until when?** | A date. Empty means **For good** | Giving only. Tomorrow is the earliest. It ends when that day ends, by the clock of whoever chose it |
| What it would do | Who gains something, and how many | Giving only |
| **Cancel** | Closes the window. Nothing is saved | Not while it is saving |
| **Give** or **Block** with a number | Saves everything ticked at once | Needs one tick or more. Until then the window says **Nothing ticked yet**. While it works the button says **Saving…** |

When the search finds nothing it says **Nothing by those words. Try one word, or the page it is on.** When everything has been given already it says **There is nothing left to choose.**

### By team

Choose a team under **Which team?**, at **Choose a team…**.

| Part | What it shows or does |
|---|---|
| Its people | The Head, the Assisting Heads and the Team Members, with a count, or **nobody**. Each name leads to **By person** |
| A link to Teams | Opens that team's own page, where people are added and removed |
| **What its people may do on it** | First a line that says how many rules of its own the team has. Then, page by page, the answer for each kind of person on the team. This part is for reading. A link leads to the same page in **By page**, where the team's rules are changed |
| **Given to the team** | What the whole team, or only its Heads, have been given |
| **Give the team more…** | Opens the window above |

Under **Given to the team** each line says **Everybody on it** or **Its Heads only**, how far it reaches and any end date, with **Take back**. With nothing given it says **Nothing more.** After a change it says **Saved. The database follows it already.**

### Preview

This tab is about pages only and changes nothing. Under **See it as…** are six choices: Church Member, Team Member, Team Head, Admin, Overwatch and Pastor. The pages that kind of person can open turn green, the rest are struck through, and a count says how many. It reads the saved rules for somebody of that kind with nothing given to them by name or through a team.

Below that every page is listed with its level, a sentence, a label and, where there is something to choose, **Change**, which goes to the page in **By page**. For Issues it goes to [Page by Page](/settings/page-by-page). An orange dot marks a page whose level is not the one the app starts with.

| Label | Meaning |
|---|---|
| **Database** | What is on the page follows the choice as well, not only the menu |
| **Hides page** | The choice takes the page out of the menu. What can be done with its contents follows the rights in its own rows |
| **By permission** | The page has no level. It opens to whoever holds one of its rights |
| **Follows a setting** | The page follows another choice, named beside it. Issues follows who can raise one |
| **Always open** | The [Dashboard](/screens/dashboard), where everybody lands |

To walk through the app as another kind of person, use **Preview as** in the account menu instead. That is described on [Previews](/access/previews).

### History

**Who changed which rule** lists the latest 200 changes, newest first, whoever made them and from whichever room.

| What you see | What it does |
|---|---|
| **A name, a team or an action** | Searches the list |
| **Every change**, **The church’s cells**, **Teams’ own rules**, **Grants**, **Blocks** | Narrows the list to one kind of change |
| A line | What changed, from what to what, in a sentence |
| Under it | The date and time, and who did it. **The app itself** when nobody did, such as a grant that ran out |
| **What they can do now** | Goes to that person in **By person** |
| **Put it back** | Makes the rule what it was before that change, at once. It then says **Put back.** The putting back is a new line in the list |

**Put it back** is not offered when the person or the team is no longer in the app, when the right no longer exists, or when a grant had simply run out. A name that has gone reads **Somebody since removed** or **A team since removed**. With no changes at all the list says **No rule has changed since the log began.** When a search finds none it says **No change reads like that.**

## How it works

### Draft first, or at once

| Where | Kind of change | When it holds |
|---|---|---|
| **By page**, **By role** | Rules for a kind of person, and teams' own rules | After **Save permissions** |
| **By person**, **By team** | Giving, taking back, blocking, unblocking | As soon as the button is pressed |
| **History** | Putting back | As soon as the button is pressed |

The Save button stays at the foot of the screen while something is unsaved. Until **Save permissions** is pressed the page says **Not saved yet — nothing changes for anybody until you press Save.** A changed cell has an orange outline. While it works the button says **Saving…**, and afterwards the page says **Saved.**

### Before saving

While something is unsaved, a tile says how many changes are waiting, such as **One change to save**, and lists each one with its old and its new answer. Under **What saving would do** it names who is affected: who could do it or could do it further, and who would lose it or have less. It gives up to three names and then a number. A change that makes no difference to anybody says that nobody's answer changes.

If a change gives a right to people who cannot open the page it is on, a warning says so and offers **Open the page for them too**. It looks at Church Members, Team Members and Pastors.

```mermaid
flowchart TD
  A["Change a cell, a level or a team's rule"] --> B["The change waits in the draft"]
  B --> C{"Can those people open the page?"}
  C -- "No" --> D["A warning offers to open the page too"]
  C -- "Yes" --> E["The tile lists the change and who it affects"]
  D --> E
  E --> F{"Save permissions pressed?"}
  F -- "No" --> G["Nothing has changed for anybody"]
  F -- "Yes" --> H{"Does the database accept all of them?"}
  H -- "No" --> I["None is saved, and a message says why"]
  H -- "Yes" --> J["The rules hold for everybody at once"]
  J --> K["Each change is written to the history"]
```

All the changes in one save go together. If the database refuses one, none of them is saved.

### Restore defaults

**Restore defaults** beside the Save button puts every church cell and every team's own rules back to what the app starts with, in the draft. Choices still waiting in the draft are replaced. It changes nothing until it is saved. What has been given to a person or a team, and blocks, stay as they are. Admins get every right back too, except the [church staff's rota](/screens/staff-rota) keeping the [church card tracker](/screens/church-card), and [the card at the foot of each page](/screens/app-frame#a-pages-access-and-settings), which start at No for them. Only the Owner's press touches those last two and being on the church card's list.

### When it takes effect

A saved change holds at once. Pages that are open on other phones hear that the rules changed and redraw. Nobody has to sign in again.

### When a date runs out

A grant with an end date stops counting at that moment. Each night at 02:45 [UTC](/start/words#keeping-and-clearing) the database clears the ones that have run out, and the history gets a line saying so.

## What it tells people

Nobody is sent anything from this room. There is no email, no line in the bell and no push when a right is given, changed, blocked or taken away. If somebody should know, tell them yourself.

## What is kept, and for how long

| What | How long |
|---|---|
| The church's changed cells | Until they are set back to the app's own choice |
| A team's own rules | Until the team follows the church again, or is deleted |
| What has been given | Until taken back, until its end date, or until the person or the team is removed |
| Blocks | Until unblocked, or until the person is removed |
| The history | Kept. Nothing clears it. The page shows the latest 200 |

The tables are described on [Permissions in the database](/database/permissions).

## Settings that change this page

| Where | What it changes here | Right |
|---|---|---|
| [Overwatch](/settings/overwatch) | Which pages Overwatch opens, and the five things it may do | `settings.overwatch` |
| [Clock In](/settings/clock-in) | Who is given sight of the clock-ins and who approves requests | `settings.clockin` |
| [Prayer](/settings/prayer) | Who is given the prayer rights | `settings.prayer` |
| [Stage Layout](/settings/stage-layout) | Which teams may draw the stage | `settings.stage` |
| [Page by Page](/settings/page-by-page) | Who is given the Service Planner's buttons, and who can raise an issue | `settings.pages` |
| [Call Requests](/settings/call-requests) | Who a call can be handed to | `calls.oversee`, which a Pastor has out of the box too |
| [Reception](/settings/reception) | Who works at Reception and which buttons each has | `app.permissions` |
| **Who claims go to** on [Expense Claims](/screens/expense-claims), and the same kind of list on [Purchase Requests](/screens/purchase-requests) | Who approves and who pays | `app.permissions` |
| [Menu](/settings/menu) | The names and groups of the pages listed here | `settings.menu` |

What is given in those places shows here as well, under **By person** and **By team**, and in the history.

## When something goes wrong

| What you see | Why | What to do |
|---|---|---|
| **Could not reach the server. Check your connection and try again.** | The connection failed | Try again. The draft is still there |
| **Could not save the permissions.** | The database refused without giving a reason of its own | Try again. The draft is still there |
| **Changing that permission is not open to you.**, **Giving that out is not open to you.** or **Only the Owner or an Admin can block somebody from something.** | The right to this room was taken away while the page was open | Ask the Owner |
| **Only the Owner can change who sees the controls on each page.** | Only the Owner gives `app.page_controls` | Ask the Owner |
| A message with **is fixed for** and a role in it | The answer cannot be changed for that kind of person | Nothing. The app sets it |
| **Could not save that.** | Giving, taking back or blocking did not go through | Try again |
| **An end date has to be later than now.** | The date has passed | Choose a later day |
| **There is no such person.** or **There is no such team.** | They were removed while the page was open | Reload the page |
| **An Admin cannot be blocked. Take their Admin role away first.** | They became an Admin while the page was open | Take the role away in Volunteers |
| **Could not put that back.** | The rule could not be made what it was | Change it by hand in **By page** |
| **Could not work out who this changes.** | The list of people did not load | The change can still be saved |
| Somebody can press nothing on a page they were given a right for | The page is closed to them, or they are blocked by name | Look them up in **By person**, which gives the reason |

A wrong setting can always be put right by the Owner, whatever it closed.

## Where it lives in the code

- `frontend/src/pages/SettingsPage.tsx`
- `frontend/src/components/AccessSearch.tsx`
- `frontend/src/components/AccessByPage.tsx`
- `frontend/src/components/PageControls.tsx`
- `frontend/src/components/PageTeamAccess.tsx`
- `frontend/src/components/PermissionsCard.tsx`
- `frontend/src/components/PersonAccessCard.tsx`
- `frontend/src/components/PermissionPicker.tsx`
- `frontend/src/components/TeamAccessCard.tsx`
- `frontend/src/components/PageAccessCard.tsx`
- `frontend/src/components/PermissionLogCard.tsx`
- `frontend/src/components/ChangeEffects.tsx`
- `frontend/src/lib/usePermissionDraft.ts`
- `frontend/src/lib/personAccess.ts`
- `frontend/src/lib/permissionLog.ts`
- `frontend/src/lib/grantPreview.ts`
- `frontend/src/lib/grantUntil.ts`
- `frontend/src/lib/pageNeeds.ts`
- `frontend/src/lib/permissions.ts`
- `frontend/src/lib/permissionMatrix.ts`
- `supabase/migrations/0162_a_teams_own_rules_and_the_assisting_heads_own_column.sql`
- `supabase/migrations/0216_a_log_of_who_changed_which_rule.sql`
- `supabase/migrations/0277_nothing_in_settings_is_fixed.sql`
