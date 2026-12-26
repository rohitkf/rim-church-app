# RIM design system

The rules the app is built from. Read this before adding a screen; if you
find yourself writing a colour, a radius or a shadow by hand, the answer is
almost certainly already here under a name.

Everything lives in `frontend/src/index.css` (tokens) and
`frontend/src/components/Surface.tsx` (primitives). Pages compose the
primitives and choose nothing for themselves — which is what stops the
tenth screen from being the one that quietly invents a sixth grey.

The rules below follow Apple's Human Interface Guidelines where a web app
can: the type scale is Apple's text styles, the colours clear Apple's
contrast floors, the controls are the system's (segmented control, switch,
sheet, alert), the motion answers on press and settles fast, and a device
set to less transparency, more contrast or less motion is obeyed. Where
the app keeps something of its own — the hairline instead of a shadow,
the dock instead of a tab bar — §10 says why.

---

## 1. The idea in one paragraph

A true-black ground. Content in **tiles** a step above it, each wearing a
hairline of light along its inside edge. One blue accent, spent only on
what is **live** or **actionable** — so it appears once or twice per screen
and never as decoration. One typeface, the device's own, throughout;
counts and times use figures of one width so a column of them lines up.
Depth comes from light, not shadow.

Dark is the reference. Light is the same structure with the ground
inverted; every component paints from tokens, so neither has to know which
one it is in. **The default follows the device** (`lib/theme.ts`); the
Appearance room lets somebody pin one, because a web app cannot be pinned
from the phone's own settings the way a native one can.

---

## 2. Ground and tiles

Four surface steps, and no more — past four the eye stops telling depth
from decoration.

| Token | Dark | What sits here |
|---|---|---|
| `background` | `#000000` | the page |
| `surface-lowest` | `#141418` | **a tile** — the default home for content |
| `raised` | `white / 4.5%` | a row or a nested card inside a tile |
| `raised-strong` | `white / 8%` | a quiet button, a bar's empty track |
| `inset` | `black / 30%` | a row sunk into a tile (segmented controls) |

The hairline is not a border. Use the `hairline` utility
(`inset 0 0 0 1px`), never `border`: a tile's edge has to read as it
catching light, not as a line drawn around it.

```html
<!-- yes -->
<div class="rounded-[var(--radius-tile)] bg-surface-lowest hairline">
<!-- no -->
<div class="rounded-lg border border-gray-800 bg-neutral-900">
```

### The ambient wash

Each section lights the page a different colour, set by `--wash-hue` in
`AppShell`, so you know where you are before you read anything: Dashboard
and Planner blue, Checklists and Availability green, Teams and Volunteers
indigo, Inventory amber. It is light **behind** the tiles, never colour on
them. Adding a route means adding one line to `WASH`.

---

## 3. Colour

Blue is the only colour that means "act on this" or "this is live" (or
the colour somebody has chosen in its place: §11, same tokens).
Everything else carries a fixed meaning and nothing else.

| Token | Meaning |
|---|---|
| `accent-blue` `#0a84ff` | the live thing, a dot, a bar, a focus ring — never under text |
| `accent-green` `#30d158` | done, signed off, available, in service |
| `accent-orange` `#ff9f0a` | waiting on someone, needs attention |
| `accent-red` `#ff453a` | refused, missing, unanswered |
| `accent-indigo` `#5e5ce6` | the assistant, and the first checklist stage |

A blue that white sits on — a button, the current tab, the dock's own
page — is `primary`, `#0071e3` in both themes: 4.7:1 under white, where
`#0a84ff` is 3.64:1.

Each has a `-soft` variant for **text**: `#0a84ff` on `#141418` is legible
as a fill but not as a sentence, and `#34c759` on white is not legible at
all. So **an accent as a colour of text is always the `-soft` one**
(`text-accent-green-soft`, never `text-accent-green`), and so are
`success`, `warning` and `error` when they are words rather than fills: on
light they are Apple's increased-contrast system colours (`#1b7a33`,
`#a24a00`, `#d70015`), on dark the bright ones already clear the bar.
Every pairing of ink and ground in the token file clears **4.5:1**, the
HIG's floor for text up to 17pt; `on-surface-variant` and `-faint` do so
on the container as well as the tile. Blue on light is `#0066cc`, the blue
of Apple's own web, which reads on white and carries white on itself.
Teal is Apple's (`#30b0c7` / `#40c8e0`). Tints are made with `color-mix`,
not opacity on the element, so nested content keeps its own contrast.

Somebody who has asked their device for more contrast gets darker ink and
firmer edges from the same tokens (`prefers-contrast: more` in
`index.css`); nothing has to be done per component.

### The verification chain

The three-stage chain has its own tokens and its order never changes:

`status-pending` → `status-member` (indigo) → `status-head` (blue) →
`status-coordinator` (green)

These map 1:1 onto the `checklist_item_status` enum. If the enum ever
gains a stage, add a token — don't reuse an accent.

---

## 4. Form

### Radii step down as things nest

| Token | px | Used for |
|---|---|---|
| `--radius-tile` | 32 | a tile on the canvas |
| `--radius-card` | 28 | a card, a modal |
| `--radius-panel` | 24 | a panel nested in a tile |
| `--radius-row` | 20 | a row in a list |
| `--radius-chip` | 16 | an input, a small chip |
| `--radius-button` | 999 | **every** button (`rounded-button`) |
| `--radius-pill` | 999 | a badge (`rounded-pill`) |
| `--radius-segment`, `-on` | 9, 7 | a segmented control, and the segment chosen |

A nested thing is never rounder than its parent.

### Shadow

Two tokens: `--shadow-ambient` and `--shadow-lifted`. On dark they are
near-black and do almost nothing — the hairline carries the edge. Only
things that genuinely float (the dock, a modal, the sign-in card) get
`lifted`. Tiles that just sit there get neither.

### Motion

One easing curve for the whole app: `--ease-glide`, the curve a phone's
own sheets move on. Nothing in the interface uses `linear` or
`ease-in-out`; only ambient loops (the live dot, the galaxy) do.

- **A press answers at once.** Anything wearing `tap` dims the instant it
  is touched and eases back over 180ms; an `ActionButton` sinks to 0.97
  in 80ms. The transition is for the way out, never a wait on the way in.
- **Colour settles in 200ms, movement in 300.** `transition-colors
  duration-200`; `transition-transform duration-300`. Nothing takes half a
  second any more.
- **Overlays arrive.** `Overlay` fades its scrim in 200ms, grows a dialog
  into place from 0.96 in 260ms, and raises a sheet from the bottom edge in
  420ms (on a wide screen, where the sheet is centred, it grows like a
  dialog). A component inside one needs no entrance of its own.
- **Nothing loops to be noticed.** No glow, no glisten, no sheen on a
  control or a card. Two things are allowed to keep moving: the galaxy
  behind today's event, which is a sky, and the season behind the page
  (§11), which anybody can turn off.
- **Nothing springs.** The dock's highlight slides to the page you chose
  on the same curve as everything else, stretching a little while it is
  in flight; it does not overshoot and settle back, and it throws no
  coloured shadow. A bar that fills (a checklist, a poll, a stacked bar)
  does so in 300ms like any other movement.
- **Hover changes an edge or a surface, never a size.** A press sinks;
  a hover does not grow.

`prefers-reduced-motion` is honoured globally in `index.css` — everything
is simply there — and nothing in the app is told only by its motion.

---

## 5. Type

**The device's own face, and only that** — SF on an iPhone or a Mac,
Roboto on Android, Segoe on Windows (`--font-sans`) — for everything:
titles, sentences, labels, tags, counts. There is no webfont: `index.html`
loads nothing from anyone before the app can start, and
`lib/indexHtml.test.ts` keeps it that way.

**Figures of one width, not a second face** (the design pass, 12 December
2026). Labels, tags, dates and counts were set in the platform's
monospace; through sentences it read as a terminal rather than as the
phone's own type. `font-mono` is now the same face as everything else
with `tabular-nums`, so a time, a count or a countdown still lines up and
does not twitch as it changes. Use `font-mono` (or `tabular`) on any
number that changes or sits in a column; never as a costume for a label.
`--font-code` is the real monospace, kept for a code somebody has to copy
character by character.

The scale is Apple's text styles at their default size, written in rem so
a reader who has made their text bigger gets the whole scale bigger
(that is what Dynamic Type is). Letter-spacing is zero on the sans — the
system font tracks itself by size, and a value on top of that doubles it.

| Class | Apple style | Size | Used for |
|---|---|---|---|
| `text-display` | — | 76/76 semibold | the countdown, once per screen |
| `text-headline-xl` | Large Title | 34/41 bold | the page title, at every width |
| `text-numeral` | — | 44/48 semibold | a tile's headline figure |
| `text-headline-lg` | Title 1 | 28/34 bold | a hero tile's subject |
| `text-headline-md` | Title 2 | 22/28 bold | a section heading |
| `text-headline-sm` | Title 3 | 20/25 semibold | a dialog's title |
| `text-body-lg` | Body | 17/23 | a page's opening sentence, a row's title |
| `text-body-md` | Callout | 16/21 | an input |
| `text-body-sm` | Subheadline | 15/20 | the app's ordinary text |
| `text-label-md` | — | 14/19 medium | buttons, links |
| `text-label-sm` | Caption 1 | 12/16 medium | counts, timestamps (with even figures) |
| `text-eyebrow` | Caption 1 | 12/16 medium, `.01em`, sentence case | a field's or a group's label |

**Nothing is set under 11px** — the HIG's floor; a keycap sits on it, and a `Pill` and a label are a step above at 12.
Buttons are semibold, as the platform's are. Use `tabular` on any number
that changes, or the layout twitches as it updates.

Three rules that hold for every paragraph, set once in `index.css` so no
page has to remember them:

- **A paragraph stops at about 75 letters** (`60ch`). A Settings card on a desk is
  150 across, and the eye loses its line coming back. `max-w-*` on the
  element still wins; a centred or right-set paragraph is left alone.
- **`text-wrap: pretty`** on paragraphs and list items, so a sentence never ends on one word alone.
- **A link inside a sentence is underlined**, quietly, full strength on
  hover — its colour alone is not enough to find it (WCAG 1.4.1). A link
  styled as a button or a pill brings its own shape and is left out.

And **pinch-to-zoom is each person's choice.** It is off by default, so
the app holds still the way an app does, and a switch in the account
menu (and in Settings › Appearance) turns it on for that browser
(`lib/pageZoom`): someone who cannot read 15px can make it larger. The
stage plan, the family graph and the map keep their own pinch either way.

---

## 6. The primitives

Import from `components/Surface.tsx`. If a screen needs something that
isn't here, add it here rather than inline — that is the whole mechanism.

| Primitive | What it is |
|---|---|
| `Tile` | content on the canvas. `tone`: `plain` \| `accent` \| `success` \| `warning` \| `danger` |
| `Panel` | a Tile with a title: an `IconBadge` in the panel's tone and the title at 17px semibold (`title`, `icon`, `live`, `aside`). The same shape as the Dashboard's own cards |
| `PageHeader` | every page's opening: the title, one line, one action. Above the title only a way `back` or a `status`; a fact about what is shown (`context`: the day, whose answers) goes under it. **Never a label naming the section** |
| `Eyebrow` | the small label of a group or a number, in sentence case. Not a card's title (that is `Panel`'s), and not the line above a page title |
| `Row` | a line inside a tile. `variant`: `raised` \| `inset` \| `dashed` \| `bare` |
| `Pill` | a status or a tag, 12px medium, in the words' own case, `dot` optional |
| `ActionButton` | every button. `tone`: `primary` \| `quiet` \| `success` \| `danger` \| `ghost` |
| `SegmentedControl` | a choice between two and five answers, one at a time. `kind`: `radio` \| `tab` \| `pressed` (what it means to a screen reader; the look is the same). `segmentTrackClasses` / `segmentClasses` for one whose segments are links |
| `Switch` (`SettingRows`) | on or off: the system's 51×31 switch, green when on, a real checkbox underneath |
| `SwitchLine` (`SettingRows`) | a switch in a form, with its words beside it. `Switch` alone draws none: its `label` is only spoken |
| `Statistic` | a headline figure with its unit |
| `StackedBar` | parts of a whole, in the order they happen |
| `LiveDot` | the pulsing green dot: this is happening now |
| `Named` | words with a person's name in them, and after each name whether they are online: a small still green dot, or a grey ring. Every name drawn on a page goes through it; `OnlineSign` with `word` says it as well, on the person's own page |
| `Field` / `inputClasses` | a labelled control. `required` draws the red `*` after its label, for a box the form will not go without |
| `RequiredKey` | one line saying what the `*` means, at the top of a long form or a stranger's |
| `Overlay` | anything covering the page: a sheet, a confirmation, a picker. `align`: `center` \| `sheet` |
| `SectionTile` | one titled block of a settings room: a heading, one line, the controls |
| `IconBadge` | a glyph on a small tinted square, for a list of places. `tone` keeps its usual meaning — `red` destroys |
| `TeamMark` | the mark beside a team's name — a dot, or a gradient spine |
| `TeamAvatar` | a team's initials on its own colour |
| `TeamChip` | a team's name as a tag |
| `TimelineRow` / `TimelineCard` | a running order as a vertical clock (`components/Timeline.tsx`) |
| `AssigneePill` | the person something belongs to, with their initials |

Two rules about buttons: **every button is a pill**, and **one primary per
screen**. If two things look equally important, one of them isn't.

### Three recurring shapes

Some patterns turn up on more than one screen, and when they do they look
the same on each:

- **A pairing** — a role and the person holding it, a label and its value —
  goes on **one line**, label left in `on-surface-variant`, value right in
  `on-surface`. Never two columns the reader has to join up themselves.
- **A sequence in time** is a `TimelineRow`: times locked to the rail,
  cards hanging off it. The gap between two dots is the shape of the thing.
  When the sequence is *happening*, the rail is also a clock: pass each row
  its `fill` (0–1) and the part that has already happened turns green, the
  session on now pulses, and the rest stays quiet. Each row fills its own
  segment, so nothing is ever measured and a phone draws what a monitor
  draws. When it slips, `over` writes the overrun in `error` under the time
  it broke — the one place a time is allowed to be red.
- **A choice between a few answers** is a `SegmentedControl` — the
  system's: a grey track, the chosen segment standing up out of it as a
  raised plate with a semibold label, every segment the same width, 32px
  tall — not a row of separate buttons. Labels are nouns. A row of
  **tabs** (`kind="tab"`) is the one exception to
  the grey plate: the tab you are on is filled with the blue the dock uses
  for the current page, white semibold on it, so where you are reads from
  across the room. An answer inside a form keeps the plate. An answer that carries a meaning of its own (Yes, No) says it
  with `tone`, and only then: a small dot of the colour before the label,
  and the label itself in the `-soft` colour on light. On dark's grey
  plate no colour of text clears 4.5:1, so there the label stays white
  and the dot says it alone. The Availability Yes/Maybe/No is the
  one that stands taller (44px), because it is tapped standing up.
- **On or off** is the `Switch`, and a switch lives in a row with its
  label, never on its own.
- **Rare, weighty actions wait behind one menu.** A card shows the two or
  three things people do every week; making somebody an Admin, a Pastor
  or Overwatch, transferring ownership, blocking and removing sit behind
  one ⋮ `ActionMenu` per card (Volunteers, 12 December 2026), each still
  asking before it does anything. Seven buttons on every card made every
  card look the same and the dangerous ones easy to hit.
- **Who may do what is one table**: the actions down the side, the roles
  named once across the top, a picker in each cell, and a legend saying
  once what All, Team, Own and No mean (Access & Privileges › By page). Not
  a row of role chips under every action, which made a reader find the
  same role eight times to compare one rule.
- **Every page starts at the same left edge.** A page may keep its
  column narrow for reading (`max-w-3xl`), but it is never centred in a
  wide window: centred and left-aligned pages side by side made the title
  jump sideways from page to page on a desktop. Only pages outside the
  app's frame (joining, the public pages) stand in the middle.
- **The way back is one link**: `BackLink` (Surface.tsx), a chevron and
  the page's name, quiet grey, above the title. Not a blue "← Back to
  services" on one page and a typed "‹ People" on the next.
- **A row of three or four actions on a phone fills its rows**: each
  button grows to share the row, so the edge is even and a long label
  takes a row of its own rather than wrapping inside half of one.
- **What opens and shuts wears the app's chevron** (›, turned down when
  open). A bare `<summary>` is given it by `index.css`; the browser's ▼
  appears nowhere.
- **Money is written with its thousands**: `pounds()` gives "£1,360.50".
- **A section of a page is a heading of the page** — `text-headline-md`,
  the same for "Upcoming services" as for "Finished services" — never a
  small grey label that reads as a caption of the card above it.
- **Every button and link can be hit with a thumb.** On a touch screen
  each one carries an invisible square of at least 44 by 44, centred on
  it (`index.css`, under "hit area"), so an "Edit" in a row or a 32px pill
  is a 44pt target without anything moving. Nothing to add per component;
  `tap` is still how a control is made to *look* 44 tall where it should.
  Links inside a paragraph are left out, so the words beside them stay
  words. White on the blue (`primary`, #0071e3 in both themes) is 4.7:1,
  so a blue button passes at any weight; the brighter #0a84ff stays as
  `accent-blue` for dots, bars and rings and never carries text. White
  never goes on green (2:1); green carries `accent-green-ink`.

Two rules about overlays. Everything that covers the page goes through
`Overlay`, which portals to `document.body` — a `fixed` child is measured
against the nearest ancestor carrying a transform, and an interactive Tile
lifts 2px on hover, which is enough to trap a dialog inside the card that
opened it. And **the OS's own dialogs are not part of this system**: a
native colour or date picker arrives with its own chrome, its own palette
and its own idea of what is legible. Where one is needed, build the choice
from `TEAM_COLORS`-style curated options instead — see
`components/TeamColorSheet.tsx`, which offers twelve named colours, each
one legible as a tint, as text and as a dot. The Dashboard's "Your
sessions" card is the other place a colour is chosen: the church picks
the tint behind it from six of the app's own accents (`SESSIONS_COLOURS`,
drawn as `Swatches` in Settings), at the Owner's word. It is a tint
behind the card and its service headings only; text on it stays ink, and
red, which means refused or missing, is not on the list.

And one rule about states: **the thing that needs a person is the thing
that gets the colour.** A session with nobody on it, a team that hasn't
answered, an item in repair — these wear the amber tone; everything
settled stays quiet.

### Team identity: two ways of drawing one colour

A team has exactly one colour, chosen once in the picker. **How much of a
row that colour is allowed to use is a viewer preference**, not a
per-screen decision. It has two controls, the same pair the theme has: a
one-tap toggle in the top bar (`TeamStyleToggle`, beside `ThemeToggle`) and
the full choice in the account menu. Stored per browser, read through
`useTeamStyle`:

- **Gradient** (the default) — the dot becomes a **spine** (a vertical bar, full colour
  at the top, fading down) and the row itself takes a **wash** of the team
  colour, strong at the leading edge and gone by the far end. A team is
  then identifiable from the shape of the row rather than from a circle you
  have to look for.
- **Dot** — a 10px circle beside the name. The quietest possible mark; the
  row stays neutral and only what needs a person is coloured.

Every recipe lives in `lib/teamGradient.ts` and derives from the one chosen
colour, so nothing new has to be picked when a team is created. Five rules
hold it together:

1. **Alpha is written as `rgb(r g b / a)`, not built with `color-mix`.** A
   gradient stop has to be a colour every CSS engine that touches these
   styles can parse, and the hex is already normalised.
2. **A wash is a `backgroundImage`, never a `background`.** It layers over
   whatever surface the caller already has, so a washed row keeps its own
   tile colour and fades to exactly that — in either theme, with no token
   to keep in sync.
3. **`teamWash` returns `undefined` in dot mode**, so a caller can spread
   it unconditionally and keep its classes.
4. **The wash never costs the row its words.** Faint text has to keep
   4.5:1 on the strongest part of the wash, so `teamWash` works out each
   colour's strength for each theme — a yellow that is fine on white is
   cut on black, an indigo the other way round — and carries both as
   custom properties; `index.css` ("Team washes") picks the pair for the
   theme. Ink on a team colour (`inkOn`) is whichever of white or near-black
   reads better by WCAG's own sum, so a bright red or purple gets dark ink.
5. **Attention still outranks identity.** A team that owes answers keeps
   its amber row; an empty rota keeps its dashed outline. The wash is who,
   not what needs doing — and where the two would compete, what needs doing
   wins.

Never read `dept.color` in a page. Use the primitives, or the app ends up
half dots and half gradients.

---

## 7. Navigation

A floating dock, not a sidebar (`components/DockNav.tsx`). It costs no
horizontal space, it sits where a thumb already is, and **only the
destination you are on wears a label** — which is what lets the others be
icons without the row becoming a puzzle. The row never wraps: a dock that
changes height moves the content underneath it.

**The bar carries what the screen has room for, and More carries the
rest.** Three on a phone; past that, as many as fit beside the current
page's name, the More button and the assistant (`dockSlots` in
`lib/dockWindow.ts`, worked out from the window's width, not from a
breakpoint class). An Owner has two dozen destinations, and a fixed 44px
each ran off the right of a tablet and a laptop. The arithmetic uses the
real widths of the things on the bar; change one of them (the assistant's
button, a slot, the gap) and change it there too, or the current page's
name is the thing that gets cut.

Adding a destination is one entry in `navItems` in `AppShell.tsx`, plus its
wash colour.

**The top strip earns its background.** At the top of a page it sits on the
ground and needs nothing; once content is passing underneath it, the two
collide unless the strip stands on something. So on scroll it becomes
`glass` — translucent, the page blurred through it — with a soft edge
below where content fades out under it (`scroll-edge`), not a line; and it
gives both back at the top (`useScrolled`). The dock and an overlay's
close button are glass too. **Only chrome that floats over content is
ever glass; content never is.** Somebody who has asked their device for
less transparency gets the same chrome solid — `prefers-reduced-
transparency` in `index.css`, nothing per component, and that covers a
`backdrop-blur` utility as much as `glass`. And a `backdrop-
filter` makes an element the containing block for any `fixed` descendant,
which is why nothing inside a tile blurs its backdrop.

---

## 8. Writing

The interface talks like a person who knows the job.

- Say what happened, not what failed: *"Nobody has been checked in yet"*,
  not *"No data"*.
- Name the thing to do: *"2 still to answer"*, not *"Incomplete"*.
- Empty states say why it is empty and what fills it.
- Errors are role-aware — see `lib/humanError.ts`. Volunteers get plain
  words; Admins get those **plus** the raw message, because they are the
  ones who have to fix it.

---

## 9. Adding a screen

1. `PageHeader` with a title, one line of orientation, and at most one
   action. No label over the title: the title is the name.
2. Content in `Tile`s. On a wide layout use the 12-column grid and the
   design's 7/5 rhythm — alternating the wide tile keeps a long page from
   reading as two stacked columns.
3. Lists are `Row`s inside a Tile, not their own cards.
4. Statuses are `Pill`s. Numbers are `Statistic`s. Progress is a
   `StackedBar` or a ring.
5. Add the route's wash colour to `WASH` in `AppShell.tsx`.
6. Check it at 360px and 393px wide, and at a tablet's 768px, with real
   content: a double-barrelled name, a long email, a team called
   "Hospitality & Welcome Team". Most of what looks wrong on a phone only
   shows with those. A name wraps (`break-words`); it is not cut with an
   ellipsis. A row whose parts are "left to wrap" lines up differently
   card by card as the names change length: stack it on a phone
   (`flex-col`, then `sm:flex-row`) so every card has the same shape. The
   dock overlays the page, so the last element needs room beneath it —
   `main` already reserves it.

### Checklist before you ship a screen

- [ ] No hand-written hex, radius or shadow
- [ ] No `border` where `hairline` belongs
- [ ] Exactly one primary button; buttons are semibold and press at once
- [ ] Every changing number or column of figures `font-mono`/`tabular` (even figures); no label set in it for looks
- [ ] Nothing under 11px; an accent as text is the `-soft` one
- [ ] A few answers are a `SegmentedControl`; on/off is a `Switch`
- [ ] Readable at 360px, and in light as well as dark
- [ ] Nothing conveyed by colour alone — a pill carries a word too
- [ ] Every icon is a line icon from `components/icons.tsx` — no emoji, and
      no typed symbol (✓ ✕ ✉ ↺) standing in for one
- [ ] Destinations and rooms are named in Title Case; a button says what it
      does in a sentence

---

## 10. Provenance, and what is deliberately ours

This system is the implementation of the Claude Design handoff
(`RIM Dashboard.dc.html`, screens 1a–4d), brought to Apple's Human
Interface Guidelines. Where the prototype used inline styles, the values
live here as tokens; where it drew a screen, the app composes the same
shapes from primitives. The prototype is the reference for *look*; the
HIG for the rules of type, colour, controls and motion; this file for how
the two meet.

The things kept on purpose, or changed on purpose, where the HIG would not insist:

- **Figures of one width, in the one face.** Until 12 December 2026 the
  app's labels, pills, times and counts were mono — its typographic
  signature. Set through whole sentences, dates and tags it read as
  machine-made, so it went: everything is the device's own face, and what
  mono was for (a column of times that lines up, a countdown that does not
  twitch) is kept by tabular figures.
- **Sentence case, everywhere** (the Owner, November 2026). Labels and
  pills were set in capitals with wide tracking, and every page opened
  with a small capital label over its title ("CHURCH LIFE" over
  "Reception"). Both are what a generated screen does without being
  asked, and neither said anything the words did not: a label reads in
  its own case, and a page's title is its name. The only capitals left
  are data — a ticket's code, a postcode, somebody's initials — and the
  labels on the stage plan, which is a drawing.
- **The dock instead of a tab bar.** A floating pill that labels only the
  current destination, with a sliding window of three on a phone. A tab
  bar labels every tab and shows at most five; the app has seventeen
  destinations and a thumb, and the dock is the honest answer to that.
- **Buttons in sentence case.** Destinations and rooms are Title Case, as
  Apple's are; a button says what it does the way a person would ("Change
  answer", "Keep “Yes”"), and the whole app does it the same way, which is
  the rule that matters.

---

## 11. Looks, colours and seasons

The Owner, 25 December 2026, asked for themes for the seasons, colours for
people to choose from, and three "best voted or used or award winning"
looks of which only the Owner chooses. A day later he asked for five more,
drawn after "the best designs used by Amazing companies", that "people can
choose from ... as well" (0419). Everything above describes the app
with none of them set. All three are attributes on `<html>`, stamped by
`lib/looks.ts` before the first paint and drawn by `src/looks.css`; no
component asks which is on.

| What | Attribute | Whose | Choices |
|---|---|---|---|
| Colour | `data-palette` | each person, this browser | Season (the season's own, the default), Look (the look's own), Blue, Frost, Violet, Rose, Ocean, Bronze, Graphite |
| Season | `data-season` | each person, this browser | Auto (the calendar's, the default), Spring, Summer, Autumn, Winter, Off |
| Look | `data-look` | each person, this browser; until they choose, the church's, which the Owner alone sets (0414, 0419) | Church's (the default), Classic, Glass, Expressive, Crisp, Focus, Hearth, Aurora, Paper, Studio |

- **A colour takes blue's place and no other's.** Green, amber, red and
  indigo keep their meanings, so no palette is green, amber or red.
- **The five later looks each have a colour of their own**, a palette with
  the look's name that Colour wears on Look. Choosing one of them for
  yourself puts Colour there; it can be changed straight after. Hearth's
  coral sits on the pink side, and a test holds it clear of the red of a
  refusal and the amber of a warning.
- **The season brings its colour** (the Owner, 26 December 2026: "the
  colors must change as per the season as well not just the animations"):
  frost in winter, rose in spring, ocean in summer, bronze in autumn, and
  blue with the season off. A colour somebody has picked stays all year.
- **A season is light and a few drifting shapes behind the page**
  (`SeasonLayer`), never colour on a tile and never over words. It holds
  still for somebody who has asked for less motion and is not printed.
- **Glass** is after Apple's Liquid Glass (four awards from the Art
  Directors Club in 2026). Only what floats blurs what is under it: a blur
  on every card costs a phone its smooth scroll.
- **Expressive** is after Google's Material 3 Expressive (46 studies, more
  than 18,000 people). Colour in every surface, no hairline, heavy titles,
  and a button that changes shape under the finger.
- **Crisp** is after shadcn/ui (the most used component library of its
  kind in State of React 2025). Neutral ground, one line, small corners.

- **Focus** is after Linear. Near-black panels, one hairline with a lit top
  edge, small corners, type a notch smaller and closer set, tiles with less
  room in them. The dock is a toolbar: where you are is a raised key. Its
  colour is a lavender blue.
- **Hearth** is after Airbnb. Cream and white, large soft corners, more room
  in a tile and a button, and a shadow in three layers in place of a line.
  Coral.
- **Aurora** is after Stripe. Navy ink, a mesh of light across the top of
  every page (`body::before`, drawn with a season or without), thin titles
  set close, blue in the shadow. Indigo.
- **Paper** is after Notion. One warm sheet, no shadow, pastel tags with
  square corners, a segmented control that is underlined rather than
  filled, long lines given room. Aubergine.
- **Studio** is after Spotify. Charcoal in layers with no lines, the
  heaviest titles, pills and circles, and a black dock in both themes.
  Fuchsia, because green already means done.

Nobody publishes a vote on interface styles; the first three are the best
evidence there was, one for each word the Owner used. The five are drawn
after the notes on each product in github.com/voltagent/awesome-design-md:
the ideas, in the device's own typeface, with nobody's font, logo or name
on a screen but in the line that says what a look is after.

**What a component must do so that every look can draw it:**

- Take an edge from `hairline` / `hairline-strong`, a corner from a radius
  token, a button from `buttonClasses`. A number written by hand is the
  same in all nine looks, which is wrong in eight.
- A page's frame that paints `bg-background` also wears `ground`, so the
  light behind it is seen.
- Every pairing of ink and ground clears 4.5:1 in every look, colour,
  theme and season: `lib/looks.test.ts` works them out from the
  stylesheets themselves. Change the colour, never the number.
- Sweep a changed primitive in each look (`LOOK=`, `PALETTE=`, `SEASON=`
  in `frontend/.claude/skills/verify`).
