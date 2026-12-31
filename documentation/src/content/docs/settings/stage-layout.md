---
title: Stage Layout settings
description: Which teams may draw the stage, the areas on every drawing, the template library, and when old layouts are deleted.
sidebar:
  order: 12
---

This room holds everything the church decides once for [Stage Layout](/screens/stage-layout), the page where the stage and the hall are drawn for each service. It has five parts: who may draw, the areas, template requests, the template library, and when layouts clear. Its address is `/settings/stage`. In Settings it is the row **Stage Layout**, "Which teams may draw the stage, and when layouts clear."

## Who can open it

| Person | Out of the box |
| --- | --- |
| Owner | Yes, always |
| Admin | Yes |
| Overwatch | No |
| Pastor | No |
| Team Head | No |
| Assisting Head | No |
| Team Coordinator | No |
| Team Member | No |
| Church Member | No |
| Signed out | No |

- Two rights open the room: `settings.stage` (this room's own) and `app.permissions` (changing the rights grid). Either is enough.
- The church can change both in [Access & Privileges](/settings/access-and-privileges). The Owner can take them from Admins, and either can be given to somebody else.
- Somebody with neither does not see the row. If they go to the address, they are sent to the front of Settings.
- The database checks every save again, so the room being closed on screen is not the only guard.

## Who can do what

| Action | Right | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Choose which teams may draw | `settings.stage` or `app.permissions` | Yes | Yes | No | No | No | No | No | No | No |
| Add, change or delete an area | `settings.stage` | Yes | Yes | No | No | No | No | No | No | No |
| Approve or decline a template request | `settings.stage`, or being an Admin or the Owner | Yes | Yes | No | No | No | No | No | No | No |
| See the template library here | Whatever opened the room | Yes | Yes | No | No | No | No | No | No | No |
| Delete a template | `stage.templates` | Yes | Yes | No | No | No | No | No | No | No |
| Change when layouts clear | `settings.stage` or `settings.pages` | Yes | Yes | No | No | No | No | No | No | No |

Somebody who came in with `app.permissions` alone sees two parts: **Who may draw** and **Template library**. The other three need `settings.stage`.

Whoever holds `settings.pages` sets the clear day and hour in [Page by Page](/settings/page-by-page), where the same two choices are drawn.

## What is on the page

The parts are listed here in the order they are drawn. On a phone, **All settings** at the top goes back to the list of rooms. On a wide screen the list stays at the side. A red strip at the top shows anything that could not be saved in the first four parts.

### Who may draw

"Everybody who can open the page can look. Tick what each team may do. Each role’s own answer — an Admin’s included — is in Access & Privileges."

| What you see | What it does |
| --- | --- |
| One row for each team, with its colour and name | The team being given rights |
| Five tick boxes on each row: **Add**, **Edit**, **Delete**, **Comment**, **Templates** | Ticked means everybody on that team may do it, on every service. A tick with **Heads only** beside it is for the team's Heads alone. That is chosen in [Access & Privileges](/settings/access-and-privileges), and saving other ticks here leaves it so |
| A list under the teams | What each word covers. See the next table |
| **What saving would do** | For each right you have changed, who would gain it and who would lose it, by name, or that nobody's answer changes. It shows only while something is changed. It reads **Working out who this changes…** while it is worked out, and **Could not work out who this changes.** if it cannot be |
| **Save who may draw** | Saves every tick you changed, at once. It can be pressed only when something has changed, and reads **Saving…** while it works |
| **Unsaved changes** | You have changed a tick and not saved it |

| Tick | What it allows |
| --- | --- |
| **Add** | Put new blocks on the stage |
| **Edit** | Move, resize, rename, recolour, and put a person on a block. Apply a template |
| **Delete** | Take blocks off, and clear the whole stage |
| **Comment** | Write in the thread under the stage, and pin a note to a block |
| **Templates** | Keep a layout as a template without asking, and rename or delete templates |

After saving, the page says **Stage access saved**. If there are no teams it says **No teams yet.**

### Areas

"The regions of every service’s workspace, drawn top to bottom in this order. Each has its own size and edge labels."

An area is one part of the building: the stage, the hall, a foyer. Each has its own small form.

| Field | What it is | Needed | Limits |
| --- | --- | --- | --- |
| **Name** | What it is called, in the corner of its panel | Yes | 40 letters. No two areas can have the same name |
| **Width** | How wide the panel is, in units | Yes | 400 to 4000. The arrows go in steps of 100 |
| **Height** | How tall it is, in units | Yes | 300 to 4000. The arrows go in steps of 100 |
| **Far edge says** | The words along the top | No | 40 letters |
| **Near edge says** | The words along the bottom | No | 40 letters |

| Button | What it does |
| --- | --- |
| **Save** | Saves that one area. It can be pressed when something has changed and there is a name. When it has saved, it goes grey again; there is no other message |
| **Delete** | Asks **Delete the area Foyer?**, "Every layout and template drawn for it goes too.", with **Cancel** and **Delete**. What that covers is under [Changing an area](#changing-an-area) |
| A box reading "New area, e.g. Foyer", and **Add area** | Adds an area at the bottom, 1200 by 700 units, with "Back" on its far edge and "Front" on its near edge. Change those afterwards |

A size outside the limits is refused with **That isn't allowed by the rules for this record.** A name already used is refused with **That already exists.** A new area goes to the bottom. If an area has been deleted before, the new one can share a place with the last one, and those two are then in order of name. There is no control here to change the order.

:::caution
Areas belong to every service at once. Deleting one takes away every block drawn in it, on every service's layout, locked blocks included. It cannot be undone and does not go to Recently deleted.
:::

### Template requests

"A layout somebody asked to keep. Yes puts it in the library; the asker is told either way."

| What you see | What it does |
| --- | --- |
| An orange "2 waiting" beside the heading | How many are waiting. It is not there when there are none |
| A row for each request | The name asked for, how many blocks, who asked and how long ago |
| **Approve** | Puts it in the library, and says **Template added** |
| **Decline** | Does not, and says **Request declined**. Pressing it opens a line, **Why not?**, to give a reason, and the button again sends the no. The reason can be left empty. Whoever asked reads it in their notification |
| **Nothing waiting.** | There are none |

Neither button asks you to confirm. Only waiting requests are listed: an answered one leaves the page.

### Template library

"Kept until somebody deletes them. They are never cleared with the layouts."

| What you see | What it does |
| --- | --- |
| A row for each template | Its name, how many blocks, and how long ago it last changed |
| **Delete** | Asks **Delete the template Full band?**, "Layouts already drawn from it are not touched.", with **Cancel** and **Delete**. There is no message afterwards; the row goes. It works only for somebody who holds `stage.templates` |
| **No templates yet. Keep one from any stage layout.** | The library is empty |

A template is made, renamed and used on a service's own [layout page](/screens/stage-layout), under **Templates**.

### When layouts clear

"In the church’s own time. Only layouts of services already held; templates stay."

| Setting | What it is | Choices | To begin with |
| --- | --- | --- | --- |
| **Layouts clear every** | "The day the stages of held services are wiped." | **Never**, or a day from Sunday to Saturday | Tuesday |
| **At** | "The hour, in the church’s time zone." It is hidden when the day is **Never** | 00:00 to 23:00, on the hour | 03:00 |

Under each is **How this works**, which opens a longer explanation, the name of the page it changes and what it is out of the box. An orange dot marks a choice you have changed and not saved.

| Button or line | What it does |
| --- | --- |
| **Save settings** | Saves the day and the hour, and reads **Saving…** while it works. Nothing changes for anybody until it is pressed |
| **Restore defaults** | Puts Tuesday and 03:00 back in the boxes. You still have to save |
| **Not saved yet — nothing changes for anybody until you press Save.** | You have a change waiting. The bar stays at the bottom of the screen until you save |
| **Saved.** | It is done |

## How it works

### Ticks and the rights grid

- A tick gives one of five rights to a team: `stage.add`, `stage.edit`, `stage.delete`, `stage.comment` or `stage.templates`. They are the same rights that [Access & Privileges](/settings/access-and-privileges) shows, so a change in either place shows in both.
- "The team" is everybody on its list, its Team Head and its Assisting Heads.
- Ticks only ever add. Taking one off does not stop somebody who has the right another way: by their role, by name, or through another team.
- What an Admin or any other role may do is not on this page. It is in the grid.
- Locking a block is not here either. It goes with being an Admin or the Owner.

```mermaid
flowchart TD
  A["Somebody tries to change a layout"] --> B{"The Owner?"}
  B -->|"Yes"| Y["Allowed"]
  B -->|"No"| C{"Does their role have the right?"}
  C -->|"Yes"| Y
  C -->|"No"| D{"Given to them by name?"}
  D -->|"Yes"| Y
  D -->|"No"| E{"Is one of their teams ticked?"}
  E -->|"Yes"| Y
  E -->|"No"| N["Not allowed"]
```

A person can also be blocked from a right by name in Access & Privileges. A block wins over a tick, except for the Owner and Admins. See [How rights work](/access/how-rights-work).

### Changing an area

- A change shows on every service's layout, for everybody, straight away.
- Blocks already drawn are not moved or shrunk when an area is made smaller.
- The names offered when adding a block follow the area's name: one list for "Stage", another for "Audience", and a mix for any other name.
- Templates remember an area by its name. After a rename, a template made under the old name puts those blocks in the first area.
- Deleting an area takes the blocks drawn in it off every layout, and leaves the rest of each layout alone. Templates stay in the library, with all their blocks. The blocks a template had for that area go into the first area when it is applied.

### Answering a template request

```mermaid
flowchart TD
  A["Somebody without the Templates right asks to keep a stage"] --> B["Whoever can answer is told"]
  B --> C{"Answered here"}
  C -->|"Approve"| D{"Is the name taken?"}
  D -->|"No"| E["Added under that name"]
  D -->|"Yes"| F["Added with the day and month after the name"]
  C -->|"Decline"| G["Not added"]
  E --> H["The asker is told"]
  F --> H
  G --> H
```

The template is the stage as it was when they asked. Later changes to that stage do not alter it. A name that is taken becomes, for example, "Full band (26 Dec)".

### When the clear runs

1. A job runs at ten past every hour.
2. It looks at the church's own clock. If the day and hour match the two settings, it goes on. If not, it does nothing.
3. It deletes the layout of every service dated before today, with its blocks, comments, history and requests to move.
4. Services still to come, services today, and templates are not touched.

So 03:00 means ten past three. With **Never**, a layout stays until its service is deleted, which happens by itself 14 days after the service's date unless the church has changed that. If the job misses its hour, it waits for the same hour the next week.

## What it tells people

| When | Who is told | Words | How |
| --- | --- | --- | --- |
| Somebody asks to keep a stage as a template | The Owner, every Admin and whoever else holds `settings.stage`, except whoever asked | **Somebody wants to keep a stage layout as a template** | The bell, and the phone for those who have turned it on. It opens this room |
| A request is answered | Whoever asked, unless they answered it themselves | **Your stage template request was answered** | The same. It opens Stage Layout |

Asking again under the same name before it is answered does not send a second one. Nothing here sends an email. Nobody is told when ticks, areas or the clear day change.

## What is kept, and for how long

| Table | What this room keeps in it | How long |
| --- | --- | --- |
| `permission_grants` | The ticks | Until somebody takes them off, the team is deleted, or the end date given in Access & Privileges passes |
| `stage_areas` | The areas | Until somebody deletes one |
| `stage_templates` | The library | Until somebody deletes one |
| `stage_template_requests` | Requests and their answers | Until the account of whoever asked is removed |
| `app_settings` | The clear day and hour, in `stage_clear_dow` and `stage_clear_hour` | Until changed |

Deleted areas and templates do not go to [Recently deleted](/data/recently-deleted) and cannot be brought back. The tables are described in [Database: stage](/database/stage), [Database: permissions](/database/permissions) and [the settings table](/database/settings-table).

## Settings that change this page

| Setting | Where | What it does |
| --- | --- | --- |
| Who holds `settings.stage` and `app.permissions` | [Access & Privileges](/settings/access-and-privileges) | Who can open the room, and which parts they see |
| The church's time zone | [General](/settings/general) | The clock the clear runs on |
| How long services are kept | [Page by Page](/settings/page-by-page) | When a layout goes if the clear is set to Never |
| The teams and their colours | [Teams](/screens/teams) | The rows under Who may draw |

## When something goes wrong

| What happened | What you see |
| --- | --- |
| No connection | **Could not reach the server. Check your connection and try again.** What you typed is still there |
| The ticks could not be saved | **Could not save who may draw.** |
| An area could not be changed | **Could not change the areas.** |
| A request could not be answered | **Could not answer that request.** |
| Somebody else answered it first | **That request has already been answered.** |
| A template could not be deleted | **Could not delete the template.** |
| The clear day could not be saved | **Could not save the settings.** |
| A part could not load | That part says why, and the rest of the room still works |

Admins and the Owner may see the database's own words under a message or in place of it, to help find the cause.

## Where it lives in the code

- `frontend/src/pages/SettingsPage.tsx`
- `frontend/src/components/StageSettingsCard.tsx`
- `frontend/src/components/StageSettingsCard.test.tsx`
- `frontend/src/components/GrantEffects.tsx`
- `frontend/src/components/ChangeEffects.tsx`
- `frontend/src/components/SettingRows.tsx`
- `frontend/src/components/SettingEntry.tsx`
- `frontend/src/lib/stage.ts`
- `frontend/src/lib/settingsCatalog.ts`
- `frontend/src/lib/settingsSections.ts`
- `supabase/migrations/0155_the_stage_is_laid_out_before_sunday.sql`
- `supabase/migrations/0158_one_workspace_for_the_whole_service.sql`
- `supabase/migrations/0212_who_may_draw_the_stage_is_rows_in_the_grid.sql`
