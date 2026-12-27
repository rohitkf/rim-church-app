---
title: The look of the app
description: The colours, type, shapes, themes, looks and seasons, the shared pieces every page is built from, and the rules that keep them the same.
sidebar:
  order: 10
---

Every page in the app is put together from the same small set of pieces, in the same colours, with the same corners and the same type. No page chooses its own. That is why a change to one button is a change to every button, and why the app can be drawn in nine different looks without any page knowing about it.

This page explains how that works: the named values everything is drawn from, how light and dark and the looks change them, the shared pieces and what each is for, and the rules a new screen has to follow. What a person can choose for themselves is on [Appearance](/settings/appearance), and the look the Owner sets for the whole church is on [App Look](/settings/app-look).

## The idea

The page is a quiet ground. What you need stands on it in **tiles**: rounded cards that are one step lighter than the ground. Colour is kept for meaning. Most of the screen is black, white and grey, so when something is orange it is worth reading.

Three habits follow from that:

- **The thing that needs a person gets the colour.** A session with nobody on it, a team that has not answered, an item in repair. Everything settled stays quiet.
- **Things are separated by lightness, not by lines and shadows.** Where a line is needed it is a hairline, one pixel wide.
- **The same thing looks the same everywhere.** A status is always a pill, a choice between a few answers is always the same grey control, a question that covers the page is always the same sheet.

## How a colour reaches the screen

A page never says "blue". It says "the primary colour", and that name is looked up. Such a name is called a **token**. The tokens and their values are kept in one stylesheet, and four things can change them.

```mermaid
flowchart TD
  A["A shared piece asks for a token, such as primary"] --> B["The plain value in index.css"]
  B --> C["Light or dark changes it"]
  C --> D["The colour somebody chose replaces blue"]
  D --> E["The look changes corners, edges, type and grounds"]
  E --> F["A device asking for more contrast firms it up"]
  F --> G["What you see"]
```

Each of the choices is written on the page's outermost element as a small label (`data-theme`, `data-palette`, `data-season`, `data-look`). They are put there before anything is drawn, so the app does not start in one colour and jump to another.

## Colour

### Ground, tiles and ink

| What it is for | Token | Dark | Light |
|---|---|---|---|
| The ground of the page | `background` | `#000000` | `#f2f2f7` |
| A tile | `surface-lowest` | `#141418` | `#ffffff` |
| A step up from a tile | `surface-low` | `#1b1b20` | `#f7f7fa` |
| A menu, a floating pill | `surface-container` | `#24242a` | `#ebebf0` |
| Higher still | `surface-high` | `#2c2c32` | `#e1e1e8` |
| A row standing on a tile, a box to type in | `raised` | white at 4.5% | black at 3.5% |
| The same, pressed or stronger | `raised-strong` | white at 8% | black at 7% |
| A row sunk into a tile | `inset` | black at 30% | black at 4% |
| Main words | `on-surface` | `#f5f5f7` | `#1c1c1e` |
| Second words, labels | `on-surface-variant` | `#a1a1a6` | `#5c5c61` |
| The faintest words allowed | `on-surface-faint` | `#98989d` | `#68686d` |

Dark is the drawing the rest was made from, and its ground is true black. Light is a full set of its own values, not dark turned inside out.

### Colours that mean something

| Colour | Means | Dark | Light |
|---|---|---|---|
| Blue (`primary`, `accent-blue`) | Press here, you are here, live | `#0071e3` to fill, `#0a84ff` for dots and rings | `#0066cc` |
| Green | Done, yes, on, ready | `#30d158` | `#34c759` |
| Orange | Waiting, needs somebody | `#ff9f0a` | `#ff9500` |
| Red | Refused, missing, destroys | `#ff453a` | `#d70015` |
| Indigo | The assistant, and a checklist's first step | `#5e5ce6` | `#5856d6` |
| Teal | A sixth colour for badges that carry no meaning of their own | `#40c8e0` | `#30b0c7` |

Each of these also has a **soft** version, for words. An accent bright enough to be a dot is usually too bright to read as text on white, so words use the soft one: in light, green words are `#1b7a33` and orange words are `#a24a00`.

Two pairings are ruled out. White words never go on green, because there is not enough difference to read them, so green carries a near-black ink. And the brighter blue never carries words at all.

**Nothing is said by colour alone.** A pill has a word in it, a dot has a label beside it, and a screen reader is told what the colour says.

### The four steps of a checklist

A checklist item is ticked by a Team Member, then their Team Head, then the Team Coordinator. The four stages have fixed colours wherever they are drawn.

| Stage | Colour |
|---|---|
| Nobody has ticked it | Grey |
| A Team Member has | Indigo |
| The Team Head has | Blue |
| The Team Coordinator has | Green |

### Light behind the page

The ground is not always flat. When a season is on, which it is unless somebody turns it off, two soft lights in that season's hues sit behind the page: blue and lilac in winter, pink and green in spring, gold and sky blue in summer, orange and rust in autumn. The Glass look has two lights of its own when no season is on, because a clear pane over a flat ground is only a dark card. Aurora has a spread of light across the top.

The ground and the tiles also take a little of the chosen colour: 6% in dark and 4% in light. Blue adds none. In the Classic look in dark, the ground stays true black whatever the colour, so that a phone with that kind of screen can leave those dots switched off.

## Light and dark

There are three answers: light, dark, or the device's own, which is what somebody has until they choose. On the device's own setting the app changes when the device does, for example at sunset. The choice is kept in the browser it was made in, so a phone and a laptop can differ.

Everything is drawn in both. A piece that only works in one is a mistake and is caught by a check that works out the contrast in each (see [below](#what-is-checked)).

## Looks, colours and seasons

Three more choices sit on top of light and dark. All three are kept in the browser.

| Choice | Answers | What somebody has until they choose |
|---|---|---|
| **Look** | The church's, or one of nine | The church's look, which only the Owner sets. That is Classic until the Owner changes it |
| **Colour** | Season, Look, Blue, Frost, Violet, Rose, Ocean, Bronze, Graphite | Season |
| **Season** | Auto, Spring, Summer, Autumn, Winter, Off | Auto |

### The nine looks

| Look | What the app says about it | What it changes |
|---|---|---|
| Classic | "The app as it has always looked." | Nothing. It is the plain app |
| Glass | "Clear panes over soft light, after Apple's Liquid Glass." | Cards and what floats are see-through. Only what floats also blurs what is behind it, because a blur on every card makes a phone scroll badly |
| Expressive | "Big, round and full of colour, after Google's Material 3 Expressive." | Colour in every surface, no hairlines, heavy titles, buttons that change shape under the finger |
| Crisp | "Fine lines and small corners, after shadcn/ui." | A neutral ground, one thin line, small corners |
| Focus | "Compact, quiet and exact, after Linear." | Near-black panels, tighter type, less room inside tiles, a lavender blue |
| Hearth | "Warm, soft and roomy, after Airbnb." | Cream and white, large corners, more room, soft shadows instead of lines, coral |
| Aurora | "Light titles under a wash of colour, after Stripe." | Navy ink, a spread of light across the top of the page, thin titles, indigo |
| Paper | "One warm page and plain words, after Notion." | One warm sheet with no shadows, square pastel tags, an underlined control in place of a filled one, aubergine |
| Studio | "Bold titles on layers of charcoal, after Spotify." | Charcoal in layers with no lines, the heaviest titles, a black bar at the bottom in both themes, fuchsia |

The church's look is one line in the church's settings (`app_settings.ui_look`). It is read by a small function of its own (`church_look`), which answers people who are not signed in too, so the sign-in page wears the church's look. An answer is kept for ten minutes before it is asked again. Somebody's own look always comes before the church's.

### The colour

The chosen colour takes blue's place and nothing else's. Green, orange, red and indigo keep their meanings, which is why no choice of colour is a green, an amber or a red.

- **Season** wears the season's own colour: frost in winter, rose in spring, ocean in summer, bronze in autumn. With the season off it is blue.
- **Look** wears the look's own colour. Focus, Hearth, Aurora, Paper and Studio have one. The other four are blue.
- Choosing one of those five looks for yourself puts Colour on Look, and remembers the colour you had. Going back to a look without a colour of its own gives yours back.
- Any other colour stays the same all year.

### The season

The season is drawn behind the page: eleven small shapes that drift slowly. Snowflakes fall in winter, blossom in spring and leaves in autumn, and motes of light rise in summer. On Auto, winter is December to February, spring March to May, summer June to August and autumn September to November. An app left open looks at the calendar again when somebody comes back to it.

The shapes never cross in front of words, cannot be pressed, are not read aloud by a screen reader and are not printed. For somebody who has asked their device for less motion they hold still.

```mermaid
flowchart TD
  A["Which colour is on the screen"] --> B{"What is Colour set to"}
  B -->|"A named colour"| C["That colour"]
  B -->|"Look"| D{"Has the look a colour of its own"}
  D -->|"Yes"| E["The look's colour"]
  D -->|"No"| F["Blue"]
  B -->|"Season"| G{"Is the season off"}
  G -->|"Yes"| F
  G -->|"No"| H["Frost, rose, ocean or bronze"]
```

## Type

The app uses the typeface of the device it is on: San Francisco on an iPhone or a Mac, Roboto on Android, Segoe on Windows. Nothing is fetched from anybody else, so the words appear at once and no other company is told that the page was opened.

| Name | Size and line height | Used for |
|---|---|---|
| `text-display` | 76 on 76, semibold | The countdown. Once on a screen |
| `text-headline-xl` | 34 on 41, bold | A page's title |
| `text-numeral` | 44 on 48, semibold | A tile's main figure |
| `text-headline-lg` | 28 on 34, bold | The subject of a large tile |
| `text-headline-md` | 22 on 28, bold | A section's heading |
| `text-headline-sm` | 20 on 25, semibold | A dialog's title |
| `text-body-lg` | 17 on 23 | A page's opening sentence, a row's title |
| `text-body-md` | 16 on 21 | What is typed in a box |
| `text-body-sm` | 15 on 20 | Ordinary words |
| `text-label-md` | 14 on 19, medium | Buttons and links |
| `text-label-sm` | 12 on 16, medium | Counts and times |
| `text-eyebrow` | 12 on 16, medium | A small label over a group or a figure |

The sizes are written so that they grow together when somebody has asked their browser for larger text.

Rules for words on the screen:

- Nothing is smaller than 11 pixels.
- A paragraph stops at about 75 letters across, however wide the screen is, so the eye can find the next line.
- A sentence does not end with one word alone on its last line.
- A link inside a sentence is underlined. Colour alone is not enough to find it.
- Figures that change, or stand in a column, are all the same width, so a clock does not twitch and a column lines up. The class for that is called `font-mono`, but it is the same typeface as everything else.
- A true typewriter face (`font-code`) is only for a code somebody copies letter by letter.
- Labels and buttons are in sentence case. Pages and rooms of Settings are named in title case.

Pinching to zoom is off until somebody turns it on for their browser, in the account menu or in [Appearance](/settings/appearance). The stage plan, the family picture and the map can be pinched either way.

## Corners, edges and shadows

Corners get smaller as things sit inside one another.

| What | Corner |
|---|---|
| Tile | 32 |
| Card | 28 |
| Panel | 24 |
| Row | 20 |
| Chip, box to type in | 16 |
| Button, pill | Fully round |
| The grey control for a few choices, and its chosen part | 9 and 7 |

An edge is a `hairline`: a line drawn inside the shape, so adding one never moves anything. A box with something wrong in it wears `field-error`, a red ring drawn the same way. There are two shadows, a light one under a tile that can be pressed and a deeper one under what floats. A tile that only holds something has none. In dark they do little, because black on black cannot be seen. The lightness of the tile does the work there.

**Glass** means a see-through surface with the page blurred behind it. Only things that float over the page may have it: the strip at the top once you scroll, the bar at the bottom, a close button on a sheet. Content never blurs what is behind it.

## Movement

| What moves | How long |
|---|---|
| A colour changing | 200 milliseconds |
| Something moving | 300 milliseconds |
| A button sinking to 97% under the finger | 80 milliseconds |
| A small control that dims when pressed, coming back | 180 milliseconds |
| The dark behind a sheet | 200 milliseconds |
| A dialog | 260 milliseconds |
| A sheet rising from the bottom | 420 milliseconds |

Almost everything uses one curve, `ease-glide`: it leaves quickly and settles slowly. The things that move by themselves are few, and each means something: a green dot that pulses for what is happening now, the green light on a team that is ready, a countdown that blinks when a session has run over, grey bars while a page loads, a slow field of stars behind today's event, and confetti for something finished.

For somebody who has asked their device for less motion, all of it stops and what would have moved is simply there. Nothing is ever told only by movement.

## What a device can ask for

| The device says | What the app does |
|---|---|
| Less motion | Every animation and slide stops |
| More contrast | Second words get darker or lighter, and edges get much firmer |
| Less see-through | Every glass surface becomes solid |
| It is used with a finger | Every button and link can be hit in a square of at least 44 by 44, even when it is drawn smaller. Links inside a paragraph are left out. Boxes to type in, and the lines round a tick box, are drawn at least 44 tall |
| Its screen is narrower than 768 | The letters in a box to type in are at least 16 pixels, because an iPhone zooms the page for anything smaller |

## The shared pieces

Nearly all of these live in one file, `Surface.tsx`. If a screen needs something that is not there, the rule is to add it there and not to draw it on the page.

### Holding things

| Piece | What it is | What it can be told |
|---|---|---|
| `Tile` | A card on the ground | `tone`: plain, accent, success, warning or danger |
| `Card` | A tile with no room round what is in it. Older pages use it | The same |
| `Panel` | A tile with a title and a small picture | Title, icon, whether it is live, something at the side |
| `SectionTile` | One block of a Settings room: a heading, a line and the controls | Can fold shut |
| `Row` | A line inside a tile | `raised`, `inset`, `dashed` (for something empty) or `bare` |
| `Overlay` | Anything that covers the page | In the middle, or as a sheet from the bottom |
| `TableScroll` | A table that may be wider than the phone | Scrolls inside itself, with its headings in sight |

### Saying things

| Piece | What it is |
|---|---|
| `PageHeader` | The opening of every page: a way back or a status, the title, one line, one action. It uses the name the church has given the page, if it has renamed it |
| `Eyebrow` | The small label of a group or a figure |
| `Pill` | A status or a tag: neutral, blue, green, orange, red, indigo or solid |
| `LiveDot` | A green dot that pulses: this is happening now |
| `StatusDot` | Yes, no or not known: a green dot that pulses, a still red one, or a grey ring |
| `Statistic` | A figure with its unit |
| `FitFigure` | A figure that shrinks to fit its tile, so a long sum does not run out of it |
| `StackedBar` | Parts of a whole, in order |
| `Steps` | Where something has got to, such as a claim |
| `IconBadge` | A small picture on a tinted square |
| `Named` | Words with somebody's name in them, and after the name whether they are using the app now |
| `Timeline` rows | A running order as an upright clock. The part that has happened turns green |
| `SectionPanel` | A `Panel` under a plainer name, for a titled part of the Dashboard or of a team's inventory. `StatusChip`, in the same file, is a `Pill` with a dot: good, warning, bad or neutral |
| `ServiceCountdown`, `RollingDigits` | The time until a service starts, as a running clock. Each digit rolls to the next like a wheel, always the same way, and does not blink |
| `SessionGlimpse` | What is on now in a running service, who is on it and how long it has left or how far over it is, on the [Dashboard](/screens/dashboard) |
| `ReadinessDonut` | A ring for how much of a checklist is done, in three colours: ticked, verified and signed off. The percentage is in the middle |
| `AvailabilityBar` | How a team has answered, as one thin bar: green for available, orange for tentative, red for unavailable. The grey left over is whoever has not answered |
| `LinkedText` | Words somebody typed, with each web address in them made a link. It opens in a new tab |
| `Confetti` | A few dozen flecks of coloured paper falling once down the page, at the start of the [tour](/screens/tour-and-news) and on the notice about the [assistant](/screens/assistant) |
| `FloatingCelebration` | Faint balloons, cakes or hearts that keep rising behind the names in **Celebrations** on the [Dashboard](/screens/dashboard). Left out for somebody whose device asks for less motion |
| `Under18Mark` | The words **Under 18** in an orange pill beside a name. It never shrinks: a long name wraps instead |
| `WishBurst` | Balloons and cakes, or hearts, that rise once over the whole page when somebody presses **Wish**. Not drawn on a device that asks for less motion |

### Doing things

| Piece | What it is |
|---|---|
| `ActionButton`, `ActionLink` | Every button. Tones: `primary`, `quiet`, `success`, `success-quiet`, `accent-quiet`, `danger`, `danger-quiet`, `ghost`. Two sizes |
| `SegmentedControl` | A choice between two and about five answers, all in sight. The chosen one stands up out of a grey track. A row of tabs uses the same piece, and there the chosen one is filled with blue, or the colour chosen in its place |
| `Switch`, `SwitchLine` | On or off. Always with its words beside it |
| `YesNoSwitch` | A question answered **Yes** or **No**, such as whether somebody has a DBS check. Yes stands up in green and No in red. Until one is pressed, neither stands out |
| `NumberDial` | A number set by sliding a ruler, or by pressing the number and typing it |
| `ShowMore` | The foot of a long list: **Show more**, **Show fewer**, and a line that says how far the list has got |
| `Fold`, `Chevron` | A part that opens and shuts at a press. The small arrow at the end points right while it is shut and down while it is open. It starts shut again each time, unless the page says otherwise |
| `DateRangePicker` | A month to press a day on, or two days for a run, starting on Monday. Arrows change the month, today has a ring round it, and a line under it says in words what is chosen and how many days it is. Used on the [Calendar](/screens/calendar) |
| `FileButton` | A button that opens the device's own file chooser, with the name of the chosen file beside it |
| `GrowingField` | A box for a name or a note that gets taller as the words need it, so nothing is hidden. For a name, Enter saves, and an emptied box goes back to what it held |
| `Select` | A choice from a longer list |
| `Field`, `FieldGroup` | A box with its label. `required` draws a red `*` |
| `RequiredKey` | The line **Anything marked * has to be filled in.** |
| `BackLink` | The way back: a small arrow and the page's name |

### Teams

A team has one colour, chosen from eighteen: Indigo, Blue, Sky, Aqua, Mint, Green, Lime, Butter, Yellow, Orange, Apricot, Coral, Pink, Rose, Purple, Tan, Grey and Ice. How much of it is drawn is up to the person looking.

| Style | What it draws |
|---|---|
| **Gradient** (what somebody has until they choose) | A bar down the side of the row, and a wash of the colour that fades across it |
| **Dot** | A small circle beside the name, and nothing else |

The wash is worked out for each colour and each theme so that the faintest words on it can still be read. Words written on a team's colour are white or near-black, whichever is easier to read there. If a row also needs somebody's attention, the orange of that wins over the team's colour.

The pieces are `TeamMark` (the dot or the bar), `TeamAvatar` (initials on the colour), `TeamChip` (the name as a tag) and `TeamTurnoutRow` (a team's line on the Dashboard, with a ring: the faint part is who said yes, the solid part is who came).

## The rules

### Buttons

- Every button is a pill.
- There is one primary button on a screen. If two look equally important, one of them is not.
- A button says what it does, in a sentence: "Change answer", not "OK".
- A form's button is not greyed out because something is missing. It is pressed, and the form says what is missing. See [Forms](/build/frontend#forms).
- Rare and weighty actions, such as making somebody an Admin or removing them, wait behind one menu with three dots, and still ask first.

### Choices

- Two to five short answers: a segmented control.
- More than that, or more than one question: a dropdown.
- On or off: a switch.
- The browser's own dropdown, colour box and date box are not used. They are drawn by the device, in its own colours, and cannot be made to match.
- A row of choices too long for a phone wraps onto a second line. It does not scroll sideways, which hides half of it.

### Tables

A table's headings stay in sight as you scroll. A table that fits its place sticks its headings under the strip at the top. A table that may be wider than the phone scrolls inside its own box, and its headings stick to the top of that.

### Things that cover the page

Everything that covers the page is meant to go through `Overlay`. It darkens the page and holds it still, so that a finger dragging on the sheet does not move the page behind it. It closes with the Escape key, with a press outside it, or with the round button at the top right, which says **Close** to a screen reader. If two are open, Escape closes only the one on top. It takes the keyboard's focus when it opens, keeps Tab inside, and gives the focus back when it closes. A few questions that must be answered have no round button.

### Order on the screen

What stands in front of what is settled once, from the back to the front: the page, a page's own fixed headings, the strip at the top with the bar and the floating notices, then sheets and dialogs. That is why a page's own heading can never be drawn across the notifications.

### Every page

- Every page starts at the same left edge. Only pages outside the frame, such as joining and the public pages, stand in the middle.
- A label and its value go on one line, the label on the left.
- A section is a proper heading, not small grey words.
- What opens and shuts wears a small arrow that turns.
- Money is written with its thousands: `£1,250.00`.
- Pictures are line drawings from one file of icons. No emoji, and no typed symbols such as a tick.

### Words

- Say what happened, not what failed: "Nobody has been checked in yet", not "No data".
- Name the thing to do: "2 still to answer", not "Incomplete".
- An empty page says why it is empty and what fills it.
- An error is in plain words. An Admin is also shown the exact message, because they are the one who can act on it.
- A role is always called what the app calls it. The names are kept in one file and read from there.

## Adding a screen

1. Open with `PageHeader`: a title, one line, and at most one action.
2. Put the content in `Tile`s, and lists in `Row`s inside a tile.
3. Use a `Pill` for a status, a `Statistic` for a figure, a `StackedBar` for progress.
4. Look at it at 320, 390, 768 and 1280 pixels wide, in light and dark, with real content: a double-barrelled name, a long email, a team with a long name.
5. Give it a step in the tour. A check fails until it has one.

If one of the shared pieces changed, it is looked at in every look as well.

## What is checked

| Check | What it holds |
|---|---|
| `looks.test.ts` | Reads the stylesheets and works out every pairing of words and ground, in every look, colour, theme and season. Each has to reach a contrast of 4.5 to 1. It also holds that the looks never change green, orange or red |
| `indexHtml.test.ts` | The first page fetches nothing from anybody else, starts with zoom off, and shows something while the app loads |
| `stickyHead.test.tsx` | Every table keeps its headings in sight |
| `contentPolicy.test.ts` | Scripts come from the app's own site only |
| `touchFloor.test.ts` | No small round control is stretched into an oval on a touch screen |
| `roleNames.test.ts` | The names of the roles are the same everywhere |

There is also a script that opens every page in a real browser at a chosen width and look, and fails on cut-off words, things on top of one another and anything off the side of the screen. It is described on [Testing](/build/testing#the-sweep).

## In the code

- `DESIGN.md`: the full rules, written for developers
- `frontend/src/index.css`: every token, light and dark, movement, glass
- `frontend/src/looks.css`: colours, seasons and looks
- `frontend/src/components/Surface.tsx`: the shared pieces
- `frontend/src/components/icons.tsx`: every picture
- `frontend/src/components/SeasonLayer.tsx`
- `frontend/src/components/LookChoice.tsx`
- `frontend/src/components/SettingRows.tsx`: the switches
- `frontend/src/components/Select.tsx`
- `frontend/src/components/Timeline.tsx`
- `frontend/src/components/AvailabilityBar.tsx`, `frontend/src/components/LinkedText.tsx`, `frontend/src/components/Confetti.tsx` and `frontend/src/components/FloatingCelebration.tsx`
- `frontend/src/components/Collapsible.tsx`, `frontend/src/components/DateRangePicker.tsx`, `frontend/src/components/FileButton.tsx` and `frontend/src/components/GrowingField.tsx`
- `frontend/src/components/AppShell.tsx`: the frame round every page
- `frontend/src/lib/looks.ts` and `frontend/src/lib/useLooks.ts`
- `frontend/src/lib/theme.ts` and `frontend/src/lib/useTheme.ts`
- `frontend/src/lib/pageZoom.ts`
- `frontend/src/lib/teamColors.ts`, `frontend/src/lib/teamGradient.ts` and `frontend/src/lib/teamStyle.ts`
- `frontend/src/lib/stickyHead.ts`
- `frontend/src/lib/roleNames.ts`
