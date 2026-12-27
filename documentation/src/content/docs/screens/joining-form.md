---
title: Joining form
description: The one form everybody fills in before the app opens to them, what it asks, who can read each answer, and when it comes back.
sidebar:
  order: 59
---

The joining form asks each person for what the church needs to know about them: a phone number, a birthday, their status in the UK, any DBS check, an address and somebody to ring in an emergency. It has no address of its own. It stands in place of the whole app until it is finished, whichever page was asked for.

A new person meets it the first time they are in. Somebody who has been using the app for years meets it again if something the church asks for is missing. Everything on it can be changed later in [Settings › Profile](/settings/profile).

## Who can open it

Nobody chooses to open it. It appears when it is needed and never otherwise.

| Who | Meets it |
|---|---|
| Owner, Admin, Overwatch, Pastor | Yes, the same as everybody |
| Team Head, Assisting Head, Team Coordinator, Team Member, Church Member | Yes |
| Signed out | No |

- No role lets anybody past it, and there is no right for it in the grid.
- The database works out what is missing. The page in front of the app is what asks for it.
- If the app cannot find out whether something is missing, for example with a poor signal, it opens as usual and asks another time.

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Fill in and save | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | none needed |
| Skip it | No | No | No | No | No | No | No | No | No | nobody can |
| Read somebody's phone, address, marital status and emergency contact | Yes | Yes | No | No | No | No | No | No | No | `people.contacts` |
| Read somebody's whole date of birth, year and all | Yes | Yes | No | No | No | No | No | No | No | `people.ages` |
| Read somebody's UK status and DBS details | Yes | Yes | No | Yes | No | No | No | No | No | `people.compliance` |
| See whose form has something missing | Yes | Yes | No | No | No | No | No | No | No | `people.onboard` |

The last four are how the rights stand out of the box. The Owner can change them for any column, Admin included, or for one person by name, in [Access & Privileges](/settings/access-and-privileges). The database holds to all four. Everybody reads their own answers.

## What is on the page

### The top

| | A new person | Somebody with something missing |
|---|---|---|
| Heading | **Welcome,** and their first name, or **Welcome.** | **A few details are missing.** |
| Under it | **A few things before you start — they go straight onto your profile, and you can change any of them later.** | **The church now asks everybody for these, your address and somebody to ring in an emergency among them. What you gave before is filled in — add what is marked below and you are straight back in.** |
| What is marked in red | Nothing until they press the button | What is missing, from the start |
| The button at the foot | **Finish and go in** | **Save and carry on** |

Above the heading are the app's mark and the church's name. Both say **Anything marked \* has to be filled in.** The form is five boxes, one under the other. The last three have a line under their heading about who can see the answers. The full list is under [What is kept](#what-is-kept-and-for-how-long).

### Who you are

| Field | Needed | What it takes | What it says when wrong |
|---|---|---|---|
| **First name** | Yes | A name of up to 50 letters. Filled in from sign-up | **Enter your first name.**, **Keep it to 50 letters or fewer.**, **First name can only have letters in it.** and what to take out, or **First name has to start with a letter.** |
| **Last name** | Yes, unless the tick is on | The same | **Enter your last name, or tick “I only have one name”.** The other messages are the same |
| **I only have one name** | No | Empties and greys the last name | |
| **Phone** | Yes | A country, then a number | **Enter your phone number.** For a wrong one, see below |
| **Date of birth** | Yes | A day from the calendar. The person has to be between 5 and 110. Their age shows under it, such as **You're 34 years old.** | **Choose your date of birth.**, **A date of birth cannot be in the future.**, **That date of birth would make you under 5. Enter your own date of birth.** or **That date of birth is more than 110 years ago. Check the year.** |

**The phone field.** The country sits beside the number. The United Kingdom, India, Ireland and the United States come first, then every country from A to Z. Typing a number that begins with + picks the country by itself. As a good number is typed, it says **We'll save it as** and the number in its full international form. When it is not right it says one of **Use digits only — spaces and dashes are fine.**, **That looks too short.**, **That looks too long.** or, for example, **That doesn't look like a United Kingdom number.**

### Family

| Field | Needed | What it takes | What it says when wrong |
|---|---|---|---|
| **Marital status** | Yes | **Single**, **Married**, **Widowed** or **Divorced** | **Choose your marital status.** |
| **Wedding anniversary** | Yes, and it shows only for **Married** | A day up to today, in a year at least 14 after the year they were born. Under it: **Shown on the Dashboard and the Calendar, like your birthday.** | **Choose your wedding anniversary.**, **The anniversary can't be in the future.** or **That's too soon after your date of birth.** |

Birthdays and anniversaries are what the Celebrations panel on the [Dashboard](/screens/dashboard) is made from.

### Right to be here, and DBS

| Field | Needed | What it takes | What it says when wrong |
|---|---|---|---|
| **Your status in the UK** | Yes | One of the fifteen below | **Choose your status in the UK.** |
| **Does it have an expiry date?** | Yes, for a status that can run out | **Yes** or **No** | **Answer yes or no.** |
| **Expiry date** | Yes, after **Yes** | A day from the year 2000 to twenty years from now. A date that has passed is taken | **Choose the expiry date.** or **That date doesn't look right.** |
| **Comment (optional)** | No | Up to 300 letters, with a count. It shows once a status is chosen | |
| **Do you have a valid DBS check?** | Yes | **Yes** or **No** | **Answer yes or no.** |

For somebody the form has come back to, the questions about the certificate wait until what they gave before has been read.

Under the DBS question: **Some teams need one. If you are not sure, answer no — a head will tell you. If you answer yes, you are asked for the certificate's details, so that it can be checked.**

| Status | Asked about an expiry date |
|---|---|
| **British citizen**, **Irish citizen**, **Indefinite leave to remain**, **EU settled status** | No |
| **EU pre-settled status**, **Skilled Worker visa**, **Health and Care Worker visa**, **Student visa**, **Graduate visa**, **Dependant visa**, **Spouse or partner visa**, **Minister of Religion visa**, **Visitor visa**, **Refugee or humanitarian protection**, **Other** | Yes |

### The DBS details

A DBS check is the United Kingdom's check of somebody's criminal record, made before they work with children or vulnerable adults. These questions show only after **Yes**.

| Field | Needed | What it takes | What it says when wrong |
|---|---|---|---|
| **Which DBS check is it?** | Yes | **Enhanced**, **Standard** or **Basic**. The rest appears once one is picked | **Choose which DBS check you have.** |
| **Certificate number**. For **Basic**, **Certificate number (if you have the certificate)** | Yes. For **Basic** it, or the share code, or both | 12 digits, from the top right of the certificate. Spaces and dashes are taken out | **Enter the 12-digit certificate number.** or **A DBS certificate number is 12 digits.** and, when it is all digits, how many were typed |
| **Share code (if you applied online)** | **Basic** only | 4 to 20 letters and digits, from their DBS online account on GOV.UK | **Give the share code or the certificate number.** or **That share code does not look right. Copy it exactly as GOV.UK gave it.** |
| **Surname on the certificate** | Yes | Up to 80 letters. Offered from their last name | **Enter the surname on the certificate.** or **Keep the surname to 80 letters or fewer.** |
| **Date it was issued** | Yes | Not in the future, and not before 1 March 2002. How old it is shows under it | **Choose the date the certificate was issued.**, **The date of issue cannot be in the future.** or **No certificate is that old. Check the year.** |
| **Which workforce is it for?** | Yes, except **Basic** | **Children**, **Adults**, **Children and adults** or **Other** | **Choose the workforce the certificate is for.** |
| **Is it on the DBS Update Service?** | Yes, except **Basic** | **Yes** or **No**. It is the yearly subscription that keeps a certificate up to date. Somebody not sure answers no | **Say whether it is on the Update Service.** |
| **I give the church permission to use these details to check my DBS certificate, and to keep a record that it was checked.** | Yes | A tick | **Tick the box to give permission for the check.** |

- The permission is for the details as they stand. Changing any of them takes the tick away, so it has to be given again.
- A line says that the check also uses their date of birth, and that whoever checks it will ask to see the original certificate and photo ID.
- Saying yes here does not mark anybody as checked. Somebody looks at the certificate and says so on [DBS checks](/screens/dbs-checks).

### Where you live

| Field | Needed | Limit | What it says when empty |
|---|---|---|---|
| **Address line 1** | Yes | 120 letters | **Enter the first line of your address.** |
| **Address line 2 (optional)** | No | 120 letters | |
| **Town or city** | Yes | 80 letters | **Enter your town or city.** |
| **Postcode** | Yes | 12 letters, shown in capitals | **Enter your postcode.** |

The address belongs to the household, not the person. A husband and wife linked in the app share one, so the second of them finds it filled in, and changing it changes it for both. While it is being fetched the box says **Loading your address…** If it cannot be fetched, the boxes are shown empty.

### In an emergency

| Field | Needed | What it takes | What it says when wrong |
|---|---|---|---|
| **Their name** | Yes | A name of up to 100 letters | **Enter the name of somebody we can ring in an emergency.**, or what is wrong with it |
| **Who they are to you** | Yes | **Husband**, **Wife**, **Partner**, **Father**, **Mother**, **Son**, **Daughter**, **Brother**, **Sister**, **Other relative**, **Friend** or **Other**. Somebody whose saved answer is **Husband or wife**, **Parent**, **Son or daughter** or **Brother or sister** is offered that one too | **Choose who they are to you.** |
| **Their phone number** | Yes | A number like the one above, and not the person's own | **Enter their phone number.** or **That is your own number. Give somebody else's, who can be rung about you.** |

### The foot of the form

| What you see | What it does |
|---|---|
| A red box: **One thing still needs your attention:** or the number of them, then a list | Shows once they have tried to finish. Each line is a link to its question. A question answered wrongly rather than left empty is followed by **check what you entered** |
| **Finish and go in**, or **Save and carry on** | Saves everything. It reads **Saving…** while it works. With something missing it goes to the first question in the list |
| **You've been signed out on this phone.** **Nothing was saved. Sign in again with your email and password, and you'll come back to this form to finish.** with **Sign in again** | Shows if their sign-in ran out while they were typing |

What is typed is not saved until the button is pressed. Closing the page before that loses it.

## How it works

### When it appears

```mermaid
flowchart TD
  A["Signed in"] --> B{"Ever finished this form?"}
  B -- "No" --> C["The form, as a welcome"]
  B -- "Yes" --> D{"Is any needed answer missing?"}
  D -- "Yes" --> E["The form, with the gaps marked"]
  D -- "No, or could not be asked" --> F["The app"]
  C --> G["Finish and go in"]
  E --> H["Save and carry on"]
  G --> F
  H --> F
```

- It comes last of the things that can stand in the way, after a [second step, a block and a closed app](/screens/closed-blocked-updating).
- What counts as missing is the list of needed fields above. If the app comes to ask for something new, everybody without that answer meets the form once more.
- A date of birth that cannot be theirs counts as missing.

### What happens when it is saved

1. The address is saved, on the household.
2. The DBS details are saved, if the answer is yes and something in them is new.
3. The rest is saved together: names, phone, birthday, family and emergency contact on the profile, and the UK status on the private part of it.
4. The moment they finished is noted, once.
5. The app opens on the page they first asked for.

If one step is refused, the later ones do not happen, the form stays, and it says which part could not be saved.

### Answers that change other answers

| If they say | Then |
|---|---|
| They are no longer **Married** | The wedding anniversary is emptied |
| A status that does not run out | Any expiry date is emptied |
| **No** to the DBS question, having said yes before | The details of the certificate are deleted, and a line in the DBS log says so |
| Something different about a certificate that was already checked | The check no longer counts, and somebody has to check it again. A new share code alone does not undo it |

### Who finishes and who does not

[Settings › Onboarding](/settings/onboarding) shows who still has something missing. It names the question, never the answer. From there somebody can be sent a reminder.

## What it tells people

Saving the form tells nobody.

| What happens | Who is told | Words |
|---|---|---|
| Somebody with `people.onboard` presses the reminder in [Settings › Onboarding](/settings/onboarding) | Each person chosen who still has something to do | A line under the [bell](/screens/notifications-bell): **A few things are still to do to finish setting up the app. Open it to see them.** A new one takes the place of an old one they have not read. Once past this form they also meet a card headed **A few things are left to set up**, with what is left on that phone |

## What is kept, and for how long

| What | Table | Who can read it |
|---|---|---|
| Names | `profiles` | Everybody signed in |
| Phone, emergency contact | `profiles` | The person, and `people.contacts` |
| Marital status | `profiles` | The person, and `people.contacts`, on a [person's page](/screens/person) and in the [volunteers export](/data/exports) |
| Date of birth | `profiles` | The whole date: the person, and `people.ages`. The day and month alone: everybody signed in, for Celebrations |
| Wedding anniversary | `profiles` | Everybody signed in, for Celebrations |
| Address | `households` and `household_members` | The household, and `people.contacts` |
| UK status, expiry date, comment, and whether they have a DBS check | `profile_sensitive` | The person, and `people.compliance` |
| The certificate's details | `dbs_details` | The person, and `people.compliance` |
| What was done to those details, and when | `dbs_log` | The same |
| When somebody first had everything filled in | `profile_completions` | `people.onboard` |

All of it is kept for as long as the account is there, and goes with it when the account is removed. The one exception is the address: it stays while somebody else in the household has an account. Nothing here deletes itself. The person can download it all from [Settings › Your account](/settings/your-account). See [People](/database/people) and [Families](/database/families).

## Settings that change this page

None. The questions are part of the app and the church cannot add to them or switch one off. Around it:

| Where | What it changes |
|---|---|
| [Settings › Access & Privileges](/settings/access-and-privileges) | Who reads the answers: `people.contacts`, `people.ages` and `people.compliance` |
| [Settings › Onboarding](/settings/onboarding) | Who is reminded |
| [Settings › Profile](/settings/profile) | Where a person changes their own answers afterwards |

## When something goes wrong

| What happens | What it means |
|---|---|
| Pressing the button only moves the page | A needed answer is missing. The red list says which |
| **Could not save your address.**, **Could not save your DBS details.** or **Could not save your details.** | The database refused that part. What was typed is still there, so press again. An Admin sees the database's own words as well |
| **You've been signed out on this phone.** | Sign in again and fill it in once more |
| **Could not reach the server. Check your connection and try again.** | No signal. What was typed is still there |
| Somebody says the form came back | Something is missing, or a date of birth that cannot be theirs. The red marks show it |

## Where it lives in the code

- `frontend/src/pages/JoiningPage.tsx`
- `frontend/src/components/ProtectedRoute.tsx`
- `frontend/src/components/DbsFields.tsx`
- `frontend/src/components/PhoneField.tsx`
- `frontend/src/components/OneNameBox.tsx`
- `frontend/src/components/AgeNote.tsx`
- `frontend/src/components/VisaNoteField.tsx`
- `frontend/src/lib/joining.ts`
- `frontend/src/lib/dbs.ts`
- `frontend/src/lib/family.ts`
- `frontend/src/lib/gettingSetUp.ts`
- `frontend/src/lib/ownAge.ts`
- `frontend/src/lib/personName.ts`
- `frontend/src/lib/phone.ts`
- The database functions `my_profile_gaps_for`, `profile_gaps`, `save_household_address`, `save_my_dbs`, `dbs_said_no` and `profile_completion_note`
