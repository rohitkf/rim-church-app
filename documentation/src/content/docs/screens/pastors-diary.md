---
title: Pastor's Diary
description: The Pastor's own week of appointments and free time, and where anybody else asks for a time to meet.
sidebar:
  order: 49
---

The Pastor's Diary is two pages at one address. For whoever keeps a diary, it is their week, hour by hour: when they are free, when they are not to be disturbed, and their appointments. For everybody else it shows only the free time, in green, and lets them ask for a meeting in it. The keeper says yes or no. A yes puts the meeting in the diary.

Its address is `/diary`. In the menu it is **Pastor's Diary**, in the group **Pastoral Care**. If the church gives the page another name in [Settings › Menu](/settings/menu), the heading and the browser tab follow that name. [Search](/screens/search) finds it by words such as "appointments", "availability" and "schedule".

If it cannot wait for free time, ask for a call on [Call Requests](/screens/call-requests). What is on in the church as a whole is in the [Calendar](/screens/calendar).

The **keeper** of a diary, below, is the person whose diary it is.

## Who can open it

There is no separate right to open the page. It opens to the Owner, and to anybody who holds at least one of these three rights, all rows in [Settings › Access & Privileges](/settings/access-and-privileges).

| Right, in the grid's words | Short name | Key |
|---|---|---|
| Keep a diary of their own: appointments, and when they are free or unavailable | Keep a diary | `diary.keep` |
| Open and change the diary of whoever keeps one | Open others' diaries | `diary.others` |
| See when a diary's keeper is free, and ask for a time to meet | Ask for time in a diary | `diary.book` |

| Who | Which page they see | Keep a diary | Open others' | Ask for time | Can the church change it |
|---|---|---|---|---|---|
| Owner | The diary | Yes | Yes | Yes | No, always yes |
| Admin | The diary | Yes | Yes | Yes | Yes |
| Overwatch | The free time | No | No | Yes | Yes |
| Pastor | The diary | Yes | No | Yes | Yes |
| Team Head | The free time | No | No | Yes | Yes |
| Assisting Head | The free time | No | No | Yes | Yes |
| Team Coordinator | The free time | No | No | Yes | Yes |
| Team Member | The free time | No | No | Yes | Yes |
| Church Member | The free time | No | No | Yes | Yes |
| Signed out | None. They are asked to sign in | No | No | No | No |

- Each cell is Yes or No for the whole church. Any of the three can also be given to one person by name, or to a team.
- Somebody who keeps a diary, or opens other people's, gets the diary. The page for asking for time is for those who do neither.
- Take **Ask for time** away from somebody who holds neither of the others, and the page leaves their menu.

**The database holds these rules, not only the page.** A diary is read and changed only by its keeper and by whoever may open others' diaries, and only while the keeper still holds **Keep a diary**. Somebody asking for time is sent the free times and nothing else: no titles, places, notes or names ever reach their phone.

:::note
The Owner's own diary is the Owner's alone. Nobody else can open it, whatever rights they hold. People can still ask the Owner for time, if the Owner marks any free.
:::

## Who can do what

These are the settings out of the box.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Key |
|---|---|---|---|---|---|---|---|---|---|---|
| Keep a diary: add, change and delete in it | Own only | Own only | No | Own only | No | No | No | No | No | `diary.keep` |
| Open and change another keeper's diary | Yes | Yes, but never the Owner's | No | No | No | No | No | No | No | `diary.others` |
| Say yes or no to a request for time | Yes | Yes, but never the Owner's | No | Own only | No | No | No | No | No | `diary.keep` for one's own, `diary.others` for another's |
| See when a keeper is free, and ask for time | No, they see the diary | No, they see the diary | Yes | No, they see the diary | Yes | Yes | Yes | Yes | Yes | `diary.book` |
| Cancel a request or a meeting they asked for | No, they see the diary | No, they see the diary | Own only | No, they see the diary | Own only | Own only | Own only | Own only | Own only | none needed |
| Put back something deleted from a diary | Yes | Yes, but never the Owner's | No | Own only | No | No | No | No | No | `diary.keep` for one's own, `diary.others` for another's |

## What is on the page: the diary

### The top

The heading is **Pastor's Diary**. The line under it says whose diary it is.

| Whose | The line |
|---|---|
| One's own | "Your own diary. Mark when you are free and people can ask for a time in it; only you, the Owner and the Admins see the rest." |
| The Owner's own | "Your own diary. Mark when you are free and people can ask for a time; nobody sees anything else of it." |
| Somebody else's | The keeper's name, then: "Only they, the Owner and the Admins see it; what you add says you added it. Others see only when they are free, to ask for a time." |
| Nobody's | "Nobody keeps a diary yet." and who could |

**Whose diary** is a list for whoever may open others' diaries. It has every keeper by name, then **My own** for somebody who keeps one too. The list is not there when there is nobody else to choose. The page starts at the first name in it, and does not remember the choice between visits. Admins keep a diary out of the box, so their names are in the list as well as the Pastor's.

### Now

A strip says what the keeper is doing at this moment, and until when. If two things overlap, time away counts first, then an appointment, then free time. With nothing on, it says **Nothing on** and what comes next, today or tomorrow.

**Add to the diary** opens the form for an hour today, starting at the next whole hour. Very early in the day, before 6, it starts at 9 in the morning instead, and it never starts later than 9 in the evening.

### Asking for your time

An orange tile, there only when somebody has asked and is waiting. Its heading counts them, such as "One person is asking for your time". With more than one, it adds: "In the order they asked. Each sees their place in the queue."

Each line has the person's name, when they want to meet, how, and what it is about. **Answer** opens the answer form.

### The week

| What you see | What it does |
|---|---|
| Two arrows | The week before and the week after. A week starts on Monday |
| "This week", or the first and last date | Which week it is |
| **Back to this week** | Goes back. There only on another week |
| A date at the top of a day | Press it to add something on that day, starting at 10 in the morning, or at the next whole hour when it is today. Today's is marked |
| The line under the dates | Things that last all day, and the church's own services and events, each beginning "Church". Those are only shown here, and are changed on the [Calendar](/screens/calendar) or the [Service Planner](/screens/service-planner) |
| The hours | All 24, in half-hour lines. The week opens at about 7 in the morning, or earlier if something starts earlier. On a phone it opens at today |
| A red line | The time now |
| A coloured block | Something in the diary. Press it to change it |

| Colour | Meaning |
|---|---|
| Green | **Free: people can ask for a time** |
| Red | **Unavailable** |
| Blue | **Appointment or meeting** |
| Orange, with a dashed edge | **Somebody asking**. Press it to answer |

A block shows its title and time. Under that is "Booked by" and a name for a meeting somebody asked for, or else the place, or else "Added by" and who it was, when it was not the keeper who added it. A request still waiting has the person's name and "asks", with how they want to meet under it. Things at the same time stand side by side, and free time is drawn behind them.

To add something, drag down a day. On a phone, press and hold first, for about a third of a second, then drag. The times chosen show as you go, and a phone that can gives a short buzz when the drag begins. A single click or tap marks one hour. The page says it too: "Drag down a day to add free time, time away or an appointment — on a phone, press and hold first, then drag. Press anything in the diary to change it."

### Adding or changing something

The form is titled **Add to the diary**, or **Change** and the title.

| Field | Kind | Needed | Limits and messages |
|---|---|---|---|
| **It repeats. Which ones?** | **Only this one** and the day, **This one and every one after it**, or **Every one of them** | Only when changing something that repeats | Starts at **Only this one**. On the first day of a repeat, **Every one of them** is left out, because the second choice is already all of them |
| **What it is** | **Appointment**, **Unavailable** or **Free** | Yes | Starts at **Free** |
| **All day** | Switch | No | Takes the two times away |
| **Day**, or **From** and **To** when it lasts all day | Dates | Yes | "Choose the day.", "The last day cannot be before the first." |
| **Starts** and **Ends** | Times | Yes, unless all day | "The end has to be after the start." |
| **Repeats** | **Doesn't repeat**, **Every day**, **Every weekday (Monday to Friday)**, every week on that day, or every two weeks on that day | No | With **Only this one** there is a line instead: "Only this day changes. The others stay as they are." |
| **Stops repeating** | **On a date**, or **Never: no end date** | When it repeats | |
| **Until** | Date | When it stops on a date | Starts 13 weeks on. "Choose the last day it repeats, after the first." |
| **What** | Text | For an appointment. For the other two it is **What (if you like)** | At most 120 letters. "Say what the appointment is." Left empty, the other two are called **Free** or **Unavailable** |
| **Where (if it matters)** | Text | No | At most 120 letters |
| **Notes, for you** | Text | No | At most 2,000 letters. Whoever can open the diary can read them |

Each kind has a line that says what it means.

| Kind | Meaning on the form |
|---|---|
| **Free** | "Free to meet: people can ask for a time in it." |
| **Unavailable** | "Not to be disturbed: nobody can ask for a time in it." |
| **Appointment** | "Something on: a visit, a meeting." |

One entry lasts at most 31 days, and one with times begins and ends on the same day. If something is missing, a red box, **Not saved yet:**, lists it.

The buttons are **Add to the diary** or **Save the changes** (**Saving…** while it works), **Cancel**, and **Delete** when changing something. Escape, the cross in the corner and a click outside close it without saving. Afterwards a short message says **Free time added**, **Unavailable added**, **Appointment added** or **Changed**.

### Deleting

**Delete** always asks first. What it asks depends on which ones were chosen at the top of the form.

| Chosen | The question | The button | Afterwards |
|---|---|---|---|
| Only this one | "Only that day goes. The others stay as they are." | **Take it out** | **Taken out**, with **Undo** for at least 10 seconds |
| This one and every one after it | "That day and every one after it go. Earlier ones stay." On the first day of the repeat there are no earlier ones, so it is the row below | **End it there** | **Ended**, with **Undo** for at least 10 seconds |
| Everything, or something that does not repeat | "It is taken out of the diary.", or "Every time it repeats is taken out of the diary.", and for how many days it can be put back | **Delete it** | **Deleted**, with **Undo** for at least 10 seconds. After that it is in **Recently deleted** |

For a meeting somebody asked for, the question also says that they are told it is cancelled, and told it is on after all if it is put back.

One day taken out of a repeat, or a repeat ended early, does not go to Recently deleted. Once **Undo** has gone, open the entry and change when it repeats.

### Answering somebody

The form is headed with the person's name and "asked to meet". It shows when, how, and what it is about.

| Part | What it does |
|---|---|
| **A word back (if you like)** | At most 500 letters. The person is sent the first 120 and can read all of it on this page |
| "Yes puts it in the diary and blocks the time. Anybody else waiting on the same time is told it has gone." | Always there |
| **Yes, meet them** | Adds an appointment, "Meeting with" and their name, with how they meet under **Where** and what it is about under **Notes, for you**. Then **In the diary** |
| **Can't** | Says no. Then **Declined** |

There is no **Cancel** here. Escape or a click outside closes the form without answering.

### Recently deleted

A folded card at the foot, there only when something is in it. Each line has the title and date, when it was deleted and by whom, and until when it is kept. **Put back** returns it to the diary, and a meeting somebody booked is booked again. **Delete for good** asks first: "The entry goes. It cannot be put back after this."

## What is on the page: asking for time

### The top

The line under the heading is "See when", the keeper's name, "is free, and ask for a time to meet. They say yes or no; a yes puts it in their diary, and you are told."

If nobody has marked any time free, the page says "Nobody has free time to ask for just now." and "When the Pastor marks time free, it shows here. If it can't wait, ask for a call." The last words are a link to [Call Requests](/screens/call-requests).

**Whose diary** is there when more than one keeper has free time.

### Your requests

Every request still to come, and those whose time was in the last 30 days. Each is headed "With" and the keeper's name.

| Label | Meaning |
|---|---|
| **Waiting for an answer** (orange) | The keeper has not said yes or no |
| **Booked** (green) | They said yes |
| **Not possible** (red) | They said no, or gave the time to somebody else |
| **Cancelled** (grey) | Either side cancelled it |
| **Not answered in time** (grey) | The time passed before the keeper answered |

Under the label are when, how, what it is about, and the keeper's word back. A waiting request also says its place in the queue, such as "1st in the queue: nobody asked before you" or "2nd in the queue: 1 person asked before you". If somebody ahead asked for the same time, it says so: "Somebody ahead of you asked for the same time. If they are given it, you are told, and you can ask for another." It never says who.

**Cancel** is there while a request waits, and on a booked meeting until it begins. It asks **Cancel the request?** or **Cancel the meeting?** and says that the keeper is told, and for a meeting, "It comes out of their diary." The button is **Cancel it**, and the message afterwards is **Cancelled**.

### The week of free time

The same grid as the diary, with only these blocks in it.

| Block | Meaning |
|---|---|
| Green, **Free** | Time that can be asked for |
| Orange, dashed, **You asked** | One's own request, waiting |
| Blue, **Your meeting** | One's own meeting, booked |
| Grey, dashed, **Asked**, "by somebody else" | Somebody else has asked for it. It can still be asked for |
| Grey, solid, **Taken**, "by somebody else" | Somebody else has been given it |

The arrows go from this week to six weeks ahead. Tap a green time to ask for an hour from there, or for what is left of the free time when that is less. Drag down it for longer, up to two hours. On a phone, press and hold before dragging. The form that opens lets both the start and the length be changed, down to five minutes. Outside the green, a message says "Choose a time in the green: that is when they are free." A week with none says "No free time this week. Try the week after."

### Asking for a meeting

The form is titled "Ask", the keeper's name, "for a meeting". Under that are the day and the hours they are free.

| Field | Kind | Needed | Limits and messages |
|---|---|---|---|
| **From** | A list of start times: where the free time begins, then each quarter of an hour | Yes | |
| **For** | 5, 10, 15, 30 or 45 minutes, an hour, 1.5 hours or 2 hours | Yes | Only what fits in the free time |
| **How** | **In person**, **By phone** or **By video call** | Yes | Starts at **In person** |
| **What it is about** | Text | Yes | 3 to 500 letters. "Say what it is about, in a few words." |

If somebody has already asked for that time, the form says: "Somebody else has already asked for this time. You can still ask for it: yours waits behind theirs, and if they are given it you are told." Where it can, it offers up to three others under "Or choose a time nobody has asked for:".

The form also says the limits: "You can have one request waiting at a time, and up to two meetings booked ahead."

**Ask for this time** sends it, and reads **Sending…** while it does. **Cancel** closes the form. The message afterwards is **Asked.** and that the keeper is told.

### While it loads, and what it remembers

This goes for both pages. Loading is three grey bars. If the diary cannot be read, a red strip gives the reason, with **Try again** and a link to the **Dashboard**. Every visit opens at this week, and nothing is remembered. The page keeps itself up to date, so a new request or an answer appears without reloading, and the red line moves on each minute.

## How it works

### Free time

What can be asked for is every entry marked **Free**, less anything marked **Unavailable**, less appointments, less meetings already booked. So a Pastor can mark every Tuesday morning free once, and one appointment in it takes only its own time away.

Repeating entries keep their time by the clock. Ten in the morning stays ten in the morning when the clocks change.

### A request for time

```mermaid
stateDiagram-v2
  state "Waiting for an answer" as waiting
  state "Booked" as booked
  state "Not possible" as declined
  state "Cancelled" as cancelled
  [*] --> waiting: Somebody asks for a free time
  waiting --> booked: Keeper says yes
  waiting --> declined: Keeper says no
  waiting --> declined: Time given to somebody else
  waiting --> cancelled: Asker cancels
  booked --> booked: Keeper moves it
  booked --> cancelled: Asker cancels before it begins
  booked --> cancelled: Keeper deletes it from the diary
  cancelled --> booked: Keeper puts it back
```

| Limit | How much |
|---|---|
| Shortest and longest meeting | 5 minutes to 2 hours |
| Soonest | 2 hours ahead |
| Furthest | 42 days, which is six weeks |
| Requests waiting with one keeper | 1 |
| Meetings booked ahead with one keeper | 2 |
| Requests in any 7 days, to all keepers together | 6 |

These numbers are fixed. There is no setting for them.

- **First come does not decide.** Several people can ask for the same time. The keeper sees them in the order they asked and says yes to whichever they like. Everybody else who asked for an overlapping time is told no at that moment.
- **A yes is checked again.** If the diary has filled since, or the time has passed, the yes is refused with the reason.
- **Moving a booked meeting** in the diary moves it for the person who asked, and they are told the new time.
- **A request nobody answers** stops waiting once its time has passed. It leaves the keeper's list, shows as **Not answered in time** to whoever asked, and does not stop them asking the same keeper again. Nobody is told.

## What it tells people

Each of these is a line in the [bell](/screens/notifications-bell) and a [message to the phone](/messages/phone-push), with the same words under the church's name. Pressing it opens this page. No emails are sent.

| When | Who is told | What it says |
|---|---|---|
| Somebody asks for time | The keeper | The person's name, "asked to meet you", when, and what it is about |
| The answer is yes | Whoever asked | The keeper's name, "will meet you", when, how, and the word back |
| The answer is no | Whoever asked | The keeper's name, "can't meet", when, and the word back, or "Choose another free time." |
| The time was given to somebody else | Everybody else waiting on it | The keeper's name, "can't meet", when, "that time was given to somebody else. Choose another free time." |
| The asker cancels a booked meeting | The keeper | The person's name, "cancelled the meeting", and when |
| The asker cancels a request | The keeper | The person's name, "no longer needs to meet", and when |
| A booked meeting is deleted from the diary | Whoever asked, unless it is already over | The keeper's name, "cancelled your meeting", and when |
| A deleted meeting is put back | Whoever asked, unless it is already over | The keeper's name, "put your meeting back: it is on after all", and when |
| A booked meeting is moved | Whoever asked | The keeper's name, "moved your meeting to", and the new time |

Only the keeper is told of a new request. Admins who can open the diary see it here, but are not sent anything. If one of them answers it, the keeper is not told. There is no reminder before a meeting. Nobody is told when an ordinary entry is added, changed or deleted, not even the keeper when somebody else did it. The block says who added it.

## What is kept, and for how long

| Table | What it holds | How long |
|---|---|---|
| `diary_entries` | Everything in a diary: what, when, where, notes, how it repeats, and who added it | Until it is deleted |
| `diary_bookings` | Every request for time: who asked, when, how, what it is about, and the answer | For good |
| `recycle_bin` | Entries somebody deleted | 30 days out of the box |

- Nothing here is cleared by itself. Past appointments and past requests stay.
- If somebody's account is removed, their diary goes with it, and so do the requests they made and the requests made to them.
- A deleted entry can be put back for as many days as [Settings › General](/settings/general) says, from 1 to 90.
- A meeting the asker cancelled leaves the diary and does not go to Recently deleted.
- Putting back a booked meeting that was deleted books it again, and the person is told it is on after all. If somebody else has been given that time since, it is not put back until theirs is moved. A meeting deleted before 27 December 2026 returns to the diary only: let the person know, or have them ask again.
- A diary entry in Recently deleted goes for good when its keeper's account is removed.
- There is no export, and no link to another calendar.

The tables are described in [Pastoral tables](/database/pastoral).

## Settings that change this page

| Where | What it changes |
|---|---|
| [Settings › Access & Privileges](/settings/access-and-privileges) | Who keeps a diary, who opens others', and who may ask for time |
| [Settings › General](/settings/general) | How many days a deleted entry can be put back, how long a message stays on screen, and the church's time zone, which sets the clock for repeats and for the times in messages |
| [Settings › Menu](/settings/menu) | The page's name and place in the menu |

The page has no room of its own in Settings.

## When something goes wrong

| Message | Why | What to do |
|---|---|---|
| "Something else is in the diary then. Decline it, or move what is there first." | The time has filled since they asked | Move or delete what is there, or press **Can't** |
| "That time has passed." | The meeting would have begun already | Press **Can't**, with a word back |
| "That request has been answered already." | Somebody else with the diary open answered first | Nothing |
| "You already have a request waiting with" and a name | One request at a time with each keeper | Wait, or cancel the one that waits |
| "You already have two meetings booked with" and a name | Two ahead is the most | Ask again once one has happened |
| "You have asked six times this week. Try again in a few days." | Six requests in 7 days | Wait, or [ask for a call](/screens/call-requests) |
| "That time isn't free in", a name, "diary any more. Choose another." | The keeper changed the diary meanwhile | Choose another time |
| "Ask at least two hours ahead." | Too soon | Choose a later time, or [ask for a call](/screens/call-requests) |
| "That can't be cancelled now." | The meeting has begun, or it is over already | Nothing |
| "It could not be put back. Open the entry and change when it repeats." | **Undo** did not work on one day of a repeat | Do as it says |
| "Could not reach the server. Check your connection and try again." | No signal | Nothing was saved. Try again once there is signal |
| "It could not be saved.", "It could not be deleted.", "It could not be answered.", "It could not be sent.", "It could not be cancelled." | Something failed and the app has no better words for it | Try again. The form is still open |
| "Nothing here is open to you." | The person's rights to this page were taken away | Ask the Owner |

If nobody can find any free time, check that the keeper has marked time **Free** in the next six weeks. A diary with only appointments in it offers nothing.

## Where it lives in the code

- `frontend/src/pages/PastorDiaryPage.tsx`
- `frontend/src/components/DiaryWeekGrid.tsx`
- `frontend/src/components/DiaryEntrySheet.tsx`
- `frontend/src/components/DiaryBookingParts.tsx`
- `frontend/src/components/RecentlyDeleted.tsx`
- `frontend/src/lib/pastorDiary.ts`
- `frontend/src/lib/diaryBookings.ts`
- `frontend/src/lib/diaryGrid.ts`
- `frontend/src/lib/churchDiary.ts`
- `frontend/src/lib/churchEvents.ts`
- `frontend/src/lib/pageOpening.ts`
- `frontend/src/lib/permissions.ts`
- `supabase/migrations/0354_a_pastors_diary.sql`
- `supabase/migrations/0357_admins_take_calls_and_see_the_diary_and_askers_delete_requests.sql`
- `supabase/migrations/0362_book_time_in_the_pastors_diary.sql`
- `supabase/migrations/0375_one_day_of_a_repeating_diary_entry.sql`
- `supabase/migrations/0382_a_repeat_with_no_last_day_and_the_time_others_asked_for.sql`
