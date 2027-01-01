---
title: People and roles
description: The nine kinds of person in the app, how each is given and taken away, and what each one sees and does.
sidebar:
  order: 2
---

Everybody who signs in is one or more of nine kinds of person. What kind you are decides which pages you see and which buttons are on them. This page describes each kind. It says how somebody becomes one, how it ends, and what comes with it.

What is written here is how the app starts: **out of the box**. Most of it is a cell in a grid that the church can change in [Settings › Access & Privileges](/settings/access-and-privileges). So your own church may have given a role more or less than this page says. The working of the grid is explained in [How rights work](/access/how-rights-work), and every cell is listed in [The grid](/access/the-grid).

## The nine kinds at a glance

| Kind of person | Where it counts | Given by | In the database |
|---|---|---|---|
| **Owner** | Everywhere. One person | The Owner before them, and they accept | The one row of `app_owner` |
| **Admin** | Everywhere | Anybody with `people.admins` | `user_roles`, `admin` |
| **Overwatch** | Reads every team, changes almost nothing | Anybody with `people.roles` | `user_roles`, `overwatch` |
| **Pastor** | Everywhere, for what a Pastor holds | Anybody with `people.roles` | `user_roles`, `pastor` |
| **Team Head** | Their own team | Anybody with `people.roles` | `user_roles`, `department_head`, with the team |
| **Assisting Head** | Their own team | Anybody with `people.roles` | `user_roles`, `assisting_head`, with the team |
| **Team Coordinator** | One team, at one service | A Head of that team, or an Admin | A row of `rota_assignments` with that role |
| **Team Member** | Their own team | A Head of the team, or an Admin | `department_members` |
| **Church Member** | Their own things, and what is open to everybody | Nobody. Everybody signed in is one | No row at all |

There is also somebody who is **signed out**: a person with only a link. They have no role and no rights. They can still use the few pages made for them, listed [further down](#signed-out-with-only-a-link).

```mermaid
flowchart TD
  O["Owner: everything, always"] --> A["Admin: everything the grid can give"]
  O --> P["Pastor: people, prayer, calls, claims"]
  O --> W["Overwatch: reads every team"]
  A --> H["Team Head and Assisting Head: their own team"]
  H --> C["Team Coordinator: one team, one service"]
  H --> M["Team Member: their own team"]
  M --> N["Church Member: what is open to everybody"]
```

The picture shows roughly how far each kind reaches. It is not a chain of command, and rights are not handed down it. Each kind has its own column in the grid.

## Rules that hold for all of them

- **Somebody can be several at once.** A Pastor can also be a Team Member. A person can head one team and be a member of another. They have everything that each kind gives, so a second role never takes anything away.
- **A role counts at once.** The person does not have to sign out and in again.
- **A role is not a tag.** The tags on a rota, such as "Shadow", are only words. They give no rights.
- **A right can also be given by name.** One person or one whole team can be given a single right without a role, with an end date if you like.
- **A right can be refused by name.** A refusal beats every yes. It has no effect on the Owner, or on somebody while they are an Admin.
- **The database decides.** The buttons on the screen follow the rules, and the database checks them again each time something is read or saved.

## Owner

There is one Owner. The Owner may do everything in every part of the app, and no cell in the grid can take that away.

**How it is given.** Only by the Owner before them, and only if the other person accepts. The steps are in [Handing over ownership](/start/journeys#handing-over-ownership).

**How it is taken away.** It cannot be. The Owner cannot be removed or blocked, and their account cannot be deleted while they are the Owner. The Owner is also always an Admin, and that Admin role cannot be taken from them. To stop being the Owner, hand it over first.

**What only the Owner has out of the box:**

| Thing | Where |
|---|---|
| Handing over ownership | [Volunteers](/screens/volunteers) |
| Blocking or removing an Admin | [Volunteers](/screens/volunteers) |
| Seeing the app as an Admin would | [Previews](/access/previews) |
| Choosing the look of the app for everybody | [App Look](/settings/app-look) |
| Seeing who sent anonymous church feedback, and deleting what somebody sent | [Church Feedback](/screens/church-feedback) |
| The card with a page's access and settings at its foot, and giving it to somebody | [Every page](/screens/app-frame#a-pages-access-and-settings) |
| Opening this documentation | Settings, in the room [Documentation](/settings/documentation) |
| Deleting an expense claim that has been paid | [Expense Claims](/screens/expense-claims) |
| Deleting anybody's purchase request | [Purchase Requests](/screens/purchase-requests) |
| The card **Who does what, and who is emailed** | [Purchase Requests](/screens/purchase-requests) |
| Answering a clock-in request they made themselves | [Clock In](/screens/clock-in) |
| Giving both approvals on their own expense claim or purchase | [Expense Claims](/screens/expense-claims), [Purchase Requests](/screens/purchase-requests) |

:::note
Being allowed to do something is not the same as being asked to. The Owner may approve anything, but the app does not name the Owner as an approver, or wait for them, unless there is nobody else or they are on the list.
:::

## Admin

An Admin runs the app day to day. Out of the box an Admin's cell is **Yes** on almost every right that can be given, for the whole church. Three start at No: keeping the staff rota (`staff.manage`), keeping the church card tracker (`card.manage`), and the card at the foot of each page (`app.page_controls`). The Owner can take any of them away.

**How it is given.** On [Volunteers](/screens/volunteers), open the three dots on the person's card and press **Make admin**. It is done at once, with no question. The right is `people.admins`.

**How it is taken away.** The same menu has **Remove admin**. It asks first, and says "They keep their account and their teams, but lose every app-wide privilege." The right is `people.unadmin`. Anybody may give up their own Admin role.

**What an Admin sees.** Every page in the menu but one, and every team without having to be on it. The one is the [Staff Rota](/screens/staff-rota), which starts with the Owner and the Pastors.

**What an Admin does.** Among other things:

| Area | What they do |
|---|---|
| Services | Make, change and delete services and templates, and run the clock on the day |
| Teams | Make teams, rename them, choose who leads them, and do anything a Head can do for any team |
| People | Read everybody's contact details, invite, add to teams, block and remove accounts |
| Money | Handle and decide expense claims, approve and buy purchases, keep giving records |
| Events | Make registrations, take payments, work the door |
| Feedback | Read and answer what people say about the church and about the app |
| Settings | Every room of [Settings](/settings/hall) but **App Look** and **Documentation**, and the grid itself (`app.permissions`) |

**What an Admin does not do.** The things done as Overwatch, which are only Overwatch's: `issue.as_overwatch` and `debrief.as_overwatch`. An Admin cannot block or remove the Owner or another Admin.

## Overwatch

Overwatch is for somebody who should see how every team is doing without running any of them. It is a pair of eyes.

**How it is given.** On [Volunteers](/screens/volunteers), three dots, **Make Overwatch**. It asks first, and says that they will see every team and "change almost nothing". It is not offered for somebody who is already an Admin. The right is `people.roles`.

**How it is taken away.** The same menu, **Remove Overwatch**.

**What they see.** The Dashboard always, and then the pages that [Settings › Overwatch](/settings/overwatch) leaves open to them. Out of the box that is every page it lists except Volunteers. On those pages they read every team. [Checklists](/screens/checklists) is the exception: the page shows them only roles of their own.

**What they do.** Five things, each only while its page is open to them:

| What | Key |
|---|---|
| Raise an issue as Overwatch | `issue.as_overwatch` |
| Write in a debrief as Overwatch | `debrief.as_overwatch` |
| Post on the message board, as themselves and never as a team | `msg.board_post` |
| Write in team chats | `msg.chat` |
| Make polls | `msg.polls` |

They can also ask for a call, ask for a time in the Pastor's diary and send [Church Feedback](/screens/church-feedback), as everybody can.

## Pastor

**How it is given.** On [Volunteers](/screens/volunteers), three dots, **Make Pastor**. It asks first. The question speaks only of prayer, but everything in the table below comes with it. The right is `people.roles`. There can be more than one.

**How it is taken away.** The same menu, **Remove Pastor**.

**What a Pastor does out of the box:**

| Area | What they may do | Keys |
|---|---|---|
| Prayer | Read private requests, see who wrote an anonymous one, ask people to pray, run prayer lists | `prayer.pastoral`, `prayer.assign`, `prayer.lists` |
| Calls | Take call requests, hand them to others, read the reports | `calls.take`, `calls.oversee`, `calls.help` |
| Diary | Keep a diary that people ask for times in | `diary.keep` |
| Expense claims | Raise their own, and give the final approval on others' | `claims.raise`, `claims.decide` |
| Purchases | Give the second approval | `buy.approve` |
| Giving | Read the giving records | `giving.records` |
| Guests | Keep the directory of guest pastors | `guests.pastors` |
| People | Right to be here, DBS checks, and families | `people.compliance`, `people.family` |
| Staff | Keep the church staff rota | `staff.manage` |
| Church card | Be given the church card, keep its tracker, and add people to it | `card.hold`, `card.manage` |
| Newcomers | See who registered as new to the church, on one day or the whole list, and search and export it. No starting the form, and no changing the list | `newcomers.day`, `newcomers.view` |
| Events | See registrations, check payments, watch the door | `reg.view`, `reg.verify`, `reg.door_view` |
| Services | Comment on a service, and open Arrivals | `svc.comment`, `page.on_my_way` |

**What a Pastor does not do.** Being a Pastor puts nobody on a team. A Pastor who also serves is put on that team like anybody else, and then has what a Team Member has there. A Pastor changes no settings and gives no roles unless the church gives them that right.

The three prayer rights can be changed in the grid like the rest. Opening the Prayer Requests page cannot: a Pastor always may.

## Team Head

A Team Head runs one team. Somebody can head several, and a team can have several Heads.

**How it is given.** On [Volunteers](/screens/volunteers), where each team on a person's card has **Make head**. The person has to be on the team first. It is done at once. The right is `people.roles`.

**How it is taken away.** **Step down**, in the same place. It asks first: "They stay on the team as a member, but lose everything a head can see and change."

**What a Head does for their own team:**

| Area | What they may do | Keys |
|---|---|---|
| Rota | Put people on roles, ask another team for somebody, answer when another team asks, add tags | `rota.assign`, `rota.release_ask`, `rota.release_decide`, `rota.tag` |
| Availability | Change somebody's answer, remind people, answer late asks, read the log of changes | `avail.edit_others`, `avail.nudge`, `avail.late_decide`, `avail.history` |
| The day | Verify checklists, say the team is ready, remind people, see attendance | `day.verify`, `day.ready`, `day.nudge`, `day.attendance` |
| Call times | Set the time the team is due in | `svc.call_times` |
| The team | Its members, roles, groups, checklists, name and colour, and requests to join | `team.members`, `team.roles`, `team.groups`, `team.checklists`, `team.edit`, `team.join` |
| People | Invite somebody to the app and into the team | `people.invite` |
| Messages | Alert the team, post on the message board in the team's name, write in its chat, make polls | `msg.alert_team`, `msg.board_post`, `msg.chat`, `msg.polls` |
| Inventory and buying | Keep the team's items and stock, ask for a purchase, check the price of one | `inv.items`, `inv.stock`, `inv.purchase_ask`, `inv.purchase_decide` |
| After the service | Manage the team's debrief, mark its issues | `debrief.manage`, `issue.mark` |
| The calendar | Put the team's own events on it | `svc.events` |

A Head may also do these anywhere: raise an expense claim (`claims.raise`), open the Countdown (`countdown.view`), send feedback (`feedback.send`) and see who is under age (`people.minors`). They give the first approval on their own team's [expense claims](/screens/expense-claims), when the claim's category has no approvers of its own.

**What a Head does not see.** Another team's rota, answers or chat, unless they are on that team as well. Contact details and compliance details of other people are not theirs either.

## Assisting Head

An Assisting Head helps run a team. Out of the box their column in the grid is **the same as a Team Head's**, line for line. They are a separate kind so that the church can give them less if it wants to, for every team or for one.

**How it is given and taken away.** Beside the team, **Make assisting** and **Step down**. To turn a Head into an Assisting Head, step them down first.

Everything a Head is told by notification, an Assisting Head is told too.

## Team Coordinator

A Team Coordinator looks after one team on the day of one service. It is not a lasting role.

**How it is given.** On the [Team Rota](/screens/team-rota), by choosing the role **Team Coordinator** for the team at that service. Every service team has this role from the start. Somebody can have it beside another role at the same service. Giving it takes an Admin, a Head or Assisting Head of the team, or somebody who holds both `day.verify` and `day.ready` there. It cannot be given to a guest with no account.

**How it is taken away.** By taking them off the role. Otherwise it ends with that service.

**What they do.** For that team, at that service, and nowhere else:

- Verify the checklist items that members have ticked (`day.verify`).
- Say that the team is ready (`day.ready`).

Their name comes first in the team's card on the rota, on a row of its own colour. Everything else they have comes from being a Team Member.

## Team Member

Most people who serve are Team Members and nothing more.

A team is one of two kinds. A **Service team** is on the rota, says who can serve and has call times. A **Church team**, such as the office, is never on the rota or asked to serve.

**How it is given.** One of three ways:

| Way | Where |
|---|---|
| A Head or an Admin adds them | [The team's page](/screens/team-page). An Admin also has **Add to a team…** on [Volunteers](/screens/volunteers) |
| They ask to join and a Head says yes | [Teams](/screens/teams) |
| They are invited to the app for that team | **Invite**, on Volunteers or the team's page |

**How it is taken away.** A Head or an Admin takes them off the team (`team.members`).

A member is one of two sorts:

| Sort | What it means |
|---|---|
| **Core member** | On the team properly. Counted when the app says how many have answered, and reminded to answer |
| **Guest member** | Helps now and then. Can answer and be put on the rota, but the team does not look short because of them |

A guest member has the same rights as a core member. This is not the same as a person on the guest list, who has no account at all.

**What a Team Member sees.** Everything a Church Member sees, and more pages, of three sorts:

| What they see there | Pages |
|---|---|
| Only the teams they are on | [Availability](/screens/availability), [Team Rota](/screens/team-rota), [Checklists](/screens/checklists), [Teams](/screens/teams), [Team Chat](/screens/team-chat), [Purchase Requests](/screens/purchase-requests) |
| Every team, to read | [Inventory](/screens/inventory), [Issues](/screens/issues), [Debriefs](/screens/debriefs), [Messages](/screens/messages) |
| Not about teams | [Countdown](/screens/countdown), [Feedback](/screens/feedback), [Expense Claims](/screens/expense-claims) with their own claims |

**What a Team Member does:**

| What | Where it counts | Key |
|---|---|---|
| Say whether they can serve | Their own answer | None needed |
| Tick their own checklist | Their own role | None needed |
| Post on the message board in the team's name, and write in its chat | Their team | `msg.board_post`, `msg.chat` |
| Add to the team's debrief | Their team | `debrief.contribute` |
| Write set lists | Everywhere, but only for members of the worship team | `set.edit` |
| Ask for something to be bought | Their team | `inv.purchase_ask` |
| Raise an expense claim | Everywhere | `claims.raise` |
| Ask to join another team | Everywhere | `team.request_join` |

## Church Member

Everybody who signs in is a Church Member. Somebody who has no role and is on no team is only that.

**How it is given.** By making an account and confirming the email address. Nobody has to approve it. Until somebody puts them on a team, an Admin finds them on [Volunteers](/screens/volunteers) under **Church Members not on a team yet**.

**How it ends.** They delete their own account in [Settings › Your account](/settings/your-account), or somebody with `people.remove` removes it.

**What they see.** [Dashboard](/screens/dashboard), [Calendar](/screens/calendar), [Service Planner](/screens/service-planner), [Set Lists](/screens/set-lists), [Songs](/screens/songs), [Stage Layout](/screens/stage-layout), [Church Updates](/screens/church-updates), [Polls](/screens/polls), [Giving](/screens/giving), [Church Feedback](/screens/church-feedback), [Prayer Requests](/screens/prayer-requests), [Call Requests](/screens/call-requests) and [Pastor's Diary](/screens/pastors-diary). They read the planner and the set lists, and do not change them.

**What they do.** Ask for prayer and pray for others, ask for a call (`calls.ask`), ask for a time in the Pastor's diary (`diary.book`), say what they think of the church (`voice.send`), vote in polls, and keep their own profile.

**What they do not do.** Out of the box they cannot open Teams or ask to join one. A Head or an Admin adds them.

## Signed out, with only a link

Some things have to work for people who have no account. Each of these pages opens from its own link and shows only what belongs to that link.

| Page | Who it is for |
|---|---|
| [Registration form](/screens/register-form) | Anybody coming to an event |
| [Ticket](/screens/ticket) | Somebody who has registered |
| [Guest form](/screens/guest-form) | A visiting pastor |
| [Claim status](/screens/claim-status) | A guest who is owed money on an expense claim |
| [Sign in](/screens/sign-in), [Sign up](/screens/sign-up), [Reset password](/screens/reset-password) | Anybody |
| [Privacy page](/screens/privacy-page) | Anybody |

## Who sees what, side by side

Out of the box. "Team" means only the teams they are on. "Every team" means that they read them all, and change only what their own team or role lets them. Overwatch also depends on [Settings › Overwatch](/settings/overwatch).

| Page | Admin | Overwatch | Pastor | Head and Assisting Head | Team Member | Church Member |
|---|---|---|---|---|---|---|
| Dashboard, Calendar, Service Planner | Yes | Yes | Yes | Yes | Yes | Yes |
| Set Lists, Songs, Stage Layout | Yes | Yes | Yes | Yes | Yes | Yes |
| Church Updates, Polls, Church Feedback, Giving | Yes | Yes | Yes | Yes | Yes | Yes |
| Prayer Requests, Call Requests, Pastor's Diary | Yes | Yes | Yes | Yes | Yes | Yes |
| Availability, Team Rota, Teams, Team Chat | Yes | Reads all | If on a team | Team | Team | No |
| Checklists | Yes | Their own roles | If on a team | Team | Team | No |
| Inventory, Issues, Debriefs, Messages | Yes | Reads all | If on a team | Every team | Every team | No |
| Expense Claims | Yes | No | Yes | Yes | Yes | No |
| Purchase Requests | Yes | Reads all | Yes | Team | Team | No |
| Church Card Tracker | Yes | No | Yes | If added | If added | If added |
| Newcomers | Yes | No | By day only | If given | If given | If given |
| Arrivals | Yes | Yes | Yes | No | No | No |
| Clock In (the page) | Yes | Reads | No | No | No | No |
| Families, DBS Checks | Yes | No | Yes | No | No | No |
| Giving Records, Guest Pastors | Yes | No | Yes | No | No | No |
| Staff Rota | No, but can be given | No | Yes | No | No | No |
| Registrations and Reception | Yes | No | Looks, and checks payments | No | No | No |
| Volunteers | Yes | No | No | No | No | No |

A Team Coordinator is a Team Member with two rights more, so they see what a Team Member sees. The Owner sees every page. Each page's own rules are in [Page access](/access/page-access).

:::tip
Clocking in is not done on the Clock In page. That page is for whoever watches over clocking in. Everybody else clocks in from their [Dashboard](/screens/dashboard).
:::

## Seeing the app as somebody else would

The Owner and an Admin can look at the app as any other kind of person, to check what they see. It is called **Preview as**, in the menu under your picture. A preview only takes things away from the screen, and only in the tab it was started in. Only the Owner can preview an Admin. What you save during a preview is saved for real, in your own name. It is explained in [Previews](/access/previews).

## Closing the door on somebody

| What | Who may | What happens |
|---|---|---|
| **Block** | `people.block`. Admins | They can still sign in, but see only a page that says they are blocked. Notifications to their phone stop. They stay on any rota until somebody takes them off |
| **Remove the account** | `people.remove`. Admins | The account goes |
| **Take a role or a team away** | The rights named above | They keep the account and whatever else they hold |

Nobody can block or remove themselves this way, or the Owner. While somebody is an Admin, only the Owner can block or remove them. The page a blocked person sees is described in [Closed, blocked and updating](/screens/closed-blocked-updating).

## Where it lives in the code

- `frontend/src/lib/roleNames.ts`: the names of the roles
- `frontend/src/lib/permissions.ts`: the grid's rows and what each role may be given
- `frontend/src/lib/pageAccess.ts`: who opens which page
- `frontend/src/lib/navItems.ts`: the menu
- `frontend/src/pages/VolunteersPage.tsx`: giving and taking roles
- `frontend/src/pages/DepartmentDetailPage.tsx`: a team's own page
- Tables: `app_owner`, `user_roles`, `department_members`, `rota_assignments`, `permission_catalog`, `role_permissions`, `department_permissions`
- Database functions: `may`, `is_super_admin`, `is_on_a_team`, `can_open_page`
