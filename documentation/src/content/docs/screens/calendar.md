---
title: Calendar
description: The church's one diary, holding services, birthdays, anniversaries, church events and regular meetings.
sidebar:
  order: 2
---

The Calendar is the church's diary. It puts services, birthdays, wedding anniversaries, church events and regular meetings into one month and one list, and it is where a new event, a new regular meeting or a new service is started. Its address is `/events`. It is the second entry in the menu, called **Calendar**.

Three of the five kinds are not typed in here. Services come from the [Service Planner](/screens/service-planner), and birthdays and anniversaries come from what people wrote on their own [profile](/settings/profile). Only events and regular meetings are made, changed and removed on this page.

## Who can open it

The right that decides is `page.events`.

| Person | Out of the box | How |
| --- | --- | --- |
| Owner | Yes | Always, and it cannot be taken away |
| Admin | Yes | `page.events` is Yes in the Admin's cell |
| Overwatch | Yes | Through the list in Settings › Overwatch, where the Calendar is on unless it is switched off |
| Pastor | Yes | The Pastor's own cell is No, but everybody signed in also counts as a Church Member, whose cell is Yes |
| Team Head | Yes | `page.events` is Yes |
| Assisting Head | Yes | `page.events` is Yes |
| Team Coordinator | Yes | The Coordinator's cell is fixed at No, and they open it as a Team Member |
| Team Member | Yes | `page.events` is Yes |
| Church Member | Yes | `page.events` is Yes |
| Signed out | No | The page needs somebody signed in |

**The church can change it.** The page's level can be set to everybody, people on a team, people who lead, Admins, or the Owner only. One person or one team can also be given the page. It cannot be refused to one person by name. See [Page access](/access/page-access) and [Access & Privileges](/settings/access-and-privileges).

**The database holds to it for events.** Somebody the Calendar is closed to is sent no church events at all, on this page, on the Dashboard or in the search. Services, people's names, birthdays (the day and month) and anniversaries are used by many other pages, so those are not closed by closing this one. Somebody the Calendar is closed to but the Service Planner is open to still has the list of services, on a page of its own at `/service-planner`.

### Which events a person sees

Opening the page does not mean seeing every event. An event can be for the whole church or for one or more teams.

| Event is for | Who sees it |
| --- | --- |
| **Whole church** | Everybody who can open the Calendar |
| One or more teams | People on any of those teams, their Team Heads and Assisting Heads, whoever added it, the Owner, Admins, Overwatch, and anybody whose right to add events reaches everywhere |

The database decides this, so an event for a team never reaches anybody else's screen.

## Who can do what

Out of the box. **Own team** means the teams that person leads.

| Action | Right | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Look at the diary, search it, filter it | `page.events` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Open an event and read it | `page.events` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Add an event or regular meeting for the whole church | `svc.events` everywhere | Yes | Yes | No | No | No | No | No | No | No |
| Add an event or regular meeting for a team | `svc.events` | Yes | Yes | No | No | Own team | Own team | No | No | No |
| Edit or remove an event for the whole church | `svc.events` everywhere | Yes | Yes | No | No | No | No | No | No | No |
| Edit or remove an event for a team | `svc.events` | Yes | Yes | No | No | Own team | Own team | No | No | No |
| Open a service's running order from here | `page.service_planner` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Start a new service | `svc.manage` | Yes | Yes | No | No | No | No | No | No | No |
| Make a new service repeat (`svc.manage` is needed as well, to open the form) | `svc.repeat` | Yes | Yes | No | No | No | No | No | No | No |
| Open **Manage templates** from the new service form | `svc.templates` | Yes | Yes | No | No | No | No | No | No | No |
| See the year of somebody else's birth ("Turns 40") | `people.ages` | Yes | Yes | No | No | No | No | No | No | No |

Things to know about `svc.events`:

- A Team Head's, Assisting Head's or Team Member's cell can be No, their own team, or everywhere. Every other cell is No or everywhere.
- To change or remove an event that is for **several teams**, a person must hold the right for **every one** of them. A Team Head of one of two teams can read the event but not change it.
- An event for the whole church can only be changed by somebody whose right reaches everywhere.
- Having added an event gives nobody a lasting right to change it. The right does.

The database checks every add, change and removal against the same rule. See [The grid](/access/the-grid).

## What is on the page

### The header

| What you see | What it does | Who sees it, and when |
| --- | --- | --- |
| **Calendar** | The page's title | Everybody |
| **Birthdays, anniversaries, services and everything else the church has a date for — in one diary.** | Says what the page is | Everybody |
| **+ Add to calendar** | Opens the first step of adding: a service, an event or a regular meeting | Whoever may add events for at least one team, or may start a service |
| **+ New service** | Takes the place of the button above and opens the new service form | On the Services view, for whoever may start a service |
| A faint line with an alarm clock | Says how long church events are kept: **A church event is deleted 60 days after its last day. Birthdays, anniversaries and services come and go with their own records.** The number is the church's setting. When events are kept for ever it begins **Church events stay until they are deleted.** | Everybody, except on the Services view, which has its own line |

### The month

A card with the month drawn as a grid, Monday to Sunday.

| What you see | What it does | When or who |
| --- | --- | --- |
| The month's name and year | The month being shown | Always |
| `‹` (**Previous month**) and `›` (**Next month**) | Move one month | Always |
| **Today** | Goes back to the current month | Always |
| Weekday names, Sunday in blue | Column headings | Always |
| A number in a blue circle | Today | In the current month |
| Fainter numbers | The last days of the month before and the first of the month after, filling the first and last weeks | When a month does not start on a Monday or end on a Sunday |
| Coloured dots under a number | Something is on. There is **one dot for each kind**, not one for each thing. Pointing at a dot says the kind's name | Days that have something |
| The square itself | A button, **Add to the calendar on …**. Opens the adding step with that day already chosen | Only for people who may add something. For everybody else the squares are plain |

The month always starts on the current one when the page is opened. It keeps its place when the filter is changed.

How far the dots reach:

- **Ahead:** one year from today, for every kind. An event further off is kept, and appears once it is within the year.
- **Back:** events and regular meetings only, for as long as they are kept (at most a year). Services, birthdays and anniversaries that have passed have no dot here.
- A birthday or an anniversary is drawn once, on its next date.

### The filter chips

Under the month, a row of chips chooses what is shown. The chips are also the key to the dots' colours.

| Chip | Dot | Shows |
| --- | --- | --- |
| **Everything** | None | All five kinds |
| **Services** | Blue | Services. For anybody who can open the Service Planner this changes the whole view: see [The Services view](#the-services-view) |
| **Birthdays** | Orange | Birthdays |
| **Anniversaries** | Indigo | Wedding anniversaries |
| **Events** | Green | One-off events |
| **Regular meetings** | Teal | Regular meetings |

The chosen chip is filled, and its dot turns white. The choice goes in the address (`/events?show=birthday`), so a filtered Calendar can be saved as a bookmark or sent to somebody. Changing the chip does not add a step to the browser's Back button. The filter changes the dots, **Coming up** and **Past events** together.

### The search box

It appears when there is more than one thing in the diary, and reads **Find something in the diary: a name, a place, a person**.

- It looks in the title, the line under it (the time, the place and the teams) and the name of whoever added it. It does not look in the notes; [the search over the whole app](/screens/search) does.
- Every word typed has to be found, in any order. Capitals and accents do not matter, and one slip in a word of four letters or more (two in a word of eight or more) is forgiven.
- It narrows the dots, **Coming up** and **Past events** at the same time. Results stay in date order, and all of them are shown at once.
- A line under it says **3 found**, or **Nothing matches “…”. Try fewer letters.** With a filter on, that line also names the kind: **Nothing among the birthdays matches “…”.**
- The × (**Clear the search**) empties it.

### Coming up

The list of what is ahead, one day after another. Each day has its date as a heading, or **Today**.

| What you see | What it does |
| --- | --- |
| The first screen of entries | About ten. A day is never cut in half: a day with twelve things on it shows all twelve |
| **Show more** | Adds about twenty more |
| **Show fewer** | Folds back to the first ten and scrolls up to the heading |
| **… more after …** | How many are left, and after which day |
| **That is everything coming up.** | Said after **Show more**, when nothing is left to show. A list that fits on its first screen has neither the buttons nor this line |

Changing the filter starts the list from its top again.

### Past events

A folded section at the foot of the list, with a chevron, a count of what is inside and words such as **The last 60 days, most recent first**. Pressing it opens it. It holds events and regular meetings only, newest first, and pages in the same way, ending in **That is every past event kept.**

It shows on **Everything**, **Events** and **Regular meetings**, and only when there is something in it. How far back it really goes depends on the two settings under [Settings that change this page](#settings-that-change-this-page): events that have been deleted are not in it. The words follow whichever of the two is shorter. An event that ran over several days is one row here, under its first day, and not one for each day. The exception is one [divided into days](#how-an-event-over-several-days-works), which has a row for each.

Past events can still be opened, edited and removed by the same people as before.

### A row in the list

| What you see | What it means | When |
| --- | --- | --- |
| The title | The event, service or person. A person's name has a small sign beside it: green when they are using the app now, a grey ring when they are not. There is no sign while the app cannot tell | Always |
| A chip: **Service**, **Birthday**, **Event** or **Regular** | The kind, in its colour | Always |
| **Wedding anniversary** with the couple's names under it | One row for a married couple | When the two are linked as a couple. See [Couples](#couples) |
| **Every week**, **Every 2 weeks**, **Every month** or **Every year** | It repeats | On things that repeat |
| **Day 3 of 5 · 18–22 Sep** | Which day of a longer event this is | On events over several days. In Past events it reads **5 days · 18–22 Sep** |
| A line with a coloured dot | The time, the place and the teams. The dot is the colour of the team, or of the first one when there are several | When any of them is filled in |
| **Turns 40**, or only **Birthday** | The age, for people allowed to see the year | Birthdays |
| **10 years**, or only **Anniversary** | How long they have been married | Anniversaries |
| The notes | What was written under **Anything else**, in full. Web addresses in it can be tapped | When there are notes |
| **Added by …** | Who put it in the diary | Events, when that person still has an account |
| One or more link buttons | Open the address in a new tab. They show the link's name, or **Open link** when it has none | Events with links |
| **Edit** and **Remove** | Change it or take it away | People who may change that event |

Tapping an event opens its [card](#the-event-card). Tapping a service opens its [running order](/screens/running-order), for people who can open the Service Planner. Birthdays and anniversaries cannot be tapped.

On an event over several days, the start time shows on the first day and **until …** on the last.

### Loading, empty and failed

| State | What is shown |
| --- | --- |
| Loading | Three grey bars where the month and the list will be |
| Nothing at all | **Nothing in the diary yet.** |
| Nothing of the chosen kind | **No birthdays coming up.** (or the kind chosen) |
| Could not load | A strip with the reason, **Try again** (**Trying…** while it asks) and a link to the **Dashboard** |

### The event card

Opened by tapping an event, or by **View event** on the [Dashboard](/screens/dashboard). It is for reading only.

| What you see | What it holds |
| --- | --- |
| A coloured mark and a chip | The first team's colour, when it has one, and **Event** or **Regular** |
| The title | The event's name |
| **When** | The date or range, how it repeats (**Repeats every week on Sunday**, and **with no end date** when it has none), how many days it runs, and its times (**from 7:00pm** when only the start is known) |
| **Where** | The place. A web address in it can be tapped |
| **Whose event** or **Teams** | **Whole church**, **All teams**, or the teams' names |
| **Anything else** | The notes, with their line breaks |
| **Added by** | The person's name |
| Link buttons | Each link by name, with ↗. The first is blue |
| **Edit** | Opens the form. Only for people who may change it |
| **Close** | Closes the card |

There is no × in the corner here. **Close**, the Escape key and a tap outside the card all close it.

### Adding: what are you adding?

The first step after **+ Add to calendar** or after tapping a day. It is headed **Add to the calendar**, asks **What are you adding?** and offers only what the person may add.

| Choice | Explained as | Who is offered it |
| --- | --- | --- |
| **Service** | **A service with a running order to plan.** For example a Sunday service or a youth service | Whoever may start a service |
| **Event** | **A one-off, on a date or over a few days.** For example a conference, a baptism, a workday | Whoever may add events |
| **Regular meeting** | **Happens every week or every month.** For example Bible study, choir practice, a prayer meeting | Whoever may add events |
| **Cancel** | Closes it | Everybody |

**Service** opens the [new service form](#the-new-service-form) with the tapped day filled in. The other two open the form below.

### The event form

The title is **Add an event**, **Add a regular meeting** or **Edit this event**. While adding, a link at the top, **Not an event?** or **Not a regular meeting?**, goes back to the first step and keeps what has been typed.

A line under the title says who will see it: **It appears in the diary of everybody it is for, with your name on it.** for an event, **Every one of them appears in the diary of everybody it is for, with your name on it.** for a regular meeting, and **Everybody it is for sees the change, wherever it appears in the diary.** when editing. An event ticked for certain teams is seen only by the people under [Which events a person sees](#which-events-a-person-sees).

| Field | Kind | Needed | Rules and limits |
| --- | --- | --- | --- |
| **What is it** | Text | Yes | Up to 120 characters |
| **Event or regular meeting** | Two buttons | Yes | Only when editing. Decides the chip, the colour and the filter it falls under. It does not change whether it repeats |
| **When** | Calendar | Yes, for an event | The first press is the start. A second press on a later day is the end. Pressing an earlier day starts again. **Just one day** and **Add an end date** switch between the two. After the first press it says **Press another day if it runs on, or leave it for a single day.** |
| **The first one is on** | Date | Yes, for a regular meeting | The date the meetings start from |
| **It happens more than once** | Tick box | No | Only when adding an event. Ticking it shows **Repeats** and **Until** |
| **How often** or **Repeats** | List | Yes, when it repeats | Every week, every 2 weeks, every month on the same weekday (the first, second, third, fourth or last), every month on the same date, or every year. Worded for the day chosen |
| **Until** with **No end date** | Tick box, and a date when it is not ticked | Yes, when it repeats | **No end date** is ticked to begin with for a regular meeting. While it is ticked the form says **It goes on until you stop it. The next six months are in the diary, and it keeps that far ahead.** With a date, the form says how many times it makes, **each its own in the diary**, up to 200 |
| **Start time (optional)** | Time | No | See [Choosing a time](#choosing-a-time) |
| **End time (optional)** | Time | No | On one day it must be after the start time. On an event over several days it is called **End time on the last day (optional)** |
| **Where (optional)** | Text | No | Up to 160 characters |
| **Links (optional)** | Up to ten pairs of a name and an address | No | The name up to 80 characters, the address up to 2,000. An address typed as `www.…` is given `https://`. **+ Add a link** adds a pair and **Remove this link** takes one away. A pair with no address is left out |
| **Who is it for** | Tick list | Depends | **Whole church**, **All teams**, then each team. **Whole church** and **All teams** are offered only to people whose right reaches everywhere. Others see their own teams, start with the first one ticked, and must keep at least one. A line under the list says who will see it: **Everybody sees it.**, or **Only people on the teams ticked see it, with their heads, whoever added it, the Owner, Admins, Overwatch and anybody who manages events for the whole church.** When somebody edits an event that is also for a team outside their own, that team stands in the list ticked and greyed, and cannot be taken off |
| **Anything else (optional)** | Longer text | No | Up to 1,000 characters |

The name, place and notes boxes take no more letters than their limit.

When **No end date** is not ticked, the form suggests an end: three months ahead for every week or every 2 weeks, one year for every month, and five years for every year.

If a range is chosen under **When** that is as long as the repeat itself (for example a month of days, repeating every week), the form reads it as how long the repeat goes on: **The dates under When are taken as how long it repeats for: each one is a single day.**

**What it says when something is missing.** The button can be pressed at any time. If something is wrong, a box headed **Not added yet:** or **Not saved yet:** lists every problem, and tapping a line goes to its field. Two of them are said straight away, beside the field: times that end before they start, and an address that is not one (**One of those isn’t a web address. It should start with https://**).

| Message | Meaning |
| --- | --- |
| **Say what it is.** | The name is empty |
| **Choose whether it is an event or a regular meeting.** | Neither is chosen |
| **Choose the day.** | No date |
| **It ends before it starts. Change one of the times.** | On one day, the end time is not after the start time |
| **One of the links isn’t a web address. It should start with https://** | A link's address cannot be used |
| **Tick at least one team it is for.** | No team is ticked, and the person may not add for the whole church |

The buttons are **Cancel** and **+ Add to calendar** (**Adding** while it works), or **Save changes** (**Saving**) when editing. When it is saved the form closes and the diary shows it. There is no separate message to say so.

:::caution
Closing the form with **Cancel**, the ×, Escape or a tap outside it throws away what was typed, without asking.
:::

### Editing something that repeats or runs over days

When the event is one of several, the form also has a **Change** list, asking which of them the change is for.

| The event | Choices | Begins on |
| --- | --- | --- |
| Runs over several days | **Only this day (…)**, **This day and the days after it**, **Every day of it** | **Every day of it**, or **Only this day (…)** once the event has been divided into days |
| Repeats | **Only this one**, **This one and every one after it** | **Only this one** |

- For a repeat that has an end, choosing **This one and every one after it** also offers **And keep it going, with no end date**.
- For a repeat with no end date, the form says: **It has no end date. Changing this one and every one after it also changes the ones still to be made.**
- Moving the date moves the later ones by the same number of days.
- For an event over several days, the dates and times in the form follow the choice: the whole range for **Every day of it**, and the one day for the other two.
- Earlier ones are never changed, except by **Every day of it**.

### Choosing a time

The time box opens a small sheet with a column of hours, a column of minutes in fives, and a box, **Or type it**, for any other minute. The box takes times as people write them, such as 9.29, 09:29, 929 or 9.29pm. If it cannot be read it says **Type a time like 09.29, 9:29 or 21.45**. **No time** empties the field, **Cancel** leaves it as it was, and **Done** keeps the choice.

### Removing

What is asked depends on the event.

| The event | Question | Choices |
| --- | --- | --- |
| A single event | **Remove … from the diary?** **It disappears from the calendar for everybody.** | **Cancel**, **Remove** |
| Runs over several days | **Remove …?** **It runs over several days. Take away just …, that day and the days after it, or all of it.** | **Only this day**, **This day and the days after it**, **All of it**, **Keep it** |
| Repeats | **Remove …?** **It repeats. Take away just …, or this one and every one after it. Earlier ones stay.** | **Only this one**, **This one and every one after it**, **Keep them** |

There is no undo. See [What is kept, and for how long](#what-is-kept-and-for-how-long).

### The Services view

Pressing **Services** shows the Service Planner's own list in the diary's place, for anybody who can open the Service Planner. The address `/service-planner` leads to this same view. For somebody the planner is closed to, the chip only filters the diary to services, and the rows cannot be opened.

| What you see | What it does | Who or when |
| --- | --- | --- |
| A line about how long services stay | **Finished services leave this list each Tuesday.** It goes on to say when a running order locks and when a service is deleted. All three come from settings | Everybody |
| The month, with each service's name on its day | Tapping a name opens its running order. Blue is still to come, green is finished, grey has passed without being finished. On a phone the names are dots, which cannot be tapped: the lists underneath open a service | Services dated before today are shown to the Owner and Admins only |
| A day's square | **New service on …** opens the form for that day | Whoever may start a service |
| **Today’s services** | Services today | When there are any |
| **Next service** | The next day that has a service, however far away it is, up to a year | When there is one |
| **Upcoming services** | Folded, with a count. Services in the next 21 days | When there are more |
| **Finished services** | Folded, with a count, marked **Clears every Tuesday**. A line under it says **Each is deleted 14 days after its date, with everything about it**, and when the oldest there goes. The day and the number follow the settings | When there are any. The Owner and Admins see all that finished since the last clearing. Everybody else sees only today's |

Each row gives the service's name and its times, or **No running order yet**. Coming back from a service that is not in the list shows **The service you came from is not on this page: it is further ahead, or longer ago, than this page lists.**

The full account of planning a service is on the [Service Planner](/screens/service-planner) page.

### The new service form

It says: **Start from a template to get the usual running order pre-filled, or Blank to build it yourself.** Whoever may change templates also sees **Manage templates**, which opens [Service Templates](/screens/service-templates).

| Field | Kind | Needed | Rules |
| --- | --- | --- | --- |
| **Date** | Date | Yes | Left empty: **Choose the date.** |
| **Service type** | Text | Yes | Left empty: **Say which service it is, like English or Malayalam.** Two services of one name cannot be on the same date |
| **Template** | List | No | **Blank** or one of the church's templates. Choosing one also fills in the name |
| **Repeats** | List | No | Only for people with `svc.repeat`. **Doesn’t repeat**, every week, every two weeks, monthly on the same weekday, or monthly on the same date. Shows the first four dates, or **Pick the first date to see when it repeats.** while there is no date |

With a repeat chosen, the form explains: **Keeps the next eight weeks filled, until you stop it. Each one is its own service — change or delete one and the others stay as they are.**

Missing answers are listed under **Not created yet:**. The button is **Create service** or **Create repeating service** (**Creating** while it works), and it opens the new service. **Cancel**, the ×, Escape and a tap outside throw away what was typed without asking. Going to another page with a date or a name filled in does ask first: **This service hasn’t been created yet. Leaving now discards what you’ve entered.**

### Keyboard, phone, and what is remembered

- Every button, chip, day square and row can be reached with the Tab key.
- Escape closes the dialog on top, and only that one. A tap outside a dialog closes it too. Dialogs other than the event card and simple confirmations also have a × in the corner of the screen, so there is always a way out of a long form on a phone.
- The page behind a dialog does not scroll.
- Nothing can be dragged.
- Nothing is remembered between visits: not the month, the search, or how far a list was opened. Only the filter can be kept, because it is in the address.

## How it works

### Where each kind comes from

```mermaid
flowchart TD
  A["Service Planner"] --> D["The Calendar"]
  B["People's profiles"] --> D
  C["Events and regular meetings"] --> D
  E["Published registrations"] --> C
  D --> F["Month, Coming up and Past events"]
  C --> G["Dashboard, On today"]
```

- **Services** appear from today onwards, up to a year ahead.
- **Birthdays** come from each person's date of birth. Everybody sees the day and the month. The year is only sent to the person themselves and to people with `people.ages`, which is why most people see **Birthday** and not an age. See [Privacy](/data/privacy).
- **Anniversaries** come from the wedding date on a profile.
- **Registrations** put themselves in the diary. Publishing one that is set to be added puts each of its dates here for the whole church, with a **Register** button. Closing it, taking it back to a draft, cancelling it or deleting it takes them out again. Saving the registration while it is published writes its details over the diary's, so change them there and not here. See [the registration editor](/screens/registration-editor).

A day born or married on 29 February is kept on 28 February in other years.

### Couples

Two adults who both have accounts and are linked as a couple in [Families](/screens/families) share one anniversary row, when they gave the same date or only one of them gave one. If they gave different dates, or are not linked, each has their own row.

### Adding an event

```mermaid
flowchart TD
  A["Press Add to calendar, or a day"] --> B{"What is it?"}
  B -->|"Service"| C["New service form"]
  B -->|"Event"| D["One day, or several"]
  B -->|"Regular meeting"| E["First day and how often"]
  D --> F{"More than once?"}
  F -->|"No"| G["One entry"]
  F -->|"Yes"| H{"Has an end date?"}
  E --> H
  H -->|"Yes"| I["Every date made now, 200 at most"]
  H -->|"No"| J["About six months made now, and topped up each night"]
```

### How repeats work

- **With an end date**, every occurrence is made straight away as an entry of its own. That is why one can be changed or removed without touching the others.
- **With no end date**, the church's diary holds the next 183 days (about six months). Each night at 00:20 [UTC](/start/words#keeping-and-clearing) a timed job adds the next ones, so it never runs out. A date further ahead than that (a yearly one, for example) appears when it comes within the six months. See [Timed jobs](/database/timed-jobs).
- Removing **This one and every one after it** also stops a repeat with no end date, so no more are made.
- Removing **Only this one** leaves a gap. The nightly job does not put it back.
- Monthly on the 31st falls on the last day of shorter months. Monthly on a fifth weekday becomes the last such weekday of the month.

### How an event over several days works

It is one entry with a first and a last day, drawn on every day between. The first time somebody changes or removes only part of it, it is divided into one entry for each day, joined together, and the change is made to the days chosen. The start time stays with the first day and the end time with the last. **Coming up** goes on showing it as one event with **Day 3 of 5**. In **Past events** each day is then a row of its own.

### Keeping up to date

The page updates by itself. When somebody else adds, changes or removes an event, or a service or a person's details change, open Calendars fetch it again without a reload. See [Live updates](/database/live-updates).

Editing an event never changes the name under **Added by**. It stays with whoever put it in.

## What it tells people

**Adding, changing or removing an event sends nothing.** No notification, no phone push and no email. People find it by looking, in these places:

| Where | What it shows |
| --- | --- |
| [Dashboard](/screens/dashboard) | An event on today's date appears across the top as **On today**, with its time, place, teams, notes, links and **View event**. One with an end time leaves when that time has passed on its last day |
| [Search](/screens/search) | Finds events by title, place and what is written in their notes. By its title, a repeating event is one result, for its nearest date. Pressing a result opens the Calendar, not the event's card |
| [Pastor's Diary](/screens/pastors-diary) | Shows the church's services and events in the row for whole days, for people who can open it |

Starting a new **service** writes a line in the activity feed on the Dashboard, and fills the team rotas of anybody set as permanent in a role. See [Service Planner](/screens/service-planner) and [Team Rota](/screens/team-rota).

## What is kept, and for how long

| What | Where | How long |
| --- | --- | --- |
| Events and regular meetings | `church_events` | Deleted **60 days after their last day**, unless the church has changed it or set it to for ever. Done nightly at 03:00 UTC |
| The rule behind a repeat with no end date | `church_event_series` | Not deleted by any timed job. It stops when somebody removes the rest of the repeat |
| Services | `services` | Deleted **14 days after their date**, with everything about them |
| Birthdays and anniversaries | On each person's profile | As long as the account |

The tables are described in [Calendar in the database](/database/calendar), and all the clocks together in [How long things are kept](/data/how-long-things-are-kept).

- **A removed event cannot be brought back.** It does not go to [Recently deleted](/data/recently-deleted). It has to be added again.
- **When a team is deleted**, an event that was only for that team goes with it. An event for several teams stays, without that team.
- **When somebody's account is removed**, the events they added stay, and **Added by** is no longer shown on them.
- The page has no export.

## Settings that change this page

| Setting | Where | What it does | Value |
| --- | --- | --- | --- |
| Who can open the Calendar (`page.events`) | [Access & Privileges](/settings/access-and-privileges) | Opens or closes the page | Everybody signed in |
| **Diary events** (`svc.events`) | [Access & Privileges](/settings/access-and-privileges) | Who may add, edit and remove events, and for which teams | Admins everywhere, Team Heads and Assisting Heads for their own team |
| The Calendar's switch for Overwatch | [Overwatch](/settings/overwatch) | Whether Overwatch opens the page | On |
| **The Calendar keeps past events for** | [Page by Page](/settings/page-by-page), under Calendar | How far back **Past events** goes. The dots in the month do not follow it. Deletes nothing. 1 to 730 days | 365 days |
| **Church events are kept for** | [Page by Page](/settings/page-by-page), under Calendar | When an event is really deleted, or for ever | 60 days after its last day |
| **Upcoming services shown for** | [Page by Page](/settings/page-by-page), under Service Planner | How far ahead **Upcoming services** lists. 1 to 120 days | 21 days |
| **Upcoming services start open** and **Finished services start open** | [Page by Page](/settings/page-by-page), under Services | Whether those two folds arrive open | Both off |
| **The message board clears every** | [Page by Page](/settings/page-by-page), under Messages | Also the day **Finished services** clears, at 00:00 UTC | Tuesday |
| **Services are kept for** | [Page by Page](/settings/page-by-page), under Services | When a service and everything about it is deleted. 7 to 365 days | 14 days |
| **Editing stays open for** | [Page by Page](/settings/page-by-page), under Services | When a finished service's running order locks | 60 minutes to begin with; the church has it at 720 minutes (12 hours) |
| See dates of birth (`people.ages`) | [Access & Privileges](/settings/access-and-privileges) | Who sees ages on birthdays | Admins |

Past events are limited by whichever of the first two dials is shorter. With events deleted after 60 days, drawing 365 days back shows 60.

The words, order and name of the menu entry are set in [Menu](/settings/menu).

## When something goes wrong

| What happened | What the person sees | What to do |
| --- | --- | --- |
| No connection when saving or removing | **Could not reach the server. Check your connection and try again.** | Press the button again. The form is still open with everything in it |
| The server took too long | **The server took too long to respond. Check your connection and try again.** | Press again. If the first try did land, a single new event sent again unchanged within ten minutes is recognised as the same one and is not added twice. One that repeats is not added twice either, while the form stays open: what the first try added is taken out first. If the form was closed, look in the diary before adding it again |
| Not allowed to add it, or to give it to that team | **You don't have permission to do that.** | The right was changed, or the event is for a team the person does not hold the right for |
| Somebody else removed the event, or the right was taken away, while it was being edited or removed | **Nothing was changed. The event may have been removed already, or is not yours to change.** | Close the form and look at the diary. Add the event again if it has gone |
| Another fault while adding | **Could not add that event.** | Try again |
| Another fault while changing | **Could not save that change.** | Try again |
| Another fault while removing | **Could not remove that event.** in the question about a repeat or a run, or as a message on the screen for a single event | Try again |
| Somebody else removed an event over several days, or divided it into days, while one of its days was being changed or removed | **That event has gone.** | Close the form. The diary shows how it is now |
| A second service of one name on one date | **A service of that name already exists on that date.** For a repeating service, **That already exists.** | Use another name or date |
| Another fault while creating a service | **Could not create service.** in the form | Try again |
| The diary will not load | The reason, with **Try again** | Try again, or go to the Dashboard |
| A link to an event that has gone, or is not for this person | The Calendar opens as usual, with no card | Nothing |

When something fails, Admins and the Owner are also shown the database's own technical words, under the plain ones or in place of a **Could not …** line, because they are the people who can put it right.

If two people edit one event at the same time, the last one to save wins.

## Where it lives in the code

- `frontend/src/pages/EventsPage.tsx`: the page, its forms, the card and the removing questions
- `frontend/src/pages/ServicePlannerIndexPage.tsx`: the Services view and the new service form
- `frontend/src/lib/churchDiary.ts`: turns services, people and events into one diary
- `frontend/src/lib/churchEvents.ts`: reads events, and picks today's for the Dashboard
- `frontend/src/lib/eventRepeat.ts`: the repeat rules and their dates
- `frontend/src/lib/dateRange.ts`: events over several days
- `frontend/src/lib/monthGrid.ts`: the month's squares
- `frontend/src/lib/celebrations.ts` and `frontend/src/lib/birthDates.ts`: birthdays, anniversaries and couples
- `frontend/src/lib/links.ts`: links and web addresses
- `frontend/src/lib/showMore.ts`: a screen at a time
- `frontend/src/lib/searchMatch.ts`: how the search box matches
- `frontend/src/lib/lifespan.ts`: the line about how long things are kept
- `frontend/src/lib/serviceRepeat.ts`: services that repeat
- `frontend/src/lib/settingsCatalog.ts`: the settings listed above
- `frontend/src/lib/liveTables.ts`: which changes refresh the page
- `frontend/src/components/TodayEvents.tsx`: **On today** on the Dashboard
- `frontend/src/pages/EventsPage.test.tsx` and `frontend/src/pages/ServicePlannerIndexPage.test.tsx`: the tests
- `supabase/migrations/0064_a_calendar_of_our_own_and_an_open_door.sql`: the first version of the events table
- `supabase/migrations/0235_a_repeating_event_with_no_end_date.sql`, `0237_an_event_can_belong_to_several_teams.sql` and `0263_a_run_of_days_can_be_changed_a_day_at_a_time.sql`: repeats, teams and days
- Database functions: `extend_event_series`, `event_run_split`, `may_for_every_team`, `can_open_page`, `registration_sync_diary`, `apply_retention`
