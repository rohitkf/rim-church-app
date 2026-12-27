---
title: Architecture
description: All the parts the app is made of, where each one runs, and how they talk to each other.
sidebar:
  order: 1
---

The app has three main parts: a program that runs on people's phones, a website that hands that program out, and a database that holds everything and decides who may do what. A few smaller parts send emails and notifications.

There is no server of the church's own to look after. The website is kept by a company called Vercel, and the database by a company called Supabase.

## The whole picture

```mermaid
flowchart TD
  P["The app, on a phone or computer"]
  W["The website, at Vercel"]
  D["The database, at Supabase"]
  F["Server functions, at Supabase"]
  S["File stores, at Supabase"]
  L["The live connection, at Supabase"]
  E["Resend, which sends email"]
  N["Google, Apple and others, which wake phones"]
  W -->|"Hands out the app"| P
  P -->|"Reads and saves"| D
  P -->|"Uploads and opens files"| S
  P -->|"Asks for an invitation or a ticket email"| F
  D -->|"A table changed"| L
  L -->|"Read it again"| P
  D -->|"There is news to send"| F
  F --> E
  F --> N
  N -->|"Notification"| P
  E -->|"Delivered or bounced"| F
```

| Part | Where it runs | What it does | More |
|---|---|---|---|
| The app | In the person's own browser | Draws every page, and asks the database for what is on it | [The app people open](/build/frontend) |
| The service worker | In the same browser, behind the app | Keeps the app's files for when there is no signal, and shows notifications while the app is shut | [Offline and installing](/build/offline-and-install) |
| The website | Vercel | Hands out the app's files | [Deploying](/build/deploying) |
| Web functions | Vercel | Six small jobs that need a server: the app's name, its icon, the preview of a link, whether an email domain exists, whether all is well, and which changes the database has had | [Web functions](/build/web-functions) |
| The database | Supabase | Holds everything, decides who may see and do what, runs the timed jobs | [The database](/database/overview) |
| Sign-in | Supabase | Accounts, passwords, reset links | [Security](/build/security) |
| File stores | Supabase | Pictures, receipts, handbooks | [Files](/data/files) |
| The live connection | Supabase | Tells every open app that something changed | [Live updates](/database/live-updates) |
| Server functions | Supabase | Five programs that hold keys the phone must never have: emails, phone notifications, invitations, addresses | [Server functions](/build/server-functions) |
| The assistant's server | Nowhere yet | Built and tested, and not switched on. The app says it is coming | [The assistant](/build/assistant) |
| This documentation | Vercel, beside the app | Plain pages that open for the Owner alone. They are built and published with the app. Before the website hands one over it asks the database whether the reader is the Owner | |

## The idea behind it

**The app talks straight to the database.** Many systems put a program in the middle that checks every request. Here the database does that itself. Each table carries rules about who may read and change each row, and the database reads those rules on every single request, whoever sends it.

What follows from this:

- **The phone is never trusted.** If somebody changed the app on their own computer to show a hidden button, pressing it would still be refused.
- **There is one place for a rule.** Whether the request comes from a page, a search or a live update, the same rule answers.
- **The app may still be wrong about what to show.** It hides what somebody may not use, out of courtesy. That is a second copy of some rules, and tests hold the two together.

Anything that takes several steps, or that touches what a person may not touch directly, is a function in the database. The app calls it by name, for example "approve this claim", and the function checks the right, does every step, writes the history and queues the notifications. If one step fails, none of them happened.

## Opening a page

```mermaid
sequenceDiagram
  participant A as The app
  participant W as The website
  participant D as The database
  A->>W: The app's files
  W-->>A: Files, or the copy already on the phone
  A->>D: Who is signed in, and what are their roles
  D-->>A: The person's own row, roles and rights
  A->>D: The rota for this month
  D->>D: Goes through the rules, row by row
  D-->>A: Only the rows this person may see
  A->>A: Checks the shape and draws the page
```

The database never says "you may not see three of these". The rows are simply not in the answer.

## Saving something

Take a Team Head who moves their team's call time for Sunday.

```mermaid
sequenceDiagram
  participant H as Team Head's app
  participant D as Database
  participant O as Everybody else's app
  participant F as Server function
  participant P as Volunteer's phone
  H->>D: Our call time is now half past eight
  D->>D: Checks the right, saves, writes notifications
  D-->>H: Done
  D-->>O: The call times changed
  O->>D: The call times, please
  D-->>O: What each may see
  D->>F: These notifications are new
  F->>P: Wakes the phone
```

- The save and the notifications are one act. There is never a new call time that nobody was told about, or a notification about one that was not saved.
- Sending to phones comes after, and cannot undo the save.
- The message to other screens carries no content, only which table changed.

## Sending an email

There are three roads, and all of them end at Resend.

| Email | Who starts it |
|---|---|
| Confirming an address, resetting a password, an invitation | Supabase's sign-in service. The app or a server function asks it to |
| A ticket for an event | The app calls a server function after somebody registers |
| Claims, purchase requests, guest pastors | The database calls a server function when there is something to send |

A server function reads what the email needs from the database, writes it, and gives it to Resend. For tickets, Resend reports back whether the email arrived. That report is only believed if it carries Resend's own signature. Every email is on [Emails](/messages/emails).

## What happens by itself

34 jobs run inside the database on a clock. Some run every minute, such as the reminder to clock in. Some run once a night, such as clearing what is past its time. They need nobody to have the app open. See [Timed jobs](/database/timed-jobs).

## Other services the app asks

| Service | What for | What it is told |
|---|---|---|
| Resend | Sending email | The address and the email |
| Google, Apple, Mozilla or Microsoft, whichever made the browser | Waking a phone | The notification, locked so that only that phone can read it |
| OpenStreetMap | Maps, finding an address, and the street name of a clock-in | The address typed, or the position |
| postcodes.io | Finding the church by its postcode, on [Clock In](/screens/clock-in#where-the-church-is) | The postcode |
| Google Maps, or Apple Maps on an iPhone | Directions, opened when somebody presses for them | The address of the place |
| Open-Meteo | The weather on the Dashboard | A position rounded to about ten kilometres, a town and not an address |
| Have I Been Pwned | Whether a new password is already known from a leak | Five characters of a fingerprint of it, never the password |
| GitHub | Keeping the code, running the checks | The code. No church data |

If one of these does not answer, only that thing is missing. Nobody is stopped from signing up because the password list is down, and no clock-in is lost because the street name could not be found.

## When a part is down

| Not working | What people notice |
|---|---|
| The phone's signal | The app opens from the phone's own copy. Pages cannot load, and a save waits |
| The website | A phone that has the app still opens it, and it goes on talking to the database. New people cannot reach it |
| The database | The app opens and nothing loads. It says it cannot reach the server |
| The straight road to the database, on some networks | Signing in takes a few seconds longer. The app tries the road through the website by itself, and keeps to it in that browser if it works |
| The live connection | Everything still loads and saves. Other people's changes appear on coming back to the app |
| Resend | Emails do not go. The bell and the phone notifications still work |
| The phone makers' service | The bell in the app still has everything |
| GitHub | Nothing. Only publishing a new version has to wait |

Faults are collected in [App Health](/settings/app-health). What watches the app from outside is on [Monitoring](/build/monitoring).

## One church, one database

The app is made for one church. There is one database and no second copy to try things on: changes are tried on an empty database built for the purpose, and then made on the real one.

The website and the database are published separately. The website is published by itself when a change is approved. The database and the server functions are changed by hand, and always first. If the app finds that the database is behind, it shows a page saying that it is being updated, rather than failing here and there. See [Deploying](/build/deploying) and [New versions](/build/offline-and-install).

## Which settings live where

| Kind | Where | Who changes it |
|---|---|---|
| How the church runs: rights, menu, times, what is kept | In the database | The Owner and Admins, in [Settings](/settings/hall) |
| Where the database is, and the public keys | Given to Vercel, and built into the app | Whoever looks after the app |
| Secret keys: Resend, phone notifications, full access to the database | Kept by Supabase, for the server functions only | The same |
| Where the database finds the server functions | In the database's own safe, called Vault | The same |

The app itself holds only public keys. They say which database to talk to, not who is asking.

| Name | What it is |
|---|---|
| `VITE_SUPABASE_URL` | The database's address |
| `VITE_SUPABASE_ANON_KEY` | Its public key |
| `VITE_VAPID_PUBLIC_KEY` | The public half of the pair of keys for phone notifications |
| `VITE_AI_ASSISTANT_ENABLED` | Whether the assistant is switched on |
| `VITE_API_BASE_URL` | Where the assistant's server is. Not needed while it is off |
| `VITE_LABEL_ORIGIN` | The web address used on inventory labels. If it is left out, the website's lasting address is used |

These are fixed when the app is built, so changing one means publishing again.

## How big it is

| | |
|---|---|
| Tables | 168 |
| Functions in the database | 826 |
| Timed jobs | 33 |
| Tables that announce their changes | 129 |
| Numbered changes to the database so far | 436 |
| Files for pages | 67 |
| Test files | About 560 |

## Where everything is in the project

| Folder | What is in it |
|---|---|
| `frontend` | The app, and the web functions in `frontend/api` |
| `supabase/migrations` | The database, as numbered changes from the first to the newest |
| `supabase/functions` | The five server functions |
| `supabase/checks`, `supabase/_local_test` | Checks of the database. See [Testing](/build/testing) |
| `backend` | The assistant's server |
| `documentation` | These pages |
| `docs` | Older notes, and videos of the app |
| `scripts` | Small tools for whoever works on the app |
| `.github` | What GitHub runs |

`docker-compose.yml` starts the app and the assistant's server in containers, on a computer or on a server of one's own. The church's app does not use it.

## Reading further

- To change how something looks: [The look of the app](/build/design)
- To change who may do something: [How rights work](/access/how-rights-work)
- To find where something is kept: [The database](/database/overview)
- To see what is kept and for how long: [How long things are kept](/data/how-long-things-are-kept)

## In the code

- `README.md` and `AGENTS.md`: written for whoever changes the app
- `frontend/src/App.tsx` and `frontend/src/lib/supabaseClient.ts`
- `frontend/src/lib/supabaseRoute.ts`: the second road
- `frontend/src/lib/useLiveData.ts`
- `frontend/vercel.json`: how addresses are answered, and the safety rules of the page
- `frontend/api` and `frontend/middleware.js`
- `supabase/functions` and `supabase/config.toml`
- `backend/app/main.py`
- `docker-compose.yml`
