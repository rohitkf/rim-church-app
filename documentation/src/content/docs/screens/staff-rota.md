---
title: Church Staff Rota
description: When the church's staff are down to work, what they worked, and their holidays and sick days, signed off a week at a time.
sidebar:
  order: 41
---

The Church Staff Rota is for the people the church employs, not for the volunteer teams. It keeps a list of the staff, a plan of each person's week, what they actually worked, and their holidays and sick days. Once a person's week is right, it is signed off and cannot be changed until the sign-off is taken back. The hours can be exported as a spreadsheet.

Its address is `/staff-rota`. In the menu it is **Staff Rota**, in the group **People & Guests**. The heading on the page is **Church Staff Rota**. If the church gives the page another name in [Settings › Menu](/settings/menu), the heading and the browser tab follow that name.

[Search](/screens/search) finds the page by words such as "timesheet", "hours worked", "holiday", "sick", "shifts", "wages" and "payroll".

Volunteers serving on a Sunday are on a different page: the [Team Rota](/screens/team-rota).

## Who can open it

One right decides: **Keep the church staff's rota and time sheets, and sign a week off**, key `staff.manage`. It is under **Church staff** in [Settings › Access & Privileges](/settings/access-and-privileges). There is no separate right to open the page, so whoever may open it may do everything on it.

| Who | Out of the box | Can the church change it |
|---|---|---|
| Owner | Yes | No, always yes |
| Admin | No | Yes |
| Overwatch | No | Yes, in the grid. [Settings › Overwatch](/settings/overwatch) does not open this page |
| Pastor | Yes | Yes |
| Team Head | No | Yes |
| Assisting Head | No | Yes |
| Team Coordinator | No | Yes |
| Team Member | No | Yes |
| Church Member | No | Yes |
| Signed out | No. They are asked to sign in | No |

- Each cell is either No or Yes for the whole staff. There is no "own team" choice, because staff do not belong to teams here.
- The right can also be given to one person by name, or to a team, with an end date if wanted. It can be refused to one person by name, though never to the Owner or an Admin. See [How rights work](/access/how-rights-work).
- An Admin starts with nearly every right in the grid. This one is different: it starts at No.

Putting the whole grid back to its defaults leaves an Admin's cell for this right at No.

**Both the page and the database hold this rule.** The menu hides the page from anybody without the right, and somebody who types the address is sent to the [Dashboard](/screens/dashboard). The database also refuses to read or change any of the three staff tables for anybody without the right.

A member of staff does not see their own hours here unless they hold the right. If they do hold it, they see everybody's.

## Who can do what

These are the settings out of the box. Every row has the same key, `staff.manage`.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| See the staff list, plans and hours | Yes | No | No | Yes | No | No | No | No | No |
| Add somebody to the staff | Yes | No | No | Yes | No | No | No | No | No |
| Change a name, job title or weekly hours | Yes | No | No | Yes | No | No | No | No | No |
| Take somebody off the list, or put them back | Yes | No | No | Yes | No | No | No | No | No |
| Plan a day, change it or take it off | Yes | No | No | Yes | No | No | No | No | No |
| Put down a holiday, a sick day or a day off | Yes | No | No | Yes | No | No | No | No | No |
| Fill in what was worked | Yes | No | No | Yes | No | No | No | No | No |
| Copy the plan of the week before | Yes | No | No | Yes | No | No | No | No | No |
| Sign a week off | Yes | No | No | Yes | No | No | No | No | No |
| Take a sign-off back, whoever signed it | Yes | No | No | Yes | No | No | No | No | No |
| Export the time sheets | Yes | No | No | Yes | No | No | No | No | No |

Somebody who is on the staff list and also holds the right keeps their own week in the same way as everybody else's.

## What is on the page

From top to bottom.

### The heading and the three buttons

Under the heading is one line: **When the church's staff are down to work, what they worked, and their holidays and sick days.**

| What you see | What it does | When it shows |
|---|---|---|
| **+ Add somebody** | Opens the sheet [Add to the staff](#add-to-the-staff) | Always |
| **Copy last week's plan** | Puts the plan of the week before onto the week shown, at once and without asking. See [Copying a week](#copying-a-week) | Once there is anybody in the staff list, on the list or off it. Greyed out while another press on the page is being saved |
| **Export** | Opens the sheet [Export the time sheets](#export-the-time-sheets) | Once there is anybody in the staff list |

The last two are also missing while a week is being read, and when it could not be read.

### Moving between weeks

A week runs from Monday to Sunday.

| What you see | What it does | When it shows |
|---|---|---|
| A left arrow | Goes to the week before. A screen reader says "The week before" | Always |
| The dates, such as **This week, 21–27 Dec** | Says which week is shown. The words **This week** are only on the current week. A year is added when it is not this year | Always |
| A right arrow | Goes to the week after. A screen reader says "The week after" | Always |
| **This week** | Goes back to the current week | Only on another week |

There is no limit on how far back or forward the arrows go. The page always opens on the current week and does not remember the week you last looked at. A page left open on the current week moves to the new week by itself when Monday comes, on the church's clock.

### While it loads, and when it cannot

| State | What you see |
|---|---|
| Loading | Three grey bars where the list will be. A screen reader says "Loading…" |
| It could not be read | A red strip saying why, or **Something went wrong loading this.**, with **Try again** and **Dashboard**. **Try again** reads **Trying…** while it asks |
| Nobody on the list | **Nobody is on the staff list yet.** and under it **Add somebody from the app, or write their name in. Then press a day to plan it.** |

### One person's week

Each member of staff has a card, in order of name. A card is shown for everybody on the list, and also for somebody taken off the list if they have anything down in the week shown.

Every card starts folded, so the page is a short list of names. Press a name to open that person's week, and press it again to fold it. Any number can be open at once. What is open stays open when you go to another week, and is forgotten when you leave the page.

#### The top of the card

| What you see | What it means or does |
|---|---|
| The person's name, with an arrow | Opens and folds their week: the days, the hours and the signing off. A screen reader says "(Name)'s week". The name is as it is kept on the staff list. After it may come a small sign: a green dot for "Online" or a grey ring for "Offline". It shows when the name matches the full name of one account, and the app is connected. A name that two accounts share has no sign |
| A line under the name | Their job title, if one was given |
| **No longer on the list** | They have been taken off the staff list, but have something down in this week |
| A line such as **37h 30m planned, 30h worked**, or **Nothing down yet** | What the week comes to. Only while the card is folded |
| **Signed off** (green), or a count such as **2 to fill in** (orange) | The week is signed off, or days that have come with nothing said about what was worked. A day still ahead is not counted. Only while the card is folded |
| **Details** | Opens [Their details](#their-details), whether the card is open or folded |

#### The seven days

In an open card. On a wide screen the days are seven columns. On a narrow one they are seven lines. Each has the short date, such as "Mon 21 Dec". The current day is in bolder type with the word **Today**.

| What you see on a day | What it means | What pressing it does |
|---|---|---|
| **+ Plan** in a dashed box | Nothing is down for that day | Opens the day's sheet, empty |
| Two times, such as "09:00 to 17:00" | A shift is planned | Opens that shift |
| A line such as "30m break" | The planned break. Not shown when there is none | Part of the shift |
| A green line with a tick, such as "Worked 09:00 to 17:20, 30m break" | What was worked is filled in | Part of the shift |
| An orange badge, **To fill in** | The day has come (today or earlier) and nobody has said what was worked | Part of the shift |
| A blue badge, **Holiday** | A holiday | Opens it |
| A red badge, **Sick** | A sick day | Opens it |
| A grey badge, **Day off** | A day the person does not work | Opens it |
| Grey words under any of these | The note written for that day | Part of the shift |

A day can hold more than one shift. They are listed in order of start time.

Times are written the way your own browser writes them, so one person may see "17:00" and another "5:00 PM" for the same shift.

When the week is signed off, none of this can be pressed. The shifts are plain boxes, and an empty day says **Nothing down** instead of **+ Plan**.

#### The hours

Under the days are three figures and a sentence.

| What you see | What it is |
|---|---|
| **Planned** | All planned shifts of the week added up, with breaks taken off |
| **Worked** | All that was filled in as worked, with breaks taken off |
| **Contracted** | The weekly hours in the person's details, or **Not set** |
| A sentence | How the week stands against the contract, such as **Planned 2h 30m under**, **Worked as contracted** or **Worked 1h over, with 1 holiday day and 1 sick day** |

The sentence reads **Nothing down yet** when the week is empty. There is no sentence for somebody with no weekly hours set, once something is down. See [How the hours are added up](#how-the-hours-are-added-up).

#### Signing off

| What you see | What it does | When it shows |
|---|---|---|
| **Sign off the week** (green) | Signs the week off for this person | When the week has something in it and is not signed off |
| A red box: **Fill in what was worked first:** and the days | Says which work days still need filling in. It goes as the days are filled in | After pressing **Sign off the week** too soon |
| A green badge with a tick, **Signed off** | The week is closed | When it is signed off |
| Words such as "By (name), Mon 28 Dec at 10:05" | Who signed and when, on the church's clock | When it is signed off |
| **Take the sign-off back** | Opens the week again, at once and without asking | When it is signed off |

### No longer on the list

A folded section at the foot of the page. It shows only when somebody has been taken off the list. It is closed each time the page opens, and pressing the heading opens it.

| What you see | What it does |
|---|---|
| **No longer on the list**, with a line such as **2 people. Their hours are kept.** | Opens or closes the section |
| A name | Somebody who used to be on the staff list |
| **Put back** | Puts them back on the list at once |

### Add to the staff

Opened by **+ Add somebody**. It rises from the bottom on a phone and sits in the middle on a wider screen.

| Field | Kind | Needed | Limits and rules |
|---|---|---|---|
| **Name** | A search box. The grey words in it are **Start typing their name** | Yes | From two letters on, it suggests up to six people who have an account, each marked **On the app** |
| **Not on the app? Add “…” by hand** | A line to press, with what was typed in it. It shows from two letters on | In place of choosing | Writes in somebody with no account, by the name typed |
| **Job title** | One line. The grey example is **Church administrator** | No | 120 characters |
| **Contracted hours a week** | A number of up to 6 characters. The grey example is **37.5** | No | From 0 to 100, with up to two decimals. A comma works as a point. The hint is **Leave it empty for somebody with no set hours.** |

Once somebody is chosen, the search box becomes an ordinary name box of up to 120 characters. It holds their name, which can still be changed. The hint under it is **On the app.** or **Written in by name.** The button **Choose somebody else** goes back to the search.

A name is tidied when you leave its box, and again as it is saved: extra spaces go and each word gets its capital, so "anne smith" becomes "Anne Smith".

The search box can also say:

| It says | Why |
|---|---|
| **Looking…** | The answer is slow |
| **You are offline, so names cannot be looked up.** | There is no signal |
| **Could not look that name up. Try again in a moment.** | The lookup failed |

The buttons are **Add** (it reads **Saving…** while it works) and **Cancel**. When it is saved, a message says **Added to the staff**.

What it says when something is wrong. The words come under the box and in a red list headed **Not saved yet:**, where each line takes you to its box:

| It says | Why |
|---|---|
| **Choose somebody, or write their name in.** | Nobody was chosen |
| **Give their name.** | The name box is empty |
| **Name can only have letters in it. Take out …** | A number or a sign is in the name. Spaces, hyphens, apostrophes and full stops are allowed |
| **Name has to start with a letter.** | It does not |
| **(Name) is on the list already.** | That account is already on the staff list |
| **(Name) was on the list before: put them back under No longer on the list.** | That account was taken off the list earlier. **Put back** is at the foot of the page |
| **Weekly hours are a number up to 100, such as 37.5.** | What was typed is not hours |

The check for the same person twice goes by account. Two people written in by hand may have the same name.

### Their details

Opened by **Details** on a card. It has the same fields as adding somebody, filled in, with two differences:

- The person cannot be swapped for somebody else. There is no **Choose somebody else**, so somebody written in by hand cannot be joined to an account from here.
- There is one more button, **Take off the list**, for somebody who is on it.

The button is **Save**, and a message says **Saved**. Changing the name here changes it on the staff rota only, not on their account. A new name on their account does not change it here either.

**Take off the list** asks first: **Take them off the staff list?** with the words **The hours already down for them are kept, and they can be put back.** The buttons are **Cancel** and **Take off**. A message then says **Taken off the list**. Changes typed in the sheet but not saved are not kept.

### The day's sheet

Opened by pressing a day or a shift. Its heading is the full date, and under it is the person's name. The day itself cannot be changed here: take the shift off and put it down on the other day.

| Field | Kind | Needed | Limits and rules |
|---|---|---|---|
| What the day is | Four choices: **Work**, **Holiday**, **Sick**, **Day off** | Yes. It starts at **Work** | Only **Work** has times |
| **The plan**: **Starts** | A time | Yes, for work | The box opens a sheet with hours and minutes in columns, in steps of five. Any minute can be typed |
| **The plan**: **Ends** | A time | Yes, for work | After the start, on the same day |
| **The plan**: **Break (minutes)** | A whole number of up to 3 digits. The grey example is **0** | No. Empty means none | 480 at most, and shorter than the shift |
| **Note** | One line | No | 300 characters. For any kind of day |
| **What was worked**: **Worked as planned** | A green button | No | Copies the plan into the worked boxes and saves everything in the sheet in one press. If the plan has something wrong with it, nothing is saved and the sheet says what |
| **What was worked**: **Started** | A time | Only when **Finished** is filled in | Can be emptied again with **No time** |
| **What was worked**: **Finished** | A time | Only when **Started** is filled in | After the start, on the same day |
| **What was worked**: **Break (minutes)** | A whole number of up to 3 digits | No. Empty means none | 480 at most, and shorter than the time worked. It is only kept when the times are filled in |

**What was worked** can be filled in on any day, one still to come included.

The sheet for choosing a time:

| What you see | What it does |
|---|---|
| Two columns, **Hour** and **Minute** | Press one of each. It opens at 09:00 when no time has been chosen |
| The time in large figures | What is chosen so far |
| **Or type it** | Takes a time in most ways people write one, such as 9.29, 0929 or 9:29pm. If it cannot be read, the sheet says **Type a time like 09.29, 9:29 or 21.45** and **Done** cannot be pressed |
| **Done** | Puts the time in the box. The Enter key in the typing box does the same |
| **Cancel** | Closes and leaves the box as it was |
| **No time** | Empties the box. Only for **Started** and **Finished**, once they have a time |

The buttons:

| Button | What it does | When it shows |
|---|---|---|
| **Save** | Saves the day. It reads **Saving…** while it works, and a message then says **Saved** | Always |
| **Cancel** | Closes without saving | Always |
| **Take off** | Asks **Take this off the rota?**, then removes the shift. If hours were filled in it adds **What was worked goes with it.** A message says **Taken off the rota** | For something already down |
| **+ Add another shift this day** | Opens an empty sheet for the same person and day, such as a morning and an evening meeting | For a saved work shift, while nothing in the sheet is unsaved |

What it says when something is wrong. As with adding somebody, the words come under the box and in a red list headed **Not saved yet:**.

| It says | Why |
|---|---|
| **Say when the shift starts.** / **Say when the shift ends.** | A planned time is missing |
| **Say when they started.** / **Say when they finished.** | Only one of the two worked times is filled in |
| **The end has to be after the start. Past midnight, put the rest down on the next day.** | The end is the same as the start, or before it |
| **That overlaps another shift that day.** | The person has another shift at that time. Planned times are held against planned times, and worked times against worked times. A shift may start exactly when the last one ends |
| **A break is in whole minutes, 480 at most.** | The break is not a whole number, or too long |
| **The break has to be shorter than the shift.** | The break takes up the whole shift |

Changing a work day to a holiday, a sick day or a day off and saving it removes its times and what was worked.

### Export the time sheets

Opened by **Export**. It says **A row for each day of each person, and a sheet of totals.**

| Field | Kind | Needed | Limits and rules |
|---|---|---|---|
| **First day** | A date | Yes | Starts at the Monday of the week shown |
| **Last day** | A date | Yes | Starts at the Sunday of the week shown. If it is before the first day the sheet says **The last day has to be on or after the first.** |

Each box opens a calendar. It has arrows for the month before and after, a **Month** and a **Year** list, the days, **Today** and **Cancel**. Pressing a day chooses it and closes the calendar.

**Export** makes the file and closes the sheet. The file then downloads. Somebody who may also email exports is asked first: see [Emailing a file](/data/exports#emailing-a-file). The button reads **Saving…** while it works. The file is called `staff-time-sheets-` with the two dates, and ends in `.xlsx`, which opens in Excel and other spreadsheet programs. If it fails the sheet stays open and says why, or **The spreadsheet could not be made.**

The file has two sheets:

| Sheet | What is in it |
|---|---|
| **Time sheet** | One row for each shift, holiday, sick day or day off: **Name**, **Day**, **What**, **Planned start**, **Planned end**, **Planned break (minutes)**, **Planned hours**, **Started**, **Finished**, **Break taken (minutes)**, **Hours worked**, **Note**, **Signed off by** |
| **Totals** | One row for each person: **Name**, **Job title**, **Contracted hours a week**, **Planned hours**, **Hours worked**, **Holiday days**, **Sick days**, **Shifts to fill in**, **Weeks signed off** |

- Hours are written as numbers a spreadsheet can add up: 7.5, not "7h 30m". They are rounded to two decimals.
- **Signed off by** has the signer's name on every row of a signed week, and is empty for a week that is not signed.
- Dates are written year first, such as 2026-12-21, and times on the 24-hour clock.
- Somebody off the list is included if they have anything down between the two dates. Everybody on the list is in **Totals**, even with nothing down.
- **Weeks signed off** counts every signed week that touches the dates chosen, so a week that is only partly inside them counts as one.

### Closing sheets, and messages

Any sheet closes with **Cancel**, the round **Close** button in the corner, a press outside it, or the Escape key. It does not ask first, and what was typed is lost. A question such as **Take this off the rota?** has no close button, but Escape, **Cancel** and a press outside all leave things as they were.

Short messages appear at the bottom of the screen. Each has a ring that counts down the seconds it has left. Press the ring or slide the message sideways to send it away sooner:

| Message | After |
|---|---|
| **Saved** | Saving a day, or somebody's details |
| **Added to the staff** | Adding somebody |
| **Taken off the list** / **Back on the list** | Taking somebody off, or putting them back |
| **Taken off the rota** | Removing a shift |
| **3 days copied from the week before.** (or **1 day copied from the week before.**) | Copying a plan |
| **Nothing to copy: no plan the week before, or everybody has something down already.** | Copying, when nothing could be copied |
| **Week signed off** | Signing off |
| **Sign-off taken back. The week can be changed.** | Taking a sign-off back |

## How it works

### From a plan to a signed week

```mermaid
flowchart TD
  A["Add somebody to the staff"] --> B["Plan their days, or copy the week before"]
  B --> C["The day comes: To fill in"]
  C --> D["Worked as planned, or type the real times"]
  D --> E{"Every work day filled in?"}
  E -->|"No"| F["The page names the days left"]
  F --> D
  E -->|"Yes"| G["Sign off the week"]
  G --> H["Nothing in the week can change"]
  H -->|"Take the sign-off back"| D
```

1. **Each person has their own week.** One person's week can be signed off while another's is still open.
2. **Only work days need filling in.** A holiday, a sick day or a day off never holds up a sign-off.
3. **A week needs something in it.** The button does not show on an empty week.
4. **The week does not have to be over.** What counts is that every work day in it is filled in.
5. **The database records who signed and when.** The name kept is the signer's name at that moment.
6. **A signed week is closed.** The database refuses to add, change or remove anything in it. The person's details can still be changed, and they can still be taken off the list.
7. **Taking a sign-off back** removes the record of it. Signing again makes a new one, with the new name and time.

```mermaid
stateDiagram-v2
  state "Empty" as Empty
  state "Planned" as Planned
  state "Filled in" as Filled
  state "Signed off" as Signed
  [*] --> Empty
  Empty --> Planned: A work day is put down
  Empty --> Filled: Only days away are put down
  Planned --> Filled: Every work day says what was worked
  Filled --> Planned: Another work day is added
  Filled --> Signed: Sign off the week
  Signed --> Filled: Take the sign-off back
```

### How the hours are added up

- A shift is its end less its start, less the break.
- A holiday, a sick day and a day off count as no hours. Holidays and sick days are named beside the balance, and do not make the contracted hours smaller. So somebody contracted for 16 hours who worked 8 and had one holiday reads **Worked 8h under, with 1 holiday day**.
- The balance goes by the **plan** until every work day is filled in, and by what was **worked** after that. The first word of the sentence says which.
- Two entries of the same kind on one day count as one holiday day or one sick day.
- Shifts stay inside one day. Work past midnight goes down as two shifts, one on each day.
- Times are the church's wall clock and carry no time zone. A shift that crosses the hour when the clocks change is counted as the clock faces read.

### Copying a week

**Copy last week's plan** copies from the week before the one **shown**, which is not always the last calendar week.

```mermaid
flowchart TD
  A["Copy last week's plan"] --> B{"Is the person on the list?"}
  B -->|"No"| X["Left out"]
  B -->|"Yes"| C{"Anything down already, or signed off, in the week shown?"}
  C -->|"Yes"| X
  C -->|"No"| D["Copy work shifts and days off"]
  D --> E["Same weekday, times, break and note"]
```

- Holidays and sick days are not copied, and nor is what was worked.
- Somebody with even one thing down in the week shown is left out altogether, so nothing is ever overwritten.
- The number in the message is the shifts and days off put down, for everybody together.
- If two people press it at the same moment, the second finds the week filled and copies nothing.

### Who is on the staff list

- A person comes from the app (they have an account) or is written in by name.
- One account can be on the list once.
- Being on the staff list gives nobody any right in the app.
- Nobody can be deleted from this page. They are taken off the list, and their hours stay.
- If somebody's account is removed from the app, they stay on the staff list under the name kept there, with their hours. The link to the account goes.

### Live changes

When somebody else changes the staff list, a shift or a sign-off, the page reads itself again within a moment, without a refresh. See [Live updates](/database/live-updates).

## What it tells people

Nothing. This page sends no notification, no phone push and no email. A member of staff is not told that they were added, planned, put down as sick or signed off. The church tells its staff in its own way, for example by sending the exported file. Emailing it from the app is the only email that starts here, and it goes to the addresses typed in by whoever exports it.

## What is kept, and for how long

| Table | What it holds |
|---|---|
| `church_staff` | One row for each member of staff: the name, the link to their account if they have one, job title, weekly hours, and whether they are on the list |
| `staff_shifts` | One row for each shift, holiday, sick day or day off: the plan, the note and what was worked |
| `staff_weeks` | One row for each signed week of each person: who signed it and when |

The page also reads names from `profiles` when you search for somebody to add. The tables are described in [Staff and guests](/database/staff-guests).

- **Nothing is deleted by itself.** No timed job clears these tables and no setting gives them an age limit. They stay until somebody removes them.
- **Taking a shift off is final.** It does not go to [Recently deleted](/data/recently-deleted), and there is no Undo.
- **Taking somebody off the list can be undone** with **Put back**.
- **A sign-off taken back can be signed again**, but the earlier name and time are gone.
- **There is no history of changes.** The page shows the shift as it is now, not what it was before.
- **It can be exported** as a spreadsheet for any dates, with **Export**.

## Settings that change this page

| Setting | Where | What it does here |
|---|---|---|
| **Keep the church staff's rota and time sheets, and sign a week off** (`staff.manage`) | [Settings › Access & Privileges](/settings/access-and-privileges), under **Church staff** | Who can open the page and do everything on it |
| **The church's time zone** | [Settings › General](/settings/general) | Which day is today, when a new week begins, and the time shown on a sign-off |
| **A message stays for** | [Settings › General](/settings/general) | How long the short messages stay, from 2 to 20 seconds. It starts at 3. A message that something failed stays at least 6 |
| The page's name and place in the menu | [Settings › Menu](/settings/menu) | What the page is called and where it is in the menu |

The first day of the week, the 480 minute limit on a break and the 100 hour limit on a week are fixed in the app.

## When something goes wrong

| It says | Why | What to do |
|---|---|---|
| **No signal. This is waiting, and saves when the signal is back. Keep the app open.** | You pressed save with no signal | Leave the app open. Closing it loses the change |
| **The signal is back, and what was waiting is saved.** | The held change has gone through | Nothing |
| **The signal is back, but a change that was waiting did not save. Check it and try again.** | The held change was refused, or failed. With several it says how many | Look at the week, and put the change in again |
| **Could not reach the server. Check your connection and try again.** | The request got no answer | Try again. The sheet stays open with what you typed |
| **The server took too long to respond. Check your connection and try again.** | A slow connection | Try again. Pressing again within ten minutes, with nothing changed, does not add the same person or shift twice |
| **That week is signed off. Take the sign-off back to change it.** | Somebody signed the week while you had the day open | Take the sign-off back, then change the day |
| **Fill in what was worked each day before signing the week off.** | A work day was added or changed just before you signed | Fill it in, then sign |
| **That is no longer there. Somebody else may have removed it.** | The shift you were changing has been taken off | Close the sheet and look again |
| **That already exists.** | Somebody else has just added the same account to the staff | Close the sheet. They are on the list |
| **You don't have permission to do that.**, or **The staff rota is not yours to change.** when copying a week | Your right was taken away while the page was open | Ask the Owner |
| **The plan could not be copied.** | The copy failed for another reason | Try again. Nothing was put down |
| **They could not be put back.** | Putting somebody back on the list failed | Try again |
| **The week could not be signed off. Check that every work day says what was worked, then try again.** | The sign-off failed for another reason | Check the days, then try again |
| **The sign-off could not be taken back.** | It is still signed off | Try again |
| **That could not be saved. If the week has just been signed off, take the sign-off back first.** | A day could not be saved | As it says |
| **That could not be saved.** | Somebody's details could not be saved | Try again |

An Admin with this right also sees the database's own words. They come under the message, or in place of one that only says that something could not be done.

More to know:

- **With no signal** a week already on the screen can still be read. Another week cannot be read until the signal is back. **Export** needs a signal too: it is not held, and says **Could not reach the server. Check your connection and try again.**
- **Two people changing the same shift.** The page does not lock a shift while somebody has it open. The last save is the one kept.
- **Two people signing the same week.** The first is recorded. The second is told **Week signed off** as well, and the page then shows the first name.
- **A change is refused and the page looks different.** After a press on the page itself, whether it worked or not, the week is read again, so what you see is up to date.

## Where it lives in the code

The page and its parts:

- `frontend/src/pages/StaffRotaPage.tsx`
- `frontend/src/components/StaffPersonForm.tsx`
- `frontend/src/components/StaffShiftEditor.tsx`
- `frontend/src/components/FormSheet.tsx`
- `frontend/src/components/PersonPicker.tsx`
- `frontend/src/components/DateTimeFields.tsx`
- `frontend/src/components/PutRight.tsx`
- `frontend/src/components/ConfirmAction.tsx`
- `frontend/src/components/QueryState.tsx`
- `frontend/src/components/Named.tsx`
- `frontend/src/components/PageGate.tsx`

The rules it follows:

- `frontend/src/lib/staffRota.ts` (hours, checks, saving, the spreadsheet)
- `frontend/src/lib/personName.ts` (how a name is tidied)
- `frontend/src/lib/writeWorkbook.ts` (makes the file)
- `frontend/src/lib/pageOpening.ts` and `frontend/src/lib/pageAccess.ts` (who may open the page)
- `frontend/src/lib/permissions.ts` and `frontend/src/lib/permissionMatrix.ts` (the right)
- `frontend/src/lib/liveTables.ts` and `frontend/src/lib/useLiveData.ts` (live changes)
- `frontend/src/lib/saveOnce.ts` (a save sent twice is done once)
- `frontend/src/lib/heldSaves.ts` (a save made with no signal)
- `frontend/src/lib/humanError.ts` (the words when something is refused)

The tests:

- `frontend/src/pages/StaffRotaPage.test.tsx`
- `frontend/src/lib/staffRota.test.ts`

In the database:

- `supabase/migrations/0418_the_staff_have_a_rota_and_a_time_sheet.sql`
- Functions: `staff_copy_week`, `staff_week_stamp`, `staff_shift_week_open`, `expense_person_name`, `may`
