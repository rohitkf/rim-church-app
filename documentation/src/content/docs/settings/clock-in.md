---
title: Clock In settings
description: The Settings room for clocking in, with how strict it is, who sees the Clock In page, who approves requests and whose phone allows location.
sidebar:
  order: 13
---

This room holds the choices behind clocking in at church: when the button appears, how near a phone must be, who sees the [Clock In](/screens/clock-in) page, who answers a request to be clocked in, and whose phone allows location. Its address is `/settings/clock-in`. In the [Settings hall](/settings/hall) it is **Clock In**, with a green map pin and the words **When it opens, how near counts, who sees it and who approves.**

Where the church is, the pin on the map, is not set here. It is at the top of the Clock In page itself.

## Who can open it

| Person | Out of the box |
|---|---|
| Owner | Yes, always |
| Admin | Yes. The Owner can take it away |
| Overwatch | No, can be given |
| Pastor | No, can be given |
| Team Head | No, can be given |
| Assisting Head | No, can be given |
| Team Coordinator | No, can be given |
| Team Member | No, can be given |
| Church Member | No, can be given |

The room opens to somebody who holds any one of three rights, and each right shows a different part of it:

| Right | What it is | What it shows here |
|---|---|---|
| `settings.clockin` | Set where church is and how clocking in works | How strict it is, who sees the page, who approves |
| `app.permissions` | Change who may do what in the app | Who sees the page, who approves |
| `people.onboard` | Send the tour and ask people to finish setting up | Location on their phones |

All three can be changed in [Settings › Access & Privileges](/settings/access-and-privileges), by kind of person, by team or by name. Somebody with none of them who follows a link here is taken to the Settings hall. The database checks the same rights each time something is saved or asked for, so hiding the room is not what protects it.

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| See and change how strict clocking in is | Yes | Yes | No | No | No | No | No | No | No | `settings.clockin` |
| Choose who sees the Clock In page | Yes | Yes | No | No | No | No | No | No | No | `settings.clockin` or `app.permissions` |
| Choose who approves requests | Yes | Yes | No | No | No | No | No | No | No | `settings.clockin` or `app.permissions` |
| See whose phone allows location | Yes | Yes | No | No | No | No | No | No | No | `people.onboard` |
| Ask people to allow location | Yes | Yes | No | No | No | No | No | No | No | `people.onboard` |

This is how it stands out of the box. The right `people.onboard` can also be given to Team Heads, Assisting Heads and Team Members for their own team only. That answer does not open this room: the room needs the answer for everybody.

Somebody who holds this room but not `app.permissions` can give out only the two rights that belong to it, `clockin.view` and `clockin.approve`.

## What is on the page

At the top: **Whoever is on the day’s rota presses Clock in on their Dashboard when they arrive. Their phone is read once, there and then, and they are marked Present if it is at church. Set where the church is on the Clock In page.** On a phone there is a link back to all settings above the title.

### When, and how strict

The line under the heading is **One opening time for the button and the reminder.** Each row has a name, a sentence and its value.

| Row | What it says | Out of the box | Can be | What it does |
|---|---|---|---|---|
| **Clock-in opens** | **Before somebody’s call time — and their reminder goes out then too.** | 5 min | 0 to 60 minutes | How long before their earliest call time the button appears and the reminder is sent. The two always go together |
| **Counts as at church within** | **Of the pin on the Clock In page.** | 100 m | 20 to 500 metres | A phone further away is refused |
| **A reading must be accurate to** | **Either way. A rougher one is not trusted.** | 50 m | 5 to 200 metres | A phone less sure than this is refused, with things to try |
| **People who said Yes clock in too** | **Not only those the rota gave a role.** | Off | On or off | Counts a Yes on [Availability](/screens/availability) as being due, at that team's call time |
| **Counts as late** | **After somebody’s call time. Shown in red, at the top of the day’s list.** | 30 min | 1 to 60 minutes | From when a clock-in is red on the Clock In page, and counted as late in each person's record |
| **On my way** | **People due in tell their team when they will arrive.** | On | On or off | The **Who is here** card on the Dashboard, the question sent at the call time, and the [Arrivals](/screens/arrivals) page |

- The two switches are changed right here. Under each is **How this works**, which unfolds the full explanation, the page it changes and **out of the box:** with its starting answer.
- The four numbers are shown here with their value. The ruler that changes a number, with its explanation and **Use default**, opens in [Page by Page](/settings/page-by-page), under Clock In. The distance can also be changed at the top of the [Clock In page](/screens/clock-in#where-the-church-is), where its circle is drawn on the map.
- The numbers under **Can be** are what the rulers offer. See [the settings table](/database/settings-table#clock-in).
- An orange dot beside a name means **Changed, not saved yet**.

### Who sees the Clock In page

The line under the heading says **Each role’s own answer — an Admin’s included — is “See the Clock In page” in Access & Privileges; Overwatch, unless Settings › Overwatch closes it. Add teams and people here.**

| What you see | What it does | When |
|---|---|---|
| **Nobody else yet.** | | Nobody has been added |
| A list of names, each marked **Team** or **Person** | Teams first, then people, each by name | Somebody has been added |
| **Remove** | Takes that team or person off | On each row |
| **Add a team…** | A list of the teams not yet added. Reads **Every team is added** when there are none left | Always |
| **Add a person…** | Type part of a name. Up to six matches appear as **Add** and the name. **Nobody else by that name.** when there are none | Always |

Under it: **A team means everybody on it, its Head and its Assisting Heads. They see every clock-in: names, times and where each person was. To give it to every Team Head or Team Member at once, set “See clock-ins” in Access & Privileges.**

What is added is the right `clockin.view`.

### Who approves a request

The line under the heading says **When a phone cannot be placed at church, its owner can ask to be clocked in.**

| What you see | What it does | When |
|---|---|---|
| **No team approves — only whoever Access & Privileges says, Admins out of the box.** | | No team has been added |
| A list of teams with **Remove** | Takes that team off | A team has been added |
| **Add a team…** | Adds one. Only teams can be added here. A single person is given it in Access & Privileges | Always |
| **In an approving team, who approves**: **Heads** or **Anyone on it** | **Heads** is a team's Team Head and Assisting Heads. **Anyone on it** is every member as well. It starts at **Heads** and is one choice for all the teams on the list, so it changes nothing while the list is empty | Always |

Under it: **Each role’s own answer is in Access & Privileges. Heads means a team’s Head and Assisting Heads; anyone on it is a Welcome team at the door, say. To give it to every Team Head at once, set “Approve clock-in requests” in Access & Privileges.**

What is added is the right `clockin.approve`. Whoever holds it is sent a notification for each request, and finds the request on their Dashboard and on the Clock In page.

### Location on their phones

A person cannot clock in unless their phone lets the app read where it is. This list says whose does, and asks the others.

| What you see | What it does | When |
|---|---|---|
| **24 allowed · 9 not. Updated whenever somebody opens the app. Asking sends a notification that opens the steps for iPhone and Android.** | The counts | Loaded. Until then it starts **Who has allowed location, so they can clock in.** |
| **Ask everyone not allowed** | Asks first, below | Cannot be pressed when everybody allows it |
| **Ask the people ticked below**, then **Ask 3 people** | Sends to those ticked, at once and with no question first | Somebody is ticked |
| **Find somebody** | Narrows the list by name | Always |
| **Everyone**, **Not allowed**, **Allowed** | Which people the list shows. It starts at **Everyone** | Always |
| The list | A tick box, the name, a small line and a label | Always |
| **Nobody by that name.** or **Nobody here.** | | The list is empty |

The small line says what was last heard from the phone: the kind of phone, whether it is the installed app or else which browser, and the day. Until the phone allows location it also says the day they were last asked, for example **Android app · 3 Dec · asked 5 Dec**.

| Label | Colour | Meaning |
|---|---|---|
| **Allowed** | Green | The phone allows it |
| **Blocked** | Red | The phone, or the person, said no |
| **Not allowed yet** | Orange | The phone has not been asked, or has not answered |
| **Not opened yet** | Grey | The app has not heard from that person's phone |

**Ask everyone not allowed** asks: **Ask everyone not allowing location?** **Everybody whose phone has not said it allows location (9) gets a notification asking them to, with the steps for their phone.** The button is **Ask them**.

Afterwards a short message says **Asked 9 people to allow location**, or **Nobody to ask**. If it fails: **Could not send that.**, or **Asking those people is not open to you.**

This part has nothing to save. It acts when a button is pressed.

### What saving would do

As soon as a team or person is added or taken off, or **Heads** is changed to **Anyone on it** for the teams on the list, a list appears above **Save** that names who would gain the right and who would lose it. While it is being worked out it says **Working out who this changes…**. For each right it then says one or both of these, or **— nobody’s answer changes.**:

- **Lets 6 more people do it, or do it further:** (or **Lets one more person do it…**) and their names
- **Takes it from 2 people, or narrows it:** (or **Takes it from one person…**) and their names

If it cannot be worked out it says **Could not work out who this changes.** Saving still works.

### Save

**Save** is one button for the whole room, apart from Location on their phones. Somebody who sees only that part has no **Save**. Until something is changed it cannot be pressed. Then the bar stays at the bottom of the screen and says **Not saved yet — nothing changes for anybody until you press Save.** While saving it reads **Saving…**, and afterwards **Saved.** Leaving the page without saving loses the changes.

## How it works

```mermaid
flowchart TD
  A["Save is pressed"] --> B["Who sees the page is saved"]
  B --> C["Who approves is saved"]
  C --> D["The settings are saved"]
  B -- "Refused" --> X["Stops, says why, nothing after it is saved"]
  C -- "Refused" --> X
  D --> E["Every open screen reads them again"]
```

- Only what was changed is sent. Two people in two rooms of Settings do not undo each other's choices.
- A change is in force at once. People do not have to open the app again.
- Adding a team gives the right to whoever is on the team at any moment. Somebody who joins later has it, and somebody who leaves loses it.
- Taking a team off here does not take the right from people who hold it another way: by their kind of standing, by another team, or by name.
- Somebody refused a right by name in Access & Privileges does not get it through a team added here. A refusal by name does not apply to an Admin.
- A grant with an end date, set in Access & Privileges, keeps its end date when it is saved again here.

How the numbers are used when somebody presses **Clock in** is on [Clock In](/screens/clock-in#how-it-works).

### How the list of phones is filled

Each time somebody opens the app, their phone tells the database whether it allows location, whether it is an iPhone, an Android phone or a computer, whether the app is installed, and which browser it is. It says so again if the answer changes while the app is open. It never sends where it is for this list. So a person's label is as old as the last time they opened the app.

## What it tells people

| To whom | When | Words |
|---|---|---|
| Each person asked, in the [bell](/screens/notifications-bell) and as a push to phones that have it turned on | **Ask them**, or **Ask N people** | **Please allow location for the app on this phone, so you can clock in on Sunday. Tap to see how.** |

Pressing it opens `/location`, which asks the phone and shows the steps for it. Asking the same person again replaces the one they had not read. Once their phone allows location, it is marked read by itself.

Nobody is told when they are given or lose the right to see the page or to approve. No emails are sent from here.

Two of the settings decide other messages: **Clock-in opens** decides when the reminder goes, and **On my way** decides whether people are asked at their call time. Their words are on [Clock In](/screens/clock-in#what-it-tells-people) and [Arrivals](/screens/arrivals#what-it-tells-people).

## What is kept, and for how long

| Kept | Where | How long |
|---|---|---|
| The six settings | One row, `app_settings` | Until changed |
| Who was added | `permission_grants` | Until taken off, or its end date |
| Every change to who may do what, and who made it | The access log | See [permissions](/database/permissions) |
| Whether each phone allows location, and when somebody was last asked and by whom | `location_access` | Until the person is removed |

The earlier value of a setting is not kept. **Use default** in Page by Page puts back what the app started with.

Tables: [settings table](/database/settings-table), [permissions](/database/permissions), [dashboard](/database/dashboard) for the phones, and [clock-in](/database/clockin).

## Settings that belong with these but are elsewhere

| Setting | Out of the box | Where |
|---|---|---|
| Where the church is | Not set, and nobody can clock in until it is | The top of the [Clock In page](/screens/clock-in#where-the-church-is) |
| **Clock-ins are kept for** | 28 days, from 1 to 365 | [Page by Page](/settings/page-by-page), under Clock In |
| Each kind of person's answer for seeing and approving | Admins only | [Access & Privileges](/settings/access-and-privileges) |
| Whether Overwatch sees the Clock In page and Arrivals | Open | [Overwatch](/settings/overwatch) |
| Who opens Arrivals | Admins, Pastors and Overwatch | Access & Privileges |
| Each team's call time | 07:00 when none is set | The [Team Rota](/screens/team-rota) |
| The church's time zone | | [General](/settings/general) |

## When something goes wrong

| What it says | Why, and what to do |
|---|---|
| **Could not save who may.** | The list of teams or people was not saved, usually because of the internet. The settings were left unsaved as well. Press **Save** again |
| **Giving that out is not open to you.** | The right to give it was taken away while the room was open |
| **Changing that setting is not open to you.** | The same, for a setting |
| **Could not save the settings.** | The lists may have been saved, the settings were not. Press **Save** again |
| Somebody says they allowed location but the list says otherwise | Their phone reports when the app is opened. Ask them to open it again, or to open `/location` |
| Somebody was added but does not see the page | Look at them by name in Access & Privileges: a refusal by name wins over a team |

## Where it lives in the code

- `frontend/src/components/ClockInCard.tsx`
- `frontend/src/components/LocationAccessCard.tsx`
- `frontend/src/components/AudienceEditor.tsx`
- `frontend/src/components/GrantEffects.tsx`
- `frontend/src/components/ChangeEffects.tsx`
- `frontend/src/components/SettingEntry.tsx`
- `frontend/src/components/SettingRows.tsx`
- `frontend/src/lib/settingsCatalog.ts`
- `frontend/src/lib/settingsSections.ts`
- `frontend/src/lib/useGrantList.ts`
- `frontend/src/lib/useSettingsDraft.ts`
- `frontend/src/lib/locationAccess.ts`
- `supabase/migrations/0228_who_has_allowed_location.sql`
- `supabase/migrations/0277_nothing_in_settings_is_fixed.sql`
