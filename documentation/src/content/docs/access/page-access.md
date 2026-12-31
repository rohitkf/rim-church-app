---
title: Page access
description: Every page in the app, who can open it out of the box, what decides that, and which rule the information on it follows.
sidebar:
  order: 4
---

This page lists every page and address in the app and says who can open it. Opening a page is one question. What somebody may do once they are there is another, and that is on [The grid](/access/the-grid). How a yes or a no is worked out is on [How rights work](/access/how-rights-work).

## How a page opens

There are four ways a page can be opened.

| Way | Which pages | Where it is changed |
|---|---|---|
| **By level** | Most pages. The church picks a level, from everyone down to the Owner only | [Settings › Access & Privileges](/settings/access-and-privileges), under **By page** |
| **By a right** | Pages where being there and doing the job are the same thing, such as Giving Records. Holding any one of the page's rights opens it | The same place, in the rows of that page |
| **By another setting** | Issues only. It follows **Who can raise one** | [Settings › Page by Page](/settings/page-by-page) |
| **Always** | The Dashboard, your own rooms in Settings, and Allow location | Nowhere |

```mermaid
flowchart TD
  A["Somebody opens an address"] --> B{"Is it a page that needs no sign-in?"}
  B -- "Yes" --> Z["The page opens"]
  B -- "No" --> C{"Signed in?"}
  C -- "No" --> L["Sign in, then carry on to the same address"]
  C -- "Yes" --> D{"Code owed, account blocked or app closed?"}
  D -- "Yes" --> S["A page that says so"]
  D -- "No" --> E{"Joining form finished?"}
  E -- "No" --> J["The joining form"]
  E -- "Yes" --> F{"Is the page open to them?"}
  F -- "Yes" --> Z
  F -- "No" --> H["Back to the Dashboard"]
```

- The app waits until it knows somebody's teams, the settings and the grid before it turns anybody away. Until then it shows nothing.
- A page that is closed to somebody is also left out of their menu and their [search](/screens/search).
- An address under a page follows that page. Somebody who cannot open Teams cannot open one team's page either.
- An address that does not exist shows a page that says so, with a way back to the Dashboard. It does this for people who are signed out too.

The pages that stand in the way before anything opens are [the second step](/screens/second-step), [the joining form](/screens/joining-form), and [closed, blocked and updating](/screens/closed-blocked-updating).

## The five levels

| Level | Short name | Who opens the page |
|---|---|---|
| **Everyone signed in** | Everyone | Every account |
| **Anyone on a team** | Teams | Team Members, Team Heads, Assisting Heads and Admins |
| **Team Heads and Admins** | Heads | Team Heads, Assisting Heads and Admins |
| **Admins only** | Admins | Admins |
| **The Owner only** | Owner | The Owner |

- A level is a short way of setting several cells of the grid. Choosing one sets the cells for Church Member, Team Member, Team Head, Assisting Head and Admin together.
- **The Owner opens every page**, whatever the level.
- A **Pastor** or a **Team Coordinator** has no step on the ladder. A Pastor opens what a Church Member opens, plus what the Pastor's own cell or a team gives them. A Team Coordinator opens what the Team Member they are opens.
- **Overwatch** is not on the ladder either. It has a switch for each page in [Settings › Overwatch](/settings/overwatch). A page that is open to everyone is open to Overwatch as well, and its switch cannot close it.
- One person or one team can be given a page by name, above the level, with an end date if wanted.
- Not every page offers every level. A page for people on teams does not offer **Everyone**.

:::caution
Choosing **Owner** closes a page to Admins, and to Team Heads and their teams. Choosing **Admins** closes it to Team Heads and their teams. The app says so before it is saved. One person can still be given the page under **By person**, and the Owner can always open it again.
:::

## Every page, and who opens it out of the box

Pages are in the order of the menu. The names are the app's own. The church can rename a page in [Settings › Menu](/settings/menu), which changes nothing about who opens it.

"Out of the box" is what a new church starts with. A person who is more than one thing opens a page if any one of them does.

| Page | Address | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|---|
| [Dashboard](/screens/dashboard) | `/` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| [Calendar](/screens/calendar) | `/events` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| [Countdown](/screens/countdown) | `/countdown` | Yes | Yes | No | No | Yes | Yes | Yes | Yes | No |
| [Availability](/screens/availability) | `/availability` | Yes | Yes | Yes | No | Yes | Yes | Yes | Yes | No |
| [Team Rota](/screens/team-rota) | `/rota` | Yes | Yes | Yes | No | Yes | Yes | Yes | Yes | No |
| [Checklists](/screens/checklists) | `/checklists` | Yes | Yes | Yes | No | Yes | Yes | Yes | Yes | No |
| [Teams](/screens/teams) | `/departments` | Yes | Yes | Yes | No | Yes | Yes | Yes | Yes | No |
| [Inventory](/screens/inventory) | `/inventory` | Yes | Yes | Yes | No | Yes | Yes | Yes | Yes | No |
| [Service Planner](/screens/service-planner) | `/service-planner` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| [Set Lists](/screens/set-lists) | `/set-lists` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| [Songs](/screens/songs) | `/songs` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| [Stage Layout](/screens/stage-layout) | `/stage` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| [Issues](/screens/issues) | `/issues` | Yes | Yes | Yes | No | Yes | Yes | Yes | Yes | No |
| [Debriefs](/screens/debriefs) | `/debriefs` | Yes | Yes | Yes | No | Yes | Yes | Yes | Yes | No |
| [Church Updates](/screens/church-updates) | `/updates` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| [Messages](/screens/messages) | `/messages` | Yes | Yes | Yes | No | Yes | Yes | Yes | Yes | No |
| [Team Chat](/screens/team-chat) | `/team-chat` | Yes | Yes | Yes | No | Yes | Yes | Yes | Yes | No |
| [Polls](/screens/polls) | `/polls` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| [Church Feedback](/screens/church-feedback) | `/church-feedback` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| [Feedback](/screens/feedback) | `/feedback` | Yes | Yes | No | No | Yes | Yes | Yes | Yes | No |
| [Prayer Requests](/screens/prayer-requests) | `/prayer` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| [Call Requests](/screens/call-requests) | `/calls` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| [Pastor's Diary](/screens/pastors-diary) | `/diary` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| [Giving](/screens/giving) | `/giving` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| [Expense Claims](/screens/expense-claims) | `/expenses` | Yes | Yes | No | Yes | Yes | Yes | Yes | Yes | No |
| [Giving Records](/screens/giving-records) | `/giving-records` | Yes | Yes | No | Yes | No | No | No | No | No |
| [Purchase Requests](/screens/purchase-requests) | `/purchases` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | No |
| [Church Card Tracker](/screens/church-card) | `/church-card` | Yes | Yes | No | Yes | No | No | No | No | No |
| [Arrivals](/screens/arrivals) | `/on-my-way` | Yes | Yes | Yes | Yes | No | No | No | No | No |
| [Newcomers: Register](/screens/newcomers) | `/newcomers` | Yes | Yes | No | No | No | No | No | No | No |
| [Newcomers by day](/screens/newcomers#by-day) | `/newcomers-day` | Yes | Yes | No | Yes | No | No | No | No | No |
| [Newcomers list](/screens/newcomers#newcomers-list) | `/newcomers-list` | Yes | Yes | No | No | No | No | No | No | No |
| [Clock In](/screens/clock-in) | `/clock-in` | Yes | Yes | Yes | No | No | No | No | No | No |
| [Volunteers](/screens/volunteers) | `/volunteers` | Yes | Yes | No | No | No | No | No | No | No |
| [Families](/screens/families) | `/families` | Yes | Yes | No | Yes | No | No | No | No | No |
| [DBS Checks](/screens/dbs-checks) | `/dbs` | Yes | Yes | No | Yes | No | No | No | No | No |
| [Guest Pastors](/screens/guest-pastors) | `/guest-pastors` | Yes | Yes | No | Yes | No | No | No | No | No |
| [Registrations](/screens/registrations) | `/registrations` | Yes | Yes | No | Yes | No | No | No | No | No |
| [Reception](/screens/reception) | `/door` | Yes | Yes | No | Yes | No | No | No | No | No |
| [Staff Rota](/screens/staff-rota) | `/staff-rota` | Yes | No | No | Yes | No | No | No | No | No |

Nobody who is signed out opens any of these.

- **Pastor** in this table is a Pastor who is on no team. One who is also on a team opens the pages for teams too.
- **Overwatch** starts with every switch on except the one for Volunteers.
- **Admin** starts at Yes for all but the Staff Rota.
- **Church Card Tracker** opens to anybody else once they are added to its card list by name.
- **Checklists** also opens to anybody named to give the final approval on a team's checklists, on a team or not.
- **Purchase Requests** also opens to anybody named on a request that was sent: whoever asked for it, sent it or is responsible for it.
- **Prayer Requests** always opens to a Pastor and to anybody who holds `prayer.pastoral`.
- **Reception** opens to the people put on it by name or through a team, in [Settings › Reception](/settings/reception).
- **Registrations and Reception** open to a Pastor because a Pastor starts with the rights to look at both.

## Every page, and what decides

The Owner can see and change this on the page itself, in [the card at its foot](/screens/app-frame#a-pages-access-and-settings).

| Page | The right | Levels offered | Switch for Overwatch | What the information follows |
|---|---|---|---|---|
| Dashboard | None | None. Always open | No. Always open | What is on it follows the other pages |
| Calendar | `page.events` | Everyone, Teams, Heads, Admins, Owner | Yes | **Database.** Events are not handed out while the page is closed to somebody, on the Dashboard too. An event for certain teams is shown only to those teams, its maker, Admins, Overwatch and whoever may write in the diary for the whole church |
| Countdown | `countdown.view` | None. Opens by the right | No. By the right, like anybody else | **Its own rule.** The running order is open to everybody signed in |
| Availability | `page.availability` | Teams, Heads, Admins, Owner | Yes | **Its own rule.** Somebody reads their own answers, and those of teams they are on or lead. Admins, Overwatch and the sign-off team, which the app calls Service Flow, read them all |
| Team Rota | `page.rota` | Everyone, Teams, Heads, Admins, Owner | Yes | **Database, in part.** Opening it to everyone lets Church Members read the rota. People on a team always read it, because Availability and Checklists need it. Whoever is named to give the final approval on checklists reads it too |
| Checklists | `page.checklists` | Teams, Heads, Admins, Owner | Yes | **Its own rule.** The database decides team by team who reads a list |
| Teams | `page.departments` | Everyone, Teams, Heads, Admins, Owner | Yes | **Its own rule.** Team names can be read by everybody signed in. Who is on a team is read by that team, by Admins and Overwatch, and by anybody Volunteers is open to |
| Inventory | `page.inventory` | Teams, Heads, Admins, Owner | Yes | **Database.** Things, documents and the record of stock follow the page. A team's shelves are read only by that team, Admins and Overwatch, and only while the page is open to them |
| Service Planner | `page.service_planner` | Everyone, Teams, Heads, Admins, Owner | Yes | **Its own rule** for the services and running orders, which are open to everybody signed in and also show on the Dashboard and Calendar. The team rotas inside a running order follow the page |
| Set Lists | `page.set_lists` | Everyone, Teams, Heads, Admins, Owner | Yes | **Its own rule.** Set lists are open to everybody signed in |
| Songs | `page.songs` | Everyone, Teams, Heads, Admins, Owner | Yes | **Its own rule.** The library is open to everybody signed in |
| Stage Layout | `page.stage` | Everyone, Teams, Heads, Admins, Owner | Yes | **Database.** Drawings, comments and their history follow the page |
| Issues | None | Follows **Who can raise one** | Yes | **Database.** Issues go only to people on a team, people who may raise one, and Overwatch |
| Debriefs | `page.debriefs` | Teams, Heads, Admins, Owner | Yes | **Database** |
| Church Updates | `page.updates` | Everyone, Teams, Heads, Admins, Owner | Yes | **Database** |
| Messages | `page.messages` | Everyone, Teams, Heads, Admins, Owner | Yes | **Database.** The whole board follows the page |
| Team Chat | `page.team_chat` | Teams, Heads, Admins, Owner | Yes | **Its own rule.** Each room is held by the database through a right of its own, `msg.chat` for that team. For Overwatch it follows the switch |
| Polls | `page.polls` | Everyone, Teams, Heads, Admins, Owner | Yes | **Database.** And each person reads only the polls sent to them, those they asked, and those of a team they lead. Admins and Overwatch read every poll |
| Church Feedback | `voice.send`, `voice.manage` | None. Opens by any one of the rights | No. By the right, like anybody else | **Database.** Somebody reads their own, or everybody's with `voice.manage`. The name of an anonymous sender goes only to the Owner and to that sender |
| Feedback | `feedback.send`, `feedback.manage` | None. Opens by any one of the rights | No. By the right, like anybody else | **Database.** Somebody reads their own, or everybody's with `feedback.manage` |
| Prayer Requests | `page.prayer` | Everyone, Teams, Heads, Admins, Owner | Yes | **Database.** Private requests go only to those who may read them, whatever the level |
| Call Requests | `calls.ask`, `calls.take`, `calls.oversee`, `calls.help` | None. Opens by any one of the rights | No. By the right, like anybody else | **Database.** Somebody who only asks reads their own. Somebody handed a call reads that one |
| Pastor's Diary | `diary.keep`, `diary.others`, `diary.book` | None. Opens by any one of the rights | No. By the right, like anybody else | **Database.** Somebody who only books sees free times and their own requests |
| Giving | `page.giving` | Everyone, Teams, Heads, Admins, Owner | Yes | **Database.** Links and bank details follow the page |
| Expense Claims | `claims.raise`, `claims.handle`, `claims.decide` | None. Opens by any one of the rights | No. By the right, like anybody else | **Database.** Somebody who only raises reads their own, and those waiting for their approval |
| Giving Records | `giving.records` | None. Opens by the right | No. By the right, like anybody else | **Database** |
| Purchase Requests | `inv.purchase_ask`, `inv.purchase_decide`, `buy.approve`, `buy.purchase`, `buy.office` | None. Opens by any one of the rights | Yes | **Database.** Each right reads its own part. Overwatch reads all that were sent and changes none. Somebody named on a request that was sent opens the page for it, on a team or not |
| Church Card Tracker | `card.hold`, `card.manage` | None. Opens by either right | No. By the right, like anybody else | **Database.** Somebody on the card list reads who has the card now. The record needs `card.manage` |
| Newcomers: Register | `newcomers.register`, `newcomers.manage` | None. Opens by either right | No. By the right, like anybody else | **Database.** The form's wording, and a pass for the form, go only to whoever holds one of them |
| Newcomers by day | `newcomers.day`, `newcomers.view`, `newcomers.manage` | None. Opens by any one of the rights | No. By the right, like anybody else | **Database.** One day's people at a time. A prayer request goes only to whoever holds one of the last two |
| Newcomers list | `newcomers.view`, `newcomers.manage` | None. Opens by either right | No. By the right, like anybody else | **Database.** Nobody is sent a row of the list without one of them |
| Arrivals | `page.on_my_way` | Teams, Heads, Admins, Owner | Yes | **Database.** Everybody else gets only the teams they are on |
| Clock In | `clockin.view` | None. Opens by the right | Yes | **Database.** Everybody else reads only their own clock-ins |
| Volunteers | `page.volunteers` | Teams, Heads, Admins, Owner | Yes | **Database, in part.** Who is on which team and who holds which role follow the page. Contact, visa and DBS details each have their own right |
| Families | `people.family` | None. Opens by the right | No. By the right, like anybody else | **Database** |
| DBS Checks | `people.compliance` | None. Opens by the right | No. By the right, like anybody else | **Database** |
| Guest Pastors | `guests.pastors` | None. Opens by the right | No. By the right, like anybody else | **Database** |
| Registrations | `reg.manage`, `reg.view`, `reg.edit`, `reg.approve`, `reg.verify`, `reg.email`, `reg.refund`, `reg.cancel` | None. Opens by any one of the rights | No. By the right, like anybody else | **Database** |
| Reception | `reg.door`, `reg.door_view`, `reg.door_pay`, `reg.walk_in`, `reg.door_fix`, and the eight that open Registrations | None. Opens by any one of the rights | No. By the right, like anybody else | **Database.** While Reception is locked, only `reg.manage` and the office rights still read anything |
| Staff Rota | `staff.manage` | None. Opens by the right | No. By the right, like anybody else | **Database** |

### What the last column means

| Words | What they mean |
|---|---|
| **Database** | The database refuses the rows as well. Closing the page closes the information, wherever it is asked from |
| **Its own rule** | The level decides who has the page and its place in the menu. The information has a rule of its own in the database, which stays the same whatever the level |
| **Database, in part** | The database follows the page for some of the information. The row says which |

Access & Privileges says this beside each page on its **Preview** tab, with a small label: **Database**, **Hides page**, **By permission**, **Follows a setting** or **Always open**. **Hides page** stands beside the pages whose information has a rule of its own, and beside Arrivals and Volunteers.

What somebody can **change** is always held by the database, on every page, whichever word stands here.

## Pages under a page

These have an address of their own. The page above decides first, and some ask for one thing more.

| Address | What it is | Follows | What more it needs |
|---|---|---|---|
| `/service-planner/:serviceId` | [One running order](/screens/running-order) | Service Planner | Nothing |
| `/service-planner/templates` | [Service templates](/screens/service-templates) | Service Planner | `svc.templates`. Without it the app goes back to the list of services |
| `/registrations/:id` | [One event](/screens/registration-event) | Registrations | Nothing. The buttons follow each right |
| `/registrations/new`, `/registrations/:id/edit` | [Making or changing an event](/screens/registration-editor) | Registrations | `reg.edit` or `reg.manage`. Without it the page says the right is missing |
| `/departments/:id` | [One team](/screens/team-page) | Teams | Nothing. Parts of it follow the team |
| `/volunteers/:id` | [One person](/screens/person) | Volunteers | Nothing. Each part follows its own right |
| `/guest-pastors/:id` | [One guest pastor](/screens/guest-pastor) | Guest Pastors | Nothing |
| `/checklists/:departmentId/:serviceId` | [A team's preparation for one service](/screens/team-preparation) | Checklists | Nothing |
| `/inventory/:id` | [One team's inventory](/screens/inventory-team) | Inventory | Nothing |
| `/inventory/scan/:itemId` | [A scanned label](/screens/inventory-scan) | Inventory | Nothing. It goes on to the thing that was scanned |
| `/stage/:serviceId` | [One stage drawing](/screens/stage-layout) | Stage Layout | Nothing |

`/service-planner` on its own goes to the services on the Calendar for anybody who can open the Calendar. Somebody who cannot sees the list there.

## The rooms of Settings

[Settings](/settings/hall) opens to everybody signed in. Each room has its own key. A room somebody has no key to is not in their list, and its address goes back to the front of Settings.

Any one of the rights in a row opens the room, but each right only opens the part it is about. `app.permissions` opens the rooms that hold cells of the grid.

| Room | Address | The right | Who has it out of the box |
|---|---|---|---|
| [Profile](/settings/profile) | `/settings/profile` | None | Everybody |
| [Appearance](/settings/appearance) | `/settings/appearance` | None | Everybody |
| [Notifications](/settings/notifications) | `/settings/notifications` | None | Everybody |
| [Your account](/settings/your-account) | `/settings/account` | None | Everybody |
| [Access & Privileges](/settings/access-and-privileges) | `/settings/access` | `app.permissions` | Owner, Admin |
| [Overwatch](/settings/overwatch) | `/settings/overwatch` | `settings.overwatch`, `app.permissions` | Owner, Admin |
| [General](/settings/general) | `/settings/general` | `settings.general` | Owner, Admin |
| [Menu](/settings/menu) | `/settings/menu` | `settings.menu` | Owner, Admin |
| [Page by Page](/settings/page-by-page) | `/settings/pages` | `settings.pages`, `app.permissions` | Owner, Admin |
| [Team Rota](/settings/team-rota) | `/settings/rota` | `settings.rota` | Owner, Admin |
| [Giving](/settings/giving) | `/settings/giving` | `give.edit` | Owner, Admin |
| [Stage Layout](/settings/stage-layout) | `/settings/stage` | `settings.stage`, `app.permissions` | Owner, Admin |
| [Clock In](/settings/clock-in) | `/settings/clock-in` | `settings.clockin`, `app.permissions`, `people.onboard` | Owner, Admin |
| [Reception](/settings/reception) | `/settings/reception` | `reg.manage`, `app.permissions` | Owner, Admin |
| [Prayer](/settings/prayer) | `/settings/prayer` | `settings.prayer`, `app.permissions` | Owner, Admin |
| [Call Requests](/settings/call-requests) | `/settings/calls` | `calls.oversee`, `app.permissions` | Owner, Admin, Pastor |
| [Send an Alert](/settings/send-an-alert) | `/settings/alerts` | `msg.alert` | Owner, Admin |
| [App Notices](/settings/app-notices) | `/settings/notices` | `settings.notices` | Owner, Admin |
| [Onboarding](/settings/onboarding) | `/settings/onboarding` | `people.onboard` | Owner, Admin |
| [App Look](/settings/app-look) | `/settings/look` | None. It cannot be given | Owner only |
| [App Logo](/settings/app-logo) | `/settings/logo` | `settings.logo` | Owner, Admin |
| [Video Tutorial](/settings/video-tutorial) | `/settings/video` | `settings.video` | Owner, Admin |
| [Documentation](/settings/documentation) | `/settings/documentation` | None. It cannot be given | Owner only |
| [Feedback](/settings/feedback) | `/settings/feedback` | `settings.feedback` | Owner, Admin |
| [App Health](/settings/app-health) | `/settings/health` | `settings.health` | Owner, Admin |
| [Erase Data](/settings/erase-data) | `/settings/data` | `settings.erase` | Owner, Admin |

The rooms are not on Page by Page. What each one saves is checked by the database, against the right for that part.

**Documentation** opens these pages with the button **Open the documentation**. Its pages, under `/documentation`, are not part of the app itself. The server asks the database who is there before it hands one over, and gives them only to the Owner.

One more page is open to everybody signed in: **Allow location**, at `/location`. A notification that asks somebody to allow location leads there. It shows how to do it on their kind of phone.

## Pages that need no sign-in

| Page | Address | Who can open it |
|---|---|---|
| [Sign in](/screens/sign-in) | `/login` | Anybody. Somebody already signed in goes on into the app |
| [Sign up](/screens/sign-up) | `/signup` | Anybody |
| [Reset password](/screens/reset-password) | `/forgot-password`, `/reset-password` | Anybody. The second is where the link in the email leads |
| [Privacy](/screens/privacy-page) | `/privacy` | Anybody |
| [The form for an event](/screens/register-form) | `/register/:slug` | Anybody with the link |
| [A ticket](/screens/ticket) | `/ticket/:code` | Anybody with the ticket's link |
| [The form for one visit by a guest pastor](/screens/guest-form) | `/guest-form/:token` | Anybody with the link sent for that visit |
| [The open form for guest pastors](/screens/guest-form) | `/guest-register/:token` | Anybody with the church's open link |
| [How a claim is doing](/screens/claim-status) | `/claim/:token` | Anybody with the link in the email about that claim |

The part after the last `/` in the links is a long code or a name. The database gives out only what belongs to that code.

## Old addresses

These still work so that an old bookmark or message leads somewhere.

| Old address | Where it goes |
|---|---|
| `/profile` | `/settings/profile` |
| `/serving` | The first of Availability, Team Rota and Checklists that is open to the person, or the Dashboard |
| `/settings/timings`, `/settings/retention` | `/settings/pages` |
| `/settings/display` | The Dashboard's part of `/settings/pages` |
| `/settings/church` | `/settings/pages`, or the Team Rota, Giving or Menu room if the address ended in `#rota`, `#giving` or `#menu` |
| Any other address under `/settings/` | The front of Settings |

## Seeing it as somebody else

There are two ways to check what a kind of person can open.

- **Preview** in Access & Privileges lights up the pages for a Church Member, a Team Member, a Team Head, an Admin, Overwatch or a Pastor.
- **Preview as**, in the account menu, shows the whole app the way that person would see it. See [Previews](/access/previews).

## Where the answer comes from

| Place | What it does |
|---|---|
| `pageOpening()` in the app | The one answer the menu, the search, the gate in front of each page and the previews all read |
| `PageGate` in the app | Stands in front of nearly every page and sends people back to the Dashboard. Issues and the rooms of Settings check for themselves |
| `can_open_page()` in the database | The same question, asked by the rules of the tables that follow a page. It asks for the right that opens the page |
| `overwatch_sees()` in the database | Overwatch's switch for a page |

The levels are kept as cells in `role_permissions`, together with the rest of the grid. Overwatch's switches are kept in `app_settings`, in `overwatch_pages`, and so is the answer for Issues, in `issues_raise_scope`. See [Permissions](/database/permissions).

## Source files

- `frontend/src/App.tsx`
- `frontend/src/lib/pageAccess.ts`
- `frontend/src/lib/pageOpening.ts`
- `frontend/src/lib/pageCells.ts`
- `frontend/src/lib/usePageAccess.ts`
- `frontend/src/lib/usePageLevels.ts`
- `frontend/src/lib/overwatch.ts`
- `frontend/src/lib/registrationRights.ts`
- `frontend/src/lib/settingsSections.ts`
- `frontend/src/lib/servicesHome.ts`
- `frontend/src/lib/navItems.ts`
- `frontend/src/lib/useMyTeams.ts`
- `frontend/src/components/PageGate.tsx`
- `frontend/src/components/ProtectedRoute.tsx`
- `frontend/src/components/OldServingLink.tsx`
- `frontend/src/components/AccessByPage.tsx`
- `frontend/src/components/PageAccessCard.tsx`
- `frontend/src/components/PageControls.tsx`
- `frontend/src/components/OverwatchCard.tsx`
- `frontend/src/pages/SettingsPage.tsx`
- `frontend/src/pages/ChurchSettingsRedirect.tsx`
- `frontend/src/pages/IssuesPage.tsx`
- `frontend/src/pages/LocationPage.tsx`
- `frontend/src/pages/ServiceTemplatesPage.tsx`
- `frontend/src/pages/RegistrationEditorPage.tsx`
- `supabase/migrations/0123_the_church_decides_who_sees_what_and_for_how_long.sql`
- `supabase/migrations/0187_overwatch_sees_everything_and_changes_almost_nothing.sql`
- `supabase/migrations/0215_who_may_open_a_page_is_a_row_in_the_grid.sql`
- `supabase/migrations/0274_a_page_can_be_kept_to_the_admins_or_the_owner.sql`
