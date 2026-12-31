---
title: Profile
description: Your own page in Settings, with your name, how to reach you, who to ring in an emergency, your dates, DBS check, address and family.
sidebar:
  order: 2
---

Profile is where each person keeps what the church holds about them up to date: their name, phone number, emergency contact, birthday and anniversary, status in the UK, DBS check, address and family. Its address is `/settings/profile`. Most of it saves by itself as you type. The older address `/profile` still leads here.

A DBS check is the UK's check on somebody's criminal record, asked of people who work with children or adults at risk.

## Who can open it

| Who | Out of the box |
|---|---|
| Owner | Yes, always |
| Admin | Yes, always |
| Overwatch | Yes, always |
| Pastor | Yes, always |
| Team Head | Yes, always |
| Assisting Head | Yes, always |
| Team Coordinator | Yes, always |
| Team Member | Yes, always |
| Church Member | Yes, always |
| Signed out | No |

It is only ever your own. There is no right for it, and the church cannot close it to anybody. The database enforces this: a person may change their own record, and somebody else's only with the right `people.edit_others`. Status in the UK and what goes with it can also be changed by somebody with `people.compliance`, and a family by somebody with `people.family`. Changing another person's details is done from [their page](/screens/person), not here.

## Who can do what

These are the values out of the box. Every right named here can be changed in [Access & Privileges](/settings/access-and-privileges).

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| See and change your own details on this page | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | None, everybody's |
| Add your DBS details, change them, remove them | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | None, everybody's |
| Ask somebody to be linked as your family, and answer when you are asked | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | None, everybody's |
| Change your sign-in email address here | No | No | No | No | No | No | No | No | No | Not possible on this page |

What you put here is seen by some other people. This is who:

| What | Owner | Admin | Overwatch | Pastor | Everybody else | Right |
|---|---|---|---|---|---|---|
| Name | Yes | Yes | Yes | Yes | Yes | None, everybody signed in |
| Birthday (day and month) and wedding anniversary | Yes | Yes | Yes | Yes | Yes | None, everybody signed in |
| Year of birth, and so your age | Yes | Yes | No | No | No | `people.ages` |
| That you are under 18, and nothing more | Yes | Yes | No | No | Team Heads and Assisting Heads only | `people.minors` |
| Email, phone, emergency contact, marital status | Yes | Yes | No | No | No | `people.contacts` |
| Address and household | Yes | Yes | No | No | Your linked family only | `people.contacts` |
| Who is in your family, and what was written about those added by hand, without the address | Yes | Yes | No | Yes | Your linked family only | `people.family` |
| Status in the UK, visa expiry, comment, DBS details | Yes | Yes | No | Yes | No | `people.compliance` |
| Mark a DBS check as verified | Yes | Yes | No | Yes | No | `people.compliance` |

## What is on the page

The page is a set of cards, in the order below, inside the [Settings frame](/settings/hall#inside-a-room). **Changes save on their own.** stands under Compliance details. The two cards below it, DBS check and Family & home, save in their own ways. While your record is being read the page says **Loading profile…**.

In the tables, Needed is what the church asks of everybody. On the page itself what is needed is marked with a star. The wedding anniversary is marked only when **Married** is chosen. [Why an answer cannot be left empty](#why-an-answer-cannot-be-left-empty) says what happens when another needed answer is emptied.

### About you

Under the title: **How your name appears on the rota, in chats and on the teams.**

| Field | Kind | Needed | Rules |
|---|---|---|---|
| First name | Text | Yes | Letters, spaces, hyphens, apostrophes and full stops. It has to start with a letter |
| Last name | Text | Yes, unless you have one name | The same |
| **I only have one name** | A tick box | No | **Tick this if you have no last name. You will not be asked for one.** Ticking it empties the last name and locks the box |

- Names are tidied when you leave the box: spaces at the ends go, and each word gets a capital. Names such as O'Brien, McDonald and Anne-Marie keep the capitals they should have. The database does the same tidying again.
- A character that does not belong gets a message such as **First name can only have letters in it. Take out 2.**, or **First name has to start with a letter.**, followed by **Not saved yet.**
- An empty name is never saved over the one you had.

### How to reach you

| Field | Kind | Needed | Rules |
|---|---|---|---|
| Email | Text, greyed | | **The address you sign in with.** It cannot be changed here |
| Phone | A country list and a number | Yes | The number must be right for the country |

- The country list has the most used countries first, under Common, and then all countries.
- As you type, a line says how it will be kept, starting **We’ll save it as**, in the international form with the country's code.
- Typing a number that starts with + changes the country to match.
- When you leave the box, a wrong number says one of **Use digits only — spaces and dashes are fine.**, **That looks too short.**, **That looks too long.**, or that it does not look like a number from that country. A wrong number is not saved.

### In an emergency

A red card, with the line **Somebody we can ring if something happens to you at church.** All three parts are needed.

| Field | Kind | Needed | Rules |
|---|---|---|---|
| Their name | Text | Yes | 100 letters at most, with the same rules as your own name |
| Who they are to you | A list | Yes | Husband, Wife, Partner, Father, Mother, Son, Daughter, Brother, Sister, Other relative, Friend, Other |
| Their phone number | A country list and a number | Yes | The same rules as your own phone. It cannot be your own number |

| Message | When |
|---|---|
| **Enter their name: everybody needs somebody we can ring.** | The name is empty |
| **Choose who they are to you.** | Nothing is chosen |
| **Enter their phone number: everybody needs somebody we can ring.** | The number is empty |
| **Keep it to 100 letters or fewer.** | The name is too long |
| **That is your own number. Give somebody else’s, who can be rung about you.** | It is the same as your phone |

Each is followed by **Not saved yet.** While this card is waiting, the rest of the page goes on saving.

### Dates we celebrate

| Field | Kind | Needed | Rules |
|---|---|---|---|
| Date of birth | A date, with a way to clear it | Yes | Your age must come to between 5 and 110 |
| Marital status | A list | Yes | Single, Married, Widowed, Divorced |
| Wedding anniversary | A date, with a way to clear it | Only if you are married | Not in the future |

Under the date of birth the page says your age, such as "You’re 30 years old.", or in red what is wrong:

- **A date of birth cannot be in the future.**
- **That date of birth would make you under 5. Enter your own date of birth.**
- **That date of birth is more than 110 years ago. Check the year.**
- **That date doesn’t look right.**

A wrong date holds back your name, phone and emergency contact as well, until it is put right. The database refuses the same dates.

A missing one holds back only the three answers in this card, and they stay as they were saved before. The page says **Enter your date of birth.**, **Choose your marital status.** or **Enter the date you married.**, followed by **Not saved yet.** A ticked visa box with no date does the same for the compliance details: **Enter the date it expires. Not saved yet.**

Other people see your birthday as a day and a month, and your anniversary, among the celebrations on the [Dashboard](/screens/dashboard) and on the [Calendar](/screens/calendar). They do not see the year you were born, or your marital status.

### Compliance details

Your status in the UK, which decides whether the church can ask you to do some kinds of work.

| Field | Kind | Needed | Rules |
|---|---|---|---|
| Your status in the UK | A list | Yes | See below |
| **It has an expiry date** | A tick box | No | Hidden once you choose a status that does not run out |
| **Visa expiry** | A date, with a way to clear it | If the box above is ticked | Shows only when it is ticked |
| **Comment (optional)** | Text | No | 300 letters at most, with a counter. Shows once a status is chosen |

| Does not run out, so no date is asked | Can run out |
|---|---|
| British citizen, Irish citizen, Indefinite leave to remain, EU settled status | EU pre-settled status, Skilled Worker visa, Health and Care Worker visa, Student visa, Graduate visa, Dependant visa, Spouse or partner visa, Minister of Religion visa, Visitor visa, Refugee or humanitarian protection, Other |

If these details could not be read, the card is not drawn at all.

### DBS check

This card has its own button. Nothing in it saves by itself. It starts with **Do you have a valid DBS check?** and the answers **Yes** and **No**.

Answering **Yes** opens the form. It opens by itself for somebody who said Yes before and has no details saved. Only the first question shows until a kind of check is chosen.

| Field | Kind | Needed | Rules |
|---|---|---|---|
| Which DBS check is it? | Enhanced, Standard or Basic | Yes | **It is printed on the certificate, near the top.** |
| Certificate number. For a Basic check, **Certificate number (if you have the certificate)** | Text | Yes, except for a Basic check with a share code | 12 digits. Spaces and dashes are dropped. **The 12-digit number at the top right of the certificate.** |
| Share code (if you applied online) | Text | Basic only, if there is no certificate number | 4 to 20 letters and numbers, from your DBS online account on GOV.UK |
| Surname on the certificate | Text | Yes | 80 letters at most. Starts with your last name filled in. **Exactly as the certificate has it, if it differs from your name here.** |
| Date it was issued | A date | Yes | From 1 March 2002 to today. The page says how old it is, such as "3 years 8 months old." |
| Which workforce is it for? | Children, Adults, Children and adults, or Other | Yes, except for Basic | **Printed on the certificate as “Child Workforce”, “Adult Workforce” and so on.** |
| Is it on the DBS Update Service? | Yes or No | Yes, except for Basic | **The yearly subscription that keeps a certificate up to date. If you are not sure, answer no.** |
| **I give the church permission to use these details to check my DBS certificate, and to keep a record that it was checked.** | A tick box | Yes | Unticks itself when any detail above is changed, and starts unticked when saved details are opened again |

The form also says that the check uses your date of birth, from the card above, and that whoever checks it will ask to see the original certificate and photo ID.

| Button | What it does |
|---|---|
| **Save DBS details** | Saves, and says **Saving…** while it does. If something is missing it goes to the first gap and says what is needed |
| **Cancel** | Leaves things as they were. Shows only when details are saved already |

What it says when something is missing or wrong:

| Missing | Wrong |
|---|---|
| **Choose which DBS check you have.** | **A DBS certificate number is 12 digits.** After it comes **That is** and how many you typed, when only the count is wrong |
| **Enter the 12-digit certificate number.** | **That share code does not look right. Copy it exactly as GOV.UK gave it.** |
| **Enter the surname on the certificate.** | **Keep the surname to 80 letters or fewer.** |
| **Choose the date the certificate was issued.** | **The date of issue cannot be in the future.** |
| **Choose the workforce the certificate is for.** | **No certificate is that old. Check the year.** |
| **Say whether it is on the Update Service.** | |
| **Give the share code or the certificate number.** | |
| **Tick the box to give permission for the check.** | |

Once saved, the card shows the check, the certificate number, the date with its age, the surname on it, and one of two states:

| State | Meaning |
|---|---|
| **Waiting to be checked.** | Nobody has checked it yet. The card asks you to have the original certificate and photo ID to hand |
| **Verified**, in green | It was checked, with the date, who by, and what they did: **checked online**, **original certificate seen**, **photo ID seen** |

**Change details** opens the form again. On a verified check it warns you first: **These have been checked. Changing the certificate’s details means they are checked again.**

Answering **No** before anything is saved closes the form and keeps the answer. Answering **No** when details are saved asks before it does anything. **Answering no removes your DBS details from the app, the certificate number with them.** It says what stays: a dated line that you gave permission and, if they were checked, one of who checked them and what they looked at. **If you say yes again later you give the details again.** **Keep them** goes back. **Remove my DBS details** removes them and says **Removing…** while it does.

### Family & home

**Address.** **Where you live now. Everybody gives one; it is shared with your spouse once you are linked.**

| Field | Needed | Longest |
|---|---|---|
| Address line 1 | Yes | 120 |
| Address line 2 | No | 120 |
| Town or city | Yes | 80 |
| Postcode | Yes | 12. Kept in capitals |

While part of it is missing it says **Still needed:** and names the parts, then **Not saved yet.**

**Spouse, children and parents.**

| What you see | What it does | When it shows |
|---|---|---|
| **Add your spouse** | Opens the name box | When you have none here |
| **Do you have children?** with **Yes** and **No** | Keeps your answer | While no child is listed |
| **Add a child**, then **Add another child** | Opens the name box | After **Yes**, or once a child is listed. Any number |
| **Add a parent**, then **Add your other parent** | Opens the name box | Two at most |

**Finding somebody.** The name box says **Start typing their name**, with **Cancel** under it. Two letters are enough. Up to six people are offered, each marked **On the app**. While it looks it says **Looking…**. Without a connection it says **You are offline, so names cannot be looked up.**, and if it fails, **Could not look that name up. Try again in a moment.** There are then two ways on:

- **Choose somebody on the app.** The page asks whether to send them a request, and says that nothing is linked until they confirm. **Send request** sends it and **Back** goes back. Until they answer, a line says **Waiting for** and their name, then **to confirm.**, with **Cancel request** beside it.
- **Not on the app?** The line starting **Not on the app? Add**, with the name you typed, opens the form below with that name in it.

| Field, when adding by hand | Who for | Needed | Rules |
|---|---|---|---|
| First name | All | Yes | 60 letters at most |
| Last name | All | No | 60 letters at most |
| Date of birth | All | No | Not in the future |
| Gender | A child | No | Boy or Girl |
| School | A child | No | 120 letters at most |
| Year group | A child | No | 40 letters at most, such as "Year 6" |

**Save** keeps it and **Cancel** drops it. **Save** is greyed until there is a first name. A name with a character that does not belong is pointed out when you press it.

**A person already listed** shows their name, a green **Linked** or a plain **Added by hand**, and what is known of their birthday, age, school and year.

| Button | What it does | When it shows |
|---|---|---|
| **Edit** | Opens the same form | Somebody added by hand |
| **On the app now? Link their account** | Opens the name box to find their account and send a request. It reads **Close** while the box is open | Somebody added by hand |
| **Unlink** | Asks first, says that your family is told, and has **Yes, unlink** and **Cancel**. On a parent it asks whether you want to leave your parents' home: it takes you out, and never them | Somebody linked |
| **Remove** | Asks first, with **Yes, remove** and **Cancel** | Somebody added by hand |

### Messages that slide in

| Message | When |
|---|---|
| **Profile saved** | Your name, phone, emergency contact or dates were saved |
| **Compliance details saved** | Your status, its expiry or the comment was saved |
| **Address saved** | The address was saved |
| **DBS details saved** | The DBS form was saved |
| **Saved** | You answered No to the DBS question, or a small change in the family card was saved |
| **Family details saved**, **Request sent**, **Request cancelled**, **Removed** | The matching change in the family card |

## How it works

### Saving by itself

The page waits 0.9 seconds after your last change and then saves. The address waits one second. Name, phone, emergency contact and dates are saved together. Compliance details are a second save and the address a third, so one does not wait for another.

- An empty or half-typed phone number, an unfinished emergency contact, or a needed date or marital status left empty holds back only itself. The rest is saved.
- An empty or wrong name, or a date of birth that cannot be right, holds back everything it is saved with.

```mermaid
flowchart TD
  A["You change something"] --> B["The page waits 0.9 seconds after the last change"]
  B --> C{"Is that part right?"}
  C -->|"No"| D["It says what is wrong, and that it is not saved yet"]
  D --> A
  C -->|"Yes"| E["It is sent to the database"]
  E --> F{"Does the database agree?"}
  F -->|"Yes"| G["Profile saved"]
  F -->|"No"| H["A message says it could not be saved"]
```

### Why an answer cannot be left empty

The church asks everybody for the details on this page when they join, on the [joining form](/screens/joining-form). So a needed answer emptied here is not saved: the page says what it is waiting for, and keeps the one on record. If one is missing all the same, or the church starts asking for something new, the joining form comes back the next time the app is opened, with your earlier answers filled in and the gap marked. The needed answers are: names, phone, date of birth, marital status, the anniversary of somebody married, status in the UK, the visa's date where it has one, DBS details after a Yes, address, and the whole emergency contact.

### A DBS check, from start to finish

```mermaid
stateDiagram-v2
  state "No details" as none
  state "Waiting to be checked" as waiting
  state "Verified" as verified
  [*] --> none
  none --> waiting : "Details saved, with permission"
  waiting --> verified : "Somebody with the right checks it"
  verified --> waiting : "The certificate's details are changed"
  waiting --> none : "Answered No"
  verified --> none : "Answered No"
```

The checking is done on the [DBS checks page](/screens/dbs-checks) by people who hold `people.compliance`. Changing only the share code does not undo a check.

### Linking a family

```mermaid
sequenceDiagram
  participant A as You
  participant App as The app
  participant B as Your spouse
  A->>App: "Send request"
  App->>B: "A notification, and a card on their Dashboard"
  alt "They press Confirm"
    B->>App: "Confirm"
    App->>App: "Puts you both in one household with one address"
    App->>A: "They confirmed it"
  else "They press Not me"
    B->>App: "Not me"
    App->>A: "They did not confirm it"
  end
```

- The person asked sees **Family requests** on their [Dashboard](/screens/dashboard), with **Confirm** and **Not me**. **Not me** opens a line, **Why not?**, for a reason that can be left empty; whoever added them reads it in their notification.
- A household is one address, with two adults at most and any number of children.
- When two people link as spouses, their two households become one: the household of whoever asked. The children of both are kept. A spouse written in by hand in the other household is dropped. The other household's address is taken only if this one has none.
- Linking a child or a parent brings the child into the parent's household, and joins to it any household the child was already listed in as a child.
- Unlinking takes the person out of the family. Somebody linked as a son or daughter can take only themselves out, and the adults of the home can take out anybody. A household goes when nobody with an account is left in it.
- Somebody linked keeps their own name and birthday. You cannot edit theirs. Their full date of birth is shown only to people who hold `people.ages`.

[Families](/screens/families) shows the whole church's families to the people allowed to see them.

## What it tells people

| When | Who is told | Where | The words | Where it opens |
|---|---|---|---|---|
| You ask somebody to be linked as your family | That person | Bell and phone | **Somebody has added you as their spouse. Open the app to see who and say if that is right.** The word changes with who you said they are | The Dashboard |
| They confirm | You | Bell and phone | **The person you added as your spouse confirmed it. You are linked.** | This page |
| They press Not me | You | Bell and phone | **The person you added as your spouse did not confirm it.** | This page |
| Somebody in your family unlinks somebody with an account | The adults of the household, and whoever was unlinked, but not whoever did it | Bell and phone | **Your family in the app has changed. Open your profile to see.** | This page |
| Somebody allowed to link families changes yours for you | You | Bell and phone | **A church Admin has updated your family in the app. Open your profile to see.** | This page |

Nobody is told when you change your name, phone, dates or address. No email is sent from this page.

## What is kept, and for how long

| What | Table | For how long |
|---|---|---|
| Name, phone, emergency contact, dates, marital status | `profiles` | While you have an account |
| Status in the UK, visa expiry, comment, the Yes or No about a DBS | `profile_sensitive` | While you have an account |
| DBS details, and that they were checked | `dbs_details` | Until you answer No, or your account goes |
| When permission was given, and each time a check was made, undone or removed | `dbs_log` | While you have an account |
| The household's address, and whether you have children | `households` | Until nobody with an account is left in it |
| Who is in the household | `household_members` | Until they are unlinked or removed |
| Requests to be linked | `family_link_requests` | Until they are answered or cancelled |

- The tables are described in [People](/database/people) and [Families](/database/families).
- There is no undo here. Removing a family member or your DBS details is for good, and you would add them again.
- [Your account](/settings/your-account) gives you a copy of it all, and is where you can remove your account.

## Settings that change this page

No setting changes the page itself. The rights in the second table above decide who else sees what you put here. They are changed in [Access & Privileges](/settings/access-and-privileges).

## When something goes wrong

| Message | Why | What to do |
|---|---|---|
| **Not saved yet.** after another message | That part is missing or wrong | Put right what the message names. It then saves by itself |
| **Could not save your profile.** | The database refused the change, or something failed | Try again in a moment. An Admin sees the database's own words as well |
| **Could not save your compliance details.** | The same, for your status and its dates | The same |
| **Could not save your DBS details.** or **Could not save your answer.** | The same, in the DBS card | Press the button again |
| **Could not save that.** | The same, in the family card | Try again |
| **Could not reach the server. Check your connection and try again.** | There was no answer from the server | Check your signal |
| **You are already linked.** | You asked somebody who is in your family here already | Nothing |
| **Choose somebody else.** | You chose yourself | Choose the right person |
| **That household already has two adults.** | One of you is already linked to a spouse | Unlink first |
| **That account no longer exists.** | They have left the app | Add them by hand |

## Where it lives in the code

- `frontend/src/pages/ProfilePage.tsx`
- `frontend/src/components/DbsCard.tsx`
- `frontend/src/components/DbsFields.tsx`
- `frontend/src/components/FamilyCard.tsx`
- `frontend/src/components/PersonPicker.tsx`
- `frontend/src/components/PhoneField.tsx`
- `frontend/src/components/OneNameBox.tsx`
- `frontend/src/components/AgeNote.tsx`
- `frontend/src/components/VisaNoteField.tsx`
- `frontend/src/lib/joining.ts`
- `frontend/src/lib/personName.ts`
- `frontend/src/lib/ownAge.ts`
- `frontend/src/lib/dbs.ts`
- `frontend/src/lib/family.ts`
- `frontend/src/lib/phone.ts`
- `supabase/migrations/0149_a_family_is_a_household.sql`
- `supabase/migrations/0324_a_dbs_is_details_and_somebody_checks_it.sql`
