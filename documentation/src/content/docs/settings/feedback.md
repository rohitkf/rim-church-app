---
title: Settings › Feedback
description: One setting, how long feedback is kept once it has been marked Done or Won't do.
sidebar:
  order: 24
---

This room holds one setting: how long [feedback about the app](/screens/feedback) is kept after it has been settled. Its address is `/settings/feedback`. In the settings hall it is the blue card **Feedback**, with the line **How long settled feedback is kept.**

## Who can open it

| Who | Out of the box |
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
| Signed out | No |

- The right is `settings.feedback`. The Owner can take it from Admins, or give it to anybody else, in [Access & Privileges](/settings/access-and-privileges).
- Somebody without it does not see the card, and the address takes them back to the settings hall.
- **The database enforces the change.** Without the right, a save is refused with **Changing that setting is not open to you.**

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Change how long settled feedback is kept | Yes | Yes | No | No | No | No | No | No | No | `settings.feedback` |

Reading and answering feedback is a different right, `feedback.manage`. Somebody can hold one without the other.

## What is on the page

On a phone, **All settings** at the top goes back to the hall. On a wide screen the list of rooms stays at the side.

### The row

| What you see | What it does | When it shows |
|---|---|---|
| **Settled feedback is kept for** and **Done and Won’t do only — open feedback always stays.** | Names the setting. Tap the row to open it, tap again to close it | Always |
| **14 days**, another number of days, or **For ever** | What it is set to | Always |
| A small arrow at the end | Points the other way while the row is open | Always |
| An orange dot | "Changed, not saved yet" | After a change, until it is saved |

### The row, opened

| What you see | Kind | What it does |
|---|---|---|
| **Keep for ever** | A switch, off out of the box | On: settled feedback is never cleared, and the dial goes away. Off again: back to 14 days |
| A dial in days | A ruler you slide, from 1 to 365, with a number under every seventh mark | Sets the number of days |
| The number above the dial | A button | Tap it to type a number. Enter keeps it, Escape leaves it as it was. A number outside the range becomes the nearest one allowed |
| **Feedback** | A label | The page this setting changes |
| "out of the box: 14 days" | Text | What the app ships with |
| **Use default** | A button | Puts 14 days back. Shows only when it is something else |
| **How this works** | Opens a line of text | **Feedback the Owner has marked Done or Won’t do is deleted this long after it was settled, with its reply. Anything New or Looking into it is never cleared on a clock.** |

With the keyboard, the arrows move the dial by a day, Shift with an arrow by seven, Page Up and Page Down by fourteen, and Home and End go to 1 and 365.

### Saving

| What you see | When |
|---|---|
| **Save settings**, grey | Nothing has changed |
| **Save settings**, ready, and **Not saved yet — nothing changes for anybody until you press Save.** The bar stays at the bottom of the screen | Something has changed |
| **Saving…** | While it saves |
| **Saved.** | It worked |
| A red strip | It was refused, with the reason |

There is no second question before saving. Leaving the room without saving drops the change, and the app does not ask first.

Under it all: **Open feedback is never cleared on a clock.**

**Loading** is three grey bars. **Failed** is a red strip with the reason, **Try again** and a link to the **Dashboard**.

## How it works

```mermaid
flowchart TD
  A["Every night at 03:00 UTC"] --> B{"Kept for ever?"}
  B -->|"Yes"| C["Nothing is deleted"]
  B -->|"No"| D{"Marked Done or Won't do?"}
  D -->|"No"| C
  D -->|"Yes"| E{"Settled longer ago than the setting?"}
  E -->|"No"| F["It waits"]
  E -->|"Yes"| G["Deleted, with its reply"]
```

- The days are counted from when the feedback was **settled**, not from when it was sent.
- The new number is used for everything already settled, not only for what is settled from now on.
- UTC is the world's standard clock: 03:00 UTC is 03:00 in Britain in winter and 04:00 in summer.

:::caution
Choosing a shorter time can delete older settled feedback the same night, and it cannot be brought back.
:::

## What it tells people

Nobody is told when this changes. The [Feedback page](/screens/feedback) shows the new number under its title, and each settled piece shows when it will be cleared.

## What is kept, and for how long

The setting is one box in the church's single row of settings: `feedback_retention_days` in `app_settings`. Empty means for ever. See the [settings table](/database/settings-table).

Feedback itself is in `app_feedback`, described in [Platform](/database/platform). Every clock in the app is listed in [How long things are kept](/data/how-long-things-are-kept).

## Settings that change this page

| Setting | Where | What it does |
|---|---|---|
| Who can open this room | [Settings › Access & Privileges](/settings/access-and-privileges) | `settings.feedback` |

This room is also linked from the Feedback page's entry in [Page by Page](/settings/page-by-page).

## When something goes wrong

| What happens | What you see |
|---|---|
| No signal when saving | **No signal. This is waiting, and saves when the signal is back. Keep the app open.** |
| A save that waited for the signal is then refused | **The signal is back, but a change that was waiting did not save. Check it and try again.** With more than one it gives the number. Do it again |
| The connection drops part way | **Could not reach the server. Check your connection and try again.** |
| The save is refused | **Changing that setting is not open to you.** or **Could not save the settings.** |
| Somebody else is changing another setting | Neither undoes the other: a save sends only what was changed in this room |

## Where it lives in the code

- `frontend/src/pages/SettingsPage.tsx`
- `frontend/src/components/SettingsRoomCard.tsx`
- `frontend/src/components/SettingEntry.tsx`
- `frontend/src/components/SettingRows.tsx`
- `frontend/src/components/NumberDial.tsx`
- `frontend/src/lib/settingsCatalog.ts`
- `frontend/src/lib/settingsSections.ts`
- `frontend/src/lib/useSettingsDraft.ts`
- `frontend/src/components/SettingsRoomCard.test.tsx`
- Database functions: `app_settings_guard_rooms`, `apply_retention`
