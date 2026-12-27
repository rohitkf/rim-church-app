---
title: Call Requests
description: Where anybody asks the Pastor to call them back, and where those calls are taken, handed out, reported on and closed.
sidebar:
  order: 48
---

Call Requests is for somebody who needs to talk to the Pastor and cannot get through. They say what it is about, which number to ring, how soon, and when they can take a call. The Pastor is told at once, and either rings or hands the call to somebody else. Whoever rings writes a short report, and the Pastor reads it and closes the request.

Its address is `/calls`. In the menu it is **Call Requests**, in the group **Pastoral Care**. If the church gives the page another name in [Settings › Menu](/settings/menu), the heading and the browser tab follow that name. [Search](/screens/search) finds it by words such as "phone", "ring", "callback" and "urgent".

To ask for a meeting instead of a call, see the [Pastor's Diary](/screens/pastors-diary).

## Who can open it

There is no separate right to open the page. It opens to the Owner, and to anybody who holds at least one of these four rights, all of them rows in [Settings › Access & Privileges](/settings/access-and-privileges).

| Right, in the grid's words | Short name | Key |
|---|---|---|
| Ask the Pastor to call them back | Ask for a call | `calls.ask` |
| See every call request, be told the moment one comes, and deal with it | Take calls | `calls.take` |
| Hand a call request to somebody, read the reports, and close a request or ask for a follow-up | Oversee calls | `calls.oversee` |
| Be handed a call request: ring the person, and report back | Make the calls they are handed | `calls.help` |

Everybody may ask out of the box, so everybody who is signed in can open the page.

| Who | Opens it | Ask | Take | Oversee | Be handed one | Can the church change it |
|---|---|---|---|---|---|---|
| Owner | Yes | Yes | Yes | Yes | Yes | No, always yes |
| Admin | Yes | Yes | Yes | Yes | Yes | Yes |
| Overwatch | Yes | Yes | No | No | No | Yes |
| Pastor | Yes | Yes | Yes | Yes | Yes | Yes |
| Team Head | Yes | Yes | No | No | No | Yes |
| Assisting Head | Yes | Yes | No | No | No | Yes |
| Team Coordinator | Yes | Yes | No | No | No | Yes |
| Team Member | Yes | Yes | No | No | No | Yes |
| Church Member | Yes | Yes | No | No | No | Yes |
| Signed out | No. They are asked to sign in | No | No | No | No | No |

- Each cell is Yes or No for the whole church. There is no "own team" choice.
- Any of the four can also be given to one person by name, or to a team. **Make the calls they are handed** has a list of its own in [Settings › Call Requests](/settings/call-requests).
- Take **Ask for a call** away from somebody who holds none of the others, and the page leaves their menu.

The page decides what to show, and the database holds the same rules underneath. A request is only ever read by whoever asked, whoever has it to call, and whoever takes or oversees calls. Every step goes through the database, which refuses one that is not that person's to take.

## Who can do what

These are the settings out of the box. "Own only" means a request that person made. "If handed one" means nothing happens until the church gives that person **Make the calls they are handed** and somebody hands them a request.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Key |
|---|---|---|---|---|---|---|---|---|---|---|
| Ask for a call | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | `calls.ask` |
| Follow a request, or withdraw it while it is open | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | `calls.ask` |
| Delete a request | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | `calls.ask` |
| See everybody's requests | Yes | Yes | No | Yes | No | No | No | No | No | `calls.take` or `calls.oversee` |
| Say **I'll call** | Yes | Yes | No | Yes | No | No | No | No | No | `calls.take` or `calls.oversee` |
| **Called** or **Couldn't reach** on any request | Yes | Yes | No | Yes | No | No | No | No | No | `calls.take` or `calls.oversee` |
| **Called** or **Couldn't reach** on a request handed to them | Yes | Yes | If handed one | Yes | If handed one | If handed one | If handed one | If handed one | If handed one | `calls.help` |
| Close a request without calling | Yes | Yes | No | Yes | No | No | No | No | No | `calls.take` or `calls.oversee` |
| Hand a request to somebody, or take it back | Yes | Yes | No | Yes | No | No | No | No | No | `calls.oversee` |
| Remind whoever has a request | Yes | Yes | No | Yes | No | No | No | No | No | `calls.oversee` |
| Read everybody's reports | Yes | Yes | No | Yes | No | No | No | No | No | `calls.oversee` |
| Close after a report, or ask for a follow-up | Yes | Yes | No | Yes | No | No | No | No | No | `calls.oversee` |
| Put back or delete for good a request they deleted | Yes | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | none needed |

Nobody deals with a request of their own: it is always for somebody else to take. The Owner is the one exception.

:::note
A report is personal. It is read only by whoever wrote it and by whoever oversees calls. Somebody who takes calls but does not oversee them reads the rest of a request's history, never another person's report. The person who asked sees neither the history nor the report. To keep reports to the Pastor and the Owner, set an Admin's **Oversee calls** to No.
:::

## What is on the page

### The top

The heading is **Call Requests**, with one line under it that depends on who is looking.

| Who | The line |
|---|---|
| Whoever oversees calls | "People asking the Pastor to call them back. Call, or hand a request to somebody; read their report, then close it." |
| Whoever takes calls, or has been handed one | "People asking the Pastor to call them back. Ring, then say how it went." |
| Everybody else | "Ask the Pastor to call you back, when you need to talk and cannot get through." |

Below that are up to three parts: **Requests** (other people's), **Your requests**, and **Recently deleted**.

### Requests

This part shows to whoever takes or oversees calls, and to anybody who has a request to call. Its lists leave out the person's own requests, which are in the next part. Only the Owner finds their own here too.

The buttons across the top, labelled **Show** for a screen reader, choose a list. All but the last carry a count.

| Button | What it lists | Who has it |
|---|---|---|
| **Open** | Every request still waiting or being called, the most urgent first, then the longest waiting | Whoever takes or oversees calls |
| **You'll call** | The open requests this person is to call | Everybody who sees this part |
| **Others** | Open requests that are with somebody else to call | Whoever oversees calls |
| **Reports** | Calls made and reported on, waiting for the report to be read | Whoever oversees calls, and anybody else while a request they can see has its report waiting |
| **Finished** | Done and withdrawn requests, newest first | Everybody who sees this part |

The page starts on **Open** for whoever takes or oversees calls, and on **You'll call** for the rest. The choice is not remembered between visits.

An empty list says one of these.

| List | Words |
|---|---|
| **Open** | "Nothing waiting. You are told the moment somebody asks." |
| **You'll call** | "Nobody is waiting on a call from you." |
| **Others** | "Nobody else has a call to make." |
| **Reports**, for whoever oversees calls | "No reports waiting to be read." |
| **Reports**, for anybody else | "None of your reports is waiting on the Pastor." |
| **Finished** | "Nothing finished in the last 90 days." |

Under every list stands: "A request is cleared 90 days after it is finished."

### One request, as whoever deals with it sees it

A request that is waiting and marked **As soon as possible** has an orange card.

| What you see | What it does | When |
|---|---|---|
| **Request**, its number, and when it was asked | Names the request | Always |
| The person's name | Who to call | Always |
| A grey label | The kind of call, such as "Prayer" | When one was chosen |
| **As soon as possible** (red), **Today** (orange) or **This week** (blue) | How soon they need the call | While it is open |
| **Report in** (orange) | A report is waiting to be read | After a call by somebody who does not oversee calls |
| **Done** (green) or **Withdrawn** (grey) | How it ended | Once it is finished |
| What it is about | Their own words | Always |
| **Call** and the number | Opens the phone's dialler with the number | While it is open. Afterwards the number is plain text |
| **Best times to call** | The times they gave, then anything they wrote in words | When they gave any |
| **A good time now** (green) | One of their times is right now | While it is open, on the time it matches |
| Four numbered steps: **Asked**, **Calling**, **Report**, **Closed** | Where the request has got to. Steps already done have a green tick, and the one it is at stands out | Once somebody is calling, or a report is in |
| "You are to call", or the caller's name and "is to call" | Who has it, who handed it over, and when | While somebody has it |
| How it is going | How often they tried and when, whether they were reminded, or "no word from them yet" | While somebody has it |
| **Still to do** | What the overseer asked for | After a follow-up was asked for |
| "Called by" and a name | Who made the call, and when. Somebody who does not oversee calls also reads "waiting for the Pastor to read the report" | While a report waits to be read |
| **Report by** and a name | The report itself, or the note an overseer wrote with **Called** | To whoever may read it, while the report waits and once the request is finished |
| "Closed without a call" and the reason | Why it was closed | When it was closed that way |
| **History** | Folded away. Every step, by whom and when, with its note | Always |

Each step in **History** has one of these names: **Asked**, **Said they will call**, **Could not get through**, **Called**, **Closed without a call**, **Withdrawn**, **Handed over**, **Taken back**, **Asked for a follow-up**, **Reminded** and **Closed after the report**. After a follow-up is asked for, the earlier report is read there too.

**A good time now** follows the church's own time zone. "Around 3pm" counts as from half an hour before to half an hour after. Somebody who said any day at any time gets no mark, since every time would have it. A date that has passed is greyed and marked "(gone by)".

"How it is going" counts from when the request last came to that person, so tries made by an earlier caller are not held against the new one.

### The buttons on a request

| Button | When it shows | What it does |
|---|---|---|
| **I'll call** | Waiting, to whoever takes or oversees calls | Makes that person the caller, at once, with nothing to fill in |
| **Called** | Waiting or being called | Opens a box for the report |
| **Couldn't reach** | Waiting or being called | Opens a box for a note. The request stays open |
| **Close without calling** (red) | Waiting or being called, to whoever takes or oversees calls | Opens a box for the reason |
| **Hand to**, or **Hand to somebody else** | Waiting or being called, to whoever oversees calls | A list, **Choose who calls**, of everybody who may be handed a call. It leaves out the person who asked and whoever has it now. With more than eight names it has a search box. **Nobody: back to waiting** takes the request back, and is there only when somebody has it |
| **Remind** and a first name | Being called by somebody else, to whoever oversees calls | Sends that person a reminder. Then it is off for an hour, and says how many minutes are left: "Another reminder can go in 40 min." |
| **Close the request** | A report is in, to whoever oversees calls | Opens a box for a word back to the caller |
| **Ask for a follow-up** | A report is in, to whoever oversees calls | Opens a box for what still needs doing |

Somebody who was only handed a request has **Called** and **Couldn't reach**, and nothing else.

### The note box

**I'll call** and **Remind** act at once, and handing over is a choice from a list. Every other button opens a box under the request, with a button to finish and **Cancel**. While the box is open, the list for handing over is put away. A note is at most 1,000 letters. A reason for closing keeps its first 500.

| Step | Needed | What the box asks |
|---|---|---|
| **Called**, by whoever oversees calls | No | "A note on the call, if you like. The person who asked does not see it." |
| **Called**, by anybody else | Yes, this is the report | "Your report: what was said, and how they are. The Pastor reads it; the person who asked does not." The button is **Send the report** |
| **Couldn't reach** | No | "A note, if you like: left a voicemail…" |
| **Close without calling** | Yes | "Why it is closed without a call. They are told." |
| **Close the request** | No | "A word back to whoever called, if you like." |
| **Ask for a follow-up** | Yes | "What still needs doing. Whoever called is told." |

The button to finish is off until the words that are needed have been written.

With **Called** there is also a box to tick: "Add a private prayer request", in the name of the person who asked. It says that they agreed to it, that only the pastors read it, and that they see it among their own. Ticking it opens a second box, **What to pray for, as they would put it**, which is then needed, up to 2,000 letters. The request appears on [Prayer Requests](/screens/prayer-requests) as a private one of theirs, with a line saying who added it after a call and that they agreed. Whoever reads private prayer requests is told that one has come in.

A short message confirms each step.

| Step | Message |
|---|---|
| **I'll call** | **They have been told you will call** |
| **Called**, by whoever oversees calls | **Marked called** |
| **Called**, by anybody else | **Report sent to the Pastor** |
| **Couldn't reach** | **They have been told you tried** |
| **Close without calling** | **Closed, and they have been told** |
| **Close the request** | **Closed** |
| **Ask for a follow-up** | **Sent back, and whoever called has been told** |
| Handing it over | **Handed over, and they have been told** |
| Taking it back | **Back to waiting** |
| Reminding | The person's name and **has been reminded** |

### Your requests

This part shows to everybody who may ask. For somebody who also deals with other people's requests it is headed **Your own requests**.

**Ask for a call** opens the form. With nothing asked yet it says "You have not asked for a call."

Each request is a card with when it was asked, how soon, the kind of call, the number to ring, what it is about and the best times.

| Label | The line under it |
|---|---|
| **Waiting** (blue) | "Waiting. The Pastor has been told." |
| **Will be called** (orange) | The caller's name and "will call you." |
| **Called** (green) | "Called by" and a name. The report is still to be read, which the person is not told |
| **Done** (green) | "Called by" and a name, or "Closed without a call:" and the reason |
| **Withdrawn** (grey) | "You withdrew it." |

| Button | When | What it asks | Then |
|---|---|---|---|
| **Withdraw** | While it is open | **Withdraw this request?** "Whoever was going to call you is told there is no need." The button is **Withdraw it** | **Withdrawn**. It stays in the list |
| **Delete** | At any stage | **Delete this request?** It says the request goes to Recently deleted and for how many days. While it is open it also says that whoever was going to call is told there is no need. The button is **Delete it** | **Deleted**, with **Undo** for at least 10 seconds |

### Ask for a call

The form takes the place of the heading and button. Its fields, in order:

| Field | Kind | Needed | Limits and messages |
|---|---|---|---|
| **How soon** | **As soon as possible**, **Today** or **This week** | Yes | "Say how soon." |
| **What kind of call** | A list, "Choose one", kept by the church in [Settings › Call Requests](/settings/call-requests) | Yes, unless the church shows none, when the field is not there | "Choose what kind of call it is." |
| **Number to call you on** | Phone number. Starts as the one on their [profile](/settings/profile) | Yes | 6 to 15 digits, at most 30 characters, with only spaces, brackets, dots, dashes and a plus sign beside them. "The number to call you on is missing.", or a line that begins "That is not a number that can be called" and shows how to write one |
| **What it is about** | Text | Yes | At most 500 letters. "Say what it is about, even in a few words." Under it: "Only the Pastor, and whoever takes calls with him, sees this." |
| **Best times to call (if it matters)** | Up to six times, see below | No | |
| **Or say it in your own words** | Text. With times added it is called **Anything else about when** | No | At most 200 letters |

**Send the request** sends it, and reads **Sending…** while it does. **Cancel** puts the form away without keeping anything. When it has gone, the message is **Sent. The Pastor has been told.**

If something is missing or wrong, nothing is sent. A red box, **Not sent yet:**, lists every problem, and each line is a link to its field.

### Best times to call

**+ Add a time** adds a row, and after the first the button is **Add another time**. **Take it off** removes one.

| Part of the row | Choices |
|---|---|
| **Day** | Any day, Weekdays, Weekends, one day of the week, **One date**, or **A run of dates** with a first and a last date |
| **Time** | Any time, **Morning, 8 to 12**, **Afternoon, 12 to 5**, **Evening, 5 to 9**, **Around a time**, or **Between two times** |

Choosing a date, a run of dates or a time of one's own adds the boxes for it: **Date**, or **First date** and **Last date**, and **Around**, or **From** and **Until**. Before the first row, the hint is "A day and a time you can take a call: Mondays after 6, the weekend, one date. As many as six." After that it says how many more can be added.

Times go in steps of 15 minutes. A date must be within the next three months (90 days), and a run of dates within a month (31 days). The same time given twice is sent once.

| Message | Why |
|---|---|
| "Choose the date.", "Choose the first date.", "Choose the last date." | The date is empty |
| "That date has already passed." | |
| "Choose a date within the next three months." | It is too far ahead |
| "The last date has to be after the first." | |
| "Keep a run of dates within a month." | It is longer than 31 days |
| "Choose the time.", "Choose both times." | A time is empty |
| "The second time has to be after the first." | |

Problems with a time show only once **Send the request** has been pressed. In the red box they read as "Time 2 to call is not finished: finish it, or take it off."

### Recently deleted

A folded card at the foot of the page, there only when something is in it. Everybody finds what they deleted themselves, and the Owner finds everybody's. The newest is first, up to 100 of them. Each line has the request's number and the start of what it was about, when it was deleted and by whom, and until when it is kept. **Put back** returns it to where it was, and the message is **Put back**. **Delete for good** asks first, then removes it: "The request and everything that was done about it go. It cannot be put back after this." The message is then **Deleted for good**. While either works, its button reads **Working…**

### While it loads, and what it remembers

Loading is three grey bars. If the requests cannot be read, a red strip gives the reason, with **Try again** and a link to the **Dashboard**. Nothing on the page is remembered between visits, and a half-written form is lost on leaving. The page keeps itself up to date: when somebody asks, takes or reports, it changes on every open screen without reloading.

## How it works

A request goes through these stages.

```mermaid
stateDiagram-v2
  state "Waiting" as waiting
  state "Somebody is to call" as taken
  state "Report in" as reported
  state "Done" as done
  state "Withdrawn" as withdrawn
  [*] --> waiting: Asked
  waiting --> taken: I will call, or handed to somebody
  taken --> waiting: Taken back
  taken --> taken: Could not reach, or handed on
  waiting --> taken: Could not reach
  waiting --> reported: Called, with a report
  taken --> reported: Called, with a report
  waiting --> done: Called by an overseer, or closed without a call
  taken --> done: Called by an overseer, or closed without a call
  reported --> taken: Follow-up asked for
  reported --> done: Report read, closed
  waiting --> withdrawn: Withdrawn
  taken --> withdrawn: Withdrawn
```

- **Three at once.** One person has at most three requests open. A fourth is refused: "You already have three requests waiting. Withdraw one, or wait for a call."
- **Two ways a call ends.** When whoever oversees calls presses **Called**, the request is done there and then. When anybody else does, it waits as a report until an overseer reads it.
- **Nobody has to say they will call first.** **Called** can be pressed on a request that is still waiting.
- **Couldn't reach** on a request nobody had yet makes that person the one who is to call. On one somebody already has, it stays with them.
- **A follow-up** goes back to the same person, with the note under **Still to do**.
- **Who can be handed one.** Only somebody who holds **Make the calls they are handed** or **Take calls**, and never the person who asked.
- **Reminders** go at most once an hour for one request.
- **Requests are numbered** in the order they come, and a number is never used twice.

This is how a request usually runs when the Pastor hands it on.

```mermaid
sequenceDiagram
  participant A as Whoever asks
  participant P as Pastor
  participant C as Whoever is handed it
  A->>P: Asks for a call
  P->>C: Hands it over
  C-->>A: Told who will call
  C->>A: Rings
  C->>P: Sends a report
  alt All well
    P->>C: Closes it, with a word back
  else More to do
    P->>C: Asks for a follow-up
  end
```

## What it tells people

Each of these is a line in the [bell](/screens/notifications-bell) and a [message to the phone](/messages/phone-push), with the same words under the church's name. Pressing it opens this page. No emails are sent. Nobody is told of something they did themselves. The one exception to all of this is a private prayer request added after a call, the last row of the table.

"Whoever takes calls" means everybody with that right whose account is not blocked. The Owner is among them only when nobody else is. The same goes for whoever oversees calls.

| When | Who is told | What it says |
|---|---|---|
| Somebody asks | Whoever takes calls, and whoever oversees them | The person's name, "asks for a call", how soon, the kind of call, and the first 100 letters of what it is about |
| **I'll call** | Whoever asked | The caller's name and "will call you back about your request." |
| **Couldn't reach** | Whoever asked | The caller's name, "tried to call you on", the number, "and could not get through. They will try again." |
| **Called**, with a report | Whoever oversees calls, and whoever handed it over | Who called whom "and wrote a report. Read it, and close the request or ask for a follow-up." |
| **Close without calling** | Whoever asked | "Your call request was closed by", the name, and the first 120 letters of the reason. The page shows the reason whole |
| **Close the request** | Whoever called | Who read the report and closed the request, and the first 200 letters of their word back |
| **Ask for a follow-up** | Whoever called | Who asks them to follow up, with whom, and the first 200 letters of what still needs doing |
| Handed over | The new caller | Who asks them to call whom, how soon, and what it is about |
| Handed over | The caller before | The new caller's name, "will call", the person's name, "instead: no need for you to." |
| Handed over | Whoever asked | The new caller's name and "will call you back about your request." |
| Taken back | The caller before | Who took the request back: "no need to call." |
| **Remind** | Whoever has it | Who "reminds you to call" whom "and report back", and what it is about |
| Withdrawn or deleted while open | Whoever was to call, or whoever takes calls if nobody was | The person's name, "withdrew their call request: no need to call.", or "deleted their call request: no need to call." |
| Put back while open | Whoever was to call, or whoever takes calls | The person's name and "put back their call request: it still needs a call." |
| A private prayer request is added with **Called** | Whoever reads private prayer requests, the caller included if they are one. Not the person it is for | "A private prayer request from" and the person's name. Pressing it opens [Prayer Requests](/screens/prayer-requests) |

Whoever asked is not sent anything when they have been called, since they have just had the call.

Three reminders also stand on the [Dashboard](/screens/dashboard) until the thing is done, whether or not the line in the bell was read.

| Reminder | Who sees it | It goes when |
|---|---|---|
| **Asked for a call** | Whoever takes calls. Not the Owner | Somebody says they will call, or the request is finished |
| **A call for you to make** | Whoever has the request | They report, or it is handed on or finished |
| **A call report to read** | Whoever oversees calls. The Owner only if nobody else does | The report is closed or sent back |

## What is kept, and for how long

| Table | What it holds | How long |
|---|---|---|
| `call_requests` | Each request: who asked, the number, what it is about, the times, where it stands and who has it | Until 90 days after it is finished |
| `call_request_events` | The history: every step, by whom, when, and its note or report | With its request |
| `call_categories` | The church's kinds of call | For good |
| `recycle_bin` | Requests somebody deleted, with their history | 30 days out of the box |

- A finished request is one that is done or withdrawn. A timed job clears them every night at 03:45 in universal time, which is 04:45 in Britain in summer. The 90 days are fixed and have no setting.
- An open request, or one whose report has not been read, is never cleared. It waits until somebody deals with it.
- If somebody's account is removed, the requests they made go with it. A request they were to call stays, with their name on it.
- A deleted request can be put back for as many days as [Settings › General](/settings/general) says, from 1 to 90. Then it is gone for good.
- A private prayer request made after a call is kept as any other. See [Prayer Requests](/screens/prayer-requests).
- There is no export of call requests.

The tables are described in [Pastoral tables](/database/pastoral), the nightly job in [Timed jobs](/database/timed-jobs).

## Settings that change this page

| Where | What it changes |
|---|---|
| [Settings › Call Requests](/settings/call-requests) | The kinds of call, and who a call can be handed to besides Pastors and Admins |
| [Settings › Access & Privileges](/settings/access-and-privileges) | The four rights above |
| [Settings › General](/settings/general) | How many days a deleted request can be put back, how long a message stays on screen, and the church's time zone |
| [Settings › Menu](/settings/menu) | The page's name and place in the menu |
| [Your profile](/settings/profile) | The phone number the form starts with |

## When something goes wrong

| Message | Why | What to do |
|---|---|---|
| "You already have three requests waiting. Withdraw one, or wait for a call." | Three are open already | Withdraw one that no longer matters |
| "That person cannot be handed a call. Give them “Make the calls they are handed” in Access & Privileges first." | Their right was taken away while the list was open | Give them the right, or choose somebody else |
| "Somebody else calls them: that is who asked." | The request was being handed to whoever made it | Choose somebody else |
| "Somebody else takes a request of your own." | Nobody but the Owner deals with their own | Leave it to another |
| "This request is finished." | Somebody closed it, or it was withdrawn, in the meantime | Nothing. Look under **Finished** |
| "This request is past being handed to somebody." | A report is in, or it is finished | Read the report, and ask for a follow-up if more is needed |
| "There is no report waiting on this request." | Another overseer dealt with it first | Nothing |
| "They were reminded less than an hour ago. Give it an hour between reminders." | A reminder has just gone | Wait, or ring them |
| "It could not be put back from here. Find it under Recently deleted." | **Undo** did not get through | Open **Recently deleted** and press **Put back** |
| "That is no longer in Recently deleted." | Its days ran out, or it was deleted for good | It cannot be brought back |
| "It is already back." | The request was put back already, perhaps on another screen | Nothing |
| "The request could not be sent.", "It could not be withdrawn.", "It could not be deleted.", "That did not go through." | Something failed and the app has no better words for it | Try again. What was typed is still there |
| "Could not reach the server. Check your connection and try again." | No signal | Nothing was sent. Try again once there is signal |

If nobody is told of a new request, check that at least one person holds **Take calls** and is not blocked. With nobody, the Owner is told instead.

## Where it lives in the code

- `frontend/src/pages/CallRequestsPage.tsx`
- `frontend/src/lib/callRequests.ts`
- `frontend/src/lib/callSlots.ts`
- `frontend/src/components/CallSlots.tsx`
- `frontend/src/components/RecentlyDeleted.tsx`
- `frontend/src/lib/recycleBin.ts`
- `frontend/src/lib/reminders.ts`
- `frontend/src/lib/pageOpening.ts`
- `frontend/src/lib/permissions.ts`
- `supabase/migrations/0353_ask_the_pastor_to_call.sql`
- `supabase/migrations/0359_a_recycle_bin_for_thirty_days.sql`
- `supabase/migrations/0383_a_call_is_handed_to_somebody_who_reports_back.sql`
- `supabase/migrations/0386_several_times_to_be_called_and_a_giving_reference_with_a_name.sql`
- `supabase/migrations/0393_whoever_is_to_call_can_be_reminded.sql`
