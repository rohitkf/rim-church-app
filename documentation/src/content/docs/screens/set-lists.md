---
title: Set Lists
description: The songs for each service, in order, with their keys, their words and who leads each one.
sidebar: {order: 7}
---

A set list is the songs of one service, in the order they are sung. This page has one for every service near today, so the worship team can write them and everybody else can learn the songs before Sunday. Its address is `/set-lists`, and it is in the menu under **Services**. The [song library](/screens/songs) is a tab beside it.

## Who can open it

One right decides: `page.set_lists`, called **Open Set Lists** in Access & Privileges.

| Person | Out of the box | Why |
|---|---|---|
| Owner | Yes | Always |
| Admin | Yes | Its cell starts at Yes |
| Overwatch | Yes | The Church Member's Yes covers everybody signed in, and Settings › Overwatch also leaves it open |
| Pastor | Yes | The Church Member's Yes covers everybody signed in |
| Team Head | Yes | Its cell starts at Yes |
| Assisting Head | Yes | Its cell starts at Yes |
| Team Coordinator | Yes | As the Team Member they are |
| Team Member | Yes | Its cell starts at Yes |
| Church Member | Yes | Its cell starts at Yes |
| Signed out | No | The page needs a sign-in |

- The church can narrow it to anyone on a team, to Heads and Admins, to Admins only, or to the Owner only, and can give it to a team or a person by name. It cannot be refused to one person by name.
- The songs themselves are shared with other pages, so everybody signed in can read them.
- Somebody who may not open the page is taken to the Dashboard.

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Read the lists, open a song, open the words | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | `page.set_lists` |
| Add a song | Yes | Yes | No | No | If on the worship team | If on the worship team | If on the worship team | Worship team only | No | `set.edit` |
| Change a song, or say who leads it | Yes | Yes | No | No | If on the worship team | If on the worship team | If on the worship team | Worship team only | No | `set.edit` |
| Put the songs in another order | Yes | Yes | No | No | If on the worship team | If on the worship team | If on the worship team | Worship team only | No | `set.edit` |
| Remove a song | Yes | Yes | No | No | If on the worship team | If on the worship team | If on the worship team | Worship team only | No | `set.edit` |

- `set.edit` is called **Write and change a set list**. Out of the box a Team Member has it for their own team, and only the worship team counts: a member of the worship team may write every service's list, not only those they are on the rota for.
- "The worship team" is the team marked as the worship team, whatever it is called. A church has one.
- The cells of a Team Head and an Assisting Head start at No. A Head of the worship team who is also on its list of members has the member's right. The same is true of a Pastor, or somebody on Overwatch, who is a member of the worship team.
- To let somebody outside the worship team write set lists, give them the right **Everywhere**. "Their team" does nothing for another team.
- The database enforces `set.edit`. The page asks the database for the answer and shows the buttons to match.

## What is on the page

### The top

| What you see | What it does | When it shows |
|---|---|---|
| Two tabs, **Set Lists** and **Songs** | Moves between the two pages | When the person may open both |
| **Set Lists** | The page's name, or the name the church gave it in Settings › Menu | Always |
| "One list per service, in the order the songs come. The worship team keeps it, and everybody can read it." | Explains the page | Always |
| A line of small print beside a clock | Out of the box it reads "Shows 3 weeks either side of today. A set list locks when its service finishes, and is deleted with its service 2 weeks after the service date. Every song is kept for good in the song library, which the song box suggests from." The numbers follow the church's settings | Always |
| A red strip | Says why the last change did not work | Until the next change works |
| "The service you came from is not on this page: it is further ahead, or longer ago, than this page lists." | Explains why a link did not land on a service | When a link asked for a service the page does not list |

### The four groups of services

| Heading | What is in it | How it starts |
|---|---|---|
| **Today’s services** | Today's services that are not finished | Open |
| **Next service** | Every service on the nearest service day after today | Open |
| **Upcoming services** and a number | The rest, up to 21 days ahead | Folded. Tap the heading to open it |
| **Finished services** and a number | Services that are over, newest day first | Folded. Tap the heading to open it |

A group with nothing in it is left out. Under **Finished services** a line says, for example, "Each is deleted 14 days after its date, with everything about it — the oldest here goes in 3 days." It shows even while the group is folded.

Inside a group, services are gathered by day. Each day has one heading with its date and how many services it has, such as **2 services**. Today's date has **Today,** in front.

### A service

| What you see | What it does | When it shows |
|---|---|---|
| The service's name | Tap to open or shut the list. The arrow beside the count shows which it is | Always |
| **Finished**, in green | The service is over. The whole card is paler | After the service |
| **no songs yet**, **1 song**, **5 songs** | How many songs are on the list | Always |
| The service's name and day in a small floating label | Keeps in view which service you are reading | While its heading is scrolled out of sight |
| "Nothing listed yet." | The list is empty. People who may not write it also read "The worship team will add the songs before the service." | When there are no songs |
| **+ Add a song** | Opens the form | For people who may write set lists, before the service finishes |

A list is open to begin with, and a finished one is shut. What you open or shut is not remembered when you leave the page.

### A song

| What you see | What it does | When it shows or who sees it |
|---|---|---|
| Six dots | The grip for moving the song. Hold and drag, or use the arrow keys | For people who may write, with 2 songs or more, before the service finishes |
| A number | Its place in the order | Always |
| The title | | Always |
| A small rounded label, such as **G major** | The key | When a key is set |
| A person's name | Who leads the song. A green dot beside it means that they are using the app now, a grey ring that they are not | When somebody is chosen |
| **Add who leads it** | Opens the song's form | When nobody is chosen, for people who may write, before the service finishes |
| **Nobody yet** | Nobody is chosen | The same, for everybody else |
| **Open the song** | Opens the link in a new tab | When the link is a web address |
| **Lyrics** / **Hide lyrics** | Opens and shuts the words. Lines are kept as typed, and a long text scrolls inside its box | When there are words |
| **Edit** | Turns the row into the form, filled in | For people who may write, before the service finishes |
| **Remove** | Asks first, then removes the song. It is grey while another song is being removed | The same |

### Moving a song

| With | What to do |
|---|---|
| A finger or a mouse | Hold the six dots and drag. The other songs move out of the way as you pass them. The new order is saved when you let go. Letting go where you began saves nothing |
| A keyboard | Go to the six dots with Tab, then press Up or Down. Each press moves the song one place and saves it |

### The song form

Adding and changing use the same fields.

| Field | Kind | Needed | Limits and what it does |
|---|---|---|---|
| **Song** | One line. When adding, it reads "Start typing a song…" and offers songs from the library | Yes | 200 characters |
| **Key** | A menu: **Not set**, then 12 keys under **Major** and 12 under **Minor** | No | A key saved earlier that is not in the menu stays there to choose |
| **Led by** | A menu: **Nobody yet**, then each person as "name — role" | No | Only people the worship team has on this service's rota |
| **Link** | One line, with "youtube.com/watch?v=…" as an example | No | 2,000 characters |
| **Lyrics** | A box of several lines, with "Paste the words here…" as an example | No | 20,000 characters |

**Link** and **Lyrics** are behind **Add a link or lyrics**, which then reads **Hide link and lyrics**. They are already open when the song has either.

When nobody from the worship team is on the service's rota, the form says: "Nobody from the worship team is on this service’s rota yet, so there is nobody to put against a song. Assign them on the Team Rota and they will appear here."

| Button | What it does |
|---|---|
| **Add song** | Puts the song at the end of the list, and shuts the form. If the form is opened again while the last song is still being saved, the button is grey and reads **Adding…** |
| **Save** | Saves the change. The form shuts when it is saved, and reads **Saving…** until then |
| **Cancel** | Shuts the form and forgets what was typed |

The save button is grey until there is a title. If a song cannot be saved, the form stays open with what was typed and says why. The form for a new song stays shut until **+ Add a song** is pressed.

### Suggestions while typing

When a new song is typed, up to 6 songs from the library appear under the box. Each shows its title, and under it its key, how often it was sung, and **lyrics** if the library has the words.

- Titles that start with what you typed come first, then titles that have it anywhere. Within each, the most sung come first.
- Tap one, or go to it with Up and Down and press Enter. Escape shuts the list. Enter with none chosen adds the song as typed.
- Choosing one fills in the title, key, link and words, in place of anything already typed there. Who leads it is left as it was.
- A title that is already typed in full is not offered.
- A title the library does not have is simply a new song.

Suggestions are offered when adding, not when changing a song.

### Removing a song

A small window asks "Remove (song) from the set?" and says "The lyrics and the link go with it."

| Button | What it does |
|---|---|
| **Cancel** | Changes nothing. The cursor starts here. Escape, or a tap outside the window, does the same |
| **Remove** | Removes the song at once |

The words and the link go from this list only. The library keeps its own copy.

### Empty, loading and failed

| What you see | When |
|---|---|
| Three grey bars | While the services are being read |
| "No services in the three weeks either side of today." | There are no services in the days the page looks at. The sentence is fixed, even if the church has changed the number of days |
| "Nothing ahead in the next 3 weeks." | There are only finished services. This number follows the setting |
| A red strip with **Try again** and **Dashboard** | The services could not be read |

## How it works

### From an empty list to Sunday

```mermaid
flowchart TD
  A["A service is made"] --> B["It has an empty set list"]
  B --> C["The worship team is put on the rota"]
  B --> D["Songs are added"]
  C --> E["Each song is given somebody to lead it"]
  D --> E
  D --> F["Each song is copied into the library"]
  E --> G["Everybody reads the list"]
  G --> H["The service finishes"]
  H --> I["The list moves to Finished services"]
  I --> J["It is deleted with its service"]
```

A set list needs no making: every service has one from the start. Songs can be added before the rota is filled, and given a leader later.

### Which services are listed

- The page looks 21 days ahead and 21 days back, out of the box. The church can choose from 1 to 120.
- Looking back is also limited by how long services are kept. A service that has been deleted is not listed.
- A service is finished when **End service** is pressed on its running order, or when its last session's planned end has passed. **Not started** and **Not ended** on the running order hold it open past its plan, for up to 6 hours. The page checks every half minute.
- A service with no running order has no end time. It moves to **Finished services** the day after its date, without the green **Finished** label, and its songs can still be changed.

### Who can be chosen to lead

The choice comes from the [Team Rota](/screens/team-rota): everybody the worship team has on that service, whatever their role. Somebody with two roles is listed once. Visitors with no account are not offered. Taking somebody off the rota later does not take their name off a song.

### What locks

When a service finishes, the buttons that add, change, move and remove its songs go. The database refuses a change too, once the time a finished service can still be corrected for is over.

### The link with the library

Adding a song here puts it in the [song library](/screens/songs), or brings the library's copy up to date, and adds 1 to the times it was sung. Saving a change to its title, key, link or words here copies what was changed to the library. Changing who leads it does not. A field that is empty here never clears the one there. Moving a song does not touch the library. The set list keeps its own copy, so later changes in the library do not change it.

### Arriving from another page

A running order has a link to its set list, and the app's [search](/screens/search) can open one. Both name the service in the address, as in `/set-lists?service=…`. The page opens the group and the list that hold the service, finished or not, and scrolls to it.

### Seeing changes as they are made

When somebody adds, changes, moves or removes a song, everybody who has the page open sees it within moments, without refreshing.

## What it tells people

The page sends no notification, no phone push and no email. No message appears when a change works: the list shows it.

Changes are written in the service's **Live activity** on the Dashboard, with the name of whoever made them:

| What happened | What it says |
|---|---|
| A song was added | "added (song) to the set list" |
| A song's title or leader was changed | "changed (song) on the set list" |
| A song was removed | "took (song) off the set list" |

A new order, key, link or words is not written there. The database shows these lines to people on a team, to Admins and the Owner, and to Overwatch.

## What is kept, and for how long

| Table | What this page does with it | How long it stays |
|---|---|---|
| `set_list_items` | Reads, adds, changes and removes the songs of each service | Until its service is deleted, or the song is removed |
| `songs` | Reads it for suggestions. The database adds to it | For good |
| `activity` | The database writes a line for each change above | Until the feed is cleared, each week, on the day the message board clears. An Admin can clear it sooner, and it goes with its service |
| `services`, `service_sessions` | Reads which services there are and which are over | See [How long things are kept](/data/how-long-things-are-kept) |
| `rota_assignments`, `departments` | Reads who is on the worship team's rota | The same |

- A service is deleted, with its set list, once its date is more than 14 days ago, out of the box. This happens by itself each night at 03:00 [UTC](/start/words#keeping-and-clearing).
- A removed song does not go to [Recently deleted](/data/recently-deleted). It has to be added again, and the library makes that quick.
- If the account of whoever leads a song is deleted, the song stays with nobody against it.
- There is no export on this page.

The tables are on [Songs tables](/database/songs).

## Settings that change this page

| Setting | Where | Starts at | What it does |
|---|---|---|---|
| **Open Set Lists** | Settings › [Access & Privileges](/settings/access-and-privileges) | Everybody signed in | Who can open the page |
| **Write and change a set list** | The same | Admins and the worship team's members | Who can change a list |
| **Set Lists looks ahead** | Settings › [Page by Page](/settings/page-by-page) › Set Lists | 21 days | How many days ahead, and back, are listed. From 1 to 120 |
| **Upcoming services start open** | Settings › Page by Page › Services | Off | Opens that group from the start, here and on the other pages that list services |
| **Finished services start open** | Settings › Page by Page › Services | Off | The same, for finished services |
| **Services are kept for** | Settings › Page by Page › Services | 14 days | When a service and its set list are deleted. From 7 to 365 |
| The page's name and place | Settings › [Menu](/settings/menu) | | What the page is called, and where it is in the menu |

## When something goes wrong

| What happens | What you see |
|---|---|
| Adding a song after the right to change set lists has been taken away | **You don't have permission to do that.** |
| A title, link or text that is too long | **That isn't allowed by the rules for this record.** |
| Adding a song to a service that was deleted meanwhile | **Something this depends on is missing — it may have been deleted while you were working.** |
| The server did not answer | **Could not reach the server. Check your connection and try again.**, or **The server took too long to respond. Check your connection and try again.** |
| Anything else | **Could not add that song.**, **Could not save that song.**, **Could not move that song.** or **Could not remove that song.** |

An Admin is also shown the database's own message, to help find the cause.

- When a change to a song fails with a message, its form stays open with what was typed.
- A change, move or removal of a song that is no longer there, or made after the right was taken away, is not carried out. The list is read again and shows what is saved.
- When adding is refused, the form has already shut, so the song has to be typed again.
- When moving is refused, the page reads the order again and shows what was saved.
- With no signal, a change waits in the open app and goes when the signal is back. A message says: "No signal. This is waiting, and saves when the signal is back. Keep the app open." Afterwards it says: "The signal is back, and what was waiting is saved."
- If two people change the same song, the later save wins, for every field in the form.

## Where it lives in the code

- `frontend/src/pages/SetListsPage.tsx`
- `frontend/src/pages/SetListsPage.test.tsx`
- `frontend/src/lib/setList.ts`
- `frontend/src/lib/songLibrary.ts`
- `frontend/src/lib/queries.ts`
- `frontend/src/lib/serviceSections.ts`
- `frontend/src/lib/useFinishedServices.ts`
- `frontend/src/lib/serviceState.ts`
- `frontend/src/lib/serviceLinks.ts`
- `frontend/src/lib/lifespan.ts`
- `frontend/src/lib/useDragReorder.ts`
- `frontend/src/lib/activity.ts`
- `frontend/src/lib/settingsCatalog.ts`
- `frontend/src/components/ServiceSections.tsx`
- `frontend/src/components/FinishedServices.tsx`
- `frontend/src/components/DayHeading.tsx`
- `frontend/src/components/FloatingServiceTitle.tsx`
- `frontend/src/components/DragHandle.tsx`
- `frontend/src/components/Lifespan.tsx`
- `supabase/migrations/0074_the_songs_we_sang.sql`
- `supabase/migrations/0141_set_lists_reads_the_grid.sql`
- `supabase/migrations/0241_the_song_library_keeps_every_song.sql`
