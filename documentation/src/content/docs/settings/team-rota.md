---
title: Team Rota settings
description: The church's own tags for rota roles, and the colour of the Team Coordinator's row.
sidebar:
  order: 10
---

This room holds the two things about the [Team Rota](/screens/team-rota) that have controls of their own: the **tags** a Head can put on a role, such as "Shadow", and the **colour of the Team Coordinator's row**. Its address is `/settings/rota`. In Settings it is **Team Rota**, in the group **Pages**, with the line "Role tags, and how the Team Coordinator stands out."

The rota's other settings, such as how many days ahead it lists and when call times are sent, are in [Page by Page](/settings/page-by-page). That page links here.

## Who can open it

The right is **Rota settings**, key `settings.rota`, a row in [Settings › Access & Privileges](/settings/access-and-privileges).

| Who | Out of the box | Can the church change it |
|---|---|---|
| Owner | Yes | No, always yes |
| Admin | Yes | Yes |
| Overwatch | No | Yes |
| Pastor | No | Yes |
| Team Head | No | Yes |
| Assisting Head | No | Yes |
| Team Coordinator | No | Yes |
| Team Member | No | Yes |
| Church Member | No | Yes |
| Signed out | No. They are asked to sign in | No |

Somebody without the right does not see the room in Settings, and is sent back to [Settings](/settings/hall) if they type its address. The database holds the same rule: it refuses a tag or a colour from anybody without the right.

Reading is wider than changing. Anybody signed in can read the list of tags, because the labels are drawn on the rota for everybody.

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Key |
|---|---|---|---|---|---|---|---|---|---|---|
| Add, change, move, hide or delete a tag | Yes | Yes | No | No | No | No | No | No | No | `settings.rota` |
| Pick the Team Coordinator's colour | Yes | Yes | No | No | No | No | No | No | No | `settings.rota` |
| Put a tag on a role on the rota | Yes | Yes | No | No | Own team | Own team | No | No | No | `rota.tag` |

The last row happens on the [Team Rota](/screens/team-rota#the-assign-role-form), not here.

## What is on the page

On a phone, a link **All settings** at the top goes back to the list of rooms. On a wide screen the rooms are in a bar at the side.

### Tags

The tile's own words are: "Chips a Head can add to a role — "Shadow" for somebody learning it, and whatever else your church needs."

Each tag is one line, in the order they appear on the rota.

| What you see | What it does | When |
|---|---|---|
| The tag, in its colour | Shows it as it looks on the rota | Always |
| **Hidden**, on a faded line | Says it is not in use | When the tag is hidden |
| **↑** and **↓** | Move the tag up or down. Saved at once | Off at the top and bottom of the list, and while a move is being saved |
| **Hide** or **Show** | Stops or starts using the tag. Saved at once | Always. Off while a change is being saved |
| **Edit** | Opens the editor in place of the line | Always |
| **Delete** (red) | Asks, then deletes the tag | Always |
| **+ Add a tag** | Opens the editor for a new tag | While that editor is not already open |

Out of the box there is one tag, **Shadow**. With no tags, the tile says **No tags yet. Add the first below.**

While the tags load there are three grey bars. If something does not save, a red line under the list says so.

### The tag editor

Used both for a new tag and for a change. Only one is open at a time.

| Field | Kind | Needed | Limits and messages |
|---|---|---|---|
| **Name** | Text. The box shows "Shadow" in grey as an example | Yes | At most 24 letters. Two tags cannot share a name, whether in capitals or not: **There is already a tag called that.** |
| **Colour** | Colour buttons | Yes, one is always picked | Indigo, Blue, Sky, Aqua, Mint, Green, Lime, Butter, Yellow, Orange, Apricot, Coral, Pink, Rose, Purple, Tan, Grey, Ice |
| **Preview — how it looks on the rota** | A made up rota row | | Changes as you type and pick. With no name yet, the label says "Tag" |

The buttons are **Cancel** and **Add tag**, or **Save tag** when changing one. While it saves, the button says **Saving…**. It is off while the name is blank or already used. Pressing Enter in the name box saves too.

A new tag starts with a colour picked in turn from the list. It goes to the bottom, and is shown.

### Deleting a tag

The question is **Delete the (name) tag?** Under it: "It comes off every role that carries it, on every service. The roles themselves stay assigned. To keep the record but stop using it, hide it instead." The buttons are **Cancel** and **Delete**.

### Team Coordinator

The tile's own words are: "Their row on the rota is a starry sky, so the team can see who to look to. Keep the night, or pick a colour."

| What you see | What it does |
|---|---|
| **Sky colour** | Colour buttons. The first is **Night sky**, which is how it comes. After it are the same 18 colours as for tags |
| **Preview — how it looks on the rota** | A sample row, which shows the Team Coordinator's row in the colour picked |
| **Undo** | Goes back to the saved colour |
| **Save colour** | Saves it for the whole church. Says **Saving…** while it does |
| **Saved.** | Shows after it has worked |

**Undo** and **Save colour** can be pressed only when the colour picked is different from the saved one. Nothing changes on the rota until **Save colour** is pressed.

## How it works

**A tag is a label, not a rule.** Somebody tagged "Shadow" holds the role in full: it counts as their one role for that service, and it carries its checklist. If they should carry only part of the checklist, use the **Before**, **During** and **After** switches on the rota.

One assignment can carry several tags. They always appear in the order set here.

**Hiding and deleting are different.**

| | Hide | Delete |
|---|---|---|
| Offered when assigning a role | No | No |
| Drawn on the rota | No | No |
| Kept on the assignments that carry it | Yes | No |
| Can be brought back | Yes, with **Show** | No. A new tag with the same name starts empty |

```mermaid
flowchart TD
  A["A tag is no longer wanted"] --> B{"Might it be wanted again?"}
  B -- "Yes" --> C["Hide it"]
  B -- "No" --> D["Delete it"]
  C --> E["It leaves the rota, and Show brings it back everywhere it was"]
  D --> F["It comes off every role for good, and the roles stay assigned"]
```

**Changing a name or colour changes it everywhere at once**, on services already planned too. An assignment points at the tag and does not keep a copy of it.

**The Team Coordinator's colour** is one choice for the whole church. The row keeps its stars and looks the same in light and dark. People who have the app open see a new colour or tag without refreshing.

## What it tells people

Nothing. No message, push or email is sent when a tag or the colour changes.

## What is kept, and for how long

| Where | What | Deleted when |
|---|---|---|
| `rota_tags` | Each tag: name, colour, place in the list, shown or hidden | When somebody deletes it |
| `rota_assignment_tags` | Which assignment carries which tag | With the tag, or with the assignment, which goes with its service |
| `app_settings`, column `coordinator_color` | The Team Coordinator's colour. Empty means the night sky | Kept until changed |

There is no undo after deleting a tag, and tags do not go to [Recently deleted](/data/recently-deleted). There is nothing to export here.

More: [rota tables](/database/rota), [the settings table](/database/settings-table), [How long things are kept](/data/how-long-things-are-kept).

## Settings that change this page

| Setting | Where | What it changes |
|---|---|---|
| **Rota settings** | [Access & Privileges](/settings/access-and-privileges) | Who may open this room |
| **Tag roles** | Access & Privileges | Who may put the tags on roles |

## When something goes wrong

| What you see | What it means | What to do |
|---|---|---|
| **There is already a tag called that.** | The name is in use, perhaps by a hidden tag | Pick another name, or show the hidden one |
| **That already exists.** | Somebody else has just made a tag with that name | Refresh the page |
| **You don't have permission to do that.** | Your right was taken away while the page was open | Ask the Owner |
| **Could not reach the server. Check your connection and try again.** | No internet | Wait for a signal and try again |
| **Could not save that tag.** | The new or changed tag was not kept | Try again |
| **Could not change that tag.** | **Hide** or **Show** did not work | Try again |
| **Could not move that tag.** | The new order was not kept | Try again |
| **Could not delete that tag.** | The tag is still there | Try again |
| **Could not save that colour.** | The colour is as it was | Try again |
| **Changing that setting is not open to you.** | Your right to change the colour was taken away while the page was open | Ask the Owner |
| **Something went wrong loading this.** | The tags could not be read | Press **Try again** |

If a tag is not offered when assigning a role, it is hidden, or that person does not have the right **Tag roles** for that team.

## Where it lives in the code

- `frontend/src/components/RotaLookCard.tsx` (both tiles)
- `frontend/src/pages/SettingsPage.tsx` (the room itself)
- `frontend/src/lib/rotaTags.ts` (reading and saving tags)
- `frontend/src/lib/coordinatorSky.ts` (the starry row)
- `frontend/src/lib/teamColors.ts` (the 18 colours)
- `frontend/src/lib/appSettings.ts` (saving the colour)
- `frontend/src/lib/settingsSections.ts` (the room's name, line and place)
- `frontend/src/index.css` (how the sky is drawn)
