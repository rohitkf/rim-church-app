---
title: Guest Pastors
description: The directory of everybody who has come to minister or is coming, with a timeline of every visit, the totals, and an open link for registering.
sidebar:
  order: 42
---

Guest Pastors is the church's own record of the people who come to minister: who they are, when they came, what they spoke at and what they were given. It is for the few who host guests. The address is `/guest-pastors`. In the menu it is **Guest Pastors**, in the group **People & Guests**.

There are two more pages to it. Each pastor has [a page of their own](/screens/guest-pastor), where visits are kept. A pastor fills in [the guest form](/screens/guest-form) from a link, without an account.

## Who can open it

| Person | Out of the box | How it is decided |
|---|---|---|
| Owner | Yes | Always |
| Admin | Yes | A cell that starts at Yes. The Owner can take it away |
| Overwatch | No | A cell that can be given |
| Pastor | Yes | A cell that starts at Yes and can be taken away |
| Team Head | No | A cell that can be given |
| Assisting Head | No | A cell that can be given |
| Team Coordinator | No | A cell that can be given |
| Team Member | No | A cell that can be given |
| Church Member | No | A cell that can be given |

- The right is `guests.pastors`, called **Keep the guest pastors directory**. It opens the page and allows everything on it. There is no "look but not change". These pages call somebody who has it a **keeper**.
- The church can change it in [Settings › Access & Privileges](/settings/access-and-privileges), under **Guest pastors**. It can also be given to one team or one person by name, with an end date if wanted. The grid says of it: "It is personal, so it is for the few who host guests."
- The page has no level of its own to choose. Only the right opens it.
- The database enforces it. Without the right it hands over no pastors, visits, money, files or emails, and refuses every change. The files are held back in the same way.
- An account that is blocked has no rights at all.

## Who can do what

"With the right" means No out of the box, and Yes once `guests.pastors` is given.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Decided by |
|---|---|---|---|---|---|---|---|---|---|---|
| Read the directory, the timeline and the overview | Yes | Yes | With the right | Yes | With the right | With the right | With the right | With the right | With the right | `guests.pastors` |
| Add a pastor | Yes | Yes | With the right | Yes | With the right | With the right | With the right | With the right | With the right | `guests.pastors` |
| Approve somebody who registered through the open link | Yes | Yes | With the right | Yes | With the right | With the right | With the right | With the right | With the right | `guests.pastors` |
| Turn the open link on, replace it, turn it off | Yes | Yes | With the right | Yes | With the right | With the right | With the right | With the right | With the right | `guests.pastors` |
| Put back a removed pastor or visit, or delete it for good | Yes | Yes | With the right | Yes | With the right | With the right | With the right | With the right | With the right | `guests.pastors` |
| See expense claims for a guest in the overview | Yes | If they may read claims | If they may read claims | If they may read claims | If they may read claims | If they may read claims | If they may read claims | If they may read claims | If they may read claims | The rules of [Expense Claims](/screens/expense-claims) |

Somebody signed out can do none of this. With the open link they can send the form, and nothing else.

## What is on the page

### The top

| What you see | What it does |
|---|---|
| **Guest Pastors**, and **Everybody who has come to minister, or is coming: who they are, and a record of each visit. Only the people who keep this directory see it.** | The heading |
| **+ Add a guest pastor** | Opens the sheet for a new pastor |
| Three dots | A menu with one entry, **Recently removed**. Under it, **Nothing waiting** or **Put back, or delete for good**, with a count of what is waiting |
| **Directory**, **Timeline**, **Overview** | Three ways to see the same record |

The tab, and the pastors picked on the timeline, are kept in the address (`?tab=timeline&who=...`). So a link can open the timeline of one pastor. Changing tab does not add a step to the browser's Back button.

While the page loads there are three grey bars. If it cannot load, there is a message with **Try again** and **Dashboard**.

### Waiting for you

An orange box at the top of the directory, shown only when somebody has registered through the open link and nobody has looked at it yet.

- **One registration is waiting for you**, or **3 registrations are waiting for you**.
- **They came through the open link. Open one to see what they sent; approve it into the directory, or remove it from its page.**
- For each: the name, which opens their page, then their church, place, email and phone, or **No details given**, then the visit.
- **Approve** puts them in the directory. The message is **`{name}` is in the directory.** They are sent nothing. If it fails, it says why, such as **That registration is no longer waiting.** when another keeper was first, or **That did not go through.**

Until they are approved they are in no list, timeline or total.

### Directory

| What you see | What it does | When |
|---|---|---|
| Search box, **Search by name, church, place…** | Narrows the list by name, title, home church, place, email or main phone number. Accents and small slips are forgiven, and a number is found however it is spaced. The order of the list does not change. Under it, how many were **found**, or **Nobody matches that.** A cross empties the box | There is anybody in the directory |
| A card for each pastor | Opens [their page](/screens/guest-pastor) | |
| **Nobody is in the directory yet.** and **Add a guest pastor, then a visit. A visit that is still to come gets a link to send them: they fill in the church’s guest form without an account, and it lands on their visit here.** | | The directory is empty |

A card has the photo, or two initials, then the name with its title, the church, and the place or **Home church not written down**. Under that is one line about the visit that matters most:

| Line | Meaning |
|---|---|
| **Here now**, with the days and what for | Today is one of the days |
| **Coming**, with the days | The next visit still to come |
| **Coming, days to be said** | A visit is written down and the pastor is being asked for the days |
| **Last here**, with the days | Every visit is over |
| **No visits written down yet** | |

With more than one visit, the count is added, such as **· 3 visits**. An orange label shows when something needs somebody:

- **May be in here twice**: a form gave the same email or phone as another entry.
- **Form not back yet**: a visit that is not over has no form.

The order is: whoever is here now, then those coming, soonest first and undated last, then those who have been, latest first, then those with no visits, by name.

### Open registration link

At the foot of the directory. It is one link for pastors the church has not added. It is off until somebody turns it on. The card is left out while its state is loading or if it could not be read.

**Off.** **Off. Turn it on for one link a pastor you have not added can register through: they fill in the guest form themselves, and nothing joins the directory until you approve it.** The button is **Turn it on**, and the message **The open link is on.**

**On.** **One link for a pastor you have not added: they fill in the guest form themselves, and wait here until you approve them. For somebody already in the directory, send the link on their visit instead.** Then the address, and:

| Button | What it does | Asks first | Message |
|---|---|---|---|
| **Copy the link** | Puts it on the clipboard | No | **The open link is copied.** or **This browser would not copy it. Select the link above and copy it by hand.** |
| **Open the link** | Opens the form in a new tab | No | |
| **Replace it** | Makes a new link. The old one stops at once | **Replace the open link?** **The link you have shared stops working at once, and a new one takes its place. Anybody already waiting stays in the list.** | **A new open link is ready. The old one no longer works.** |
| **Turn it off** | Closes it | **Turn the open link off?** **Nobody can register through it until you turn it on again, which makes a new link. Anybody already waiting stays in the list.** | **The open link is off.** |

### Timeline

Every visit of everybody in the directory on one line down the page.

| Control | What it does |
|---|---|
| **Newest first**, **Oldest first** | The order. It starts on newest first and is not remembered |
| **Whose visits**: **Everybody**, then a button for each pastor | Narrows it to the pastors pressed. Several can be on at once. Pressing one again takes it off |
| **Find a pastor…** | Narrows the buttons. Shown when there are more than ten pastors, with how many are **shown** |
| A summary line | How many visits, by how many pastors, and what was given |

Each visit has its first day and its year at the side, or **…** and **no days yet**. A marker, **Today**, with the date, stands between what is coming and what has been. It shows only when there is something on both sides. The line and its dots are green for the visits that have begun, and the dot moves for one that is on now. A dot is orange when a visit is coming without its form, and grey when a visit is coming and its form is in. On the card:

- the photo and name, which opens their page
- a label, **Here now** in green or **Coming** in blue
- what it was for, the days, how many days if more than one, their church and place
- the services they spoke at, each with its day and topic
- what was given, and what for, such as "£20 given · Travel £20"
- **Form not back yet**, in orange, when the visit is not over and has no form

**Empty:** **No visits are written down yet.** and **Add a visit on a pastor’s page, and it is on the timeline from then on: past visits as well as ones still to come.**

### Overview

The same record added up.

| Part | What it shows |
|---|---|
| **Now and next** | Who is **Here now** and who is **Next**, with the days, how far off it is and what for. Or **Nobody is here, and nobody is booked to come.** Under it, how many visits still to come have no form back yet |
| **Totals** | A choice of **All time** or one year, then **Given** (with the amount for each visit), **Visits**, **Pastors**, **Services spoken at** and **Days hosted** |
| **What it was for** | Honorarium, Travel, Accommodation, Meals, Gift and Other, each with its amount, a bar and a percentage. Only the ones with something in them show. With none: "Nothing given is written down for all time.", or for the year chosen |
| **Year by year** | A line for each year, oldest first, with its visits, a bar and what was given. **Pick a year to see its totals; pick it again for all time.** |
| **Pastor by pastor** | A line for each pastor: what was given, visits, services, first and last time here, and a **Timeline** button that opens theirs. Under **All time** it also has what is coming, and lists pastors who have not been yet. The name opens their page. In order of **Most given**, **Most visits**, **Latest visit** or **Name**. With nobody: "Nobody came in 2025." |

**These add up the visits that have begun; money is counted in the year of the visit it was for.** Money and visits still to come are said in a sentence of their own.

Expense claims for a guest are never mixed into **Given**. They are said apart, such as "£20 more through claims", by the date the money was spent, and only claims that are paid or closed. Somebody who may not read claims sees none.

**Empty:** **Nothing to add up yet.** and **Once a visit is written down, with what was given on it, the sums are here.**

The year and the order are not remembered.

### Add a guest pastor

A sheet headed **Add a guest pastor**.

| Field | Kind | Needed | Limit | Notes |
|---|---|---|---|---|
| **Title** | Text | No | 30 | Shows "Pastor" as an example |
| **Name** | Text | Yes | 2 to 120 letters | **A guest pastor needs a name.** |
| **Email** | Email | No | 254 | **Where their form link is sent.** A wrong one: **That is not an email address.** |
| **Phone** | A country and a number | No | | **That phone number does not look right for the country chosen.** A number typed with a plus sets the country by itself. A good number has a line under it saying how it will be saved |
| **Add another number** | **What this number is** (Mobile, WhatsApp, Office, Home, Other), a country and a number | No | Two more | **One of the other phone numbers does not look right for its country.** **Take it off** removes one |
| **Home church or organisation** | Text | No | 160 | |
| **Place** | Text | No | 160 | **The town and country they come from.** |
| **Our notes** | Long text | No | 4,000 | **For whoever keeps the directory. The pastor never sees them.** |

**Add to the directory** saves, and opens their page. It says **Saving…** while it works. **Cancel** closes the sheet, and what was typed is lost.

The app looks for the same person first:

- **The same email or phone** as somebody there: no second entry is made. Their page opens with **Already in the directory with that email: here they are.**, or the same for a phone.
- **The same name only**: it asks **Is this somebody already in the directory?** shows each entry of that name with its church and place, or **No home church written down**, and has **Yes, open them** and **No, somebody else: add them**.

If the church's list of guests has exactly one person of that name, and no other pastor is linked to them, the two are linked. That is what brings [expense claims](/screens/expense-claims) for them onto their visits.

### Recently removed

Opened from the three dots. **A removed pastor or visit is kept for 30 days, then gone for good. Put back anything removed by mistake, or delete it for good now.** The number of days is the church's setting.

There are two lists, **Pastors** and **Visits**, newest first, of up to 100 each. A list with nothing in it is left out. Each line says what it is, when it was deleted, by whom, and until when it is kept.

| Button | What it does | Message |
|---|---|---|
| **Put back** | Returns it as it was | **Put back** |
| **Delete for good** | Deletes it now, after asking **Delete `{name}` for good?** | **Deleted for good**, or "Deleted for good, with 2 removed visits of theirs" for a pastor whose visits were removed on their own |

- For a pastor the question says: **Their record, every visit, what they spoke at, what they were given and their files go with them, and so do any of their visits removed on their own. It cannot be put back after this.**
- For a visit: **The visit, the form they sent for it and its files go. It cannot be put back after this.**
- A visit cannot go back while its pastor is removed: **Their pastor is not in the directory. Put the pastor back first, then the visit.**

**Empty:** **Nothing has been removed in the last 30 days.** **Done** closes the sheet.

### Keyboard

The tabs, buttons and menu all work from the keyboard. In the menu the arrow keys move, **Home** and **End** jump, **Enter** chooses and **Escape** closes. **Escape** also closes the sheet on top.

## How it works

```mermaid
flowchart TD
  A["Somebody adds a pastor"] --> B{"Same email or phone as an entry?"}
  B -->|"Yes"| C["That entry opens"]
  B -->|"No"| D{"Same name as an entry?"}
  D -->|"Yes"| E["Asks if it is the same person"]
  E -->|"Yes"| C
  E -->|"No"| F["In the directory"]
  D -->|"No"| F
  G["A pastor uses the open link"] --> H["Waiting for you"]
  H -->|"Approve"| F
  H -->|"Remove from their page"| I["Recently removed"]
  F -->|"Remove"| I
  I -->|"Put back"| F
  I -->|"30 days, or Delete for good"| J["Gone"]
```

- **Phones are compared by their last nine digits**, so "07" and "+44 7" find the same person. A number shorter than seven digits is not compared.
- **The open link is one link for everybody.** At most 30 registrations can be waiting at once, and at most five can be sent in ten minutes. After that a pastor is asked to try again or to contact the church.
- **Turning the link off and on makes a new address.** An old one never works again.
- **A visit is "here now"** from its first day to its last, both included.
- **Changes show by themselves** on another keeper's screen, for pastors, visits, services, money, files and emails. A change to the open link, or to Recently removed, shows when that keeper comes back to the page or loads it again.
- **Files left behind are cleared here.** When somebody opens the page, files that belong to nothing any more, and are over a day old, are removed quietly, up to 200 at a time. This does not happen while somebody is [previewing another role](/access/previews).

## What it tells people

| When | Who is told | Words | Bell | Phone | Email | Opens |
|---|---|---|---|---|---|---|
| A pastor registers through the open link | The Owner and everybody with `guests.pastors` | **`{name}` registered as a guest pastor through the open link. Approve them, or remove the entry.** | Yes | Yes | No | That pastor's page |
| Somebody is approved, removed or put back | Nobody | | No | No | No | |
| The open link is turned on, replaced or turned off | Nobody | | No | No | No | |

A press on the phone's notice opens this list, not the pastor's page. What is sent when a form comes back, and the emails to pastors, are on [A guest pastor](/screens/guest-pastor) and [The guest form](/screens/guest-form).

## What is kept, and for how long

| What | How long | Table |
|---|---|---|
| Pastors | Until removed. No clock clears them | `guest_pastors` |
| Visits, with the form as it was sent | Until removed | `guest_pastor_visits` |
| Services they spoke at | Until removed | `guest_pastor_talks` |
| What they were given | Until removed | `guest_pastor_money` |
| The list of files, and the files | Until removed | `guest_pastor_files`, and the private file store `guest-pastors` |
| Emails sent to them | Kept | `guest_pastor_mail` |
| The open link | One row while it is on. Turning it off deletes it | `guest_open_link` |
| Removed pastors and visits | 30 days out of the box, then cleared at 03:50 [UTC](/start/words#keeping-and-clearing) | `recycle_bin` |

- **Only pastors and visits go to Recently removed.** A photo, a file, a service or a line of money taken off on its own does not.
- There is no export on this page.
- The [privacy page](/screens/privacy-page) tells pastors what is kept, under "If you come as a guest pastor".

The tables are described in [Staff and guests](/database/staff-guests), the nightly job in [Timed jobs](/database/timed-jobs), and the bin in [Recently deleted](/data/recently-deleted).

## Settings that change this page

| Setting | Where | What it does |
|---|---|---|
| **Keep the guest pastors directory** | [Settings › Access & Privileges](/settings/access-and-privileges) | Who has the page and everything on it |
| **Deleted things can be put back for** | [Settings › General](/settings/general) | How many days Recently removed keeps things. 30 out of the box, from 1 to 90 |
| The church's time zone | [Settings › General](/settings/general) | When a visit begins and ends |
| The name in the menu | [Settings › Menu](/settings/menu) | Renames the page |

## When something goes wrong

| What happens | What you see |
|---|---|
| The list cannot load | A message, or **Something went wrong loading this.**, with **Try again** and **Dashboard** |
| The connection drops | **Could not reach the server. Check your connection and try again.** |
| A pastor cannot be saved | The reason, or **The pastor could not be saved.** The sheet stays open with what was typed |
| Something cannot be put back | The reason, or **It could not be put back.** |
| Another keeper has already put it back | **It is already back.** |
| Something cannot be deleted for good | The reason, such as **That is no longer in Recently deleted.**, or **It could not be deleted.** |
| Approving or changing the open link fails | The reason, or **That did not go through.** |
| Somebody without the right opens the address | They are sent back to the [Dashboard](/screens/dashboard) |

The reason is said in plain words. An Admin sees the database's own words as well.

## Where it lives in the code

- `frontend/src/pages/GuestPastorsPage.tsx`
- `frontend/src/components/GuestTimeline.tsx`
- `frontend/src/components/GuestOverview.tsx`
- `frontend/src/components/GuestPastorSheets.tsx`
- `frontend/src/components/GuestAvatar.tsx`
- `frontend/src/components/MorePhones.tsx`
- `frontend/src/components/PhoneField.tsx`
- `frontend/src/components/RecentlyDeleted.tsx`
- `frontend/src/lib/guestPastors.ts`
- `frontend/src/lib/guestTimeline.ts`
- `frontend/src/lib/recycleBin.ts`
- `frontend/src/lib/pageOpening.ts`
- `frontend/src/lib/pageAccess.ts`
- `frontend/src/lib/liveTables.ts`
- `frontend/src/pages/GuestPastors.test.tsx`
- `supabase/migrations/0366_a_directory_of_guest_pastors.sql`
- `supabase/migrations/0369_more_than_one_phone_number_for_a_guest_pastor.sql`
- `supabase/migrations/0373_a_guest_pastor_removed_can_be_put_back.sql`
- `supabase/migrations/0384_a_guest_pastors_visit_as_arranged_and_an_open_link.sql`
- `supabase/migrations/0400_anything_in_recently_deleted_can_be_deleted_for_good.sql`
