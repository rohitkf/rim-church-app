---
title: Testing
description: Every check a change passes before it reaches anybody, what each one catches, and what no check can tell.
sidebar:
  order: 11
---

Nobody tries the whole app by hand after every change. It is too big. Instead the project carries thousands of small checks that a computer runs in minutes, and a change that fails one does not go out.

A **test** is a few lines that set something up, do something and say what should have happened. For example: a Team Member opens the rota, and there should be no button to change it.

## What stands between a change and the church

```mermaid
flowchart TD
  A["A change is made"] --> B["The four commands, on the developer's computer"]
  B --> C["The change is sent to GitHub"]
  C --> D["GitHub runs every check again, from nothing"]
  D --> E{"All green"}
  E -->|"No"| A
  E -->|"Yes, on a request to publish"| F["GitHub joins it to the published version"]
  F --> G["The website is built"]
  G --> H{"Did the build work"}
  H -->|"No"| I["The old version stays"]
  H -->|"Yes"| J["The new version is live"]
```

How a version is published, and what is done by hand, is on [Deploying](/build/deploying).

## The four commands

Run from `frontend/` before anything is sent. All four have to be clean.

| Command | What it does | What it catches |
|---|---|---|
| `npx tsc --noEmit -p tsconfig.app.json` | Reads the whole app and checks that everything fits | A misspelt field, a missing case, something no longer used |
| `npx tsc --noEmit -p tsconfig.node.json` | The same for the files that build the app | The same |
| `npx vitest run` | Runs every test | The app no longer doing what it should |
| `npm run build` | Checks the types once more, then builds the app as it will be published | Something that only goes wrong when it is put together |

There is also `npm run lint`. It reads the code for habits that lead to faults, such as asking React for something in the wrong place. It has a number of standing warnings that do not stop anything. An error does.

To run a single file of tests: `npx vitest run src/lib/toast.test.ts`. To run them again at each save: `npm run test:watch`.

A change to these pages has a command too, `npm run check` in `documentation/`. See [This documentation](#this-documentation).

## The tests of the app

There are more than 6,000 in about 560 files, each beside the file it tests. They run in a pretend browser, with no real screen and no real database. Whatever the database would have said is written in the test.

They are named for what a person would notice, not for how the code is arranged. They find things on the page the way a screen reader does: "the button called Save". So a test that passes also says that the button has a name.

There are four kinds.

| Kind | Example |
|---|---|
| Thinking | Does a deadline of Friday at six fall before a service on Sunday, on the weekend the clocks change |
| A piece | Does a red box list what is missing when the button is pressed too soon |
| A page | Does a Team Head see their own team's rota and not the button to delete the service |
| A rule about the project itself | Has every page got a step in the tour |

### The tests that hold the rules

The last kind matters most. Some mistakes break nothing at first. They show weeks later, on somebody else's phone. For those there is a test that reads the project's own files and compares two lists that must agree.

| What must hold | What would happen otherwise |
|---|---|
| The grid of rights in the app is the same as the one in the database, cell for cell | A switch that does something else, or nothing |
| The rule for who may open each page is the same in both | A page that opens and is empty |
| Every table that announces its changes is on the app's list, and the other way round | A screen that goes out of date in silence |
| The app never asks for a detail of a person that is closed, such as a phone number | The whole read is refused and the page fails |
| Every new record is of a kind that can be sent twice safely, or is on a list saying why not | Two of everything on a bad connection |
| Every page, Settings room and preview has a step in the tour, of 60 words or fewer | A tour that explains last month's app |
| Every note of what is new has a title of at most 12 words, a line of at most 20, and at most three points of 25 | A wall of words on opening the app |
| Roles are called by one name everywhere | "Department Head" on one page and "Team Head" on another |
| Every notification leads to a page that exists | A press that goes nowhere |
| Every colour in every look can be read on its background | Words that vanish in one theme |
| No small round control is stretched to the height of a finger | Circles that are ovals on every phone |
| Every table keeps its headings in sight | A long table whose columns nobody can name |
| The page allows only its own scripts | Somebody else's program running in the app |
| No secret key is written in a file the app is built from | A key that anybody can read |
| Every migration records itself, with a fingerprint of its own contents | Nobody knowing which changes a database has |
| The app asks for the newest migration there is | An app that runs ahead of its database |
| How long things are kept starts at the same number in the app and in the database | A setting that says one thing while another happens |
| The server functions name exact versions of what they use | A function that changes because it was published again |
| Old printed inventory labels still open the item | Stickers that stop working |

A migration is one numbered file that changes the database. See [Deploying](/build/deploying).

### Helpers

`src/test` holds a few small helpers so that tests read alike: choosing a date or a time, choosing from a dropdown, reading what a form says is missing, and standing in for the church's settings.

## What GitHub runs

GitHub is where the project is kept. It runs every check again on a clean computer of its own, so "it works on mine" is never the last word. This is called CI. It runs when something is sent to `develop` or `main`, and on every request to join one to the other. A newer change stops the run for the older one.

Most checks run every time. Four of them, `dependencies`, `functions`, `backend` and `docker`, look first at which files changed, and are left out when nothing of theirs did. A check that was left out counts as green. A change to the checks themselves runs all four.

| Check | When | What it does |
|---|---|---|
| `frontend` | Always | Installs everything afresh, reads the code for bad habits, checks the types, builds |
| `frontend tests` | Always | Every test, split over four computers |
| `documentation` | Always | Builds these pages as the website does, with [the checks below](#this-documentation) |
| `dependencies` | The list of outside packages changed | Stops on a known security problem marked high or worse |
| `functions` | The server functions changed | Checks that every one fits together |
| `migrations` | Always | Builds a whole database from nothing. See below |
| `database` | Only on a request to publish | Asks the live database which migration it has reached. If this version needs a newer one, it stops. If nothing answers, it warns and lets it through |
| `backend` | The assistant's server changed | Its tests |
| `docker` | The files for running it all in containers changed | Builds both containers, and checks that the file that starts them together can be read |

When all are green, a request to join `develop` to `main` is joined by itself, on these terms: it is open and not a draft, it comes from `develop` in this project, it has no conflict, nobody has asked for changes, it does not carry the label `do-not-merge`, and the version tested is still the newest. Exactly that version is joined. If other checks are still running it waits up to five minutes for them. One that has failed or not finished stops it.

### The database check

This is the slowest and one of the most useful.

```mermaid
flowchart TD
  A["An empty Postgres 17 database"] --> B["Stand-ins for the parts Supabase provides"]
  B --> C["Every migration, first to last"]
  C --> D["Every function written in plain SQL is made again"]
  D --> E["Every function is read for a change with no condition"]
  E --> F["Green"]
```

- **From first to last.** This shows that the files alone can build the database. If the live one were lost, its structure could be made again from them.
- **Made again.** The database checks some functions only on the day they are made. If something they lean on is removed later, they fail only when somebody uses them. Making each of them again finds that at once. Nothing of this is kept.
- **With no condition.** "Delete the rows where…" is safe. "Delete the rows" with no condition is refused by the live database when it comes from the app, and allowed everywhere else. So it is looked for by name.

Who may see what is tried separately, for each migration that decides rights: made-up people are each given one right, and every action is attempted as each of them.

### The assistant's server

It has its own tests, written in Python, for the conversation, its tools, the pause before anything is deleted, who may ask, and turning speech into words. None of them calls a real service. See [The assistant](/build/assistant).

### This documentation

The documentation has a check of its own. It runs on GitHub with every change, and again each time the website is built. It stops if

- a link leads to a page or a heading that is not there,
- a flowchart cannot be drawn,
- a page has no title or description,
- the app has an address, a Settings room, a right, a notification or a server function that no page names,
- a table, a column or a function of the database has no explanation, or a new migration adds a table that is not here yet,
- anything looks like an email address, a phone number or a key.

Because it is built together with the app, a version with a fault in the documentation is not published.

## The sweep

Tests in a pretend browser cannot see. They will not notice a word cut in half or a button that has slid off the screen. The sweep does. It is a program that opens the real app in a real browser and visits every page and every Settings room, one after another.

There is no real database behind it. It answers every question the app asks with made-up services, teams and people.

A page fails if it

- stops working, or writes an error,
- can be scrolled sideways,
- gets an answer it could not read,
- has words cut off, squeezed, or lying over other words,
- has a circle that is an oval, a switch whose knob is off its track, a picture that is missing, or anything past the edge of the screen,
- has something of its own lying over the open notifications.

It can be asked for more:

| Asked for | What it does |
|---|---|
| A size | Any width and height. The usual ones are 360 and 412, two phones, 768, a tablet, and 1280, a computer. Up to 1024 it behaves as a touch screen |
| Dark or light, a look, a colour, a season | Draws the app that way |
| A preview | Draws the app as a Team Head, a Pastor and so on would see it |
| A changed grid | Gives or takes a right first |
| Presses, typing, dragging | Opens a form and fills it in before looking, or moves a row in a list |
| A download | Presses a button that makes a file, and keeps the file to look at |
| The tour | Walks every step and checks its buttons can be reached |
| An empty church | Shows what each page says with nothing in it |
| No signal | Takes the connection away and then presses |
| An Android phone's letters | They are wider, so a label that fits elsewhere may not fit there |

It saves a picture of each page. It is run by hand before a change that touches how several pages look, and it is not one of GitHub's checks. A thing that is meant to look odd is marked in the code with the reason.

## Checks on a timer

These look at the live app and at what it is built from, not at a change.

| Check | Set for | What it asks |
|---|---|---|
| Uptime | Every 10 minutes on Sunday from 05:00 to 14:59 UTC, twice an hour otherwise | Is the website there, and does its database answer? Three tries, 20 seconds apart |
| Dependency audit | Monday, 04:24 UTC | Does anything the app is built from have a known security problem? |
| Database drift | Tuesday, 05:42 UTC | Does the live database have exactly the migrations in the files? |

When one finds something wrong it opens an issue on GitHub, assigned to whoever owns the project there, and GitHub sends the email. There is one issue for each problem. It is brought up to date rather than opened twice, and it closes itself when all is well. The last two conclude nothing if they could not ask. Each can also be started by hand on GitHub, under **Actions**, and that page shows when each last ran.

:::note
GitHub decides when a timer runs, and does not promise the minute, or that it runs at all. To know that a check is being made, look at when it last ran.
:::

A fourth helper, Dependabot, looks each Monday at six in the morning, UK time, for newer versions and proposes them. It watches four things: what the app is built from, what these pages are built from, what the assistant's server is built from, and the ready-made steps the checks use. Small steps come together in one proposal. A new version waits 7 days before it is proposed, and a big step in the first three 30, so that others meet its faults first. Every proposal goes to `develop` and through the same checks. None is joined by itself. See [Monitoring](/build/monitoring).

## What no check can tell

- **Whether something is a good idea.** They say that the app does what was meant.
- **Real phones.** The sweep uses one browser. Installing the app, notifications arriving, the camera and an iPhone's own habits are tried on a phone.
- **Emails as they arrive.** Tests read the words of an email. How a mail program draws it is seen by sending one.
- **The live database's own data.** The tests use made-up rows. Something odd in the real ones shows up in [App Health](/settings/app-health).
- **Tests that fail now and then.** A test that depends on the time of day or on a slow computer is itself a fault. The cure is to name the time in the test and to wait for what should happen, not to run it again.

## In the code

- `frontend/package.json`, `frontend/vite.config.ts` and `frontend/.oxlintrc.json`: the commands and how they are set
- `frontend/src/test`: the helpers
- `frontend/src/lib/permissionCatalog.test.ts`, `frontend/src/lib/pageAccess.test.ts`, `frontend/src/lib/pageCells.test.ts`
- `frontend/src/lib/liveTriggers.test.ts`, `frontend/src/lib/saveOnce.test.ts`, `frontend/src/lib/profileColumns.test.ts`
- `frontend/src/lib/tour.test.ts`, `frontend/src/lib/releases.test.ts`, `frontend/src/lib/roleNames.test.ts`
- `frontend/src/lib/looks.test.ts`, `frontend/src/lib/touchFloor.test.ts`, `frontend/src/lib/stickyHead.test.tsx`, `frontend/src/lib/contentPolicy.test.ts`
- `frontend/src/lib/migrationLedger.test.ts`, `frontend/src/lib/functionImports.test.ts`, `frontend/src/lib/retentionRules.test.ts`
- `frontend/src/lib/schemaNeeds.ts`: the migration this version needs
- `frontend/.claude/skills/verify`: the sweep, in `sweep.mjs`, and what it looks for, in `defects.mjs`
- `supabase/_local_test`: the stand-ins for the empty database
- `supabase/checks`: the two checks after the migrations
- `backend/tests`
- `documentation/scripts/check.mjs` and `documentation/scripts/database.mjs`
- `.github/workflows/ci.yml` and `.github/workflows/auto-merge.yml`
- `.github/workflows/uptime.yml`, `.github/workflows/dependency-audit.yml` and `.github/workflows/database-drift.yml`
- `.github/actions/tell-owner/action.yml` and `.github/dependabot.yml`
