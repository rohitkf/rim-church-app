---
title: Reception settings
description: Locking and unlocking Reception, who works the door, what each may press, and for which events.
sidebar:
  order: 14
---

This room decides who may use [Reception](/screens/reception), the page that checks people in at the door of an event. It has three parts: the lock, who works Reception, and a short note on undoing. Its address is `/settings/reception`. In Settings it is the row **Reception**, "Lock and unlock it, who works the door and what each may press."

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

- Two rights open the room: `reg.manage` (run registrations) and `app.permissions` (change the rights grid). Either is enough.
- The church can change both in [Access & Privileges](/settings/access-and-privileges). The Owner can take them from Admins, and either can be given to somebody else.
- Somebody with neither does not see the row. If they go to the address, they are sent to the front of Settings.
- Working at Reception does not open this room.
- The database checks every change again, so the room being closed on screen is not the only guard.

## Who can do what

This is the state out of the box.

| Action | Right | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Lock and unlock Reception | `reg.manage` | Yes | Yes | No | No | No | No | No | No | No |
| See who works Reception | Whatever opened the room | Yes | Yes | No | No | No | No | No | No | No |
| Add or remove a team or a person | `app.permissions` | Yes | Yes | No | No | No | No | No | No | No |
| Change what each may press | `app.permissions` | Yes | Yes | No | No | No | No | No | No | No |
| Choose which events each has | `app.permissions` | Yes | Yes | No | No | No | No | No | No | No |

- Somebody with `reg.manage` alone can turn the lock. They see who works Reception with every tick greyed, and "Changing who works Reception is for whoever may change Access & Privileges."
- Somebody with `app.permissions` alone can change who works Reception. They see the lock card only while Reception is locked, and it has no button for them.

## What is on the page

On a phone, **All settings** at the top goes back to the list of rooms. On a wide screen the list stays at the side.

### Reception lock

The same card is at the top of the Reception page, for whoever runs registrations.

| What you see | What it means |
| --- | --- |
| **Reception is open**, with a green **Open** | "Everybody given Reception can use it. Lock it when no event is on, so nothing is pressed by mistake." |
| **Reception is locked**, with an orange **Locked** | "Nobody given Reception can open it, check anybody in, take a payment or register a walk-in until it is unlocked. Whoever runs registrations still can." The whole card changes colour |
| "They are told:" and a line | The words left for whoever is turned away. Only while locked, and only if some were left |
| "Locked by" or "Unlocked by", a name, and how long ago | The last turn of the lock |

| Button | What it does |
| --- | --- |
| **Lock Reception** | Opens a small form. Nothing is locked yet |
| **Lock Reception**, on the form | Locks it at once for everybody who does not hold `reg.manage`. It reads **Locking…** while it works |
| **Keep it open** | Closes the form, with nothing changed |
| **Unlock Reception** | Opens it again at once. It asks nothing, and the line that was left is cleared. It reads **Unlocking…** while it works |

| Field | What it is | Needed | Limits |
| --- | --- | --- | --- |
| **A line for whoever is turned away (optional)** | Words shown on the locked page. The example is "Opens at 9 on Saturday" | No | 200 letters |

The lock works at once. It does not wait for **Save who works Reception**.

:::note
Reception never locks or unlocks by itself, before an event or after one. Somebody has to press the button.
:::

### Who works Reception

"The Owner, an Admin and whoever runs registrations always can, for every event. Add a team (everybody on it, and its Heads) or a person, tick what each may press, and choose whether that is for every event or only some."

This list holds the teams and people who were given Reception. It does not list a whole role that was given it in [Access & Privileges](/settings/access-and-privileges), nor somebody who can open Reception through an office right.

With nobody on the list it says "Nobody else yet: only the Owner and whoever runs registrations can open Reception."

Teams come first, then people, each by name. A person's name has a green dot beside it while they are using the app, and a grey ring while they are not.

| What you see on each row | What it does |
| --- | --- |
| The name, with a blue **Team** or a grey **Person** | Who it is |
| **All** | Ticks all five boxes |
| **Remove** | Takes them off the list. It does not ask, and nothing changes until you save |
| Five tick boxes | What they may press. See the next table |
| "Nothing ticked:" and the name, "cannot open Reception." | Every box is empty. Saving takes them off Reception |
| **Events**, with **Every event** and **Chosen events** | Which events they have. See [Which events](#which-events) |

| Tick | What it lets them do | Right |
| --- | --- | --- |
| **Check people in** | "Scan or find a ticket, check it in, and undo a check-in" | `reg.door` |
| **Take payments at the door** | "Mark a registration paid at Reception". Checking in comes with it | `reg.door_pay` |
| **Register walk-ins** | "Sign up somebody who turns up without a ticket". Checking in comes with it | `reg.walk_in` |
| **Sort out problems** | "Correct an email or send a ticket again, add a note, apply a promo code, waive a payment or put it back to not paid, cancel a registration or put one back" | `reg.door_fix` |
| **See Reception, read only** | "The list and the counts, with nothing to press" | `reg.door_view` |

A tick given to a team here covers everybody on the team, its Team Head and its Assisting Heads, with no end date.

A right given to a team in Access & Privileges can be for **Its Heads only**. It shows here as an ordinary **Team** row, but only the team's Team Head and Assisting Heads have it. Saving here leaves it that way unless its tick is taken off and given again. To see which it is, look at the team in [Access & Privileges](/settings/access-and-privileges).

#### Adding somebody

| What you see | What it does |
| --- | --- |
| **Add a team…** | A list of the teams not on Reception yet. Choosing one adds it. It reads **Every team is added** when there are none left |
| **Add a person…** | Type part of a name. Up to six people are offered, each as **Add** and the name |
| **Nobody else by that name.** | Nobody matches, or they are on the list already |

Somebody new starts with the first four ticks and **Every event**. The page says "Somebody new starts with everything a door does — checking in, payments, walk-ins and sorting out problems — so they can deal with whoever is in front of them; take off any tick they should not have. A whole role can be given Reception too, in Access & Privileges." The last words are a link to [that room](/settings/access-and-privileges).

#### Which events

| Choice | What it means |
| --- | --- |
| **Every event** | All of them, events not made yet included. Everybody starts here |
| **Chosen events** | Only the ones ticked in the list that opens. It opens with their last saved choice, or with nothing ticked |

The list holds every event, past ones included, newest first. Each has its name and its dates, or **No date yet**, and the word **Draft** or **Cancelled** where that is so.

| Message | When |
| --- | --- |
| "An event made later is not theirs until it is ticked here." | At least one event is ticked |
| "No event chosen:" and the name, "cannot open Reception for any event." In orange | **Chosen events** is on with nothing ticked |
| "There are no events to choose from yet." | The church has made no events |

Somebody who may not change this sees one line instead: "Events:" and then "every event", the names, or "none chosen". If the events cannot be read, this part is left out and the ticks still work.

### Undo at Reception

"A door is where a thumb lands on the wrong row." Three points explain how undoing works. There is nothing to set.

- Everybody who works Reception has **Undo** after a check-in, a payment or a walk-in. It is on the message, and stays under that person's row for ten minutes.
- It puts the registration back as it was. An email about a payment waits until the first offer has passed, so a slip taken back never reaches the attendee.
- Only whoever pressed a thing can undo it, and never over a change somebody else has made since. A check-in can be taken off by anybody on the door, at any time, with **Undo check-in**.

### Saving

| What you see | What it means |
| --- | --- |
| **Save who works Reception** | Saves every tick, every person added or removed, and every choice of events, together. It can be pressed when something has changed. It reads **Saving…** while it works |
| **Not saved yet — nothing changes for anybody until you press Save.** | You have changes waiting. The bar stays in view while you scroll |
| **Saved.** | It is done |

The bar is there only for somebody who may change who works Reception.

## How it works

### What decides whether somebody gets in

```mermaid
flowchart TD
  A["Somebody opens Reception"] --> B{"Do they run registrations?"}
  B -- "Yes" --> C["In, for every event, locked or not"]
  B -- "No" --> D{"Any door or office right?"}
  D -- "No" --> E["The page is not theirs"]
  D -- "Yes" --> F{"Is Reception locked?"}
  F -- "Yes" --> G["Told it is locked, with the line left"]
  F -- "No" --> H{"Kept to chosen events?"}
  H -- "No" --> I["In, for every event"]
  H -- "Yes" --> J["In, for those events only"]
```

Running registrations is `reg.manage`, which the Owner always has. An office right is any of the registrations rights other than the five door ones, such as `reg.view` or `reg.approve`. Chosen events never apply to somebody with an office right.

- **The ticks are ordinary grants.** They are the same ones shown in Access & Privileges, by person and by team. A tick changed in one place shows in the other.
- **A tick only ever adds.** Taking a person off this list does not stop them if their team or their role still has Reception.
- **Refusing one person.** Somebody who was refused a right by name in Access & Privileges does not get it from a tick here.
- **A lock reaches open pages.** Each open Reception page asks about the lock again every 20 seconds. The database refuses a press as soon as the lock is on, whatever a page is still showing.

### When somebody has Reception in more than one way

| How they have it | Which events they get |
| --- | --- |
| By name or by one team, kept to chosen events | Those events |
| By name and through teams, all kept to chosen events | All of those events added together |
| By name and through teams, and one of them has **Every event** | Every event |
| Through their role only | Every event |
| Through their role, and also here with chosen events | The chosen events |
| Any office right, or the Owner | Every event |

An event kept from somebody is not in their list at Reception, and the database refuses to read or change it for them.

- When an event is deleted, it goes from everybody's chosen events.
- When the last tick is taken from somebody, their choice of events goes too. Added again later, they start with **Every event**.
- One team or person can have up to 500 chosen events.

## What it tells people

Nothing is sent. Nobody gets a notification or an email when they are put on Reception, taken off it, or kept to certain events, or when it is locked or unlocked. Tell the team yourself. The line left with the lock is what they see if they try the page.

## What is kept, and for how long

| What | Table | How long |
| --- | --- | --- |
| Whether it is locked, the line left, who turned it last and when | `reception_lock` | One row, written over each time. There is no history of the lock |
| The ticks | `permission_grants` | Until changed here or in Access & Privileges, or until the team or account is deleted. One given an end date in Access & Privileges stops at the end of that day, leaves this list, and is deleted the next night |
| The chosen events | `reception_event_limits` | Until changed, or until the last tick, the event, the team or the account goes |
| Each tick given or taken away, with who did it and when | `permission_changes` | Shown in the history in [Access & Privileges](/settings/access-and-privileges) |

There is no undo and no export in this room. To put something back, change it and save again. The tables are described in [Registrations in the database](/database/registrations) and [Permissions in the database](/database/permissions).

## Settings that change this page

- [Access & Privileges](/settings/access-and-privileges) decides who may open this room, and can give Reception to a whole role.
- [Registrations](/screens/registrations) is where the events in the list are made.

## When something goes wrong

| What you see | What it means | What to do |
| --- | --- | --- |
| **Could not change the lock just now.** | The lock is as it was | Try again |
| "Locking Reception is for whoever runs registrations." | You no longer have `reg.manage` | Ask the Owner |
| **Could not save who works Reception.** | Nothing was saved. Your changes are still on the page | Try again |
| **The ticks were saved, but not which events each has. Try saving again.** | The ticks count now, but the choice of events does not | Press **Save who works Reception** again |
| "They are not on Reception: add them first." | Somebody took them off while you were choosing their events | Load the page again, and add them |
| "One of those events is not there any more." | An event was deleted while you were choosing | Load the page again, and choose again |
| "Choosing the events somebody works Reception for is for whoever may change Access & Privileges." | You no longer have `app.permissions` | Ask the Owner |

Somebody on the door who says the page will not open: look first at whether Reception is locked, then at their ticks, and then at their events.

## Where it lives in the code

- `frontend/src/components/ReceptionSettingsCard.tsx`
- `frontend/src/components/ReceptionLockCard.tsx`
- `frontend/src/lib/receptionAccess.ts`
- `frontend/src/lib/receptionEvents.ts`
- `frontend/src/lib/receptionLock.ts`
- `frontend/src/lib/settingsSections.ts`
- `frontend/src/pages/SettingsPage.tsx`
- `supabase/migrations/0288_reception_can_be_locked.sql`
- `supabase/migrations/0312_reception_sorts_out_its_own_problems.sql`
- `supabase/migrations/0313_reception_for_some_events_only.sql`
- Tests: `frontend/src/components/ReceptionSettingsCard.test.tsx` and `frontend/src/pages/DoorPage.lock.test.tsx`
