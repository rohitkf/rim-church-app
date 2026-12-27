---
title: General
description: The settings that belong to the whole church, such as its time zone, what each bell keeps, how long deleted things wait, and who to ask about privacy.
sidebar:
  order: 8
---

This room holds the settings that every page reads: the church's time zone, how many notifications each person's bell keeps, how long the short messages at the bottom of the screen stay, and how long a deleted thing can be put back. It also holds the church's own words for the page about privacy. Its address is `/settings/general`. In Settings it is the row **General**, "The church's time zone, the bell, and how long deleted things can be put back."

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

- One right opens the room and saves everything in it: `settings.general`. In [Access & Privileges](/settings/access-and-privileges) its row reads "Change the church's time zone and the bell — General".
- The church can change it. The Owner can take it from Admins, and it can be given to any other role, to a team, or to one person by name.
- Somebody without the right does not see the row. If they go to the address, they are sent to the front of Settings.
- The database checks every save again. Being shut out on screen is not the only guard.

## Who can do what

| Action | Right | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Change the time zone | `settings.general` | Yes | Yes | No | No | No | No | No | No | No |
| Change what the bell keeps | `settings.general` | Yes | Yes | No | No | No | No | No | No | No |
| Change how long a message stays | `settings.general` | Yes | Yes | No | No | No | No | No | No | No |
| Change how long deleted things wait | `settings.general` | Yes | Yes | No | No | No | No | No | No | No |
| Write the words on the privacy page | `settings.general` | Yes | Yes | No | No | No | No | No | No | No |
| Read those words on the privacy page | None: it is open to anybody | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |

## What is on the page

There are two parts: the list of settings, and a card for the privacy page. They are saved separately. Each has its own button.

On a phone, **All settings** at the top goes back to the list of rooms. On a wide screen the list of rooms stays at the side.

### The settings

| Setting | What it says under it | Out of the box | What can be chosen |
| --- | --- | --- | --- |
| **The church's time zone** | "Every deadline and call time is on this clock. Summer time looks after itself." | `Europe/London` | Any time zone name the database knows |
| **Each person's bell keeps** | "Their newest ones. Older ones they have read are deleted as new ones arrive." | 10 notifications | 5 to 50 |
| **A message stays for** | "The short messages at the bottom of the screen, like “Saved”." | 3 seconds | 2 to 20 seconds |
| **Deleted things can be put back for** | "Then they are gone for good. An expense claim, a call request, a diary entry, a guest pastor or a visit." | 30 days | 1 to 90 days |
| **Bell notifications are also cleared after** | "On top of the per-person limit above." | For ever | For ever, or 1 to 365 days |

Under the list it says "These are the whole church's, not a page's — every page reads them."

### How to change a number

Each number is one line with its value on the right, such as "10 newest", "3 seconds" or "For ever". Press the line and it opens. Only one is open at a time.

| What you see | What it does | When |
| --- | --- | --- |
| A ruler | Drag it left or right to change the number | The line is open |
| The number above the ruler | Press it to type a number instead, and press Enter to accept it. Escape, or an empty box, leaves the number as it was. A number that is too big or too small is moved to the nearest one allowed | The line is open |
| Arrow keys | Move the number by one step. With Shift they move by a bigger step, and Page Up and Page Down by two bigger steps. Home and End go to the smallest and the largest | The ruler is chosen with the keyboard |
| Small labels | The pages this setting changes | The line is open |
| "out of the box: …" | The number a new church starts with | The line is open |
| **Use default** | Puts the number back to that one | It is set to something else |
| **How this works** | Opens a longer explanation | The line is open |
| An orange dot | The value has been **Changed, not saved yet** | Before you save |

**Bell notifications are also cleared after** has a switch as well, **Keep for ever**. Turn it off and the ruler appears, starting at 90 days.

**The church's time zone** is a box to type in, with **How this works** under it. The pages it changes and "out of the box: Europe/London" are inside that. It has no **Use default**: to go back, type the name again. As you type it offers twelve common ones: `Europe/London`, `Europe/Dublin`, `Europe/Berlin`, `America/New_York`, `America/Chicago`, `America/Los_Angeles`, `Asia/Kolkata`, `Asia/Dubai`, `Africa/Lagos`, `Africa/Nairobi`, `Australia/Sydney` and `UTC`. Any other name of the same kind works too.

### Saving the settings

| What you see | What it does |
| --- | --- |
| **Save settings** | Saves every change in the list at once. It can be pressed only when something has changed |
| "Not saved yet — nothing changes for anybody until you press Save." | You have changed something. The button stays at the bottom of the screen so it cannot be missed |
| **Saving…** | The save is on its way |
| **Saved.** | It is done. Everybody's app picks it up |

Only what you changed is sent. A different setting that somebody else has saved stays as they set it. If two people save the same setting, the last one to save wins.

### On the page about what is kept

This card fills in the church's part of [the privacy page](/screens/privacy-page), "What the app keeps about you". It says: "Who people should ask about their information, where to write, and anything the church wants said in its own words."

:::caution
The privacy page is open to anybody, signed in or not. Put nothing here that is not for everybody.
:::

| Field | What it is | Needed | Limit |
| --- | --- | --- | --- |
| **Who to ask** | A name or a role, such as "The church office" | No | 120 letters |
| **Their email address** | Where people write about their information | No | 254 letters. It has to look like an email address |
| **The church's postal address** | Where a letter goes | No | 500 letters |
| **In the church's own words** | Shown under its own heading, exactly as typed. For what only the church can say: its reasons in law for keeping things, its charity number, its own policy | No | 4,000 letters |

| Button | What it does | When |
| --- | --- | --- |
| **Save** | Puts the words on the privacy page at once. It reads **Saving…** while it works | Something has changed, and nothing is wrong with what is typed |
| **Undo changes** | Puts the boxes back to what is saved | Something has changed |

A field left empty is not shown on the privacy page at all. The words are plain text. Bold, headings and links are not read.

## How it works

### The time zone

The whole app has one clock, the church's, and this setting is it. It does not matter where a person's phone is.

These are some of the things worked out on it:

- when [Availability](/screens/availability) closes, and when a reminder may be sent without waking anybody
- when call times are sent for the [Team Rota](/screens/team-rota)
- which day it is for [Clock In](/screens/clock-in), and when its reminders go
- the times said about [Issues](/screens/issues) and [Checklists](/screens/checklists)
- the hour at which old [stage layouts](/screens/stage-layout) are cleared
- the days and times in the [Pastor's Diary](/screens/pastors-diary), [Registrations](/screens/registrations) and visits by [guest pastors](/screens/guest-pastors)
- the dates written in emails about claims and purchases
- what "today" means when old things are deleted

Summer time needs nothing from you. The name `Europe/London` already says when the clocks change.

A few nightly jobs run on world time (UTC) and not on this clock. See [timed jobs](/database/timed-jobs).

### What the bell keeps

Two rules work together. The first counts. The second looks at age.

```mermaid
flowchart TD
  A["A new notification arrives"] --> B{"Has the person more than the number kept?"}
  B -->|"No"| K["Everything stays"]
  B -->|"Yes"| C{"Is the older one read?"}
  C -->|"Yes"| D["It is deleted"]
  C -->|"No"| E{"Is it past the ceiling for unread ones?"}
  E -->|"No"| K
  E -->|"Yes"| D
```

- The number is how many of the newest are kept for certain. Older ones that have been **read** are deleted.
- Older ones that have **not** been read stay, so that something nobody has seen is not lost. They have a ceiling: five times the number, and never less than 50. With the number at 10, the ceiling is 50. With it at 20, the ceiling is 100.
- Only the newest notice about a post on the message board is kept for each person, whatever the number.
- The count is made each time a notification arrives, and once more every night at 03:00 UTC.
- **Bell notifications are also cleared after** is on top of that. At the same time each night, anything older than that many days is deleted, read or not. **For ever** turns that rule off, and leaves only the count.
- Deleting a notification never deletes the thing it was about.

### How long a message stays

These are the short messages that slide in at the bottom of the screen, like "Saved". The ring on each one counts the time down.

- The number here is the least time a message stays. One with an **Undo** on it, or one that says something went wrong, keeps its own longer time.
- A message waits while a finger or the mouse is on it.
- Anybody can send one away sooner, by sliding it off or pressing its ring.

### Deleted things

Five kinds of thing are not deleted at once: an [expense claim](/screens/expense-claims), a [call request](/screens/call-requests), an entry in the [Pastor's Diary](/screens/pastors-diary), a [guest pastor](/screens/guest-pastor) and a visit by one. Each waits under **Recently deleted** on its own page, where it can be put back as it was.

```mermaid
stateDiagram-v2
  state "In use" as A
  state "Recently deleted" as B
  state "Gone for good" as C
  [*] --> A
  A --> B: Somebody deletes it
  B --> A: Somebody puts it back
  B --> C: The days run out
  B --> C: Somebody deletes it for good
  C --> [*]
```

Whoever may put a thing back may also press **Delete for good** there, and it goes at once. A claim that was paid can be deleted for good only by the Owner.

The job that removes the rest runs every night at 03:50 UTC. It uses the number as it is that night. If you make the number smaller, whatever is already older than the new number goes the same night. Make it larger and everything still waiting stays longer. Receipts and other files that belonged to a claim or a guest pastor are removed after that, the next time somebody who decides claims, or looks after the guest pastors, opens that page. See [Recently deleted](/data/recently-deleted) for who can put each kind back.

## What it tells people

Nothing here sends a notification, a push or an email. Phones and computers that have the app open pick up a saved change by themselves.

| Message | Why |
| --- | --- |
| **Saved.** | The settings were saved |
| **Saved. It is on the page now.** | The words for the privacy page were saved |
| **Changed, not saved yet** | What the orange dot means |

## What is kept, and for how long

- The settings are kept in one row, `app_settings`, until somebody changes them. See [the settings table](/database/settings-table).
- The row remembers when it was last changed and by whom. It does not keep the values from before.
- The words for the privacy page are kept in the same row, until they are changed or emptied.

## Settings that belong with these but are elsewhere

| Setting | Where |
| --- | --- |
| How long services, events, polls, chats and the rest are kept | [Page by Page](/settings/page-by-page) |
| When answers on Availability close | [Page by Page](/settings/page-by-page), under Availability |
| Which notifications reach a person's phone | Each person chooses, in [Notifications](/settings/notifications) |
| How long feedback is kept | [Feedback](/settings/feedback) |
| Light or dark, and how the app looks | [Appearance](/settings/appearance) and [App Look](/settings/app-look) |

## When something goes wrong

| What you see | What it means | What to do |
| --- | --- | --- |
| **There is no timezone called …** | The name is not one the database knows. Nothing was saved | Pick one from the list, or check the spelling. It is a place, like `Europe/London`, not letters like GMT+1 |
| **That was not saved: changing these settings is not open to you.** | The right was taken from you while the page was open | Ask the Owner, or whoever looks after Access & Privileges |
| **Changing that setting is not open to you.** | You hold the right to another room of Settings, but no longer this one | The same |
| "No signal. This is waiting, and saves when the signal is back. Keep the app open." | You pressed the button with no signal. The save is held in the open app | Keep the app open. When the signal is back it says "The signal is back, and what was waiting is saved." or that the change did not save |
| **Could not reach the server. Check your connection and try again.** | The save got no answer, though the phone thought it had a signal | Look at your connection and press the button again |
| **Could not save the settings.** | The database refused the save for some other reason | Press **Save settings** again. Your changes are still on the page. An Admin may see the database's own words here, which help whoever puts it right |
| **That does not look like an email address.** | The box for the email has something else in it | Correct it, or leave it empty |
| **That is longer than the page can show (… characters at most).** | One of the boxes is too long | Shorten it |
| **Could not save that.** | The words for the privacy page were not saved | Press **Save** again |
| The settings are saved but the privacy words are not | The two parts have their own buttons | Press the button in the lower card too |

## Where it lives in the code

- `frontend/src/components/SettingsRoomCard.tsx`
- `frontend/src/components/PrivacyDetailsCard.tsx`
- `frontend/src/components/SettingRows.tsx`
- `frontend/src/components/NumberDial.tsx`
- `frontend/src/lib/settingsCatalog.ts`
- `frontend/src/lib/appSettings.ts`
- `frontend/src/lib/settingsSections.ts`
- `frontend/src/lib/recycleBin.ts`
- `frontend/src/lib/toast.ts`

In the database: the table `app_settings`; the functions `church_timezone`, `keep_newest_notifications`, `apply_retention`, `empty_recycle_bin`, `set_privacy_details`, `privacy_details` and `may_change_settings`; the trigger `app_settings_guard_rooms`; the timed jobs `apply-retention` and `empty-recycle-bin`.
