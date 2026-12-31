---
title: Personal details and privacy
description: Every kind of personal detail the app holds, who can see it, how long it stays, and how somebody gets a copy or has it removed.
sidebar:
  order: 4
---

This page lists the personal details the app holds, one kind at a time. For each it says where the detail is, who can read it, why the church has it and when it goes. Further down are what is kept on a person's own phone, what is sent to other companies, and how somebody gets a copy or leaves.

The app also has a page of its own for the people it is about. It is called **What the app keeps about you**, it is at `/privacy`, and it can be read without signing in. See [The privacy page](/screens/privacy-page).

## How details are protected

- **The database decides, not the screen.** Every table has row rules. A row rule is a condition the database checks before it hands over a line, whichever screen or program asked. See [How rights work](/access/how-rights-work).
- **Some details cannot be read from the table at all.** Email address, phone number, date of birth, marital status and emergency contact are closed to everybody. They come only through small functions in the database that first ask who is calling.
- **A blocked account reads nothing.** Neither the tables nor the files answer it.
- **An account that has been removed is turned away** at its next request.
- **Everything travels encrypted** between the phone and the app.
- **A password is never kept in a readable form.** The sign-in service keeps a scrambled version that cannot be turned back.

"Owner" in the tables below always means the one account that owns the app. The Owner can read everything the app shows, with the exceptions written beside each kind. Where a table names other people, it is how a new church starts. A right with a key can be given to others, or taken from them, in [Access & Privileges](/settings/access-and-privileges).

## What everybody signed in can see

A rota only works if people can see who is on it, so a few things are open to everybody with an account.

| Detail | Where it shows |
|---|---|
| First and last name | Everywhere a person is named |
| Whether they are using the app at this moment | A green or grey sign beside the name |
| Birthday, day and month only | Celebrations on the [Dashboard](/screens/dashboard) |
| Wedding anniversary, with its year | The same |
| The names on the guest list, with a title and a short note | Service pages and rotas |

The year of birth is not in the birthday, but the year of a wedding is in the anniversary. Only the person, and whoever holds the right `people.ages` (Admin out of the box), gets the year of birth.

The online sign is not written down. The app knows who is connected while they are connected, and forgets it when they leave. The app keeps no "last seen". The sign-in service does record the last time an account signed in; whoever holds `people.contacts` can see that date in the [volunteers export](/data/exports).

## Every kind of personal detail

### Who somebody is and how to reach them

| Detail | Who can read it | Why it is held | When it goes |
|---|---|---|---|
| Name | Everybody signed in | To say who is serving | With the account |
| Email address | The person, the Owner, whoever holds `people.contacts` (Admin) | To sign in, and to send what must be emailed | With the account |
| Phone number | The same | So the church can ring them | With the account |
| Date of birth, with the year | The person, the Owner, whoever holds `people.ages` (Admin) | Birthdays, and knowing who is under 18 | With the account |
| That somebody is under 18, without the date | Whoever holds `people.minors` (Admin, Team Head, Assisting Head) | So a team knows it has a young person on it | It is worked out each time, not stored |
| Marital status | The person, the Owner, whoever holds `people.contacts`, in the export only | It decides whether the form asks for an anniversary | With the account |
| Emergency contact: name, phone and how they are related | The person, the Owner, whoever holds `people.contacts` | Somebody to ring if something happens on the day | With the account |
| Photo | Everybody signed in, on the person's page | There is a place for one, but no page in the app offers to add it, so most people have none | With the account |

They are kept in the table `profiles`. The person fills them in on the [joining form](/screens/joining-form) and changes them in [About you](/settings/profile). The email address is the one they sign in with, so it changes with the account and cannot be typed over on a profile.

#### Phone and email in particular

- They never appear in a list of names. A page that needs them asks for them separately, and gets nothing back if the reader has no right to them.
- A Team Head does not see their team's email addresses or phone numbers out of the box. The church can give them `people.contacts`.
- A person who asks for a call from the Pastor types the number to ring on the request itself. That number is read with the request, by the people listed under [Prayer, calls and the diary](#prayer-calls-and-the-diary).
- The number somebody gives for an emergency belongs to another person. It is kept only on the profile of whoever typed it, and goes with it.

### Family and children

| Detail | Who can read it | When it goes |
|---|---|---|
| Who is in a family, by name | The family itself. The Owner, and whoever holds `people.family` (Admin, Pastor) or `people.contacts` (Admin) | When the link is taken away, or when nobody in the family has an account any more |
| Home address and postcode | The family's own members, the Owner, whoever holds `people.contacts` | With the family |
| Somebody written into a family without an account, most often a child: name, date of birth, gender, school and school year | The same as the address, and whoever holds `people.family` (Admin, Pastor), on the person's own page | When a parent or the church removes the child, or with the family |

They are in `households` and `household_members`. The [Families](/screens/families) page shows names and how people are related, and leaves out addresses, dates of birth and schools.

Somebody can ask for another adult to be added to their family. Nothing is linked until the other person says yes, unless the church makes the link itself.

### DBS and visa

A DBS check is a check of a person's criminal record, made in the United Kingdom for people who work with children or adults at risk. A visa is permission to live in the country, which matters for people who are paid or who serve in some roles.

| Detail | Where |
|---|---|
| Whether they have a DBS check | `profile_sensitive` |
| Kind of check, certificate number, surname on it, date issued, workforce, Update Service and share code | `dbs_details` |
| The words they agreed to, and when | `dbs_details` and `dbs_log` |
| Who checked it, when, and what they looked at | `dbs_details` and `dbs_log` |
| Visa type, whether it ends, the date it ends, and a short note of their own | `profile_sensitive` |

- **Who can read it.** The person, the Owner, and whoever holds `people.compliance`. Out of the box that is Admin and Pastor.
- **Permission is asked first.** The person ticks that the church may keep the details, and the wording they ticked is kept with the date.
- **No picture of the certificate is kept.** The details are typed. The person checking says whether they saw the certificate, saw proof of identity, or looked it up online.
- **When it goes.** With the account. If the person changes their answer to say they have no DBS check, the certificate details are deleted at once. The log keeps its dated lines: that permission was given, who checked them and what they looked at, and that they were removed.

See [DBS checks](/screens/dbs-checks).

### Teams, rota and availability

| Detail | Who can read it | When it goes |
|---|---|---|
| Which teams somebody is on | The person, the people on that team, Admin, Overwatch and the Owner, and whoever may open [Volunteers](/screens/volunteers) | With the account, or when they leave the team |
| What they are doing at each service | Anybody on a team, and whoever may open the [Team Rota](/screens/team-rota) | With the service, 14 days after its day |
| Whether they can serve, and the note they add | The person. On [Availability](/screens/availability), the Team Head, Assisting Heads, Admin, Overwatch and the Owner see each name, and the rest of the team sees the counts | With the service |
| Notes written to them about their part in a service | The person and whoever plans that service | With the service |
| Jobs ticked on a checklist, with the name and time | The team, the people who sign it off, Admin, Overwatch and the Owner | With the service |

### Clocking in and "on my way"

| Detail | Who can read it | When it goes |
|---|---|---|
| Time of clocking in | The person, the Owner, whoever holds `clockin.view` (Admin), and Overwatch | After 28 days |
| The place the phone was at that moment, how sure the phone was, and how far from the church | The same | After 28 days |
| The street address of that place | The same | After 28 days |
| That somebody has arrived, without the place | Their own team that day, and whoever opens [Arrivals](/screens/arrivals) | It is worked out from the clock-in |
| "On my way", with a time, or "can't make it" | The same as the line above | Overnight |
| Whether the phone allows the app to know the place | The person, and whoever holds `people.onboard` (Admin) | With the account |

The place is read once, when **Clock in** is pressed. The app never follows anybody and never reads the place in the background. If somebody asks the app to work out when they will arrive, the place is used on the phone to do the sum. Only the time is sent and kept.

See [Clock in](/screens/clock-in).

### What people write

| What | Who can read it | When it goes |
|---|---|---|
| Posts on the message board | Everybody who may open [Messages](/screens/messages). A post carries a team's name, but it is not kept to that team | At the weekly clear, on Tuesday |
| Team chat | That team, Admin, Overwatch and the Owner (`msg.chat`) | After 30 days |
| Poll answers | Set by whoever asks. The poll says **Named** or **Anonymous** before anybody votes. On an anonymous one the Owner still sees the names, and a setting can let Admins, or that team's leads as well, see them too. See [Polls](/screens/polls) | With the poll |
| Debrief notes | The people who may open [Debriefs](/screens/debriefs) | 14 days after the service |
| Issues | Anybody on a team, and Overwatch | 14 days after they are resolved |
| Feedback about the app | The person, the Owner, whoever holds `feedback.manage` (Admin) | 14 days after it is settled |
| [Church Feedback](/screens/church-feedback), about the church | The person, the Owner, whoever holds `voice.manage` (Admin). Somebody who sent it as anonymous is named only to themselves and the Owner. Everybody else who reads it sees **Anonymous** | When they take it back while it is new, or the Owner deletes it, or with the account. No clock clears it |
| Birthday and anniversary wishes | Whoever is wished is told who sent it. Everybody else sees a number | Overnight |

Who sent an anonymous piece of church feedback is not a right, so nobody can be given it. The notification that one has come in never says who it is from, anonymous or not.

### Prayer, calls and the diary

Prayer is the most private thing in the app, so its rules are the tightest.

| Kind | Who can read it | Whose name shows |
|---|---|---|
| A prayer request shared with the church | Everybody who may open [Prayer Requests](/screens/prayer-requests) | The author's, unless they chose to stay unnamed. Whoever holds `prayer.pastoral` still sees it |
| A private prayer request | The author, and whoever holds `prayer.pastoral` (Admin, Pastor) | Those two only |
| A private request the Pastor has passed on | Also anybody the Pastor has asked to pray, or put on that prayer list, until it is answered or closed | Only if the Pastor chose to show it |
| An answered request with a story the author shared | Everybody who may open the page | Only if the author chose to show it |

- Who has prayed for a request is shown by name to its author and to whoever holds `prayer.pastoral`. Others see a number.
- The notification about a new private request says who it is from and does not carry its words. The ones sent later, about an update or an answered prayer, start with a short piece of the request, and go only to people who were already praying for it. See [Notifications](/messages/notifications).
- A closed request is deleted after 30 days. So is an answered one with its story, 30 days after it was answered.

A **call request** holds the person's name, the number to ring, what it is about and good times to ring. It is read by the person who asked, by whoever has been given that call, and by whoever holds `calls.take` or `calls.oversee` (Admin, Pastor). It is deleted 90 days after it is finished. See [Call Requests](/screens/call-requests).

The **Pastor's diary** is read by the person whose diary it is and by whoever holds `diary.others` (Admin). If the Owner keeps a diary, nobody else reads it. Somebody who asks for a meeting sees free times and their own request, not what else is in the diary. See [Pastor's Diary](/screens/pastors-diary).

### Money and bank details

The app takes no payments. Nobody types a card number into it.

| Detail | Who can read it | When it goes |
|---|---|---|
| An expense claim: who spent what, on what, with receipts | Whoever raised it, whoever is asked to approve it first while it waits for them, whoever did approve it, whoever holds `claims.handle` or `claims.decide` (Admin, Pastor), the Owner | It is kept as the church's record |
| The bank account on a claim: sort code and account number | Whoever raised it, whoever holds `claims.handle` or `claims.decide`, the Owner. **Not** the Team Head who gives the first approval | 30 days after the claim is paid or turned down. The account name and last four numbers stay |
| Proof that a claim was paid | The same as the bank account | With the claim |
| Bank account for a refund of an event ticket | Whoever holds the refund right for registrations (Admin) | As soon as the refund is marked as done |
| A purchase request, with names and receipts | Whoever asked or is responsible, that team, the people on its approval steps, and Overwatch | It is kept as the church's record |

The church chooses how much of the account goes into an email about a claim: nothing, the last four numbers, or all of it. It starts at the last four. That choice is for the emails to people who deal with claims. An email to the person who raised the claim has the name on the account and the last four numbers. An email to a guest who is owed the money has their own account name and sort code, and the last four numbers. The PDF that is downloaded in the app has the whole account while it is still held, for the person who raised the claim and the people who deal with claims. See [Expense Claims](/screens/expense-claims).

#### Giving

Giving itself happens at the bank or with the church's card company. The app holds only what the church records about it.

| Detail | Who can read it | When it goes |
|---|---|---|
| A giver's name, reference, house, postcode, address, email and phone | The giver, the Owner, whoever holds `giving.records` (Admin, Pastor) | It stays, even if the account goes |
| Each gift: amount, day, how it came, and the words on the bank line | The same | It stays |
| A Gift Aid declaration and its wording | The same | It stays |

Gift Aid is a United Kingdom scheme in which a church claims back tax on a gift. The tax office, HMRC, expects a charity to keep the records for six years, so removing an account does not remove them. See [Giving records](/screens/giving-records).

### Church staff

Names of paid staff, job title, weekly hours, planned and worked shifts, holidays and sick days are in `church_staff` and `staff_shifts`. They are read by the Owner and whoever holds `staff.manage`. Out of the box that is a Pastor, and not an Admin. They are the church's working record and have no end date. See [Staff rota](/screens/staff-rota).

### The church card

Who has the church's bank card, and everybody who has had it and when, are in `church_cards` and `church_card_events`. The Owner and whoever holds `card.manage` (a Pastor out of the box) read all of it. Somebody on the card list reads only who has it now. Only the last four digits of a card are kept. What somebody wrote that the card was for is kept with it. It is the church's financial record: it is kept for ever unless the Owner chooses a time, and a name stays when the account goes. See [Church Card Tracker](/screens/church-card).

### Newcomers

Somebody new to the church gives their name, phone number and, if they choose, a second number, their email, where they come from, how they heard of the church, whether they belong to another church, whether it is their first visit and which service they come to, their age group, whether they came with children, whether and how the church may contact them, and a prayer request. Only the name and the first phone number have to be given. It is kept in `newcomers`. They have no account and cannot read it back.

- **Who reads it.** The Owner, and whoever holds `newcomers.view` or `newcomers.manage`: an Admin out of the box. A prayer request is read by the same people and nobody else. Somebody given only one day at a time (`newcomers.day`: a Pastor out of the box) reads what each person gave on that day, without the prayer request. Somebody who only registers newcomers (`newcomers.register`) reads none of it.
- **Photographs and videos.** The form asks whether the church may take and use pictures of them. The tick is optional. The answer is kept with the exact wording they were shown and when, and nobody else can change it. Somebody typed in or brought in from a file shows **Not recorded**.
- **The form reads nothing.** It is sent its own wording and no more, whoever opens it. A phone that is passed round is not offered what the last person typed.
- **How long.** Until whoever keeps the list removes them. Nothing clears it by itself. To take somebody off, press **Remove** on the [Newcomers list](/screens/newcomers#newcomers-list), then delete them for good from Recently deleted.
- **Exports.** The list can be exported by whoever can read it. See [Exports](/data/exports#newcomers).

### People without an account

| Who | What is held | Who can read it | When it goes |
|---|---|---|---|
| Somebody who registers for an event | Name, email, phone if given, the names on the tickets, notes, what was paid, and a picture of a receipt if sent | Whoever may work with registrations (Admin, Pastor), and people on [Reception](/screens/reception) for the events they are given | The names and contact details are taken off 90 days after the event. The numbers stay |
| Somebody who writes to the organisers | Name, email and message | Whoever holds an office right for registrations (Admin, Pastor) | 90 days after the event |
| A guest pastor | Name, contact details, home church, travel, stay, food and access needs, signature, a photo, files, money paid and the church's notes | Whoever holds `guests.pastors` (Admin, Pastor) | It is kept until somebody deletes it |
| A guest who is owed money on a claim | Name, email and bank account | The same as an expense claim | The same as an expense claim |
| Somebody invited who has not joined | Email address and the team they were asked to | Whoever may invite to that team | When it is cleared, or with the account |

The person themselves sees their own ticket, form or claim through the private link they were given. Each link has a long random code in it. Whoever has the link can open that one page, so it should not be passed on.

### What the app records by itself

| Record | What is in it | Who can read it | When it goes |
|---|---|---|---|
| Notifications | What the bell told somebody | That person only | Read ones go once there are 10 newer. Unread ones wait, up to 50 |
| Devices | An address for each phone or computer that allows notifications, given by the maker of its browser | Only the app itself uses it | When the device is turned off, stops answering, or the account goes |
| Errors | What went wrong, the page, the kind of device, and whose account it was if they were signed in | Whoever holds `settings.health` (Admin) | After 30 days |
| Emails sent to staff about money | The address, and what the email said | Only the app itself uses it | After 30 days, when the next one is sent |
| Changes to who may do what | Who changed which right, and for whom | Whoever holds `app.permissions` (Admin) | It is kept |
| Blocks | That an account is blocked, by whom and why | Whoever holds `people.block` (Admin) | When the block is lifted, or with the account |

The page address in an error record has its private part cut off first, so the code of a ticket or a form does not end up there. What somebody was typing is not sent.

## Who reads what, at a glance

"Own" means their own details only. This is how a new church starts.

| Detail | Owner | Admin | Overwatch | Pastor | Team Head and Assisting Head | Team Coordinator | Team Member | Church Member | Signed out |
|---|---|---|---|---|---|---|---|---|---|
| Names | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | No |
| Who is on a team | Yes | Yes | Yes | Own teams | Own teams | Own teams | Own teams | No | No |
| Phone, email, emergency contact, address | Yes | Yes | Own | Own | Own | Own | Own | Own | No |
| Year of birth | Yes | Yes | Own | Own | Own | Own | Own | Own | No |
| Who is under 18 | Yes | Yes | No | No | Yes | No | No | No | No |
| Families, names only | Yes | Yes | Own | Yes | Own | Own | Own | Own | No |
| DBS and visa | Yes | Yes | Own | Yes | Own | Own | Own | Own | No |
| Clock-in times and places | Yes | Yes | Yes | Own | Own | Own | Own | Own | No |
| Private prayer requests | Yes | Yes | Own | Yes | Own | Own | Own | Own | No |
| Bank details on a claim | Yes | Yes | Own | Yes | Own | Own | Own | Own | No |
| Giving records | Yes | Yes | Own | Yes | Own | Own | Own | Own | No |
| Staff hours | Yes | No | No | Yes | No | No | No | No | No |

A Pastor, Team Head or anybody else who is also an Admin has both. The full list of rights is in [The grid](/access/the-grid).

## What is kept on the phone itself

The app keeps a little on each phone or computer so that it opens quickly and remembers choices. None of it is a list of other people's details.

### Kept until it is cleared or replaced

| What | Why |
|---|---|
| The sign-in | So the person does not type a password each time |
| When the app was last used | After 30 days without use the app signs that device out |
| Wrong passwords: the email typed and when | After five wrong tries in 15 minutes the form waits 1 minute, then 5, then 15. It is forgotten on a good sign-in |
| Recent searches | To offer them again |
| Colours, season, look, and light or dark | So the page opens in the right colours at once |
| How big the page is drawn, and how lists are shown | The person's choice on that device |
| Notices that were closed | So they are not shown again |
| The app's name and icon as they were when it was put on the home screen | So the app can say when they have changed |
| Which way it last reached the database | Some networks block the direct way, and then it goes through Vercel |

### Kept until the tab is closed

| What | Why |
|---|---|
| Which role is being previewed | [Preview as](/access/previews) lasts for that tab |
| That a reminder was put off, or that an account was just closed | So it is not asked twice, or so the sign-in page can say what happened |
| The numbers of saves that got no answer | So the same thing is not saved twice |
| Which giving link was pressed, and when | For an hour, so that Giving can ask whether the gift was made |

### Kept so the app opens without a connection

A small helper in the browser, called a service worker, keeps the app's own pages, pictures and fonts (the shapes of the letters). It does **not** keep anything read from the database. So a person who is offline sees the app's frame, and not other people's details from an earlier visit. See [Offline and installing](/build/offline-and-install).

Signing out takes the sign-in off the device. Taking the app off the phone, or clearing the browser's data for the site, removes the rest.

## What goes to other companies

The app is built on services run by others. Each gets only what its job needs.

```mermaid
flowchart TD
  P["A person's phone or computer"] --> V["Vercel: the pages"]
  P --> S["Supabase: database, sign-in and files"]
  P --> O["Open-Meteo: weather"]
  P --> M["OpenStreetMap: maps and addresses"]
  P --> H["Have I Been Pwned: password check"]
  S --> R["Resend: email"]
  S --> N["The phone maker's push service"]
  S --> M
```

| Company | What it is for | What it gets | What it does not get |
|---|---|---|---|
| **Supabase** | The database, the sign-in, the files and the server functions | Everything the app holds. The privacy page says it is held in Ireland, in the European Union | Nothing is held back, since this is where it lives |
| **Vercel** | Sends the app's pages to the browser. It can also carry requests to the database when a network blocks the direct way | The visitor's internet address, as any website does, and requests passing through. When somebody makes an account, the part of their email address after the at sign, to see whether it can get mail | It is given no copy of the database |
| **Resend** | Sends email about tickets, claims, purchases and guest visits, an [export somebody chose to email](/data/exports#emailing-a-file), and the sign-in emails such as an invitation or a new password | The address, the words of the email and any receipts or exported file attached | Nothing for people who are not being emailed |
| **Push services** of Google, Apple, Mozilla and Microsoft | Carry a notification to a phone that has the app shut | The device's address and the message, which is scrambled so that only the device can read it | The person's name or email as a separate detail |
| **Open-Meteo** | The weather on the Dashboard | A place to about 10 kilometres: the phone's if the person allows it, otherwise the church's, once that is set | Who is asking. It is asked by the phone itself and sees its internet address |
| **OpenStreetMap** | Turns a clock-in's place into a street address, finds the address typed for an event or for the church, and draws maps | The exact place of a clock-in, or the address typed, or which piece of map is on screen | The name of the person who clocked in |
| **postcodes.io** | Finds the church's postcode on the [Clock In page](/screens/clock-in#where-the-church-is) | That postcode | Anybody's home postcode |
| **Have I Been Pwned** | Says whether a new password is in a known leak | The first five characters of a scrambled form of the password | The password, the email or the account |

Some links open another company's site only when somebody presses them: directions in Google Maps or Apple Maps, WhatsApp for a guest pastor's number, a video, and the church's own giving link. What happens there is between the person and that company.

### The assistant

The [assistant](/screens/assistant) is a chat panel that can answer questions and do small jobs. It is **switched off** unless the church sets it up, and the panel is not drawn at all while `VITE_AI_ASSISTANT_ENABLED` is not `true`.

Where it is switched on:

- What somebody types, the conversation so far, and what the assistant looked up to answer go to Anthropic, the company that runs the language model.
- The assistant looks things up as the person asking, so it can never read more than they can.
- Speech is turned into text on the church's own server. The recording is not sent to another company and is deleted straight after.
- Before it deletes something, it asks.

See [How the assistant works](/build/assistant).

### What is never done

The app has no advertising, and no visitor counting by another company. The privacy page says that none of the details are sold or used for advertising, and names the companies above that carry some of them.

## Getting a copy

Anybody with an account can take a copy without asking. It is in [Settings › Your account](/settings/your-account), on the card **A copy of what is kept about you**.

| Button | What it saves |
|---|---|
| **Download a copy** | `my-data-<date>.html`, a document to read and print. A heading for each kind of thing, names in place of codes, and empty lines left out |
| **As a data file** | `my-data-<date>.json`, the same details the way the database stores them, for another program to read |

What is in it: the account, with its email address and when it was made, confirmed and last signed in, and every record that belongs to the account and would be deleted with it. That is the profile, DBS and visa, family links, teams, rota, availability, clock-ins, messages, team chat, polls, prayer requests, call requests, feedback about the app and about the church, exports they emailed, notifications and so on. It also has their part of the church's own records: expense claims they raised or are owed, purchase requests, their giving record with its gifts and Gift Aid declarations, their place on the staff rota with its shifts, the address of their household and the family written in by hand. A person can always download it, whatever their role, and nobody can download somebody else's here.

What is not in it:

- the pictures and papers themselves, such as receipts. Their names are listed
- event registrations, which are made with an email address and not an account
- the visit of a guest pastor

Two smaller things that do go with the account are left out as well: the addresses the person's devices gave for notifications, and a few notes the app keeps for its own use.

Several of these can be had in the app another way. A claim can be saved as a PDF on [Expense Claims](/screens/expense-claims), and a giver can save a statement on [Giving](/screens/giving). For the rest, and for people with no account, the person asks the church. The privacy page shows who to ask, if the church has filled that in under [Settings › General](/settings/general).

## Putting a detail right

| Detail | Who changes it |
|---|---|
| Name, phone, date of birth, marital status, emergency contact | The person, in [About you](/settings/profile) |
| Family and children | The person, or whoever holds `people.family` (Admin, Pastor) |
| DBS and visa | The person. A check that was marked as verified is about the details as they were, so changed details need checking again |
| A clock-in's time | The Owner or an Admin. The change is written in the clock-in's history |
| Name or email on a registration | The person can correct an email that did not arrive, from their ticket. Otherwise the office |

## Having it all removed

```mermaid
flowchart TD
  A["Somebody wants their account removed"] --> B{"Who does it?"}
  B -- "They do" --> C["Settings, Your account, Remove your account"]
  C --> D["They type their own email address"]
  B -- "The church does" --> E["The person's page, by whoever may remove people"]
  D --> F{"Is it the Owner's account?"}
  E --> F
  F -- "Yes" --> G["Refused. The app must be handed on first"]
  F -- "No" --> H["The account and everything that is its own go at once"]
  H --> I["The church's own records stay, without the link to the account"]
```

- **By the person.** The card **Remove your account** asks for their own email address, and then **Remove my account** does it. It happens at once and cannot be put back. The app signs out and goes to the sign-in page. While another role is being previewed, the card explains why it cannot be used.
- **By the church.** Whoever holds `people.remove` (Admin) can remove somebody. An Admin's account can only be removed by the Owner or by that Admin. Nobody can remove their own account this way.
- **The Owner** has to hand the app to somebody else first.
- An account does not go to [Recently deleted](/data/recently-deleted).
- The invitation that let the person in is deleted with the account.

### What goes and what stays

| Goes at once | Stays |
|---|---|
| Name, contact details, date of birth, emergency contact | Expense claims, with the name written on them |
| DBS and visa details | Giving records and Gift Aid declarations |
| Their place in a family, on teams and on rotas | Purchase requests |
| Availability answers and clock-ins | Their line on the staff list |
| Messages, alerts, team chat, polls they asked, wishes | Issues, debrief lines, songs and templates, without a name |
| Prayer requests, call requests and, for a Pastor, the diary | Records of who dealt with a registration or an item, without a name |
| Notifications, devices and choices | |

[How long things are kept](/data/how-long-things-are-kept) has the full account, and what each table does.

### Somebody with no account

There is no button for them. They ask the church, and somebody with the right does it:

| Who | How |
|---|---|
| An event attendee | Cancelling keeps the record. The names are cleared 90 days after the event, or sooner if the event is deleted |
| A guest pastor | Whoever holds `guests.pastors` deletes them. It can be undone for 30 days, then it is gone for good, files included |
| A child written into a family | A parent, or whoever holds `people.family` |
| Somebody on the guest list | Whoever holds `svc.guests` |

### What cannot be called back

Copies that have left the app are out of its reach: emails already sent, receipts attached to them, an export that was emailed, a spreadsheet somebody saved, and a sheet somebody printed. [Exports](/data/exports) lists everything that can leave this way.

## Things that clear themselves

Most personal details go without anybody asking. The times above are the ones out of the box or the church's own setting. The church can change many of them, and [How long things are kept](/data/how-long-things-are-kept) says where. These are fixed and cannot be changed in the app:

- bank details on a claim: 30 days after it is paid or turned down
- finished call requests: 90 days
- error records: 30 days
- an account whose email was never confirmed: 7 days

## Where this is in the code

- `frontend/src/pages/PrivacyPage.tsx`
- `frontend/src/lib/privacyDetails.ts`
- `frontend/src/components/MyDataCard.tsx`
- `frontend/src/lib/myData.ts`
- `frontend/src/lib/myDataReadable.ts`
- `frontend/src/lib/online.ts`
- `frontend/src/lib/weather.ts`
- `frontend/src/lib/geocode.ts`
- `frontend/src/lib/breachedPassword.ts`
- `frontend/src/lib/signInTries.ts`
- `frontend/src/lib/clientErrors.ts`
- `frontend/public/sw.js`
- `supabase/functions/push-notify/index.ts`
- `supabase/functions/registration-email/index.ts`
- `supabase/functions/export-email/index.ts`
- `supabase/functions/clock-in-address/index.ts`
- `backend/app/agent.py`
- `backend/app/transcribe.py`
