---
title: Giving settings
description: The church's giving links, QR picture, bank details, welcome line, and its name on Gift Aid declarations.
sidebar:
  order: 11
---

This room holds what the [Giving](/screens/giving) page shows: the welcome line, the links to card and giving providers, a QR picture, and the church's bank accounts. It also holds the church's name as it appears in a Gift Aid declaration. Its address is `/settings/giving`. In Settings it is **Giving**, in the group **Pages**, with the line "Links, a QR code and bank details for Tithes & offerings." [Page by Page](/settings/page-by-page) links to it too, under the Giving page.

## Who can open it

The right is **Change the Giving page**, key `give.edit`, a row in [Settings › Access & Privileges](/settings/access-and-privileges).

| Who | Out of the box | Can the church change it |
|---|---|---|
| Owner | Yes | No, always yes |
| Admin | Yes | Yes |
| Overwatch | No | Yes |
| Pastor | No | Yes |
| Team Head | No | Yes |
| Assisting Head | No | Yes |
| Team Coordinator | No | Yes |
| Team Member | No | Yes |
| Church Member | No | Yes |
| Signed out | No. They are asked to sign in | No |

Somebody without the right does not see the room in Settings, and is sent back to [Settings](/settings/hall) if they type its address. The database holds the same rule for the links, the bank accounts, the welcome line and the picture file: it refuses a change from anybody without the right.

:::tip
Somebody given this right should also have the Giving page open to them. The room reads the same details the page does, and the database hands those only to people the page is open to.
:::

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Key |
|---|---|---|---|---|---|---|---|---|---|---|
| Change the welcome line | Yes | Yes | No | No | No | No | No | No | No | `give.edit` |
| Change the name for Gift Aid | Yes | Yes | No | No | No | No | No | No | No | `give.edit` |
| Add, change or remove a giving link | Yes | Yes | No | No | No | No | No | No | No | `give.edit` |
| Upload, caption, replace or remove the QR picture | Yes | Yes | No | No | No | No | No | No | No | `give.edit` |
| Add, change or remove a bank account | Yes | Yes | No | No | No | No | No | No | No | `give.edit` |

Who gave what is not here. That is [Giving Records](/screens/giving-records), with a right of its own, `giving.records`.

## What is on the page

On a phone, a link **All settings** at the top goes back to the list of rooms. On a wide screen the rooms are in a bar at the side.

A note at the top says "No money passes through this app — every link opens the provider's own page."

Below it are five sections. Each saves by itself. There is no single save button for the room, and no message after a save: the section shows the new value. When a save fails, a red line under that section says why.

### Welcome line

"The sentence under the page title. Leave it empty for a simple thank-you."

| Field | Kind | Needed | Limits |
|---|---|---|---|
| The welcome line | Longer text | No | 1,000 letters |

**Save welcome line** can be pressed once the text has changed, and says **Saving…** while it works. If it fails: "Could not save the welcome line."

Left empty, the page says "Thank you for giving. Choose whichever way suits you — every one reaches the church directly."

### Name for Gift Aid

"The church's name as a charity, as HMRC knows it. A Gift Aid declaration says the gift is to this name."

| Field | Kind | Needed | Limits |
|---|---|---|---|
| The name | Text | No | 120 letters. The box shows "The church" in grey |

The button is **Save the name**. If it fails: "Could not save the charity's name." Left empty, a declaration says "the church".

:::caution
Fill this in before people make Gift Aid declarations. A new name goes into new declarations only. Those already made keep the words that were agreed to.
:::

### Giving links

"Stripe, PayPal, a giving platform — any https link. Each becomes a button and a QR code."

| What you see | What it does |
|---|---|
| A row for each link: its name and address | Shows what is there |
| **Edit** | Opens the form in place of the row |
| **Remove** | Asks "Remove (name)?" with "It comes off the Giving page. The account at the provider is not touched." Buttons **Cancel** and **Remove** |
| **Add a giving link** | Opens the form for a new one |

The form:

| Field | Kind | Needed | Limits and messages |
|---|---|---|---|
| **Button label** | Text | Yes | 60 letters. The box shows "Give by card" in grey |
| **Link** | Web address | Yes | Up to 2,000 letters, starting with `https://`. "Copy it from Stripe (Payment Links), PayPal, or your giving platform." When wrong: "It has to start with https:// — that is what keeps a link on this page safe to press." |
| **A line under it (optional)** | Text | No | 300 letters |
| **Show a QR code for this link** | Tick box | | On to begin with |

Once it is right, "Preview — how members see it" shows the card as it will be on the page. The buttons are **Cancel** and **Add link**, or **Save link** for a change. The save button stays off until there is a label and a link that starts properly.

If it fails: "Could not save that link." or "Could not remove that link."

### A QR picture

"Only for a code you were given as an image. Have the link? Add it above instead." The app draws a QR code for each link by itself, so this is only for a code that came as a picture.

| What you see | What it does | When it shows |
|---|---|---|
| **Upload a picture** | Chooses a file and saves it at once. Says **Uploading…** | No picture yet |
| **Replace the picture** | Puts a new one in its place and deletes the old file | With a picture |
| "PNG, JPEG or WebP, up to 2 MB." | The limits | Always |
| **Caption** | Text, 120 letters. The box shows "Scan to give" in grey, and that is what the page says when it is empty | With a picture |
| **Save caption** | Saves the caption. Off until the words have changed | With a picture |
| "Preview — how members see it" | The picture and its caption as they are on the page | With a picture |
| **Remove picture** | Asks "Remove the QR picture?" with "It comes off the Giving page and the file is deleted." The caption is kept for the next picture | With a picture |

| What it says when it cannot |
|---|
| "A PNG, JPEG or WebP picture, please." |
| "That picture is over 2 MB." |
| "Could not upload that picture." |
| "Could not save the caption." |
| "Could not remove the picture." |

There is one picture, not a list.

### Bank accounts

"As many as the church has. Members copy each number with one tap."

| What you see | What it does |
|---|---|
| A row for each account: what it is for, then the account name, sort code, number and IBAN | Shows what is there |
| **Edit** | Opens the form in place of the row |
| **Remove** | Asks "Remove (name)?" with "Its details come off the Giving page." Buttons **Cancel** and **Remove** |
| **Add a bank account** | Opens the form for a new one |

The form:

| Field | Needed | Limits and messages |
|---|---|---|
| **What it is for** | Yes | 60 letters. When blank: "Say what the account is for — "Tithes and offerings", say." |
| **Account name** | Yes | 100 letters. When blank: "The account name is what the bank checks the payment against." |
| **Bank (optional)** | No | 100 letters |
| **Payment reference (optional)** | No | 100 letters. What everybody should put as the reference |
| **Sort code** | With an account number | Six digits. The dashes go in as you type. When wrong: "A sort code is six digits." |
| **Account number** | With a sort code | "An account number is six to ten digits." |
| **IBAN (for giving from abroad)** | If there is no sort code and number | "That IBAN is not the right shape." |
| **BIC / SWIFT (optional)** | No | "A BIC is eight or eleven letters and numbers." |
| **Anything else (optional)** | No | 500 letters. Shown at the foot of the card |

An account needs a sort code and an account number, or an IBAN: "Give a sort code and account number, or an IBAN." A red line says what is missing once **What it is for** and **Account name** are filled in, or once the save button has been pressed. A preview shows once everything is right. The buttons are **Cancel** and **Add account**, or **Save account** for a change.

If it fails: "Could not save that account." or "Could not remove that account."

## How it works

```mermaid
flowchart TD
  A["Settings, Giving"] --> B["Links and bank accounts"]
  A --> C["Welcome line, QR picture"]
  A --> D["Name for Gift Aid"]
  B --> E["The Giving page"]
  C --> E
  D --> F["New Gift Aid declarations"]
  B --> G["Paying for an event, when the event offers them"]
```

- Links and accounts appear in the order they were added. This room has no control to move them. To move one to the end, remove it and add it again.
- Changes show on the Giving page at once, on every device that has it open.
- If the connection drops while a new link or account is being saved and the person presses the button again, it is added once, not twice.
- The app checks the shape of a number, not whether the account exists.

:::caution
Check a new bank account with a small payment before telling people about it. A sort code and number can be the right shape and still belong to somebody else.
:::

### Where else these details appear

An event that takes payment can offer the church's own links and bank accounts. It is a tick box in the [event editor](/screens/registration-editor), "Offer the church's own links and bank accounts from Settings › Giving", and it is on for a new event. The details then show on the [ticket](/screens/ticket) page while the payment is awaited. The [registration form](/screens/register-form) itself does not show them. **With that box ticked, the ticket page shows the bank details to whoever registered**, with an account or without one.

The welcome line, the QR picture and the lines under the links are not used there.

## What it tells people

Nothing. Changing a link or a bank account sends no notification and no email.

## What is kept, and for how long

The tables are described in [the giving part of the database](/database/giving).

| What | Where | How long |
|---|---|---|
| Welcome line, name for Gift Aid, caption and which picture is used | `giving_page`, one row | Until changed |
| Links | `giving_links` | Until removed |
| Bank accounts | `giving_bank_accounts` | Until removed |
| The QR picture | The private file store `giving` | Until replaced or removed |

- Nothing here is deleted by itself.
- A link, account or picture that is removed is gone. It does not go to [Recently deleted](/data/recently-deleted), and has to be typed or uploaded again.
- The picture is not on a public address. The page asks for an address that works for one hour.

## Settings that change this page

| Setting | Where | What it changes |
|---|---|---|
| **Change the Giving page** | [Settings › Access & Privileges](/settings/access-and-privileges) | Who can open this room |
| Who may open Giving | [Settings › Access & Privileges](/settings/access-and-privileges) | Who sees what is set here |
| The page's name | [Settings › Menu](/settings/menu) | What the Giving page is called |

## When something goes wrong

| What happens | What it means | What to do |
|---|---|---|
| **Add link** stays off | There is no label, or the link does not start with `https://` | Copy the whole address again from the provider |
| **Add account** does not save | A line under the form says which number is wrong | Put that one right |
| A picture is refused | It is over 2 MB, or not a PNG, JPEG or WebP | Save a smaller copy, or use the link instead |
| Everything looks empty though the church has links | The Giving page is closed to this person | Open `page.giving` to them in Access & Privileges |
| A red line under a section | That save did not work. What was typed is still in the box | Read the reason and press save again |

An Owner or an Admin sees the exact reason the database gave. Everybody else sees it in plain words.

## Where it lives in the code

- `frontend/src/components/GivingSettingsCard.tsx`
- `frontend/src/pages/SettingsPage.tsx`
- `frontend/src/pages/GivingPage.tsx`
- `frontend/src/lib/giving.ts`
- `frontend/src/lib/sortCode.ts`
- `frontend/src/lib/uploadLimits.ts`
- `frontend/src/lib/saveOnce.ts`
- `frontend/src/lib/giving.test.ts`
- `supabase/migrations/0108_tithes_and_offerings.sql`
- `supabase/migrations/0364_giving_records_and_gift_aid.sql`
