---
title: Settings › Documentation
description: The way in to this documentation, for the Owner alone, and how it is kept to them.
sidebar:
  order: 23
---

This room opens the documentation you are reading. Its address is `/settings/documentation`. In the settings hall it is the indigo card **Documentation** under **The app itself**, with the line **Everything about the app written down: every page, right, email, table and what is kept.**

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

- This is the Owner's alone, for now. It is **not** a row in [Access & Privileges](/settings/access-and-privileges), so it cannot be given to anybody.
- Everybody else does not see the card. Its address shows them nothing to press.
- When the Owner looks at the app as somebody else, with [Preview as](/access/previews), the card goes, as it would for them.
- **The server enforces it.** Every page of the documentation, and its search, is asked for as a signed-in person, and the database says whether that person is the Owner. Somebody who is given the address of a page gets nothing.

## Who can do what

| Action | Owner | Everybody else | Right |
|---|---|---|---|
| Open the documentation | Yes | No | The Owner's own |
| Change it | No | No | It is changed in the app's code, with the page it describes |

## What is on the page

There is one tile, **Documentation**, with a line that says what is in it, and one button.

| What you see | When |
|---|---|
| **Open the documentation** | Ready. It opens in place of the app |
| **Opening…** | While it opens |
| **The documentation did not open. Try again, or sign out and in first.** | The server did not accept that you are the Owner |
| **Sign in again to open the documentation.** | Your sign-in has gone |

At the top of every page of the documentation, **‹ App** goes back to this room. **Documentation** beside it goes to the front page.

### Inside the documentation

- **Search** is at the top. It looks through every page, and works as you type.
- The menu is at the side. On a phone it is behind the button at the top right.
- **On this page** lists the headings of the page you are on.
- Light, dark, or as the device is set: the choice at the top of a wide screen, or in the menu on a phone.
- A picture opens larger when you tap it. The people in the pictures are made up.

## How it works

```mermaid
flowchart TD
  A["You press Open the documentation"] --> B["The app leaves your sign-in in a cookie that only the documentation is sent"]
  B --> C["You ask for a page"]
  C --> D{"The server asks the database, as you: are you the Owner?"}
  D -->|"Yes"| E["The page opens"]
  D -->|"No"| F["Back to this room, which says it did not open"]
  D -->|"The database cannot be asked"| G["It says to try again in a minute. Nothing is shown"]
```

- The cookie lasts no longer than the sign-in it holds, about an hour. After that, the next page you open goes by way of this room, which renews it and brings you straight back.
- Signing out of the app takes the cookie away.
- A bookmark to a page works in the same way: signed in as the Owner, you are taken to the page.
- When ownership is handed over, the new Owner can open it, and the old one no longer can, within about a minute.
- The server remembers a yes for one minute, so a page and its search do not each ask the database.

:::note
The words of the documentation are part of the app's code. Whoever can read the code can read them there. That is why nothing private is written in it: no names, no amounts, no addresses.
:::

## What it tells people

Nobody is told anything.

## What is kept, and for how long

| What | Where | How long |
|---|---|---|
| The cookie `rim-documentation`, holding your sign-in | This browser | Until the sign-in runs out, about an hour, or you sign out |

Nothing is written to the database, and nobody's reading is recorded.

## Settings that change this page

None.

## When something goes wrong

| What happens | What you see |
|---|---|
| No signal | The browser says there is no connection. The documentation is not kept on the device |
| The database cannot be asked | **The documentation could not check who you are just now. Try again in a minute.** |
| You are not the Owner | You are taken back to this room, or to the settings hall |

## Where it lives in the code

- `documentation/` holds the words, the pictures and the site
- `frontend/src/components/DocumentationCard.tsx`
- `frontend/src/lib/documentation.ts`
- `frontend/middleware.js` and `frontend/api/_documentation.js`, the lock
- `frontend/vercel.json`, what the site may load
