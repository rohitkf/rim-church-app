---
title: Team Rota
description: Who is serving on each service, team by team, and what time each team is due in.
sidebar:
  order: 11
---

The Team Rota shows, for each service coming up, which person holds which role on each team. It is also where a Team Head puts people on those roles, takes them off, borrows somebody from another team, and sets the time the team is due in (the **call time**). Its address is `/rota`. In the menu it is **Team Rota**, in the group **Teams & Rota**. The church can give it another name in [Settings › Menu](/settings/menu), and the page heading and the browser tab follow that name.

The address `/rota?service=<id>` opens the page at one service. The running order links here that way. Search also finds the page by words such as "roster", "assign", "duty" and "who is on".

## Who can open it

The right is **Open the Team Rota**, key `page.rota`, a row in [Settings › Access & Privileges](/settings/access-and-privileges).

| Who | Out of the box | Can the church change it |
|---|---|---|
| Owner | Yes | No, always yes |
| Admin | Yes | Yes |
| Overwatch | Yes | Yes, in [Settings › Overwatch](/settings/overwatch), not in the grid |
| Pastor | No, unless they are also on a team | Yes |
| Team Head | Yes | Yes |
| Assisting Head | Yes | Yes |
| Team Coordinator | As the Team Member they are | The Team Coordinator column has no choice of its own on this row |
| Team Member | Yes | Yes |
| Church Member | No | Yes |
| Signed out | No. They are asked to sign in | No |

The church can also open the page to one named person or one team. It cannot be refused to one person by name.

Somebody who may not open the page, and types its address, is sent to the [Dashboard](/screens/dashboard).

The app page and the database each hold their own part of this:

- **The page** decides who sees the Team Rota screen.
- **The database** lets the rota's rows be read by anybody on a team, by anybody who may open this page, and by anybody named as a final approver of checklists.

[Availability](/screens/availability) and [Checklists](/screens/checklists) use the same rows, so they go on working when the church makes this page narrower. Opening it to Church Members lets them read who is serving.

### Which teams a person sees

Only teams that serve at services are on the rota. Church teams (teams that do not serve at a service) never appear.

| Who | Teams shown |
|---|---|
| Owner, Admin, Overwatch | Every team |
| Anybody whose **Assign roles** right reaches every team | Every team |
| Somebody on the sign-off team, which the app calls Service Flow | Every team, to read |
| Everybody else | The teams they are on or lead |

## Who can do what

These are the settings out of the box. Every one is a row in the grid, and a church can also change some of them for one team. See [The grid](/access/the-grid).

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Key |
|---|---|---|---|---|---|---|---|---|---|---|
| Read the rota | Yes | Yes | Yes | No | Own team | Own team | Own team | Own team | No | `page.rota` |
| Read every team's call time (the panel needs a team, or being an Admin, the Owner or Overwatch) | Yes | Yes | Yes | No | Yes | Yes | Yes | Yes | No | `page.rota` or being on a team |
| Put somebody on a role | Yes | Yes | No | No | Own team | Own team | No | No | No | `rota.assign` |
| Take somebody off a role | Yes | Yes | No | No | Own team | Own team | No | No | No | `rota.assign` |
| Change which checklists a role carries | Yes | Yes | No | No | Own team | Own team | No | No | No | `rota.assign` |
| Add tags while assigning | Yes | Yes | No | No | Own team | Own team | No | No | No | `rota.tag` |
| Ask another team to release somebody | Yes | Yes | No | No | Own team | Own team | No | No | No | `rota.release_ask` |
| Approve or deny a release | Yes | Yes | No | No | Own team | Own team | No | No | No | `rota.release_decide` |
| Delete a release request | Yes | Yes | No | No | No | No | No | No | No | `rota.release_delete` |
| Set one team's call time, and remind that team | Yes | Yes | No | No | Own team | Own team | No | No | No | `svc.call_times` |
| Set every team's call time at once, and remind every team | Yes | Yes | No | No | No | No | No | No | No | `svc.call_times`, reaching all |
| Make tags and pick the coordinator colour | Yes | Yes | No | No | No | No | No | No | No | `settings.rota` |

Some notes on the table:

- For **Ask another team to release somebody**, "own team" is the team that wants the person. For **Approve or deny a release**, it is the team that has the person.
- There is no button on this page for withdrawing or deleting a release request.
- The Pastor column is for a Pastor who is on no team. A Pastor who is also on a team has that team's rights too.
- The database checks every one of these again, whatever the screen shows.

### Who can name a Team Coordinator

Putting somebody on the role **Team Coordinator** has one more rule, because the Team Coordinator verifies the team's checklist. It may be done by:

- the Owner or an Admin,
- that team's Head or Assisting Head,
- somebody who holds both of the rights to verify and to mark the team ready (`day.verify` and `day.ready`) for that team at that service, as long as they are not naming themselves.

Anybody else is told: **Only an Admin, the team's Head or Assisting Head, or somebody who already verifies for the team can name its Coordinator.**

## What is on the page

From top to bottom.

### The heading

| What you see | What it does | When it shows |
|---|---|---|
| **Team Rota** | The name of the page | Always |
| **Who is on each service, team by team.** | Says what the page is | Always |
| A clock and a faint line: "A service's rota locks (time) after it ends, and is deleted with its service (time) after the service date." | Reads the two lengths from Settings. Out of the box it says "A service's rota locks 1 hour after it ends, and is deleted with its service 14 days after the service date." | Always |
| A red line | Says that the last thing pressed did not work. See [When something goes wrong](#when-something-goes-wrong) | After a failure |

### The Call times panel

A blue tinted card with a clock. It shows when the person is on a team, leads one, or is an Admin, the Owner or Overwatch, and there is a day ahead with a service that is not finished.

A call time belongs to **a team and a day**, not to one service. If there are two services on one day, the team is due in once.

It starts folded. Folded it still says the day, and each of your own teams with the time it is due in, or how many teams there are when you are on none. Pressing the heading opens it, and pressing it again folds it. That is not remembered.

| What you see | What it does | When it shows |
|---|---|---|
| **Call times** and the day written out | Heading. Opens and folds the panel | Always |
| Your own teams in one line, each with its time | When you are due in | While it is folded |
| "Services this day:" and their names | Says which services the day holds | When it is open, as is everything below |
| **Day** | A menu to pick another day. It opens on the nearest day and is not remembered | When there is more than one day |
| The **Every team at once** box | See below | To somebody who may set every team's call time, when there is more than one team |
| **Remind every team of its call time** | Sends each person a message with their teams' times | To somebody who may set every team's call time |
| Your own teams, each on its own card | Team name, a large time, and a countdown | When you are on a team's list of people. A team you lead without being on its list is under **Other teams** |
| **Other teams**, with a number and an arrow | A fold with every other team's time. It is **Every team** if you are on none. It starts closed | When there are other teams |
| A red line | Says that a time was not saved | After a failure |

Your teams come first, then the earliest time, then the name.

**Each of your team cards**

| What you see | What it does |
|---|---|
| The time | The time the team is due in |
| "The usual 07:00 — nobody has set one for this day." | Shows under a paler time when nobody has set one. 07:00 is used |
| A countdown ending "until your call" | Days, hours, minutes and seconds, moving each second, by the clock of the phone or computer it is read on. It goes when the time has passed |

**If you may set that team's time**, the card, or the row under **Other teams**, also has:

| Control | What it does | When it can be pressed |
|---|---|---|
| Call time for (team) | Opens the [time picker](#the-time-picker) | Always |
| **Save** | Saves the time and tells the team | Only when the time is different from the one kept |
| **Back to 07:00** | Removes the time that was set, so the usual one applies again | Shows only when a time has been set. It asks nothing first |
| **Remind everyone** | Sends the team its call time again | Always |

Rows under **Other teams** have no countdown. They also say when the time is only the usual one.

**Every team at once**

| Control | What it does |
|---|---|
| Call time for every team | A time picker. It starts at 07:00 |
| The line underneath | Says what pressing would do: **Every team is already due at 07:00.**, **All 6 teams change to 07:00.** or **4 of 6 teams change to 07:00; the rest are already due then.** |
| **Set for every team** | Asks first, then sets the time. It is off while the times are loading or being saved, and when nothing would change |

The question it asks is **Set every team's call time to 07:00?** Under it is the day, how many teams change, that everybody on them is told the new time, and how many teams are already due then and stay as they are. The buttons are **Cancel** and **Set for every team**. Afterwards a green line says, for example, **4 teams are now due at 07:00.** Only teams whose time changes are written, so only their people are told.

**The reminder buttons** say **Sending…** and then, for five seconds, what happened: **Reminded 12 people**, or **Everyone was reminded a moment ago** if nobody was left to tell. For one team that means they all had a message about its call time in the last ten minutes, and the message that a time was changed counts. If it fails, the reason, or **That reminder didn't send.**, stays until the button is pressed again.

#### The time picker

| What you see | What it does |
|---|---|
| **Hour** and **Minute** | Two lists to pick from. Minutes go in steps of five |
| **Or type it** | A box for any time, to the minute. If it cannot be read: **Type a time like 09.29, 9:29 or 21.45** |
| **Cancel** | Closes it and changes nothing |
| **Done** | Puts the time in the box on the page. Nothing is saved until **Save** or **Set for every team** is pressed. Off while the typed time cannot be read |

### Release requests for your team

An orange tile with an exclamation mark. It shows only when a request is waiting that you may answer.

Each request reads: "(Asking team) would like (person) as (role). They're currently (role) for (team)."

| Button | What it does |
|---|---|
| **Approve & release** (green) | Takes the person off your team's role at that service, and tells whoever asked |
| **Deny** (grey) | Leaves them where they are, and tells whoever asked. Pressing it opens a line, **Why not?**, to give a reason, and the button again sends the no. The reason can be left empty. With a reason, the notification says "Your rota release request was denied" and the reason after it |

Neither asks "are you sure". Both are off while an answer is being sent.

### The list of services

Services come in up to four parts. A part with nothing in it is left out.

| Part | What is in it | How it starts |
|---|---|---|
| **Today's services** | Today's services that are not finished | Open list |
| **Next service** | Every service on the next day that has one | Open list |
| **Upcoming services** | Everything after that | Folded, with a number |
| **Finished services** | Services that are over | Folded, with a number and a line: "Each is deleted 14 days after its date, with everything about it — the oldest here goes in 14 days." The numbers follow the setting and the date |

Two switches in Settings make the last two start open. They also start open when a link brought you to a service inside them.

If everything listed is finished, the page says **Every service in the window is over. What was rostered is under Finished services.**

If a link brought you to a service the page does not list, it says **The service you came from is not on this page: it is further ahead, or longer ago, than this page lists.**

### A service card

The whole heading is a button that opens and folds the card.

| What you see | What it means |
|---|---|
| A pulsing green dot and **On now**, with a blue tint and ring | The service is running, or its doors are about to open. The times are checked again each minute |
| A green **Finished** and a faded card | The service is over |
| **Today**, or the day | When it is |
| "9 assigned" | How many roles are filled at the service. It counts every team, also those that are not listed for you |
| "4/6 teams" | Of the teams listed for you, how many have anybody on them |
| A blue line starting **You:** | The roles you hold on this service |

Cards start folded. The one that is on now starts open, and so does the one a link brought you to. The page scrolls to that one by itself.

When you scroll past the heading of an open card, a small label with the service name and the day stays under the top bar, so you can tell which service you are reading.

### A team card

Inside a service, each team is a card. They stand in one, two or three columns, by the width of the screen. Teams with people on them come first, then the rest, each by name.

| What you see | What it does |
|---|---|
| The team's colour | A dot, or a bar with a wash over the card, as you chose in [Settings › Appearance](/settings/appearance). A team with nobody on it has no wash |
| A dashed border | Nobody is on this team yet |
| The team name and an arrow | Opens and folds the team |
| "nobody yet" or "3 assigned" | How many people are on it |
| **Assign role** | Opens the form. It turns into **Cancel** while the form is open. Shows only if you may assign for this team and the rota has not locked |

A team you are on starts open, and so does the only team there is. The others start folded.

### A person's row

The Team Coordinator comes first, on a row that looks like a night sky. The church can choose another colour in [Settings › Team Rota](/settings/team-rota). The other roles follow under the same headings, in the same order, as on the [team page](/screens/team-page). A team with no role groups gets one plain list.

| What you see | What it means | Who sees it |
|---|---|---|
| The role | What they are doing | Everybody |
| Coloured labels | The tags on this assignment, for example "Shadow" | Everybody |
| A small pin | **Permanent on this role: on the rota of every service without being chosen. Set on the team's page.** | Everybody |
| **Before**, **During**, **After** | Which parts of the role's checklist this person carries. Each is a switch. A part that is off is struck through. With all three on they are grey. With only some on, those are coloured: blue for before, teal for during, indigo for after | People who may assign, until the rota locks |
| "Before only", or the parts they carry | The same, to read | Everybody else, only when some part is off |
| The person's name, or **You** | Who it is. A green dot after a name means they are using the app now, and a grey ring means they are not. There is no sign when this phone cannot know | Everybody |
| Words in quotes under the name | The note they gave with their availability answer, for example "only there by 8.30" | Everybody who can see the team's answers |
| **Release requested**, in orange, in place of the name | Another team has asked for this person and nobody has answered yet | Whoever asked, those who may ask for the team that wants the person, those who may answer for the team that has them, the Owner, Admins and Overwatch. Everybody else still sees the name |
| A cross | Takes them off the role | People who may assign, until the rota locks |

Colours: your own row is blue, a row with a release request is orange, and the Team Coordinator's row is the night sky, with a blue or orange edge in the same two cases.

The checklist parts do not show for a guest with no account, who has no checklist to tick. At least one part always stays on: the last one cannot be switched off.

On a phone the cross always shows. On a wide screen it shows when the pointer is over the row, or when the keyboard reaches it.

**Taking somebody off** asks first: **Take (name) off (role)?** with **The role goes back to unassigned for this service.** The buttons are **Cancel** and **Remove**.

### The Assign role form

Opened by **Assign role**, inside the team's card.

If the team has no roles, the form is replaced by **No roles defined for this team yet — add them under Teams → (team) → Roles.**, with a link to the team page.

If nobody has said yes, it is replaced by **Nobody on this team has marked themselves available for this service yet, so there is nobody to assign. They answer in the Availability Tracker.**, with a link to [Availability](/screens/availability).

| Field | Kind | Needed | What is in it |
|---|---|---|---|
| **Role** | Menu, starts at "Select…" | Yes | The Team Coordinator, then the team's roles under their group headings |
| **Person · available only** | Menu, starts at "Select…" | Yes | People on this team who answered that they can serve at this service: the core team, then the team's guests, marked "(guest)". Their note is beside the name. **Unknown** stands where a name is missing |
| **Checklists:** | Three tick boxes: **Before the service**, **During the service**, **After the service** | At least one | All three start ticked. The last one ticked cannot be unticked. Not shown for a guest with no account |
| Tags | Buttons, one for each tag the church shows | No | Press to add, press again to take off. Several may be on. Shows only with the right to tag, and not for a guest with no account |
| **Assign** | Button | | Saves. The form then empties and closes |

People who already hold a role in this team at this service are at the bottom of the menu, greyed, with the role they hold and its tags beside the name. They cannot be picked. Team Coordinator is the exception both ways: with **Team Coordinator** chosen as the role, only somebody who already coordinates this team is greyed, and somebody who only coordinates can be picked for another role. Changing the role clears a person who cannot take the new one.

Both menus work from the keyboard: the arrow keys, Home and End move, typing jumps to a name, Enter picks and Escape closes.

**Assign** does nothing until both a role and a person are chosen. There is no dragging on this page.

### When the person is on another team

If the person chosen already holds a role on another team at this service that this one cannot sit beside, a box says so (a Team Coordinator elsewhere may take an ordinary role here, and the other way round): **(Name) is already (role) for (team) at this service. They need to be released from that role first.** **Assign** is off, and the box ends in one of these:

| What it shows | When |
|---|---|
| **Inform department head** | You may ask for a release. It sends the request, and says **Sending…** while it does |
| "Waiting on (team)'s head to respond…" | A request has been sent and is not answered |
| "Asking for them is for whoever the church lets ask on this team's behalf." | You may not ask |

If no role is chosen yet, the request says "a role".

A guest with no account cannot be asked for this way. **Assign** answers with the message **(Name) already has a role in this service**, and the other team takes them off first.

### Messages that stop an assignment

Each is a small window with one button, **OK**. Escape closes it too.

| Heading | What it says |
|---|---|
| **(Name) already has a role in this service** | What they hold and for which team, then: "Apart from Team Coordinator, someone can hold only one role per service. Take them off that one first, or pick someone else." |
| **(Name) is already (team)'s Team Coordinator** | "Someone can coordinate a team only once per service." |
| **A guest with no account can't coordinate** | "Coordinating means signing in to run the team's checklist. Pick another role for them, or somebody else." |
| **Can't assign that role** | Somebody else gave the person a role in the meantime, and the database refused: "They already have a role in this service — apart from Team Coordinator, someone can only hold one role per service, in this team or any other. Remove the existing one first, or pick someone else." Or, for the same team's Coordinator: "They are already this team's Coordinator for this service." |

### Loading, empty and failed

| State | What you see |
|---|---|
| Loading | Three grey bars |
| Failed | The reason, or **Something went wrong loading this.**, with **Try again** (it says **Trying…** while it does) and **Dashboard** |
| No services | **No upcoming services scheduled yet.** |
| You are on no team | **You're not on a team that serves at services yet — an Admin can add you to one.** |

Nothing on this page is remembered between visits: not the day picked, not which cards are open, and not a half filled form.

## How it works

### Which services are listed

- Every service from today to **Days ahead** days from now (7 out of the box).
- If none of those is still to come, every service on the nearest day that has one, however far ahead, up to 120 days.
- Any service **you** are on, however far ahead, up to 120 days. This is the setting **Always show a service somebody is rostered on**.
- A service finished today stays under **Finished services** until midnight.

### When a service is on now, and when it is finished

A service is **on now** from 30 minutes before its first session to 15 minutes after its last one is planned to end. Both numbers are settings. A service with no running order is never "on now". On this page **Finished** wins over **On now**, so the minutes after the end count only while the service is being held open or has been given extra time.

A service is **finished** when somebody presses **End service** in the [running order](/screens/running-order), or when the planned end of its last session passes. It is not finished by the clock while a session is marked as not started, or while the service has been marked as not ended. That hold is believed for up to six hours past the planned end. A service with no running order never finishes by the clock.

This page looks again every 30 seconds. A finished service moves to **Finished services**, and can still be put right there. When **Editing stays open for** runs out the page takes away **Assign role**, the cross and the checklist switches, and the database locks the rota.

### One role each

Somebody may hold **one role per service**, across every team. The one exception is Team Coordinator, which can sit beside another role. That is so in the same team and across teams: whoever coordinates one team may hold an ordinary role in another. Somebody can coordinate a given team only once per service. The database holds this rule as well as the page, so two Heads pressing **Assign** at the same moment cannot both get the same person.

A guest with no account (a name on the church's guest list) may hold one role per service and can never be a Team Coordinator. They must be on that team's guest list.

A tag never changes any of this. Somebody tagged "Shadow" still holds the role.

```mermaid
flowchart TD
  A["A role and a person are chosen"] --> B{"Is the person a guest with no account?"}
  B -- "Yes, and the role is Team Coordinator" --> X["Refused: a guest cannot coordinate"]
  B -- "Yes, and another role" --> J{"Do they hold any role at this service?"}
  J -- "Yes" --> Z["Refused: that role comes off first"]
  J -- "No" --> F
  B -- "No" --> C{"Do they hold a role on another team here that this one cannot sit beside?"}
  C -- "Yes" --> D["Ask that team to release them"]
  C -- "No" --> E{"Do they hold a role in this team here?"}
  E -- "Yes, and neither or both are Team Coordinator" --> Y["Refused: one role per service"]
  E -- "No, or only one of the two is Team Coordinator" --> F["Assigned"]
  D --> G{"Answer from the other team"}
  G -- "Approved" --> H["They are free: assign them"]
  G -- "Denied" --> I["They stay where they are"]
```

### Borrowing somebody from another team

```mermaid
sequenceDiagram
  participant A as Head who needs somebody
  participant App as The app
  participant B as Head who has them
  A->>App: Presses Inform department head
  App->>B: Bell and phone, a team asks to borrow a volunteer
  B->>App: Approve and release, or Deny
  App->>A: Bell and phone, approved or denied
  A->>App: If approved, assigns the person
```

- Only one request can be waiting for the same person at the same service role.
- **Approving takes the person off their role. It does not put them on the new one.** Whoever asked still has to assign them.
- After a denial, the same person can be asked for again.
- A request cannot be answered once the service's rota has locked.
- Somebody who was on the first role permanently, and is released from it for one service, is not put back on that service.

### Permanent people

A Team Head can make somebody **permanent** on a role, on the [team page](/screens/team-page): at every service, or at one kind of service. From then on the database puts them on the rota by itself, on every service still to come and on each new one as it is made.

It does not put them on when:

- they answered that they cannot serve,
- they already hold a role at that service,
- they were taken off that one service by hand. They stay off that one only.

If they first say no and later say yes, they are not put back by themselves: the Head assigns them.

If two arrangements clash, the older one wins. Ending the arrangement takes the person off the services to come that it had put them on. Taking somebody off the team ends it too.

### When somebody can no longer serve

If somebody on the rota changes their [availability](/screens/availability) answer to say they cannot serve, the database takes them off that team's rota at that service at once. The team's Head and Assisting Heads are told. A guest with no account comes off in the same way when somebody changes the answer for them, but then no message is sent.

### Call times

- Every team is due at **07:00** unless somebody sets another time. That 07:00 is fixed in the app. There is no setting for it.
- One time is kept for each team and each day.
- Changing it also corrects the call time held on clock-ins already made for that day, if the day is today or later.
- The [Dashboard](/screens/dashboard) shows each person their own call time.

### What else reads the rota

| Where | What it uses the rota for |
|---|---|
| [Checklists](/screens/checklists) | Who has which list, and which parts of it |
| [Clock In](/screens/clock-in) | Who is due in, and when |
| [Running order](/screens/running-order) | A session can take its leaders from a role. Putting somebody on that role makes them lead the session. If a planner takes them off one session, their assignment remembers it |
| [Dashboard](/screens/dashboard) | Your roles, your call time, and the activity list |
| [Team page](/screens/team-page) | Permanent people |

When a guest with no account gets one, their rota places move to the account.

### Seeing other people's changes

Changes made by anybody else appear without refreshing the page. When the app has been out of sight for a minute it stops listening, and it checks everything again when you come back.

In [a preview](/access/previews), the page behaves as it would for that kind of person, on exactly the team the preview picked.

## What it tells people

Everything here goes to the bell and, for people who allowed it, to their phone. **This page sends no emails.** These messages cannot be muted one by one. See [Notifications](/messages/notifications).

| When | Who is told | What it says |
|---|---|---|
| A team asks for somebody | The Head and Assisting Heads of the team that has them, except whoever asked | "A team has asked to borrow one of your volunteers" |
| The request is approved | Whoever asked | "Your rota release request was approved" |
| The request is denied | Whoever asked | "Your rota release request was denied" |
| Somebody on the rota says they cannot serve | The team's Head and Assisting Heads, except the person themselves | "(Name) can no longer serve at (service) on Sunday 1 Nov — their (team) role is unassigned again" |
| A call time is set or changed, for today or later | Everybody on the team, its Head and Assisting Heads, except whoever did it | "(Team)'s call time for Sunday 1 November is now 08:00." |
| A call time is put back | The same people | "(Team)'s call time for Sunday 1 November is back to the usual 07:00." |
| **Remind everyone** is pressed | Everybody on that team, its Head and Assisting Heads, except whoever pressed it | "Reminder: (Team) is called at 08:00 on Sunday 1 November." |
| **Remind every team of its call time** is pressed | Everybody on a serving team, its Head and Assisting Heads, except whoever pressed it. One message each | "Call times for Sunday 1 November: (Team) 08:00, (Team) 07:30." |
| Every week, Saturday at 20:00 out of the box | Everybody on a serving team, its Head and Assisting Heads, one message for each service day in the next seven days | The call times of their teams for that day |

More rules:

- A new call time message replaces an unread older one about the same team and day.
- A reminder skips anybody who has had a message about that team's call time in the last ten minutes. **Remind every team of its call time** skips anybody who has had the message for all teams in that time.
- A day that has passed is refused: **Choose a day still to come.**
- **Being put on a role, or taken off one, sends no message of its own.** The person sees it on their Dashboard and here. There is one case where they do hear: if the role leads a session in the running order, they get the running order's own message, "You are leading (session)…".

The [Dashboard's](/screens/dashboard) activity list also records each change: who was assigned, who was taken off, who came off because they cannot serve, and each change of a call time.

## What is kept, and for how long

| Table | What it holds | Deleted when |
|---|---|---|
| `rota_assignments` | One row for each person on each role at each service, with the checklist parts they carry | With the service, the team or the person's account |
| `guest_rota_assignments` | The same for guests with no account | With the service, the team or the guest |
| `rota_assignment_tags` | Which tags are on which assignment | With the assignment or the tag |
| `rota_release_requests` | Requests to borrow somebody | With the assignment they are about, the team that asked, or the account of whoever asked. An approved request goes at once, because approving removes that assignment. A denied one stays until then |
| `rota_tags` | The church's tags | When somebody deletes one in Settings |
| `department_role_permanents` | Who is permanent on which role | When the arrangement is ended, or with the role, team or account |
| `department_call_times` | One time for each team and day | When somebody presses **Back to 07:00**, or with the team. They do not go with the service, and no job clears old ones |

The page also reads services, sessions, availability answers, team members, guests, roles and role groups.

A service and everything on its rota is deleted **14 days after the service date** out of the box, by a job that runs each night at 03:00. The setting is **Services are kept for**. See [How long things are kept](/data/how-long-things-are-kept).

If a role is deleted from a team, assignments that used it stay, with the role's name as it was.

There is no undo on this page, and nothing from it goes to [Recently deleted](/data/recently-deleted). Somebody taken off by mistake is assigned again by hand. There is no export button here. Teams' rotas can go out with a service's running order, and people's times on the rota with the volunteers list: see [Exports](/data/exports).

[Erase data](/settings/erase-data) deletes every service, assignment, release request and call time at once.

More on the tables: [rota](/database/rota), [services](/database/services), [availability](/database/availability).

## Settings that change this page

| Setting | Where | Out of the box | Limits |
|---|---|---|---|
| **Days ahead** | [Page by Page](/settings/page-by-page), Services | 7 days | 1 to 60 |
| **Doors open before** | Page by Page, Services | 30 minutes | 0 to 240 |
| **Still on after** | Page by Page, Services | 15 minutes | 0 to 240 |
| **Editing stays open for** | Page by Page, Services | 60 minutes | 0 to 1,440 (24 hours) |
| **Services are kept for** | Page by Page, Services | 14 days | 7 to 365 |
| **Upcoming services start open** | Page by Page, Services | Off | On or off |
| **Finished services start open** | Page by Page, Services | Off | On or off |
| **Call times are sent to each team every** | Page by Page, Team Rota | Saturday | Any day, or Never |
| **Call times are sent at** | Page by Page, Team Rota | 20:00, church time | Any time |
| **Always show a service somebody is rostered on** | Page by Page, Team Rota | On | On or off |
| Tags, and the Team Coordinator's colour | [Settings › Team Rota](/settings/team-rota) | Night sky | See that page |
| The church's time zone | [Settings › General](/settings/general) | | |
| Team colours as a dot or a wash | [Settings › Appearance](/settings/appearance) | | Each person's own, on that phone |
| The page's name and place in the menu | [Settings › Menu](/settings/menu) | Team Rota | |
| Who may do what | [Access & Privileges](/settings/access-and-privileges) | As in the tables above | |

A team's roles, role groups, colour and permanent people are set on its [team page](/screens/team-page).

## When something goes wrong

| What you see | What it means | What to do |
|---|---|---|
| **Could not assign that role.** | The database refused, and the app has no plainer reason to give | Refresh the page and try again |
| **Could not change which checklists that role carries.** | The switch was not saved | Try again |
| **Could not remove that assignment.** | They are still on the role | Try again |
| **Could not send the request.** | The release request was not sent | Try again |
| **Could not answer the request.** | The answer was not saved. Often the request has gone: the person was already taken off, or the service was deleted. An Admin reads **That request is no longer there.** instead | Refresh the page |
| **That already exists.** | Somebody else has just asked for the same person | Wait for the answer to that request |
| **You don't have permission to do that.** | Your rights do not reach this team, or the service's rota has locked | Ask an Admin |
| **Could not reach the server. Check your connection and try again.** | No internet | Wait for a signal and try again |
| **The server took too long to respond. Check your connection and try again.** | A slow connection | Try again |
| **Something this depends on is missing — it may have been deleted while you were working.** | The service, role or person has gone | Refresh the page |
| **Only an Admin, the team's Head or Assisting Head, or somebody who already verifies for the team can name its Coordinator.** | See [Who can name a Team Coordinator](#who-can-name-a-team-coordinator) | Ask the team's Head |
| **That request has already been answered.** | Another Head was quicker | Nothing to do |
| **That service is over, so its rota is a record now.** | The rota has locked | It cannot be changed |
| **Only somebody who answers for that team can decide this.** | You may not decide for that team | Ask its Head |
| **Could not save that call time.** | The time was not saved, and nobody was told | Try again |
| **Could not set every team's call time.** | The change did not go through | Look at the times shown, then try again |

When the app knows the reason, it shows the reason in place of "Could not…". An Admin also sees the database's own words, under the message or in place of it, to pass on to whoever looks after the app.

Common questions:

- **Somebody is not in the Person menu.** They have not said they can serve at that service for that team, or they are not on that team.
- **A service is missing.** It is further ahead than **Days ahead**, and you are not on it.
- **A name is greyed in the Person menu.** They already hold a role in this team at this service.
- **Assign role is not there.** The rota has locked, or you do not have the right for that team.
- **Somebody permanent is not on the rota.** They said they cannot serve, they hold another role that day, or they were taken off that service by hand.

## Where it lives in the code

The page and its parts:

- `frontend/src/pages/TeamRotaPage.tsx`
- `frontend/src/components/CallTimesPanel.tsx`
- `frontend/src/components/NudgeButton.tsx`
- `frontend/src/components/ServiceSections.tsx`
- `frontend/src/components/FinishedServices.tsx`
- `frontend/src/components/FloatingServiceTitle.tsx`
- `frontend/src/components/ServiceRotaSheet.tsx` (the read only rota beside the running order)
- `frontend/src/components/RolePermanents.tsx`
- `frontend/src/components/ConfirmAction.tsx`
- `frontend/src/components/Lifespan.tsx`
- `frontend/src/components/PageGate.tsx`
- `frontend/src/components/DateTimeFields.tsx` (the time picker)
- `frontend/src/components/Select.tsx` (the menus)
- `frontend/src/components/Named.tsx` (the sign after a name)

The rules it follows:

- `frontend/src/lib/rotaWindow.ts` (which services are listed)
- `frontend/src/lib/rotaTeams.ts` (which teams are listed)
- `frontend/src/lib/rotaConflict.ts` (one role each)
- `frontend/src/lib/guestRota.ts`
- `frontend/src/lib/rotaTags.ts`
- `frontend/src/lib/rolePermanents.ts`
- `frontend/src/lib/roleGroups.ts`
- `frontend/src/lib/checklistParts.ts`
- `frontend/src/lib/callTimes.ts`
- `frontend/src/lib/serviceSections.ts`
- `frontend/src/lib/serviceWindow.ts`
- `frontend/src/lib/serviceState.ts`
- `frontend/src/lib/coordinatorSky.ts`
- `frontend/src/lib/humanError.ts`
- `frontend/src/lib/liveTables.ts`

On the server:

- `supabase/functions/push-notify/index.ts` (sends to phones)
- Database functions: `assign_to_rota`, `answer_release_request`, `rota_coordinator_label_guard`, `availability_dropout_frees_the_rota`, `guest_availability_dropout_frees_the_rota`, `rota_fill_permanents`, `set_role_permanent`, `remove_role_permanent`, `call_time_changed_notifies`, `remind_call_times`, `send_weekly_call_times`, `notify_on_rota_release_request`, `notify_on_rota_release_decision`, `service_has_finished`, `may`
- The nightly and weekly jobs are in [Timed jobs](/database/timed-jobs)
