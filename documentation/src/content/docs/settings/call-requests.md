---
title: Call Requests settings
description: The kinds of call people can ask for, and who a call can be handed to besides the Pastors and Admins.
sidebar:
  order: 16
---

This room holds the two things the church chooses about [Call Requests](/screens/call-requests): the **categories** somebody picks from when they ask for a call, and the **people and teams a call can be handed to**. Its address is `/settings/calls`. In Settings it is **Call Requests**, in the group **Pages**, with the line "What a call can be about, and who a call can be handed to."

The room opens with a reminder of how it all works: "People ask the Pastor to call them on the Call Requests page. Whoever oversees calls hands each request to somebody, reads their report, and closes it."

## Who can open it

Either of two rights opens the room. Both are rows in [Settings › Access & Privileges](/settings/access-and-privileges).

- **Oversee calls**, key `calls.oversee`. This is the one the room is really for.
- The right to change Access & Privileges itself, key `app.permissions`, because this room gives a right out.

| Who | Out of the box | Can the church change it |
|---|---|---|
| Owner | Yes | No, always yes |
| Admin | Yes, by both rights | Yes |
| Overwatch | No | Yes |
| Pastor | Yes, by **Oversee calls** | Yes |
| Team Head | No | Yes |
| Assisting Head | No | Yes |
| Team Coordinator | No | Yes |
| Team Member | No | Yes |
| Church Member | No | Yes |
| Signed out | No. They are asked to sign in | No |

Somebody with neither right does not see the room, and is sent back to [Settings](/settings/hall) if they type its address. The database holds the rules as well: it takes a change to the categories only from whoever oversees calls, and a change to who can be handed a call only from somebody with either right.

Somebody who opens the room only by the right to change Access & Privileges sees only the list of who a call can be handed to, which is theirs to change. The **Categories** tile is not shown.

Reading is wider than changing. Anybody signed in can read the categories, because the form to ask for a call shows them.

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Key |
|---|---|---|---|---|---|---|---|---|---|---|
| Add, rename, hide or show a category | Yes | Yes | No | Yes | No | No | No | No | No | `calls.oversee` |
| Choose who a call can be handed to | Yes | Yes | No | Yes | No | No | No | No | No | `calls.oversee` or `app.permissions` |
| Hand a call to somebody | Yes | Yes | No | Yes | No | No | No | No | No | `calls.oversee` |

The last row happens on [Call Requests](/screens/call-requests), not here.

## What is on the page

On a phone, a link **All settings** at the top goes back to the list of rooms. On a wide screen the rooms are in a bar at the side.

### Categories

The tile's own words are "What a call can be about:", then how many there are to choose from, then "Whoever asks for a call picks one."

| What you see | What it does | When |
|---|---|---|
| One line for each category | Shows its name, in the order the form offers them | Always |
| **Edit** | Opens the editor in place of the line | Off while another category is open |
| **Add a category** | Opens the editor for a new one, at the end of the list | While no category is open |
| **Hidden** and a number, such as "Hidden (2)" | Folded. The categories no longer offered, each with **Show again** | When at least one is hidden |

A new church starts with seven: Prayer, Counselling or advice, Family or marriage, Illness or hospital, Bereavement, Just to talk, and Something else.

### The category editor

| Field or button | What it does | Limits and messages |
|---|---|---|
| **Name** | What people see in the list. The empty box shows an example, "Like: A visit at home". Needed | At most 40 letters. "Give the category a name.", or "There is already a category called" and the name. Capitals make no difference |
| **Add it**, or **Save** | Saves at once and closes the editor | |
| **Cancel** | Closes it without saving | |
| **Hide from new requests** | Takes it off the form, at once | Only for a category that is already there |

Under **Hidden** it says: "Not offered for new requests. The requests that have one keep it."

- A category cannot be deleted, only hidden, so that an old request never loses its label.
- The order cannot be changed. A new one goes to the end.
- Renaming one changes the label on every request that has it, old ones included.
- If every category is hidden, the form to ask for a call leaves the question out.

### Who a call can be handed to

The tile's own words are: "Pastors and Admins can be, out of the box. Add anybody else here: they see only the requests handed to them, ring, and write a report."

| What you see | What it does | When |
|---|---|---|
| A list of teams and people, each marked **Team** or **Person** | Who has been added | When there are any. With none it says "Nobody else: the Pastors and the Admins." |
| **Remove** | Takes that team or person off the list | On every line |
| **Add a team…** | A list of the church's teams | Always. Once every team is on the list it reads "Every team is added" |
| **Add a person…** | Finds people by name and offers up to six, each as **Add** and the name | Always. "Nobody else by that name." when it finds none |
| A note | "A team means everybody on it, its Head and its Assisting Heads. A report is read only by whoever wrote it and whoever oversees calls." | Always |
| **What saving would do** | Names who would gain the right and who would lose it | While something has been changed but not saved |
| **Save** | Saves the whole list | Works once something has changed |

Nothing in this tile is saved until **Save** is pressed. Until then the bar says "Not saved yet — nothing changes for anybody until you press Save." While it saves, the button reads **Saving…**, and afterwards the bar says **Saved.** Leaving the room before that loses the change.

**What saving would do** says "Lets one more person do it, or do it further:" and "Takes it from one person, or narrows it:", with the number of people and their names. It may say "Working out who this changes…" for a moment, or "Could not work out who this changes." if that fails. If a change makes no difference, because everybody added could be handed a call already, it says that nobody's answer changes.

### Loading and failing

If the categories cannot be saved, a red line in the tile says why, or "The category could not be saved.", "The category could not be added." or "That could not be changed." If the list of people cannot be saved, it says "Could not save who may." What was chosen is still there to try again.

## How it works

The second tile gives out one right: **Make the calls they are handed**, key `calls.help`. It is the same right as the row in [Access & Privileges](/settings/access-and-privileges), and the names given here show there as well. A change in either place shows in both.

- Somebody with the right can be **chosen** by an overseer. It does not let them see any request until one is handed to them.
- A team given the right gives it to everybody on it, its Head and its Assisting Heads. Somebody who leaves the team loses it.
- Pastors and Admins do not need adding. They have the right by their role, unless the church turned their cell to No.
- Removing somebody who has a request to call does not take the request from them, but they can no longer report on it. Hand it to somebody else on [Call Requests](/screens/call-requests).

```mermaid
flowchart TD
  A["Somebody is added here"] --> B["They may be handed a call"]
  B --> C["An overseer hands them a request"]
  C --> D["They see that one request"]
  D --> E["They ring, and write a report"]
  E --> F["The overseer reads it and closes the request"]
```

## What it tells people

Nothing. Somebody added here is not told, and hears about it when a call is first handed to them. Those messages are listed in [Call Requests](/screens/call-requests#what-it-tells-people).

## What is kept, and for how long

| Table | What it holds | How long |
|---|---|---|
| `call_categories` | Each category: its name, its place in the list, whether it is hidden | For good. There is no delete |
| `permission_grants` | Each team or person the right was given to, by whom and when | Until it is removed |

See [Pastoral tables](/database/pastoral) and [Permission tables](/database/permissions).

There is no undo and no Recently deleted for this room. A category that was hidden comes back with **Show again**. A person who was removed is added again.

## Settings that change this page

| Where | What it changes |
|---|---|
| [Settings › Access & Privileges](/settings/access-and-privileges) | Who has **Oversee calls**, and so this room. Also who can be handed a call by their role |

## When something goes wrong

| What happens | Why | What to do |
|---|---|---|
| "There is already a category called" and a name | Another has it, perhaps a hidden one | Open **Hidden** and press **Show again** |
| Somebody added here is not in the list on a request | The change was not saved, or they are the one who asked for that call | Check the list here and press **Save** |
| "Giving that out is not open to you." | The person's own right was taken away while the room was open | Ask the Owner |
| "Could not reach the server. Check your connection and try again." | No signal, on a category | Try again once there is signal |
| "No signal. This is waiting, and saves when the signal is back. Keep the app open." | No signal, on the list of who can be handed a call | Leave the app open. It saves by itself |

## Where it lives in the code

- `frontend/src/components/CallSettingsCard.tsx`
- `frontend/src/components/AudienceEditor.tsx`
- `frontend/src/components/GrantEffects.tsx`
- `frontend/src/components/ChangeEffects.tsx`
- `frontend/src/lib/useGrantList.ts`
- `frontend/src/lib/callRequests.ts`
- `frontend/src/lib/settingsSections.ts`
- `frontend/src/pages/SettingsPage.tsx`
- `supabase/migrations/0383_a_call_is_handed_to_somebody_who_reports_back.sql`
