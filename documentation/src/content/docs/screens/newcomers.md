---
title: Newcomers
description: Where somebody new to the church registers on a phone handed to them, and the list the church keeps of everybody who has.
sidebar:
  order: 18
---

Newcomers is for people who are new to the church. A volunteer starts a form on their own phone and hands the phone over. The newcomer fills it in, is welcomed, and hands it back. What they gave goes straight onto a list that only a few people can read.

It is one entry in the menu, **Newcomers**, under **Attendance**. It has three tabs, and each is a page of its own behind its own right:

| Tab | Address | What it is for |
|---|---|---|
| **Register** | `/newcomers` | Starting the form, showing the QR code, and setting what the form says |
| **By day** | `/newcomers-day` | Who registered on one day, today to begin with |
| **Full list** | `/newcomers-list` | Everybody who has registered: finding, reading, exporting and keeping the list |

The form itself is outside the app, with no menu round it:

| Address | Who it opens for |
|---|---|
| `/welcome/:link` with a pass on the end | Whoever holds the phone. **Start registration** makes this address |
| `/welcome/:link` with the QR code's link on the end | Anybody, with no account, while the QR code is on |
| `/welcome` | A window that is signed in as somebody who may register newcomers |

The pages themselves are called **Register newcomers**, **Newcomers by day** and **Newcomers list**. Their tabs say less, so that three fit across a phone.

Somebody who may open only one of the tabs sees no tabs at all, only that page.

## Who can open it

| Who | Register | By day | Full list |
|---|---|---|---|
| Owner | Yes, always | Yes, always | Yes, always |
| Admin | Yes | Yes | Yes |
| Overwatch | No | No | No |
| Pastor | No | Yes | Yes |
| Team Head | No | No | No |
| Assisting Head | No | No | No |
| Team Coordinator | No | No | No |
| Team Member | No | No | No |
| Church Member | No | No | No |
| Signed out | No | No | No |

- There is no right for opening any of the pages. **Register** opens to whoever holds `newcomers.register` or `newcomers.manage`. **By day** opens to whoever holds `newcomers.day`, `newcomers.view` or `newcomers.manage`. **Full list** opens to whoever holds `newcomers.view` or `newcomers.manage`.
- The church gives those in [Access & Privileges](/settings/access-and-privileges), to any role, a team or one person by name. The same choices are in the card at the foot of each tab, for whoever may see that card.
- **The database enforces who reads the list.** Nobody is sent a row of it without `newcomers.view` or `newcomers.manage`, or one day's rows without `newcomers.day`.

## Who can do what

These are the values out of the box.

One team has something more, given by name and not by standing: **everybody on the Volunteer team has Register**, its Heads with them, and nothing of By day or the Full list. Somebody who joins that team has it from then; somebody who leaves loses it. It is a grant, so it is not in the table above: it shows, and is taken away or given to another team, in the access card at the foot of **Register newcomers**.

| Action | Owner | Admin | Everybody else | Right |
|---|---|---|---|---|
| Start the form on their phone, and see the QR code | Yes | Yes | The Volunteer team only | `newcomers.register` |
| See who registered on one day, and move between the days | Yes | Yes | A Pastor only | `newcomers.day` |
| Read the whole list, search it and export it | Yes | Yes | A Pastor only | `newcomers.view` |
| Add, change and remove people, and import a file | Yes | Yes | No | `newcomers.manage` |
| Set the welcome words, the consent wording and the choices | Yes | Yes | No | `newcomers.manage` |
| Turn the QR code on or off, or make a new one | Yes | Yes | No | `newcomers.manage` |
| Put back or delete for good what was removed | Yes | Yes | No | `newcomers.manage` |

Whoever holds `newcomers.manage` can also read the list and start the form, without the other rights. Whoever holds `newcomers.view` or `newcomers.manage` has **By day** too.

A Pastor has **By day** and the **Full list** out of the box, and not **Register**: they see who registered, search and export the list, and change or remove nobody.

Somebody who holds only `newcomers.day` is never sent a prayer request. A Pastor reads them, as whoever sees the whole list does. The form tells people that only those who look after newcomers read it, and that is whoever sees the whole list.

## What is on the page

### Register

The heading is **Register newcomers**.

| Part | What it shows | Who sees it |
|---|---|---|
| **On your phone** | Three steps, and **Start registration** | Everybody who opens the page |
| **On their own phone** | The QR code, **Show it full screen** and **Copy the link** | Everybody who opens the page, while the QR code is on |
| **What the form says** | A folded card. See [What the form says](#what-the-form-says) | Whoever holds `newcomers.manage` |

**Start registration** opens the form in a new window. The address carries a pass in the name of whoever pressed it, good for twelve hours. That is what lets the form open in a window that is not signed in, as happens on a phone with the app installed.

**Show it full screen** puts the welcome words, a line saying to scan the code, and the code itself over the page, to hold up or leave on a screen at the door.

### The form

At the top: **Welcome**, and **We are glad you are here. Tell us a little about yourself, so we can get to know you.**

| Field | Kind | Needed | Notes |
|---|---|---|---|
| **First name** | Text | Yes | Up to 80 characters |
| **Last name** | Text | No | Up to 80 characters |
| **Phone number** | A country, and the number | Yes | The country starts as United Kingdom. The number is checked against that country's numbers as it is typed, and kept in its international form, with the country code in front. Typing a number that starts with + and its country code changes the country by itself |
| **Another phone number** | A country, and the number | No | Not there until **Add another number** is pressed. Checked the same way. **Take this number off** removes it |
| **Email address** | Text | No | Checked for its shape when it is given |
| **How did you hear about us?** | A list | No | The church's own choices, then **A friend** and **Other** |
| **Who invited you?** | Text | No | Only after **A friend** |
| **How was that?** | Text | No | Only after **Other** |
| **Where do you come from?** | Text | No | Their town or area |
| **Are you a member of another church?** | Yes or No | No | Neither is chosen to begin with |
| **Is this your first visit?** | Yes or No | No | Neither is chosen to begin with |
| **Which service do you come to?** | Two buttons: **English service**, **Malayalam service** | No | Only there once **No** is chosen for the first visit. It is not kept if they go back to **Yes** |
| **Your age group** | A list: Under 18, 18 to 25, 26 to 35, 36 to 50, 51 to 65, Over 65 | No | |
| **Did you come with children?** | Yes or No | No | |
| **May we contact you?** | Yes or No | No | |
| **How would you like us to contact you?** | Three buttons: **Phone call**, **WhatsApp**, **Email** | No | Only there once **Yes** is chosen. Choosing **Email** with no email address given is refused: see below |
| **Is there anything we can pray for with you?** | Longer text | No | Only while the church asks for it. Up to 2,000 characters |
| **Photographs and videos** | A tick, beside the church's consent wording | No | Unticked to begin with. Under it: **Tick the box if you agree. You can register without it.** |

Under the form is one line saying why the church keeps what is given, with a link to the [privacy page](/screens/privacy-page) that opens in a new tab. It is the only link on the page. The button is **Register**.

The boxes take no suggestions from the phone, and each person's boxes have names of their own. So a phone that is passed from hand to hand does not offer the next person what the last one typed.

### The welcome

Once somebody has registered, the church's welcome words fill the screen, with paper falling behind them. Under the words:

| On a phone that was handed over | On their own phone, from the QR code |
|---|---|
| **Thank you, Grace. You are registered.** | The same |
| **Please hand the phone back.** | **You can close this page now.** |
| After 8 seconds the form is there again, empty | It stays until they leave |

**Register another person** brings the empty form back at once, on either.

### What the form says

A folded card on **Register**, for whoever holds `newcomers.manage`.

| Field | What it does |
|---|---|
| **Welcome words** | What fills the screen after somebody registers. Up to 80 characters. Out of the box: "Welcome to Rehoboth" |
| **Consent wording, beside the tick** | What somebody agrees to when they tick. Up to 2,000 characters |
| **How did you hear about us: your own choices** | One on each line, twelve at most. **A friend** and **Other** are always on the form after them and are not typed here. Under the box, a line says everything the form offers, in order |
| **Ask for a prayer request** | A switch. On out of the box |
| **QR code for people’s own phones** | A switch. Off out of the box |
| **Make a new code** | Stops the old code at once and makes another. Only while the code is on |

**Save** keeps the first four. Turning the code on happens at a press. Turning it off, and making a new one, ask first, because a code that has been printed stops working.

### By day

The heading is **Newcomers by day**. It opens on today.

| Part | What it does |
|---|---|
| **Day** | The day shown. Press it to choose any day up to today |
| **Earlier** and **Later** | Go to the nearest day before or after on which somebody registered. Greyed out when there is none |
| **Back to today** | Shows on any day but today |
| A line of numbers | How many people registered that day, or **Nobody registered on** and the day |
| The people | The latest first. Beside each name is the time they registered, except for somebody brought in from a file |

Press a name to open it, as on the full list. A prayer request shows only to whoever may see the whole list. **Change** and **Remove** are there for whoever holds `newcomers.manage`.

On a day nobody registered, a button offers the last day somebody did. The day is part of the address, so the page opens again where it was left. Nothing on this tab can be searched or exported.

### Newcomers list

The heading is **Newcomers list**. Its tab says **Full list**. Whoever holds `newcomers.manage` has **Add somebody** beside it.

| Part | What it does |
|---|---|
| A line of numbers | How many people are on the list, and how many registered this month |
| **Find a newcomer** | Searches names, phone numbers, emails, who invited them, and where they come from. A phone number is found however it was typed |
| **Registered from** and **Up to** | Narrow the list to the days between them |
| **How they heard** | Narrows it to one way of hearing, or to **Not said** |
| **Export to Excel** | A spreadsheet of the people shown. See [The spreadsheet](#the-spreadsheet) |
| **Import a file** | See [Importing a file](#importing-a-file). For `newcomers.manage` |
| **Clear the filters** | Shows while anything is narrowed |

The list is newest first, fifty at a time, with **Show 50 more** under it. A search looks through everybody, not only those drawn.

Each line shows the name, the phone number, how they heard and the day. Press it to open:

| What you see | Notes |
|---|---|
| **Phone** and **Email** | Each is a link that starts a call or an email. A number is shown with its country where it is a whole one |
| **Second phone** | Only when they gave one |
| **Registered** | The day |
| **How they heard about us** | With who invited them, or how it was |
| **Where they come from**, **A member of another church** | **Not said** where they left it |
| **First visit** | **Yes**, or **No, they come to the English service**. Only when they answered |
| **Age group**, **Came with children** | Only when they answered |
| **May be contacted** | **Yes, by WhatsApp**, or an orange **No**. Only when they answered |
| **Photo consent** | **Yes**, **No** or **Not recorded**, with when they answered |
| **How they registered** | On a phone handed to them, and by whom; on their own phone from the QR code; typed in; or brought in from a file |
| **Prayer request** | Only when they wrote one |
| **The consent wording they were shown** | A fold with the exact words, for anybody who answered on the form |
| **Change** and **Remove** | For `newcomers.manage` |

**Change** opens a sheet with what they gave, with the same two phone boxes and the same questions as the form. A number that was brought over as it was written is left alone until somebody changes it; once it is touched it has to be a real number of its country. Their photo consent is shown and cannot be changed there: it is theirs to give, on the form. **Add somebody** opens the same sheet empty, with the day set to today.

**Remove** takes them off at once and shows **Undo**. They wait in **Recently deleted** at the foot of the page, where they can be put back or deleted for good.

### Importing a file

**Import a file** takes a CSV file or an Excel file (`.xlsx`) of up to 5 MB. The first row names the columns.

| Column | Needed | Also understood as |
|---|---|---|
| First Name | Yes | Name, Full Name |
| Phone | Yes | Phone Number, Mobile |
| Second Phone | No | Second Number, Secondary Phone, Other Phone, Alternate Phone |
| Date Of Registration | No | Registered On, Date |
| Last Name | No | Surname |
| Email | No | Email Address |
| Heard From | No | How did you hear about us |
| Referrer | No | Referrer Name |
| Other Details | No | Details |
| Location | No | Where do you come from |
| Member Of Another Church | No | Yes or No |
| First Visit | No | Yes or No. Also read as **First Time** |
| Service | No | **English service** or **Malayalam service**, or just the language. Kept only where First Visit is No |
| May Contact | No | Yes or No |
| Contact By | No | **Phone call**, **WhatsApp** or **Email**. Kept only where May Contact is Yes |
| Age Group | No | As the form's list has it: **18 to 25** or **18-25** |
| Came With Children | No | Yes or No |
| Prayer Request | No | Prayer |

Before anything is kept, the sheet says what it found: how many people it will add, how many are already on the list, how many are in the file twice, and how many have no first name or no phone number. It shows the first three as it read them. Then **Import** adds them.

- Somebody is **already on the list** when their first name and the last ten digits of their phone number match. They are left as they are, so the same file twice adds nobody.
- A phone number of ten digits that begins with 7 gets its 0 back. A spreadsheet drops it.
- A number from a file is kept as it is written. It is not held to a country, because old lists were not written that way.
- A day is read as year-month-day, or as day/month/year. One that cannot be read becomes today.
- Everybody brought in from a file shows **Photo consent** as **Not recorded**.

### The spreadsheet

**Export to Excel** makes `newcomers-` and the day, with one sheet, **Newcomers**. Its columns are Date Of Registration, First Name, Last Name, Phone, Email, Heard From, Referrer, Other Details, Location, Member Of Another Church, Photo Consent, Prayer Request, Second Phone, First Visit, Service, May Contact, Contact By, Age Group, Came With Children and How They Registered. The first columns have the same names an import reads, so an export can be brought back in.

It holds the people shown, so narrowing the list first narrows the file. It can be downloaded or emailed like [every export](/data/exports).

## How it works

### Two ways to the form

```mermaid
flowchart TD
  A[Volunteer presses Start registration] --> B[Form opens with their pass]
  B --> C[Newcomer fills it in]
  Q[Newcomer scans the QR code] --> R[Form opens with the code's link]
  R --> C
  C --> D[Register]
  D --> E[Welcome words]
  E --> F[On the newcomers list]
```

- **With a pass.** The registration carries the name of whoever started it. A pass lasts twelve hours, and stops working the moment its holder may no longer register newcomers.
- **With the QR code.** The registration carries no name. The code works for anybody who has it, so it is counted: forty registrations in ten minutes and four hundred in a day, after which the form asks people to try again in a few minutes. A phone that was handed over is not held to that.
- **The form reads nothing about anybody.** It is sent the welcome words, the consent wording, the choices and whether to ask for a prayer request, and no more.

### One press is one person

The form makes a number for each person as it opens. Pressing **Register** twice, or pressing again after the signal dropped, sends the same number, and the database keeps one person.

### The consent is theirs

The tick is kept as yes or no, with the exact words they were shown and when. Changing the wording later changes nothing for people who have already registered. Nobody else can set it: somebody typed in or brought in from a file is **Not recorded**.

### Live changes

Somebody registering, being changed or being removed shows on an open list, and on an open day, by itself. See [Live updates](/database/live-updates).

## What it tells people

Nothing. No notification and no email comes from these pages.

## What is kept, and for how long

| What | How long | Table |
|---|---|---|
| Everybody who registered, with what they gave | Until somebody with `newcomers.manage` removes them | `newcomers` |
| Somebody who was removed | In Recently deleted for the days set in [Settings › General](/settings/general), then gone for good | `recycle_bin` |
| What the form says, and the QR code's link | Always one row | `newcomer_form` |
| A pass for the form | Twelve hours | `newcomer_form_passes` |

- **No clock clears the list.**
- If the person who registered somebody leaves the app, the newcomer stays and that name goes.
- [Erase data](/settings/erase-data) does not touch the list.

The tables are described in [Newcomers](/database/newcomers).

## Settings that change this page

| Setting | Where | What it does |
|---|---|---|
| Who registers newcomers | [Settings › Access & Privileges](/settings/access-and-privileges), or the card at the foot of the page | `newcomers.register`, which opens **Register** |
| Who sees one day's registrations | The same places | `newcomers.day`, which opens **By day** |
| Who sees the list | The same places | `newcomers.view`, which opens **Full list** and **By day** |
| Who keeps the list | The same places | `newcomers.manage`, which opens all three |
| The welcome words, the consent wording, the choices, the prayer request and the QR code | **What the form says**, on **Register** | See above |
| How long Recently deleted keeps somebody | [Settings › General](/settings/general) | 30 days out of the box |
| The names in the menu and on the tabs | [Settings › Menu](/settings/menu) | Renames the pages |

## When something goes wrong

| What happens | What you see |
|---|---|
| The form's link is off, replaced, or its pass has run out | **This form is not open**, and to ask one of the team or hand the phone back |
| The form cannot be reached | **The form could not be opened**, and to check the connection |
| **Register** is pressed with no first name or phone number | A red box by the button naming each, and each box is marked |
| The phone number is not one of the country chosen | The red box says **That phone number does not look right for the country chosen.** Under the number it says why: too short, too long, or not a number of that country. Choose the right country, or correct it |
| The second number is wrong | **The second phone number does not look right. Correct it, or take it off.** |
| The email does not look like one | The same box says so |
| They chose to be contacted by email and gave no email address | **Give your email address, or choose another way for us to contact you.** |
| No signal when **Register** is pressed | **Could not reach the server. Check your connection and try again.** What was typed stays |
| Too many people register from the QR code at once | **Many people are registering just now. Please try again in a few minutes, or ask one of the team.** |
| A file has no First Name and Phone columns | **This file has no First Name and Phone columns. Its first row should name its columns.** |
| A file cannot be read | **That file could not be read. Save it as CSV or as Excel (.xlsx) and choose it again.** |
| A file is over 5 MB, or names more than 20,000 people | It says so, and to split it |
| Somebody else removed the person first | **They are no longer on the list.** |
| Anything else is refused | A red line by the button says why, and what was typed stays |

## Where it lives in the code

- `frontend/src/pages/NewcomersPage.tsx`
- `frontend/src/pages/NewcomerFormPage.tsx`
- `frontend/src/components/NewcomerFormCard.tsx`
- `frontend/src/components/NewcomerSheets.tsx`
- `frontend/src/components/NewcomerPhones.tsx`
- `frontend/src/components/NewcomerQuestions.tsx`
- `frontend/src/components/PhoneField.tsx`
- `frontend/src/components/RecentlyDeleted.tsx`
- `frontend/src/components/PublicShell.tsx`
- `frontend/src/lib/newcomers.ts`
- `frontend/src/lib/pageOpening.ts`
- `frontend/src/lib/pageAccess.ts`
- `frontend/src/lib/permissionMatrix.ts`
- `supabase/migrations/0460_newcomers_register_and_the_church_keeps_the_list.sql`
- `supabase/migrations/0461_newcomers_by_the_day.sql`
- `supabase/migrations/0462_a_pastor_sees_the_newcomers_of_a_day.sql`
- `supabase/migrations/0463_a_newcomers_number_has_its_country_and_a_second_one.sql`
- `supabase/migrations/0464_a_newcomer_says_if_it_is_their_first_visit_and_how_to_reach_them.sql`
- `supabase/migrations/0466_a_pastor_reads_the_newcomers_list_and_the_volunteer_team_registers.sql`
