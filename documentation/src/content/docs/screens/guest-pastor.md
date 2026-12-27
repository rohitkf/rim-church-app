---
title: A guest pastor
description: One guest pastor's page, with their details, files and every visit, where the form link is sent and what was arranged, spoken and given is kept.
sidebar:
  order: 43
---

Each pastor in [Guest Pastors](/screens/guest-pastors) has a page of their own. It has who they are, files about them, and a card for each visit. The card is where the form link is sent, where the form comes back, and where the church writes what it arranged, what they spoke at and what they were given. The address is `/guest-pastors/:id`. With `?visit=` and a visit's id on the end, that visit's card is already open.

## Who can open it

The same people as [Guest Pastors](/screens/guest-pastors), by the same right.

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

- The right is `guests.pastors`, given in [Settings › Access & Privileges](/settings/access-and-privileges) to a kind of person, a team or one person by name.
- The database enforces it on every record, every change and every file.
- Somebody who has the right is called a **keeper** on this page.
- The guest pastor never sees this page. They see [the guest form](/screens/guest-form), and on it what the church has arranged for them.

## Who can do what

"With the right" means No out of the box, and Yes once `guests.pastors` is given.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Decided by |
|---|---|---|---|---|---|---|---|---|---|---|
| Read everything here, notes and money included | Yes | Yes | With the right | Yes | With the right | With the right | With the right | With the right | With the right | `guests.pastors` |
| Change details, photo, notes and files | Yes | Yes | With the right | Yes | With the right | With the right | With the right | With the right | With the right | `guests.pastors` |
| Add, change and remove visits | Yes | Yes | With the right | Yes | With the right | With the right | With the right | With the right | With the right | `guests.pastors` |
| Email the pastor their link or the details | Yes | Yes | With the right | Yes | With the right | With the right | With the right | With the right | With the right | `guests.pastors` |
| Fill the form in for them | Yes | Yes | With the right | Yes | With the right | With the right | With the right | With the right | With the right | `guests.pastors`, and only until they send it themselves |
| Change a form the pastor sent | No | No | No | No | No | No | No | No | No | Only the pastor can, from their link |
| Merge two entries, remove a pastor, put them back | Yes | Yes | With the right | Yes | With the right | With the right | With the right | With the right | With the right | `guests.pastors` |
| See expense claims on a visit | Yes | If they may read claims | If they may read claims | If they may read claims | If they may read claims | If they may read claims | If they may read claims | If they may read claims | If they may read claims | The rules of [Expense Claims](/screens/expense-claims) |

## What is on the page

### The top

**Guest Pastors** goes back to the directory. The heading is the pastor's name with its title, and under it their church and place.

If they came through the open link and are not approved yet, a box says **`{name}` registered through the open link and is waiting for you. Look at what they sent on the visit below, then approve them into the directory or remove the entry.** It has **Approve**, and **No email has gone to the address they typed. Remove the entry with “Remove from the directory” below.** After **Approve** it says **`{name}` is in the directory.**

If the address names nobody: **That pastor is not in the directory. They may have been removed, or merged into another entry.**

### Their details

| What you see | What it does |
|---|---|
| The photo, or two initials | |
| **Email** | Opens a new email to them |
| **Phone**, and any other numbers | Rings them. A WhatsApp number opens WhatsApp in a new tab |
| **Home church**, **Place** | |
| **Not written down** | In place of anything missing |
| **Change their details** | The same sheet as [adding a pastor](/screens/guest-pastors), with **Save the changes**. It does not look for a second entry of the same person |
| **Add a photo**, or **Change the photo** | A JPEG, PNG or WebP picture. A large one is made smaller before it goes. **The photo is changed.** |
| **Take the photo off** | Removes it at once, without asking. **The photo is taken off.** |

A wrong photo says **Choose a photo: a JPEG, a PNG or a WebP picture.** or **That photo is over 10 MB.**

**Our notes** is under that: **None yet. The pastor never sees these.** until something is written. It is changed with **Change their details**.

### On the guest list

**Expense claims are raised for somebody on the guest list. Link the two, and claims for them show on their visits.** The guest list is the church's list of people without an account. The box can be searched, and starts on **Not linked**. Choosing somebody saves at once: **Linked to the guest list.** or **No longer linked to the guest list.**

### Files about them

For a biography or a reference letter: what is about the person and not one visit.

- **Add** takes one file or several: pictures, PDFs and Word documents, 10 MB each. A pastor can have up to 200, counting the files on their visits. A large picture is made smaller first. **The file is added.**, or **3 files are added.**
- Each file shows its name and size. Pressing it opens it in a new tab. That address works for an hour.
- **Remove** asks **Remove `{file}`?** and **It is deleted for good.** The button is **Remove it**, and then **The file is removed.** It cannot be put back.
- A wrong kind says **`{file}` is not a picture, a PDF or a Word document.** One too large says **`{file}` is over 10 MB.**

**Empty:** **None. A biography, a reference letter: what is about them rather than one visit. A visit’s own files go on its card.**

### Visits

Newest first, with a visit that has no days yet at the top. Each is closed until pressed. A visit just added opens by itself.

- **See as a timeline** opens the [timeline](/screens/guest-pastors) with only this pastor. It shows when they have a visit and are approved.
- **+ Add a visit** opens the visit sheet.
- **Empty:** **No visits written down yet.** and **Add the one that is coming to get a form link to send them, or one that has been, to keep the record.**

A closed card shows the days, or **No days yet**, then what the visit is for, and **They are asked for the days**, **Here now** or **Still to come**. A label says where the form stands:

| Label | Colour | Meaning |
|---|---|---|
| **Form received** | Green | They sent it themselves |
| **Filled in by the church** | Blue | A keeper filled it in, and they have not sent one |
| **Waiting for their form** | Orange | The link has been emailed and nothing has come back |
| **Form not sent yet** | Blue | The link has not been emailed from here. Copying it does not change this |
| **No form** | Grey | The visit is over and there is none |

An open card has these parts, in this order.

#### The same person twice

Shown when the form gave an email or a phone that another entry has. **This form gave the same email or phone as `{name}`, who is also in the directory. Are they the same person?**

| Button | What it does |
|---|---|
| **Yes, merge them** | Asks **Merge `{other}` into `{this}`?** and **Their visits and files come here, and the other entry is removed. This entry keeps its own details and takes any it lacks.** The button is **Merge them**. Then **The two entries are one now.** |
| **No, they are different** | Takes the question away |
| **Open the other entry** | Goes to it |

What it can take: a title, an email, phones, a home church, a place, a photo and the link to the guest list. The notes of both are joined. A merge has no undo, and the entry merged away does not go to Recently removed. If either entry was already approved, the one that is left is approved.

#### Their form

What the pastor answered, under the form's own headings, with anything they left empty left out. Above it is a line with when they arrive, where they stay and what they eat, and when it was sent, with **changed since first sent** if it was. A signature drawn by hand is shown as drawn.

With no form, it says one of these:

| When | What it says |
|---|---|
| The link has not been emailed | **Send them the link below. They fill the form in without an account, and you are told when it comes back. If it came on paper, fill it in for them.** |
| It has been emailed | **They have the link and have not sent the form back yet. If it came on paper instead, fill it in for them.** |
| The visit is over | **No form was filled in for this visit. If you have it on paper, fill it in for them here.** |

If the church filled it in, it says so: "Filled in by the church on 3 Dec 2026, from what they sent. They have not signed it."

If the days are the pastor's to say, a note explains it:

- **This visit has no days yet: the form asks them when they arrive and leave, and the visit takes those days.**
- **These days are the ones they gave on the form. If they change them there, the visit follows; “Change the visit” fixes them here.**

Until the visit is over there is a box with their link:

| What you see | What it does |
|---|---|
| The address of their form | It can be read and selected |
| **Email them the link** | Emails it: **The link is on its way to `{email}`.** After the first time it is **Email a reminder**: **A reminder is on its way to `{email}`.** Grey, with **Add their email first**, when no email is written down |
| **Copy the link** | **The link is copied. Send it to them and nobody else: it is theirs alone.** or **This browser would not copy the link. Email it to them instead.** |
| A line under it | When it was last emailed and to which address, that one is on its way, or that the last one could not be sent, which it also says of one that has not gone after a day. With no email address: **No email is written down for them: copy the link and send it yourself, or add their email.** |
| **They can change the form until the visit is over; after that the link stops working.** | |

**Fill it in for them**, or **Change what you entered**, shows until the pastor has sent the form themselves.

#### What they see of their visit

The only part of the church's side that the pastor sees. It is shown here as it is on their link, under **On their link**. **Add** or **Change** opens the sheet.

**Email them the details**, later **Email the details again**, sends it written out, with the link. It shows until the visit is over, once something is arranged. **The visit’s details are on their way to `{email}`.** It is grey when no email is written down. The line under it says when the details were last emailed and to which address, or, before the first time, **The email writes the details out and links to the same page.**

**Empty:** **Nothing yet. Add where they stay, who to call, travel, meals and anything else planned; the services below show too. They see it on their link.**

#### Our notes

The church's own notes on this visit. **None yet. The pastor never sees these.** **Add** or **Change** opens the visit sheet, where they are written.

#### Services they spoke at

Each has its day, the service and the topic. **Add** writes one down, and pressing one changes it. These also show on the pastor's link. **Empty:** **None written down.**

#### Money

Each line has what it was, when it was paid, a note, or **No note**, and the amount. **Add** writes one down, and pressing one changes it. Expense claims for the same guest are listed too, as **Expense claim 12** with what it was for and where it stands, and open [Expense Claims](/screens/expense-claims). With more than one line there is a total, **In all:**.

A claim shows on a visit when the pastor is linked to the guest list and the money was spent during the visit or within 14 days before or after it.

**Empty:** **Nothing written down.** and either **Expense claims raised for them on the guest list show here by themselves.** or **Link them to the guest list above, and claims raised for them show here by themselves.**

#### Files

The visit's own files, with the same rules as files about them. Each also says the day it was added. **Empty:** **None. A signed form, a flight ticket, a photo from the day: pictures, PDFs and Word documents up to 10 MB.**

#### Change or remove the visit

**Change the visit** opens the visit sheet. **Remove the visit** asks **Remove the visit of `{days}`?**, or **Remove this visit?** when it has no days: **Their form, your notes, the services, the money and the files for this visit go with it, and its link stops working. It can be put back from Recently removed visits, at the foot of this page, for 30 days. Then it is gone for good.** Then **The visit is removed.**, with **Undo** for ten seconds.

### The foot of the page

**Remove from the directory** asks **Remove `{name}` from the directory?** and says how many visits go with them: **the forms, your notes, the money and the files. They can be put back from Recently removed, under the three dots on Guest Pastors, for 30 days. Then they are gone for good.** **Remove them** goes back to the directory with **`{name}` is removed from the directory.** and **Undo** for ten seconds.

**Recently removed visits** is a folded card with this pastor's removed visits: what each was, when it was deleted, by whom, and until when it is kept. It shows only when there are any. Each can be **Put back**, or **Delete for good** after asking.

### The visit sheet

Headed **A visit by `{name}`** for a new one, or **The visit**. The button is **Add the visit** or **Save the changes**. A new one starts with **A visit that is still to come gets a form link to send them. One that has been can be added too, to keep the record.**

| Field | Kind | Needed | Limit | Notes |
|---|---|---|---|---|
| **What for** | Text | No | 120 | **Anniversary weekend, a conference, Sunday morning…** |
| **The days of the visit** | **We know the days** or **Ask them** | Yes | | Starts on **We know the days**. Only for a new visit, or one whose days are still theirs to say |
| **First day** | A date | When we know the days | | **Say the first day of the visit.** |
| **Last day** | A date | No | 120 days after the first at most | Choosing the first day fills it in, and it can be moved later. Left empty, it is the first day. **The last day is before the first.** or **A visit is four months at most. Make a second one for longer.** |
| **Our notes on this visit** | Long text | No | 4,000 | The pastor never sees them |

**Ask them** means the form says the days: **Send them the form. They say when they arrive and leave, and the visit takes those days.** Under it, a note says where that stands: the link can be sent once the visit is added, the days are not given yet, or which days they gave. Once the church sets the days itself, the form no longer moves them, and the pastor cannot be asked for them on that visit again.

### The sheet to fill in their form

Headed **Fill in their form**, or **Change what you entered**.

**For a form that came back on paper or in a message. Fill in what they wrote and leave the rest. The confirmation and the signature are theirs to give: while the visit is still to come, their link opens with this filled in, for them to check, sign and send.**

It has the same questions as [the guest form](/screens/guest-form), already filled in with what the directory has. There is no photo, confirmation or signature on it. Nothing is needed except that something is written: **Nothing is filled in yet.** What is written has to make sense: a wrong phone number or email is refused, and so is a departure before the arrival, with **The departure is before the arrival.** **Save the form** saves it, and the message is **The form is saved on this visit.** It also updates the pastor's email, phones, church and place, and sets the days if they were the pastor's to say and both are written. A box left empty leaves what the directory has. It tells nobody.

### What you have arranged

A sheet with that name. **`{name}` sees this on their link, with the services they speak at. Fill in what you have; leave the rest empty. Your own notes on the visit stay yours.** Every field is optional, and an empty one is not shown to them. Each box shows an example until something is written.

| Field | Limit |
|---|---|
| **Where they are staying** | 600 |
| **Who to call** | 120 |
| **Their number** | 30 |
| **Travel and pickup** | 1,000 |
| **Meals** | 600 |
| **Also planned** | 2,000 |
| **A note from the church** | 2,000 |

**Save** ends with **Saved. They see it on their link.** Nothing is emailed until somebody presses **Email them the details**.

### A service they spoke at

Headed **Add a service they spoke at**, or **A service they spoke at**. The button is **Add it** or **Save the changes**.

| Field | Kind | Needed | Limit |
|---|---|---|---|
| **From the calendar** | A list of the services on the days of the visit, or today's when it has no days. The first choice is **Not on the calendar: write it below**. Left out when there is no service on those days | No | |
| **Day** | A date. Not asked when a service is chosen from the calendar | Yes | |
| **Service** | Text. Not asked when a service is chosen from the calendar | Yes | 120 |
| **What they spoke on** | Text | No | 300 |

Without a day or a service: **Say which day and which service.** **Take it off the visit** removes it without asking.

### Money for this visit

Headed **Add money for this visit**, or **Money for this visit**. The button is **Add it** or **Save the changes**. It says **For what did not go through an expense claim. Claims raised for them on the guest list show on the visit by themselves.**

| Field | Kind | Needed | Limit |
|---|---|---|---|
| **What it was** | Honorarium, Travel, Accommodation, Meals, Gift or Other. It starts on Honorarium | Yes | |
| **Amount (£)** | Pounds and pence | Yes | £100,000 |
| **Paid on** | A date, not in the future | No | |
| **Note** | Text | No | 300 |

Without an amount: **Say how much, in pounds and pence.** **Take it off the visit** removes it without asking. This is a record only. It pays nobody.

### What is remembered, and the keyboard

Nothing is remembered between visits to the page. The open visit in the address is the only thing a link carries. **Escape** closes the sheet or question on top.

## How it works

```mermaid
stateDiagram-v2
  state "Form not sent yet" as NotSent
  state "Waiting for their form" as Waiting
  state "Filled in by the church" as Entered
  state "Form received" as Received
  state "No form" as NoForm
  [*] --> NotSent: Visit added
  NotSent --> Waiting: Link emailed
  NotSent --> Entered: Church fills it in
  Waiting --> Entered: Church fills it in
  NotSent --> Received: Pastor sends it
  Waiting --> Received: Pastor sends it
  Entered --> Received: Pastor signs and sends
  Received --> Received: Pastor changes it
  NotSent --> NoForm: Visit is over
  Waiting --> NoForm: Visit is over
  NoForm --> Entered: Church fills it in
```

```mermaid
sequenceDiagram
  participant K as Keeper
  participant D as The app
  participant P as Guest pastor
  K->>D: Adds a visit
  K->>D: Email them the link
  D->>P: Email with the link
  P->>D: Sends the form
  D->>K: Bell and phone
  D->>P: Email, we have your details
  K->>D: Writes what is arranged
  K->>D: Email them the details
  D->>P: Email with the details
```

- **Each visit has its own link.** It stays the same for as long as the visit is kept, and moves with the visit when two entries are merged.
- **How long a link works.** To the end of the visit's last day, in the church's time zone. A visit with no days has a link for 180 days from when it was added.
- **Emails have limits.** One a minute, and six for a visit. The link and its reminders are counted together, and the emails of the details are counted apart.
- **What the form changes on the pastor.** Email, phones, home church and place follow the newest form. A photo they send takes the place of the one the church has. A box they left empty changes nothing. The name stays as the church wrote it.
- **The church cannot write over a form the pastor signed**: "They sent this form themselves, signed. Ask them to change it from their link, or write what is different in your notes."
- **A service deleted from the calendar** leaves its day and name on the visit.
- **Service times on the pastor's link** come from the running order, when the service has one with a start time.
- **Changes show by themselves** on another keeper's screen.

## What it tells people

To the church:

| When | Who is told | Words | Bell | Phone | Opens |
|---|---|---|---|---|---|
| The pastor sends the form for the first time | The Owner and everybody with `guests.pastors` | **`{name}` has filled in the guest form for `{what for}`.** | Yes | Yes | This page |
| They send it again | The same | **`{name}` has changed their guest form for `{what for}`.** | Yes | Yes | This page |

When the visit has nothing under **What for**, the sentence ends before "for". A press on the phone's notice opens [Guest Pastors](/screens/guest-pastors), not this page. A keeper filling the form in, or changing anything else here, tells nobody.

Somebody who came through the open link brings a different sentence. It is on [Guest Pastors](/screens/guest-pastors#what-it-tells-people).

To the pastor, by email, and only when an email address is written down. Every subject begins with the church's name, and has the days when they are known:

| Email | When | Subject | Button |
|---|---|---|---|
| The link | **Email them the link** | "your visit" and the days | **Fill in the form** |
| A reminder | **Email a reminder** | "a reminder about your visit" and the days | **Fill in the form** |
| Thank you | By itself, the first time they send the form, if they are approved | "thank you, we have your details" | **Change my details** |
| The details | **Email them the details** | "the details of your visit" and the days | **See your visit** |

The first email also says, for somebody who has been before, that what they told the church last time is already filled in. Every one says that no account is needed. All but the thank you also say who at the church is arranging the visit, and that the link is theirs alone. See [Emails](/messages/emails).

## What is kept, and for how long

| What | How long | Table |
|---|---|---|
| The pastor, their notes and photo | Until removed | `guest_pastors`, and the private file store `guest-pastors` |
| Each visit: days, notes, the form as sent, what was arranged | Until removed | `guest_pastor_visits` |
| Services spoken at | Until taken off | `guest_pastor_talks` |
| Money | Until taken off | `guest_pastor_money` |
| Files | Until removed | `guest_pastor_files`, and the same file store |
| Each email to them, and whether it went | Kept while the visit is. When a removed visit is gone for good they go with it. Once a visit is over, those older than 30 days are cleared the next time an email to a guest pastor goes | `guest_pastor_mail` |
| A removed pastor or visit, whole | 30 days out of the box, then cleared at 03:50 [UTC](/start/words#keeping-and-clearing) | `recycle_bin` |

- **No clock deletes a pastor or a visit.** They stay until somebody removes them.
- **These cannot be put back:** a file, a photo, a service or money line taken off, and an entry merged into another.
- The files of something gone for good are cleared the next time a keeper opens [Guest Pastors](/screens/guest-pastors), once they are a day old.
- There is no export on this page.

The tables are described in [Staff and guests](/database/staff-guests).

## Settings that change this page

| Setting | Where | What it does |
|---|---|---|
| **Keep the guest pastors directory** | [Settings › Access & Privileges](/settings/access-and-privileges) | Who has this page and everything on it |
| **Deleted things can be put back for** | [Settings › General](/settings/general) | How many days a removed pastor or visit is kept. 30 out of the box, from 1 to 90 |
| The church's time zone | [Settings › General](/settings/general) | When a visit is over, and so when its link stops |

## When something goes wrong

| What happens | What you see |
|---|---|
| A visit cannot be saved | The reason, or **The visit could not be saved.** |
| A service, money or what is arranged cannot be saved | The reason, or **That could not be saved.** |
| The form cannot be saved for them | The reason, or **The form could not be saved.** |
| Another keeper removed the pastor or the visit first | **That pastor is no longer in the directory.** or **That visit is no longer in the directory.** |
| A pastor already has 200 files | **This pastor has 200 files, which is the most one can hold.** |
| An email is asked for twice within a minute | **It was sent a moment ago.** |
| Six emails of the link have gone for the visit | **The link has been emailed six times for this visit. Copy it and send it another way.** |
| Six emails of the details have gone | **The visit details have been emailed six times. Copy the link and send it another way.** |
| The link has run out | **That visit's form is closed: the visit is over, or its link is too old. Add a new visit to send a new one.** |
| An email cannot be asked for | The reason, or **The email could not be sent.** |
| An email was asked for and did not go | The line under the button says so, with the day and the address. A note goes to [App Health](/settings/app-health) |
| The email service is not set up | Nothing is sent, and App Health says so. It needs `RESEND_API_KEY` and `REGISTRATION_FROM` |
| A file cannot be added or opened | The reason, or **A file could not be added.** or **That file could not be opened.** |
| A photo cannot be added | The reason, or **The photo could not be added.** |
| **Undo** does not work | **It could not be put back from here. Find it under Recently deleted.** That is **Recently removed** on [Guest Pastors](/screens/guest-pastors), or **Recently removed visits** here |
| Anything else is refused | The reason, or **That did not go through.** |
| The connection drops | **Could not reach the server. Check your connection and try again.** |
| The server is too slow | **The server took too long to respond. Check your connection and try again.** |

The reason is said in plain words. An Admin sees the database's own words as well.

## Where it lives in the code

- `frontend/src/pages/GuestPastorPage.tsx`
- `frontend/src/components/GuestVisitCard.tsx`
- `frontend/src/components/GuestPastorSheets.tsx`
- `frontend/src/components/GuestAnswersSheet.tsx`
- `frontend/src/components/GuestFormFields.tsx`
- `frontend/src/components/GuestVisitDetails.tsx`
- `frontend/src/components/GuestAvatar.tsx`
- `frontend/src/components/SignaturePad.tsx`
- `frontend/src/components/RecentlyDeleted.tsx`
- `frontend/src/lib/guestPastors.ts`
- `frontend/src/lib/guestForm.ts`
- `frontend/src/lib/recycleBin.ts`
- `frontend/src/lib/notificationLink.ts`
- `frontend/src/pages/GuestPastors.test.tsx`
- `supabase/functions/push-notify/index.ts`
- `supabase/functions/push-notify/guestPastor.ts`
- `supabase/migrations/0366_a_directory_of_guest_pastors.sql`
- `supabase/migrations/0368_a_visit_the_pastor_dates.sql`
- `supabase/migrations/0369_more_than_one_phone_number_for_a_guest_pastor.sql`
- `supabase/migrations/0373_a_guest_pastor_removed_can_be_put_back.sql`
- `supabase/migrations/0384_a_guest_pastors_visit_as_arranged_and_an_open_link.sql`
