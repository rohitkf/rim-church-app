---
title: A person's page
description: Everything on record about one person, on one page to read.
sidebar: {order: 29}
---

This page shows one person: who they are, how to reach them, their teams, when they serve, their family, their DBS check and how their account stands. A DBS check is the official check of somebody's criminal record. Nothing is changed here. It is a page to read, and each part links to the place where it is changed. The address is `/volunteers/` followed by the account's own long code. It opens by pressing somebody's name, or **Full profile**, on [Volunteers](/screens/volunteers), and by pressing a relative's name on another person's page.

## Who can open it

It opens for exactly the people who may open [Volunteers](/screens/volunteers), by the same right: `page.volunteers`, called **Open Volunteers** in Access & Privileges.

| Person | Out of the box | Can the church change it |
|---|---|---|
| Owner | Yes | No, always yes |
| Admin | Yes | Yes, the Owner can take it away |
| Overwatch | No | Yes, by the Volunteers switch in Settings › Overwatch, which starts off |
| Pastor | No | Yes |
| Team Head | No | Yes |
| Assisting Head | No | Yes |
| Team Coordinator | No | Not as a role. It can be given to a person or a team by name |
| Team Member | No | Yes |
| Church Member | No | Not as a role. It can be given to a person by name |
| Signed out | No | No, the page needs a sign-in |

- Somebody who may not open it is taken to the Dashboard. That includes their own page: everybody's own details are in [Settings › Profile](/settings/profile).
- Opening the page does not open everything on it. Contact details, age, family, visa and DBS, and the state of the account each have a right of their own, and the database does not send a part to somebody without its right.

## Who can do what

This is what each kind of person may read out of the box. Only the Owner and an Admin can open the page to begin with, so for the others a Yes counts here only once they have been given the page.

| What can be read or done | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Open the page: name, photo, birthday without the year, wedding anniversary, teams, roles | Yes | Yes | No | No | No | No | No | No | No | `page.volunteers` |
| **How to reach them**, their marital status, and when they joined and last signed in | Yes | Yes | No | No | No | No | No | No | No | `people.contacts` |
| Whole date of birth, and age | Yes | Yes | No | No | No | No | No | No | No | `people.ages` |
| The **Under 18** mark | Yes | Yes | No | No | Yes | Yes | No | No | No | `people.minors` |
| **Family** | Yes | Yes | No | Yes | No | No | No | No | No | `people.family` |
| **Status in the UK and DBS** | Yes | Yes | No | Yes | No | No | No | No | No | `people.compliance` |
| Whether their details are finished, and whether notifications are on | Yes | Yes | No | No | No | No | No | No | No | `people.onboard` |
| **Blocked**, and why | Yes | Yes | No | No | No | No | No | No | No | `people.block` |
| The link **What they can do** | Yes | Yes | No | No | No | No | No | No | No | `app.permissions` |

- Each of these is a cell in [the grid](/access/the-grid), except that the Owner's is always yes. The church can give any of them to another kind of person, or to one person or team by name.
- `people.onboard` can be given to a Team Head, an Assisting Head or a Team Member for their own team only. This page shows its two lines only to somebody who has it for the whole church.
- **On the rota** is sent to everybody who is on a team, to Admins, to whoever may open the Team Rota, and to whoever gives the final approval on checklists.
- While somebody is [previewing](/access/previews) another role, the page hides the parts that role does not hold.

## What is on the page

### The top

| What you see | What it does or means | When it shows |
|---|---|---|
| **People**, with an arrow | Goes back to Volunteers | Always |
| Their name, as the heading | **No name** when none is given | Always |
| Their photo, or their initials | | Always |
| **Owner** | They own the app | It is the Owner. **Admin** is not shown as well |
| **Admin**, **Pastor**, **Overwatch** | What they hold across the whole app | They hold it |
| **Service Flow Coordinator** | They hold that title for a service, on the sign-off team | They hold it |
| **Church Member** | On no team as a core member, and holding no role | Nothing else applies |
| **Under 18**, in orange | They are under 18 | `people.minors` |
| **Blocked**, in red | The account is blocked | `people.block` |
| **You**, in green | It is your own page | On your page |
| A green dot and **Online**, or a grey ring and **Offline** | Whether they have the app open now. It changes by itself | While your phone is connected |
| The names of their core teams, or **Not on a team yet.** | | Always |
| **Blocked on** a day and time, and the reason | The record of the block | `people.block`, while blocked |

Three links sit in the same box:

| Link | Where it goes | When it shows |
|---|---|---|
| **Their card on People** | Volunteers, already searching for their name. Roles, teams, blocking and removing are done there | Always |
| **What they can do** | [Access & Privileges](/settings/access-and-privileges) on this person: everything they can open and do, and why | `app.permissions` |
| **Change your own details** | [Your profile](/settings/profile) | On your own page |

Below that are the parts. On a wide screen they stand in two columns, on a phone in one. A fact nobody has given reads **Not given**.

### About them

| Fact | What it shows | Who sees it |
|---|---|---|
| **First name**, **Last name** | | Everybody who opens the page |
| **Date of birth** | The whole date, with their age in brackets | `people.ages` |
| **Birthday** | The day and month, in place of the date of birth | Everybody else |
| **Marital status** | **Single**, **Married**, **Widowed** or **Divorced** | `people.contacts` |
| **Wedding anniversary** | The date, with the number of years in brackets | Everybody, when there is one. **Not given** is shown only with `people.contacts` |

When the date cannot be right, which means an age under 5 or over 110, the date is followed by **to correct** in red, in place of the age.

### How to reach them

For `people.contacts` only.

| Fact | What it shows |
|---|---|
| **Email** | Pressing it starts an email |
| **Phone** | Pressing it rings them |
| **Address**, or **Address (their parents’)** | The address of their household. For somebody listed as a child of a household, it is their parents' |
| **In an emergency** | Who to ring, what they are to this person, and the number, which can be pressed. When a number is given without a name it says **Their contact** |

### Teams and roles

Each core team with its colour and a label: **Team Head**, **Assisting Head** or **Team Member**. Then each team they help as a guest, labelled **Guest on the team**. Pressing a team opens [its page](/screens/team-page). With none, it says **Not on a team yet.**

### On the rota

| What you see | What it means |
|---|---|
| **In the last 12 months** | How many days they have served, such as **12 days served** |
| **Altogether** | How many days, ever |
| **First served** | The first day they served. **Not given** when they have only shadowed, or have not served yet |
| **Coming up** | The next 5 times they are on the rota, today included, soonest first. **Nothing coming up.** when there are none |
| **Most recent** | The last 5 before today, newest first. **Nothing before today.** when there are none |
| **Never on the rota so far.** | In place of all of it, for somebody who has never been on a rota |

Each line gives the date, the service, the team and the role, with "shadowing" when they were there to learn.

### Family

For `people.family` only. It lists their husband or wife, children, parents, and brothers and sisters. Where there is one in a group it uses the exact word, such as **Wife** or **Son**, if somebody has said which.

- Pressing a relative with an account opens that person's page, for whoever is reading.
- Somebody written in by hand cannot be pressed. Their details follow their name, then "no account".
- **Nobody is linked to them as family.** is shown when there is nobody.
- **Open the family** opens them on the [Families](/screens/families) page, where links are made and taken away.

### Status in the UK and DBS

For `people.compliance` only. **DBS checks** at the top of it opens the [DBS Checks](/screens/dbs-checks) page, where a check is marked.

| Fact | What it shows |
|---|---|
| **Status in the UK** | British or Irish citizen, a kind of settled status, or a kind of visa, as they chose it in their own details |
| **Expires** | When it runs out, if it does |
| **Their comment** | What they wrote beside it, if anything |
| **DBS check** | **No DBS**, **DBS: no details**, **DBS to check** or **DBS verified** |
| **Kind** | Enhanced, Standard or Basic, and who they work with: children, adults, both or other |
| **Certificate number** | |
| **Issued** | The date, and how long ago |
| **Surname on it** | The surname on the certificate |
| **Update Service** | **Yes** or **No**: whether it can be checked online on the government's Update Service |
| **Verified** | When, by whom and what was looked at, or **Not yet** |

The lines from **Kind** down show only once the person has given the details of their check.

### Their account

| Fact | What it shows | Who sees it |
|---|---|---|
| **Joined** | When the account was made | `people.contacts` |
| **Email confirmed** | When they proved the address is theirs, or **Not yet** | `people.contacts` |
| **Last signed in** | The day and time, or **Never** | `people.contacts` |
| **Their details** | **Not been through the joining form**, **Finished on** a day, or **Still to give:** and what is missing | `people.onboard` |
| **Notifications** | **On, on at least one device** or **Not switched on** | `people.onboard` |

"Last signed in" is the last time they typed a password or followed a link. Somebody who stays signed in can use the app every day without it changing.

### The note at the foot

When a part from a fixed list is closed to the reader, the page says so, so that a missing part is not taken for missing facts. It begins **Not on this page for you:**, lists what is not shown, and ends "Each is its own right in Access & Privileges, and the Owner decides who holds it." The list covers contact details, age, family, status in the UK and DBS, and whether their details are finished. A block, the **Under 18** mark and **What they can do** are left out without a word.

### Empty, loading and failed

| What you see | When |
|---|---|
| Grey bars | The person is being read |
| **Nobody has an account by that address. They may have been removed.** | No account has that code |
| A red strip with **Try again** (**Trying…**) and **Dashboard** | The person could not be read |
| **Reading…** in one part | That part is still on its way. The others show as they arrive |
| **This part could not be read. Try again in a moment.** | One part failed. The rest of the page still works |

## How it works

### Putting the page together

```mermaid
flowchart TD
  A["Somebody opens the page"] --> B{"May they open Volunteers?"}
  B -->|"No"| C["Taken to the Dashboard"]
  B -->|"Yes"| D["Name, photo, birthday, teams and roles are read"]
  D --> E{"For each other part, do they hold its right?"}
  E -->|"Yes"| F["The part is read and shown"]
  E -->|"No"| G["It is not asked for, and the foot of the page names it"]
```

### Counting days served

- A day counts once, even with two roles or two services on it.
- Times spent shadowing are listed but do not count as served.
- Only days before today count. Today's service is under **Coming up**.
- It counts being on the rota. It does not ask whether the person clocked in.

### Keeping up to date

A change to the person's teams, roles, family, DBS, rota place or block, made by anybody, appears on the page by itself while it is open. See [Live updates](/database/live-updates).

## What is kept, and for how long

The page writes nothing. What it reads:

| What | Where | How long | More |
|---|---|---|---|
| Name, photo, birthday, anniversary, marital status, contact details | `profiles` | Until the account is removed | [People](/database/people) |
| Status in the UK | `profile_sensitive` | Until the account is removed | [People](/database/people) |
| Roles | `user_roles` | Until taken away | [People](/database/people) |
| Whether their details are finished | `profile_completions` | Until the account is removed | [People](/database/people) |
| Block and reason | `account_blocks` | Until unblocked | [People](/database/people) |
| Teams | `department_members` | Until taken off the team | [Teams](/database/teams) |
| Times on the rota | `rota_assignments` | As long as the service is kept | [Rota](/database/rota) |
| Address and family | `households`, `household_members` | Until unlinked or changed | [Families](/database/families) |
| DBS check | `dbs_details` | Until the person says they have none, or the account is removed | [Families](/database/families) |

There is no export on this page. The one on [Volunteers](/screens/volunteers) covers everybody. How long everything is kept is in [How long things are kept](/data/how-long-things-are-kept).

## Settings that change this page

| Setting | Where | What it changes |
|---|---|---|
| Every right in the table above | [Settings › Access & Privileges](/settings/access-and-privileges) | Who opens the page, and which parts they see |
| The Volunteers switch | [Settings › Overwatch](/settings/overwatch) | Whether Overwatch can open it. It starts off |

## When something goes wrong

| What went wrong | What happens |
|---|---|
| The account has been removed | **Nobody has an account by that address. They may have been removed.** |
| The page is opened with no signal | The red strip, with **Try again** and **Dashboard** |
| One part could not be read | That part says so. The rest stays |
| The right to open the page is taken away while it is open | The person is taken to the Dashboard |
| Something on the page is wrong | It is put right where it is kept: by the person in [their profile](/settings/profile), or on [Volunteers](/screens/volunteers), [Families](/screens/families) or [DBS Checks](/screens/dbs-checks) |

## Where it lives in the code

- `frontend/src/pages/PersonPage.tsx`
- `frontend/src/pages/PersonPage.test.tsx`
- `frontend/src/lib/personProfile.ts`
- `frontend/src/lib/personProfile.test.ts`
- `frontend/src/lib/volunteerExportData.ts`
- `frontend/src/lib/birthDates.ts`
- `frontend/src/lib/familyLinks.ts`
- `frontend/src/lib/dbs.ts`
- `frontend/src/lib/joining.ts`
- `frontend/src/lib/gettingSetUp.ts`
- `frontend/src/lib/accountBlocks.ts`
- `frontend/src/lib/minors.ts`
- `frontend/src/lib/pageOpening.ts`
- `frontend/src/components/Named.tsx`
