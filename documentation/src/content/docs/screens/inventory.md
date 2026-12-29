---
title: Inventory
description: The front page of the inventory, with every team's register, what it is worth, and a search across all of them.
sidebar:
  order: 20
---

Inventory is where the church writes down what it owns: cameras, cables, stands, batteries and everything else. Each team keeps its own list, called a **register**. This page is the way in. It shows one tile for each team, three totals across the whole church, and one search box that looks in every team at once.

The address is `/inventory`. In the menu it is **Inventory**, with a box for its picture, in the group **Teams & Rota**. Press a team to open its register, which has [a page of its own](/screens/inventory-team). Nothing on the equipment itself is changed here. That is all done on the team's page.

## Who can open it

The right that opens this page is `page.inventory`. It opens every inventory page: this one, each team's register, and the page a printed label leads to.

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
| Signed out | No | No |

The church changes this in [Settings › Access & Privileges](/settings/access-and-privileges), or by choosing a level for the page as described in [Page access](/access/page-access). One team or one named person can also be given the page. It cannot be refused to one person by name. See [How rights work](/access/how-rights-work).

The rule is held in two places. The app takes somebody who may not open the page back to the Dashboard, and leaves it out of their menu. The database also refuses to hand over the registers to them, so the choice does not rest on the page alone.

Whoever can open the page can read **every** team's register, not only their own.

## Who can do what

| What | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | The right |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| See every team's tile and the three totals | Yes | Yes | Yes | No | Yes | Yes | Yes, as a Team Member | Yes | No | `page.inventory` |
| Search every team's equipment | Yes | Yes | Yes | No | Yes | Yes | Yes, as a Team Member | Yes | No | `page.inventory` |
| Open any team's register | Yes | Yes | Yes | No | Yes | Yes | Yes, as a Team Member | Yes | No | `page.inventory` |
| Export the registers to a spreadsheet | Yes | Yes | Yes | No | Yes | Yes | Yes, as a Team Member | Yes | No | `page.inventory` |
| See the wishlists of all teams at the foot of the page | Yes | Yes | No | No | No | No | No | No | No | `inv.purchase_decide`, given for every team |
| Decline, edit or remove a wish that has not been sent | Yes | Yes | No | No | No | No | No | No | No | `inv.purchase_decide` |
| Turn a wish into a purchase request from here | Yes | Yes | No | No | No | No | No | No | No | `inv.purchase_ask`, and the right above to see the list |

- A Team Head has `inv.purchase_decide` for their own team only. They find their team's wishlist on [the team's page](/screens/inventory-team), not here.
- A Pastor has no access out of the box. If the page is given to them, they get the first four rows.
- Overwatch looks and changes nothing, unless the church gives it one of the inventory rights.

## What is on the page

### The top

| What you see | What it does | Who sees it |
| --- | --- | --- |
| The title **Inventory** | The church can rename the page in [Settings › Menu](/settings/menu). The new name then shows here too | Everybody on the page |
| "Every team's register. Value counts only what is in service — anything retired, missing, on loan or in repair is left out." | Says how the money on this page is counted | Everybody |
| **Export** | Opens the export window, described below. It cannot be pressed until the teams have loaded | Everybody |

### The three totals

These count every team together. While the items are being read, or if they cannot be, each shows a dash and **Export** cannot be pressed.

| Tile | What it counts |
| --- | --- |
| **Items on the books** | Every line on every register, whatever its state, including retired items |
| **Value in service** | What everything in service cost, in whole pounds. On a phone this tile comes first and is full width |
| **Needs attention** | Items that are missing, in repair, overdue back, or running low. When there are any, the tile changes colour and carries a short note. At nought it is plain. A consumable that has been retired still counts here if it is at its reorder level |

### Find a piece of kit

The search box appears once there are at least two items on the registers. It says **"Find kit in any team: name, tag, make, serial or shelf"**.

It looks in the item's name, tag, brand, model, serial number, tag word (the word its tag was made from), where it lives, and the team's name. The words can be typed in any order. A small spelling slip is forgiven in a longer word, but a number has to be right. The best matches come first.

While something is typed, the team tiles step aside and the results take their place, up to 50 of them.

| What you see | What it does |
| --- | --- |
| "3 items found" | How many matched |
| "Nothing matches “…”. Try fewer letters." | Nothing was found |
| A result | The item's name, then its tag, brand, model and place, or "No details yet", with its team on the right. Press it to open the team's page with that item's sheet already open |
| The cross in the box | Clears the search and brings the tiles back |

To find an item by the number on its printed label (`INV-000042`), use the search at the top of the app, or scan the label. See [Search](/screens/search) and [Scanning a label](/screens/inventory-scan).

### By team

The heading **By team** says how many teams there are. Every team is listed, including one with nothing on its register yet. The tiles stand in one, two or three columns, depending on the width of the screen.

Each tile shows:

- the team's colour and name. Each person chooses whether the colour is a dot or a wash across the tile
- the value of what it has in service, in whole pounds
- how many items it has, and "2 to look at" beside that when something needs attention.

Press a tile to open that team's register. If the person can see no teams at all, the page says **"No teams visible to you yet."**

### The purchase requests and wishlists of every team

At the foot of the page, the Owner and Admins see what every team has asked for, with each team behind a heading that opens when pressed. All are closed at first. A heading shows the team's colour, its name, how many requests there are and what they come to. Other people do not see this part.

| Part | What is in it |
| --- | --- |
| **Purchase requests** | Wishes that have been sent to be bought and are not bought yet, with how many are "on the way". It shows only when there is one |
| **Purchase wishlist** | "What every team would like." Wishes nobody has sent yet, with how many are open and what they come to. When there are none it says "Nothing on the wishlist." |
| **Show what has been decided** | Under the wishlist, with a number. It opens one list of everything bought, declined or sent back, with the team's name on each line |

It is the same list as on a team's own page, with the same buttons: a wish can be edited, declined, removed or turned into a purchase request, and a request that has been sent can be opened. A wish cannot be added from here, because a wish belongs to one team. The list, its buttons and its messages are described in full in [A team's inventory](/screens/inventory-team).

### Export inventory

**Export** opens a window headed **Export inventory** that builds a spreadsheet (an Excel file, ending in `.xlsx`). It works from top to bottom: choose the teams, narrow the items, and add the wishlist if you want it.

| Part | What it does |
| --- | --- |
| **Teams** | A tick for each team. All are ticked at the start |
| **Which items** | The buttons **Everything**, **Assets**, **Consumables**, **Signed out** and **Needs attention**. Each has a count, which follows the teams chosen and what is typed in the search box |
| The search box | "Search tag, name, brand, serial or location…" It narrows the list. The model, the label number and the tag word are searched too |
| **Every item listed** | Ticks or unticks everything in the list at once, and says how many are chosen, such as "12/40" |
| The list | A tick for each item, with its team's colour, its tag and its team's name. An item unticked by hand stays unticked while the filters change |
| "Nothing matches these filters." | Shows when the list is empty |
| **Include the wishlist** | Adds a second sheet with what the teams have asked for. The item filters do not touch it, but the teams chosen do |
| **Asked for**, **Approved**, **Bought**, **Declined** | Which wishes to include. The first two are ticked at the start |
| **Cancel** | Closes the window and makes nothing. The Escape key, or a press outside the window, does the same |
| **Export 12 items + wishlist** | Builds the file. The words follow what is chosen. While it works it says **Building…**, and when nothing is chosen it says **Nothing to export** and cannot be pressed |

The file is made on the person's own phone or computer and saved there. Somebody who may email exports is asked what to do with the file first: see [Emailing a file](/data/exports#emailing-a-file). From this page it is called `rim-inventory-all-teams-` and the date, however many teams are ticked. From a team's own page the team's name takes the place of `all-teams`.

The first sheet has these columns: Team, Shelf, Tag, Name, Kind, Status, Condition, Brand, Model, Serial number, Quantity, Reorder at, Cost each (£), Value in service (£), Location, Signed out to, Due back, Needs attention, Last checked, Notes, Product link. The Team column is left out when the file is made from one team's own page. **Shelf** says "Uncategorised" for an item on no shelf. It says the same for a team whose category names the person may not read: those are for the team itself, the Owner, Admins and Overwatch. The wishlist sheet has Team, Item, Kind, Quantity, Cost each (£), Total (£), Status, Asked for by, Asked on, Why, Decision note, Link.

The file holds only what the person may already read in the app. Somebody who may not see another team's wishes does not get them in the file.

## How it works

```mermaid
flowchart TD
  A["Somebody opens Inventory"] --> B{"May they open the page?"}
  B -->|"No"| C["Back to the Dashboard"]
  B -->|"Yes"| D["The teams and all their items are read"]
  D --> E["Three totals and a tile for each team"]
  E --> F{"What next?"}
  F -->|"Press a team"| G["The team's register"]
  F -->|"Type in the search"| H["Up to 50 results from every team"]
  H --> I["The team's register, with the item open"]
  F -->|"Press Export"| J["A spreadsheet to download, or to email for whoever may"]
```

### How value is counted

The value of an item is **the cost of one, times how many there are**. It counts only while the item is **In service**. An item that is signed out, in repair, missing or retired counts as nothing until it is back. An item with no cost written down also counts as nothing: the app does not guess.

For example, three stands at £20 each count as £60. If their one entry on the register is sent for repair, the whole £60 leaves the total until it is back in service.

### What needs attention

| Reason | When it is true |
| --- | --- |
| Missing | The item's status is Missing |
| In repair | The item's status is In repair |
| Overdue | It is signed out, has a date it is due back, and that date has passed |
| Low stock | It is a consumable (something used up and bought again), it has a level to reorder at, and the count is at or below that level |

An item is counted once, even if two of these are true.

### Keeping up to date

While the page is on screen it hears from the database when an item, a shelf or a wish changes, and refreshes itself. Nobody needs to reload it. See [Live updates](/database/live-updates).

## What it tells people

Opening, searching and exporting send nothing: no notification, no email and no message to a phone. The one exception is an export that somebody chooses to email. Declining, editing or removing a wish sends nothing either. The messages about buying start only when a wish is turned into a purchase request. A wish can be sent from the list at the foot of this page. The messages are described in [Purchase requests](/screens/purchase-requests).

## What is kept, and for how long

- Items, their history and their paperwork stay until somebody removes them. No timed job clears them.
- Wishes stay until they are removed.
- What is typed in the search box and chosen in the export window is not kept. It is gone when the page is left.
- The app keeps no copy of an exported file. One that is emailed leaves a line saying who sent it and where.

The tables behind this page are described in [Inventory in the database](/database/inventory), and all the clearing times are in [How long things are kept](/data/how-long-things-are-kept).

## Settings that change this page

| Setting | What it changes |
| --- | --- |
| [Access & Privileges](/settings/access-and-privileges), `page.inventory` | Who can open it |
| [Access & Privileges](/settings/access-and-privileges), `inv.purchase_decide` | Who sees every team's wishes at the foot. It has to reach every team |
| [Overwatch](/settings/overwatch) | Whether Overwatch can open it |
| [Menu](/settings/menu) | What the page is called and where it stands in the menu |
| [Appearance](/settings/appearance), **Teams** | Whether a team's colour is a **Dot** or a **Gradient**. Each person chooses for themselves, on each device |

## When something goes wrong

| What you see | Why | What to do |
| --- | --- | --- |
| Three grey bars | The teams are still loading | Wait a moment |
| "Could not reach the server. Check your connection and try again." | The phone has no signal, or the server did not answer | Press **Try again**. **Dashboard** takes you away from the page |
| "The server took too long to respond. Check your connection and try again." | The connection is very slow | Press **Try again** |
| "No teams visible to you yet." | No teams have been made, or none could be read | Teams are made on [Teams](/screens/teams) |
| "Could not build the export." | The spreadsheet could not be made | Try again, with fewer teams if it is a very old phone |
| The page opens the Dashboard instead | The account may not open Inventory | Somebody who manages access can give `page.inventory` |

## Where it lives in the code

- `frontend/src/pages/InventoryIndexPage.tsx`
- `frontend/src/components/ExportInventoryDialog.tsx`
- `frontend/src/components/PurchaseRequests.tsx`
- `frontend/src/components/ListSearch.tsx`
- `frontend/src/components/QueryState.tsx`
- `frontend/src/lib/inventory.ts`
- `frontend/src/lib/inventoryExport.ts`
- `frontend/src/lib/searchMatch.ts`
- `frontend/src/lib/teamStyle.ts`
- `frontend/src/lib/purchaseRequest.ts`
- `frontend/src/lib/pageAccess.ts`
- `frontend/src/lib/pageOpening.ts`
- `frontend/src/lib/permissionMatrix.ts`
- `supabase/migrations/0006_inventory.sql`
- `supabase/migrations/0032_inventory_value_and_access.sql`
- `supabase/migrations/0138_inventory_reads_the_grid.sql`
- `frontend/src/components/ExportInventoryDialog.test.tsx`
- `frontend/src/lib/inventory.test.ts`
- `frontend/src/lib/inventoryExport.test.ts`
