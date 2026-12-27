---
title: Service Templates
description: The usual shape of a service, saved once so that every new service can start from it.
sidebar:
  order: 5
---

A template is the usual shape of a service: when it starts, the sessions that always happen, how long each one lasts, and what the person taking each one should do. A "session" is one item in a service, such as Worship or Sermon. Choosing a template when making a service fills in its whole running order at once. This page is where templates are made, changed and deleted, and where the church keeps its list of sessions to pick from. Its address is `/service-planner/templates`.

There are four ways to it:

- **Manage templates ›** in the [new service form](/screens/service-planner#the-new-service-form).
- **Change the list** beside the sessions in a [running order](/screens/running-order).
- [Search](/screens/search), by "Service templates" or by a template's own name.
- The address.

## Who can open it

| Person | Out of the box |
|---|---|
| Owner | Yes, always |
| Admin | Yes |
| Overwatch | No |
| Pastor | No |
| Team Head | No |
| Assisting Head | No |
| Team Coordinator | No |
| Team Member | No |
| Church Member | No |
| Signed out | No. The sign-in page comes first |

Two things are needed:

1. The right **`svc.templates`**, "Build and edit service templates". The church can change every cell of it, an Admin's included, and can give it to one team or one person in [Access & Privileges](/settings/access-and-privileges).
2. The Service Planner page itself, **`page.service_planner`**, which starts open to everybody signed in.

Somebody without the right is sent to the list of services. Somebody the Service Planner is closed to is sent to the Dashboard.

**Every change is checked by the database.** The names, starting times and sessions of the templates, and the list of sessions, are shared with the planner, so everybody signed in can read them. What a template says to do in a session is read from the template only by whoever has `svc.templates`.

## Who can do what

There is one right for the whole page. The table shows how a new church starts; the Owner may always do everything.

| Action | Right | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|---|
| Make a template | `svc.templates` | Yes | Yes | No | No | No | No | No | No | No |
| Change a template | `svc.templates` | Yes | Yes | No | No | No | No | No | No | No |
| Write what to do in a session | `svc.templates` | Yes | Yes | No | No | No | No | No | No | No |
| Have a change reach upcoming services | `svc.templates` and `svc.sessions` | Yes | Yes | No | No | No | No | No | No | No |
| Delete a template | `svc.templates` | Yes | Yes | No | No | No | No | No | No | No |
| Change the list of sessions to pick from | `svc.templates` | Yes | Yes | No | No | No | No | No | No | No |
| Use a template for a single new service | `svc.manage` and `svc.sessions` | Yes | Yes | No | No | No | No | No | No | No |
| Save a service as a template, from its running order | `svc.templates` | Yes | Yes | No | No | No | No | No | No | No |
| Read what to do in a session you are on | None, being on the session is enough | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only |

The last row is what a person reads on their own Dashboard. Whoever has `svc.sessions`, `svc.templates` or `planner.substitute` for a service also reads the words in its running order.

Somebody with `svc.templates` but without `svc.sessions` can save a template. The upcoming services are then left alone and counted as "not yours to plan".

## What is on the page

### The top

| What you see | What it does |
|---|---|
| **Services**, with a back arrow | Goes to the list of services: the Calendar's Services view, or the Service Planner's own page for somebody the Calendar is closed to |
| **Service Templates** | The heading |
| A line under it | Says that a template is the start time and the sessions that always happen, and that picking one fills in the running order, "ready to tweak" |

### The template form

The same card makes a new template and changes an old one. It is headed **Create template**, or **Edit template** after **Edit** has been pressed on one below.

| Field | Kind | Needed? | Limits | When it is wrong |
|---|---|---|---|---|
| **Template name** | Text, with the hint "English Sunday service" | Yes | No set length. No two templates may have the same name | **Give the template a name and at least one session.** |
| **First session starts** | A time, which opens the [time sheet](#the-time-sheet) | It always has one | Starts at 10:00 | None |
| **Sessions** | The rows described below | At least one with a name | Rows without a name are dropped when you save | The same message as the name |

Above the rows it says **Say what to do in a session and whoever is put on it reads that on their Dashboard, in every service made from this template.**

**The buttons at the foot of the form**

| What you see | What it does | When it shows |
|---|---|---|
| **+ Add session** | Adds an empty row at the end, ready to type in | Always |
| **Total: 1h 25m** | The length of every row that has a name, added up. Under an hour it reads like **45m** | Always |
| [The upcoming services choice](#services-already-made-by-a-repeat) | Says what saving does to services already made | When changing a template that a repeat has made upcoming services from |
| **Create template** | Saves the new template | When making one |
| **Save changes** | Saves the changes | When changing one |
| **Saving…** | The same button, while it works | During a save |
| **Cancel editing** | Empties the form and goes back to **Create template**. It does not ask first | When changing one |

Nothing in this form is kept until it is saved. After a save the form empties, ready for another.

### Add a session: the chips

This row of chips is the church's own list of sessions. It shows when the list has something on it.

| What you see | What it does |
|---|---|
| **Add a session** | The heading |
| **Change the list** | Goes down to [Sessions to pick from](#sessions-to-pick-from) |
| **Tap one to add it at the end, or drag it into place.** | How to use them |
| A chip with a name and a length, such as "Worship 20m" | A tap adds that session at the end with its usual length. With a mouse it can be dragged between two rows, and a line shows where it will land |

On most phones a chip cannot be dragged. Tap it, then move the new row by its grip. If the form holds only its first empty row, the chip takes that row's place.

### A session row

| What you see | What it does |
|---|---|
| **⠿**, the grip | Hold and drag it to move the row. With the keyboard, go to the grip and use the up and down arrows |
| **1.**, **2.**, **3.** | The session's place |
| The name box, with the hint "Worship, Sermon, Announcements…" | The session's name. No set length |
| A length, such as "5 min" | Opens the [length ruler](#the-length-ruler). From 0 to 180 minutes, and a new row starts at 5 |
| **✕** | Takes the row out, without asking. Taking out the last one leaves an empty row |
| **+ What to do** | Opens a box under the name for what the person taking the session should do |
| **+ Session below** | Adds an empty row just under this one |

**The "what to do" box.** Its hint is "Three songs, then hand over to the MC…". It holds up to 2,000 characters and keeps line breaks, and it grows as you type. It is not needed. Emptying it and saving takes the words away. When a template is opened for editing, the boxes that have something in them are already open.

### The length ruler

| Way of using it | What it does |
|---|---|
| Drag the ruler | Slides through the minutes |
| Tap the number | Lets you type one |
| Left and right arrows, or down and up | One minute at a time |
| Shift with an arrow | Five minutes at a time |
| Page Up and Page Down | Ten minutes at a time |
| Home and End | The shortest and the longest |
| **Done**, Escape, or a tap anywhere else | Closes it. The length chosen is kept |

### The time sheet

It has a column of hours from 0 to 23 and a column of minutes in fives. Under them is **Or type it**, for any other minute. If what is typed is not a time it says **Type a time like 09.29, 9:29 or 21.45**. **Done** keeps the time, and cannot be pressed until what is typed is a time. **Cancel** leaves it as it was.

### Services already made by a repeat

A repeating service makes its services eight weeks ahead. When you change the template behind one, the form says how many upcoming services came from it, such as **3 upcoming services were made from this template by a repeat**, and offers a choice:

| Choice | What saving does |
|---|---|
| **Update them, keeping changes made to one by hand** | The starting choice. A service nobody has altered becomes the same as the template. In one that has been altered, only the parts that still match the old template are updated |
| **Update them all to match exactly** | Every one becomes the same as the template, and changes made by hand are lost |
| **Leave them as they are** | Only services made from now on use the new shape |

Under it the page says **A service already under way is never changed. People assigned to a session stay assigned.**

### The line after saving

After a template with upcoming services has been changed, a line under the form says what happened:

| It says | Meaning |
|---|---|
| **Saved. 3 upcoming services updated.** | These changed |
| **Saved. No upcoming service needed changing.** | They already matched |
| **One kept its own changes where it was edited by hand.** | Some of that service was left as somebody had made it |
| **2 upcoming services already under way or not yours to plan were left alone.** | One has begun, has a session skipped or held back, or you do not have `svc.sessions` |
| **One person already on that session was told there is something new to read.** | They were sent a [notification](#what-it-tells-people) |

When a template is saved without any of that, no line is shown. The form empties and the template is in the list below.

### Your templates

| What you see | What it does | When it shows |
|---|---|---|
| **Your templates** | The heading | Always |
| **Find a template** | Narrows the list as you type, and says how many were found. If none match it says so and suggests fewer letters | With two templates or more |
| The template's name | Names it | For each template |
| **First session at 10:00** | When it starts | For each template |
| **Edit** | Loads it into the form and goes to the top of the page. It replaces what is in the form without asking | For each template |
| **Delete** | Asks first, then deletes it | For each template |
| Grey bars | The list is loading | While it loads |
| A line that begins **No templates yet** | Invites you to make the first one in the form above | With no templates |
| A red strip with the reason and **Try again** | The list could not be loaded | When it fails |

**Delete** asks **Delete the template English Sunday service?** (with the template's own name) and says that only the template goes. **Delete** goes ahead and **Cancel** does not. See [Deleting a template](#deleting-a-template) for all that goes with it.

### Sessions to pick from

This card is the church's list of session names. It feeds the chips on this page and in every running order. **Each change here is saved as soon as it is made**; there is no save button.

| What you see | What it does |
|---|---|
| **Sessions to pick from** and a few lines of explanation | Say where the list is used, that repeated names are numbered, and that changes here never change a service already planned |
| **⠿**, the grip | Moves the session up or down the list |
| The name box | Changes the name. Saved when you leave the box or press Enter. If the name cannot be used, the old one comes back |
| A length | The usual length, from 1 to 180 minutes, on the same ruler |
| **✕** | Takes it off the list at once, without asking |
| A name box with the hint "Gospel Sharing", a length, and **Add to the list** | Adds a new one at the end. The length starts at 5 minutes. The button reads **Adding…** while it saves |
| **Nothing on the list yet. Add the sessions your services usually have.** | Shown when the list is empty |

| Rule for a name on the list | Message when it is broken |
|---|---|
| It cannot be empty | **Give it a name.** |
| 60 letters at most | The box takes no more than 60. If a longer one gets through, **Keep it to 60 letters.** |
| It cannot end in a number, because the app adds the numbers | **Leave the number off: the running order numbers it.** |
| A name can be there only once. Capital letters make no difference | **That one is on the list already.** |

### Leave this page?

If the form has changes that are not saved and you go to another page, the app asks **Leave this page?** and says **This template hasn't been saved yet. Leaving now discards it.** **Cancel** stays and **Discard changes** goes. Empty rows do not count as a change.

## How it works

### From template to service

```mermaid
flowchart TD
  A["A template: start time and sessions"] --> B["New service form"]
  B --> C{"Does it repeat?"}
  C -- "No" --> D["One service gets a copy of the sessions"]
  C -- "Yes" --> E["Each service in the next 8 weeks gets a copy"]
  E --> F["Each night, new dates get a copy of the template as it is then"]
  A --> G["What to do in each session"]
  G --> H["Looked up each time it is read, never copied"]
```

- The first session starts at the template's time. Each later one starts when the one before it ends.
- Names, lengths and order are **copied**. A service can then be changed freely without touching the template.
- A template can also be made the other way round. **Save as template** in a running order's ⋯ menu keeps that service's sessions, with the lengths they were planned at, and what its own template said to do in them.

### What to do in a session

The words are kept by template and by session name. When somebody looks at a session, the app finds the template the service came from and the words written there for a session of that name.

- They reach **every** service made from the template: single ones and repeats, those already made and those to come.
- A change shows straight away in all of them, whatever was chosen for the upcoming services.
- Capital letters make no difference to the match. If a session is renamed in one service, the template's words no longer show there.
- It works the other way too. If a session is renamed in the template, its words move to the new name, and a service where the session still has the old name no longer shows them.
- If two sessions in a template have the same name, the first one with words is used for both.
- If somebody has written a description for one person in one service, that person reads that one in its place.
- Translators are not shown the template's words.

### Numbered names

When a name from the church's list is in a template more than once, the app numbers them from the top: Worship 1, Worship 2. When only one is left, it loses its number. This is done after a session is added, removed or moved, and when you leave a name box. A typed name that matches one on the list, with or without a number after it, takes the list's spelling. Names that are not on the list are never touched.

### Changing a template that has upcoming services

Only services made by a **repeat** are updated, and only those dated today or later. A single service made from the template keeps the sessions it was given.

```mermaid
flowchart TD
  A["Save changes, with one of the two updates chosen"] --> B["Take each upcoming service of its repeats"]
  B --> C{"Begun, finished, a session skipped or held, or not yours to plan?"}
  C -- "Yes" --> D["Left alone"]
  C -- "No" --> E{"Is it still exactly the old template?"}
  E -- "Yes" --> F["Made the same as the new template"]
  E -- "No" --> G{"Which choice was made?"}
  G -- "Match exactly" --> F
  G -- "Keep changes by hand" --> H["Only parts that still match the old template change"]
```

In a service that was altered by hand, "parts that still match" means:

| Part | Updated when |
|---|---|
| A session's name | The session in the same place still has the template's old name |
| A session's length | The session in the same place still has the template's old length |
| The starting time | The first session still starts at the template's old time |

The comparison goes by place: the first session with the first, the second with the second. No session is added to a service that was altered by hand, taken out of it or moved in it. But when sessions are added, taken out or moved in the template, each place there holds a different session, so names and lengths that still matched are changed to what the template now has in that place. After a change like that, look through the services that kept their own changes, or choose to match exactly.

When a service is made the same as the template, it is done row by row: the first row becomes the first session, the second row the second, and so on. People stay on the row they were on. If the template now has fewer sessions, the rows left over are removed, along with whoever was on them. If you have changed the order, look through who is on what.

Saving is all or nothing. The template, its sessions, the words and the upcoming services are saved together, or none of them are.

### Deleting a template

| What | What happens to it |
|---|---|
| The template, its sessions and its "what to do" words | Deleted at once |
| The running orders of services already made from it | Stay as they are |
| What the template said to do, in those services | No longer shows, because it was read from the template |
| A repeat that used it | Goes on making services, but new ones have no running order |
| The church's list of sessions | Stays |

:::caution
If a repeat still uses a template, stop that repeat and start one with another template before you delete it. A repeat is stopped from any of its services, in the [running order](/screens/running-order).
:::

### Staying up to date

The list of templates and the list of sessions change by themselves on every open screen when somebody else changes them. What is typed in the form is not touched.

## What it tells people

Only one thing on this page sends a message: new or changed "what to do" words.

| | |
|---|---|
| When | A template is saved with words for a session that had none, or with different words |
| Who gets it | Each person with an account who is already on a session of that name, in a service made from the template, today or later, that has not ended |
| Who does not | The person saving, translators, anybody with a description written for them alone, and anybody on a session that is skipped |
| How many | One for each person, about their soonest session. Not again about the same session within 30 minutes |
| What it says | The writer's first name, then for example **wrote what to do in Worship (English on Sunday 4 October, 10:00). It is on your Dashboard.** If there were words before, it says **changed what to do in**. It does not repeat the words themselves |
| Where it goes | The bell, and their phone if they have turned that on. Tapping it opens the Dashboard |

If the words are taken out of the template, unread notifications about them are removed. Changing names, lengths, order or starting times tells nobody. No email is sent. See [Notifications](/messages/notifications) and [Phone messages](/messages/phone-push).

## What is kept, and for how long

| Table | What it holds | Kept for |
|---|---|---|
| `service_templates` | Each template's name and starting time | Until somebody deletes it |
| `service_template_sessions` | Its sessions, in order, with their lengths | As long as the template |
| `service_template_descriptions` | What to do in a session | As long as the template, or until the words are taken out |
| `session_kinds` | The church's list of sessions | Until each one is taken off |

The page also reads `service_series` and `services` to count the upcoming ones, and a save can change `service_sessions`. Columns and rules are in [Services in the database](/database/services).

- Nothing here is deleted by itself.
- **A deleted template cannot be brought back.** It does not go to [Recently deleted](/data/recently-deleted). If a service made from it is still there, its running order can be saved as a template again, without the "what to do" words.
- The page has nothing to export.
- [Erase data](/settings/erase-data) removes the templates only when the church's set-up is erased too. The list of sessions to pick from stays.

## Settings that change this page

| Setting | Where | What it changes |
|---|---|---|
| `svc.templates` | [Access & Privileges](/settings/access-and-privileges) | Who may use the page at all |
| `svc.sessions` | Access & Privileges | Whether a change can reach upcoming services |
| Who may open the Service Planner | Access & Privileges | Whether the address opens |
| **The church's time zone** | [General](/settings/general) | The clock that starting times are on when upcoming services are updated |

The list of sessions is a setting in all but name, and it is kept on this page and not in Settings.

## When something goes wrong

| What you see | Why | What to do |
|---|---|---|
| **Give the template a name and at least one session.** | The name is empty, or no row has a name | Fill it in and save again |
| **That already exists.** | Another template has that name | Use a different name |
| **Changing templates is not open to you.** | The right was taken away while the page was open | Ask the Owner |
| **You don't have permission to do that.** | The same, when adding to the list of sessions | Ask the Owner |
| **No signal. This is waiting, and saves when the signal is back. Keep the app open.** | The device was offline when something was saved. The button goes on reading **Saving…** | Keep the app open. It is sent when the signal is back, and a message says whether it saved |
| **Could not reach the server. Check your connection and try again.** | The connection dropped on the way | What you typed is still in the form. Save again when you are online |
| **The server took too long to respond. Check your connection and try again.** | A slow connection | The same |
| **Could not save template.** | Anything else | Try again |
| **Could not change that session.**, **Could not take that session off the list.**, **Could not put the list in that order.**, **Could not add that session.** | The list of sessions could not be saved | Try again. Nothing in the templates has changed |

An Admin also sees the database's own words: under the plain sentence when there is one, and in place of a **Could not** message.

## Where it lives in the code

- `frontend/src/pages/ServiceTemplatesPage.tsx`
- `frontend/src/components/SessionKindTray.tsx`
- `frontend/src/components/SessionKindsEditor.tsx`
- `frontend/src/components/NumberDial.tsx`
- `frontend/src/components/DateTimeFields.tsx`
- `frontend/src/components/DragHandle.tsx`
- `frontend/src/components/UnsavedChangesGuard.tsx`
- `frontend/src/lib/sessionKinds.ts`
- `frontend/src/lib/templateDescriptions.ts`
- `frontend/src/lib/sessionPersonNotes.ts`
- `frontend/src/lib/formDirty.ts`
- `frontend/src/lib/useDragReorder.ts`
- `frontend/src/lib/useKindDrop.ts`
- `frontend/src/lib/queries.ts`
- `frontend/src/lib/humanError.ts`
- `frontend/src/lib/heldSaves.ts`
- `supabase/migrations/0012_service_templates.sql`
- `supabase/migrations/0222_editing_a_template_updates_the_services_it_made.sql`
- `supabase/migrations/0341_a_description_in_the_template.sql`
- `supabase/migrations/0402_a_list_of_sessions_to_pick_from.sql`
