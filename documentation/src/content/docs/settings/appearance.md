---
title: Appearance
description: The Settings room where each person chooses light or dark, a look, a colour, a season and how teams are drawn, for their own screen only.
sidebar:
  order: 3
---

This room is how the app looks to you: light or dark, the shape of its cards, its colour, the season behind the page, how teams are marked, and whether two fingers can zoom. Its address is `/settings/appearance`. In the [Settings front page](/settings/hall) it is under You: **Appearance**, with the words **Light or dark, your look and colour, the season, and pinch to zoom.**

Nothing here changes anybody else's screen.

## Who can open it

| Who | Out of the box |
|---|---|
| Owner | Yes, always |
| Admin | Yes, always |
| Overwatch | Yes, always |
| Pastor | Yes, always |
| Team Head | Yes, always |
| Assisting Head | Yes, always |
| Team Coordinator | Yes, always |
| Team Member | Yes, always |
| Church Member | Yes, always |
| Signed out | No |

There is no right for this room and the church cannot close it. The database has no part in it, because nothing chosen here is sent there.

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Choose theme, look, colour, season, team style and zoom | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | None, everybody's |
| Choose the look everybody starts with | Yes | No | No | No | No | No | No | No | No | None, the Owner's only, in [App Look](/settings/app-look) |

## What is on the page

Six cards, inside the [Settings frame](/settings/hall#inside-a-room). Each choice takes effect the moment it is tapped. There is no Save button. Under the cards: **These are yours and this browser’s — nobody else’s screen changes.** Then a link to [Notifications](/settings/notifications): **Looking for phone notifications? They are in Settings › Notifications.**

### Theme

**Auto follows your phone or computer, sunset and all.** The card's icon is a sun when Light is chosen, and a moon otherwise.

| Choice | What it does |
|---|---|
| **Light** | Dark words on a light page, always |
| **Dark** | Light words on a dark page, always |
| **Auto** | Follows the setting of your phone or computer, and changes when it does. This is the start |

### Look

**Corners, lines, shadows and titles, on every page.** Each look is a card with a small drawing of itself. The chosen one has a tick and a ring.

| Choice | What the card says | Has its own colour |
|---|---|---|
| **Church’s** | **What the Owner has set:**, the name of that look, and **now.** This is the start | As the look it is |
| **Classic** | **The app as it has always looked.** | No |
| **Glass** | **Clear panes over soft light, after Apple’s Liquid Glass.** | No |
| **Expressive** | **Big, round and full of colour, after Google’s Material 3 Expressive.** | No |
| **Crisp** | **Fine lines and small corners, after shadcn/ui.** | No |
| **Focus** | **Compact, quiet and exact, after Linear.** | Yes |
| **Hearth** | **Warm, soft and roomy, after Airbnb.** | Yes |
| **Aurora** | **Light titles under a wash of colour, after Stripe.** | Yes |
| **Paper** | **One warm page and plain words, after Notion.** | Yes |
| **Studio** | **Bold titles on layers of charcoal, after Spotify.** | Yes |

### Colour

**Buttons, links and what is chosen, on every page. Season changes them with the season below; Look is the look’s own.** Each colour is a round dot with its name under it.

| Choice | What it gives |
|---|---|
| **Season** | The colour of the season chosen below. This is the start |
| **Look** | The look's own colour. Blue, for a look that has none |
| **Blue**, **Frost**, **Violet**, **Rose**, **Ocean**, **Bronze**, **Graphite** | That colour, all year |

### Season

**The season behind the page, and its colours if Colour is on Season. Auto follows the calendar**, and the line ends by saying which season it is now.

| Choice | What drifts behind the page | Its colour |
|---|---|---|
| **Auto** | The season of the calendar. This is the start | That season's |
| **Spring** | Blossom | Rose |
| **Summer** | Small round lights, which rise | Ocean |
| **Autumn** | Leaves | Bronze |
| **Winter** | Snowflakes | Frost |
| **Off** | Nothing | Blue |

The shapes are faint, cannot be pressed, are not read aloud by a screen reader and are not printed. On a device set to show less motion they stay still.

### Teams

**The same colours either way — a dot beside a name, or a wash across the row.** Every team has a colour. This chooses how it is drawn. A sample row under the choice shows what each looks like.

| Choice | What it does |
|---|---|
| **Dot** | A small round dot in the team's colour |
| **Gradient** | The team's colour fading across the row. This is the start |

### Pinch to zoom

A switch, off at the start. **Off, the app holds still the way an app does. On, two fingers make the page bigger on a phone or tablet.**

The [stage plan](/screens/stage-layout), the family drawing and the map can be pinched either way. Tapping twice never zooms.

### The same choices in the account menu

The round menu at the top right of every page has **Appearance** (the theme), **Teams** and **Pinch to zoom**. They are the same choices, so a change in one place shows in the other. Look, Colour and Season are only in this room.

### With the keyboard

Tab moves from one group to the next. Within Look and Colour the arrow keys move to the next choice and choose it.

## How it works

### Which look you see

```mermaid
flowchart TD
  A["A page is drawn"] --> B{"Have you chosen a look of your own?"}
  B -->|"Yes"| C["Your look"]
  B -->|"No, it is on Church's"| D["The look the Owner has set"]
  D --> E{"Has this device heard it yet?"}
  E -->|"Yes"| F["The last one heard, then checked again"]
  E -->|"No"| G["Classic until it has"]
```

While your choice is **Church’s**, your screen changes when the Owner changes the look. The app asks for the church's look again when the answer it has is more than ten minutes old. Once you choose a look of your own, the church's no longer changes yours.

### Which colour you see

```mermaid
flowchart TD
  A{"Which Colour is chosen?"} -->|"Season"| B{"Is Season on Off?"}
  B -->|"Yes"| C["Blue"]
  B -->|"No"| D["The season's colour"]
  A -->|"Look"| E{"Does the look have a colour of its own?"}
  E -->|"Yes"| F["The look's colour"]
  E -->|"No"| C
  A -->|"A named colour"| G["That colour"]
```

- Choosing Focus, Hearth, Aurora, Paper or Studio moves Colour to **Look**, so the look arrives in its own colour. The colour you had is remembered, and comes back when you choose one of the other looks. You can still pick another colour afterwards.
- Colours that carry a meaning, such as red for a problem and each team's own colour, are not changed by this room.

### The calendar's seasons

| Months | Season |
|---|---|
| December to February | Winter |
| March to May | Spring |
| June to August | Summer |
| September to November | Autumn |

The app looks at the calendar again whenever you come back to it, so one left open changes season without a reload.

## What is kept, and for how long

Everything is kept in this browser, on this device, in its own storage. None of it is in the database.

| Choice | Kept under |
|---|---|
| Theme | `rim-theme` |
| Your own look | `rim-own-look` |
| The church's look, as last heard | `rim-look` |
| Colour | `rim-palette` |
| The colour to go back to after a look with its own | `rim-palette-before` |
| Season | `rim-season` |
| Teams | `rim-team-style` |
| Pinch to zoom | `rim-page-zoom` |

- It stays until you change it or the browser's data for the app is cleared.
- Another phone or computer starts fresh. Your choices do not follow your account.
- Two people who share a browser share these choices.

## Settings that change this page

| Setting | Room | What it changes here |
|---|---|---|
| The church's look | [App Look](/settings/app-look) | What **Church’s** gives you |

## When something goes wrong

| What happens | Why | What to do |
|---|---|---|
| Your choices are gone the next time you open the app | The browser does not let the app store anything, as in some private windows, or its data was cleared | Use an ordinary window, and choose again |
| The app looks different on another device | Choices belong to the device | Choose again there |
| Two fingers do nothing | Pinch to zoom is off | Turn it on here or in the account menu |
| The shapes behind the page do not move | The device is set to show less motion | Nothing is wrong. The device's own settings decide |

## Where it lives in the code

- `frontend/src/components/AppearanceCard.tsx`
- `frontend/src/components/LookChoice.tsx`
- `frontend/src/components/SeasonLayer.tsx`
- `frontend/src/components/AccountMenu.tsx`
- `frontend/src/lib/theme.ts`
- `frontend/src/lib/useTheme.ts`
- `frontend/src/lib/looks.ts`
- `frontend/src/lib/useLooks.ts`
- `frontend/src/lib/teamStyle.ts`
- `frontend/src/lib/useTeamStyle.ts`
- `frontend/src/lib/pageZoom.ts`
- `frontend/src/lib/usePageZoom.ts`
- `frontend/src/looks.css`
