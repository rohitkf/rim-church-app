---
title: DBS checks
description: Where everybody stands with their DBS certificate, and where somebody records that they have checked one.
sidebar:
  order: 31
---

This page lists everybody in the church and where they stand with their DBS check: who is still to be checked, who has not given their details, who is verified, and who has none. It is where a person responsible for safeguarding opens somebody's details, sees how to check them, and records that they did. The address is `/dbs`.

DBS stands for Disclosure and Barring Service, the government service that checks somebody's criminal record and sends them a certificate. **The app does not run the check.** It keeps the details people give, and a record that a person at church looked at the certificate.

| Word | What it means |
| --- | --- |
| Certificate | The paper the DBS sends to the person who was checked |
| Enhanced, Standard, Basic | The three kinds of check. Basic is the simplest |
| Workforce | The kind of work an Enhanced or Standard check was for: children, adults, both, or other |
| Update Service | A DBS service that lets an employer look online to see whether a certificate is still up to date |
| Share code | A code a person can give so that somebody else can see their Basic certificate online |
| Verified | Somebody at church has checked the details and recorded it here |

## Who can open it

The right is `people.compliance`, shown in the grid as **"Safeguarding details"**. It covers visas as well as DBS details. See [How rights work](/access/how-rights-work).

| Kind of person | Out of the box | Can the church change it? |
| --- | --- | --- |
| Owner | Yes | No, always yes |
| Admin | Yes | Yes |
| Overwatch | No | Yes, it can be given in the grid. The page switches for Overwatch do not open this page |
| Pastor | Yes | Yes |
| Team Head | No | Yes, it can be given |
| Assisting Head | No | Yes, it can be given |
| Team Coordinator | No | Yes, it can be given |
| Team Member | No | Yes, it can be given |
| Church Member | No | Yes, it can be given |
| Signed out | No | No |

The right is all or nothing: there is no "own team" choice. It can also be given to one person or one team by name.

The app sends somebody without the right back to the [Dashboard](/screens/dashboard). The database checks as well. It gives DBS details only to the person they belong to and to somebody with the right, so what is private does not rest on what the page shows.

### How people get here

- In the menu, under **People & Guests**. For somebody who can also open [Volunteers](/screens/volunteers), it is a tab: open **People**, then press **DBS Checks** at the top. For somebody who can open only this page, **DBS Checks** is in the menu itself.
- The app's [search](/screens/search), by the page's name or by words such as "safeguarding" or "certificate".
- **DBS checks** on [a person's page](/screens/person).

Each card on Volunteers also has a button that says where that person stands, for those with the right. It opens the same window as this page does.

## Who can do what

| What | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | The right |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| See where everybody stands, and their details | Yes | Yes | No | Yes | No | No | No | No | No | `people.compliance` |
| Mark somebody else's as verified | Yes | Yes | No | Yes | No | No | No | No | No | `people.compliance` |
| Mark their own as verified | Yes | No | No | No | No | No | No | No | No | The Owner only |
| Take somebody else's check back | Yes | Yes | No | Yes | No | No | No | No | No | `people.compliance` |
| Take their own check back | Yes | No | No | No | No | No | No | No | No | The Owner only |
| Give, change or remove their own details | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | None needed |

Nobody can type or change somebody else's DBS details, on this page or any other. Each person gives their own, on their [profile](/settings/profile) or when they [join](/screens/joining-form).

## What is on the page

From top to bottom:

### The tabs

**Volunteers** and **DBS Checks**. They are there only for somebody who can open both.

### The heading

**DBS checks**, or the name the church has given the page in [Menu](/settings/menu), with a line under it that says what the page is for.

### The four numbers

| Number | What it counts | Colour |
| --- | --- | --- |
| "to check" | People who have given details that nobody has checked | Amber when above 0 |
| "details not given" | People who said they have a DBS check but have not given its details | Plain |
| "verified" | People whose check is recorded | Green when above 0 |
| "no DBS" | People who said they have no DBS check | Plain |

The numbers are for the whole church. They do not change when you filter or search.

### The filter and the search

**Show** has five choices, each with its count: **Everybody**, **To check**, **No details**, **Verified** and **No DBS**. While somebody is still on the joining form there is a sixth, **No answer**. One is chosen at a time, and it starts on **Everybody**.

**Find a person** searches by name within what the filter shows. Every word typed has to be found, in any order. Capitals and accents do not matter, part of a word is enough, and a small slip in a longer word is forgiven: one letter in a word of 4 to 7 letters, two in a longer one. The box has "Type a name" inside it.

Neither is remembered for the next visit.

### The list

Everybody with an account is in it. Those to check come first, then those with no details, then verified, then no DBS, then those who have not answered, and by name within each. Each line has the person's name (or "No name"), with a sign that says whether they are online, and a label:

| Label | Colour | The line below it |
| --- | --- | --- |
| **DBS to check** | Orange | The kind, the date it was issued, and how old it is in years and months, or "Less than a month old" |
| **DBS: no details** | Blue | "Says yes, and has not given the certificate's details yet. The app asks for them." |
| **DBS verified** | Green | The kind, the date and the age, then the day it was verified and by whom |
| **No DBS** | Grey | "Says they have no DBS check." |
| **DBS: not answered** | Grey | "Has not answered yet. The joining form asks." |

Pressing a line opens that person's window.

| When the list is empty | What it says |
| --- | --- |
| Nothing matches the search | "Nobody by that name here." |
| **To check** is chosen and nobody is waiting | "Nobody is waiting to be checked." |
| Any other time | "Nobody here." |

While the page loads there are three grey bars. If it fails, a red strip says why, with **Try again** and **Dashboard**.

### One person's DBS

This window is headed with the person's name and "DBS". It closes with **Done**, Escape, the cross in the corner, or a press outside it. While something is being saved, **Done** cannot be pressed and the cross is not there.

If they have no DBS check, or have not given the details, it says so in a sentence and there is nothing to mark, though **History** is still there if anything has happened before. Otherwise, from top to bottom:

**Where it stands.** Either "Not checked yet.", or **Verified** with the date and time, who by, and what they checked.

**The details they gave:**

| Detail | When it is there |
| --- | --- |
| **Check** | Always: Enhanced, Standard or Basic |
| **Issued** | Always, with how old it is |
| **Certificate number** | When given. **Copy** copies it, and reads **Copied** for a moment |
| **Share code** | For a Basic check, when given. It goes once the check is marked, if there is a certificate number as well |
| **Surname on the certificate** | Always |
| **Date of birth** | Always. From their profile, or "Not given" |
| **Workforce** | Not for a Basic check: Children, Adults, Children and adults, or Other |
| **On the Update Service** | Not for a Basic check: Yes or No |

**Permission given.** The date and time they agreed, and the words they agreed to: "I give the church permission to use these details to check my DBS certificate, and to keep a record that it was checked."

**How to check it.** The steps for this kind of certificate. They are in [How a certificate is checked](#how-a-certificate-is-checked).

**What you checked.** Three boxes to tick. At least one is needed:

| Box | For a Basic check it reads |
| --- | --- |
| **Checked online, and it is current** | **Seen the shared certificate online** |
| **Seen the original certificate** | The same |
| **Seen their photo ID** | The same |

**Mark as verified** saves it. It cannot be pressed until something is ticked, and reads **Saving…** while it works. If it is refused, a red strip in the window says why and the ticks are cleared.

Once it is verified, the boxes are gone and there is **Take the check back** instead. It works at once, without asking, and reads **Taking it back…** meanwhile. The details stay, and the person goes back to **DBS to check**.

**History** opens to show everything that has happened, with the date and time, newest first:

| Entry | When it is written |
| --- | --- |
| "Gave permission for the check" | They gave or changed their details |
| "Marked verified by", a name, and what was checked | Somebody marked it |
| "No longer verified by", a name, and why | "The check was taken back", or "The details were changed" |
| "Details removed by", their name, and "They no longer say they have a DBS check" | They answered that they no longer have one |

:::note
Nobody except the Owner can check their own. Anybody else who opens their own reads that somebody else has to do it, and there are no buttons. When the Owner marks their own, the record shows the Owner's name against it, and the window says so first.
:::

## How it works

### Where somebody can stand

```mermaid
stateDiagram-v2
  state "No DBS" as none
  state "No details" as details
  state "To check" as check
  state "Verified" as verified
  [*] --> none
  none --> check: They say so and give the details
  details --> check: They give the details
  check --> verified: Somebody marks it verified
  verified --> check: The check is taken back
  verified --> check: They change the certificate
  details --> none: They say they have none
  check --> none: They say they no longer have one
  verified --> none: They say they no longer have one
```

The joining form and the profile take the yes and the details together, so neither puts anybody under **No details**. It is where a person stands whose yes is on record with no details behind it. The app asks them for the details the next time they open it, on the form that finishes their profile. They cannot go on until they give them, or answer that they have no DBS check.

### What a person gives

This is on the **DBS check** card of their profile, and on the joining form.

| Detail | Rule |
| --- | --- |
| Kind | Enhanced, Standard or Basic |
| Certificate number | 12 digits. A Basic check can have a share code instead |
| Share code | Basic only. 4 to 20 letters and numbers |
| Surname on the certificate | Needed, up to 80 letters |
| Date of issue | From 1 March 2002 to today |
| Workforce | Needed, except for a Basic check: Children, Adults, Children and adults, or Other |
| On the Update Service | Yes or no is needed, except for a Basic check |
| Permission | Needed. A tick, given again each time the details are changed and saved |

### How a certificate is checked

```mermaid
flowchart TD
  A["Open the person's window"] --> B{"Which kind?"}
  B -->|"Basic"| C["See the original with photo ID, or the certificate they share online"]
  B -->|"Enhanced or Standard"| D["See the original certificate and photo ID"]
  D --> E{"On the Update Service?"}
  E -->|"Yes"| F["Look it up online too, on GOV.UK"]
  E -->|"No"| G["It cannot be checked online. Compare the name, date of birth and number"]
  C --> H["Tick what you checked"]
  F --> H
  G --> H
  H --> I["Mark as verified"]
```

The window has a link to the [DBS Update Service](https://www.gov.uk/dbs-update-service) on GOV.UK, which is free for this. The app does not send anything there. The person checking types the details in themselves.

### What takes the mark off

If the person changes the kind, the number, the surname, the date, the workforce or the Update Service answer, the **Verified** mark comes off by itself and they are back to **DBS to check**. The history says why. Changing only capitals in the surname, or only the share code, leaves the mark.

If they change something and your window still shows the old details, **Mark as verified** is refused: "These details were changed after you opened them. Look at them again before you mark them verified." The ticks are cleared and the new details are shown.

### Age, not an end date

The app shows how old a certificate is. It never says that one has run out, never takes a mark off because of age, and sends no reminder. When to ask for a new one is for the church to decide.

### More than one person at a time

A change made by the person, or by somebody else checking, appears without reloading. See [Live updates](/database/live-updates).

## What it tells people

This page sends **no** notification, email or phone message. The person finds out from the **DBS check** card on their own profile, which says either that it is verified or that it is waiting to be checked.

## What is kept, and for how long

| What | Table | How long |
| --- | --- | --- |
| Whether somebody has a DBS check | `profile_sensitive` | As long as the account |
| The details, the permission and the check | `dbs_details` | Until the person says they no longer have one, or the account is removed |
| The history | `dbs_log` | As long as the account. Nobody can change or delete an entry |
| A share code | `dbs_details` | Deleted when the check is marked as verified, if there is a certificate number as well |

There is one set of details for each person. New details take the place of the old ones. No picture or file of a certificate is kept, and no timed job clears any of this.

When a person says they no longer have a DBS check, their details are deleted and only the line in the history is left. If the account of whoever checked it is removed, the check stays but the name is blank.

There is no export button on this page. The export on [Volunteers](/screens/volunteers) can include DBS details for somebody with the right, and everybody's own copy of their data includes theirs. See [Exports](/data/exports), [Privacy](/data/privacy) and [People in the database](/database/people).

## Settings that change this page

| Setting | What it changes |
| --- | --- |
| [Access & Privileges](/settings/access-and-privileges) | Who has `people.compliance`. It gives visa details as well as DBS details |
| [Menu](/settings/menu) | What the page is called and where it stands in the menu |

## When something goes wrong

| What you see | Why | What to do |
| --- | --- | --- |
| "You may not check DBS details." or "You may not see DBS details." | The right was taken away while the page was open | Ask the Owner |
| "Somebody else has to check your own DBS." | You cannot check your own | Ask somebody else who has the right |
| "Tick what you checked." | Nothing was ticked | Tick at least one box |
| "They have not given any DBS details." | They removed them while the window was open | Ask them to give them again, if they have one |
| "Open their DBS details again, then mark them verified." | The app could not tell which details you were looking at | Close the window, open it and try again |
| "These details were changed after you opened them. Look at them again before you mark them verified." | They changed something a moment ago | Read the new details, tick again and mark it |
| "Could not mark it verified." or "Could not take the check back." | Something else failed | Try again |
| "Could not reach the server. Check your connection and try again.", or "The server took too long to respond. Check your connection and try again." | No signal, or no answer | Try again when there is signal |
| "No signal. This is waiting, and saves when the signal is back. Keep the app open." | The change was made with no signal | Keep the app open. A second note says when it is saved, or that it did not save and has to be done again |
| A person is under **No details** and will not move | They have not given the certificate's details | Ask them to open the app and fill them in, or to answer no if they have none |

## Where it lives in the code

- `frontend/src/pages/DbsPage.tsx`
- `frontend/src/components/DbsCheckDialog.tsx`
- `frontend/src/components/DbsCard.tsx`
- `frontend/src/components/DbsFields.tsx`
- `frontend/src/components/PageTabs.tsx`
- `frontend/src/components/Named.tsx`
- `frontend/src/components/QueryState.tsx`
- `frontend/src/components/PageGate.tsx`
- `frontend/src/lib/dbs.ts`
- `frontend/src/lib/families.ts`
- `frontend/src/lib/navItems.ts`
- `frontend/src/lib/pageOpening.ts`
- `frontend/src/lib/liveTables.ts`
- `frontend/src/lib/volunteerExport.ts`
- `supabase/migrations/0324_a_dbs_is_details_and_somebody_checks_it.sql`
- `supabase/migrations/0327_the_pastor_sees_dbs_and_families.sql`
- `supabase/migrations/0361_an_admin_starts_with_everything_and_a_claim_pdf_carries_its_receipts.sql`
- `frontend/src/pages/DbsPage.test.tsx`
- `frontend/src/components/DbsCheckDialog.test.tsx`
- `frontend/src/components/DbsCard.test.tsx`
- `frontend/src/lib/dbs.test.ts`
