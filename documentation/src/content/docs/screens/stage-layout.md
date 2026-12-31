---
title: Stage Layout
description: The picture of where every instrument, person, seat and piece of equipment stands for one service.
sidebar:
  order: 9
---

Stage Layout is a drawing of the building for one service: the stage, the hall, and any other area the church has named, one above the other in one picture. Things on it are called **blocks**. A block is a named box ("Drums"), a row of seats, or a picture of an item ("Camera"), and a person can be put on one. There are two screens: the list of services at `/stage`, and one service's drawing at `/stage/` followed by that service's id. On the menu it is **Stage Layout**, in the Services group.

## Who can open it

| Person | Out of the box |
| --- | --- |
| Owner | Yes, always |
| Admin | Yes |
| Overwatch | Yes, as anybody signed in. If the church narrows the page, Overwatch keeps it unless it is also turned off in [Settings › Overwatch](/settings/overwatch) |
| Pastor | Yes, as anybody signed in |
| Team Head | Yes |
| Assisting Head | Yes |
| Team Coordinator | Yes, as anybody signed in |
| Team Member | Yes |
| Church Member | Yes |
| Signed out | No |

- The right is `page.stage`. Out of the box it is "Everyone signed in".
- The church can narrow it to **Anyone on a team**, **Team Heads and Admins**, **Admins only** or **The Owner only**, and can give the page to one person or team by name. See [Page access](/access/page-access).
- Somebody who may not open the page does not see it on the menu. If they follow a link to it, they are taken to the Dashboard.
- The database enforces it. Layouts, blocks, comments, the history and requests to move a block are handed only to people who may open the page. The areas (their names and sizes) and the template library can be read by anybody signed in.

## Who can do what

Opening the page lets somebody look. Drawing is five separate rights, and out of the box only the Owner and Admins have them. The church gives them to teams in [Settings › Stage Layout](/settings/stage-layout), or to a role, a person or a team in [Access & Privileges](/settings/access-and-privileges).

| Action | Right | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Look at a layout, its comments and its history | `page.stage` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Export the drawing as a PDF or JPG | `page.stage` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Add a block, a row of seats or an item; duplicate a block | `stage.add` | Yes | Yes | No | No | No | No | No | No | No |
| Move, resize, turn, rename or recolour a block; change its corners, picture or seats; bring it to the front; put a person on it | `stage.edit` | Yes | Yes | No | No | No | No | No | No | No |
| Apply a template to an empty stage | `stage.edit` | Yes | Yes | No | No | No | No | No | No | No |
| Apply a template over blocks already drawn | `stage.edit` and `stage.delete` | Yes | Yes | No | No | No | No | No | No | No |
| Remove a block; clear the whole stage | `stage.delete` | Yes | Yes | No | No | No | No | No | No | No |
| Write a comment, or pin a note to a block | `stage.comment` | Yes | Yes | No | No | No | No | No | No | No |
| Delete your own comment or note | None: it is yours | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only |
| Delete anybody's comment or note | `stage.delete` | Yes | Yes | No | No | No | No | No | No | No |
| Keep a stage as a template straight away | `stage.edit` and `stage.templates` | Yes | Yes | No | No | No | No | No | No | No |
| Rename or delete a template | `stage.templates` | Yes | Yes | No | No | No | No | No | No | No |
| Ask for a stage to be kept as a template | `stage.edit` | Yes, saved at once | Yes, saved at once | No | No | No | No | No | No | No |
| Lock and unlock a block | Being an Admin or the Owner | Yes | Yes | No | No | No | No | No | No | No |
| Ask to move a locked block | `stage.edit` | Unlocks it instead | Unlocks it instead | No | No | No | No | No | No | No |
| Take back your own request to move a block | None: it is yours | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only |
| Answer a request to move a block | Being an Admin or the Owner | Yes | Yes | No | No | No | No | No | No | No |

Notes on the table:

- Each of the five `stage.` rights has only two answers, none or everywhere. There is no "own team" answer, because a layout belongs to a service and not to a team.
- A team that has been ticked for a right gives it to everybody on that team.
- Locking, and answering requests to move, go with being an Admin. They are not cells in the grid and cannot be given to anybody else.
- An Admin's own five answers start at Yes and the Owner can take each one away.
- Everything that changes the drawing stops when the service finishes, for everybody. See [When a layout becomes a record](#when-a-layout-becomes-a-record).

## What is on the page

### The list of services

| What you see | What it does | When it shows |
| --- | --- | --- |
| **Stage Layout**, with the line "Where everything and everybody stands — the stage and the hall in one picture, drawn once for the whole service." | The title | Always |
| A small line with a clock | Says when layouts lock and when they are deleted, using the church's own settings: "A layout locks when its service finishes. Every Tuesday at 03:00 the layouts of services already held are deleted, with their comments and history; one is deleted with its service 2 weeks after the service date in any case. Templates stay." With the clear set to Never, the middle part is left out | Always |
| **Today’s services** | Services on today's date that are not over | Only on a day with one |
| **Next service** | Every service on the next day that has any | When there is one |
| **Upcoming services**, with a count | Everything after that. Press the heading to open or shut it | When there are any. Shut at first, unless the church has chosen for it to start open |
| **Finished services**, with a count | Services that are over, or whose date has passed, newest day first. A line under it says how many days after its date a service is deleted, and when the oldest one here goes | When there are any. Shut at first, unless the church has chosen for it to start open |
| A day heading, such as "Today, Sunday, 6 September 2026", with "2 services" beside it | Groups the services of one day | Over each day |
| A tile for each service | Press anywhere on it to open that service's layout | One for each service |
| Pill **Record** on a tile | The service is in the finished list | Finished services |
| "12 blocks · changed 2 hours ago" | How many blocks are drawn, and how long ago a block was last moved or altered, a template was applied, or the layout was started. Adding or removing a block changes the number and not the time | A layout has been started |
| **Nothing drawn yet — open it to start.** | An invitation to draw | Nothing drawn, for somebody who may add or edit |
| **Nothing drawn yet.** | The same, for somebody who may only look | Nothing drawn |
| **Nothing was drawn.** | No layout was made | Finished services with no layout |
| Area names in small type, such as "Stage · Audience" | The areas every layout has | When there are areas |

Services on one day are in the order they start. One with no running order comes after those that have a start time. Every service in the app is listed, however far ahead.

What it says when there is nothing to list:

| Message | Meaning |
| --- | --- |
| **No areas to lay out. An Admin names them in Settings › Stage Layout.** | Every area has been deleted |
| **No services planned yet. Add one in the Service Planner and it appears here.** | There are no services at all |
| **No services coming up.** | Everything listed is finished |

While it loads, three grey bars hold the place. If it cannot load, a red strip says why, with **Try again** and **Dashboard**.

### The top of one service's layout

| What you see | What it does | When it shows |
| --- | --- | --- |
| **Stage layouts** (a back link) | Goes back to the list | Always |
| The service's name | The title | Always |
| The date, written out, and pill **Record** | The day. **Record** means the service is over and nothing can be drawn | The pill shows only once it is over |
| A row of small links | The same service on its other pages: **Running order**, Availability, Team Rota, Checklists and Set Lists, and from the day itself Debriefs and Issues. They use the names the church has given the pages | Only the pages this person may open |
| The small line with a clock | The same as on the list | Always |

If there is no such service, the page says **Service not found** and **It may have been deleted, or the link may be wrong.**, with **Stage Layouts** and **Back to the Dashboard**.

### The row of buttons

| Button | What it does | Who sees it |
| --- | --- | --- |
| **+ Add block** | Opens [Add a block](#add-a-block) | Whoever may add, before the service finishes |
| **Undo** | Takes back the last thing you did here. Resting on it says what, such as "Undo move Keyboard (Ctrl+Z)" | You, once you have changed something on this visit, before the service finishes |
| **Templates** | Opens [Templates](#templates) | Whoever may edit, before the service finishes; and whoever holds Templates, at any time |
| **Comments**, with a count such as "Comments (3)" | Opens or shuts the [comments](#comments) under the drawing. The count leaves out notes pinned to a block that is still there | Everybody |
| **History** | Opens or shuts the [history](#history) under the drawing | Everybody, once a layout has been started |
| **Export** | Opens [Export this layout](#export-this-layout) | Everybody, when at least one block is drawn |
| **Clear** (red, at the far end) | Asks **Clear the whole stage?**, "Every block comes off — 12 of them. Templates are not touched." When a block has notes it adds "The notes pinned to them move to Comments." There is **Cancel** and **Clear**. Afterwards it says **Stage cleared** | Whoever may delete, when something is drawn, before the service finishes |

Only one of the add, templates, comments, history and export panels is open at a time. A red strip under the buttons shows anything that went wrong. It goes when a later add, copy or undo works.

If there are no areas, the page says **No areas to lay out yet. An Admin names them in Settings › Stage Layout.**

For somebody who may neither add nor edit, a line above the drawing says **Nothing drawn yet.**, or **Nothing was drawn for this session.** once the service is over.

### The drawing

| What you see | What it means or does |
| --- | --- |
| A panel for each area | One area. They are stacked in the church's order with a gap between them |
| The name in a panel's top left corner | The area's name, in capitals |
| The grey band along the top | What the far edge is, such as "Back of stage" |
| The dashed blue line and words along the bottom | What the near edge is |
| Faint dots | The grid. A block's edges snap to it |
| A coloured box | A block, with its name and, under it, the person on it. The words are drawn dark or white to suit the colour |
| A coloured box with small chairs | A row of seats, with its name and how many. A person put on a row is not drawn on it; tap the row to see who |
| A line picture with a name under it | An item, drawn in its own colour with no box, and the person on it under the name |
| A blue line round a block | It is the one selected. A selected block is also drawn in front of the others |
| A white round grip at the block's bottom right corner | Pull it to resize. It shows on the selected block if you may move it |
| A small dark circle with a padlock | The block is locked |
| Thin red lines while you drag | Your block's edge or middle has lined up with another block, or with the middle of the area |
| A faded block with a dashed outline | A locked block you are proposing a new place for |
| A small sign after a person's name | Whether they are using the app now: green when they are, a grey ring when they are not. There is no sign while the app cannot tell |

How to work it:

| Do this | What happens |
| --- | --- |
| Tap a block | Selects it and opens [its details](#a-selected-block) under the drawing |
| Tap an empty place | Nothing is selected |
| Drag a block | Moves it, into another area too. It is saved when you let go |
| Pull the grip | Resizes it. It is saved when you let go |
| Drag an empty place | Moves the view |
| Turn the mouse wheel | Moves the view |
| Pinch, or hold Ctrl (Cmd on a Mac) and turn the wheel | Zooms |
| **−** and **+** under the drawing | Zoom out and in |
| The percentage between them | Fits the whole drawing back into view |

A block always stays whole and inside its area. The smallest is 40 by 40 units. Zoom runs from 20% to 300%; fitting a very large drawing into view can go down to 10%. The page fits everything into view when it opens, and does it again when the drawing's space changes shape. The zoom and the selected block are not remembered between visits.

Under the drawing, whoever may edit sees **Drag to move · pull the corner to resize · pinch or scroll to zoom**. An empty drawing says **Nothing drawn yet. Add a block, or start from a template.**, or only **Nothing drawn yet.** to somebody who may not add.

Pulling at a locked block does not move it. An Admin is told **Locked — unlock it first**. Anybody else who tries is told **Locked — ask an Admin, or propose a move**. Pulling at a block without the right to edit says nothing.

### Keys

| Key | What it does | Where |
| --- | --- | --- |
| Arrow keys | Move the selected block one grid step (20 units) | On the drawing, for whoever may edit |
| Shift and an arrow | Five steps (100 units) | The same |
| Delete or Backspace | Asks before removing the selected block | On the drawing, for whoever may edit and delete, when the block is not locked |
| Ctrl+D or Cmd+D | Duplicates the selected block | On the drawing, for whoever may add |
| Ctrl+Z or Cmd+Z | Undoes your last change | Anywhere on the page, except while typing in a box |
| Escape | Shuts an open sheet | Any sheet |

### A selected block

A tile opens under the drawing.

| What you see | What it does | Who sees it |
| --- | --- | --- |
| The name | Up to 40 letters. For an editor it is a box: change it and press Enter or tap elsewhere to save. Left empty, it goes back to what it was | Everybody. The box is for whoever may edit, on an unlocked block |
| "Placed by …, 3 Oct, 14:02 · last changed by …" | Who put it there and when, and who last changed it | Everybody. The second half shows once it has changed |
| **Lock** or **Unlock** | Fixes the block where it is, or frees it. Says **Locked — nobody moves it until it is unlocked** or **Unlocked** | The Owner and Admins, before the service finishes |
| **Remove** | Asks **Remove Keyboard?**, "It comes off the stage. The log keeps a line saying who removed it." When it has notes it adds "The notes pinned to it move to Comments." There is **Cancel** and **Remove** | Whoever may delete, on an unlocked block |
| An orange strip starting **Locked** | Who locked it and when. An Admin reads "Nothing on it changes until it is unlocked — Unlock first." Others read "Nobody can move or change it until an Admin unlocks it." | Everybody, on a locked block |
| **Propose a move** | Starts a request to move it. See [Locked blocks](#locked-blocks) | Whoever may edit and is not an Admin, on a locked block |
| A list of requests to move it | Who asked, where to (the area, when it is another one, and two numbers: units from that area's left edge and from its top), their reason and when. **Approve** and **Decline** for an Admin; **Withdraw** for whoever asked. **Decline** opens a line, **Why not?**, for a reason that can be left empty, and the button again sends the no: whoever asked reads the reason in their notification | Everybody, when there are any waiting |
| **Who is on it** | A list of everybody with an account, by first name, starting with **Nobody**. The box reads **Nobody yet** until somebody is chosen | Whoever may edit, unlocked |
| The person's name | Who is on it | Whoever may not edit it, when somebody is |
| **Colour** | Eleven round buttons: Blue, Indigo, Purple, Pink, Coral, Orange, Yellow, Green, Mint, Sky, Grey | Whoever may edit, unlocked |
| **Seats in this row** | A number from 1 to 60, saved on Enter or on leaving the box. More than 60 becomes 60; nothing, or less than 1, becomes 10 | Whoever may edit, on a row of seats |
| **Picture** | The nineteen pictures, to change which one it is | Whoever may edit, on an item |
| **Corners**: **Sharp** or **Rounded** | The shape of the box | Whoever may edit, on a block or a row of seats |
| **Turn 90°** | A quarter turn each press | Whoever may edit, unlocked |
| **Bring to front** | Draws it over the others | Whoever may edit, unlocked |
| **Duplicate** | Makes a copy a little down and to the right, and selects it. The copy has the same look and size. It has nobody on it, no lock and no notes | Whoever may add, on a locked block too |
| "160 × 100" | The block's width and height in units | Whoever may edit, unlocked |
| **Notes on this block** | Notes pinned to it, oldest first, with who wrote each and when. **No notes pinned here.** when there are none. **Delete** beside your own, and beside everybody's for whoever may delete while the block is unlocked | Everybody |
| A box reading "e.g. needs a second DI box", and **Post** | Writes a note, up to 500 letters | Whoever may comment, before the service finishes |

### Add a block

The sheet says "It lands in the first free spot; drag it where it goes — into another area too." Pressing any of these adds the thing, shuts the sheet and selects it. A cross in the corner, Escape or a tap outside shuts it without adding.

| Part | What it is | Needed | Limits |
| --- | --- | --- | --- |
| The area buttons | Which area it goes into. Starts on the selected block's area, or the first one. Shown when there is more than one | Yes | One of the church's areas |
| Name buttons | Usual names, added with one tap | No | See below |
| "Something else…" and **Add** | A name of your own | Yes, for **Add** to work | 40 letters |
| **A row of seats**: name | Starts as "Row A" | Yes, for **Add row** to work | 40 letters |
| **A row of seats**: how many | Starts at 10 | No | 1 to 60. More becomes 60; nothing, or less than 1, becomes 10 |
| **Add row** | Adds the row | | |
| **An item** | Nineteen picture buttons. "A picture of the thing, in whatever colour you give it. Rename it once it is down." | No | |

The names offered depend on the area's name:

| Area | Names |
| --- | --- |
| Stage | Keyboard, Drums, Bass, Electric guitar, Acoustic guitar, Lead vocal, Backing vocals, Pulpit, Monitor, Screen, Piano, Violin |
| Audience | Welcome desk, Sound desk, Camera, Prayer team, Kids corner, Reserved, Aisle, Exit |
| Any other | The first six of each |

The pictures are Camera, Carpet, Door, Microphone, Speaker, Monitor, Projector, Screen, Piano, Drums, Guitar, Pulpit, Table, Chair, Plant, Light, Flight case, Stairs and Cross.

A new block is blue with sharp corners. A named box is 160 by 100 units and an item 120 by 120. A row of seats is 90 high and as wide as its seats need, up to the area's width less 80. If the area is full, it is put near the middle.

### Templates

A template is "A layout kept for next time: the blocks and where they go, not who is on them." The library is the whole church's.

| What you see | What it does | Who sees it |
| --- | --- | --- |
| Each template's name and how many blocks it has | The library, by name. **No templates yet.** when it is empty, **Loading…** while it is read | Whoever has the sheet open |
| **Apply** | Puts the template on this service. If something is drawn, it first asks **Apply Full band?**, "It replaces the 12 blocks on this stage.", with **Cancel** and **Apply** | Whoever may edit, before the service finishes |
| **Rename** | Turns the name into a box (60 letters) with **Save** and **Cancel**. Escape leaves it as it was | Whoever holds Templates |
| **Delete** | Asks **Delete the template Full band?**, "It goes from the library for everybody. Stages it was applied to keep their blocks.", with **Cancel** and **Delete** | Whoever holds Templates |
| **Keep this stage as a template**: a name box and a button | Saves this drawing under a name, needed, up to 60 letters. The button reads **Save** for somebody who holds Templates ("It goes straight into the library.") and **Ask** for anybody else ("It is sent to an Admin, and appears here once they approve it.") | Whoever may edit, when something is drawn, before the service finishes |

The messages afterwards are **Template applied**, **Template renamed**, **Template deleted**, **Saved as a template** and **Sent to an Admin to approve**.

### Ask to move a block

Opens when you drop a locked block somewhere new after pressing **Propose a move**.

| Part | What it is |
| --- | --- |
| **Ask to move Keyboard** | "It goes to the Admins with where you dropped it. Nothing moves until one of them says yes." |
| A box: "Why — e.g. the camera needs it a metre to the left" | Your reason. Not needed. Up to 300 letters |
| **Cancel** | Shuts the sheet. You are still proposing, and can drag again |
| **Send the ask** | Sends it, and says **Sent to an Admin** |

While you are proposing, a line under the drawing says "Drag Keyboard to where it should go — the drop sends an ask, nothing moves yet.", with **Cancel** to stop. You can pull the corner as well, to ask for another size.

A request can be for a place in another area. When it is approved the block goes there.

### Comments

"About the layout as a whole. A note about one block is pinned to it instead — tap the block." Oldest first, each with who wrote it and how long ago. **Nothing said yet.** when there are none. A note whose block has been removed stands here too, marked "pinned to a block that has been removed".

- **Post** sends what is in the box ("Say something about the stage"), up to 500 letters. It cannot be pressed while the box is empty.
- **Delete** shows beside your own comments, and beside everybody's for whoever may delete before the service finishes. It does not ask first. Once the database has locked the finished layout, no comment or note can be deleted, your own included.
- Before anything has been drawn, somebody who may comment reads **Add a block first; the thread belongs to the drawing.**

A comment cannot be edited after it is posted.

### History

"Every change to this stage, newest first. Written by the database, so it cannot be tidied." It shows the newest 200 lines. **Nothing has happened yet.** when there are none. Resting on a time shows the exact date and hour.

| It records | In words such as |
| --- | --- |
| Adding, moving, resizing, turning | "Sam added Drums", "Sam moved Drums", "Sam resized Drums", "Sam turned Drums" |
| Renaming, recolouring | "Sam renamed Keys to Keyboard", "Sam recoloured Drums" |
| A person | "Sam put somebody on Drums", "Sam took the person off Drums" |
| Removing, clearing | "Sam removed Drums", "Sam cleared the stage" |
| Comments and notes | "Sam commented", "Sam pinned a note to Drums" |
| A template | "Sam applied the template Full band" |
| Locks | "Sam locked Drums", "Sam unlocked Drums" |
| Requests | "Sam asked to move Drums — “the camera needs it”", "Sam approved a move of Drums", "Sam declined a move of Drums" |

Changes to a block's corners, picture, number of seats or front-to-back order do not add a line, and nor does deleting a comment. A move or a resize that also changed something else adds one line for each. A name reads "Somebody" when that person's account has gone.

### Export this layout

| Part | What it does |
| --- | --- |
| The line under the title | The service, its date and how many blocks |
| **Sheet**: **Dark** or **Light** | The colours of the sheet. Starts on whichever the app is showing. Under it: "The sheet as the app shows it — for a phone, or a group chat." or "Ink on paper rather than paper made of ink — for printing and pinning up." |
| **PDF** | "To print, or to attach to an email." |
| **JPG image** | "To drop straight into a chat or a group." |
| **Close** | Shuts it |

The sheet is one A4 page. It lies on its side when the whole drawing is at least as wide as it is tall, and stands up when it is taller. It has the service's name and date, every area, every block, and a line at the foot with how many blocks there are, who changed it last and the date it was exported. Blocks keep their colours on both sheets. A turned block is drawn straight. The person is written on a named box, and not on a row of seats or an item.

The file is saved to the device, named from the date, the service, the word "layout" and the colour. A button reads **Preparing…** while its file is made. When it is made the sheet shuts. Somebody who may email exports is asked what to do with the file first: see [Emailing a file](/data/exports#emailing-a-file). If it cannot be made, the sheet stays open and says why.

## How it works

### One drawing for each service

A service has at most one layout. It is made the first time somebody adds a block or applies a template. Everybody on the page sees a change as it happens, without reloading. Each change is saved as it is made, so there is no Save button.

```mermaid
flowchart TD
  A["A service is planned"] --> B["Somebody adds a block or applies a template"]
  B --> C["The layout is made"]
  C --> D["Blocks are moved, named and given people"]
  D --> E{"Is the service over?"}
  E -->|"No"| D
  E -->|"Yes"| F["The layout is a record"]
  F --> G["The clear day comes"]
  G --> H["The layout, its comments and history are deleted"]
  D --> I["The stage is kept as a template"]
  I --> J["The template stays"]
```

### When a layout becomes a record

1. The page shuts drawing as soon as the service is over. That is when **End service** was pressed, or else the planned end of its last session.
2. If a session is marked not started, or the service is marked not ended, the page stays open for up to six hours past the planned end.
3. The database locks the layout for good once the correction time has passed. That time is the setting for how long editing stays open after a service, 60 minutes to begin with.
4. A service with no running order has no end time. Its drawing stays open to change until the layout is deleted, even though the list puts it under Finished once its date has passed.

After that everybody can still look, read the comments and history, and export.

### Locked blocks

A locked block is nobody's to change, an Admin's included, until it is unlocked. That covers its place, size, name, colour and person, and removing it. It also stops **Clear** and **Apply**, because both take every block off. Notes can still be pinned to it and it can be duplicated.

```mermaid
flowchart TD
  A["Somebody who may edit presses Propose a move"] --> B["They drag the block, give a reason and send"]
  B --> C["The Owner and Admins are told"]
  C --> D{"An Admin answers"}
  D -->|"Approve"| E["The block moves and stays locked"]
  D -->|"Decline"| F["The block stays where it is"]
  E --> G["Whoever asked is told"]
  F --> G
```

- One person has one open request for each block. Sending another replaces the first, without a second notification.
- Whoever asked can press **Withdraw** until it is answered. Nobody is told.
- The first answer counts. A second Admin is told **That request has already been answered.**
- An Admin who answers sees **Moved** or **Declined**.

### Keeping and using templates

```mermaid
flowchart TD
  A["Keep this stage as a template"] --> B{"Holds Templates?"}
  B -->|"Yes"| C["In the library now"]
  B -->|"No"| D["Request sent"]
  D --> E{"Answered in Settings"}
  E -->|"Approve"| F["In the library"]
  E -->|"Decline"| G["Not kept"]
  F --> H["The asker is told"]
  G --> H
```

- A template holds each block's area, name, colour, place, size, turn, kind, seats, corners and picture. It does not hold people, locks or notes.
- Somebody who holds Templates and uses a name already in the library replaces that template, without being asked.
- Approving a request does not replace the template of that name. If the name is taken, the day and month are added to the new one.
- Asking again with the same name replaces your own open request.
- Applying a template takes off every block and puts the template's on. It is all done or not done at all.
- A template finds an area by its name. If no area has that name any more, those blocks go into the first area.

### Undo

- It covers what you did yourself on this service since opening the page: the last 25 changes. It goes when you leave the page.
- Each undo is a new change. It is written to the history, and needs the right for whatever it does: putting a block back needs Add, taking one off needs Delete.
- A removed block comes back with its person, and with the notes pinned to it. Its lock does not come back.
- **Clear** and **Apply** can be undone. The blocks that were there go back.
- Comments, notes, locks, requests and changes to the template library cannot be undone.
- After it works, the page says **Undone:** and what it was.

### How blocks line up

Dragging and resizing move in steps of 20 units, the same as the dots. When an edge or the middle comes close to another block's in the same area, or to the middle of the area, it pulls onto it and shows the red line. How close depends on the zoom.

## What it tells people

Four things send a notification to the bell, and to the phones of people who have turned phone notifications on. None sends an email. None can be turned off on its own.

| When | Who is told | Words | Opens |
| --- | --- | --- | --- |
| Somebody asks to move a locked block | The Owner and every Admin, except whoever asked | **Somebody wants to move a locked block on a stage layout** | The list of services |
| A request to move is answered | Whoever asked, unless they answered it themselves | **Your request to move a block was answered** | The list of services |
| Somebody asks to keep a stage as a template | The Owner, every Admin and whoever else holds `settings.stage`, except whoever asked | **Somebody wants to keep a stage layout as a template** | [Settings › Stage Layout](/settings/stage-layout) |
| A request for a template is answered | Whoever asked, unless they answered it themselves | **Your stage template request was answered** | The list of services |

The words do not say which block, which service or what the answer was. The history on the layout does. Nobody is notified when a layout changes, when they are put on a block, or when a comment is written.

## What is kept, and for how long

The tables are described in [Database: stage](/database/stage).

| Table | Holds | When it goes |
| --- | --- | --- |
| `stage_layouts` | One row for each drawn service | On the clear day after the service, or with the service |
| `stage_blocks` | The blocks | When removed or cleared, with the layout, or when their area is deleted |
| `stage_comments` | Comments and notes | When deleted, or with the layout. A note outlives its block |
| `stage_layout_log` | The history | With the layout |
| `stage_move_requests` | Requests to move, and the answers | With the block or the layout, or with the account of whoever asked |
| `stage_areas` | The areas | When somebody deletes one in Settings |
| `stage_templates` | The template library | When somebody deletes one |
| `stage_template_requests` | Requests for templates, and the answers | With the account of whoever asked |

- **The clear.** On the church's clear day and hour, in church time, every layout whose service date has passed is deleted, with its blocks, comments, history and requests. It starts as Tuesday at 03:00. In late December 2026 the church has it on Tuesday at midnight. The job runs at ten past each hour, so it happens at ten past the chosen hour.
- **With the service.** When a service is deleted its layout goes too. Services are deleted by themselves 14 days after their date, unless the church changes that.
- **A person who leaves.** When an account is removed, their blocks and comments stay and their name comes off: the app writes "Somebody" instead.
- **Nothing here goes to Recently deleted.** A cleared or deleted layout cannot be brought back, apart from your own Undo while you are still on the page. Export it first if it is wanted.
- **Your own data.** Your requests to move a block and to keep a template are part of the copy of your data you can ask for in [Your account](/settings/your-account).

## Settings that change this page

| Setting | Where | What it does |
| --- | --- | --- |
| **Who may draw** | [Settings › Stage Layout](/settings/stage-layout) | Which teams may add, edit, delete, comment and keep templates |
| **Areas** | The same | The areas on every drawing: names, sizes and edge words |
| **Template requests** and **Template library** | The same | Answering requests, and deleting templates |
| **Layouts clear every** and **At** | The same, and [Page by Page](/settings/page-by-page) | When layouts of past services are deleted |
| Who can open the page, and each role's rights | [Access & Privileges](/settings/access-and-privileges) | The rights `page.stage` and the five `stage.` rights |
| Which pages Overwatch sees | [Settings › Overwatch](/settings/overwatch) | Whether Overwatch keeps this page when the church has narrowed it |
| How long editing stays open after a service | [Page by Page](/settings/page-by-page) | When the database locks a finished layout |
| How long services are kept | The same | When a service, and its layout, are deleted |
| Whether Upcoming and Finished start open | The same | How the list opens |
| The church's time zone | [General](/settings/general) | The clock the clear runs on |
| How long a passing message stays | The same | The short messages here |

## When something goes wrong

| What happened | What you see |
| --- | --- |
| No connection | **Could not reach the server. Check your connection and try again.** Nothing is kept to send later: do it again when you are back online. A block you moved goes back to where it was |
| The server was too slow | **The server took too long to respond. Check your connection and try again.** |
| Something was refused, such as adding a block | **You don't have permission to do that.**, or the rule that stopped it |
| Something failed and the app has no better words | One of the lines in the next table |
| Somebody locked, removed or finished it while you were dragging | Nothing is saved. The block goes back to where the database has it |
| The block you had selected was removed by somebody else | Its details close |
| Clearing with a locked block | "Clearing removes every block, and Keyboard is locked. Unlock first." |
| Applying a template with a locked block | "Applying a template replaces what is there, and Keyboard is locked. Unlock first." |
| Applying over blocks without the right to delete | **Applying a template replaces what is there, which you cannot delete.** |
| Applying a template that has just been deleted | **That template is gone.** |
| Renaming a template to a name already used | **That already exists.** |
| Undoing onto a block that is now locked or gone | An Admin reads "Keyboard is locked now — unlock it first." or **That block is no longer on the stage.** Anybody else reads **Could not undo that.** |
| Asking to move a block that has just been unlocked | **That block is not locked; move it.** |

| While | The line |
| --- | --- |
| Adding or copying | **Could not add the block.** or **Could not copy the block.** |
| Changing or removing | **Could not save the change.** or **Could not remove the block.** |
| Writing or deleting a comment or note | **Could not post that.** or **Could not delete that.** |
| Locking or unlocking | **Could not change the lock.** |
| Asking for a move, answering one, or withdrawing one | **Could not send the ask.**, **Could not answer that.** or **Could not take that back.** |
| Clearing | **Could not clear the stage.** |
| Templates | **Could not apply the template.**, **Could not save the template.**, **Could not rename the template.** or **Could not delete the template.** |

Admins and the Owner may see the database's own words under a message or in place of it, to help find the cause.

If a save got no answer and you press again, the app sends the same save with the same id, so a block or a comment is not made twice.

## Where it lives in the code

- `frontend/src/pages/StageLayoutIndexPage.tsx`
- `frontend/src/pages/StageLayoutPage.tsx`
- `frontend/src/pages/StageLayoutPage.test.tsx`
- `frontend/src/components/StageCanvas.tsx`
- `frontend/src/components/ExportSheetDialog.tsx`
- `frontend/src/components/ServiceLinks.tsx`
- `frontend/src/components/ServiceSections.tsx`
- `frontend/src/components/Lifespan.tsx`
- `frontend/src/lib/stage.ts`
- `frontend/src/lib/stageUndo.ts`
- `frontend/src/lib/stageIcons.ts`
- `frontend/src/lib/stageSheet.ts`
- `frontend/src/lib/useStageAccess.ts`
- `frontend/src/lib/useFinishedServices.ts`
- `frontend/src/lib/notificationLink.ts`
- `supabase/functions/push-notify/index.ts`
- `supabase/migrations/0155_the_stage_is_laid_out_before_sunday.sql`
- `supabase/migrations/0158_one_workspace_for_the_whole_service.sql`
- `supabase/migrations/0159_a_locked_block_is_nobodys_to_change.sql`
- `supabase/migrations/0160_a_block_can_be_a_thing_and_its_corners_are_its_own.sql`
- `supabase/migrations/0212_who_may_draw_the_stage_is_rows_in_the_grid.sql`
