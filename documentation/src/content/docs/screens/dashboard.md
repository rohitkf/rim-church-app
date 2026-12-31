---
title: Dashboard
description: The first page after signing in, with what is waiting on you, when you are due, and how the next service stands.
sidebar:
  order: 1
---

The Dashboard is the front page. It opens after signing in, and it answers three questions: is anything waiting on me, when and where am I needed, and is the next service ready. Its address is `/`, and it is the first entry in the menu.

What a person sees depends on who they are. A Team Member sees their own call times and their own teams. An Admin sees every team. A Church Member sees the services, what is on today, the weather and birthdays, and a way to find a team.

## Who can open it

Everybody who is signed in. There is no right for it, so the church cannot close it to anybody.

| Person | Can open it | What is different for them |
|---|---|---|
| Owner | Yes | Everything. The Owner may also set a team's light before its call time |
| Admin | Yes | Every team, the day stepper at the top, and **Clear** on the activity feed |
| Overwatch | Yes | Every team's figures, to look at |
| Pastor | Yes | What their own teams give them. With no team, the same as a Church Member, plus reminders about calls |
| Team Head | Yes | The figures for the teams they lead or are on, and those teams' lights |
| Assisting Head | Yes | The same as a Team Head |
| Team Coordinator | Yes | The same as a Team Member, plus the light of the team they coordinate, at that service |
| Team Member | Yes | Their own call times, the clock in button, and the figures for their own teams |
| Church Member | Yes | Services, today's events, weather and celebrations. In place of the team figures, a tile saying they are not on a team yet |
| Signed out | No | They are sent to the sign-in page, and come back here afterwards |

When somebody opens an address that is closed to them, the app brings them to the Dashboard instead.

The database holds to this too, table by table. The activity feed, for example, is only sent to people on a team, Admins, the Owner and Overwatch, whatever the screen would draw.

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| See the services and their times | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | None needed |
| Step to another service day | Yes | Yes | No | No | No | No | No | No | No | Being an Admin |
| See the team figures | Yes | Yes | Yes | Own team | Own team | Own team | Own team | Own team | No | Being on a team |
| Turn a team's light green or back | Yes | Yes | No | No | Own team | Own team | Own team, that service | No | No | `day.ready` |
| Do it before the team's call time | Yes | No | No | No | No | No | No | No | No | The Owner only |
| Clear the activity feed | Yes | Yes | No | No | No | No | No | No | No | Being an Admin |
| Clock in, say **On my way** or **Can't make it** | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | No | Being on a team, on a day with a service |
| Answer a clock-in request | Yes | Yes | No | No | No | No | No | No | No | `clockin.approve`, or being on an approver team |
| Answer a family request | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | The person asked |
| Wish somebody a happy day | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | None needed |
| See how old somebody turns | Yes | Yes | No | No | No | No | No | No | No | `people.ages` |
| See the link that adds a service | Yes | Yes | No | No | No | No | No | No | No | `svc.manage` |
| Press **Find your team and ask to join** | No | No | No | No | No | No | No | No | No | Being on no team, with `team.request_join` and Teams open to them |

The rights are cells in [the grid](/access/the-grid), and the table shows them as they are out of the box. The church can change them. The last row is No for everybody out of the box: the button is only drawn for somebody who is on no team, and a Church Member is given neither `team.request_join` nor Teams until the church says so. Until then they read whom to speak to instead.

## What is on the page

### The top

| What you see | What it does | When it shows |
|---|---|---|
| A coloured dot with words | Says whether this phone is at church. See [the dot](#am-i-at-church) | Always |
| The day, and a count such as **2 services ahead** | How many of the services in view are not finished. For a day an Admin has stepped to, it says **2 services** | Always |
| **Good morning**, **Good afternoon** or **Good evening**, with your first name | A greeting. Morning until 12:00, afternoon until 18:00, then evening | Always |
| Coloured pills | Your roles. Each role is said once. **Team Head** and **Assisting Head** carry the team's name, two names, or a count such as **3 teams** | When you hold a role |
| **Team Member** or **Guest** | You are on a team with no role. **Guest** is somebody who is only a guest member of a team | When you hold no role and are on a team |
| **Everything for the day, in one place.** | A line in place of the pills | When you are on no team and hold no role |

Pill colours: solid for Admin and Overwatch, blue for Team Head and Assisting Head, green for Team Coordinator, indigo for Pastor.

#### The day stepper

Only the Owner and Admins have it.

| What you see | What it does |
|---|---|
| **‹ Previous** | Goes to the service day before. On a phone only the arrow shows |
| The date field, read out as **Service day** | Pick any day |
| **Next ›** | Goes to the service day after |
| **What's coming** | Back to the usual view. It shows once you have stepped away |

If there is no service day in that direction, the arrows move by a Sunday.

### Am I at church

The dot at the top reads the phone's position when the page opens, and again when you come back after two minutes away.

| Dot | Words |
|---|---|
| Green | **At church** |
| Red | **Not at church** |
| Grey | **Can't tell yet**, **Finding you…**, **Location blocked**, **Location unknown** or **Church location not set** |

Tap it for the detail: how far away the phone is, how exact the reading was, how near you have to be to clock in (100 metres out of the box), and **Checked** with the time. **Check again** reads the position again and says **Checking…** meanwhile. The database answers the question and keeps nothing.

### Waiting on you

A list of things only you can move on. It is not there when nothing is waiting. It starts open. Pressing its heading shuts it to one red bar that says how many things wait and what the first is, and pressing the bar opens it again. It stays shut on that device until it is opened. When things from more than one page wait, each page has its own heading with how many, such as **Expense Claims 2** and **Availability 1**, so approvals of different kinds are not mixed up. The headings are the names the church gives the pages in [Settings › Menu](/settings/menu). The page with the thing due soonest is first, the soonest is on top under each, and one due within 24 hours is orange. The list is read again every minute.

| Line | For whom | Button |
|---|---|---|
| **A question about your claim** | Whoever raised the claim | **Answer** |
| **Your claim needs something** | Whoever raised it: a receipt or a declaration is missing | Opens the claim |
| **A claim to approve** | The Heads who approve it first, then whoever gives the final decision | Opens the claim |
| **Somebody to stand in on a claim** | Whoever gives the final decision, when a Head has asked for somebody to take their place | **Choose** |
| **A claim to pay** | Whoever pays claims | Opens the claim |
| **A claim to close** | Whoever gives the final decision, for something bought on the church's card | Opens the claim |
| **A question about a purchase request** | Whoever was asked: the people who asked for the item, unless somebody else was chosen | **Answer** |
| **A purchase request sent back to you** | Whoever asked for it, for 30 days | Opens it |
| **A price to check**, **A purchase to approve**, **Something to buy** | Whoever has that step | Opens it |
| **The church card** | Whoever is being given the church card, or whose name it is in when somebody else says they have it. It says what the card is for | **Answer**, on the [Church Card Tracker](/screens/church-card) |
| **Bought. Does it go in the inventory?** | Whoever looks after that team's inventory | **Open**, **Remind me later**, **Dismiss** |
| **A poll for you** | Whoever a poll was sent to and has not answered it | **Answer** |
| **Can you serve?** | A core member of a serving team who has not answered for a service that is open for answers | **Give availability** |
| **Asked for a call** | Whoever takes call requests | Opens the request |
| **A call for you to make** | Whoever promised or was handed a call | Opens it |
| **A call report to read** | Whoever oversees call requests. The Owner only when nobody else does | **Read it** |
| **Once a year, on Giving** | Somebody whose Gift Aid declaration was made, or last checked, a year ago | **Check it** |
| **Gifts to confirm** | Whoever keeps Giving Records | Opens them |
| **You were mentioned** | Whoever was named in a message, or in a team's chat | Opens the message, and marks it read |
| **An answer to change after the deadline** | Whoever may decide a late change for that team (`avail.late_decide`) | Opens [Availability](/screens/availability) at the service |
| **Another team asks for somebody** | Whoever may let that team's people go (`rota.release_decide`) | Opens the [Team Rota](/screens/team-rota) at the service |
| **Somebody to let onto a team** | Whoever answers join requests for the team (`team.join`) | Opens [Teams](/screens/teams) |
| **A request to be clocked in** | Whoever approves clock-ins (`clockin.approve`) | **Approve** or decline, there and then |
| **A family request** | The person who was asked | Answered there and then |
| **Time asked for in the diary** | Whoever approves bookings in that diary | Opens the [Pastor's Diary](/screens/pastors-diary) |
| **A locked block to move**, **A template to approve** | Whoever decides them for the [stage layout](/screens/stage-layout) | Opens it |
| **You are offered ownership** | The person it was offered to | Opens [Volunteers](/screens/volunteers) |
| **A guest pastor to approve** | Whoever keeps [Guest Pastors](/screens/guest-pastors) | Opens it |
| **Payments to check**, **Refunds to pay** | Whoever deals with them for that event. One line for each event, however many wait | Opens the event's list |
| **DBS details to check** | Whoever checks them (`people.compliance`), except their own | Opens [DBS checks](/screens/dbs-checks) |

Nobody is shown their own request to decide, unless they are the Owner.

Three of these say more:

- **Remind me later** on a bought item says **You will be reminded in a week**. **Dismiss** puts it away for everybody and says "Dismissed for the whole team. The request can still put it in the inventory."
- A poll says when it closes, or **Open until you answer**.
- **Can you serve?** names the day and your teams, and says when answers close. It appears a set number of days before the service (seven out of the box), and not while today's services are still going on.

If a press is not saved, it says **That was not saved. Try again.**

#### Clock-in requests

These stand under **Waiting on you**, with their own buttons. If the list cannot be read, a line with a button to the page stands there instead. "Their phone could not clock them in. Approved, they are clocked in at the time they asked."

Each request shows who, when they say they arrived, when they asked, why the phone could not do it, their note, and the address and distance from church if the phone gave a position. While the address is being found it says **Looking up the address…**, and then **Address not found** if there is none. The Owner and Admins also see a small map. Nobody is shown their own request, except the Owner, who is told **This is your own request.** **Approve** clocks them in. **Decline…** opens a box, **Why (they will see this)**, of up to 500 characters, with **Decline** and **Back**.

#### Family requests

These stand under **Waiting on you** too. "Somebody has added you to their family. Nothing is shared until you confirm." Under that is a line such as "(name) says you are their spouse", with **Confirm** and **Not me**. **Not me** opens a line, **Why not?**, for a reason that can be left empty, and the button again sends the no. The app then says **Linked** and that your family is updated, or **Request declined**. If it fails it says **Could not answer that.**

### The tiles

Under the reminders is a row of small tiles, two across on a phone and four on a computer. Each has a picture, a title and one line. Tap a tile and it opens to its full width under the row. Close it with the picture at its corner or **Show less**.

A tile that needs you is tinted blue and opens by itself. Which tiles you opened is not remembered: every visit starts with them folded. A tile with nothing to say is not there at all.

| Tile | Shows | When it is there |
|---|---|---|
| **Your session** or **Your sessions** | The sessions of a service you are leading, standing in on or translating | You are on a session that is not over |
| **Your call time** or **Your call times** | When each of your teams wants you there | You have a call time on the next service day |
| **Who is here** | The clock in button, and who from your teams is here or on the way | On the day, from two hours before your first call time until the last service ends. It opens by itself while you are due and have said nothing, or can clock in and have not |
| **On today** | Events in the church's calendar today | There is an event not yet over |
| **Celebrations** | Birthdays and wedding anniversaries | There is one in the days ahead |
| Weather | Today and the days ahead | The forecast could be read |

#### Your sessions

For each service: the day, the service's name and how many sessions are yours. For each session:

| What you see | Meaning |
|---|---|
| **You are leading**, **You are standing in**, **You are translating** | Your part in it |
| The name, start time and length | From the running order |
| "with …" | Who else is on it, and whether they are standing in or translating |
| **What to do** | Words written for whoever takes the session. Under it, either "For whoever takes this session, from the service's template." or "Only you and whoever plans the service can see this." |
| **Note · for everyone on the running order** | The session's ordinary note |
| **Open the running order** | Goes to the service, if you may open the Service Planner |

A session leaves the tile when it is over or skipped, or when the service is finished. You do not have to be on a team: a name on a session is enough.

#### Your call times

One service day is shown: today if there is a service today, otherwise the next one within seven days. It has the day, the services, your teams' marks and the time. A team with no time of its own is called for 07:00. A clock counts down with **until your call**, and turns to **Due now**. **Every team** goes to the [Team Rota](/screens/team-rota), if you may open it.

#### Who is here

This tile does two jobs: your own arrival, and your team's. Its line says how many are in, such as **1 of 4 in so far**. It is read again every 30 seconds.

| What you see | What it does |
|---|---|
| **Clock in** | Reads your position and marks you as arrived. Before your call time it stands beside **On my way**. Once you say you are on your way it is small, and grows again five minutes before the time you gave, or at your call time if that is sooner |
| **On my way** | Asks **How long will you be?** and offers 5, 10, 15, 20, 30, 45 or 60 minutes |
| **Work it out from where I am** | Reads the phone once and suggests a time. "Where you are is used once to work it out, and is not kept." |
| **Your team will see: about 09:20.** | What the team will be told, before you send it |
| **Tell my team** | Sends it |
| **Can't make it** | Asks first, then tells the team |
| **Change** | Changes what you said. **Cancel** leaves it as it was |
| **Every team** | Goes to [Arrivals](/screens/arrivals), if you may open it |

When the app cannot work out a time it says why and lets you choose one: **The church has not saved where it is yet, so choose a time.**, **Location is blocked for this app, so choose a time.** or **Your phone could not say where it is, so choose a time.** If you are already there it says **You are at church already. Press Clock in.**

The question behind **Can't make it** is **Tell your team you can't make it?** with "Your team sees it beside your name, and its Head is told straight away. You can change it if you can come after all." The buttons are **Tell them** and **Not now**.

Afterwards the tile repeats it back: **You told your team: about 09:20.** or **You told your team you can't make it.** If you have said nothing it asks **Not there yet? Tell your team when you will be.**, and once your call time has gone, **Running late? Tell your team.**

Under that is each of your teams, with a line such as "called 07:00 · 2 of 5 here · 1 on the way" and a tag beside every name. Those on their way come first, then those with no word, those who cannot come, and those already here.

| Tag | Colour | Meaning |
|---|---|---|
| **Here** | Green | Clocked in, or has asked to be |
| **About 09:20** | Blue | Said they are coming, with how many minutes that is, or **any minute** |
| **On the way** | Blue | Said they are coming, with no time |
| **Said 09:20** | Orange | That time went more than two minutes ago and they are not in |
| **Can't make it** | Red | Said they are not coming |
| **No word** | Orange | Past the call time and has said nothing |
| **Not due yet** | Grey | Their call time has not come |

If the phone cannot clock you in, **At church, and it still will not work?** opens a small form, **Ask to be clocked in**: the time you arrived (not later than now) and a note of up to 500 characters if you want to add one. **Send request** sends it. While it waits you can press **Cancel request**. If it is declined, the reason is shown and you can still try **Clock in** again. One request can be sent a day. Every reason the phone can give for refusing, and how the distance is judged, is on [Clock In](/screens/clock-in).

##### The clock in button

When the church has turned **On my way** off, or this tile is not showing, the button stands by itself and is never folded. It opens five minutes before your first call time, out of the box, and closes when the last service ends.

| What you see | Meaning |
|---|---|
| **Finding you…** with how exact the reading is and the seconds left | The phone is being read, for up to 20 seconds. **Cancel** stops it |
| **Checking…** | The database is deciding |
| **Clocked in**, the time and **You are marked Present.** | Done. The register is marked as well. **Thank you.** stands there instead if there was no register to mark |
| **Clocked in at 07:38** | Afterwards. It adds "added by an Admin" or "by request" if the phone did not do it |
| **Location is blocked for this app, so you will not be able to clock in.** | A warning before the time comes, with **Allow location** |
| "Clocking in is open, but nobody can until the church's location is saved", with **set it on the Clock In page** | Only to the Owner and Admins. Nobody else sees a button they cannot use |

#### On today

Each event has its time, place and team, **Day 2 of 3** for one that runs over several days, its details, and its own link buttons. **View event** opens it, and **Church diary →** goes to the [Calendar](/screens/calendar).

#### Celebrations

The title is **Celebrations**, or **Birthdays** or **Anniversaries** when the church has chosen to list only one of them. Names are listed for the days up to the day before the next service day, at most a week. A line says **Today**, **Tomorrow**, **In 3 days** or **Next week**. An anniversary says how many years. A birthday says **Turns 40** only to people with `people.ages`. A couple share one line. Somebody born on 29 February is shown on the 28th in other years. Past six names it says how many more there are, with a link to the Calendar for whoever may open it. If the church lists more than one week, the names stand under **This week**, **Next week**, **In 2 weeks** and so on.

On the day itself there is a **Wish** button. It turns to **Wished ✓**, and a count says how many people have wished them. The Dashboard never says who. On your own day it says how many people wished you. Faint balloons, cakes or hearts rise behind the names on the card until you have wished everybody whose day it is, and a press of **Wish** throws a burst of them over the page. On a device set to show less motion neither is shown at all.

#### The weather

The forecast is for where the phone is, rounded to about a town, or for the church's town if the phone does not say. Folded, the tile reads **Weather** with a line such as **12° Partly cloudy**. Open, it shows the temperature, what it feels like, the wind and the chance of rain, and up to seven days. It is read again every 15 minutes, and a forecast more than an hour old is dropped.

| What you see | Meaning |
|---|---|
| A sun, or a moon at night | **Clear** or **Mostly clear** |
| A cloud | **Partly cloudy** or **Cloudy** |
| Bands of fog | **Fog** |
| A cloud with rain | **Drizzle**, **Rain**, **Heavy rain**, **Showers** or **Freezing rain** |
| A cloud with snow | **Snow** |
| A cloud with lightning | **Thunderstorms** |
| "At 14:15. Feels like 9°, wind 12 mph, 40% chance of rain today." | Now, and the chance for the whole of today. It says snow in place of rain on a snowy day |
| A row for each day | The day, its picture and words, and two figures: the warmest in black, then the coldest in grey. The chance of rain or snow is added when it is 20% or more |

While it looks it says **Finding the weather where you are…** If the phone could not say where it is, the tile says **Your phone couldn't say where you are, so this may be for another town.** **Not where you are?** is followed by **Allow location**. The forecast comes from a free service, credited on the tile as **Weather data by Open-Meteo.com**.

### The services

Under the tiles are the services, in the order they start.

| Heading | Services under it |
|---|---|
| **On now** | Running at this moment |
| **Later today** | Still to come today, while one is on |
| **Today's services** | Today's, before any has started |
| **Next service** or **Next services** | The next service day |
| **Upcoming services** | Further days, if the church has chosen to list several |
| **Services that day** | A day an Admin has stepped to |
| **Finished services** | Folded, with a count, at the foot |

Out of the box only one service day is listed. When all of today's are over, the next service day joins it. The clock behind these headings is read every 30 seconds, so a service moves from one heading to the next by itself.

#### A service, folded

Each service is one row that opens when tapped.

| What you see | Meaning |
|---|---|
| The name, the day and the start time | Which service |
| **On now**, in blue | It is running |
| **Finished**, in green | It is over, with the time it ended |
| **Starts in** and a clock | How long until its first session. With no running order yet it has words instead, such as **Today**, **Tomorrow** or **In 3 days** |
| A session's name and a time | For a running service: what is happening now |

A row opens by itself on its own day until it is finished. The church can choose always or never instead. A finished service always starts folded. When a long open service is scrolled, its name, day and time stay at the top of the screen.

#### A service, open

The large card at the top:

| What you see | Meaning |
|---|---|
| **Current service**, **Next service**, **Later service** or **Finished** | Where it stands |
| **5 teams on duty** | How many teams you can see that have core members |
| **Ready**, **On track**, **Behind** | How far its checklists have come: 100, at least 50, or under 50 out of 100. Not shown once it is finished |
| A large clock with **until doors** | Time until the first session. A day or more also shows days |
| **On now until 12:30** | The planned end of a running service |
| **Finished**, large and green, with **ended 12:34** | In place of the clock once the service is over |
| **Yesterday**, **3 days ago**, **In a week** or **In 3 weeks** | In place of the clock when no start time is known, or it is 100 days or more away, with the date beside it. The first two are for a past day an Admin has stepped to |
| **Next:** and another service | When another follows the same day |
| **Open running order →** | Goes to the [running order](/screens/running-order) |
| A link with ↗ | The service's own link, opened in a new tab |
| **4 still to answer** | People who have not said whether they can serve. Goes to [Availability](/screens/availability) |

While a service is running, a panel shows the session that is on: **Now** or **Between sessions**, the name, who is on it (or **Nobody on it yet**), and the time **left** or **over**. The time is green with plenty left, amber near the end and red when it is out. Under it are the session's **Note**, if it has one, and what comes next: **Next:** with the session's name and time, or **Then the end of the service.** After the last session's time is out it says **Past the planned end.**, or **Not ended yet — past the planned end.** while **Not ended** is on. When the next session is being held back past its time, **Waiting to start** stands before its name.

#### Ready for service?

One line for each team you can see, with a light. A green light blinks: the team is ready. An amber light is still: it is not.

| What you see | Meaning |
|---|---|
| **3/8 teams ready** | The count |
| **Ready · marked by** a name and a time | Who said so |
| **Not ready · … turned it back** | Somebody took it back |
| **A team's light opens at its call time: the first is 07:30.** and a clock, **until then** | Before any light has opened. The Owner reads **Open to you now, as the Owner.** instead |
| **Opens at 07:30, the team's call time** | Too early to say for this team |
| **Not ready yet** | Nobody has said |
| A bar with a percentage, **Nothing to do before the service**, or **No checklist for this service** | How far the team is with the part of its checklist that is counted. Green at 100 |
| A switch | Turns the light. It is there for whoever holds `day.ready` for that team, and is greyed out until the call time |
| **Checklists →** | Goes to [Checklists](/screens/checklists) |

When every team is green, the words **Ready for service** appear, large and green. If a press fails it says **Could not change that team's light.**

#### Service readiness

This is about checklists, not lights, and out of the box about **Before the service** only: the line under it says which parts are counted. It has the number of items signed off, a ring with a percentage, and a bar in four parts: **Signed off**, **Head verified**, **Checked** and **Not started**. **Checklist readiness by team** unfolds to one ring for each team, and tapping a ring goes to [Checklists](/screens/checklists). A ring with a dash in place of a percentage has nothing to check yet. With nothing to count at all it says that readiness appears once the Team Rota puts people on roles that have a checklist.

#### People

| Figure | What it counts |
|---|---|
| **Said they can serve** | Of the people the teams expect, how many said yes. Green is yes, amber maybe, red no, grey has not answered |
| **Turned up** | How many of those expected have been marked present |
| A line under both | How many of those who said yes turned up and how many are **still to check in**, or **Nobody has been checked in yet** |

**Teams on duty** unfolds to one row for each team, with a ring. The faint arc is what the team expects, and the solid one is who has turned up. The row has the same two figures, **Expected** and **Turned up**, with how many are **still to answer** and any **no-show**. Under the rows is a count such as **3 teams are still waiting on answers.** With no team to show it says **No teams to report on.** It opens by itself when the church has turned the figures above it off.

| Ring | Meaning |
|---|---|
| Green | **All who said yes are in** |
| Orange | **Some still missing** |
| Red | **Nobody available**, or everybody who said yes was marked absent |
| Grey | **Expected, not yet counted**: somebody who said yes is still to be marked |

Tap a row to open that team's answers for that service. **All teams** goes to [Teams](/screens/teams). Only a team's core members count as expected. Guests on a team do not.

#### Live activity

The newest 50 things that happened on this service, each with a name, a sentence and how long ago. The list scrolls inside its own box. New lines appear without refreshing. Somebody whose account has gone is **Someone**. The dot's colour says what kind:

| Dot | About | What the sentences say |
|---|---|---|
| Green | Availability | "can serve", "might be able to serve", "can't serve", "took their answer back", "added a note", "changed their note", "took their note off". When somebody else did it, whose answer it was: "marked (name) unavailable". Asking to change an answer after they close, and the reply |
| Blue | Attendance | "marked (name) as turned up" or "did not turn up", and "cleared (name)'s attendance mark" |
| Indigo | Checklists and debriefs | "ticked off", "verified" or "signed off" with the item, and each of them undone: "un-ticked", "took their verification off", "took the sign-off off". Also "started Media's checklist", "took Media's checklist down", "wrote up Media's debrief", "updated Media's debrief" and "took Media's debrief down" |
| Orange | The rota and call times | "put (name) on Camera 1", "took (name) off Camera 1", "came off Camera 1 — can't serve", "called Media in at 07:30", "moved Media's call time to 07:15", "took Media's call time off" |
| Teal | The planner and set lists | "put (name) on Sermon", "took (name) off Sermon", a session "added", "changed" or "removed" with "in the running order", and a song "added", "changed" or "took off" the set list |
| Red | The service itself | "added", "moved … to" another date, "renamed … to", "called the end of", "reopened" |
| Grey | Anything else | "posted on the board", or "posted as" a team |

With nothing yet it says **Nothing has happened on this service yet.** Under the title it says when it clears: "The activity feed clears each Tuesday, with the message board."

**Clear** is for the Owner and Admins. It asks **Clear the activity feed?**, says how many entries for this service will be erased and that the rota, checklists and register stay, and has a **Clear** button. There is no undo. If it fails it says **That didn't clear.**

#### If you are not on a team

In place of the lights, readiness, people and activity there is one tile, **You are not on a team yet**. It has the button **Find your team and ask to join →** for somebody who may ask. For anybody else it says "Speak to the head of the team you would like to serve on, and they will add you."

### Empty, loading and failed

| What you see | When |
|---|---|
| Three grey bars | The services are being read |
| **Nothing scheduled yet.** | There is no service ahead |
| **No services scheduled for this day.** | An Admin stepped to a day with none |
| **Add one from the Service Planner.** | Under either line, for whoever may add a service |
| "Nothing still to come in this window. What has finished is below." | Every service in view is over |
| A red strip with the reason and **Try again** | The services could not be read |

A tile that cannot be read is left out, so one failure does not spoil the page.

## How it works

### Which services are listed

```mermaid
flowchart TD
  A["Open the Dashboard"] --> B{"An Admin has stepped to a day?"}
  B -->|"Yes"| C["That day's services"]
  B -->|"No"| D{"A service today?"}
  D -->|"No"| E["The next service day"]
  D -->|"Yes"| F{"All of today's finished?"}
  F -->|"No"| G["Today's services"]
  F -->|"Yes"| H["Today's, folded as finished, and the next service day"]
```

The setting for how many service days to list (1 to 4) adds more days after the first.

### When a service is on, and when it is finished

1. A service starts when its first session starts and ends when its last session ends, by the running order.
2. **End service** on the running order finishes it at once.
3. **Not started** or **Not ended** on the running order keeps it open past its plan, for up to six hours.

### A team's light

```mermaid
flowchart TD
  A["Closed: before the call time"] -->|"The call time comes"| B["Not ready yet"]
  B -->|"Turned on"| C["Ready"]
  C -->|"Turned back"| B
  B -->|"The service finishes"| D["A record, cannot change"]
  C -->|"The service finishes"| D
```

The database checks four things each time: that the person holds `day.ready` for that team or that service, that the service is not finished, that the call time has come (the Owner is let past this one), and it writes down who and when. The switch goes as soon as the service is finished.

### How the readiness percentage is worked out

Each checklist item is worth one. Ticked by the volunteer it counts as a third, verified by the Head two thirds, and signed off it counts in full. An optional item is counted only once somebody has ticked it.

Every percentage on this page counts the **Before the service** part of the checklists. **During the service** and **After the service** are left out, so a team that has everything ready at the start shows 100. The church can have either counted too, in [Page by Page](/settings/page-by-page) under Dashboard. The [Checklists](/screens/checklists) page is not changed by it.

### Saying you are on your way

```mermaid
flowchart TD
  A["Two hours before the first call time"] --> B["The tile appears"]
  B --> C{"What do you press?"}
  C -->|"On my way"| D["Your team sees a time"]
  C -->|"Can't make it"| E["Your team sees it and the Heads are told"]
  C -->|"Nothing"| F["At the call time the app asks you, once"]
  D --> G["Clock in on arrival"]
  E -->|"Change"| D
  F --> G
```

The database accepts it only from somebody on a team with a service that day, before the day's services are over, who has not clocked in. The longest time is 240 minutes.

## What it tells people

| Message | Who gets it | When |
|---|---|---|
| "(name) cannot make it today (teams)." | The Heads and Assisting Heads of the teams they are down for that day. If they are not on the rota, those of the teams they are on, with no team named | They press **Tell them**. At most three times a day for one person |
| "(name) is coming after all, about 09:20 (teams)." | The same people | They change their mind. It counts towards the same three |
| "You were called for 08:00 and have not clocked in. Tell your team when you will be there." | Somebody on the rota that day, and also whoever said yes if the church has chosen that | Within 20 minutes after their call time, once, if they have said nothing and have not clocked in or asked to be. Not sent if **On my way** is off or the church's place is not saved |
| "(name) wished you a happy birthday" or "a happy anniversary" | The person, or both of a couple | Somebody presses **Wish**. One for each person who wishes |
| "(name) asks to be clocked in at 07:38" | Whoever approves | A request is sent |
| "You are clocked in at 07:38", or that the request was declined, with who answered and the reason | The person who asked | The request is answered |

Each goes to the [bell](/screens/notifications-bell), and to the phone if the person has turned on [phone push](/messages/phone-push) for it. None of these is an email. A press of **On my way** tells nobody's phone: the team sees it beside the name.

Turning a team's light, clearing the activity feed and confirming a family request tell nobody, except that a family request's answer goes back to whoever asked.

## What is kept, and for how long

| What | Kept for | More |
|---|---|---|
| Services, sessions, availability, rota, checklists and lights | 14 days after the service, out of the box | [Services](/database/services), [Checklists](/database/checklists) |
| The activity feed | Until the weekly clear, Tuesday out of the box | [Talk](/database/talk) |
| What people said about arriving | Until that night | [Clock in](/database/clockin) |
| Birthday and anniversary wishes | Until that night | [Dashboard](/database/dashboard) |
| Clock-ins and requests | 28 days, out of the box | [Clock in](/database/clockin) |
| Whether you are at church | Not kept | |

Your phone keeps nothing about which tiles or services were open. There is no export on this page.

## Settings that change this page

Most are in [Page by Page](/settings/page-by-page), under Dashboard.

| Setting | Out of the box | Choices |
|---|---|---|
| Which panels show: **Today's events**, **Weather**, **Teams ready**, **Checklist readiness**, **Who can serve**, **Turnout by team**, **Activity** | All on | On or off, each |
| **Count “During the service”**, **Count “After the service”**: whether the checklist percentages count these parts as well as **Before the service** | Off, both | On or off, each |
| **Service days to list** | 1 | 1 to 4 |
| **The next service's card**: whether the next service opens by itself | **On the day** | **On the day**, **Open**, **Folded** |
| **Your call time**: whether the card is shown | On | On or off |
| **Appears**: how many days before the service day the call time comes up | 7 days | 0 to 14 days |
| **Goes away**: how long it stays after the call time | At the call time | 0 to 60 minutes |
| **The next one appears** | **After the last service** | **After the last service**, **The next day** |
| **Who it is for** | **The whole team** | **The whole team**, **On the rota** |
| **Countdown**, beside the call time | On | On or off |
| **Birthdays & anniversaries**: whether the card is shown | On | On or off |
| **Where it sits** | **Above services** | **Above services**, **Below services** |
| **Weeks shown** | 1 week | 0 to 8 weeks. 0 is today only |
| **Birthdays**, **Wedding anniversaries**, **Ages and years married**, **Balloons and hearts** | All on | On or off, each |
| **Lists at most** | 6 names | 1 to 20 |
| **Colour of "Your sessions"** | Blue | Blue, Indigo, Teal, Green, Orange, Plain |
| On "Your sessions": **What to do**, **The session's note**, **Who else is on it**, **How long it runs**, **Open the running order** | All on | On or off, each |

Elsewhere:

- [Clock In](/settings/clock-in) has the switch for **On my way**, the teams who approve requests, and whether people who said yes but are not on the rota are asked too.
- [Page by Page](/settings/page-by-page), under Clock In, has how many minutes before a call time clocking in opens (5 out of the box). The church's place is set at the top of the [Clock In](/screens/clock-in#where-the-church-is) page.
- [Access & Privileges](/settings/access-and-privileges) has `day.ready`, `people.ages` and the others.
- **Days ahead**, in Page by Page under Services, is how far ahead **Can you serve?** asks about services (7 days out of the box).
- Call times themselves are set on the [Team Rota](/screens/team-rota).

## When something goes wrong

| What happens | What you see |
|---|---|
| No signal | What was read stays on screen, with a notice at the foot. See [The app frame](/screens/app-frame#no-signal) |
| Location is blocked | The dot is grey, and clocking in says so with **Allow location** |
| Too early to turn a light | The switch is greyed out and the line says when it opens |
| The service finished meanwhile | The database refuses: its lights are a record now |
| Your team could not be told | **Could not tell your team. Try again.** |
| Somebody else answered the same request first | It leaves your page when the list is read again |

## Where it lives in the code

- `frontend/src/pages/DashboardPage.tsx`
- `frontend/src/components/ReminderBanner.tsx`
- `frontend/src/components/DashboardFold.tsx`
- `frontend/src/components/MySessionsCard.tsx`
- `frontend/src/components/MyCallTimes.tsx`
- `frontend/src/components/OnMyWayCard.tsx`
- `frontend/src/components/ClockInPanel.tsx`
- `frontend/src/components/ClockInRequests.tsx`
- `frontend/src/components/FamilyCard.tsx`
- `frontend/src/components/TodayEvents.tsx`
- `frontend/src/components/CelebrationsPanel.tsx`
- `frontend/src/components/WeatherCard.tsx`
- `frontend/src/components/WhereAmIDot.tsx`
- `frontend/src/components/TeamReadinessPanel.tsx`
- `frontend/src/components/ActivityFeed.tsx`
- `frontend/src/lib/display.ts`
- `frontend/src/lib/reminders.ts`
- `frontend/src/lib/serviceState.ts`
- Database functions: `my_open_requests`, `my_sessions`, `set_team_ready`, `clear_activity`, `on_my_way_say`, `team_arrivals`, `send_on_my_way_asks`, `celebration_wish`, `church_weather_spot`
