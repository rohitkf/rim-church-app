---
title: Clock In
description: Who has arrived at church, when and from where, how clocking in decides, and how a missed or wrong clock-in is put right.
sidebar:
  order: 16
---

The Clock In page shows who arrived at church on a day, at what time, where their phone was, who was late and who is still to come. It is for the few people who watch over the day. Everybody else never needs it: they press **Clock in** on their [Dashboard](/screens/dashboard), and what they pressed appears here. The address is `/clock-in`. In the menu it is **Clock In**, in the group **Attendance**, straight after [Arrivals](/screens/arrivals).

This page of the documentation covers three things that belong together: the Clock In page itself, the button and the request form on the Dashboard, and the small page `/location` that helps somebody allow location on their phone.

## Who can open it

| Person | Out of the box | How it is decided |
|---|---|---|
| Owner | Yes | Always |
| Admin | Yes | A cell in the grid that starts at Yes. The Owner can take it away |
| Overwatch | Yes | The page switch in [Settings › Overwatch](/settings/overwatch), which starts open. There is no cell for it in the grid |
| Pastor | No | A cell that can be given |
| Team Head | No | A cell that can be given |
| Assisting Head | No | A cell that can be given |
| Team Coordinator | No | A cell that can be given |
| Team Member | No | A cell that can be given |
| Church Member | No | A cell that can be given |

- The right is **See the Clock In page and every clock-in**, key `clockin.view`. It is all or nothing: there is no "own team" answer.
- The church can change it for a whole kind of person in [Settings › Access & Privileges](/settings/access-and-privileges). A single team or a single person can be added in [Settings › Clock In](/settings/clock-in).
- The database enforces it. Somebody without the right is given no rows but their own, whatever page they open.
- Somebody who follows a link to the page without being allowed is taken to the Dashboard.

The page `/location` is open to everybody who is signed in.

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Decided by |
|---|---|---|---|---|---|---|---|---|---|---|
| Clock themselves in, or ask to be | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | No | Being on that day's rota, or being on a team |
| See every clock-in, the history and the record of each person | Yes | Yes | Yes | No | No | No | No | No | No | `clockin.view`, and the Overwatch switch |
| See their own clock-in of today (on the Dashboard) | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | No | Being due in that day |
| Approve or decline a request to be clocked in | Yes | Yes | No | No | No | No | No | No | No | `clockin.approve` |
| See the map on a request | Yes | Yes | No | No | No | No | No | No | No | Fixed: the Owner and Admins |
| Set where the church is, and the distance that counts | Yes | Yes | No | No | No | No | No | No | No | `settings.clockin` |
| Fix the time of a clock-in | Yes | Yes | No | No | No | No | No | No | No | Fixed: the Owner and Admins |
| Add a clock-in by hand | Yes | Yes | No | No | No | No | No | No | No | Fixed: the Owner and Admins |
| Remove a clock-in | Yes | Yes | No | No | No | No | No | No | No | Fixed: the Owner and Admins |

The answers for `clockin.view`, `clockin.approve` and `settings.clockin` are how they stand out of the box. Each can be given to more kinds of person, to a team or to one person, and can be taken from Admins. The three marked "Fixed: the Owner and Admins" cannot be given to anybody else.

"Own only" for clocking in means the person must be on a team or on that day's rota. An Owner, Admin, Overwatch or Pastor who is on no team and no rota has nothing to clock in for. A Church Member is on no team, so the button never appears for them.

Nobody answers their own request, with one exception: the Owner may, and the record then has the Owner's name against it.

## What is on the page

From the top:

1. The heading **Clock In**, with **Everybody on the day’s rota clocks in from their Dashboard when they arrive. Their phone is read once, there and then.**
2. **Where the church is**, for whoever holds `settings.clockin`.
3. The requests waiting for an answer, only when there are some, and only for whoever may answer them.
4. **Clock-ins**.
5. **History**.
6. **Arrivals, person by person**.

Every section with an arrow opens and shuts when its heading is pressed. They are all shut each time the page is opened, and the page remembers nothing between visits. The line under a shut heading says what is inside, so the page can be read without opening anything.

### Where the church is

This is the pin that every clock-in is measured against. Shut, it says one of these:

| What it says | When |
|---|---|
| **Only the Owner and Admins see this.** | While it loads |
| The name of the place, then **· within 100 m. Only the Owner and Admins see this.** | It is set. The number is the church's own |
| **Not set yet — nobody can clock in until it is. Only the Owner and Admins see this.** | Nothing is saved |

Opened:

| What you see | What it does | When |
|---|---|---|
| Box **Postcode or address, e.g. SW1A 1AA** | A postcode is looked up with postcodes.io, a free list of UK postcodes. Anything else is looked up with OpenStreetMap, a free map of the world, in Great Britain only, up to five results | Always |
| **Find** | Searches. Reads **Finding…** meanwhile. It cannot be pressed while the box is empty | Always |
| **Use where I am now** | Reads this phone's position, waiting up to 20 seconds. Reads **Locating…** meanwhile. For somebody standing at the door | Always |
| A list of places found | Pressing one moves the pin there. A search with exactly one answer moves the pin at once | More than one place matched |
| **Nothing found. Try the postcode, or fewer words.** | | Nothing matched |
| **Your phone is only sure to ± N m here — check the pin and drag it to the door.** | A warning that the reading was rough | **Use where I am now** gave a reading rougher than 30 m |
| The map | Drag the pin, or tap anywhere, to put it on the door. The buttons in its corner make it bigger and smaller. Under it: **Drag the pin, or tap the map, to put it on the door.** The circle is the distance that counts as at church | A place is set or chosen |
| **Place** and **Pin** | The name of the place, and the exact position with **within N m**. A place first set by **Use where I am now** is called **Where I stood** | A place is set or chosen |
| **Counts as at church within** | A ruler from 20 to 500 metres in steps of 10. Slide it, use the arrow keys, or tap the number and type one. The circle on the map follows. Beside it: **A phone further than this from the pin is told it is too far. About 100 m covers a church and its car park.** | A place is set or chosen |
| **More clock-in settings** | Goes to [Settings › Clock In](/settings/clock-in) | A place is set or chosen |
| **Not set yet — nobody can clock in until it is. Find the church by its postcode, or stand at the door and press “Use where I am now”.** | | Nothing is saved or chosen |
| **Save** | Saves the first pin | First time |
| **Save the new spot**, **Save the radius** or **Save the spot and radius** | Saves what was moved. The button names it. Reads **Saving…** meanwhile | Something has changed |
| **Cancel** | Puts the pin and the distance back to what is saved | Something has changed |
| A distance, then **from the saved spot** | How far the pin has moved | The pin has moved |
| **Saved**, how long ago, and by whom | | Nothing is waiting to be saved |

Nothing changes for anybody until it is saved. Under the map is the credit **Map © OpenStreetMap contributors · postcodes from postcodes.io (ONS, OS)**, which the makers of the map ask for.

There is one place for the whole church. Saving a new one replaces the old one.

### Requests to be clocked in

A tile appears here only while a request is waiting for this person. It is titled **A request to be clocked in**, or **N requests to be clocked in**, and says **Their phone could not clock them in. Approved, they are clocked in at the time they asked.** The same tile is on the Dashboard of whoever may answer. There it is open from the start, and **Show less** folds it to a small tile, **Clock-in requests**, with **One waiting for you** or **N waiting for you**.

The oldest request is first. The list is looked at again every minute, and every five seconds while a street address is still being found.

| What each request shows | Notes |
|---|---|
| Name, then **says they arrived at 07:52 · asked at 08:05** | Only **asked at** when they did not say another time |
| **Approving clocks them in at the time they arrived.** | They gave a time of arrival |
| **This is your own request. As the Owner you may answer it; the record will say you did.** | Only the Owner, only on their own |
| Why the phone failed | **Phone was not sure enough of where it was**, **Phone placed them outside the circle**, **Location is blocked on their phone** or **Phone could not find where it was** |
| The street address the phone gave | **Looking up the address…** while it is being found, **Address not found** when it could not be |
| **No location — their phone gave none.** | The phone gave no position |
| Distance from church, how sure the phone was, when it was read | **Distance unknown** when it could not be measured |
| Their note, in quotes | If they wrote one |
| A small map | The Owner and Admins only. The church's pin and circle, and an orange dot, **Their phone**, with a dashed circle for how sure the phone was. Nothing on it can be moved |
| **Approve** | Clocks them in. Reads **Approving…** meanwhile |
| **Decline…** | Opens a box for the reason |

After **Decline…**:

| Field or button | Kind | Needed | Notes |
|---|---|---|---|
| **Why (they will see this)** | Text, up to 500 letters | No | Sent to the person with the answer |
| **Decline** | Button | | Sends it. Reads **Declining…** meanwhile |
| **Back** | Button | | Closes the box, nothing is sent |

If it could not be sent, it says why, or **Could not answer that.**

### Clock-ins

Shut, it says the day and the counts, for example **Sunday 1 November · 12 clocked in · 2 late · 3 still to arrive**. Each person is counted once here, even if they are on two teams.

| What you see | What it does | When, or for whom |
|---|---|---|
| **Day** and a date | Shows another day. It starts at today and cannot go past today | Always |
| **+ Add a clock-in** | Opens the form below | The Owner and Admins |
| Search box **Find somebody by name** | Narrows every team to the people who match. Says **N people found**, or **Nobody matches “…”. Try fewer letters.** The counts in the heading stay those of the whole day | More than one person is on the day's list |
| A card for each team | In the team's colour, with a coloured bar, in order of name. People on no team are last, under **Not on the rota** | Somebody is in, or due |
| A card with a dashed edge and no colour | Nobody on that team has clocked in yet | |
| **5 in · 2 late · 1 to come** | The team's counts | Always |
| **Still to arrive** | A chip for each person with their call time, or **asked** if a request of theirs is waiting. Earliest call time first | Somebody on the team is due and not in |
| **Nobody was due, and nobody has clocked in, on this day.** | | An empty day |
| **Addresses © OpenStreetMap contributors** | A credit | An address is shown |

A call time is the time a team is asked to be there. Somebody on two teams is on both cards.

Under **Still to arrive**, each clock-in is a row. Whoever is late comes first, the latest at the top, then the rest in the order they arrived.

| Part of a row | What it says |
|---|---|
| Name | With a sign for whether they are using the app now |
| Address | The street address of where the phone was. **Looking up the address…** while it is being found, **Address not found** when it could not be, **No location given** for an approved request that had no position, **Added by an Admin** for one put in by hand |
| Small line | Their call time, how they were clocked in (**Phone at church**, **Request approved** or **Added by an Admin**), **time fixed** if somebody changed it, how far from church they were, and how sure the phone was (**± 12 m**) |
| Time | Black. Red when late, with words under it such as **45 min late** |
| **Fix** | Opens the form below, right under the row. The Owner and Admins only |

While an address is still being looked up, the page asks again every five seconds, up to 24 times. On today, who is still to arrive is looked at again every minute. New clock-ins from other people's phones arrive by themselves; see [live updates](/database/live-updates).

#### Fix a clock-in

| Field or button | Kind | Needed | Notes |
|---|---|---|---|
| **Arrived at** | Time, to the minute | Yes | Under **What time did … arrive?** It must be on the same day |
| **Why (kept in the history)** | Text, up to 500 letters | No | |
| **Save the time** | Button | | Reads **Saving…** meanwhile |
| **Cancel** | Button | | |
| **Remove it instead** | Button | | Turns the form into the question below. **Change the time instead** turns it back |

Removing asks: **Take away …’s clock-in? Present on their teams stays as it is; a head can still change it.** The red button **Remove it** does it.

Under the form, **Their clock-in history** lists everything that has happened to that person's clock-in that day.

Messages: **Could not save that.**, **Only the Owner or an Admin can change a clock-in.**, **Only the Owner or an Admin can remove a clock-in.**, **That clock-in has gone.** (somebody removed it first), **Give the time it should say.**, **The time has to be on the day of the clock-in.**, **That time has not happened yet.** (more than five minutes ahead)

#### Add a clock-in

For somebody whose phone would not do it. The form says so: **For somebody whose phone would not clock them in. They are marked Present on their teams that day.**

| Field or button | Kind | Needed | Notes |
|---|---|---|---|
| **Who** | A list that can be searched, **Choose somebody** | Yes | Everybody in the app. Left empty: **Choose who arrived.** |
| **Arrived at** | Time, to the minute | Yes | Starts at now on today, and empty on an earlier day. Left empty: **Say when they arrived.** |
| **Why** | Text, up to 500 letters | No | **Kept in the history** |
| **Add** | Button | | Reads **Adding…** meanwhile |
| **Cancel** | Button | | |

If something is missing, a red box titled **Not added yet:** lists it, and pressing a line goes to that field.

If the person chosen is already in, the form says **Already clocked in at 09:12**, how, and **Saving changes it to the time above, and the history keeps both.** The button becomes **Change the time**, and reads **Changing…** meanwhile.

Messages: **Could not add that.**, **Only the Owner or an Admin can add a clock-in.**, **That time has not happened yet.** (more than five minutes ahead), **That is already their time.**, **Nobody by that name.**, **Give the time they arrived.**

### History

Shut, it says **Every clock-in, and every change to one, on** the day chosen above, and how many entries. Opened, the newest is first. Nothing on it can be pressed or changed.

| Line | What happened |
|---|---|
| **clocked in** | Their phone did it |
| **clocked in by request** | Somebody approved their request |
| **clock-in added by hand** | The Owner or an Admin added it |
| **time fixed by hand** | The time was changed. It shows both, such as **09:12 → 09:00** |
| **clock-in removed** | It was taken away. It shows the time it **was** |

Each line has the name, who did it when it was somebody else, the reason in quotes if one was written, and how long ago. Somebody whose account has gone is **Somebody no longer on the app**. A day with nothing says **Nothing has happened on this day.**

### Arrivals, person by person

Each person's record against their call time over the weeks the church keeps, four out of the box. It uses every day kept, not the day chosen above. Shut, it says **Each person’s clock-ins against their call time over the last 4 weeks.**

| What you see | What it means |
|---|---|
| A sentence at the top | How many people have clocked in, how many **were late at least once** (or **nobody was late**), what counts as late, and **Anything older is deleted.** |
| A row for each person | Whoever was late most often is first, then by name. Twelve are shown, then **Show everybody (N)** |
| **1 late of 6** in red | Late on one of six days |
| **On time, all 6 clock-ins** or **On time, 1 clock-in** | Never late |
| **6 clock-ins** | None of the days has a known call time |
| **Usually 12 min before call**, **Usually 12 min after call** or **Usually at call time** | The middle one of all their arrivals, so one bad morning does not move it |
| A strip of small bars | Their latest 14 clock-ins |
| **Nobody has clocked in in the last 4 weeks.** | Nothing is kept |

Pressing a person opens their chart and shuts the one before. In the chart:

- a bar going down is before call time, a bar going up is after it;
- blue is on time, red is late, a ring is a day when the call time is not known;
- the scale at the side runs from one hour before (**−1 h**) through **Call** to two hours after (**+2 h**), and a longer bar is cut with a notch. A thin red line marks where late begins;
- the dates are under the bars: every one for up to eight clock-ins, only the first and the last for more;
- pointing at a bar, tapping it, or moving to it with the keyboard reads that day out under the chart: the day, when they clocked in, the call time, and the difference. Until then the latest day is read out;
- the colours are named below: **On time**, **Late: 30 min or more after call** and, when there is such a day, **Call time not known**.

**Every clock-in (N)** unfolds a table of **Day**, **Call**, **Clocked in** and **Against call**, newest first. A late day ends **— late**, and a call time that is not known is **–**. No address or position is shown in this section.

### Loading and failing

While a section loads there are three grey bars. If it cannot be loaded there is a message with **Try again** and **Dashboard**.

## On the Dashboard

This is where everybody else meets clocking in.

### The dot under the date

A small dot says whether this phone is at church. The phone is read when the app opens and when somebody comes back to it after two minutes or more. It is never read in the background, and the answer is not kept anywhere.

| Dot | Words |
|---|---|
| Green | **At church** |
| Red | **Not at church** |
| Grey | **Finding you…**, **Can’t tell yet**, **Location blocked**, **Location unknown** or **Church location not set** |

Green needs both: the phone is inside the circle, and sure enough of where it is. Red means it is outside even if the phone is wrong by as much as it says it may be. Anything between is **Can’t tell yet**.

Tapping it shows more: **Checked** and the time, **Check again** (**Checking…** meanwhile), and one of these:

| Dot | What it adds |
|---|---|
| **At church** | The distance and how sure the phone is, such as **40 m from church · ± 12 m.** Then **Clock in will work here.** |
| **Not at church** | The same two figures, then **You need to be within 100 m to clock in.** |
| **Can’t tell yet** | The same two figures, then **Your phone needs to be sure to ± 50 m — step outside or near a window and check again.** |
| **Location blocked** | **Press Allow location and choose Allow when your phone asks. If it does not ask, the steps show how to allow it in your phone’s settings.** With the button **Allow location** and the link **Steps for every phone** |
| **Location unknown** | **Your phone could not find where it is. Check Location is on, then check again.** or **Could not check just now. Try again in a moment.** |
| **Church location not set** | **An Admin sets it at the top of the Clock In page.** |

### The Clock in button

| What you see | When |
|---|---|
| **Clock in**, with **Called for 08:30** or **Press when you arrive** | Clocking in is open and they are not in |
| **Finding you…** with **± 80 m · needs ± 50 m · 12s**, or **Waiting for your phone… 20s** | The phone is being read, for up to 20 seconds. **Cancel** stops it |
| **Checking…** | The database is deciding |
| **Clocked in**, the time, and **You are marked Present on 2 teams.** or **Thank you.** | It worked, and the button was on its own |
| **Clocked in at 07:38** | For the rest of the day, when it is on its own. It ends **· added by an Admin** or **· by request** when it was one of those |
| **Clocked in at 07:38 · marked Present** | It worked, inside the "Who is here" card. The line goes after two minutes. The time stays under the person's own name in the card's list |
| **Clocking in is open, but nobody can until the church’s location is saved — set it on the Clock In page.** | The Owner and Admins, when there is no pin. Others see nothing |
| **Location is blocked for this app, so you will not be able to clock in.** with **Allow location**, **Steps for every phone** and the steps for this phone | While clocking in is not open, for somebody on a team whose phone has refused. Under it: **It is read when you open the app and when you press Clock in — never in the background.** |

When the "Who is here" card is showing, the button sits inside it, small beside **On my way**. It grows when it is time to press it: at their call time, or five minutes before the time they told their team. That card is described on [Arrivals](/screens/arrivals#the-who-is-here-card-on-the-dashboard).

### Ask to be clocked in

After a try has failed because of the phone, a line appears: **At church, and it still will not work?** with **Ask to be clocked in**.

| Field or button | Kind | Needed | Notes |
|---|---|---|---|
| **I arrived at** | Time | Yes | Starts at now. A later time says **That is later than now — choose the time you got here.** |
| **Anything they should know (optional)** | Text, up to 500 letters | No | |
| **Send request** | Button | | Reads **Sending…** meanwhile |
| **Cancel** | Button | | |

The form says what will be seen: **An approver will see where your phone thought you were, and when you say you arrived — approving clocks you in at that time.** If the phone gave no position: **Your phone gave no location, so the approver will see when you say you arrived — approving clocks you in at that time.**

Afterwards the Dashboard says **You asked to be clocked in at 08:05 — waiting for approval.** with **Cancel request** (**Cancelling…** meanwhile). If it is declined: **Your request to be clocked in was declined:** the reason, and **You can still try Clock in again.**

Messages: **Could not send the request.**, **Could not cancel it.**, **You have already asked today.**, **Clocking in is not open yet.**, **Clocking in has closed for today.**, **Choose a time earlier today, not later than now.**, **You are not on today's rota.**

## The Allow location page

`/location`, titled **Allow location**: **Clocking in on Sunday reads where your phone is, once, when you press Clock in. It also gives you the weather for your town. It is never read in the background.** People reach it from the notification asking them to allow location, and from the link **Steps for every phone**. The first tile is **Location on this phone**.

| What you see | When |
|---|---|
| **Allowed. You are all set to clock in.** | The phone already allows it |
| **Asking your phone…** | The page asks the phone by itself on arrival. Once the phone says yes, it changes to the line above |
| **Allow location** or **Try again** | To ask once more |
| **Your phone said no without asking you — it was blocked before. It will not ask again until it is allowed in settings:** | The phone refused at once |
| **Location was not allowed. To allow it:** | The person said no |
| **Your phone could not find where it is. Check Location is on, then try again.** | The phone tried and failed |
| **This browser cannot share location. Open the app in Chrome on Android or Safari on an iPhone.** | The browser has no location |
| The steps for the phone and browser in use | From the start, until the phone allows location |
| **Other phones and browsers** | Until the phone allows location. Shut at first. Unfolds the steps for the installed app and for each common browser on iPhone and Android |

What the steps say, in short:

| Heading | Where location is allowed |
|---|---|
| **The app on your iPhone**, **Safari on your iPhone** | The Settings app › Privacy & Security › Location Services, on. Then **Safari Websites**: **While Using the App**, with **Precise Location** on. If it still will not ask: in Safari, **aA** in the address bar › Website Settings › Location › Allow |
| **Chrome on your iPhone**, and other browsers there | The same place in Settings, under that browser's own name |
| **The app on your Android phone** | In the browser that installed it, usually Chrome: the picture left of the address › Permissions › Location › Allow. Then phone Settings › Apps › that browser › Permissions › Location › **Allow only while using the app**, with **Use precise location** on |
| **Chrome on Android**, and others there | The same two places. Samsung Internet has it under its own menu, Site permissions, and Firefox behind the padlock |
| **Chrome on a computer**, and others there | The picture left of the address › Location › Allow, and the computer's own privacy settings for location. Then reload the page |
| **Opened inside another app** | A page opened inside WhatsApp, Instagram or Facebook often cannot share location. Open it in Safari or Chrome instead |

On a phone the last step is always **Come back to the app and press Allow location again.**

## How it works

### Who may clock in, and when

1. The app takes the person's rota duties for today, and the call time of each of those teams.
2. If the setting **People who said Yes clock in too** is on, a Yes on [Availability](/screens/availability) for a team they are on counts as well.
3. If that gives nothing, but they are on a team as a member, Team Head or Assisting Head and there is a service today, their team's call time is used.
4. The earliest of those times is the one that counts. A team with no call time for the day counts as 07:00.
5. The button opens 5 minutes before it (setting **Clock-in opens**).
6. It closes when the day's last service has ended, counting time added to the service. If **End service** was pressed on the last one, that moment is its end. If no service has an end, it closes at midnight.

All times are in the church's time zone, set in [Settings › General](/settings/general).

### What happens when somebody presses Clock in

The phone gives a position and how sure it is of it, for example "within 12 metres either way". The app listens for up to 20 seconds and keeps the surest reading. It stops early when the reading is good: at once when it is sure to 15 metres (or half the limit, if that is less), or three seconds after one that is just good enough.

The decision is made by the database, not by the phone.

```mermaid
flowchart TD
  A["Clock in is pressed"] --> B{"Already in today?"}
  B -- "Yes" --> X["Told so, nothing changes"]
  B -- "No" --> C{"Due today, and open now?"}
  C -- "No" --> Y["Told why"]
  C -- "Yes" --> D{"Has the church a pin?"}
  D -- "No" --> Z["Told it is not set up"]
  D -- "Yes" --> E{"Is the phone sure to within 50 m?"}
  E -- "No" --> R["Refused, with things to try"]
  E -- "Yes" --> F{"Within 100 m of the pin?"}
  F -- "No" --> R
  F -- "Yes" --> G["Clocked in, and marked Present"]
  R --> H["May ask to be clocked in"]
```

| Check that failed | What the person reads |
|---|---|
| Already in | **You have already clocked in today.** |
| Not due | **You are not on today’s rota, so there is nothing to clock in for.** |
| Too early | **Clocking in opens at 08:25.** |
| Too late | **Clocking in has closed for today — the last service has ended.** |
| No pin | **Clocking in is not set up yet — the church’s location has not been saved.** and **Tell an Admin; they set it at the top of the Clock In page.** |
| Phone not sure enough | **Your phone is only sure of where you are to ± 80 m; it needs to be within ± 50 m.** With tips: step outside or near a window, turn on Wi-Fi, turn on Precise Location on an iPhone or Google Location Accuracy on Android |
| Too far | **You look to be 240 m from church; you need to be within 100 m.** With tips |

### What a clock-in does

- It writes the time, the position, how sure the phone was, the distance and the call time. There is one clock-in per person per day.
- It marks the person Present on every team and service they are on the rota for that day. [Availability](/screens/availability) shows it, as if a Team Head had ticked it. If their answer was missing or was something else, it becomes Yes.
- Once a service's time for changes has passed, only somebody who had said Yes is marked. No answer is changed.
- Somebody on a team but not on the rota is clocked in, and is not marked Present for anything.
- A request of theirs that was still waiting is cancelled.
- The database then asks OpenStreetMap for the street address of the position, one address every three seconds. If there is no answer it tries again two minutes later, five times in all.

If a team's call time is changed for today or a later day, the call time kept beside each clock-in changes with it. Past days stay as they were.

### Late

A clock-in is late when it is 30 minutes or more after the call time (setting **Counts as late**). A clock-in with no known call time is never late. Changing the setting changes what is red on every day still kept.

### Asking and answering

```mermaid
sequenceDiagram
  participant P as The person
  participant D as The database
  participant A as Whoever may approve
  P->>D: Asks, with the time they arrived
  D->>A: Notification to each approver
  A->>D: Approve, or Decline with a reason
  D->>P: Notification with the answer
  Note over D: Approved: clocked in at the time they gave, and marked Present
```

- A person has one request a day. One they cancelled does not count, so they can ask again.
- The first approver to answer decides. The notification is then marked read for the others.
- Approving uses the time they say they arrived.
- Approving keeps the position and address from the failed try with the clock-in.

### Adding and fixing by hand

Adding a clock-in marks the person Present in the same way as pressing the button. Changing a time leaves Present alone. Removing a clock-in also leaves Present alone: a Team Head changes that on Availability. Every one of these is written in the history, with who did it.

## What it tells people

These are notifications in the [bell](/screens/notifications-bell), and pushes to the phones of people who turned them on. A push has the church's name as its title and the words below. No emails are sent.

| To whom | When | Words |
|---|---|---|
| Each person on today's rota who is not in (and people who said Yes, if that setting is on) | Once a day, when clocking in opens for them. Checked every minute, up to 30 minutes after opening. Only if the pin is set and the day's services are not over | **Clock in when you arrive — you are called for 08:30.** |
| Everybody who may approve, except the person asking | Somebody asks to be clocked in | The name, then **asks to be clocked in at 08:05 (the time they say they arrived) — 240 m from church.** or **— their phone gave no location.** |
| The person who asked | Their request is approved | **You are clocked in at 08:05 — approved by** the approver's name |
| The person who asked | Their request is declined | **Your request to be clocked in was declined by** the approver's name, and the reason |
| The people asked from [Settings › Clock In](/settings/clock-in#location-on-their-phones) | Somebody presses ask | **Please allow location for the app on this phone, so you can clock in on Sunday. Tap to see how.** |

Pressing the first four opens the Dashboard. The last one opens `/location`, and is marked read by itself once the phone allows location. Asking somebody again replaces the one they had not read.

## What is kept, and for how long

| Kept | Where | How long |
|---|---|---|
| Clock-ins: time, position, address, distance, call time, how | `clock_ins` | 28 days after the day, then deleted at night |
| Every change to a clock-in | `clock_in_history` | The same |
| Requests, with their notes and answers | `clock_in_requests` | The same |
| Who has had today's reminder | `clock_in_reminded` | 2 days |
| The church's pin, and who saved it | `clock_in_place` | Until it is changed. One row |
| Whether each person's phone allows location, and what kind of phone it is. Never where it is | `location_access` | Until the person is removed |

- The number of days is the setting **Clock-ins are kept for**. The clearing runs every night at 02:50 [UTC](/start/words#keeping-and-clearing).
- A removed clock-in cannot be brought back, but its time stays in the history, so it can be added again.
- When a person is removed from the app, their rows go with them.
- The page has no export. A person's own copy of their data has their clock-ins, the changes to them, their requests, and whether their phone allows location. See [exports](/data/exports).
- Being marked Present is kept by Availability, not here, and is not cleared by this.

The page also reads the rota, services, call times, teams and people. Tables: [clock-in](/database/clockin), [availability](/database/availability), [dashboard](/database/dashboard) and [notifications](/database/notifications). Jobs: [timed jobs](/database/timed-jobs).

:::note
The church's pin is also used, rounded to about 10 km, for the weather on the Dashboard of somebody whose phone does not share its location.
:::

## Settings that change this page

| Setting | Out of the box | Where | What it does |
|---|---|---|---|
| Where the church is | Not set | The top of this page | Without it nobody can clock in |
| **Counts as at church within** | 100 m | This page, and [Page by Page](/settings/page-by-page) | How far from the pin a phone may be |
| **Clock-in opens** | 5 minutes | Page by Page | How long before the call time the button and the reminder come |
| **A reading must be accurate to** | 50 m | Page by Page | How sure the phone must be |
| **Counts as late** | 30 minutes | Page by Page | What is red, and what each person's record counts |
| **People who said Yes clock in too** | Off | [Settings › Clock In](/settings/clock-in), and Page by Page | Whether a Yes with no rota role counts as due |
| **On my way** | On | The same two places | Whether people can tell their team when they will be there |
| **Clock-ins are kept for** | 28 days | Page by Page | How long everything on this page is kept, 1 to 365 days |
| Who sees the page, who approves | Owner and Admins, and Overwatch to see | Settings › Clock In, and [Access & Privileges](/settings/access-and-privileges) | |
| Overwatch's switch for this page | Open | [Settings › Overwatch](/settings/overwatch) | |
| Call times | 07:00 where none is set | The [Team Rota](/screens/team-rota) | When each person is due, so when they are late |
| Time zone | | [Settings › General](/settings/general) | What "today" and every time on the page mean |

## When something goes wrong

| What happens | What to do |
|---|---|
| Nobody has a **Clock in** button | Check there is a service today, that the pin is saved, and that it is within 5 minutes of the call time |
| **Location is blocked for this app.** | The steps for that phone are under the message. For another phone, tap the dot under the date and choose **Steps for every phone** |
| **Your phone could not find where it is. Check Location is turned on, step outside or near a window, and try again.** | As it says. If it still fails, **Ask to be clocked in** |
| **This browser cannot tell where it is.** | Open the app in Chrome or Safari, or ask to be clocked in |
| **Could not read where you are.** | The phone gave an error of another kind. Try again, then ask to be clocked in |
| **Could not clock you in. Try again.** | Usually no internet. Nothing was saved |
| **That request is not waiting any more.** | Another approver answered first, or the person took it back |
| **They have already clocked in that day.** | They got in another way while the request waited |
| **Somebody else has to answer your own request.** | Only the Owner may answer their own |
| **You cannot answer clock-in requests.** | The right was taken away while the page was open |
| **The postcode finder did not answer. Try again in a moment.** or **The address finder did not answer. Try again in a moment.** | An outside service is down. The pin can still be set with **Use where I am now**, or by dragging it |
| **Could not get a position. Try again, or find the church by postcode.** | The phone could not say where it is, or did not answer in 20 seconds |
| **Location is blocked for this app. Allow it in your browser or phone settings, or find the church by postcode.** | **Use where I am now** was pressed on a phone that has refused. Do either |
| **Could not search for that.** | Usually no internet. Try again |
| **Could not save where the church is.** | Nothing changed. Press save again |
| **Address not found** on a clock-in | The clock-in stands. Only its street name is missing |

## Where it lives in the code

- `frontend/src/pages/ClockInPage.tsx`
- `frontend/src/pages/LocationPage.tsx`
- `frontend/src/components/ClockInPlaceCard.tsx`
- `frontend/src/components/PlaceMap.tsx`
- `frontend/src/components/ClockInRequests.tsx`
- `frontend/src/components/ClockInPunctuality.tsx`
- `frontend/src/components/ArrivalChart.tsx`
- `frontend/src/components/ClockInPanel.tsx`
- `frontend/src/components/WhereAmIDot.tsx`
- `frontend/src/components/AllowLocation.tsx`
- `frontend/src/lib/clockIn.ts`
- `frontend/src/lib/clockInReading.ts`
- `frontend/src/lib/clockInPunctuality.ts`
- `frontend/src/lib/arrivalWords.ts`
- `frontend/src/lib/whereAmI.ts`
- `frontend/src/lib/locationPermission.ts`
- `frontend/src/lib/locationHelp.ts`
- `frontend/src/lib/locationAccess.ts`
- `supabase/functions/push-notify/index.ts`
- `supabase/migrations/0192_clocking_in_at_church.sql`
- `supabase/migrations/0194_asking_to_be_clocked_in_and_the_reminder.sql`
- `supabase/migrations/0226_clock_in_marks_only_the_teams_somebody_is_on.sql`
- `supabase/migrations/0227_everybody_on_a_team_can_clock_in.sql`
