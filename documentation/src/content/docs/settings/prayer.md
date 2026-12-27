---
title: Settings › Prayer
description: The Settings room that names who reads private prayer requests, who asks people to pray, and who runs prayer lists.
sidebar:
  order: 15
---

This room names the teams and people who help the pastors with [Prayer Requests](/screens/prayer-requests): who reads the private ones, who may ask people to pray, and who runs prayer lists. Its address is `/settings/prayer`. In the [Settings hall](/settings/hall) it is under Pages: **Prayer**, with indigo praying hands and the words **Who reads private requests, asks people to pray, and runs prayer lists.**

How long requests and testimonies are kept is not set here. It is in [Page by Page](/settings/page-by-page), under Prayer Requests.

## Who can open it

| Who | Out of the box |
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
| Signed out | No |

- Either of two rights opens the whole room: `settings.prayer`, which is this room's own, or `app.permissions`, which is changing who may do what in the app. Both are given in [Access & Privileges](/settings/access-and-privileges).
- Somebody with neither does not see the room in the hall, and the address takes them back to the hall.
- **The database enforces it.** It checks the same rights again when something is saved. On its own, `settings.prayer` lets somebody give out only the three prayer rights below.

## Who can do what

These are the values out of the box.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Choose who else reads private requests | Yes | Yes | No | No | No | No | No | No | No | `settings.prayer` or `app.permissions` |
| Choose who else asks people to pray | Yes | Yes | No | No | No | No | No | No | No | `settings.prayer` or `app.permissions` |
| Choose who else runs prayer lists | Yes | Yes | No | No | No | No | No | No | No | `settings.prayer` or `app.permissions` |

Being allowed to open this room is not the same as holding the rights it gives out. This is who holds those three before anybody is added here:

| Right | Owner | Admin | Overwatch | Pastor | Everybody else |
|---|---|---|---|---|---|
| `prayer.pastoral`: read private requests | Yes, always | Yes | No | Yes | No |
| `prayer.assign`: ask people to pray | Yes, always | Yes | No | Yes | No |
| `prayer.lists`: run prayer lists | Yes, always | Yes | No | Yes | No |

Each Yes and No in that table, except the Owner's, is changed in [Access & Privileges](/settings/access-and-privileges), under Prayer. This room only adds teams and people on top of it.

## What is on the page

On a phone, **All settings** at the top goes back to the hall. On a wide screen the list of rooms stays at the side.

At the top are the praying hands, the name **Prayer** and its line from the hall. Then: **Anybody can ask the whole church to pray, with or without their name, or send it to the Pastors. Make somebody a Pastor on the Volunteers page.** That is **Make Pastor**, in the menu beside a name on [Volunteers](/screens/volunteers), for whoever holds `people.roles`.

### The three lists

| Heading | The line under it | When nobody has been added | What adding somebody gives |
|---|---|---|---|
| **Who reads private requests** | **The Pastors and the Admins do out of the box, and the Owner always. Each role’s own answer is in Access & Privileges.** | **Nobody else: the Pastors and the Admins, out of the box, and the Owner.** | `prayer.pastoral` |
| **Who asks people to pray** | **The Pastors and the Admins can, out of the box. On any request they can see, they ask members to pray on their behalf.** | **Only the Pastors and the Admins.** | `prayer.assign` |
| **Who runs prayer lists** | **The Pastors and the Admins can, out of the box. A list is a set of requests seen by the people and teams on it, for chain prayer.** | **Only the Pastors and the Admins.** | `prayer.lists` |

:::note
An Admin's own answer for all three is in Access & Privileges, and it starts at Yes. To keep private requests from Admins, the Owner sets **Read private prayer requests, and who wrote an anonymous one** to No in the Admin column. The lists here show only the teams and people added by name.
:::

Under the first list: **They also see who wrote an anonymous request, and can take any request down. A team means everybody on it, its Head and its Assisting Heads.**

Each list has the same parts:

| What you see | What it does | When |
|---|---|---|
| Names, each marked **Team** (blue) or **Person** (grey) | Who has been added. Teams first, then people, each by name | Somebody has been added |
| A green dot or a grey ring after a person's name | Whether they are using the app now. See [Who is online](/screens/app-frame#who-is-online) | When the phone can tell |
| **Remove** | Takes that team or person off | On each row |
| **Add a team…** | A drop-down of the teams not on the list yet. It reads **Every team is added** when there are none left | Always |
| **Add a person…** | Type part of a name. Up to six matches appear as **Add** and the name | Always |
| **Nobody else by that name.** | Nothing matches, or that person is on the list already | After typing |

There is no limit to how many can be added.

Under the three lists: **To give one of these to every Team Head or Team Member at once, set it under Prayer in Access & Privileges.**

### What saving would do

As soon as somebody is added or taken off, **What saving would do** appears above the button. For each right that would change, it names who gains it and who loses it. The rights are called **Read private prayer requests, and who wrote an anonymous one**, **Ask people to pray for a request** and **Run prayer lists**.

| Words | When |
|---|---|
| **Working out who this changes…** | For a moment |
| **Lets 6 more people do it, or do it further:** and names. For one, **Lets one more person do it, or do it further:** | Somebody would gain it |
| **Takes it from 2 people, or narrows it:** and names. For one, **Takes it from one person, or narrows it:** | Somebody would lose it |
| **— nobody’s answer changes.** | They hold it another way already, or still will |
| **Could not work out who this changes.** | The list of people could not be read. Saving still works |

Up to three names are written out, then "and 4 more".

### Save

One **Save** for all three lists.

| What you see | When |
|---|---|
| **Save**, grey | Nothing has changed |
| **Save**, ready, and **Not saved yet — nothing changes for anybody until you press Save.** The bar stays at the bottom of the screen | Something has changed |
| **Saving…** | While it saves |
| **Saved.** | It worked |
| A red strip | It was refused, with the reason |

There is no second question before saving. Leaving the room without saving drops the change, and the app does not ask first.

## How it works

```mermaid
flowchart TD
  A["Does this person hold the right?"] --> B{"The Owner?"}
  B -->|"Yes"| Y["Yes"]
  B -->|"No"| C{"Blocked, or refused this right by name and not an Admin?"}
  C -->|"Yes"| N["No"]
  C -->|"No"| D{"Is their kind of person set to Yes?"}
  D -->|"Yes"| Y
  D -->|"No"| E{"Added here, by name or through a team?"}
  E -->|"Yes"| Y
  E -->|"No"| N
```

- **Reading private requests brings the other two with it.** Somebody on the first list can also ask people to pray and run prayer lists, and does not need adding to the other two.
- Somebody given only the second or the third can use it just on requests they can already read: those to the church, their own, and private ones passed on to them.
- A change counts at once. Nobody has to sign in again.
- A team gives the right to whoever is on it at the moment. Somebody who joins later has it, and somebody who leaves loses it.
- Taking a team or a person off here does not take the right from somebody who holds it another way: as an Admin or a Pastor, through another team, or by name.
- Somebody refused a right by name in Access & Privileges does not get it from being added here. A refusal by name does not apply to an Admin.
- What is added here also shows in Access & Privileges, by person and by team, and can be changed there. An end date given there, or a team's being for its Heads alone, is kept when this room is saved, but is not shown here.
- Only the lists that changed are sent, one after another. If one is refused, the others are still tried.

## What it tells people

Nobody is told when they are added or taken off. No emails and no notifications are sent from here.

The first list decides something about messages, though: everybody who holds `prayer.pastoral` gets a notification each time a private request is sent. The words are on [Prayer Requests](/screens/prayer-requests#what-it-tells-people).

## What is kept, and for how long

| Kept | Where | How long |
|---|---|---|
| Each team or person added, for which right, by whom and when | `permission_grants` | Until taken off, or until its end date if it was given one. Also gone when the team or the person is deleted |
| Each change, who made it and when | `permission_changes`, shown in Access & Privileges | See [Permissions](/database/permissions) |

A grant past its end date stops counting at that moment. Its row is deleted the next night, at 02:45 [UTC](/start/words#keeping-and-clearing).

There is no undo here. Add or remove the name again.

## Settings that belong with these but are elsewhere

| Setting | Out of the box | Where |
|---|---|---|
| **Closed prayer requests are kept for** | 30 days, from 1 to 365 | [Page by Page](/settings/page-by-page), under Prayer Requests |
| **Testimonies are kept for** | 30 days, from 1 to 365, or for ever | The same |
| Who opens the Prayer Requests page | Everybody signed in | [Access & Privileges](/settings/access-and-privileges) |
| Each kind of person's answer for the three rights | Yes for Admins and Pastors | Access & Privileges, under Prayer |
| Who may open this room | Admins | Access & Privileges, `settings.prayer`, which reads **Choose who reads private prayer requests, asks people to pray and runs prayer lists — Prayer** there |
| Who is a Pastor | Nobody | [Volunteers](/screens/volunteers) |

Those two lengths of time are part of the Page by Page room, which has its own right, `settings.pages`.

## When something goes wrong

| What you see | Why, and what to do |
|---|---|
| **No signal. This is waiting, and saves when the signal is back. Keep the app open.** | There is no internet. Leave the app open. When the signal is back it says **The signal is back, and what was waiting is saved.**, or that it did not save |
| **Could not reach the server. Check your connection and try again.** or **The server took too long to respond. Check your connection and try again.** | The connection dropped part way. Press **Save** again: only what is still not saved is sent |
| **Could not save who may.** | It was refused for a reason the app has no words for |
| **Giving that out is not open to you.** | Your right to this room was taken away while it was open |
| **There is no such person.** or **There is no such team.** | They were deleted while the room was open. Open the room again |
| Somebody added still cannot read private requests | Look at them by name in Access & Privileges. A refusal by name wins over this room |
| Somebody taken off can still read them | They hold the right another way. Access & Privileges, by person, says how |

An Admin and the Owner see the database's own words where there are any.

## Where it lives in the code

- `frontend/src/components/PrayerSettingsCard.tsx`
- `frontend/src/components/AudienceEditor.tsx`
- `frontend/src/components/GrantEffects.tsx`
- `frontend/src/components/ChangeEffects.tsx`
- `frontend/src/components/SettingRows.tsx`
- `frontend/src/lib/useGrantList.ts`
- `frontend/src/lib/grantPreview.ts`
- `frontend/src/lib/settingsSections.ts`
- `frontend/src/pages/SettingsPage.tsx`
- `frontend/src/components/PrayerSettingsCard.test.tsx`
- `supabase/migrations/0210_prayers_three_lists_are_rows_in_the_grid.sql`
- `supabase/migrations/0277_nothing_in_settings_is_fixed.sql`
- Database functions: `set_permission_grants`, `permission_room`, `may`, `prayer_pastoral`, `prayer_may_assign`, `prayer_may_run_lists`
