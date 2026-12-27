---
title: Settings › App Look
description: The Owner's choice of how the app is drawn for everybody, from nine looks.
sidebar:
  order: 20
---

This room chooses how the app is drawn for the whole church, from nine looks. Its address is `/settings/look`. In the settings hall it is the indigo card **App Look** under **The app itself**, with the line **How the app is drawn for everybody: nine looks to choose from.**

A look changes corners, shadows, titles, buttons and backgrounds. It never changes what a page does, or what green, amber and red mean.

## Who can open it

| Who | Can they open it? |
|---|---|
| Owner | Yes, always |
| Admin | No |
| Overwatch | No |
| Pastor | No |
| Team Head | No |
| Assisting Head | No |
| Team Coordinator | No |
| Team Member | No |
| Church Member | No |
| Signed out | No |

- This is the Owner's alone. It is **not** a row in [Access & Privileges](/settings/access-and-privileges), so it cannot be given to anybody.
- Everybody else does not see the card, and the address takes them back to the settings hall.
- **The database enforces it.** A save by anybody else is refused with **Only the Owner can change how the app looks.**
- Reading which look the church uses is open to everybody, signed in or not, because every page has to be drawn in it.

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Choose the church's look | Yes | No | No | No | No | No | No | No | No | The Owner's own |
| Choose a look for yourself | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | None needed, in [Appearance](/settings/appearance) |
| Choose your own colour and season | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | None needed, in [Appearance](/settings/appearance) |

## What is on the page

There is one tile, **Choose a look**. Under the heading it says: "Tap one to try it on your own screen. It is everybody’s once you save it, except for somebody who chose their own in Appearance. Colour stays each person’s own, so most people see it in the season’s."

### The nine looks

Each look is a card with a small drawing, a name and a line. They stand two across on a phone and three across on a wide screen.

| Look | Its line |
|---|---|
| **Classic** | "The app as it has always looked." This is what the app ships with |
| **Glass** | "Clear panes over soft light, after Apple’s Liquid Glass." |
| **Expressive** | "Big, round and full of colour, after Google’s Material 3 Expressive." |
| **Crisp** | "Fine lines and small corners, after shadcn/ui." |
| **Focus** | "Compact, quiet and exact, after Linear." |
| **Hearth** | "Warm, soft and roomy, after Airbnb." |
| **Aurora** | "Light titles under a wash of colour, after Stripe." |
| **Paper** | "One warm page and plain words, after Notion." |
| **Studio** | "Bold titles on layers of charcoal, after Spotify." |

| What you see on a card | Meaning |
|---|---|
| A coloured ring and a tick | The one you have chosen |
| The drawing | A small page in that look. Focus, Hearth, Aurora, Paper and Studio are drawn in their own colour |
| **In use** | The church's look now |

Tapping a card puts the look on **your screen only**. With the keyboard, the arrows move from one look to the next.

### Saving

| What you see | When |
|---|---|
| **Save for everybody**, grey | The chosen look is the one already in use |
| **Save for everybody**, ready, and **Not saved yet — nothing changes for anybody until you press Save.** The bar stays at the bottom of the screen | You have chosen a different one |
| **Saving…** | While it saves |
| **Saved. Everybody’s app changes as they next open it.** | It worked. It passes by at the edge of the screen, and a green **Saved.** stays beside the button |
| A red strip | It was refused, with the reason. Your choice stays on the screen |

Leaving the room without saving puts the old look back on your screen.

## How it works

### Which look somebody sees

```mermaid
flowchart TD
  A["The app is drawn"] --> B{"Is the Owner trying one in this room?"}
  B -->|"Yes"| C["The one being tried, on that screen only"]
  B -->|"No"| D{"Did this person choose their own?"}
  D -->|"Yes"| E["Their own look"]
  D -->|"No"| F{"Does this device know the church's look?"}
  F -->|"Yes"| G["The church's look"]
  F -->|"No"| H["Classic"]
```

- An app that is open and signed in changes soon after the Owner saves. Any other changes the next time it is opened.
- The device remembers the last look it heard of. So the app opens in the right look straight away, and with no signal too.
- Pages for people who are not signed in, such as a ticket or a registration form, wear the church's look as well.
- If the Owner has a look of their own in Appearance, trying one here shows over it. Their own comes back as soon as they save, or when they leave.

### What each look changes

| Look | What you notice |
|---|---|
| **Classic** | The app's own soft cards and shadows |
| **Glass** | Cards you can see through, soft light behind the page, and a blur under what floats |
| **Expressive** | Very round corners, heavy titles, no lines, and buttons that change shape when pressed |
| **Crisp** | Small corners, one thin line round each card, and a plain white ground, or near-black in dark mode |
| **Focus** | Smaller text, tight corners, and a bottom bar like a toolbar |
| **Hearth** | More room, warm shadows, and a search box shaped like a pill, with the magnifying glass in a coloured circle |
| **Aurora** | Thin titles and a wash of colour across the top. Navy in dark mode |
| **Paper** | No shadows under the cards, a warm sheet, and tabs that are underlined |
| **Studio** | Heavy titles, no lines, round badges, and a black bottom bar in light and dark |

Every look works in light and in dark mode.

### Colour and season

Colour belongs to each person, not to the church. It is chosen in [Settings › Appearance](/settings/appearance) and kept in that browser.

| Colour choice | What it gives |
|---|---|
| **Season** | The season's colour. This is what everybody starts with |
| **Look** | The look's own colour. Focus, Hearth, Aurora, Paper and Studio have one. The others are blue |
| **Blue**, **Frost**, **Violet**, **Rose**, **Ocean**, **Bronze**, **Graphite** | That colour, all year |

The season also has small shapes that drift behind the page:

| Season | Months | Colour | Behind the page |
|---|---|---|---|
| Winter | December to February | Frost | Snowflakes |
| Spring | March to May | Rose | Blossom |
| Summer | June to August | Ocean | Small lights that rise |
| Autumn | September to November | Bronze | Leaves |

- The season follows the calendar by itself. Somebody can hold one season, or turn it off, in Appearance.
- With the season off, the season's colour is blue.
- When somebody picks Focus, Hearth, Aurora, Paper or Studio for themselves in Appearance, their colour moves to **Look**. When they pick another look, the colour they had before comes back.
- The shapes are never printed.

### Easy to read

- Every look and colour keeps enough contrast between words and background. The app's own tests check it.
- What the device asks for comes first. If a phone is set to more contrast, less see-through or less movement, every look follows it. With less movement the season's shapes hold still.

## What it tells people

Nobody is told. The app simply looks different. To say something about it, use [Church Updates](/screens/church-updates) or [App Notices](/settings/app-notices).

## What is kept, and for how long

| What | Where | How long |
|---|---|---|
| The church's look | `ui_look` in `app_settings`, see the [settings table](/database/settings-table) | Until it is changed. The look before it is not kept |
| The last look a device heard of, and a person's own look, colour and season | In that browser | Until it is changed, or the browser's data is cleared |

## Settings that change this page

| Setting | Where | What it does |
|---|---|---|
| A look of your own, your colour and the season | [Settings › Appearance](/settings/appearance) | Changes what you see, whatever the church's look is |

Nothing in the settings changes who can open this room.

## When something goes wrong

| What happens | What you see |
|---|---|
| The save fails | **The look was not saved.** or the reason. Your choice stays on the screen, so you can press Save again |
| Somebody who is not the Owner tries to save | **The look was not saved. Only the Owner can change it.** |
| No signal when saving | **No signal. This is waiting, and saves when the signal is back. Keep the app open.** |
| A device cannot ask which look the church uses | It keeps the last one it heard of, or Classic if it has never heard |

## Where it lives in the code

- `frontend/src/pages/SettingsPage.tsx`
- `frontend/src/components/AppLookCard.tsx`
- `frontend/src/components/LookChoice.tsx`
- `frontend/src/components/SeasonLayer.tsx`
- `frontend/src/components/AppearanceCard.tsx`
- `frontend/src/lib/looks.ts`
- `frontend/src/lib/useLooks.ts`
- `frontend/src/looks.css`
- `frontend/src/lib/settingsSections.ts`
- Database functions: `church_look`, `app_settings_guard_rooms`
