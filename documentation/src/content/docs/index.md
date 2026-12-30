---
title: Church app documentation
description: What the app is, how to find your way round this documentation, and a map of every part of it.
sidebar:
  hidden: true
---

This is the full description of the church's app: every page, every button, every rule, and how it is built. It is written first for the Owner, in everyday words. The later parts are also for a developer who takes the app on.

## What the app is

The app helps a church run its services and look after its people. It opens in a web browser on a phone, a tablet or a computer. It can also be put on the home screen, where it looks like any other app.

It does these things:

- **Services.** Plans each service, with its songs, its stage and who leads what, and keeps time while it runs.
- **Teams.** Asks people whether they can serve, puts them on a rota, and gives each role its checklist.
- **The day.** Shows who is on the way, lets people clock in when they arrive, and shows which teams are ready.
- **Messages.** Carries church updates, the message board, team chats, polls and alerts, to the app and to people's phones.
- **Care.** Takes prayer requests, call requests and times in the Pastor's diary.
- **Money.** Shows how to give, keeps the giving records, and carries expense claims and purchases from asking to approval. Keeps who has the church card.
- **People and guests.** Holds everybody's details, families and DBS checks, the directory of guest pastors, event registrations and the staff rota.

Three things are true everywhere:

1. **What you see depends on who you are.** The nine kinds of person are in [People and roles](/start/people-and-roles).
2. **The database has the last word.** The screen hides what you may not do, and the database refuses it as well.
3. **No payment passes through the app.** It keeps records and approvals. The money itself moves at the bank or at a payment service.

## Where to start

| If you want to | Read |
|---|---|
| See how it all fits together | [How a Sunday works](/start/how-a-sunday-works) |
| Know who can see and do what | [People and roles](/start/people-and-roles) |
| Look up a word | [Words](/start/words) |
| Follow one task from start to finish | [Journeys, step by step](/start/journeys) |
| Understand one page of the app | The page with the same name, under [Every page of the app](#every-page-of-the-app) |
| Change a setting | [Settings hall](/settings/hall), then the room |
| See who can open each page | [Page access](/access/page-access) |
| See who can do what, for every right in the app | [The grid](/access/the-grid) |
| Give somebody a right, or take one away | [How rights work](/access/how-rights-work), then [Access & Privileges](/settings/access-and-privileges) |
| Know who gets an email or a notification | [Emails](/messages/emails) and [Notifications](/messages/notifications) |
| Know what stays for ever, what is cleared, and when | [How long things are kept](/data/how-long-things-are-kept) |
| Know what can be put back after it is deleted | [Recently deleted](/data/recently-deleted) |
| Know what grows, and how much room is left | [What grows](/data/what-grows) |
| Know what is in the database, and the rules that guard it | [The database](/database/overview) |
| Change the app itself | [Architecture](/build/architecture) |

## How the documentation is laid out

```mermaid
flowchart TD
  A["Start here: the big picture"] --> B["Every page"]
  A --> C["Every Settings room"]
  B --> D["Who may do what"]
  C --> D
  B --> E["Emails and notifications"]
  B --> F["Data: kept, cleared, growing"]
  D --> G["Database"]
  E --> G
  F --> G
  G --> H["How it is built"]
```

The parts get more technical as you go down. The first half needs no knowledge of computers. The database and building parts are for a developer, though each opens with a plain explanation.

**Every page of the app has the same order here**, so you always know where to look:

1. What it is for.
2. Who can open it, and who can do what.
3. What is on the page, from top to bottom.
4. How it works, with flowcharts.
5. What it tells people.
6. What is kept, and for how long.
7. The settings that change it.
8. What happens when something goes wrong.
9. Where it lives in the code.

**A few habits of these pages**

- Words in **bold** are usually what the screen says, letter for letter.
- "Out of the box" means how the app starts, before the church changes anything.
- A name such as `rota.assign` is the short key of a right. It is the same word in the app's code and its database.
- Amounts, names and dates in examples are made up.
- The search box at the top looks through everything.

## Every page of the app

The order and headings are those of the menu. The church can rename and move entries in [Settings › Menu](/settings/menu), so yours may look different.

A few pages share one entry in the menu, with tabs at the top to go from one to the other: **Chat** holds Messages and Team Chat, and **People** holds Volunteers and DBS Checks. Songs is beside Set Lists, Giving Records beside Giving, and Reception beside Registrations.

| Heading in the menu | Pages |
|---|---|
| Above the headings | [Dashboard](/screens/dashboard), [Calendar](/screens/calendar), [Countdown](/screens/countdown) |
| Teams & Rota | [Availability](/screens/availability), [Team Rota](/screens/team-rota), [Checklists](/screens/checklists), [Teams](/screens/teams), [Inventory](/screens/inventory) |
| Services | [Set Lists](/screens/set-lists), [Songs](/screens/songs), [Stage Layout](/screens/stage-layout), [Issues](/screens/issues), [Debriefs](/screens/debriefs) |
| Communications | [Church Updates](/screens/church-updates), [Messages](/screens/messages), [Team Chat](/screens/team-chat), [Polls](/screens/polls), [Church Feedback](/screens/church-feedback), [Feedback](/screens/feedback) |
| Pastoral Care | [Prayer Requests](/screens/prayer-requests), [Call Requests](/screens/call-requests), [Pastor's Diary](/screens/pastors-diary) |
| Giving & Finance | [Giving](/screens/giving), [Giving Records](/screens/giving-records), [Expense Claims](/screens/expense-claims), [Purchase Requests](/screens/purchase-requests), [Church Card Tracker](/screens/church-card) |
| Attendance | [Arrivals](/screens/arrivals), [Clock In](/screens/clock-in), [Newcomers](/screens/newcomers) |
| People & Guests | [Volunteers](/screens/volunteers), [DBS Checks](/screens/dbs-checks), [Families](/screens/families), [Guest Pastors](/screens/guest-pastors), [Registrations](/screens/registrations), [Reception](/screens/reception), [Staff Rota](/screens/staff-rota) |

Some pages are reached from another page and not from the menu:

| From | Pages |
|---|---|
| Calendar | [Service Planner](/screens/service-planner), [Running order](/screens/running-order), [Service templates](/screens/service-templates) |
| Teams | [A team's page](/screens/team-page) |
| Inventory | [A team's inventory](/screens/inventory-team), [Scanning an item](/screens/inventory-scan) |
| Volunteers | [A person's page](/screens/person) |
| Guest Pastors | [A guest pastor](/screens/guest-pastor) |
| Registrations | [One event](/screens/registration-event), [Making or changing an event](/screens/registration-editor) |
| Nowhere: it opens only from its own address | [Team preparation](/screens/team-preparation) |

Things that are on every page:

- [The frame round every page](/screens/app-frame): the menu, the top bar and the account menu
- [Search](/screens/search)
- [The notifications bell](/screens/notifications-bell)
- [The tour and what is new](/screens/tour-and-news)
- [The assistant](/screens/assistant)

Pages for getting in:

- [Sign in](/screens/sign-in), [Sign up](/screens/sign-up), [Reset password](/screens/reset-password), [Second step](/screens/second-step)
- [Joining form](/screens/joining-form)
- [Closed, blocked and updating](/screens/closed-blocked-updating)

Pages that need no account:

- [Registration form](/screens/register-form) and [Ticket](/screens/ticket)
- [Guest form](/screens/guest-form)
- [Claim status](/screens/claim-status)
- [Privacy page](/screens/privacy-page)

## Every Settings room

The rooms are listed in the [Settings hall](/settings/hall). The order and headings here are the same as there. Each person sees only the rooms they may open.

| Heading in Settings | Rooms |
|---|---|
| You | [Profile](/settings/profile), [Appearance](/settings/appearance), [Notifications](/settings/notifications), [Your account](/settings/your-account) |
| Access | [Access & Privileges](/settings/access-and-privileges), [Overwatch](/settings/overwatch) |
| Church | [General](/settings/general), [Menu](/settings/menu) |
| Pages | [Page by Page](/settings/page-by-page), [Team Rota](/settings/team-rota), [Giving](/settings/giving), [Stage Layout](/settings/stage-layout), [Clock In](/settings/clock-in), [Reception](/settings/reception), [Prayer](/settings/prayer), [Call Requests](/settings/call-requests) |
| Tools | [Send an Alert](/settings/send-an-alert), [App Notices](/settings/app-notices), [Onboarding](/settings/onboarding) |
| The app itself | [App Look](/settings/app-look), [App Logo](/settings/app-logo), [Video Tutorial](/settings/video-tutorial), [Documentation](/settings/documentation) (the way in to these pages, for the Owner), [Feedback](/settings/feedback), [App Health](/settings/app-health), [Erase Data](/settings/erase-data) |

## Who may do what

- [How rights work](/access/how-rights-work): how the app turns a right into a yes or a no
- [The grid](/access/the-grid): every right, and what each kind of person has
- [Page access](/access/page-access): who opens which page
- [Previews](/access/previews): seeing the app as somebody else would

## Emails and notifications

- [Emails](/messages/emails): every email the app sends
- [Notifications](/messages/notifications): every line that can appear in the bell
- [Phone push](/messages/phone-push): how a notification reaches a phone

## Data

- [How long things are kept](/data/how-long-things-are-kept)
- [What grows](/data/what-grows): what takes up space over the years
- [Files](/data/files): pictures, receipts and documents
- [Privacy](/data/privacy)
- [Recently deleted](/data/recently-deleted): what can be put back
- [Exports](/data/exports): what can be taken out as a file, and emailing one

## Database

Start with the [overview](/database/overview). Then:

- [Timed jobs](/database/timed-jobs), [Live updates](/database/live-updates), [File rules](/database/file-rules), [The settings table](/database/settings-table), [Values](/database/values)
- The tables, area by area: [Dashboard](/database/dashboard), [Calendar](/database/calendar), [Services](/database/services), [Songs](/database/songs), [Stage](/database/stage), [Rota](/database/rota), [Availability](/database/availability), [Checklists](/database/checklists), [Clock in](/database/clockin), [Teams](/database/teams), [Talk](/database/talk), [People](/database/people), [Families](/database/families), [Registrations](/database/registrations), [Claims](/database/claims), [Purchases](/database/purchases), [Staff and guests](/database/staff-guests), [Giving](/database/giving), [Pastoral](/database/pastoral), [Inventory](/database/inventory), [Permissions](/database/permissions), [Notifications](/database/notifications), [Platform](/database/platform)

## How it is built

- [Architecture](/build/architecture): the parts and how they talk to each other
- [Frontend](/build/frontend), [Server functions](/build/server-functions), [Web functions](/build/web-functions), [The assistant](/build/assistant)
- [Offline and install](/build/offline-and-install), [Design](/build/design)
- [Deploying](/build/deploying), [Testing](/build/testing), [Monitoring](/build/monitoring), [Security](/build/security)

## Where it lives in the code

- `AGENTS.md`: the house rules for anybody changing the app
- `frontend/src/lib/navItems.ts`: the menu this map follows
- `frontend/src/App.tsx`: every address in the app
- `documentation/`: this documentation
