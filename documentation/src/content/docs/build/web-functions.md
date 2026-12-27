---
title: Web functions
description: The six small programs on the website's own address, for health checks, app icons, link previews and checking an email's domain, and the door to this documentation.
sidebar:
  order: 4
---

The app is a set of finished files that Vercel, the company that hosts the website, hands to every phone. A few answers cannot be a finished file, because they change or depend on who is asking. For those there are six **web functions**: small programs on the website's own address that run when they are asked and stop again.

| Address | What it answers | Who asks |
|---|---|---|
| [`/api/health`](#the-health-check) | Is the app up, and does the database answer? | The watcher on GitHub, the weekly check of the database, and the checks before a release |
| [`/api/ledger`](#the-list-of-migrations) | Which changes to the database have been made? | The weekly check on GitHub |
| [`/api/mail-domain`](#can-this-address-receive-email) | Can this email domain receive email? | The sign-up form |
| [`/manifest.webmanifest`](#the-apps-name-and-icons) | The app's name, colours and icons, for installing it | Every phone and browser |
| [`/app-icon/…`](#the-icon-pictures) | One icon picture | Phones that install the app |
| [`/register/…`](#previews-of-an-events-link), for robots only | A preview of an event | WhatsApp, Facebook, search engines |

A seventh piece stands in front of [this documentation](#the-door-to-this-documentation) and lets only the Owner in.

The six differ from the [server functions](/build/server-functions) in one important way.

:::note
A web function holds only the public key, the same one every phone has. It can read nothing that a visitor who is signed out could not read. None of them changes anything.
:::

All of them only answer: they accept `GET`, the ordinary way of opening an address, and nothing else.

## What they need to know

| Setting on Vercel | What it is |
|---|---|
| `VITE_SUPABASE_URL` (or `SUPABASE_URL`) | The database's address |
| `VITE_SUPABASE_ANON_KEY` (or `SUPABASE_ANON_KEY`) | The public key |
| `VERCEL_GIT_COMMIT_SHA` | Which version of the code this is. Vercel fills it in |

## The health check

**Address:** `/api/health`

It asks the database one question, `health()`, and waits up to 8 seconds.

| It answers | When |
|---|---|
| 200 | The database said yes |
| 503 | It did not. The body says why |

In the answer:

| Part | What it is |
|---|---|
| `ok` | Yes or no, for the whole |
| `app.build` | The first 12 letters of the version of the code |
| `database.ok` | Whether the database answered well |
| `database.ms` | How long it took, in thousandths of a second |
| `database.said` | One of the sentences below |
| `database.schema` | The number of the last database change that is in place |
| `at` | The time |

| The sentence | Meaning |
|---|---|
| **Answering.** | All is well |
| **This deployment has not been told where its database is.** | One of the two settings above is missing |
| **The database's API answered** and a number | It answered with a refusal or a fault |
| **The database answered, but not with a yes.** | It answered something else |
| **The database did not answer within 8 seconds.** | |
| **The database could not be reached.** | |

The answer is never stored on the way, so it is always the state at this moment. [Monitoring](/build/monitoring) says who reads it and what happens then.

## The list of migrations

**Address:** `/api/ledger`

A **migration** is one numbered change to the database. The database keeps a list of those that have been made, with a fingerprint of each. This address reads the list out: number, name, fingerprint and time.

It says nothing about people. The files themselves are public in the code. The weekly check compares the list with those files, to find a change that was made in one place and not the other.

If the list cannot be read it answers 503, with **The ledger could not be read.** It is never stored on the way.

## Can this address receive email

**Address:** `/api/mail-domain?domain=example.org`

When somebody types their email on [Sign up](/screens/sign-up), a slip after the @ would mean that the confirmation email goes nowhere. This function finds out whether the part after the @ can receive email at all. **Only that part is sent, never the whole address.**

It looks the domain up in DNS, the internet's own address book:

```mermaid
flowchart TD
  A["The part after the @"] --> B{"Does it name a mail server?"}
  B -- "Yes" --> Y["It can receive email"]
  B -- "It says it takes none" --> N["It cannot"]
  B -- "Nothing said" --> C{"Does the domain have an address at all?"}
  C -- "Yes" --> Y
  C -- "No" --> N
  B -- "No answer in time" --> U["Not known"]
```

| `accepts` | What the form does |
|---|---|
| `true` | Carries on |
| `false` | Stops, with **Nothing can receive email at** and the domain, then **Check the part after the @.** |
| `null` (not known) | Carries on. A slow address book never keeps anybody out |

- Each look-up has 3 seconds and one try. The form itself waits 4 seconds at most.
- A definite answer is remembered for 5 minutes on the device and for an hour at Vercel. "Not known" is not remembered.
- The answer also holds the `domain` that was asked about, and `why`.
- Something that is not a domain is answered with 400, and an example of how to ask.

## The app's name and icons

**Address:** `/manifest.webmanifest`, answered by `/api/manifest`

When somebody [installs the app](/build/offline-and-install), their phone reads a file called the **manifest**. It says what the app is called, its colours, its icons, and four shortcuts: Checklists, Availability Tracker, Team Rota and Message Board.

The church can change its logo in [Settings › App Logo](/settings/app-logo), so the icons cannot be written into a finished file. The function:

1. looks in the `branding` file store for the newest set of icons, and gives it 3 seconds,
2. puts those icons into the manifest,
3. uses the app's own built-in icons if there is no set, or if the store does not answer.

Vercel keeps the answer for 5 minutes, and may hand out the old one for 10 more while it fetches a new one. So a new logo reaches a phone that is installing the app within about a quarter of an hour. A phone that has the app installed already changes its icon when it chooses to.

The plain file is taken out of the website as it is built, so that the function always answers. A test holds the two copies of the manifest equal.

## The icon pictures

**Address:** `/app-icon/`, then the set, then the file

The icons are in a private store, so the manifest points here and this function fetches them.

| Asked for | Answer |
|---|---|
| `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` or `apple-touch-icon.png`, in a set that exists | The picture. The phone may keep it for a year, because a new logo gets a new set with a new address |
| Another file name | 404 |
| A set that is not there, or a store that does not answer in 5 seconds | The phone is sent to the app's own built-in icon, and does not remember that |

An icon is therefore never broken. At worst it is the plain one.

## Previews of an event's link

**Address:** `/register/` and the event, when a robot asks

When somebody shares a link to an [event](/screens/register-form) in WhatsApp, the message shows a picture, a title and a line of text. WhatsApp fetches those by reading the page, and it does not run the app. It would see an empty page.

So Vercel looks at who is asking. A person gets the app. A known robot, such as WhatsApp, Facebook, Slack, Telegram, LinkedIn, Discord, Apple, Google or Bing, gets a small page from `/api/register-preview`.

```mermaid
flowchart TD
  A["Somebody opens the event's link"] --> B{"A person or a robot?"}
  B -- "A person" --> C["The app, with the form"]
  B -- "A robot" --> D["The preview function"]
  D --> E["Asks the database for the public event"]
  E --> F["A small page: title, line of text, picture"]
```

| In the preview | What it is |
|---|---|
| Title | The event's name. **Cancelled:** in front if it is cancelled |
| Text | The start of the event's description, up to 180 letters. With none, **Register for** and the name |
| Picture | The event's own picture, 1200 by 630. With none, the app's icon |

- It shows only what the event's public page shows. It asks the database the same question, and waits 3 seconds.
- Everything typed by a person is made safe before it goes into the page.
- It never answers with an error. If the database is slow, or there is no such event, the preview is a plain one with the church's name.
- Vercel keeps it for 5 minutes. WhatsApp and the others keep their own copies for longer, so a changed picture may take a while to show in a chat.

## The door to this documentation

**Address:** everything under `/documentation`

This documentation is a set of finished files on the app's own address, and a finished file answers whoever asks. So a small program (`middleware.js`) looks at every request for one of its pages before the page is handed out.

```mermaid
flowchart TD
  A["The Owner presses Open the documentation"] --> B["The app leaves their sign-in in a cookie for these pages only"]
  B --> C["The browser asks for a page"]
  C --> D["The door asks the database, as that person: is this the Owner?"]
  D -- "Yes" --> E["The page"]
  D -- "No, or nobody signed in" --> F["Back to the room in Settings"]
  D -- "The database cannot be asked" --> G["Try again in a minute"]
```

- A **cookie** is a small note that the browser keeps and sends with each request. This one is sent only to `/documentation`, only from the app's own pages, and lasts no longer than the sign-in itself. Signing out removes it.
- Opening a bookmark after the sign-in has run out goes through the room in Settings and straight back to the page. If that does not work, the room says **The documentation did not open. Try again, or sign out and in first.**
- The database decides, not the door. A yes is remembered for one minute, so when ownership is handed on, the door knows within the minute.
- The search is guarded in the same way. As it is not a page, somebody else is refused (403) and not sent back.
- When the database cannot be asked, nobody is let in, and the page says **The documentation could not check who you are just now. Try again in a minute.**
- Search engines are told not to list any of it.

## Which addresses lead where

Vercel reads the rules in `vercel.json` for every address, from top to bottom:

| Address | Where it leads |
|---|---|
| `/register/…`, asked by a robot | The preview |
| `/manifest.webmanifest` | The manifest function |
| `/app-icon/…` | The icon function |
| `/sb/…` | Straight on to the database's address. This is the second road that the app uses when a network blocks the first. See [Sign in](/screens/sign-in#two-ways-to-the-server) |
| `/api/…` and real files | Themselves |
| Everything else | The app, which finds the page itself |

`/sb` is a rule and not a function: nothing of the app's runs on the way, and the database's own rules apply just the same.

The same file sets the safety headers that go with every page. [Security](/build/security#what-the-browser-is-told) describes them.

## When the app is hosted another way

The repository can also build the app to run in Docker, a way of packing a program so that it runs on any server. There the files are handed out by nginx, a web server, and there are no web functions:

| What | How it is there |
|---|---|
| The manifest | The plain file, with the app's built-in icons |
| Link previews | None: a robot sees the empty page |
| The email domain check | It gets no useful answer, so the form carries on |
| The second road to the database | Not there |
| The health check | Not there. The watchers on GitHub need it |
| This documentation | Not there |

## When something goes wrong

| What you see | What to do |
|---|---|
| `/api/health` says **This deployment has not been told where its database is.** | Set the two values on Vercel, then deploy again |
| An installed app shows the old icon | The phone keeps its own copy. Removing the app from the home screen and adding it again fetches the new one |
| A shared event shows no picture | The event has none, or the chat app remembers an older look at it |
| A real email address is refused on sign-up | The domain said that it takes no email. Check the spelling after the @ |

What a function wrote as it ran is kept in Vercel's own log for the project.

## Where it lives in the code

Files whose name starts with a line, such as `_health.js`, are shared pieces and have no address of their own.

- `frontend/api/health.js`
- `frontend/api/_health.js`
- `frontend/api/ledger.js`
- `frontend/api/mail-domain.js`
- `frontend/api/_mailDomain.js`
- `frontend/api/manifest.js`
- `frontend/api/_manifestBase.js`
- `frontend/api/app-icon.js`
- `frontend/api/_appIcon.js`
- `frontend/api/register-preview.js`
- `frontend/api/_linkPreview.js`
- `frontend/api/_documentation.js`
- `frontend/middleware.js`
- `frontend/vercel.json`
- `frontend/build/manifestFromFunction.ts`
- `frontend/src/lib/documentation.ts`
- `frontend/src/lib/mailDomain.ts`
- `frontend/src/lib/supabaseRoute.ts`
- `frontend/nginx.conf`
