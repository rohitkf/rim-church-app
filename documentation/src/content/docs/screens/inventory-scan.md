---
title: Scanning a label
description: How the printed code on a piece of equipment opens that item in the app, from the app's scanner or a phone's own camera.
sidebar:
  order: 22
---

Each piece of equipment can carry a printed sticker with a QR code, a square pattern that a camera can read. Scanning it opens that item in the app, ready to sign out, book back in or check. This page covers the two ways a scan gets there: the **Scan** button inside the app, and the small page that opens when a label's address is followed.

The address is `/inventory/scan/` followed by the item's label number or its id, for example `/inventory/scan/INV-000042`. It is not in the menu, and nobody stays on it. It finds which team's register holds the item, then moves straight on to [that team's page](/screens/inventory-team).

## Who can open it

It follows the same right as the rest of the inventory, `page.inventory`.

| Kind of person | Out of the box | Can the church change it? |
| --- | --- | --- |
| Owner | Yes | No, always yes |
| Admin | Yes | Yes |
| Overwatch | Yes | Yes, in [Settings › Overwatch](/settings/overwatch) |
| Pastor | No | Yes, it can be given |
| Team Head | Yes | Yes |
| Assisting Head | Yes | Yes |
| Team Coordinator | Yes, as the Team Member they are | No. A coordinator has no cell of their own on this row |
| Team Member | Yes | Yes |
| Church Member | No | No |
| Signed out | No. They have to sign in first | No |

Somebody without the right is taken to the Dashboard. The database refuses to say where an item is as well, so a sticker on its own tells a stranger nothing but a number.

## Who can do what

| What | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | The right |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Scan a label and see the item | Yes | Yes | Yes | No | Yes | Yes | Yes, as a Team Member | Yes | No | `page.inventory` |
| Sign it out, book it in, check it, send it for repair | Yes | Yes | No | No | Own team | Own team | No | No | No | `inv.stock` |
| Edit it, delete it, see its paperwork or its code | Yes | Yes | No | No | Own team | Own team | No | No | No | `inv.items` |
| Print labels | Yes | Yes | No | No | Own team | Own team | No | No | No | `inv.items` |

Scanning only finds and shows the item. It never changes anything by itself. The changes are made with the buttons on the sheet that opens, and the database checks each one.

## What is on the page

### The page behind the address

| What you see | When |
| --- | --- |
| The title **Opening item…** and grey bars | While the item is being looked up |
| "Taking you there…" | For a moment, once it is found |
| "That code does not match anything on the register — the item may have been deleted, or the label belongs to another church's copy of the app." | Nothing on the register has that number |
| A red strip with **Try again** and **Dashboard** | The lookup did not get through, or the address does not end in a label number or an item's id. Then it says "That value isn't in the right format." |

It has no buttons of its own when all is well. It also takes itself out of the browser's history, so the back button does not return to it.

### The scanner in the app

**Scan** on a team's page opens a sheet headed **Scan a label**, with "Point the camera at the QR code on the item." The camera on the back of the phone is used. A square frame over the picture shows where to aim. The sheet has a **Cancel** button, and the camera is switched off as soon as the sheet closes.

| What it says | What it means |
| --- | --- |
| "Starting the camera…" | The phone is getting the camera ready |
| "The camera was refused. Allow camera access for this site, or find the item in the list instead." | The person, or the phone, said no to the camera |
| "This browser will not give the page a camera. Find the item in the list instead." | The browser has no camera to offer |
| "That code is not one of ours." | It read a QR code, but not one from this app. It goes on looking |
| The label number, then "is not on the register: the item may have been deleted." | The code is of the right kind, but no item has that number. It goes on looking |
| "The register could not be reached. Try again." | It read the code but could not look the item up |

### The sheet for the item

When the item is found, a sheet headed **Scanned** opens over the team's register.

| What you see | What it does |
| --- | --- |
| The item's name, its tag and its status | Says what was scanned. An item with no tag says "No asset tag" |
| The count and the cost of one | Only for a consumable |
| The item's buttons | The same as on its line in the register, for somebody with the rights |
| "You can see this item, but changing it is the team head's." | In place of the buttons, for everybody else |
| **"Not on this register"** | The code is a real one, but the item is not in this team's inventory. It may belong to another team, or have been deleted |
| **Close** | Closes the sheet and leaves the register showing |

Each button is explained in [A team's inventory](/screens/inventory-team).

## How it works

```mermaid
flowchart TD
  A["A printed label"] --> B{"How is it read?"}
  B -->|"Scan, in the app"| C["The camera reads the code"]
  B -->|"The number is typed in the search"| D["The search finds the item"]
  B -->|"Its address is opened"| E["The page Opening item"]
  C --> F{"Is it one of ours?"}
  F -->|"No"| G["Says so, and keeps looking"]
  F -->|"Yes"| H["The item is looked up"]
  E --> H
  H -->|"Not found"| I["Says it is not on the register"]
  H -->|"Found"| J["The register, with the item's sheet open"]
  H -->|"Scanned on another team's page"| K["Says Not on this register"]
  D --> J
```

The page behind the address, and the app's search, go to whichever team has the item. **Scan** stays on the team's page it was pressed on, so it is for that team's own equipment.

### What a label holds

A label's code says one thing: the item's **label number**, `INV-` and at least six digits. The database gives an item its number when the item is made, one after another across the whole church. The number never changes and is never given to another item. The code holds no web address, no name and no price, so it keeps working if the app moves to a new address.

Because it is only a number, a phone's ordinary camera shows it as text and does not open anything. Use **Scan** in the app, or type the number into the app's [search](/screens/search).

The scanner accepts three things:

| What it reads | Where it comes from |
| --- | --- |
| A label number, such as `INV-000042` | Labels printed now. Small letters, and a space or nothing in place of the hyphen, are forgiven |
| A web address with `/inventory/scan/` and an item's id in it | Older labels. A phone's ordinary camera opens these too, which is why this page exists |
| An item's id on its own | An id typed or copied by hand |

An older label does not need replacing. Both kinds lead to the same item.

### Printing labels

Labels are printed from the team's page: **QR** on one item, or **Print QR codes** for many at once. The sticker and the sheet are described in [A team's inventory](/screens/inventory-team).

### On phones that cannot read codes by themselves

Some browsers can read a QR code on their own, and the scanner uses that where it can. For the others, the app fetches a small reader the first time the scanner opens, so that first time needs a signal. The pictures from the camera are read on the phone and are not sent anywhere.

## What it tells people

Scanning sends nothing to anybody and writes nothing in the item's history. Only a button pressed afterwards, such as **Sign out** or **Stock check**, is recorded.

## What is kept, and for how long

A scan leaves nothing behind. No picture from the camera is kept, and no list is made of who scanned what. The label number stays with the item until the item is deleted. See [Inventory in the database](/database/inventory).

## Settings that change this page

| Setting | What it changes |
| --- | --- |
| [Access & Privileges](/settings/access-and-privileges), `page.inventory` | Who can open an item from its label |
| [Access & Privileges](/settings/access-and-privileges), `inv.stock` and `inv.items` | Which buttons the sheet has |
| [Overwatch](/settings/overwatch) | Whether Overwatch can open the inventory |

Permission to use the camera is asked by the phone or the browser, not by the app, and is changed in the phone's or the browser's own settings.

## When something goes wrong

| What happens | What to do |
| --- | --- |
| The camera was refused | Allow the camera for the app in the phone's or browser's settings, then press **Scan** again |
| The code will not read | Clean the label and give it more light. Or type the number printed under the code into the app's search |
| The phone's own camera shows only a number | That is how labels work now. Scan it with **Scan** inside the app |
| "That code is not one of ours." | It is somebody else's QR code, such as the maker's. Look for the sticker with an `INV-` number |
| **"Not on this register"** | The item belongs to another team. Type its number into the app's search, which looks in every team |
| The item has been deleted | The sticker can be thrown away. The number will not be used again |
| The page asks for a sign-in | Sign in with an account that may open Inventory |

## Where it lives in the code

- `frontend/src/pages/InventoryScanPage.tsx`
- `frontend/src/pages/InventoryPage.tsx`
- `frontend/src/components/QrScanner.tsx`
- `frontend/src/components/ItemQrDialog.tsx`
- `frontend/src/components/LabelSheetDialog.tsx`
- `frontend/src/lib/qrCamera.ts`
- `frontend/src/lib/qrLink.ts`
- `frontend/src/lib/itemLabelPdf.ts`
- `frontend/src/lib/pageAccess.ts`
- `supabase/migrations/0365_a_giving_reference_that_reads_well_and_labels_that_carry_a_number.sql`
- `frontend/src/lib/qrLink.test.ts`
