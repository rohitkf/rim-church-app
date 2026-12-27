---
title: File rules
description: Every place the app keeps files, how big and of what kind a file may be, and exactly who may open, add, change and delete it.
sidebar:
  order: 4
---

Files are not kept in the database's tables. They are kept in **buckets**: named stores, each with its own limits and its own rules about who may do what. The tables only remember a file's path (its name inside the bucket).

There are ten buckets, holding about 10 MB between them. The free plan allows 1 GB.

## How a file is protected

Four things stand between a person and a file.

1. **The bucket is private or public.** Nine of the ten are private: an address typed into a browser opens nothing. Only the pictures of church events people can register for are public, because the page they are on is public.
2. **The row rules on files.** The database asks a rule before a file is opened, added, changed or deleted. These are the rules below.
3. **A blocked account reaches no files at all.** This rule stands over every other one. Whatever a person's role allows, if their account is blocked, they can open, add, change and delete nothing. Only the public pictures of events still show, as they do to anybody.
4. **The size and kind.** The bucket itself refuses a file that is too big or of the wrong kind, whatever the app says.

To show a private file, the app asks for a **signed link**: an address that works for a short time and then stops. The database checks the rule at the moment the link is made.

```mermaid
flowchart TD
  A["Somebody presses to open a file"] --> B{"Is the bucket public?"}
  B -->|"Yes, event pictures only"| Z["The picture opens"]
  B -->|"No"| C{"Is their account blocked?"}
  C -->|"Yes"| X["Refused"]
  C -->|"No"| D{"Does this bucket's rule let them see this file?"}
  D -->|"No"| X
  D -->|"Yes"| E["A link is made that works for a few minutes"]
  E --> Z
```

## All ten at a glance

| Bucket | What is in it | Size limit | Kinds | How long a link works |
| --- | --- | --- | --- | --- |
| `branding` | The church's logo and the app's icons | 2 MB | PNG, JPEG, WebP, SVG | An hour |
| `giving` | The QR picture on the Giving page | 2 MB | PNG, JPEG, WebP | An hour |
| `handbooks` | One handbook for each team | 10 MB | PDF, Word (`.docx`) | 5 minutes |
| `inventory-docs` | Invoices, insurance and warranties | 5 MB | PDF, PNG, JPEG, WebP, Excel (`.xlsx`) | 5 minutes |
| `expense-receipts` | Receipts and proof of payment on expense claims | 5 MB | PNG, JPEG, WebP, PDF | 5 minutes |
| `purchase-files` | Files on purchase requests | 5 MB | PNG, JPEG, WebP, PDF | 5 minutes |
| `guest-pastors` | Photos and papers of guest pastors | 10 MB | PNG, JPEG, WebP, PDF, Word (`.doc`, `.docx`) | An hour |
| `registration-images` | The picture at the top of an event | 2 MB | PNG, JPEG, WebP | Public, no link needed |
| `registration-proofs` | Receipts people send for their tickets | 5 MB | PNG, JPEG, WebP, PDF | 10 minutes |
| `avatars` | Nothing: no page puts up a profile picture | 2 MB | PNG, JPEG, WebP | Not used |

Four things can be done to a file: open it, add it, change it (put another file in place of this one) and delete it. Where a table below says **nobody** may change a file, a new file is added and the old one removed instead.

The Owner may do everything below, except where it says **nobody**. Where a right is named, "out of the box" says who has it before anybody changes [the grid](/access/the-grid).

## branding

The path is `logo/` or `icon/`, then a name made up at random each time, so an old picture is never shown from a browser's memory.

| Action | Who |
| --- | --- |
| Open | Anybody, signed in or not. The sign-in page shows the logo too |
| Add | Whoever may change the logo: the Owner and Admins out of the box (`settings.logo`) |
| Change | The same |
| Delete | The same |

A new logo is trimmed and scaled to 512 pixels before it is stored. If the setting cannot be saved, the picture just uploaded is taken away again. Once the new one is in place, the old one is deleted. The app's icons are drawn from the logo, as a set, and only the newest set is kept. See [App Logo](/settings/app-logo).

## giving

| Action | Who |
| --- | --- |
| Open | Whoever may open the [Giving](/screens/giving) page |
| Add, change, delete | Whoever may edit the Giving page: the Owner and Admins out of the box (`give.edit`) |

A new QR picture replaces the old, which is deleted.

## handbooks

The path is the team's id, then `handbook.pdf` or `handbook.docx`. The first part of the path is how the rule knows which team it belongs to.

| Action | Who |
| --- | --- |
| Open | Admins, Overwatch, and anybody on that team, its Head and its Assisting Heads |
| Add, change, delete | Whoever may edit that team: the Owner, Admins, and the team's own Head and Assisting Heads out of the box (`team.edit`) |

A team has one handbook. Uploading another takes the place of the first, and if the first was of the other kind it is deleted. The link on the [team's page](/screens/team-page) is made again every four minutes while the page is open, because it only lasts five.

## inventory-docs

The path is the team's id, the item's id, then the time and the file's own name.

| Action | Who |
| --- | --- |
| Open | Whoever may open the [Inventory](/screens/inventory) page |
| Add | Whoever may add and edit that team's items: the Owner, Admins, and the team's Head and Assisting Heads out of the box (`inv.items`) |
| Change | Nobody |
| Delete | The same people who may add |

When an item or a team is deleted, its files are removed quietly the next time one of those people opens [Inventory](/screens/inventory), up to 200 at a time and never one less than a day old.

A document can also be a link to somewhere else. Then nothing is stored here.

## expense-receipts

The path is the claim's id, then a name made up at random. A photo is made smaller before it is sent, to 1,600 pixels on its long side, which is still easy to read.

| Action | Who |
| --- | --- |
| Open any file of a claim, proof of payment included | Whoever may see that claim's bank details |
| Open the receipts | Everybody else who may see the claim. Proof of payment is left out, because it can show an account |
| Add | Whoever raised the claim, and whoever may see every claim. Not once the claim is closed or was not approved, and not past 30 files |
| Change | Nobody |
| Delete | Nobody while the claim is there. Files whose claim is gone for good: whoever gives the final approval (`claims.decide`) |

Who may delete a claim depends on where it has got to:

| Who | When |
| --- | --- |
| The Owner | At any time |
| Whoever raised it | While it is waiting, approved by the team, or has a question on it |
| Whoever gives the final approval: the Owner, Admins and Pastors out of the box (`claims.decide`) | Until it is paid or closed. Not a claim on the church's card once it is approved, and not one where the money is owed to them |

**Deleting a claim does not delete its files.** The claim goes to [Recently deleted](/data/recently-deleted) with its receipts in place, so it can be put back as it was. Once it leaves there for good, its files belong to nothing. They are removed quietly the next time somebody with `claims.decide` opens [Expense Claims](/screens/expense-claims), up to 200 at a time and never one less than an hour old.

## purchase-files

The path is the request's id, then a name made up at random. Photos are made smaller, as for claims.

| Action | Who |
| --- | --- |
| Open | Whoever may see the request (below) |
| Add a file that describes it | Whoever may ask for things for that team (`inv.purchase_ask`), while it is a wish, waiting for its price check, or sent back |
| Add proof of the price | Whoever is checking the price for the team, or the Owner, at that step |
| Add a receipt | Whoever buys (`buy.purchase`), once it is being bought or is bought |
| Change | Nobody |
| Delete | Whoever may delete the request at that moment. Files whose request has gone with its team: whoever may create teams (`team.create`) |

No request may have more than 20 files.

Who may see a [purchase request](/screens/purchase-requests):

- whoever asked for it, sent it, or is named as responsible for it
- whoever may ask for things or decide on wishes for that team. Out of the box that is the Owner, Admins, the team's members, its Head and its Assisting Heads for asking (`inv.purchase_ask`), and all of those but the members for deciding (`inv.purchase_decide`)
- whoever gives the second approval, once it has been sent: the Owner, Admins and Pastors (`buy.approve`)
- whoever buys, once it is being bought: the Owner and Admins (`buy.purchase`)
- the office, once it is bought: the Owner and Admins (`buy.office`)
- Overwatch, once it has been sent, where the page is open to them

Who may delete a request:

- the Owner, at any time
- a wish: whoever decides on the team's wishes (`inv.purchase_decide`), or whoever asked for it while nobody has answered
- a request waiting for its price check or sent back: whoever asked for it or sent it, as long as it has never had its second approval

Deleting a request deletes its files first, then the request. There is no Recently deleted for these.

## guest-pastors

| Path begins | What it is |
| --- | --- |
| `files/` and the pastor's id | Papers the church adds |
| `pastor/` and the pastor's id | The photo the church chose |
| `form/` and the form's own code | The photo a guest sends with their form |

| Action | Who |
| --- | --- |
| Open | Whoever keeps the guest directory: the Owner, Admins and Pastors out of the box (`guests.pastors`) |
| Add to the first two | The same, for a guest pastor who is in the directory |
| Add to the third | The guest, with no account, through their own [form's](/screens/guest-form) link while it is open. Pictures only, and fewer than five in all |
| Change | Nobody |
| Delete | Whoever keeps the directory |

Files that nothing points to any more, such as those of a guest pastor or a visit deleted for good, are removed the next time somebody who keeps the directory opens [Guest Pastors](/screens/guest-pastors), up to 200 at a time. A file is left alone for its first day, while it can still be put back from [Recently deleted](/data/recently-deleted), and while the visit whose form it came with is still to come.

## registration-images

The only public bucket. The picture is on a page anybody can open, so it can be seen by anybody.

| Action | Who |
| --- | --- |
| Open | Anybody |
| Add, change | Whoever may make and edit events: the Owner and Admins out of the box (`reg.manage` or `reg.edit`) |
| Delete | The same, and whoever may cancel and delete (`reg.cancel`) |

## registration-proofs

The path is the 12-character code of the registration, then a name made up at random.

| Action | Who |
| --- | --- |
| Open | Whoever works registrations: the office, and [Reception](/screens/reception) while it is not locked. Not somebody who is limited to certain events |
| Add | Anybody holding the registration's code, signed in or not. The registration has to stand, its payment has to be still owed or reported, the event must not be a draft, and there may be fewer than five files already |
| Change | Nobody |
| Delete | Whoever runs registrations (`reg.manage`) or may cancel them (`reg.cancel`): the Owner and Admins out of the box |

A receipt or event picture that nothing points to any more is removed when somebody who may delete them opens [Registrations](/screens/registrations). That covers a deleted event, a registration whose details have been removed for age, and a picture that was replaced. A file is left alone for its first day, in case it is still being attached, and up to 500 go at a time.

## avatars

It was made for profile pictures. No page in the app puts one up, and this bucket is empty. Its rules let anybody signed in open a file, and let a person add, change and delete files in a folder of their own. Whoever may edit other people's details may do so in any folder: the Owner and Admins out of the box (`people.edit_others`).

## How the rules are written

Each rule is one sentence of the database's own language, for one action on one bucket. A path beginning with an id, such as the team's or the claim's, is what lets the rule look up whose file it is. There are 38 rules: 37 that say who may, and the one that shuts out blocked accounts.

A file is always removed through the file service and never by deleting its row in the database, because the row alone going would leave the file behind. This is why some clearing up happens when a page is opened and not in a [timed job](/database/timed-jobs).

If file storage passes 80% of the 1 GB, whoever looks after [App Health](/settings/app-health) is told. See [What grows](/data/what-grows) for how fast each bucket fills.

## Source files

- `frontend/src/lib/uploadLimits.ts`
- `frontend/src/lib/expenses.ts`
- `frontend/src/lib/purchases.ts`
- `frontend/src/lib/guestPastors.ts`
- `frontend/src/lib/registrations.ts`
- `frontend/src/lib/appLogo.ts`
- `frontend/src/lib/appIcon.ts`
- `frontend/src/lib/handbookFile.ts`
- `frontend/src/lib/useHandbookUrl.ts`
- `frontend/src/components/AppLogoCard.tsx`
- `frontend/src/components/HandbookUploadModal.tsx`
- `frontend/src/components/ItemDocuments.tsx`
- `frontend/src/components/GivingSettingsCard.tsx`
- `supabase/migrations`
