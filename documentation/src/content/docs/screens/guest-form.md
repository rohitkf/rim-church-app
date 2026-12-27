---
title: The guest form
description: The form a visiting pastor fills in from a link, without an account, to tell the church about their travel, stay and needs, and to see what is arranged.
sidebar:
  order: 44
---

The guest form is how a visiting pastor tells the church when they arrive, where they would like to stay, what they eat and what they need. They open it from a link and need no account. The same page shows them what the church has arranged. The church reads the answers on [the pastor's page](/screens/guest-pastor).

There are two addresses, with the same questions:

| Address | Who it is for | Where the link comes from |
|---|---|---|
| `/guest-form/:token` | One pastor, for one visit | Emailed or copied from the visit's card on [their page](/screens/guest-pastor) |
| `/guest-register/:token` | Any pastor the church has not added yet | The open registration link, at the foot of [Guest Pastors](/screens/guest-pastors) |

The token is the long code at the end of the link. The link is what opens the page, so a pastor's own link is for them alone.

## Who can open it

| Person | Out of the box | How it is decided |
|---|---|---|
| Owner | With the link | Whoever has the link |
| Admin | With the link | Whoever has the link |
| Overwatch | With the link | Whoever has the link |
| Pastor | With the link | Whoever has the link |
| Team Head | With the link | Whoever has the link |
| Assisting Head | With the link | Whoever has the link |
| Team Coordinator | With the link | Whoever has the link |
| Team Member | With the link | Whoever has the link |
| Church Member | With the link | Whoever has the link |

- Somebody signed out can open it too. That is who it is for.
- No right decides it, and [Settings › Access & Privileges](/settings/access-and-privileges) does not change it. What the church controls is the link: `guests.pastors` decides who can send one, and who can turn the open one on or off.
- The database checks the link each time the form is opened and each time it is sent. A pastor's own link answers only about that pastor and that visit.

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Signed out | Decided by |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Read what was sent before | Own link | Own link | Own link | Own link | Own link | Own link | Own link | Own link | Own link | Own link | The link |
| Send the form | Either link | Either link | Either link | Either link | Either link | Either link | Either link | Either link | Either link | Either link | The link, while it works |
| Change it and send it again | Own link | Own link | Own link | Own link | Own link | Own link | Own link | Own link | Own link | Own link | The link, while it works |
| Add a photo | Own link | Own link | Own link | Own link | Own link | Own link | Own link | Own link | Own link | Own link | The link, up to five times |
| See what is arranged | Own link | Own link | Own link | Own link | Own link | Own link | Own link | Own link | Own link | Own link | The link |
| See the church's notes, money or files | No | No | No | No | No | No | No | No | No | No | Never on this page |

"Own link" means Yes for whoever has a pastor's own link. "Either link" means Yes with that or with the open link. Somebody who sends the form through the open link is given a link of their own.

The nine kinds of people are treated alike here. Somebody with `guests.pastors`, called a keeper below, can also fill the form in for a pastor, on [their page](/screens/guest-pastor).

## What is on the page

The church's logo and name are at the top, and its name at the foot. There is none of the app's menu. The browser tab says **Your visit**, or **Guest pastor registration** for the open link, then the church's name.

### Before the form shows

| What you see | When |
|---|---|
| **Opening your form…** or **Opening the form…** | It is loading |
| **The form could not be opened** and **Check your connection and open the link again.** | No answer came |
| **This link is not one of ours** and **Please use the link in the email the church sent you, whole. If it still does not open, ask the church for a new one.** | The code is wrong or cut short, or the visit has been removed |
| **This form is closed** and **The visit it was for is over. Thank you for coming. If something still needs saying, please get in touch with the church.** | The link has run out |
| **This link is no longer open** and **The church has closed or replaced it. Please ask the church for a new link.** | An open link that was turned off or replaced |

### Your visit

At the top of a pastor's own link, once the church has arranged something. Only the parts that are filled in show, in this order: **When you are speaking**, **Where you are staying**, **Who to call**, **Travel and pickup**, **Meals**, **Also planned** and **From the church**. A service shows its start time when its running order has one.

### The greeting

**Dear `{name}`,** or **Welcome** on the open link. Then a sentence that looks forward to having them, says what the visit is for and its days, and asks about their travel, their stay and anything they need. If there are no days yet, it asks for the days they can come. Then one of these notices, when it fits:

| Notice | When |
|---|---|
| **You have already sent this form. Change anything that is different, sign again at the foot, and send it again.** | They sent it before |
| **The church has filled this in from what you told them. Please check it, change anything that is different, then sign at the foot and send it.** | A keeper filled it in, and they have not sent it |
| **Welcome back. What you told us last time is filled in: please check it, and change what is different.** | They have been before |

Then a line saying **Anything marked `*` has to be filled in.**

### Personal Information

| Field | Kind | Needed | Limit | Notes |
|---|---|---|---|---|
| **Full Name** | Text | Yes | 120 | |
| **Phone Number** | A country and a number | This or an email | 30 | **A phone number or an email is needed, so the church can reach you. Either will do.** Any country: chosen from the list, or typed with a plus and the country code. A good number has a line under it saying how it will be saved |
| **Add another number** | **What this number is** (Mobile, WhatsApp, Office, Home or Other), a country and a number | No | Two more | **Take it off** removes one |
| **Email Address** | Email | This or a phone | 254 | |
| **Organization Name** | Text | No | 160 | |
| **Place** | Text | No | 160 | **The town or city, and the country.** |
| **A photo of you** | A JPEG, PNG or WebP picture | No | Five uploads for each link | **Choose a photo**, then **Choose another** with the picture's name. A line says it is only if they would like, or that the church has one already. Not on the open link |

### Meeting Schedule

| Field | Kind | Needed | Limit |
|---|---|---|---|
| **Preferred Meeting Times** | Text | No | 500 |

Under it: **For example: Friday night, Saturday night, Sunday morning.**

### Travel Details

When the church asks for the days, this part starts with **Please tell us the day you arrive and the day you leave: these are the days of your visit. The times can wait until you know them.**

| Field | Kind | Needed | Limit | Notes |
|---|---|---|---|---|
| **Arrival Date** | A date | When the church asks for the days, and always on the open link | | |
| **Arrival time** | A time | No | | Off until there is a date |
| **Arriving from** | Text | No | 160 | **The place the journey to us starts.** |
| **Departure Date** | A date | As for arrival | | |
| **Departure time** | A time | No | | Off until there is a date |
| **Going on to** | Text | No | 160 | **Where the journey goes after us.** |
| **Preferred Mode of Travel** | **Airplane**, **Train**, **Car** or **Other** | No | | **Other** opens **Other mode of travel**, up to 120 |
| **Flight or train number** | Text | No | 300 | **If there is one yet, and where it comes in.** |
| **Travel Assistance Required** | Ticks: **Booking assistance**, **Local transportation (e.g., from airport to accommodation)** | No | | A tick opens **What assistance would be best?**, up to 500 |

### Accommodation Preferences

| Field | Kind | Needed | Limit |
|---|---|---|---|
| **Type of Accommodation Preferred** | **Hotel**, **Pastor’s house**, **Hosted by a church member** or **Other** | No | **Other** opens **Other accommodation**, up to 160 |
| **Accessibility requirements** | A tick, which opens **What would help?** with **Steps, a wheelchair, hearing, sight.** | No | 500 |
| **Other special requests** | Text | No | 500 |

### Dietary Requirements

Under **Dietary Restrictions**, ticks, as many as fit: **Vegetarian**, **Non-Vegetarian**, **Gluten-free** and **Allergies (please specify)**, which opens **Allergies**, a box of up to 500 letters.

### Additional Needs or Preferences

**Other Requirements or Preferences**, up to 1,000 letters. The line under it gives a lectern, a screen or a translator as examples.

### Confirmation

**Please confirm the accuracy of the information:**

| Field | Kind | Needed | Notes |
|---|---|---|---|
| **I confirm that the above information is accurate and authorize the organizing team to arrange my travel and stay based on this information.** | A tick | Yes | |
| **Date:** | Today | | Filled in by itself |
| **Signature: your full name, typed** | Text, up to 120 | Yes | |
| **And signed by hand, if you can** | A box to draw in, **Sign here with your finger or mouse** | No | **Clear and sign again** empties it |

The tick and the drawn signature are given afresh each time the form is sent. The typed name is empty the first time, and comes back filled in when somebody opens a form they have already sent.

### Sending

The button is **Send to the church**, or **Send it again**, and **Sending…** while it works. If something is missing, a list headed **Not sent yet:** shows. The page goes to the first of them. Each line goes to its field when pressed, and leaves the list once it is put right. Most are also said under their own field.

| Message | Why |
|---|---|
| **Give your name.** | |
| **Give a phone number or an email, so the church can reach you.** | Neither is there |
| **That phone number does not look right for the country chosen.** | |
| **That phone number looks too short.** | |
| **One of the other phone numbers does not look right for its country.** | |
| **That email does not look right.** | |
| **Give the day you arrive.**, **Give the day you leave.** | The church asked for the days |
| **Your departure is before your arrival.** | |
| **Tick the confirmation.** | |
| **Type your name to sign.** | |

Under the button it says who will read it: kept by the church, seen only by its pastor and the people who arrange guests' visits, to host them and to keep a record of the visit. To have it changed or removed, they ask the church. On a pastor's own link it ends **This link is yours alone: please do not pass it on.**

### After sending

**Thank you. The church has your details.** Then:

- **On their own link:** that the people preparing for the visit have been told, and that the same link changes anything up to the end of the visit. **Change my answers** opens the form again. Under it is what is arranged.
- **On the open link:** a link of their own, with **Copy my link**, which says **Copied** or **Not copied**, and **Open it now**. With it they can come back and change what they sent.
- If the photo did not go: **Your photo could not be uploaded, so the form went without it. The church can add one for you.**

### What is remembered

Nothing is kept on the pastor's phone. What was typed and not sent is lost if the page is closed. What was sent comes back whenever the link is opened, on any phone.

The form can be filled in with the keyboard alone: only the drawn signature needs a finger or a mouse, and it is never needed.

## How it works

```mermaid
flowchart TD
  A["A pastor opens a link"] --> B{"Which link?"}
  B -->|"Their own"| C{"Is the visit over, or the link too old?"}
  C -->|"Yes"| D["This form is closed"]
  C -->|"No"| E["The form, filled in with what is known"]
  B -->|"The open one"| F{"Is it still on?"}
  F -->|"No"| G["This link is no longer open"]
  F -->|"Yes"| H["An empty form"]
  E -->|"Send"| I["Saved on their visit"]
  I --> J["The church is told"]
  H -->|"Send"| K["A new entry, waiting for approval"]
  K --> J
  K --> L["A link of their own"]
```

- **How long a link works.** To the end of the visit's last day, in the church's time zone. With no days, 180 days from when the visit was added.
- **How often it can be sent.** Up to 30 times for a visit.
- **Which days are taken.** When the church asked for the days, the visit takes the ones on the form. The last day cannot be in the past, the first cannot be more than two years away, and the two cannot be more than 120 days apart. When the church set the days itself, what the pastor writes does not move the visit.
- **What is filled in for them.** Their details as the directory has them. For somebody who has been before, also where they stayed, what they need and what they eat, from the last visit. Not their travel, meeting times, other requests or signature.
- **What sending changes.** Their email, phones, church and place in the directory follow the form, and a photo takes the place of the one the church has. A box left empty changes nothing there. Their name stays as the church wrote it.
- **The same person twice.** If the email or phone is also on another entry, the church is asked whether they are the same person. The pastor is not told.
- **The open link** makes a new entry and a visit. The entry waits in a list of its own until the church approves it, and until then it is in no other list, timeline or total. Their own link works meanwhile. At most 30 can wait at once, and at most five can be sent in ten minutes.

## What it tells people

| When | Who is told | Words | Bell | Phone | Email |
|---|---|---|---|---|---|
| The form is sent the first time | The Owner and everybody with `guests.pastors` | **`{name}` has filled in the guest form for `{what for}`.** | Yes | Yes | No |
| It is sent again | The same | **`{name}` has changed their guest form for `{what for}`.** | Yes | Yes | No |
| Somebody registers through the open link | The same | **`{name}` registered as a guest pastor through the open link. Approve them, or remove the entry.** | Yes | Yes | No |
| The form is sent the first time, from a pastor's own link | The pastor, if they gave an email and are approved | "Thank you. We have your details.", with **Change my details** | No | No | Yes |

- From the bell the notice opens [that pastor's page](/screens/guest-pastor). From a phone it opens [Guest Pastors](/screens/guest-pastors), and has the church's name over it.
- When the visit has nothing written for what it is for, the sentence ends before "for". A visit that came through the open link starts that way.
- **Somebody who registers through the open link is emailed nothing.** The page itself gives them their link. No email goes to the address they typed before the church approves them.
- The emails that bring a pastor here, the link, the reminder and the details, are on [A guest pastor](/screens/guest-pastor).

## What is kept, and for how long

| What | How long | Table |
|---|---|---|
| The answers, with when they were first and last sent | Until the church removes the visit | `guest_pastor_visits` |
| The drawn signature, as lines and not a picture | With the answers | `guest_pastor_visits` |
| Their name, contact details, church and place | Until the church removes them | `guest_pastors` |
| The photo | Until it is changed or taken off, or they are removed. The file itself is cleared later, as [Guest Pastors](/screens/guest-pastors) says | The private file store `guest-pastors` |
| That the thank you email was sent, and to which address | Kept, also after the visit is removed | `guest_pastor_mail` |

- Sending again replaces the answers. Older versions are not kept.
- A removed visit can be put back for 30 days out of the box. Its link does not work while it is removed.
- The photo can be seen only by people with `guests.pastors`. The page tells a pastor whether the church has one, and does not show it.
- The link's code is left out of the app's error reports.
- The [privacy page](/screens/privacy-page) has a part headed "If you come as a guest pastor".

The tables are described in [Staff and guests](/database/staff-guests), and the file store in [Files](/data/files).

## Settings that change this page

| Setting | Where | What it does |
|---|---|---|
| The open registration link | The foot of [Guest Pastors](/screens/guest-pastors) | On, off, or replaced with a new one |
| The days of a visit, and what is arranged | [The pastor's page](/screens/guest-pastor) | Whether the form asks for the days, and what **Your visit** shows |
| The church's logo | [Settings › App logo](/settings/app-logo) | The logo at the top |
| The church's time zone | [Settings › General](/settings/general) | When the last day of a visit ends |

There is no setting for the questions. They are the same for everybody.

## When something goes wrong

| What happens | What the pastor sees |
|---|---|
| The days are in the past | **Those days are in the past. Please check the year.** |
| The days are over two years away | **Those days are more than two years away. Please check the year.** |
| The visit is longer than 120 days | **A visit is four months at most. Please check the two days, or tell the church.** |
| It has been sent 30 times | **This form has been changed many times. Please tell the church what else has changed.** |
| The visit was removed while the form was open | **This link is not one of ours. Please use the link the church sent you.** |
| The drawn signature is damaged, or far too long | **The signature did not arrive whole. Please clear it and sign again.** |
| The link ran out while the form was open | **This form is closed. Please ask the church for a new link.** |
| The open link was closed meanwhile | **This link is no longer open. Please ask the church for a new one.** |
| 30 registrations are already waiting | **Many registrations are waiting to be looked at. Please contact the church directly.** |
| Five were sent in the last ten minutes | **Please try again in a few minutes.** |
| The connection drops | **Could not reach the server. Check your connection and try again.** What was typed stays |
| Anything else | **The form could not be sent. Please try again.** |

## Where it lives in the code

- `frontend/src/pages/GuestFormPage.tsx`
- `frontend/src/components/GuestFormFields.tsx`
- `frontend/src/components/GuestVisitDetails.tsx`
- `frontend/src/components/SignaturePad.tsx`
- `frontend/src/components/MorePhones.tsx`
- `frontend/src/components/PhoneField.tsx`
- `frontend/src/components/PublicShell.tsx`
- `frontend/src/lib/guestForm.ts`
- `frontend/src/lib/guestPastors.ts`
- `frontend/src/lib/clientErrors.ts`
- `frontend/src/pages/GuestPastors.test.tsx`
- `supabase/functions/push-notify/guestPastor.ts`
- `supabase/migrations/0366_a_directory_of_guest_pastors.sql`
- `supabase/migrations/0367_the_guest_form_asks_what_the_paper_asks.sql`
- `supabase/migrations/0368_a_visit_the_pastor_dates.sql`
- `supabase/migrations/0384_a_guest_pastors_visit_as_arranged_and_an_open_link.sql`
