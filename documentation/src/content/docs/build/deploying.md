---
title: Deploying
description: How a change travels from a developer to everybody's phone, the checks on the way, the order things go out in, and how to go back.
sidebar:
  order: 7
---

To **deploy** is to put a new version online for everybody. This page follows a change all the way: where it is written, what checks it, how it goes out, and what to do if it was a mistake.

## The three parts

The app has three parts, and each goes out in its own way.

| Part | What it is | How it goes out |
|---|---|---|
| The app | The pages, the [web functions](/build/web-functions) and this documentation | By itself, when a change reaches the branch `main` |
| The database | Tables, rules, functions, timed jobs | By hand, one numbered change at a time |
| The [server functions](/build/server-functions) | Notifications, emails, invitations | By hand, one at a time |

Only the first is automatic. A change that needs all three needs three steps, in the [right order](#the-order-of-a-release).

## The two branches

A **branch** is one line of the code's history. There are two.

| Branch | What it is | Who changes it |
|---|---|---|
| `develop` | Where all work is done. Vercel, the company that hosts the website, builds a private copy of it to look at | A developer, directly |
| `main` | What the church uses. Vercel builds it and puts it online | Nobody directly. It is protected, and moves only by a **pull request**: a request to bring the work on `develop` across |

```mermaid
flowchart TD
  A["Work is saved on develop"] --> B["Four checks on the developer's computer"]
  B --> C["Sent to GitHub"]
  C --> D["A pull request from develop to main"]
  D --> E["GitHub checks everything again"]
  E -- "Something fails" --> A
  E -- "All well" --> F["Merged into main by itself"]
  F --> G["Vercel builds the app and puts it online"]
  G --> H["Each phone hears that there is a new version"]
```

## Checks before anything is sent

A developer runs these from `frontend/`, and all four must be clean:

| Command | What it proves |
|---|---|
| `npx tsc --noEmit -p tsconfig.app.json` | The app's code fits together |
| `npx tsc --noEmit -p tsconfig.node.json` | So does the code that builds it |
| `npx vitest run` | Every test passes |
| `npm run build` | The finished files can be made |

[Testing](/build/testing) says what the tests hold.

## Checks on GitHub

GitHub runs small programs called **workflows** when something happens or at set times. They are in `.github/workflows`. There are five.

| Workflow | When it runs | What it does |
|---|---|---|
| `ci.yml` | Each time work is sent to `develop` or `main`, and for every pull request | [Checks the change](#ciyml-the-checks) |
| `auto-merge.yml` | When those checks have passed | [Merges the pull request](#auto-mergeyml-the-merge) |
| `uptime.yml` | Every 10 minutes on Sunday mornings, otherwise every half hour | Is the app up? |
| `database-drift.yml` | Tuesdays at 05:42 UTC | Does the database match the code? |
| `dependency-audit.yml` | Mondays at 04:24 UTC | Is a known weakness in one of the packages? |

The last three watch the app after it is online, and are described in [Monitoring](/build/monitoring).

### ci.yml, the checks

It can only read the code. It holds no secret and changes nothing. If newer work arrives, a run that is still going for the old work is stopped.

| Job | What it does | When |
|---|---|---|
| `changes` | Sees which parts were touched | Always |
| `frontend` | Installs the packages exactly as listed, looks for common mistakes (this is called linting), and builds the app | Always |
| `frontend tests (1/4)` to `(4/4)` | Every test, shared between four computers so it is quicker | Always |
| `documentation` | Builds this documentation, which also checks its links and flowcharts. It fails too if a page, a Settings room, a right, a notification, a server function or a table of the app is not written about | Always |
| `dependencies` | Asks whether one of the app's own packages has a known weakness marked high or worse | When the packages change |
| `functions` | Checks the server functions as Deno, the program that runs them, reads them | When a server function changes |
| `database` | Asks the live app which change the database has reached, and compares it with what this version needs | A pull request into `main` |
| `backend` | The tests of [the assistant](/build/assistant) | When the assistant changes |
| `migrations` | Builds an empty database with every numbered change in order, then runs the two checks below | Always |
| `docker` | Builds the two Docker images | When their files or the packages change |

A change to `ci.yml` itself runs everything. A job that was not needed counts as passed.

After building the empty database, `migrations` runs two checks:

- every database function still fits the tables it uses,
- no function deletes or changes rows without saying which.

The `database` job is the one that stops the app from getting ahead of the database. It holds the release only when the database clearly answers with a lower number. If it cannot be asked, the job warns and lets the release go, so that a repair is never held up by the fault it is for.

### auto-merge.yml, the merge

When the checks have finished, this merges the pull request by itself. Every one of these must be true:

- it is open and not a draft,
- it comes from `develop`, in this repository, and goes to `main`,
- it does not carry the label `do-not-merge`,
- there is no conflict,
- nothing newer has been added since the checks ran,
- every check has finished and none has failed. It asks every 20 seconds for up to about 5 minutes,
- nobody who looked at it has asked for changes.

If one is not true it says which, and leaves the pull request alone. To hold a release back, put the label `do-not-merge` on the pull request.

GitHub does not let one workflow's merge start another workflow. So the checks do not run again on `main` after it. A release that adds or changes a timed workflow gets the label, and a person merges it.

### Updates to packages

The app is built from packages made by other people. **Dependabot**, a part of GitHub, looks for newer versions every Monday at 06:00 London time and opens pull requests into `develop`.

| Kind | Open at once, at most |
|---|---|
| The app's packages | 5 |
| The assistant's packages | 3 |
| This documentation's packages | 3 |
| The pieces the workflows use | 3 |

Small updates are put together in one, and so are all those for the workflows. A new version must be 7 days old before it is offered, or 30 for a large step, so that a bad one has usually been found by then. For the workflows it is 7 days in every case. None is merged by itself: a developer reads and tries each.

## Changes to the database

A numbered change is called a **migration**. Each is one file in `supabase/migrations`, and the files run in the order of their numbers.

| Rule | Why |
|---|---|
| A file is never edited after it has gone out | The live database has run it already, and would never run it again. A repair is a new file |
| The last line writes the number, the name and a fingerprint into the database's own list | So anybody can ask how far a database has got, and whether a file has changed since |
| It must also work on an empty database | GitHub builds one from nothing each time |

The fingerprint is worked out from everything above the last line, by `scripts/migration-ledger.mjs`.

### Three gates

```mermaid
flowchart TD
  A["A new migration"] --> B["Gate 1: every migration and both checks, on the developer's computer"]
  B --> C["Gate 2: a trial run on the live database that is undone at the end"]
  C --> D{"Did the trial work?"}
  D -- "No" --> A
  D -- "Yes" --> E["Gate 3: the real run"]
  E --> F["Look at the result, and ask for the version"]
```

1. **At home.** Postgres 17, the same kind of database as the live one, runs every migration from the first to the new one. Then the two checks above.
2. **A trial on the live database.** The change runs inside a **transaction**, a set of steps that count only if all of them finish. The trial makes itself fail at the very end, so the database puts everything back. Nobody sees anything.
3. **The real run.** After it, the developer asks the database about what was changed, and tells the part that answers the app to read the tables again.

### The version of the database

The database knows its own number: the highest migration with no gap below it. The function `schema_version` answers with it.

The app knows the number it needs. It is written in `frontend/src/lib/schemaNeeds.ts` as `SCHEMA_NEEDS`, and the developer raises it when the app begins to use something new.

| The database is | What it means |
|---|---|
| Ahead of the app | Ordinary. The database goes first, so this is how things stand between the two steps |
| The same | All is in place |
| Behind | The app would break. The `database` check stops the release. If it happens all the same, people see [The app is being updated](/screens/closed-blocked-updating#the-app-is-being-updated) and not a broken page. The app asks again every 15 seconds, and after 45 seconds offers a way to open it all the same |

[Settings › App Health](/settings/app-health) shows the database's number.

## The order of a release

```mermaid
flowchart TD
  A["1. The migration, through its three gates"] --> B["2. The server functions that changed, each with a short trial"]
  B --> C["3. The pull request is merged"]
  C --> D["4. Vercel builds and puts the app online"]
  D --> E["5. Check that it is live"]
```

**The database goes first** because an old app works with a newer database, and a new app does not work with an old one.

**One exception.** If a migration takes away something that the app online still uses, it must wait until the new app is out. The number of such a migration is written in `SCHEMA_WAITS`, beside `SCHEMA_NEEDS`, so that nothing complains while it is waiting. The release after that empties it again.

### Server functions

```bash
supabase functions deploy push-notify
```

`deno check` must pass first. After it is sent, a short trial shows that the function still refuses whoever it should. [Server functions](/build/server-functions#putting-one-online) lists the trials. None of them sends anything to anybody.

### Is it live?

Each build carries the first 12 letters of the version of the code it was made from. The same letters are in two places on the live address:

- in `/sw.js`, the small program that keeps the app on each phone,
- in `/api/health`, as `app.build`.

When they are the same as the newest version on `main`, the release is out.

People who have the app open are told that there is a new version. [Offline and install](/build/offline-and-install) says how a phone changes over.

## What Vercel does

| Step | What happens |
|---|---|
| A safety check | The second road to the database, `/sb`, must lead to the same database as the rest of the app. In a copy of the project that belongs to another church, a difference stops the build |
| The app | `npm run build` checks the types and makes the finished files |
| This documentation | `npm run documentation` checks its links and flowcharts and builds it into `/documentation` |
| Online | The new version takes over at the app's address |

These settings are read while it builds. Changing one does nothing until the next build.

| Setting | Needed | What it is |
|---|---|---|
| `VITE_SUPABASE_URL` | Yes | The database's address |
| `VITE_SUPABASE_ANON_KEY` | Yes | The public key |
| `VITE_VAPID_PUBLIC_KEY` | For phone notifications | The public half of the pair that signs messages to phones |
| `VITE_AI_ASSISTANT_ENABLED`, `VITE_API_BASE_URL` | No | [The assistant](/build/assistant) |

A build without the first two shows [Missing configuration](/screens/closed-blocked-updating#missing-configuration).

## Going back

There is no single button that takes back all three parts. What to do depends on what went wrong.

| What is wrong | What to do |
|---|---|
| The app | Undo the change on `develop` and release again in the ordinary way. For something urgent, Vercel can put an earlier build back online, which leaves `main` as it is. Then repair `develop`, or the fault returns with the next release |
| A server function | Send the earlier version of it again |
| The database | Write a new migration that puts things right. A migration that has run is never taken out |

- **An older app with a newer database is normal**, so going back one version of the app is usually safe. It is not if a later migration took away something the older app uses. Look at the migrations in between first.
- **Undoing a migration does not bring back what it deleted.** That is why each is tried first in a transaction that is undone.
- **While it is being put right,** whoever holds `settings.notices` can close the app for a while in [App notices](/settings/app-notices), with a few words that everybody sees.

## Hosting it another way

The repository can also build the app and the assistant as two Docker images. Docker is a way of packing a program so that it runs on any server. `docker compose up` starts the app on port 8080 and the assistant on port 8000. The database is still Supabase.

What is missing there is listed in [Web functions](/build/web-functions#when-the-app-is-hosted-another-way).

## Starting from nothing

`SETUP.md` in the repository goes through it step by step for another church. In short:

1. Make a Supabase project and run every migration in order.
2. Sign up in the app, then make that first account an Admin and the Owner with two lines in the database. There is no Owner until this is done.
3. Send out the server functions and give them their [secrets](/build/server-functions#secrets).
4. Put `push_notify_url` and `push_notify_key` in the database's safe store.
5. Tell the sign-in service the app's web address, so that links in emails work.
6. Point the `/sb` rule in `frontend/vercel.json` at the new database.
7. Set the settings above on Vercel, and deploy.

## When something goes wrong

| What you see | What it means | What to do |
|---|---|---|
| The `database` check is red | The migration has not been run on the live database | Run it, then run that job again |
| The checks are green and nothing merges | One of the points in the list above | Read what `auto-merge` says under **Actions** on GitHub |
| Merged, but the live version is the old one | The build on Vercel failed or is still going | Read its build log |
| People see **The app is being updated** for many minutes | The app is ahead of the database | Run the missing migrations |
| A change to a server function has no effect | It was merged and not sent out | Deploy it |
| A new setting has no effect | It is read while building | Build again |

## Where it lives in the code

- `.github/workflows/ci.yml`
- `.github/workflows/auto-merge.yml`
- `.github/workflows/uptime.yml`
- `.github/workflows/database-drift.yml`
- `.github/workflows/dependency-audit.yml`
- `.github/dependabot.yml`
- `scripts/migration-ledger.mjs`
- `supabase/migrations/`
- `supabase/checks/`
- `supabase/config.toml`
- `frontend/vercel.json`
- `frontend/scripts/check-vercel-rewrite.mjs`
- `frontend/src/lib/schemaNeeds.ts`
- `frontend/src/lib/databaseVersion.ts`
- `frontend/src/components/DatabaseGate.tsx`
- `frontend/build/swBuildId.ts`
- `docker-compose.yml`
- `AGENTS.md`
- `SETUP.md`
