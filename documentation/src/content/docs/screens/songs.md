---
title: Songs
description: The church's song library, with each song's key, a link to it and its words, kept for good.
sidebar: {order: 8}
---

Songs is the list of every song the church sings, with its key, a link to listen to, and the words. Set lists fill it by themselves, and a song can also be added here before it is ever sung. When somebody types a song on a [set list](/screens/set-lists), the app looks for it here. The address is `/songs`. In the menu it is a tab beside **Set Lists**, not an entry of its own.

## Who can open it

One right decides: `page.songs`, called **Open the song library** in Access & Privileges.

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
- The set list's song box and the app's search use the songs too, so everybody signed in can read them.
- Somebody who may not open the page is taken to the Dashboard.

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Read, search, listen, open the words | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | `page.songs` |
| Add a song | Yes | Yes | No | No | If on the worship team | If on the worship team | If on the worship team | Worship team only | No | `songs.edit` |
| Change a song | Yes | Yes | No | No | If on the worship team | If on the worship team | If on the worship team | Worship team only | No | `songs.edit` |
| Remove a song | Yes | Yes | No | No | If on the worship team | If on the worship team | If on the worship team | Worship team only | No | `songs.edit` |

- The church-wide cells for a Team Head, an Assisting Head and a Team Member start at No. The worship team was given its own Yes for all three. "Worship team" here is the team marked as the worship team, whatever it is called.
- A Team Coordinator has no Yes of their own. One who is a member of the worship team has the member's Yes, and so has a Pastor or somebody on Overwatch who is a member of it.
- Any other team can be given the right too, team by team. Then its members can change the whole library: there is one library, not one for each team.
- The database enforces `songs.edit`. The page shows the buttons to match.

## What is on the page

### The top

| What you see | What it does | When it shows or who sees it |
|---|---|---|
| Two tabs, **Set Lists** and **Songs** | Moves between the two pages | When the person may open both. With only one open, there are no tabs |
| **Songs** | The page's name, or the name the church gave it in Settings › Menu | Always |
| "Every song the church sings, kept for good. Start typing one on a set list and it is found here." | Explains the page | Always |
| **+ Add a song** | Opens the form for a new song | For people who may change songs, while the form is shut |
| A red strip | Says why the last add, change or remove did not work | Until the next one works |

### Finding a song

| What you see | What it does |
|---|---|
| A search box reading "Find a song, or a line of it" | Narrows the list as you type |
| **12 songs**, or **1 song** | How many songs are listed now |

What the search does:

- It looks at titles first. Capitals and accents do not matter, and the words can be in any order.
- It forgives a slip in a title: one letter in a word of 4 to 7 letters, two in a word of 8 or more. Shorter words have to be right.
- The first letter of each word finds a title too, when 2 to 5 letters are typed as one word: "gog" finds "Goodness of God".
- The best match comes first.
- After the titles come songs whose words hold every word that was typed. There, a slip is not forgiven, though capitals and accents still do not matter.
- With nothing typed, all songs are listed by title.

The search is not kept: leave the page and it is empty next time. The app's own [search](/screens/search) opens this page on one song by putting its title in the address, as in `/songs?q=title`, and the box is filled in with it.

### A song

| What you see | What it does | When it shows or who sees it |
|---|---|---|
| The title | | Always |
| A small rounded label, such as **G major** | The key it is played in | When a key is set |
| **Not sung yet** | It has not been put on a set list under this title | When the count is 0 |
| **Sung once**, or **Sung 4 times**, with "· last" and a date | How many times it was put on a set list, and the latest date of a service it was on | When the count is 1 or more |
| **Listen ↗** | Opens the link in a new tab | When the link is a web address |
| **Lyrics** / **Hide lyrics** | Opens and shuts the words, with their lines kept as typed | When there are words |
| **Edit** | Turns the card into the form below, filled in | For people who may change songs |
| **Remove** | Asks first, then removes the song | For people who may change songs |

### Empty, loading and failed

| What you see | When |
|---|---|
| **No songs yet. Add one, or put one on a set list.** | The library is empty |
| **No song matches that.** | Something is typed and nothing matches |
| Three grey bars | While the songs are being read |
| A red strip with **Try again** and **Dashboard** | The songs could not be read |

### The song form

The same form adds and changes a song. A new one opens above the search box, with the cursor in **Song**. A change opens in place of the song's card.

| Field | Kind | Needed | Limits and what it does |
|---|---|---|---|
| **Song** | One line, with "Goodness of God" as an example | Yes | 200 characters. The box stops there. Spaces at the ends are taken off |
| **Key** | A menu: **Not set**, then 12 keys under **Major** and 12 under **Minor** | No | A key saved earlier that is not in the menu stays there to choose |
| **Link (optional)** | One line, with "youtube.com/watch?v=…" as an example | No | 2,000 characters |
| **Lyrics (optional)** | A box of several lines, with "Paste the words here…" as an example | No | 20,000 characters |

| Button | What it does |
|---|---|
| **Add song** | Saves a new song. The form shuts and a short message says **Song added** |
| **Save** | Saves a change. The form shuts as soon as it is pressed |
| **Cancel** | Shuts the form and forgets what was typed |

The save button is grey until there is a title, and says **Saving…** while a save is running. The keys are C, C♯ / D♭, D, E♭, E, F, F♯ / G♭, G, A♭, A, B♭ and B.

A link typed without `https://`, such as `youtube.com/watch?v=…`, is opened as if it had it. Text that is not a web address is saved, but **Listen** is not shown for it.

### Removing a song

A small window asks "Remove (song) from the library?" and says "Set lists that already have it keep it. It stops being suggested, until it is put on a set list again."

| Button | What it does |
|---|---|
| **Cancel** | Changes nothing. The cursor starts here. Escape, or a tap outside the window, does the same |
| **Remove** | Removes the song at once |

## How it works

### How a song gets in

```mermaid
flowchart TD
  A["A song is added to a set list"] --> B{"Same title in the library?"}
  C["A changed song on a set list is saved"] --> B
  B -->|"No"| D["A new song is made in the library"]
  B -->|"Yes"| E["The song in the library is brought up to date"]
  F["Somebody presses Add song here"] --> G{"Same title in the library?"}
  G -->|"No"| D
  G -->|"Yes"| H["Refused: already in the library"]
```

The database does the first part by itself, whoever writes the set list. That person does not need `songs.edit`.

### What makes two titles the same

Capitals and extra spaces do not count. "Goodness of God" and "goodness  of god" are one song. Anything else that differs, such as a comma or a word in brackets, makes it another song.

### What a set list changes in the library

| Part of the song | What happens |
|---|---|
| Title | Takes the latest spelling, in capitals and small letters |
| Key, link, words | Take the set list's when the song is added, or when that one is changed there. An empty one on the set list never wipes what the library has |
| Times sung | Goes up by 1 when the song is **added** to a set list. Changing it there does not count again |
| Last sung | The latest date of any service it was on, a coming one included |

The set list's copy is sent each time a song there is saved from its form, even if only its leader was changed.

Two things follow from this. Taking a song off a set list does not lower its count. And giving a song a new title on a set list makes a second song in the library under the new title, which reads **Not sung yet** until it is added to a list under that title.

### What the library changes on set lists

Nothing. A set list has its own copy of the title, key, link and words. Changing or removing a song here leaves every set list as it was. The change is offered the next time somebody picks the song from the suggestions.

## What it tells people

The page sends no notification, no phone push and no email. The person who adds a song sees **Song added**. Changing or removing one shows no message when it works.

## What is kept, and for how long

| Table | What this page does with it | How long it stays |
|---|---|---|
| `songs` | Reads, adds, changes and removes songs | For good, until somebody removes the song |

A service is deleted some days after its date, and its set list goes with it. The library stays: that is how the app remembers a song. A removed song does not go to [Recently deleted](/data/recently-deleted), so it cannot be put back. It has to be typed again, or come back by being put on a set list, and its count then starts from 1. There is no export button on this page.

The tables are on [Songs tables](/database/songs).

## Settings that change this page

| Setting | Where | What it does |
|---|---|---|
| **Open the song library** | Settings › [Access & Privileges](/settings/access-and-privileges) | Who can open the page |
| **Add, change and remove songs in the library** | The same. It can be set team by team | Who can change the library |
| The page's name and place | Settings › [Menu](/settings/menu) | What the tab and the page are called |

## When something goes wrong

| What happens | What you see |
|---|---|
| A title that is already there, when adding or changing | **A song by that name is already in the library.** |
| Adding a song after the right to change songs has been taken away | **You don't have permission to do that.** |
| The words or the link are too long | **That isn't allowed by the rules for this record.** |
| The server did not answer | **Could not reach the server. Check your connection and try again.**, or **The server took too long to respond. Check your connection and try again.** |
| Anything else | **Could not add that song.**, **Could not save that song.** or **Could not remove that song.** |

When a song cannot be added or saved, the form stays open with what was typed.

An Admin is also shown the database's own message, to help find the cause.

- When adding is refused, the form stays open with what was typed.
- When a change is refused, the form has already shut, so the change has to be typed again.
- A change or removal of a song that is no longer there, or made after the right was taken away, is not carried out. The list is read again and shows what is saved.
- With no signal, a save waits in the open app and goes when the signal is back. A message says: "No signal. This is waiting, and saves when the signal is back. Keep the app open." Afterwards it says: "The signal is back, and what was waiting is saved."
- If two people change the same song, the later save wins, for every field.
- Another person's change here does not appear by itself while you are looking at the page. It appears when the page is opened again, or when you come back to the app.

## Where it lives in the code

- `frontend/src/pages/SongsPage.tsx`
- `frontend/src/pages/SongsPage.test.tsx`
- `frontend/src/lib/songLibrary.ts`
- `frontend/src/lib/setList.ts`
- `frontend/src/lib/searchMatch.ts`
- `frontend/src/lib/globalSearch.ts`
- `frontend/src/lib/humanError.ts`
- `frontend/src/lib/navItems.ts`
- `frontend/src/components/PageTabs.tsx`
- `frontend/src/components/ConfirmAction.tsx`
- `frontend/src/components/Select.tsx`
- `supabase/migrations/0241_the_song_library_keeps_every_song.sql`
- `supabase/migrations/0243_a_songs_page_for_the_song_library.sql`
