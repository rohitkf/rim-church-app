---
title: A team's inventory
description: One team's register, where its equipment is added, signed out, checked, repaired, labelled and asked for.
sidebar:
  order: 21
---

This is one team's register: the list of everything that team looks after. It is where equipment is added, signed out and booked back in, checked, sent for repair, given a printed label and removed. Below the list is what the team would like to buy.

The address is `/inventory/` followed by the team's own id, for example `/inventory/<team id>`. People get here by pressing a team on [Inventory](/screens/inventory), by choosing a piece of equipment in the app's [search](/screens/search), or by [scanning a label](/screens/inventory-scan). With `?item=<item id>` at the end of the address, the page opens with that item already showing.

A few words used on this page:

| Word | What it means |
| --- | --- |
| Asset | Something kept and used again, such as a camera or a stand. It is signed out and booked back in |
| Consumable | Something used up and bought again, such as batteries or tape. It is counted, not signed out |
| Tag | A short code the app makes for each item, such as `MED-MIC-0001` |
| Label number | A number of the item's own, such as `INV-000042`. It never changes and is what the printed code says |
| Category, or shelf | A heading the team files its items under. The page uses both words for the same thing |
| Wish | Something the team would like. It can be turned into a purchase request |

## Who can open it

The right is `page.inventory`, the same one that opens the [Inventory](/screens/inventory) front page. Whoever has it can open **any** team's register, not only their own.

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

The app sends somebody without the right back to the Dashboard, and the database refuses to hand them the register. Every change below is checked by the database as well, so what a person may do does not rest on which buttons they see.

## Who can do what

Four rights in the grid decide what a person can do here, besides opening the page.

| Right | What it covers |
| --- | --- |
| `inv.items` | The items themselves: add, change, delete, the shelves, the paperwork and the printed labels |
| `inv.stock` | Where things are and how many: sign out, book in, counts, stock checks, repair, retire |
| `inv.purchase_ask` | Add a wish, and turn a wish into a purchase request |
| `inv.purchase_decide` | Turn a wish down, change or remove anybody's, and check the price of a purchase request |

Out of the box:

| What | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | The right |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| See the register and each item's history | Yes | Yes | Yes | No | Yes | Yes | Yes, as a Team Member | Yes | No | `page.inventory` |
| Scan a label, search, export | Yes | Yes | Yes | No | Yes | Yes | Yes, as a Team Member | Yes | No | `page.inventory` |
| Add, edit or delete an item | Yes | Yes | No | No | Own team | Own team | No | No | No | `inv.items` |
| Add, rename or delete a category | Yes | Yes | No | No | Own team | Own team | No | No | No | `inv.items` |
| Open the paperwork window, add or remove a document | Yes | Yes | No | No | Own team | Own team | No | No | No | `inv.items` |
| Print QR codes | Yes | Yes | No | No | Own team | Own team | No | No | No | `inv.items` |
| Sign out, book back in | Yes | Yes | No | No | Own team | Own team | No | No | No | `inv.stock` |
| Change a consumable's count with −1 and +1 | Yes | Yes | No | No | Own team | Own team | No | No | No | `inv.stock` |
| Record a stock check | Yes | Yes | No | No | Own team | Own team | No | No | No | `inv.stock` |
| Send for repair, bring back into service | Yes | Yes | No | No | Own team | Own team | No | No | No | `inv.stock` |
| Retire an item | Yes | Yes | No | No | Own team | Own team | No | No | No | `inv.items` and `inv.stock` |
| See the team's wishes | Yes | Yes | Yes | No | Own team | Own team | Own team, as a Team Member | Own team | No | `inv.purchase_ask` or `inv.purchase_decide` |
| Add a wish | Yes | Yes | No | No | Own team | Own team | Own team, as a Team Member | Own team | No | `inv.purchase_ask` |
| Turn a wish into a purchase request | Yes | Yes | No | No | Own team | Own team | Own team, as a Team Member | Own team | No | `inv.purchase_ask` |
| Turn a wish down | Yes | Yes | No | No | Own team | Own team | No | No | No | `inv.purchase_decide` |
| Edit or remove a wish that has not been sent | Yes | Yes | No | No | Own team | Own team | Own only | Own only | No | `inv.purchase_decide`, or whoever asked, until it is answered |

How far these can be changed:

- For the four rights above, the cells for a Team Head, an Assisting Head and a Team Member can each be set to nothing, their own team, or every team. The other cells can be set to nothing or every team. Opening the page is a yes or a no for each kind of person, and always covers every team. A Team Coordinator's own cell and a Church Member's cannot open the page.
- One team can have rules of its own, and one named person can be given a right or refused it. Both are described in [How rights work](/access/how-rights-work), and every cell is in [The grid](/access/the-grid).
- The Owner may always do everything. An Admin can do all of this until the Owner takes some of it away.

## What is on the page

### The top

| What you see | What it does | Who sees it |
| --- | --- | --- |
| **All teams** | Goes back to [Inventory](/screens/inventory) | Everybody |
| The title, such as "Media inventory" | The team's name. While it loads it says "Team inventory" | Everybody |
| A line of explanation | For somebody who may change items: "Every asset carries a tag, every movement is logged, and counts are verified by whoever last checked them." Everybody else is told that changes are the team head's | Everybody |
| **Scan** | Opens the camera to read a printed label | Everybody |
| **Export** | Opens the export window, starting from what the page is showing. It cannot be pressed until the team's name has loaded | Everybody |
| **Print QR codes** | Puts a tick box beside each item, for choosing which labels to print. It then reads **Done**, and pressing that puts the tick boxes away and forgets what was ticked | `inv.items` |
| **Add item** | Opens the form for a new item. It then reads **Close** | `inv.items` |
| **View only** | A grey note, not a button. It stands where the two buttons above would be | Anybody without `inv.items` for this team |

If something pressed on the page is refused or does not get through, a red strip near the top says why. When there is no better reason to give, it says "That did not go through." The form for adding an item and the ones for categories use the same strip. The windows for editing and removing an item, and the one a scan opens, say it inside themselves. The Owner and Admins are shown the database's own message as well as the plain one.

The windows and sheets on this page also close with the Escape key or a press outside them. What was typed and not saved is gone.

### The four totals

| Tile | What it counts |
| --- | --- |
| **In service** | Items ready to use |
| **Signed out** | Items somebody has |
| **Needs attention** | Items missing, in repair, overdue, or at their reorder level |
| **Value in service** | What the items in service cost, in whole pounds |

### Add to the register

**Add item** opens a form in the page itself. Only the name has to be filled in.

| Box | Kind | Needed? | What to know |
| --- | --- | --- | --- |
| **Kind** | Asset or Consumable | Starts on Asset | It cannot be changed after the item is added |
| **Name** | Words | Yes | **Add item** at the foot of the form cannot be pressed until there is one |
| **Category** | A menu | No | Only there when the team has categories. "Which shelf it is filed on." The first choice is **Uncategorised** |
| **Tag word** | Words | No | "Three letters of this become the middle of the tag — MEM in MED-MEM-0001." Left empty, the name is used |
| **Brand** | Words | No | "Who made it." |
| **Product page** | A web link | No | "A link to where it was bought, or the maker's page." It has to start with `http://` or `https://` |
| **Product / model** | Words | No | Assets only. "The manufacturer's name for it." |
| **Serial number** | Words | No | Assets only. "The manufacturer's, if it has one." |
| **Reorder at** | A dial, 0 to 50 | No | Consumables only. "Flagged as low stock at or below this." Left alone, no level is set and the item is never low |
| **Number of units** | A dial, 1 to 100 for an asset, 0 to 500 for a consumable | Starts at 1 | "How many of it the church has." |
| **Where it lives** | Words | No | For example, a cupboard |
| **Cost of one** | Pounds and pence, not below nought | No | "The cost of one, not of all of them." Once there is a cost, the line shows the sum, such as "3 at £20 each — £60 on the register." |

Press **Add item** to save. It says **Adding** while it works, and the new item appears with a tag and a label number of its own. If it cannot be saved, the form stays open and the red strip near the top says why: "Could not add that item." is the plain version, and "That asset tag is already in use by another item." means pressing the button again will usually do.

A dial is a ruler that is dragged with a thumb. The number can also be pressed and typed. On a keyboard the arrow keys move it by one, Shift with an arrow by five, Page Up and Page Down by ten, and Home and End go to the lowest and highest.

### Categories

A strip headed **Categories** shows one button for each shelf, with its name and how many items are on it. Only people with `inv.items` see it.

| What you press | What happens |
| --- | --- |
| **+ Add category** | A box opens, with **Add** and **Cancel**. The new category goes last |
| A category's name | A strip opens to change it, with **Rename**, **Delete** and **Cancel**. **Rename** cannot be pressed while the name is empty or unchanged |
| **Delete** | The app asks first. It says how many items are on the shelf, that they "stay on the register and become uncategorised", or that "Nothing is filed on it." It ends "This cannot be undone." **Yes, delete it** does it, and **Keep it** does not |

Two categories in one team cannot have exactly the same name: a second one is refused with "That already exists." The other messages when something does not save are "Could not add that category. Is one already called that?", "Could not rename that category." and "Could not delete that category."

### Search and filters

The search box says **"Search tag, name, brand, model, serial or location…"**. It also finds the label number and the tag word. Words can be in any order, and a small spelling slip is forgiven.

Below it are five buttons, each with a count. The one chosen explains itself in a line underneath.

| Button | What it shows |
| --- | --- |
| **Everything** | "Everything on this team's register." |
| **Assets** | "Things kept and reused — a camera, a cable, a stand. Each carries its own tag and its own history." |
| **Consumables** | "Things used up and restocked — batteries, gaffer tape. Counted rather than tagged, with a level to reorder at." |
| **Signed out** | "Signed out to somebody, and not in the building." |
| **Needs attention** | "Missing, on the repair bench, overdue back, or a consumable at or below its reorder level." |

The counts are for the whole register, not for what the search has found. The page forgets the search and the button chosen when it is left.

### The register

On a wide screen the register is a table whose headings stay in view. On a phone or a tablet each item is a card with the same things on it.

| Column | What it says |
| --- | --- |
| **Tag** | The item's tag, or a dash |
| **Item** | The name, with the brand, model and serial number under it, or just "Asset" or "Consumable". Press the name to see its history at the foot of the page, and again to close it |
| **Status** | **In service** (green), **Signed out** (orange), **In repair** (orange), **Missing** (red) or **Retired** (grey). **Overdue** (red) and **Low stock** (orange) are added when true. A consumable also shows how many are in stock, the reorder level and the cost of one |
| **Where / who** | Who has it, when it is signed out. Otherwise where it lives. If it has a date to be back by, that is here too, as "due" and the date |
| **Value** | Cost of one times how many, in whole pounds. A dash when the item is not in service, or has no cost written down |
| **Last checked** | How long ago, or "never". **Stock check**, **Book back in**, **−1** and **+1** all set it to now |

Items stand in the order of their tags, with any that have no tag last. When the team has categories, the items are grouped under them, with **Uncategorised** last. Each heading shows how many items it holds and, when they are worth anything, how much. All are closed at first, and pressing one opens it. While something is being searched for or filtered they are all open and cannot be closed. Which ones are open is not remembered between visits. A category with nothing on it shows only to people who may change items. Somebody who is not on the team may see the items as one plain list, because a team's category names can be read only by the team, the Admins, Overwatch and the Owner.

With no items at all the page says **"Nothing on the register yet."** When the search or a filter finds none, it says **"Nothing matches that."**

### The buttons on an item

The buttons show only to people who have `inv.items` or `inv.stock` for this team. Which ones show depends on the item.

| Button | What it does | When it shows | Right |
| --- | --- | --- | --- |
| **Sign out** | Asks for the day it is back by, which may be left empty, then **Sign it out** records that the item has left and that the person pressing has it | An asset in service | `inv.stock` |
| **Book back in** | Records that it is back. It is in service again and counts as checked today | An asset that is signed out | `inv.stock` |
| **−1** and **+1** | Takes one off the count, or adds one, and sets Last checked | A consumable | `inv.stock` |
| **Stock check** | Records that the person has seen the item and that it is as the register says. This sets Last checked | Any item | `inv.stock` |
| **Repair** | Marks it as in repair. It stops counting towards the team's value | Not already in repair, and not retired | `inv.stock` |
| **Mark missing** | Marks it as missing. It stops counting towards the team's value | An asset that is not already missing or retired | `inv.stock` |
| **Back in service** | Marks it as ready to use again | In repair, missing or retired | `inv.stock` |
| **Link** | Opens the product page in a new tab | It has a product page | Either |
| **Paperwork** | Opens its invoices, insurance and warranties | Always | `inv.items` |
| **QR** | Shows its code and label number | Always | `inv.items` |
| **Edit** | Opens the form to change its details | Always | `inv.items` |
| **Delete** | Asks whether to retire it or delete it for good | Always | `inv.items` |

### Edit an item

The window is headed **Edit** and the item's name, with its tag above. It has the same boxes as the form for a new item, except the kind and the tag word: an item keeps its kind and its tag for life. **Save changes** saves, reading **Saving** while it works, and **Cancel** or closing the window does not. The name cannot be left empty. When it cannot be saved the window stays open and says "Could not save those changes." or a better reason.

Changing the count here is for putting a wrong number right. It is not written in the item's history. The **−1** and **+1** buttons are.

### Remove an item

**Delete** opens a window headed **Remove**, with the item's name, that explains the choice: "Deleting takes its whole history with it — every sign-out, repair and stock check. If it is simply gone or beyond use, retiring keeps the record and stops it counting toward the team's value."

| Button | What it does |
| --- | --- |
| **Cancel** | Leaves everything as it was |
| **Retire instead** | Marks the item **Retired** and keeps it, with its history. "Retired from the register" is written in the history. It reads **Retiring…** while it works |
| **Delete for good** | Removes the item, its history and its list of paperwork. This cannot be undone. It reads **Deleting…** while it works |

If it does not work, the window says "Could not retire that item." or "Could not delete that item."

A file uploaded as paperwork goes from storage a little later, when somebody who may change that team's items opens [Inventory](/screens/inventory) and the file is over a day old. To delete it at once, use **Remove** in the **Paperwork** window first.

:::caution
There is no undo for **Delete for good**, and a deleted item is not in [Recently deleted](/data/recently-deleted). **Retire instead** can be undone: **Back in service** brings a retired item back.
:::

### Paperwork

This window holds links and files for one item: "Invoices, insurance and warranties — a link to where it lives, or the file itself." With none, it says "Nothing on file yet." The oldest is first, and **Close** closes the window.

Each line shows what kind of paper it is, its name, and whether it is a link or a file, with who added it. One with no name reads **Open link** or **Open file**. Press the name to open it in a new tab. A file is private: the app makes an address for it that works for five minutes.

**Add** opens a small form, with **Save** and **Cancel**.

| Box | Needed? | What to know |
| --- | --- | --- |
| **What is it** | Starts on Invoice / receipt | Invoice / receipt, Insurance, Warranty or Other |
| **Name it (optional)** | No | Up to 160 letters. A longer name is refused. Left empty, a file goes by its own file name |
| **Paste a link** | One of these two | "Where the document already lives." It has to start with `http://` or `https://` |
| **…or upload the file** | One of these two | **Choose a file** opens the phone's or computer's own picker. "PDF, image or spreadsheet, up to 5 MB." That is a PDF, a PNG, JPEG or WebP picture, or an Excel `.xlsx` file |

Choosing a file clears the link, and typing a link clears the file. **Save** cannot be pressed until there is one of them.

**Remove** asks "Remove this document?" first. For a link it says that "Whatever it points at is untouched." For a file it says that "The file is deleted from storage as well as from the item."

When something fails, a red strip in the window says "Could not add that document.", "Could not remove that document." or "Could not open that document." For a file that will not do, it says why: "That file type is not accepted — PDF, image or spreadsheet only.", "That file is over 5 MB." or "A link needs to start with http:// or https://".

### The code and the label

**QR** opens a window with the item's name, tag, code and label number. A QR code is a square pattern a camera can read. This one says only the item's label number, so it keeps working whatever happens to the app's address. **Preview label** shows the sticker before it is printed, and **Close** goes back.

To print many at once, press **Print QR codes** at the top. A tick box appears beside each item, and a strip appears above the register:

| What you see | What it does |
| --- | --- |
| **Select all** | Ticks every item the search and the filter leave, including those under a closed category. When that is not the whole register it reads "Select all shown". On a wide screen the box in the table's heading does the same |
| "3 selected" | How many are ticked. An item the search or the filter has hidden does not count and is not printed |
| **Clear** | Takes off every tick. It shows once something is ticked |
| **Preview labels** | Opens the sheet. It cannot be pressed with nothing ticked |

The sheet window shows a picture of each page and says how many stickers and pages there are, "8 to a page". The arrows move between pages.

| Button | What it does |
| --- | --- |
| **Close** | Goes back |
| **Save PDF** | Saves the sheet as a PDF file, named after the item's tag, or after how many labels there are |
| **Print** | Opens the sheet in a new tab, ready to print. If the browser will not open a tab, the file is saved instead |

Labels print in black on A4 paper, two across and four down, with lines to cut along. Each has the tag in large letters, the item's name, its code with the label number under it, and its brand, product and serial number. What is not written down is left off. An item with no tag says "NO CODE", and one with no brand, product or serial number says "Scan it in the app: Inventory, Scan" at the foot. If the picture cannot be made, the window says "The preview could not be drawn. The PDF can still be downloaded."

### The scanner and the scanned item

**Scan** opens the camera. What it reads and what it says are described in [Scanning a label](/screens/inventory-scan).

When an item has been scanned, or opened from a search, a sheet headed **Scanned** shows its name, tag and status, the count and cost of one for a consumable, and the same buttons as on its line in the register. Somebody who may not change it reads "You can see this item, but changing it is the team head's." If the item belongs to a different team, or has been deleted, the sheet says **"Not on this register"**. **Close** closes it. **Edit**, **Delete**, **QR** and **Paperwork** close it too, and open their own window. The other buttons leave it open, so the new status can be seen.

### History

Press an item's name and its history opens at the foot of the page, headed **History** and the item's name. The newest entry is first, and up to 50 are shown. Each has a coloured dot for the kind of entry, and says what happened, who did it and how long ago. A note, when there is one, is under it in quotation marks. **Close** closes the panel. With none, it says "Nothing recorded against this yet."

| Entry | When it is written |
| --- | --- |
| "Added to the register as" and its tag | The item was made. Its name at the time is the note |
| "Signed out" | It was signed out |
| "Returned" | It was booked back in |
| "Count 5 → 4" | The count was changed with **−1** or **+1** |
| Two statuses with an arrow between, such as "in_service → in_repair" | It went to repair, came back into service, or was retired. The statuses are written as the database holds them: `in_service`, `on_loan` (signed out), `in_repair`, `missing` and `retired` |
| "Verified in place" | A stock check was recorded |

History is written by the database, not by the page, and nobody can change or remove a single entry. If the account of whoever did it is gone, it says "Someone".

### Purchase requests and the wishlist

Below the register is what the team would like. It has two parts.

| Part | What is in it |
| --- | --- |
| **Purchase requests** | Wishes that have been sent to be bought and are not bought yet. "Each says how far it has got." It shows only when there is one |
| **Purchase wishlist** | Wishes nobody has sent yet, and under them what has been decided |

Each line gives the name and how many, how far it has got, who asked, the rough cost of one and of them all, why it is wanted, and a link to the product page if there is one. When it has been answered, it says who by. The top of each part adds up the money. An empty wishlist says "Nothing on the wishlist." Decided ones are folded away behind **Show what has been decided**, with a number, which then reads **Hide what has been decided**. Everybody on the page sees the **Purchase wishlist** heading, but the list is empty for somebody who may not read this team's wishes.

The badge on a line says how far it has got:

| Badge | What it means |
| --- | --- |
| **requested** (orange) | A wish nobody has answered |
| **declined** (red) | A wish that was turned down |
| **approved** (blue) | A wish agreed earlier, with no purchase request yet |
| **purchased** (green) | Bought without a purchase request |
| **Price check** | Sent, and with the person who checks the price |
| **Waiting for approval** | The price is checked and it waits for its second yes |
| **Being bought** (blue) | Approved, and with whoever buys it |
| **Bought** (green) | It has been bought |
| **Sent back** | The purchase request was not agreed as it was. It is corrected and sent again, or left, on [Purchase requests](/screens/purchase-requests) |

| Button | What it does | Who sees it |
| --- | --- | --- |
| **Add a wish** | Opens the wish form | `inv.purchase_ask` |
| **See the request** | Opens the request on [Purchase requests](/screens/purchase-requests) | Anybody who can see it, once it has been sent |
| **Turn into a purchase request** | Opens the longer form and sends it for approval | `inv.purchase_ask`. A declined wish can still be sent. For a wish already marked approved, `inv.purchase_decide` is needed too |
| **Decline** | Turns the wish down. It opens a line, **Why not?**, for a reason that can be left empty, and the button again sends the no. The reason is kept on the wish and shown after **Declined by (name)** under **Show what has been decided**. No message is sent | `inv.purchase_decide` |
| **Edit** | Opens the wish form again. Not there once the thing is bought | `inv.purchase_decide`, or whoever asked while it is unanswered |
| **Remove** | Asks first ("Remove … from the list?"), then removes the wish for good: "Asking again means filling the form in again." | `inv.purchase_decide`, or whoever asked while it is unanswered |

**Decline**, **Edit** and **Remove** are for a wish that has not been sent. Once it is a purchase request, it is changed, turned down and removed on [Purchase requests](/screens/purchase-requests).

#### The wish form

What is written here is what the register gets when the thing is bought.

| Box | Needed? | Limits |
| --- | --- | --- |
| **Kind** | Starts on Asset | Asset or Consumable. "An asset keeps its own tag; a consumable is counted and reordered." |
| **What is needed** | Yes | Up to 160 letters |
| **Category** | No | Only when the team has categories |
| **Tag word** | No | Up to 80 letters |
| **Brand** | No | Up to 120 letters |
| **Product / model** | No | Assets only, up to 160 letters |
| **Serial number** | No | Assets only, up to 120 letters. "If it is already known — otherwise fill it in when it arrives." |
| **Reorder at** | No | Consumables only, 0 to 50 |
| **How many** | Starts at 1 | 1 to 100 for an asset, 1 to 500 for a consumable |
| **Where it will live** | No | Up to 160 letters |
| **Roughly what one costs (optional)** | No | Pounds and pence |
| **Product page (optional)** | No | Has to start with `http://` or `https://` |
| **Why (optional)** | No | Up to 1,000 letters |

The button is **Add to the wishlist**, or **Save changes** when editing. The messages when something fails are "Could not send that request.", "Could not save those changes.", "Could not save that decision." and "Could not remove that request."

#### The purchase request form

**Turn into a purchase request** starts from what the wish says and asks for the rest.

| Box | Needed? | What it says when it is missing or wrong |
| --- | --- | --- |
| **What is needed** | Yes, up to 160 letters | "Say what is needed." |
| **How many** | A dial, 1 to 999 | |
| **Roughly what one costs, in pounds** | Yes, at least a penny. The whole request can be up to £1,000,000 | "Say roughly what one costs, like 149.99." or "That comes to more than £1,000,000. Check the price and how many." |
| **Who is paying** | Starts on **The church** | The other choice is **Self sponsored**: "You pay for it yourself and don’t want the money back." |
| **Detailed specification** | Yes, up to 3,000 letters. It starts with the wish's brand and model | "Describe exactly what is needed." |
| **Why it is needed** | Yes, up to 1,000 letters | "Say why it is needed." |
| **Link to it**, or **Shop or supplier** | One of the two. The shop can be up to 200 letters | "Give a link to it, or the name of the shop." or "A link starts with https://" |
| **Who will be responsible for it** | Yes. A person is found by name, and **Change** picks somebody else | "Choose who will be responsible for it." |
| **Where it will be kept** | Yes, up to 160 letters | "Say where it will be kept." |
| **Insurance or protection** | Yes, up to 1,000 letters | "Say what insurance or protection it needs, or that it needs none." |
| **Pictures or quotes** | No. **Add a picture or a quote** takes several, and the cross takes one off | A file that is "not a photo, a screenshot or a PDF", or a PDF "over 5 MB", is left out and named |

When something is missing, a box headed **Not sent yet** lists it all, and pressing a line goes to that box. If sending fails it says "The request was not sent. Try again." or the reason.

**Send request** sends it, and a note says "Request sent. It says who it goes to next." What happens after that is on [Purchase requests](/screens/purchase-requests).

### Export

The export window is the one described on [Inventory](/screens/inventory), with two differences. There are no teams to choose, and when the team has categories there is a **Shelf** menu: every shelf, one shelf, or **Uncategorised**. It starts from the filter and the search the page is showing.

## How it works

### How an item's status moves

```mermaid
flowchart TD
  A["Added to the register"] --> S["In service"]
  S -->|"Sign out"| O["Signed out"]
  O -->|"Book back in"| S
  S -->|"Repair"| R["In repair"]
  O -->|"Repair"| R
  R -->|"Back in service"| S
  S -->|"Mark missing"| M["Missing"]
  M -->|"Back in service"| S
  X -->|"Back in service"| S
  S -->|"Retire instead"| X["Retired"]
  O -->|"Retire instead"| X
  R -->|"Retire instead"| X
  X -->|"Delete for good"| D["Gone, with its history"]
```

A few rules the database holds:

- Only an asset can be signed out. A consumable's count is changed instead.
- An item that is already signed out, in repair, missing or retired cannot be signed out.
- A count cannot go below nought.
- **Sign out** always records the person pressing it.

### Tags and label numbers

Every item gets two codes when it is made.

| | Tag | Label number |
| --- | --- | --- |
| Looks like | `MED-MIC-0001` | `INV-000042` |
| Made from | The first three letters of the team's name, three letters or digits of the tag word (or of the name), and one more than the highest number still in that run | The next number in the whole church |
| Used for | Reading by people. It is the large text on the sticker | The printed code, the scanner and search |
| Can it change? | Not from this page | Never |
| Can it be used again? | Yes, if the item with the highest number in a run is deleted | No |

### From a wish to the register

```mermaid
flowchart TD
  A["Somebody adds a wish"] --> B{"What happens to it?"}
  B -->|"Decline"| C["Kept as declined"]
  C -->|"Wanted after all"| D
  B -->|"Turn into a purchase request"| D["Checked and approved, step by step"]
  D --> E["Bought"]
  E --> F["A reminder asks: does it go in the inventory?"]
  F -->|"Open"| G["Put it in from the request"]
  G --> H["A new item, with a tag and label number"]
  F -->|"Remind me later"| I["Asked again in a week"]
  F -->|"Dismiss"| J["Not asked again"]
```

When a bought request is put in the inventory, the new item takes the request's details. The cost of one is what was paid, divided by how many. Its link is the one the price check settled on, or else the one on the request. The reason given for wanting it becomes the item's notes.

### Value and attention

How value is counted, and what makes an item need attention, is the same as on [Inventory](/screens/inventory).

### More than one person at a time

While the page is on screen, a change made by somebody else appears without reloading. See [Live updates](/database/live-updates).

## What it tells people

Adding, editing, signing out, booking in, checking, repairing, retiring and deleting send **no** notification, email or phone message to anybody. They show on the register and, apart from edits, in the item's history. Adding or declining a wish sends nothing either.

Two things linked to this page do reach people:

| What | Who gets it | How |
| --- | --- | --- |
| A wish turned into a purchase request | Whoever checks its price gets a notification and an email. The person named as responsible gets a notification | See [Purchase requests](/screens/purchase-requests) |
| "Bought. Does it go in the inventory?" | The team's Head and Assisting Heads who have both `inv.items` and `inv.purchase_decide`. If there is nobody like that, the Owner | A reminder on the [Dashboard](/screens/dashboard) with **Open**, **Remind me later** and **Dismiss** |

**Remind me later** puts the question off for a week, for that person only. **Dismiss** stops it for the whole team. The request itself can still put the thing in the inventory afterwards.

## What is kept, and for how long

| What | How long | Can it be undone? |
| --- | --- | --- |
| An item | Until somebody deletes it, or its team is deleted | No |
| Its history | As long as the item | No |
| Its paperwork | The list goes with the item. An uploaded file goes from storage when it is removed in **Paperwork**, or after its item has gone, when Inventory is next opened by somebody who may change that team's items | No |
| A category | Until it is deleted. Its items stay | No |
| A wish | Until it is removed | No |
| A purchase request that made an item | It stays if the item is deleted later | |

No timed job clears any of this. When somebody's account is removed, anything signed out to them loses their name. The tables are in [Inventory in the database](/database/inventory) and [Purchases in the database](/database/purchases). The Owner's way to erase the church's records is [Erase data](/settings/erase-data).

**Export** is the way to keep a copy outside the app. See [Exports](/data/exports).

## Settings that change this page

| Setting | What it changes |
| --- | --- |
| [Access & Privileges](/settings/access-and-privileges) | `page.inventory`, `inv.items`, `inv.stock`, `inv.purchase_ask` and `inv.purchase_decide`, for each kind of person, each team and each named person |
| [Overwatch](/settings/overwatch) | Whether Overwatch can open the inventory |
| [Page by Page](/settings/page-by-page) | Lists what is kept for good and how large each upload may be. The 5 MB for a document is part of the app and is not a setting |

The categories belong to each team and are made on this page, not in Settings. The page has no settings of its own.

## When something goes wrong

| What you see | Why | What to do |
| --- | --- | --- |
| **"Team not found"** | The team was removed, the link is wrong, or it is not open to this person | **Inventory** goes to the list of teams. **Back to the Dashboard** goes home |
| "You can only sign out equipment belonging to your own team" | The person does not have `inv.stock` for this team | Ask the Team Head |
| "That item is already signed out" | Somebody else signed it out a moment ago | Look again. The register shows who has it |
| "That item is marked in_repair and cannot be signed out" (or missing, or retired) | Its status changed a moment ago | Look again. An item in repair, missing or retired needs **Back in service** first |
| "That item is not signed out" | It was already booked back in | Nothing to do |
| "Consumables are counted, not signed out — adjust the quantity instead" | A consumable cannot be signed out | Use **−1** |
| "That would take the count below zero" | There are none left to take | Correct the count with **Edit** if it is wrong |
| "Only the team head can change an item's status", or "a count" | The person does not have `inv.stock` for this team | Ask the Team Head, or give the right |
| "That item no longer exists" | It was deleted while the page was open | Nothing to do |
| "You don't have permission to do that." | The database refused the change | Check the person's rights |
| "Could not reach the server. Check your connection and try again." | No signal, or the server did not answer | Try again when there is signal |
| "No signal. This is waiting, and saves when the signal is back. Keep the app open." | A change was made with no signal | Keep the app open. A second note says "The signal is back, and what was waiting is saved.", or that it did not save and has to be tried again |

## Where it lives in the code

- `frontend/src/pages/InventoryPage.tsx`
- `frontend/src/components/InventoryCategoriesBar.tsx`
- `frontend/src/components/InventoryHistory.tsx`
- `frontend/src/components/ItemDocuments.tsx`
- `frontend/src/components/ItemQrDialog.tsx`
- `frontend/src/components/LabelSheetDialog.tsx`
- `frontend/src/components/QrScanner.tsx`
- `frontend/src/components/NumberDial.tsx`
- `frontend/src/components/PurchaseRequests.tsx`
- `frontend/src/components/PurchaseRequestForm.tsx`
- `frontend/src/components/ExportInventoryDialog.tsx`
- `frontend/src/components/ReminderBanner.tsx`
- `frontend/src/lib/inventory.ts`
- `frontend/src/lib/inventoryCategories.ts`
- `frontend/src/lib/itemLabelPdf.ts`
- `frontend/src/lib/qrLink.ts`
- `frontend/src/lib/purchaseRequest.ts`
- `frontend/src/lib/purchases.ts`
- `frontend/src/lib/reminders.ts`
- `frontend/src/lib/uploadLimits.ts`
- `frontend/src/lib/humanError.ts`
- `frontend/src/lib/heldSaves.ts`
- `frontend/src/lib/permissionMatrix.ts`
- `supabase/migrations/0006_inventory.sql`
- `supabase/migrations/0031_inventory_tracking.sql`
- `supabase/migrations/0065_where_it_came_from_and_what_we_still_need.sql`
- `supabase/migrations/0077_inventory_has_shelves.sql`
- `supabase/migrations/0138_inventory_reads_the_grid.sql`
- `supabase/migrations/0365_a_giving_reference_that_reads_well_and_labels_that_carry_a_number.sql`
- `supabase/migrations/0423_what_is_bought_is_asked_about_for_the_inventory.sql`
- `frontend/src/pages/InventoryGrouping.test.tsx`
- `frontend/src/components/InventoryCategoriesBar.test.tsx`
- `frontend/src/lib/inventory.test.ts`
- `frontend/src/lib/inventoryCategories.test.ts`
