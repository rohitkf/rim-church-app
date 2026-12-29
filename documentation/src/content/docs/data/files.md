---
title: Files
description: Every place the app keeps uploaded files, what may go in, who can see it, and when a file is deleted.
sidebar:
  order: 3
---

Everything somebody uploads to the app, such as a receipt, a picture or a handbook, is kept in **file storage**, beside the database. The database only holds the file's address and what it belongs to.

File storage is divided into **buckets**. A bucket is a named folder with its own size limit, its own list of allowed kinds of file, and its own rules about who may open, add and remove files.

The app has ten buckets.

| Bucket | What is in it | Largest file | Kinds of file | Public? |
|---|---|---|---|---|
| `branding` | The church's logo and the app's icons | 2 MB | PNG, JPEG, WebP, SVG | No: no plain address, but everybody may see it |
| `giving` | The QR picture on the Giving page | 2 MB | PNG, JPEG, WebP | No |
| `handbooks` | One handbook for each team | 10 MB | PDF, Word (`.docx`) | No |
| `inventory-docs` | Invoices, insurance, warranties and other papers about an inventory item | 5 MB | PDF, PNG, JPEG, WebP, Excel (`.xlsx`) | No |
| `expense-receipts` | Receipts on expense claims, and proof that a claim was paid | 5 MB | PNG, JPEG, WebP, PDF | No |
| `purchase-files` | Pictures, price checks and receipts on purchase requests | 5 MB | PNG, JPEG, WebP, PDF | No |
| `registration-images` | The picture on a registration event | 2 MB | PNG, JPEG, WebP | **Yes** |
| `registration-proofs` | Proof of payment sent by somebody with an event ticket | 5 MB | PNG, JPEG, WebP, PDF | No |
| `guest-pastors` | Photos of guest pastors, and files about them and their visits | 10 MB | PNG, JPEG, WebP, PDF, Word (`.doc`, `.docx`) | No |
| `avatars` | Profile pictures. Empty: no page puts one up | 2 MB | PNG, JPEG, WebP | No |

The size limit and the list of kinds are held by the storage itself, which refuses anything else. The page checks as well before it sends, so that a person gets a clear message.

[What grows](/data/what-grows) shows how much room each bucket takes. [Rules for files](/database/file-rules) gives the same rules table by table, for a developer.

## How a file travels

```mermaid
flowchart TD
  A["Somebody chooses a file"] --> B{"The right kind?"}
  B -- "No" --> C["The page says what is wrong"]
  B -- "Yes" --> D["Some photos are made smaller on the phone"]
  D --> L{"Small enough?"}
  L -- "No" --> C
  L -- "Yes" --> E{"Do the storage rules allow this person?"}
  E -- "No" --> F["Refused"]
  E -- "Yes" --> G["Kept in its bucket"]
  G --> H["The database notes its address"]
  H --> I["Somebody who may see it opens it"]
  I --> J["The app asks for a signed link, except for event pictures"]
  J --> K["The link opens the file, then runs out"]
```

## Rules for every bucket

- **The Owner may always do everything.** The tables below name the others.
- **A blocked account can open, add, change and delete nothing**, in any bucket. Only an event picture still opens for them by its public address, as it does for everybody. The Owner can never be blocked in this way.
- **The rules are kept by the storage and not only by the page.** Hiding a button is never the only thing that stops somebody.
- **"Out of the box"** means how a new church starts. Every right named here can be given or taken away in [Settings › Access & Privileges](/settings/access-and-privileges), except from the Owner.

## Signed links

Only one bucket, `registration-images`, has plain web addresses. For every other file the app asks the storage for a **signed link** each time. A signed link is a web address with a stamp in it that says which file it opens and until when. The storage gives one only to somebody the rules allow to see the file. After its time the link stops working.

| File | The link works for |
|---|---|
| Receipts, proof that a claim was paid, purchase files | 5 minutes |
| Handbooks, inventory documents | 5 minutes |
| Proof of payment for an event ticket | 10 minutes |
| The logo, the icon preview, the Giving QR picture | 1 hour |
| Guest pastors' photos and files | 1 hour |
| Event pictures | No link needed: they have a plain address that does not run out |

The team's page asks for a new link to the handbook every 4 minutes while it is open. For the logo, the QR picture and guest pastors' photos, a link older than 30 minutes is replaced the next time the picture is needed. For a receipt, a document or a guest pastor's file, a new link is made each time somebody opens it.

:::caution
Until it runs out, a signed link opens the file for whoever has it. Do not pass on a link to a receipt or a proof of payment. Send the person to the page in the app, where the rules are checked.
:::

## How pictures are made smaller

A photo from a phone is often 3 to 10 MB. For the uploads below the app makes it smaller on the phone or computer itself, before anything is sent. That saves room, and it saves mobile data for the person sending it.

### Photos of receipts, purchases and guest pastors

1. The longest side becomes 1,600 pixels at most. A smaller picture is never made larger.
2. Clear (see-through) parts get a white background.
3. It is saved as a JPEG at 82% quality, which is still easy to read.
4. If the result is not smaller than the original, the original is sent.

The size limit is checked **after** this, so a photo of 9 MB is normally accepted where the limit is 5 MB. The photo a guest pastor sends with their form, and proof that a claim was paid, are treated the same way.

### The logo and the icons

Here the 2 MB limit is checked **first**, on the file as it was chosen. Then the empty edge round the logo is trimmed away. Only a clear (see-through) edge counts as empty: a white one is kept. The logo is fitted into 512 by 512 pixels, never made larger, and saved as a PNG, also when it came as an SVG. The app's icons are then drawn from it at 512 and 192 pixels, a 512 pixel one with room round it for phones that cut icons into a shape, and a 180 pixel one for iPhones. A see-through logo is put on white, or on black when the logo itself is light.

### What is sent as it is

| File | Why it matters |
|---|---|
| PDF, Word and Excel files | A long scan can be large. Save it at a lower quality first if it is refused. |
| Event pictures | Must already be under 2 MB |
| The Giving QR picture | Must already be under 2 MB. A QR code must stay sharp to be scanned. |
| Proof of payment for an event ticket | Must already be under 5 MB. A screenshot is enough. |
| Pictures added to an inventory item | Must already be under 5 MB |

## Each bucket in detail

### The logo and icons: `branding`

| | |
|---|---|
| Who can see it | Everybody, signed out too, because the logo is on the sign-in page |
| Who can add, change or remove it | Whoever holds `settings.logo`. Out of the box: Admin |
| Where in the app | [Settings › App Logo](/settings/app-logo) |

| Message | Why |
|---|---|
| **That file is too big** | Over 2 MB. It gives the file's name and size and the limit, and has the button **Pick another** |
| **That is not an image this app can draw.** | Another kind of file |

**When it is deleted:** at once, when the logo is replaced or removed. The question before removing it is **Remove the app logo?** The app then draws its own mark. Each new logo gets a new name, so no phone goes on showing the old one from its memory. The icons are made by the browser of somebody who may change the logo, and older sets of icons are then removed.

The icons a phone shows on its home screen are handed out by two small web functions, which read them from this bucket.

### The Giving QR picture: `giving`

| | |
|---|---|
| Who can see it | Whoever can open the Giving page (`page.giving`). Out of the box: every member of the church |
| Who can add, change or remove it | Whoever holds `give.edit`. Out of the box: Admin |
| Where in the app | [Giving](/screens/giving) shows it. [Settings › Giving](/settings/giving) changes it |

| Message | Why |
|---|---|
| **A PNG, JPEG or WebP picture, please.** | Another kind of file |
| **That picture is over 2 MB.** | Too large |

**When it is deleted:** at once, when it is replaced or removed. The question **Remove the QR picture?** says: "It comes off the Giving page and the file is deleted."

### Team handbooks: `handbooks`

| | |
|---|---|
| Who can see it | The team's own members, its Team Head and Assisting Head, Admin and Overwatch |
| Who can add, change or remove it | Whoever holds `team.edit` for the team. Out of the box: Admin for every team, Team Head and Assisting Head for their own |
| Where in the app | The [team's page](/screens/team-page) |

Each team has one handbook, a PDF or a Word document.

| Message | Why |
|---|---|
| **That file type isn’t allowed — upload a PDF or a Word .docx.** | Another kind of file, the older Word `.doc` included |
| **That file is empty.** | The file has nothing in it |
| **That file is `<size>` — the limit is 10 MB.** | Too large |

**When it is deleted:** at once, when it is removed on the team's page. The question is **Remove this handbook?**, with the button **Yes, remove**. A new handbook takes the place of the old one, also when one was a PDF and the other is a Word document.

### Inventory documents: `inventory-docs`

| | |
|---|---|
| Who can see it | Whoever can open the Inventory page (`page.inventory`). Out of the box: Admin, Team Head, Assisting Head and Team Member. Overwatch too, unless Inventory is closed to them in [Settings › Overwatch](/settings/overwatch) |
| Who can add or remove it | Whoever holds `inv.items` for the team. Out of the box: Admin for every team, Team Head and Assisting Head for their own |
| Where in the app | The item's page in [Inventory](/screens/inventory-team) |

Each document is marked **Invoice / receipt**, **Insurance**, **Warranty** or **Other**. A document can also be a web link. Then no file is kept here, only the address.

| Message | Why |
|---|---|
| **That file type is not accepted — PDF, image or spreadsheet only.** | Another kind of file |
| **That file is over 5 MB.** | Too large |
| **Could not open that document.** | No link could be made for it |
| **A link needs to start with http:// or https://** | A web link was typed another way |

**When it is deleted:** at once, after the question **Remove this document?** The question says: "The file is deleted from storage as well as from the item." When the item or its team is deleted, the file is cleared a little later (see [Clearing up](#clearing-up)). A document cannot be changed in place. Remove it and add the new one.

### Receipts and proof of payment on claims: `expense-receipts`

| | |
|---|---|
| Who can see a receipt | Whoever may read the claim: the person who raised it, whoever holds `claims.handle` or `claims.decide`, whoever approves it first while it waits for them, and whoever approved it |
| Who can see the proof that it was paid | The person who raised the claim, and whoever holds `claims.handle` or `claims.decide`. Out of the box: Admin has both, Pastor has `claims.decide` |
| Who can add a receipt | The person who raised the claim, and whoever holds `claims.handle` or `claims.decide`. Not once the claim is rejected or closed |
| Who can add proof of payment | Whoever holds `claims.handle` or `claims.decide`, once the claim is approved or paid. Nobody but the Owner can do it on a claim they raised or are owed. Not on a claim the church's card paid |
| Who can remove the files | The app has no button for taking one file off a claim. The files go with the claim |
| Where in the app | [Expense Claims](/screens/expense-claims) |

| Limit | Number |
|---|---|
| Files on one item, when the claim is sent | 5 |
| Files on the whole claim, when it is sent | 25 |
| Files on one claim in all, with those added later | 30 |

A file on a claim cannot be written over. This keeps the evidence as it was when the claim was approved.

| Message | Why |
|---|---|
| **`<name>` is not a photo, a screenshot or a PDF.** | Another kind of file |
| **`<name>` is over 5 MB.** | Still too large after being made smaller |
| **Send up to 25 receipts with one claim: add the rest from the claim once it is sent.** | More than 25 files on a new claim |

**When it is deleted:** not when the claim is paid or closed. The receipts stay as long as the claim does. The person who raised a claim can delete it until it is approved or turned down. Whoever holds `claims.decide` can delete it until it is paid or closed, or only until it is approved if the church's card paid or it is self sponsored, and never a claim they are owed themselves. After that only the Owner can. A deleted claim goes to [Recently deleted](/data/recently-deleted) with its files untouched, so that it can be put back whole. It stays there for 30 days, or until somebody deletes it there for good. The church can change the 30 days in [Settings › General](/settings/general). Once it leaves there, its files are cleared (see [Clearing up](#clearing-up)).

### Files on purchase requests: `purchase-files`

| | |
|---|---|
| Who can see it | Whoever may read the request |
| Who can add a picture or detail | Whoever holds `inv.purchase_ask` for the team, until the price is checked, and again if it is sent back |
| Who can add a price check | The people asked to check the price for the team, and the Owner, at that step |
| Who can add a receipt | Whoever holds `buy.purchase`, once it is being bought or is bought |
| Who can remove the files | Whoever may delete the request. The app has no button for taking one file off, so they go together |
| Where in the app | [Purchase Requests](/screens/purchase-requests) |

These people may read a request:

- the person who asked, the person who sent it, and the person responsible for it
- whoever holds `inv.purchase_ask` for the team. Out of the box: Admin, and the team's Team Head, Assisting Head and Team Members
- whoever holds `inv.purchase_decide` for the team. Out of the box: Admin, and the team's Team Head and Assisting Head
- once it is sent, whoever holds `buy.approve`. Out of the box: Admin and Pastor
- once it is being bought, whoever holds `buy.purchase`. Out of the box: Admin
- once it is bought, whoever holds `buy.office`. Out of the box: Admin
- once it is sent, Overwatch, unless Purchase Requests is closed to them

One request holds 20 files at most. The messages are the same as for receipts.

**When it is deleted:** at once, with the request. When a whole team is deleted, the files of its requests are cleared a little later (see [Clearing up](#clearing-up)). A purchase request does not go to Recently deleted. Once the price has been checked and approved for the team, only the Owner can delete the request.

### Event pictures: `registration-images`

| | |
|---|---|
| Who can see it | **Everybody**, with no sign-in |
| Who can add or change it | Whoever holds `reg.manage` or `reg.edit`. Out of the box: Admin |
| Who can remove it | The same people, and whoever may delete the event (`reg.cancel`). Out of the box: Admin |
| Where in the app | The [event editor](/screens/registration-editor) |

This is the only public bucket. The form for an event is open to anybody with its link, and the picture is on it.

:::caution
Put nothing private in an event picture. Its address is public and does not run out.
:::

A larger file gets the message **That picture is over 2 MB. Choose a smaller one.**

**When it is deleted:** with the event. It stays for as long as the event is in the app, also after the event is over. A picture that was changed or taken off is cleared later (see [Clearing up](#clearing-up)).

### Proof of payment for tickets: `registration-proofs`

| | |
|---|---|
| Who can see it | Whoever works with registrations or at the door. Out of the box: Admin, and Pastor, who can open it but not remove it. Not somebody whose work at Reception is limited to certain events. Somebody who only works at the door cannot while Reception is locked |
| Who can add it | The person with the ticket, from the ticket's own page and without signing in |
| Who can remove it | Whoever holds `reg.manage` or `reg.cancel`. Out of the box: Admin |
| Where in the app | The [ticket](/screens/ticket) sends it. The [event's page](/screens/registration-event) shows it |

A proof can be sent only while the ticket is confirmed and its payment is still awaited or being checked. One ticket holds 5 files at most.

| Message | Why |
|---|---|
| **A screenshot (PNG, JPEG or WebP) or a PDF, please.** | Another kind of file |
| **That file is over 5 MB. A screenshot of the receipt is enough.** | Too large |

Only the newest file belongs to the ticket. When another one is sent, the one before it is cleared later (see [Clearing up](#clearing-up)).

The person who sent it cannot open it again from the ticket. Only the church can.

**When it is deleted:** with the event, or from 90 days after the event's last date, when the personal details on its registrations are cleared. Somebody still owed a refund keeps theirs until it is marked as sent. The file itself goes in the same night, or the next. The church can change the 90 days in [Settings › Page by Page](/settings/page-by-page).

### Guest pastors: `guest-pastors`

| | |
|---|---|
| Who can see it | Whoever holds `guests.pastors`. Out of the box: Admin and Pastor |
| Who can add it | The same people. A guest can also send a photo of themselves with their own form |
| Who can remove it | Whoever holds `guests.pastors` |
| Where in the app | [A guest pastor's page](/screens/guest-pastor) and the [guest's form](/screens/guest-form) |

One pastor can have up to 200 files. Through their own form, a guest can send pictures only, 5 at most, and only while the form is open: to the last day of the visit, or for 180 days when no dates are set. The church's open link, for guests who are not in the directory yet, takes no photo.

| Message | Why |
|---|---|
| **Choose a photo: a JPEG, a PNG or a WebP picture.** | The photo is another kind of file |
| **That photo is over 10 MB.** | The photo is too large |
| **`<name>` is not a picture, a PDF or a Word document.** | The file is another kind |
| **`<name>` is over 10 MB.** | The file is too large |

If a guest's photo cannot be sent, their form still goes in without it, and the page tells them so.

**When it is deleted:** a file taken off by hand goes at once. The app asks first and says: "It is deleted for good." When a pastor or a visit is deleted, it goes to [Recently deleted](/data/recently-deleted) for 30 days with its files, and the files are cleared after that. A photo that was changed or taken off is cleared later too.

### Profile pictures: `avatars`

This bucket is ready but empty. The app has no screen that uploads a profile picture, and shows a person's initials.

| | |
|---|---|
| Who can see it | Anybody signed in |
| Who can add, change or remove it | Each person their own, and whoever holds `people.edit_others`. Out of the box: Admin |

As a safety rule the app shows a person's picture only when it comes from the app's own storage, never from another website.

## Clearing up

The database cannot delete a file by itself. It can only say which files no longer belong to anything. So some files are cleared in two steps: the database names them, and the browser of somebody with the right to remove them does it quietly when they open a certain page. Nobody has to press anything.

| Files | Cleared when this page is opened | By whom | How old a file must be |
|---|---|---|---|
| Receipts of claims that are gone | [Expense Claims](/screens/expense-claims) | Whoever holds `claims.decide` | 1 hour |
| Pictures and payment proofs that were replaced or whose event is gone, and proofs whose details are cleared | [Registrations](/screens/registrations), and every night by itself | Whoever may manage or delete registration events | 1 day |
| Files of guest pastors and visits that are gone, and photos that were replaced | [Guest Pastors](/screens/guest-pastors) | Whoever holds `guests.pastors` | 1 day |
| Papers, handbooks and purchase request files whose item, team or request is gone | [Inventory](/screens/inventory) | Whoever may change that team's items or edit the team. For the files of a deleted team, whoever may create teams | 1 day |

The age is there so that a file somebody is sending at that very moment is not taken for a stray one. Each visit clears up to 200 files, or 500 for registrations. The next visit does the rest.

Opening the page in [a preview](/access/previews) clears nothing for claims, guest pastors and Inventory.

If nobody with the right opens the page for a while, the files simply wait. They stay as private as before.

### When each file goes, at a glance

| What | Deleted |
|---|---|
| Logo, icons, Giving QR picture, handbook | When it is replaced or removed |
| Inventory document | When it is removed, or after its item is deleted |
| Purchase request's files | With the request, at once |
| Claim's receipts | After the claim has been in Recently deleted for 30 days |
| Event picture | With the event, or after it is replaced |
| Payment proof for a ticket | With the event, or 90 days after it, or after another one is sent |
| Guest pastor's file | At once by hand, or 30 days after the pastor or visit is deleted |

The 30 days and the 90 days are what the app starts with. The church can change both.

## Copies outside the app

Some files also leave the app by email.

- An email about a claim or a purchase can carry the receipts, up to 10 MB in one email.
- A claim can be sent as one PDF with its receipts inside, up to 12 MB of receipts.
- An export can be emailed to any address by whoever holds `app.email_exports`, up to 10 MB. See [Emailing a file](/data/exports#emailing-a-file).
- What does not fit in an email about a claim or a purchase is left out. The email or the PDF says how many files that is, and they stay in the app.

A copy in somebody's inbox is not in the app's storage. It takes none of its room, and the app cannot delete it. See [Emails](/messages/emails).

## Seeing the limits in the app

[Settings › Page by Page](/settings/page-by-page) lists the limits for the logo, the Giving QR picture, handbooks and inventory documents under **The app itself**, in the part **Uploads and the app’s own logs**. They are shown for information and cannot be changed there, since they are set on the buckets.

[Settings › App Health](/settings/app-health) shows how full the storage is as a whole, and the app warns at 80%. [What grows](/data/what-grows) explains the warning and what to do.

## Where this is in the code

- `frontend/src/lib/uploadLimits.ts`
- `frontend/src/lib/expenses.ts`
- `frontend/src/lib/purchases.ts`
- `frontend/src/lib/guestPastors.ts`
- `frontend/src/lib/registrations.ts`
- `frontend/src/lib/giving.ts`
- `frontend/src/lib/logoImage.ts`
- `frontend/src/lib/appLogo.ts`
- `frontend/src/lib/appIcon.ts`
- `frontend/src/lib/useAppIconSync.ts`
- `frontend/src/lib/handbookFile.ts`
- `frontend/src/lib/useHandbookUrl.ts`
- `frontend/src/lib/trustedImage.ts`
- `frontend/src/components/AppLogoCard.tsx`
- `frontend/src/components/GivingSettingsCard.tsx`
- `frontend/src/components/HandbookUploadModal.tsx`
- `frontend/src/components/ItemDocuments.tsx`
- `frontend/src/components/PurchaseFiles.tsx`
- `frontend/src/components/KeptOnPurpose.tsx`
- `frontend/src/components/ExpenseClaimForm.tsx`
- `frontend/src/pages/TicketPage.tsx`
- `frontend/src/pages/RegistrationEditorPage.tsx`
- `frontend/api/manifest.js`
- `frontend/api/app-icon.js`
- `supabase/functions/push-notify/index.ts`
- `supabase/migrations/0132_supabase_logs_and_upload_limits.sql`
- `supabase/migrations/0244_registration_events_anybody_can_sign_up_for.sql`
- `supabase/migrations/0247_reception_at_the_door.sql`
- `supabase/migrations/0287_a_message_to_the_organisers_and_files_that_leave_with_the_event.sql`
- `supabase/migrations/0343_a_claim_for_what_was_spent.sql`
- `supabase/migrations/0359_a_recycle_bin_for_thirty_days.sql`
- `supabase/migrations/0366_a_directory_of_guest_pastors.sql`
- `supabase/migrations/0417_a_wish_becomes_a_purchase_request.sql`
