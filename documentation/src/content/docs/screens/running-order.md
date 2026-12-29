---
title: Running order
description: The page for one service, with every session in order, who takes it, and the buttons that run it on the day.
sidebar:
  order: 4
---

This page is one service from top to bottom: each part of it (a **session**), when it starts, how long it runs and who takes it. Before the day it is where the service is planned. On the day it is a clock that shows what is on now and what is running late. Afterwards it is the record of what happened. Its address is `/service-planner/:serviceId`, where the last part is the service's own id. It is reached from [the Calendar's Services view](/screens/calendar), from [the Service Planner](/screens/service-planner), from the Dashboard and from search.

## Who can open it

| Person | Out of the box |
|---|---|
| Owner | Yes, always |
| Admin | Yes |
| Overwatch | Yes |
| Pastor | Yes |
| Team Head | Yes |
| Assisting Head | Yes |
| Team Coordinator | Yes |
| Team Member | Yes |
| Church Member | Yes |
| Signed out | No |

- The right is `page.service_planner`. The church can change it in [Settings › Access & Privileges](/settings/access-and-privileges): everybody, people on a team, Heads, Admins, or the Owner alone. Everybody signed in counts as a Church Member, so while the Church Member's cell is Yes the page is open to all.
- If the church narrows the page, Overwatch still opens it unless it is also switched off for them in [Settings › Overwatch](/settings/overwatch).
- Somebody who may not open the page is taken to the Dashboard instead.
- Services, their sessions and who is on them are shared with the Dashboard and the Calendar, so everybody signed in can read them whether or not this page is open to them. The teams' rotas at the foot of the page are given only to somebody who may open it.
- See [Who can open each page](/access/page-access) for how page rights work.

## Who can do what

These are the values a new church starts with. Every row with a key is a cell in the grid that the church can change to **everybody of that kind** or **nobody**. The Owner may always do everything. An Admin starts with everything, and the Owner can take each one away. A right can also be given to one team or one named person.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Read the running order, notes, substitutes and translators | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | the page |
| Export it as an image or a PDF | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | the page |
| Read the teams' rotas chosen for the service | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | the page |
| Add, name, time, reorder, duplicate and remove sessions, clear the plan | Yes | Yes | No | No | No | No | No | No | No | `svc.sessions` |
| Put people on a session, write its note | Yes | Yes | No | No | No | No | No | No | No | `svc.sessions` |
| Describe what one person should do | Yes | Yes | No | No | No | No | No | No | No | `svc.sessions` |
| Change the service's name, date and link | Yes | Yes | No | No | No | No | No | No | No | `svc.manage` |
| Change when availability answers close | Yes | Yes | No | No | No | No | No | No | No | `svc.manage` |
| Delete the service | Yes | Yes | No | No | No | No | No | No | No | `svc.manage` |
| End the service, mark it **Not ended**, reopen it | Yes | Yes | No | No | No | No | No | No | No | `svc.manage` or `planner.end` |
| Press **Session started** | Yes | Yes | No | No | No | No | No | No | No | `svc.sessions` or `planner.start` |
| Press **Not started** | Yes | Yes | No | No | No | No | No | No | No | `svc.sessions` or `planner.hold` |
| **Add time** | Yes | Yes | No | No | No | No | No | No | No | `svc.sessions` or `planner.add_time` |
| **Skip this session**, **Put it back** | Yes | Yes | No | No | No | No | No | No | No | `svc.sessions` or `planner.skip` |
| **Assign substitute**, and describe what they should do | Yes | Yes | No | No | No | No | No | No | No | `svc.sessions` or `planner.substitute` |
| **Assign translator**, and describe what they should do | Yes | Yes | No | No | No | No | No | No | No | `svc.sessions` or `planner.translator` |
| **Add a session below** | Yes | Yes | No | No | No | No | No | No | No | `svc.sessions` or `planner.add_below` |
| **Remove this session** | Yes | Yes | No | No | No | No | No | No | No | `svc.sessions` or `planner.remove` |
| Add a new guest by typing a name | Yes | Yes | No | No | No | No | No | No | No | `svc.guests` |
| Save the running order as a template | Yes | Yes | No | No | No | No | No | No | No | `svc.templates`, with `svc.sessions` or `svc.manage` |
| Stop a repeat | Yes | Yes | No | No | No | No | No | No | No | `svc.repeat`, with `svc.sessions` or `svc.manage` |
| Choose which teams' rotas show | Yes | Yes | No | No | No | No | No | No | No | `svc.sessions` or `svc.manage` |
| See the page as others do (**Preview**) | Yes | Yes | No | No | No | No | No | No | No | `svc.sessions` or `svc.manage` |
| Write a private comment on a session | Yes | Yes | No | Yes | No | No | No | No | No | `svc.comment` |
| Read everybody's comments | Yes | Yes | No | Own only | No | No | No | No | No | `svc.comment_read` |
| Delete a comment | Own only | Own only | No | Own only | No | No | No | No | No | whoever wrote it |
| Open **Who is on the rota** | Yes | No | No | No | No | No | No | No | No | the Owner alone |

### The planner buttons

The nine `planner.` rights are the buttons of a session's menu, one by one. They let somebody at the desk run a service without being able to rename, reorder or clear the plan. They can be given to a kind of person in the grid, or to a whole team or one named person in **Settings › Page by Page › Service Planner › Planner buttons**. A team or person newly added there starts with four: **Session started**, **Not started**, **Add time** and **Skip**.

The database holds the same rules. Somebody with only some buttons can change only what those buttons change.

## What is on the page

### The top

| What you see | What it does | When it shows |
|---|---|---|
| **Services** (back link) | Goes to the Calendar's Services view, or to the Service Planner if the person may not open the Calendar | Always |
| The service's name | A field you type in. It saves on Enter or when you leave it. Emptied, the old name comes back | A field for `svc.manage` until changes close; plain text for everybody else |
| **Service date** | Opens a month to choose another day. The first session keeps its clock time on the new day and the rest follow it | As above; a plain date for everybody else |
| Links to this service's other pages | Availability, Team Rota, Checklists, Set Lists, Stage Layout, and from the service's day on Debriefs and Issues. Each opens on this service. They carry the names the church has given those pages in the menu | Only the pages this person may open |
| The service link, with ↗ | Opens the livestream, slides or folder in a new tab | When a link is set |
| **+ Add a link** or **Change link** | Opens the link form | `svc.manage`, until changes close |
| **Availability answers close** (or **closed**) and a day and time, then how it was worked out: **the night before**, a number of hours **before the service**, **when the service begins**, or **set for this service** | Says the deadline for answering whether you can serve | Until the end is called; not in Preview |
| **Change** | Opens **When answers close** | `svc.manage`, until changes close |
| **Repeats every week on Sunday**, **Repeats every two weeks on Sunday**, **Repeats monthly on the first Sunday** or **Repeats monthly on the 14th** | Says which repeat made this service. **Made by a repeat that has been stopped** when it no longer makes new ones | When the service came from a repeat |

The browser tab is named after the service.

### The buttons at the top right

| What you see | What it does | When it shows |
|---|---|---|
| **Undo** and what it undoes, for example **Undo starting Worship** | Puts back what the last change replaced: start times, added minutes, **Not started** marks, whether sessions were skipped and why, and the words of a note. Says **Undoing…** while it works | For somebody with a button that runs the order, once they have changed something. It remembers the last 25 changes, in this tab, since the page was opened. Its tooltip is **Only what has been changed since this page was opened** |
| **Done reordering** | Hides the drag handles again | After **Reorder sessions** |
| **Who is on the rota** | Opens the rota for this service, to read | The Owner, but not while [previewing](/access/previews) as somebody else |
| **+ Add Session** | Adds **New Session**, 5 minutes long, at the end. The first session of an empty service starts at 09:00. Says **Adding…** while it works | `svc.sessions`, until changes close |
| ⋯ | Opens the service's menu | Always |

### The service's menu (⋯)

| Item | What it does | When it shows |
|---|---|---|
| **Export** | Opens **Export the running order** | Always |
| **Stage Layout** | Opens the [stage plan](/screens/stage-layout) for this service | Always |
| **Reorder sessions** | Shows the drag handles | `svc.sessions`, once the service has started, with two sessions or more |
| **Preview** | Shows the page without the editing controls | `svc.sessions` or `svc.manage` |
| **Save as template** | Opens the template form | `svc.templates` as well, with at least one session |
| **Clear plan** (red) | Asks, then removes every session | `svc.sessions`, until changes close, with at least one session |
| **Stop repeating** | Asks, then stops the repeat | `svc.repeat`, while the repeat is running |
| **Delete service** (red) | Asks, then deletes the service | `svc.manage`, also after changes have closed |

In every menu the arrow keys move, Home and End jump to the first and last, Enter or Space chooses and Escape closes.

### Bars and boxes under the top

| What you see | What it says | When it shows |
|---|---|---|
| Purple bar **Preview**, which stays at the top as you scroll | **This is the running order as everyone who isn’t an Admin sees it.** with **Back to editing** | In Preview |
| Green bar **Finished** | **This service is over. The running order is a record of it now, still open to be corrected.** and **Changes close at** a time | After the service, to somebody who can still change it |
| The same bar | **This service is over, so the running order is now a record of it and can’t be changed.** | After the service, to everybody else |
| In the same bar | **Who turned up can still be marked on Availability. The After the service checklist stays open for a while.** | To `svc.sessions` or `svc.manage` |
| Red line | Why the last change was not saved | After a refused change, until the next one that works |

### The running order

The box is headed **Running order**, with the number of sessions and the total time, for example "9 sessions · 1h 20m". A skipped session takes no time. Added minutes are counted. **Countdown** opens [the large clock](/screens/countdown) for whoever may open it.

While it loads there are grey bars. A service with nothing in it shows only **No sessions yet.** and the boxes under it: the running order, **Service window** and the end of the service appear with the first session.

Down the left runs a line with a dot for each session:

| Mark | Meaning |
|---|---|
| Blue dot | The first session |
| Orange dot, and an orange tint on the card | Nobody is on the session. The tint stays while it is on now, although the dot turns green |
| Pulsing green dot, and a green card | On now |
| Green dot | Done |
| Hollow dot, a faded card and a crossed-out time | Skipped |
| Grey dot | Any other session |
| The line turning green | How far through the service is |
| The dashed card at the foot | The end of the service |

Beside the line, for each session:

| What you see | What it does | When it shows |
|---|---|---|
| Start time | On the first session it is a field, **Service start time**: change it and the whole service moves. On a phone that field is inside the card, labelled **Starts**. The others are worked out | The field: `svc.sessions`, until changes close |
| Length, for example **25 min** (**25m** for a planner on a phone) | Opens a ruler from 0 to 180 minutes. Drag it, or tap the number to type. Arrow keys move one minute, Shift with an arrow five, Page Up and Page Down ten, Home and End go to the ends. It saves when you let go. **Done**, Escape or a press elsewhere closes it | The ruler: `svc.sessions`. Others read the number |
| **+10m asked** and a total in brackets, for example (35 min) | Minutes granted during the service. The tooltip holds the reason | When time has been added |
| **+5 over** (red) or **5 early** (green) | How the session ran against its planned end | Once the next session has started, or the end has been called |
| A small clock, for example **4m 12s**, **1:29:14** from an hour up, or **40s** in the last minute | Counts down every second to the end of the session on now. Green while there is time left, amber **due** at zero, then red with a plus sign while the session is held open. Under it are the whole minutes, for example **73 min**, **`<1 min`** or **2 min over** | On the running session |

Inside the card:

| What you see | What it does | When it shows |
|---|---|---|
| ⠿ grip | Drag to move the session. With the keyboard: focus it and use the up and down arrows | `svc.sessions`: always before the service starts, afterwards only after **Reorder sessions** |
| Session name | A field that saves when you leave it | A field for `svc.sessions`, plain text for others |
| People, as pills with initials | For a planner, opens the list to choose from. A guest's note is shown under their name as **Note:** | Always |
| **Nobody assigned yet** (orange) | Says the session has nobody on it | When nobody is on it and it is not skipped |
| **Substitute** (amber, dashed) | Who steps in if the person cannot | When there is one, or after **Assign substitute** |
| **Translator** (purple, dashed) | Who translates it | When there is one, or after **Assign translator** |
| **Note** (teal) | A note for everybody who reads the running order | When there is one, or after **Add a note** |
| **Holding** (red) and **Not started yet — the one before it is still running, and its overrun is still counting.** | The session has been marked **Not started** | While it is held |
| **Skipped** and **Skipped —** and the reason | The session is not happening | When skipped |
| **+10 min added on request —** and the reason | One line for each time minutes were granted | When time has been added |
| Descriptions and comments | See below | To those allowed to read them |
| ⋯ | Opens the session's menu | When the person has at least one item in it |

### A session's menu (⋯)

Each person sees only the items they may use. When changes close, only **Add a comment** stays, and **Clear “Not ended”** while that hold is on. A skipped session has only **Put it back**, **Duplicate** and **Add a comment**.

| Item | What its second line says | What happens |
|---|---|---|
| **Session started**. A green **Next** badge marks the session to act on: the one marked **Not started** if there is one, otherwise the one on now, otherwise the next still to come | **Sets this to now and moves everything after it** | Opens the start dialog |
| **Not started** | **Holds the start until the one before it finishes** | The card says **Holding**. No times move |
| **Clear “Not started”** | **Takes “Holding” off: it starts at its planned time** | Takes the hold off |
| **Not ended**, on the last session only | **Keeps this session on past its time and counts the overrun until End service** | Holds the service open |
| **Clear “Not ended”** | **Stops holding: the service ends at its planned time** | Takes that hold off |
| **Add time** | **Grants extra minutes and moves the rest down** | Opens the added-time dialog |
| **Skip this session** | **Takes it out of the order without deleting it** | Opens the skip dialog |
| **Put it back**, on a skipped session | **Undoes the skip and returns it to the running order** | Done at once |
| **Assign substitute** | **Names who steps in if the person on it cannot** | Shows the substitute row |
| **Assign translator** | **Names who translates it as it is taken** | Shows the translator row |
| **Add a session below** | (none) | Adds **New Session**, 5 minutes, straight under this one |
| **Duplicate** | **A copy straight under it: name, length, team and note** | The people, comments and added minutes are not copied |
| **Add a note** | **Shown to everyone, and on the exported sheet** | Opens the note box |
| **Describe what** a first name **should do**, or **Describe what each person should do** | **Only they see it, on their Dashboard, and they are told** | Opens a box for each person with an account |
| **Add a comment** | **Private: not shown to the team** | Opens the comment box. Also on skipped sessions and after changes have closed |
| **Remove this session** (red) | (none) | Asks, for example, **Remove Worship?** **The session and everything written against it go, and the ones after it move up.** Then **Remove** or **Cancel** |

### The end of the service

The last card is headed **End of service**, with the time beside it and the word **planned** or **ended** under that.

| What it says | When |
|---|---|
| **Closes the running order and records when it really finished.** | To somebody who may end it |
| **Planned for** a time | To everybody else |
| **Marked not ended — Sermon will stay on past its time until you end the service.** (with the last session's own name) | **Not ended** is on and the planned end has not come |
| **Not ended yet — Sermon is still running, and its overrun is counting.** | **Not ended** is on and the planned end has passed |
| **Ended at** a time, then how the last session ran, for example **ran 5m over** or **finished 5m early** | After the end is called |

Its buttons are **Not ended** (press again to take it back; red while on), **End service**, and afterwards **Reopen service** (**Reopening…**). When changes close, **Not ended** and **End service** go, unless **Not ended** is on. **Reopen service** stays.

### Beside the running order

| What you see | What it is | When it shows |
|---|---|---|
| **Service window** | The total length and **end to end**, with **Doors at** and **closing around**. After the end is called it is the real length and **as it ran**, with what was planned. | With one session or more |
| **Add a session** | The church's list of usual sessions, each with its usual length. **Tap one to add it at the end, or drag it into place.** While you drag, a line shows where it will land. On a computer it is beside the running order and stays in sight as you scroll. On a phone it is straight under the running order. On an empty service it is at the foot of the page. With nothing on the list, only somebody with `svc.templates` sees the box, saying **No sessions on the list yet.** | `svc.sessions`, until changes close |
| **Change the list** | Goes to the list on [Service templates](/screens/service-templates) | `svc.templates` |
| **Needs attention** | Every session with nobody on it, marked **No lead**. Skipped ones are left out | When there is at least one |

### Team rotas

Under the running order is a box with the rotas of the teams chosen for this service, for everybody who reads the page. Each team has its coloured dot and its name, then its people by group with their roles. Somebody learning reads **Keys, shadowing**, or whichever role it is. People in no group are under **Also on** the team's name. A team with nobody on says **Nobody on the rota for this service yet.** Until a team is chosen, only people who may choose see the box, with the line **Show a team’s rota for this service here, for everyone who reads the running order, and on the export.**

**Choose teams** (or **Change teams**) opens **Which teams’ rotas show here**. It can still be changed after changes to the running order have closed.

| Field | Rules |
|---|---|
| A tick for each team that serves at services (**Loading the teams…** first) | Church teams that do not serve at services are not listed. 20 at most: **Choose 20 teams at most.** |
| **Also for the later services in this repeat** | Only on a service from a repeat. It replaces the choice on every later service of that repeat |

**Save** (**Saving…**) or **Cancel**. When it covers later services too, it says, for example, **Saved for this service and the next 7 in the repeat.** A failure says **Could not save which rotas show.**

### Choosing people

Pressing the people on a session opens a list with a box, **Search people…**, that matches any part of a name. The empty buttons read **Unassigned** or **Add someone**, **No substitute** or **Add a substitute**, **No translator** or **Add a translator**.

- People with an account are under **Team**. Others the church has named before are under **Guests**, and carry a **Guest** badge once chosen.
- Tick as many as take the session. The first row takes everybody off. **Done**, Escape or a press elsewhere closes it.
- A person is on a session once: as the one taking it, as a substitute, or as a translator.
- With two people or more, drag the pills or use the arrow keys on their grip to change the order. The cross on a pill takes that person off.
- A name nobody has can be added: **Add “name” as a guest**, **Goes on the guest list for next time too**. When it matches somebody already listed, it reads **Add “name” as a new guest**, **Someone else — not anyone listed above**. This needs `svc.guests` and a real name: letters, spaces, hyphens, apostrophes and full stops. The name is tidied to start with capital letters.
- Without that right it says **Nobody by that name. An Admin can add them to the guest list on Volunteers.**

### The start dialog

For a session called Worship it asks **Start Worship?** and says **It will be recorded as starting at 10:05, and everything after it moves to match.**

| Field | Needed | Rules |
|---|---|---|
| **Started at** | Yes, filled in with now | To the minute. It cannot be before the start of the session in front: **It cannot have started before the session in front of it, which began at 10:00.** |
| **Why?** | No. **Optional, but worth a few words.** | Only when sessions are jumped over. The dialog lists them under **This jumps over one session, which will be marked skipped:** or **This jumps over 2 sessions, which will be marked skipped:** |

**Cancel** or **Yes, start it now**.

### The skip dialog

It asks **Skip Worship?** and says **It stays in the running order marked as skipped, takes no time, and everything after it moves up.** The **Why?** box is optional. **Cancel** or **Yes, skip it**.

### Adding time

The heading is **More time for Worship** (the session's own name), with the planned length and what has been granted already.

| Field | Needed | Rules |
|---|---|---|
| **+5 min**, **+10 min**, **+15 min** | One of these or the ruler | 10 is chosen at the start |
| The ruler | | 1 to 120 minutes |
| **Who asked?** | No | A few words, shown on the card |

It shows **New length:** before you press. **Add 10 min** (with the number chosen, then **Adding…**) or **Cancel**.

### The link

**A link for this service**: **The livestream, the slides, a shared folder. It shows here and on the service’s card on the Dashboard, for everybody who can see the service.**

| Field | Needed | Rules |
|---|---|---|
| **Web address** | Yes. Saving it empty takes the link off | 2000 characters at most. An address that starts with www. gets `https://` put in front. Wrong: **That is not a web address. It should start with https:// or www.** |
| **What to call it** | No | 40 characters at most. Ready-made names: Livestream, Zoom, Slides, Song words, Sermon notes, Shared folder. Press the chosen one again to take it off. With no name it shows as **Open link** |

**Remove link**, **Cancel**, **Save link**.

### When answers close

**The deadline for saying whether you can serve at this service. After it only an Admin or the team’s head can change an answer.**

| Choice | What it means |
|---|---|
| **The church’s rule** | The deadline from the church's settings |
| **A time of its own** | A day and time. **For this service only. Every other service keeps the rule.** Nothing chosen: **Choose the date and the time.** After the service begins it warns: **That is after the service begins: answers would still be changing while it is on.** |

**Save** or **Cancel**.

### Notes, descriptions and comments

A session can carry three kinds of writing. They differ in who reads them.

| | Note | Description | Comment |
|---|---|---|---|
| Who reads it | Everybody who reads the running order | Only the person it is for, and whoever could write it | Whoever wrote it, and whoever has `svc.comment_read` |
| Who writes it | `svc.sessions` | Whoever may put that person on the session | `svc.comment` |
| Longest | 500 characters | 2000 characters | 1000 characters |
| On the export | Yes | No | No |
| Tells anybody | No | Yes, the person | No |
| Can be changed | Yes | Yes | No, only deleted by its writer |

- **Note** and description boxes save when you leave them. Enter makes a new line. Escape puts the old words back. Emptying the box removes it.
- Under the description boxes: **Saved when you leave the box. They are told, and read it on their Dashboard.** Only people with an account can have one.
- Where the service came from a template that says what to do in a session, that shows too, headed **From the template · whoever takes it reads this**. A person's own description takes its place on their Dashboard. Translators are not shown the template's words.
- Comments are headed **Comments** (**Comment** when there is one), with **Private — not shown to the team** beside it. The box says **What you want said about this session** until you type, with **Add comment** (**Saving…**) and **Cancel**. **Add a comment** under the last one opens it again. Each shows who wrote it (**You**, a name, or **Somebody no longer here**) and how long ago. Over the last 100 characters the box counts down, for example **40 left**, then **12 too many**. Empty: **Write the comment first.** Too long: **A comment can be 1000 characters at most; this is 1012.**
- **Delete** on your own comment asks **Delete this comment?** and says it **goes for good, for you and for whoever could read it.**

### Export the running order

The menu's **Export** opens a sheet with the service's name, date and number of sessions.

| Field | Choices |
|---|---|
| **Sheet** | **Dark** (**The sheet as the app shows it — for a phone, or a group chat.**) or **Light** (**Ink on paper rather than paper made of ink — for printing and pinning up.**). It starts as the app's own look |
| **Include the team rotas** | Ticked at the start. Shown only when rotas have been chosen. It names the teams that go under the running order |

**PDF** is **To print, or to attach to an email.** **JPG image** is **To drop straight into a chat or a group.** Both say **Preparing…** while they work, and the sheet closes when the file is made. **Close** shuts it before that. The file then downloads. Somebody who may email exports is asked what to do with the file first: see [Emailing a file](/data/exports#emailing-a-file). The file is named after the service's date, its name, and dark or light. If it fails: **Could not build that file.**

The file holds the times, lengths, names, people, substitutes, translators, notes and the notes kept about guests. Skipped sessions, descriptions and comments are left off.

### Save as template

A form with **Template name**, filled in with the service's name. It is needed: **Save** cannot be pressed while it is empty. The form has no Cancel, so choose **Save as template** again to close it. **Save** says **Saving…**, then **Saved "English Sunday" — pick it when creating a service.** A name already in use is refused.

The template keeps the names, planned lengths, order, the start time of the first session, and what the service's own template says to do in each. It does not keep people, notes, comments or added minutes.

### Who is on the rota

The Owner's sheet, for reading only: **sessions are still filled in here by hand.** With more than one team there is a tab for each, with its number of people. Below is who is on and in which role. A guest is marked **Guest**. With nobody on: **Nobody is on the rota for this service yet.** **Open the rota** goes to [Team Rota](/screens/team-rota) and **Done** closes it.

### The other questions it asks

| Question | What it says | Buttons |
|---|---|---|
| **End the service?** | The time it will be recorded as finishing, and that the running order becomes a record, how long it can still be corrected for, and that it is closed after that | **Cancel**, **Yes, end it** (**Ending…**) |
| **Clear the whole running order for "English Sunday"?** | How many sessions go. **The service itself, its checklists, and attendance stay. This can't be undone.** | **Yes, clear plan** (**Clearing…**), **Cancel** |
| **Delete "English Sunday" on** and the date | **Its running order, checklists, and attendance records go with it. This can't be undone.** For one from a repeat it adds **Only this one goes — the other services in the repeat stay as they are, and this date is not made again.** | **Yes, delete service** (**Deleting…**), **Cancel** |
| **Stop repeating English Sunday?** | **No more will be made from now on. Every one already in the planner stays exactly as it is — delete any you no longer want one at a time.** | **Stop repeating**, **Cancel** |

## How it works

### The start times

Only the first session has a start time that is chosen. Each one after it starts when the one before it ends. Added minutes count, and a skipped session takes no time. Changing the first start, a length, the order or the date works out the others again.

Sessions that come from the church's list and appear more than once are numbered from top to bottom, for example Worship 1 and Worship 2. The numbers are put right after anything is added, moved, renamed or removed. A name that is not on the list is never changed.

### From plan to record

```mermaid
stateDiagram-v2
  state "Planned" as P
  state "Running" as R
  state "Held open" as H
  state "Finished, can be corrected" as F
  state "Closed" as C
  [*] --> P
  P --> R: "First session starts"
  R --> H: "Not started or Not ended pressed"
  H --> R: "Hold taken off"
  R --> F: "End called, or planned end passes"
  H --> F: "End called, or 6 hours after the planned end"
  F --> C: "Correction time runs out"
  F --> R: "Reopened before the planned end"
  F --> H: "Not ended pressed, within 6 hours"
```

1. The service counts as running from the start of its first session that is not skipped.
2. It is finished when somebody presses **End service**. If nobody does, it is finished when the last session's time is up. Minutes added count, and skipped sessions do not. With every session skipped, it is finished when the last of them would have ended.
3. A session marked **Not started**, or **Not ended** on the last one, holds the service open past that time, for 6 hours at most. Calling the end takes **Not ended** off. A service left held closes for corrections 6 hours after its planned end, or when the correction time is up if that is later.
4. After the end, the running order can be corrected for a set time. A new church starts with 60 minutes. It is 720 minutes (12 hours) now. The **Finished** bar shows when it closes.
5. After that the database itself refuses changes to sessions, the people on them and descriptions. Comments can still be written, and the service can still be deleted or reopened.

Reopening clears the recorded end. If the planned end and the correction time are both long past, the running order stays closed, because the planned end counts again.

### Starting a session on the day

```mermaid
flowchart TD
  A["Press Session started"] --> B["Choose the minute it began"]
  B --> C{"Sessions between the one on now and this one?"}
  C -->|"Yes"| D["They are marked skipped, with the reason"]
  C -->|"No"| E["The one on now ends here"]
  D --> F["This one starts at that minute"]
  E --> F
  F --> G["Everything after it moves to match"]
  G --> H["The one before shows how far over or early it ran"]
```

- Starting a session early ends the one before it early. That one is not marked skipped.
- Starting a skipped session puts it back. Starting a held one takes the hold off.
- The page reads the running order from the database again before it works out the new times, so it acts on what is really saved.

### The other buttons on the day

| Button | What happens to the times |
|---|---|
| **Not started** | Nothing moves. The session in front goes on counting how far over it is |
| **Add time** | The planned length stays as it was. The added minutes are kept beside it, with the reason, and everything after moves down |
| **Skip this session** | If it is the one the service is on or waiting for, the next starts now. Further down, the ones after it move up into its place |
| **Put it back** | It takes its time again, and the ones after it move down |
| **Not ended** | Nothing moves. The last session counts how far over it is until **End service** |

### When answers close

The deadline for availability is worked out from this service. By the church's rule it is either a time the night before, or a number of hours before the first session begins. With the second, moving the first session moves the deadline. A service with no sessions uses the night before. See [Availability](/screens/availability).

### Repeats

Each service made by a repeat is its own. Changing or deleting one never touches the others, and a date that was deleted is not made again. Stopping a repeat only means no new ones are made. A job runs each night at 00:15 [UTC](/start/words#keeping-and-clearing) and keeps the next 8 weeks filled.

### Several people at once

A change made by one person appears on everybody else's open page without a reload. The page's own clock moves every 20 seconds, and the countdown every second.

## What it tells people

Both messages go to the bell, and to the person's phone if they have phone notifications on. Pressing one opens the Dashboard, where **Your sessions** is. No email is sent from this page.

| Message | To whom | When |
|---|---|---|
| **You are leading** (or **standing in for**, or **translating**) the session **at** the service, day and time | The person put on a session, if they have an account | When they are put on. Not when they put themselves on, not for a skipped session, not for a past or closed service. Once for a session in 30 minutes |
| A first name, **wrote what to do in** (or **changed what to do in**) the session, and **It is on your Dashboard.** | The person the description is for | When a description is written or changed. Not when you write your own. Once for a session in 30 minutes. It never says what was written |

- Somebody taken off a session again has the unread message removed.
- An unread message about a description goes when the description is removed.
- Notes and comments tell nobody.
- The Dashboard's activity list gets a line when a session is added, changed or removed, when somebody is put on or taken off, and when the service is moved, renamed, ended or reopened.
- Moving the deadline for answers also moves the reminder to people who have not answered. That is described in [Notifications](/messages/notifications).

## What is kept, and for how long

| What | Table |
|---|---|
| The service: name, date, link, when it ended, its own deadline | `services` |
| Sessions: name, start, length, note, skipped, held, added minutes | `service_sessions` |
| Who is on each session | `service_session_assignees` |
| Private comments | `service_session_comments` |
| Descriptions for one person | `session_person_notes` |
| People without an account | `guests` |
| The church's list of sessions | `session_kinds` |
| Repeats | `service_series` |
| Which teams' rotas show | `service_rota_teams` |

The tables are described in [Services](/database/services) and [Rota](/database/rota).

- A service and everything on it is deleted by itself once its date is more than 14 days ago. That takes its running order, rota, availability answers, checklist ticks, set list, team readiness, debrief, issues and polls with it. The church can choose from 7 to 365 days. The job runs each night at 03:00 UTC.
- Guests, templates and the church's list of sessions stay until somebody removes them.
- A session, a plan or a service deleted here is gone at once. It does not go to Recently deleted.
- **Undo** lasts as long as the page is open in that tab. Changes to names, lengths, people, order and the service itself are not in it. What a button changes, and what **Undo** puts back, is saved whole or not at all, so a running order that closes for corrections at that moment is never left half changed.
- Exported files are made in the browser and are not stored by the app. One that is emailed leaves a line saying who sent it and where, not the file.
- See [How long things are kept](/data/how-long-things-are-kept).

## Settings that change this page

| Setting | Where | What it does here |
|---|---|---|
| **Editing stays open for** | Settings › Page by Page › Services | How long a finished service can be corrected: 0 to 24 hours. Starts at 60 minutes, now 720 |
| **Services are kept for** | Settings › Page by Page › Services | How many days until the service is deleted |
| **Answers close** and the time or hours under it | Settings › Page by Page › Availability | The church's rule for the deadline shown at the top. Starts as 23:59 the night before |
| **The church’s time zone** | Settings › General | The clock the deadline is on |
| **Planner buttons** | Settings › Page by Page › Service Planner | Which teams and people have which buttons |
| The `svc.` and `planner.` rows, and who opens the page | [Settings › Access & Privileges](/settings/access-and-privileges) | Everything in the tables at the top |
| Which pages are open to Overwatch | [Settings › Overwatch](/settings/overwatch) | Whether Overwatch opens this page when it is closed to others |
| The names of the pages | [Settings › Menu](/settings/menu) | The words on the links under the service's name |
| The list of sessions | [Service templates](/screens/service-templates) | What **Add a session** offers, and which names are numbered |

## When something goes wrong

| What happened | What the page says or does |
|---|---|
| The service does not exist, or was deleted | **Service not found**. **It may have been deleted, or the link may be wrong.** With **Services** and **Back to the Dashboard** |
| The page could not load | **Something went wrong loading this.** With **Try again** and **Dashboard** |
| No connection | **Could not reach the server. Check your connection and try again.** The change is not saved |
| The server was too slow | **The server took too long to respond. Check your connection and try again.** |
| The person has no right to the change | **You don't have permission to do that.** |
| Another service that day has the same name | **A service of that name already exists on that date.** |
| Somebody removed the session first | On **Duplicate**, the Owner and an Admin read **That session has gone. Refresh to see the running order as it is now.** Others read **Could not duplicate the session.** |
| A template of that name is already there | The Owner and an Admin read **A template is already called "English Sunday". Give this one another name.** Others read **Could not save template.** |
| A description is written after changes have closed | **That service is over.** |
| Anything else | A line saying what was not done, from the next table. An Admin sees the database's own words as well |

| While | The line |
|---|---|
| Adding, duplicating or deleting a session | **Could not add the session.**, **Could not duplicate the session.** or **Could not delete the session.** |
| Changing a session, or who is on it | **Could not save that change.** or **Could not save who is on that.** |
| Writing what one person does in a session | **Could not save that description.** |
| Dragging sessions into another order | **Could not reorder the running order.** |
| Pressing a button that moves the clock | **Could not change the running order.** |
| Ending or reopening the service, or **Not ended** | **Could not change the service.** |
| Taking back the last change | **Could not undo that.** |
| Writing or deleting a comment | **Could not save the comment.** or **Could not delete the comment.** |
| Changing the service's own details | **Could not update the service.** |
| Clearing the plan, or deleting the service | **Could not clear the plan.** or **Could not delete the service.** |
| Stopping a repeat | **Could not stop the repeat.** |
| Saving a template | **Could not save template.** |

A refusal while saving a comment is shown in the comment's box, and the words typed stay there. A new order is saved whole or not at all.

## Where it lives in the code

- `frontend/src/pages/ServicePlannerPage.tsx`
- `frontend/src/components/SessionRunDialog.tsx`
- `frontend/src/components/AddTimeDialog.tsx`
- `frontend/src/components/LeadPicker.tsx`
- `frontend/src/components/SessionKindTray.tsx`
- `frontend/src/components/SessionComments.tsx`
- `frontend/src/components/SessionPersonNotes.tsx`
- `frontend/src/components/ServiceLinkControl.tsx`
- `frontend/src/components/AnswersCloseControl.tsx`
- `frontend/src/components/ServiceLinks.tsx`
- `frontend/src/components/ServiceRotaSheet.tsx`
- `frontend/src/components/ServiceRotasTile.tsx`
- `frontend/src/components/ExportServiceDialog.tsx`
- `frontend/src/components/ExportSheetDialog.tsx`
- `frontend/src/components/PlannerControlsCard.tsx`
- `frontend/src/lib/sessionRunPlan.ts`
- `frontend/src/lib/serviceState.ts`
- `frontend/src/lib/serviceProgress.ts`
- `frontend/src/lib/sessionKinds.ts`
- `frontend/src/lib/sessionAssignees.ts`
- `frontend/src/lib/plannerControls.ts`
- `frontend/src/lib/availabilityDeadline.ts`
- `frontend/src/lib/serviceSheet.ts`
- Database functions: `service_has_finished`, `service_sessions_apply`, `reorder_service_sessions`, `recalculate_session_chain`, `planner_control`, `planner_controls_guard_session`, `planner_controls_guard_service`, `set_service_rota_teams`, `session_assignee_is_told`, `may_write_session_person`
