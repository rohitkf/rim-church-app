---
title: Families
description: Who is linked to whom, drawn as a picture, and where accounts are linked together as a family.
sidebar:
  order: 30
---

This page shows which people in the church are family: husbands and wives, parents and children, brothers and sisters. It is where somebody who looks after the church finds a family, sees it drawn out, links two accounts together, or writes in somebody who has no account. The address is `/families`.

The page has three views, each with its own address:

| Address | What it shows |
| --- | --- |
| `/families` | The list of families, and everybody who is in none |
| `/families?view=all` | The whole church in one picture |
| `/families?person=<id>` | One person's family, and the box where links are made and changed |

A few words used on this page:

| Word | What it means |
| --- | --- |
| Linked | The app knows two people are family, and what they are to each other |
| Household | Up to two adults, and their children. This is how the database keeps a family |
| Family | Every household that is joined to another by a shared person. A grown-up child with a home of their own joins their household to their parents' |
| Written in | Somebody who has no account. Their name was typed in by hand |

Everybody can also look after their own family from their [profile](/settings/profile), where the other person is asked to agree. This page is the one that covers the whole church.

## Who can open it

The right is `people.family`, shown in the grid as **"Link families"**. See [How rights work](/access/how-rights-work).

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

The right is all or nothing. There is no "own team" choice, because a family is not a team's. It can also be given to one person or one team by name.

The app sends somebody without the right back to the [Dashboard](/screens/dashboard). The database checks the right as well: it will not hand over the list of families, or make any change on this page, for somebody who does not have it.

### How people get here

- **Families** in the menu, under **People & Guests**. The church can rename it or move it in [Menu](/settings/menu).
- The app's [search](/screens/search), by the page's name or by words such as "husband", "wife" or "household".
- **Open the family** on [a person's page](/screens/person).

The same box for linking also opens from the **Family** button on a card on [Volunteers](/screens/volunteers).

## Who can do what

| What | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | The right |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| See every family and who is in none | Yes | Yes | No | Yes | No | No | No | No | No | `people.family` |
| Link two other people | Yes | Yes | No | Yes | No | No | No | No | No | `people.family` |
| Say what two people are to each other | Yes | Yes | No | Yes | No | No | No | No | No | `people.family` |
| Unlink two people | Yes | Yes | No | Yes | No | No | No | No | No | `people.family` |
| Write in, change or remove somebody with no account | Yes | Yes | No | Yes | No | No | No | No | No | `people.family` |
| Link themselves to somebody here, without being asked to agree | Yes | Yes | No | No | No | No | No | No | No | `people.family` and `people.contacts` |
| Mark a guest as a member while linking them | Yes | Yes | No | No | No | No | No | No | No | `people.family` and `svc.guests` |

Somebody who has `people.family` but not `people.contacts` links their own family from their profile, like everybody else.

## What is on the page

### Beside every name

People with an account have a small sign beside their name: a green dot for online, a grey ring for offline. Nothing is shown when the app cannot tell, or when the person has no account.

### The list of families

This is what `/families` opens on, headed **Families**, with a line under the heading that says what the page is for.

| What you see | What it is |
| --- | --- |
| **View all** | Opens the whole church in one picture |
| A number, then "families" | How many families there are. Two households joined by one person count as one |
| A number, then "in a family" | How many accounts are in a family. People written in are not counted |
| A number, then "not linked" | How many accounts are in no family. The tile turns amber when it is above 0 |
| **Find a person or a family** | A search box, with "Type a name" inside it. It narrows both lists below. The three numbers do not change |

**Families** comes next, with how many are shown. Each family is a card:

| Part of the card | What it says |
| --- | --- |
| Its name | The adults of the family's main household. A last name they share is written once |
| The line below | "2 adults, 3 children" for one household, "3 brothers and sisters" for a household with no adults in it, or "6 people, 2 generations" where several households are joined. When all of those are one generation it says only "6 people" |
| The names | Everybody in the family. Adults have the stronger colour. Somebody with no account has "· written in" after their name |

The main household is the one with the most adults who have accounts. If two are equal, it is the older generation. A family with nobody named is called "A family", and a person with no name is shown as "No name".

Pressing a card opens that family. A family with no accounts in it at all cannot be opened. Cards are in order of the first adult's last name, then first name. Brothers and sisters with no adult listed come last.

**Not linked to anybody** is the second list, also with how many are shown: everybody with an account who is in no family, in order of first name. Pressing a name, marked **Link**, opens that person's family page, ready to add their family.

| When a list is empty | What it says |
| --- | --- |
| No families yet | "No families are linked yet. Choose somebody below to start one." |
| No family matches the search | "No family has anybody by that name." |
| Nobody is left over | "Everybody is in a family." |
| Nobody left over matches the search | "Nobody by that name is on their own." |

### Everybody in one picture

**View all** opens a page headed **Everybody**. A line at the top gives three counts: how many are on the app, how many are written in, and how many families there are. **Families** at the top goes back to the list.

The same search box is here. A family stays whole in the picture when anybody in it matches. A line under the box says how many families are shown, and how many people who are linked to nobody. With no match it says "Nobody by that name." With no accounts at all it says "Nobody is on the app yet."

People linked to nobody stand in a block after the families. Pressing anybody who has an account opens their family.

### One person's family

This view is headed with the person's name and "family", and **Families** at the top goes back to the list. It shows the picture of everybody they are linked to, and everybody those people are linked to in turn. Under it is **Link or change**, where the family is edited.

| When | What it says |
| --- | --- |
| They have no family yet | "Nobody is linked to", their first name, and "yet. Add their husband or wife, a child, a parent, or a brother or sister below." |
| The account in the address is gone | "That person is not on the app any more." |

### How to read the picture

| What is drawn | What it means |
| --- | --- |
| A circle with a solid edge | Somebody with an account. The circle has their initials (a question mark if they have no name), and their name is under it |
| A circle with a dashed edge, and "Written in" | Somebody with no account |
| A filled circle with a ring round it | The person this page is about |
| A line with "Husband · Wife" on it | A couple. Where nobody has said which is which, it reads "Husband and wife" |
| A dot in the middle of a couple's line | They have children. Each child's line starts there and says "Son", "Daughter" or "Child" |
| A line with "Father · Daughter" on it | A child with one parent listed. It reads "Parent · Child" where the words have not been said |
| A line with "Brother · Sister" on it | Brothers and sisters with no parent listed. Where nobody has said which is which, it reads "Brothers or sisters" |

Brothers and sisters who have a parent listed have no line between them, because the lines to the parent already say it. Each generation stands on its own level, with the oldest at the top. A screen reader is given each line as a sentence.

The picture sits in its own box, up to 70% of the screen's height, and scrolls inside it. A few words above it say how to use it: "Pinch to zoom" on a phone, "Drag somebody to move them" with a mouse.

| To do this | How |
| --- | --- |
| Zoom | **−** and **+**, two fingers on a phone, or the mouse wheel with Ctrl (⌘ on a Mac) held down. It goes from 30% to 200%, and smaller if a big family needs it to fit |
| See all of it | **Fit** |
| Move about | One finger, the scroll bars, or the arrow keys once the picture is selected |
| Move one person out of the way | Drag them with a mouse or a pen, as far as the edge of the picture. Their lines follow. A finger scrolls instead |
| Put everybody back | **Reset**. It appears once somebody has been moved |
| Open somebody's family | Press them, or select them and press Enter. The person the page is about, and anybody written in, cannot be pressed |

Moving somebody is only for looking. It is not saved, and the picture is laid out the same way for everybody each time. It opens large enough to read, on the person it is about.

### Link or change

This is the box where a family is made. It is the same box as the **Family** window on Volunteers.

It has four lists: **Husband or wife**, **Children**, **Parents**, and **Brothers and sisters**. An empty one says "Nobody listed."

For somebody with an account, each line has:

| On the line | What it does |
| --- | --- |
| Their name | |
| A small menu | Says what they are, such as "Husband" or "Wife". Until somebody says, it shows both words. Choosing one saves it at once |
| **Unlink** | Asks first, and says exactly what will come apart. The buttons are **Keep the link** and **Unlink** |

For somebody written in, each line has:

| On the line | What it does |
| --- | --- |
| Their name, and "No account" | |
| Their details | Date of birth and age, school year and school, where they are known |
| A small menu | The same as above |
| **Change** | Opens their details to be edited, in [the same form](#writing-in-somebody-who-has-no-account) they were written in with |
| **Remove** | Asks first: this "takes what is written about them off" the family. "It cannot be undone." The buttons are **Keep them** and **Remove** |

When anybody is written in, a note says "When somebody written in joins the app, link their account here and it takes their place."

#### Add somebody

First choose what they are, from the menu **Choose what they are**: husband, wife, son, daughter, father, mother, brother or sister. Until then it says "Then give their name: somebody on the app, or somebody to write in." A box for the name then appears, with "Start typing their name" inside it.

| In the name box | What happens |
| --- | --- |
| Fewer than 2 letters | Nothing is looked up |
| 2 letters or more | Up to 6 people with accounts, marked **On the app**, and up to 6 guests who have no account, marked **On the guest list**. Under them, whether or not anybody was found: **Not on the app? Add** the name you typed **by hand** |
| It takes about a second or more | "Looking…" |
| No signal | "You are offline, so names cannot be looked up." Guests already loaded can still be found, and a name can still be added by hand |
| It did not work | "Could not look that name up. Try again in a moment." |

#### Linking somebody who has an account

Choosing an account asks you to confirm, and says anything else the link will do. Linking a brother, for example, also makes him the child of the same parents, and linking a mother to somebody with brothers and sisters and no linked parent makes them all her children. **Link** does it and **Cancel** goes back.

If you may also manage the guest list, and somebody of the name you chose is on it, there is a tick box to **mark them as a member too**, "so their teams and rota move to the account". It is ticked already only when the whole name is the same and there is just one match. Only one guest can be ticked. The family is linked first: if the guest list then cannot be changed, the message says so and the link stays.

#### Writing in somebody who has no account

Choosing a guest, or adding a name by hand, opens a short form with the name already filled in. A line above it says what they are being written in as. For a guest it also says to keep the name as it is, so that **Now a member** on the guest list can link them in both places when they join.

| Box | Needed? | Limits |
| --- | --- | --- |
| **First name** | Yes | Up to 60 letters |
| **Last name** | No | Up to 60 letters |
| **Date of birth** | No | A calendar. It cannot be in the future |
| **Gender** | No | Boy or Girl. Only for a son, daughter, brother or sister, and filled in from that word |
| **School** | No | Up to 120 letters. Only for a son, daughter, brother or sister |
| **Year group** | No | Up to 40 letters, such as "Year 6". Only for a son, daughter, brother or sister |

**Save** cannot be pressed without a first name, and **Cancel** closes the form. A name is made of letters and has to start with one. Spaces, hyphens, apostrophes and full stops may stand between them. If a name breaks this, the form says so when **Save** is pressed, and nothing is sent. Capitals and spaces are tidied when you leave the box.

#### What it says when it worked

A message says what was done and stays until the next change is started:

| What you did | What the message says |
| --- | --- |
| Linked somebody | Who "is now linked as" whose wife, son or other word. Then whose children they both are, if they are brother or sister, and who "came too". It ends "They have both been told." or "Everybody it changes has been told." |
| Unlinked somebody | They are "no longer linked to" the person. "They have both been told." |
| Wrote somebody in | They are "written in as" what you chose. "The family has been told." |
| Changed somebody written in | Their "details are saved." |
| Removed somebody written in | They are "taken off" the person's family |
| Said what somebody is | They are "down as" the person's wife, son or other word |

### Searching

The search looks for every word typed, in any order. Capitals and accents do not matter, and part of a word is enough. A small slip is forgiven: one letter in a word of 4 to 7 letters, two in a longer one. The first letters of a name find it too: "ts" finds Tom Smith.

### While it loads, and if it does not

While it loads there are three grey bars. If it fails, a red strip says why, with **Try again** and **Dashboard**.

Nothing typed in a search box is remembered for the next visit. The address does remember which view and which person, so a link to one family can be kept.

## How it works

### What a household allows

- A household has at most **two adults**.
- A person is an adult in at most one household, and a child in at most one. That is how a grown-up can have a home of their own and still be somebody's child.
- Brothers and sisters are children of the same household. They can be linked with no parent listed.
- Changes are made one at a time, so two people linking at the same moment cannot leave a half-made family.

### Linking two people

```mermaid
flowchart TD
  A["Choose what they are"] --> B["Type a name"]
  B --> C{"Who is it?"}
  C -->|"Somebody with an account"| D["Confirm: it says what else will change"]
  C -->|"A guest, or not on the app"| E["Fill in the short form"]
  D --> F{"Does the database allow it?"}
  E --> F
  F -->|"No"| G["It says why, and nothing changes"]
  F -->|"Yes"| H["The household is changed"]
  H --> I["The family is told"]
```

What each kind of link does:

| Link | What happens |
| --- | --- |
| Husband or wife | Their two households become one, and any children come along. The first person's address is kept. If they had none, the other's is used |
| Child | They join the parent's household, and any brothers and sisters already linked to them come too |
| Parent | The same, the other way round |
| Brother or sister | They become children of the same household, so they share the same parents |

An account takes the place of a written-in person where it is plainly the same one. A husband or wife who was written in is replaced by the account linked in their place. A written-in child is replaced when the first name is the same and the date of birth does not disagree. When a child is linked to a parent, a parent written in for that child is replaced if the first name is the same as an adult's in the new household. Any other written-in parent comes along if there is room for a second adult, and is taken off if there is not.

Saying that somebody is the husband also says that the other is the wife, and the other way round. Saying a word does not change who is in the household.

If one of the two had already asked the other from their profile and was waiting, that request is settled by the link.

### Unlinking

| Unlinking | What comes apart |
| --- | --- |
| Husband or wife | The other person leaves the household. The address and the children stay with the person whose page it is |
| A child | They stop being the child of that person, and of the other parent in the household too |
| A parent | The person stops being the child of both parents, and stops being a brother or sister to the other children |
| A brother or sister | They leave the household, and so stop being the child of its parents too |

Because two parents share one household, a child cannot be unlinked from only one of them. The question says so by name before anything is done.

### What this page never shows

It shows names, who is joined to whom, and the word for it. It does not show anybody's address. A written-in person's date of birth and school are shown only in **Link or change**.

### More than one person at a time

A change made by somebody else appears without reloading. See [Live updates](/database/live-updates).

## What it tells people

| When | Who is told | Where |
| --- | --- | --- |
| Two people are linked or unlinked | The adults of the household who have accounts, the people concerned, and any brothers and sisters who came along | [The bell](/screens/notifications-bell), and their phone if [phone messages](/messages/phone-push) are on |
| Somebody is written in, changed or removed | The adults of the household who have accounts, and the person whose family it is | The same |
| What two people are to each other is said | Nobody | |

The bell says "A church Admin has updated your family in the app. Open your profile to see." Pressing it opens their profile. The person who made the change is never told about it. If somebody makes several changes to one household, the same message is not sent again while it is unread and less than 6 hours old.

## What is kept, and for how long

| What | Table | How long |
| --- | --- | --- |
| Each household, with its address | `households` | Until nobody with an account is left in it. Then it is deleted by itself, with anybody written in |
| Who is in it, and what is written about people with no account | `household_members` | Until they are unlinked or removed, or their account is |
| A request one person made to another from their profile | `family_link_requests` | Until it is settled, or either account is removed |

No timed job clears any of this. There is no undo, and nothing here goes to [Recently deleted](/data/recently-deleted). Somebody unlinked by mistake can be linked again. Somebody written in and then removed has to be typed again.

There is no export button on this page. The export on [Volunteers](/screens/volunteers) can include families for people who may see contact details, and everybody's own copy of their data includes their family. See [Exports](/data/exports) and [Families in the database](/database/families).

Who is married to whom is also used by the [Calendar](/screens/calendar) and the [Dashboard](/screens/dashboard), so that a couple's anniversary is shown once and not twice.

## Settings that change this page

| Setting | What it changes |
| --- | --- |
| [Access & Privileges](/settings/access-and-privileges) | Who has `people.family`, `people.contacts` and `svc.guests` |
| [Menu](/settings/menu) | What the page is called and where it stands in the menu |

## When something goes wrong

| What you see | Why | What to do |
| --- | --- | --- |
| "You do not have permission to link families." | The right was taken away while the page was open | Ask the Owner |
| "Link your own family from your profile, where the other person confirms it." | You tried to link yourself, and do not have `people.contacts` | Use your [profile](/settings/profile) |
| "You cannot link your own brother or sister. Ask the Owner to." | The same, for a brother or sister | Ask the Owner |
| Somebody "already has a husband or wife linked. Unlink them first.", or when writing somebody in, "already has a husband or wife listed. Unlink or remove them first." | A person has one husband or wife here | Unlink or remove the old one first |
| Two people "are already linked as husband and wife.", "are already linked as brother or sister.", or one "is already linked as the child of" the other | The link is there already | Nothing to do |
| Two people "are linked as parent and child. Unlink that first.", or "as husband and wife" | They are already family in another way, and cannot be both | Unlink them first, then link them again |
| Somebody "already has two parents listed." | A household has two adults at most | Unlink or remove one of them |
| "That household already has two adults." | The same | The same |
| Somebody "is already linked to a parent." | The child already has a parent in another household | If the two parents are married, link them to each other, and the child belongs to both |
| Two people "each have parents of their own listed. Unlink one of them from their parents first." | Brothers and sisters share parents, and these two do not | Unlink one of them first |
| "It is the other way round already" | The parent and child were given the wrong way round | Unlink them, and link them again |
| "That is not what they are to" somebody. "Unlink them and link them again to change it." | A word can only be changed within its own list | Unlink, then link as the right thing |
| "Those two are not linked.", or "That person is not linked to" somebody | Somebody else has just unlinked them | Nothing to do |
| "That person is not one written in for this family." | Somebody else has just removed them, or linked their account | Nothing to do |
| "That account no longer exists." | The account was removed | Write them in by hand if they are still family |
| "A date of birth cannot be in the future." | The date is wrong | Choose it again |
| "Could not link them.", "Could not unlink them.", "Could not save their details.", "Could not remove them." or "Could not save that." | Something else failed | Try again |
| "Could not reach the server. Check your connection and try again.", or "The server took too long to respond. Check your connection and try again." | No signal, or no answer | Try again when there is signal |
| "No signal. This is waiting, and saves when the signal is back. Keep the app open." | The change was made with no signal | Keep the app open. A second note says when it is saved, or that it did not save and has to be done again |

## Where it lives in the code

- `frontend/src/pages/FamiliesPage.tsx`
- `frontend/src/components/FamilyGraph.tsx`
- `frontend/src/components/FamilyLinksDialog.tsx`
- `frontend/src/components/FamilyCard.tsx`
- `frontend/src/components/PersonPicker.tsx`
- `frontend/src/components/Named.tsx`
- `frontend/src/components/QueryState.tsx`
- `frontend/src/components/PageGate.tsx`
- `frontend/src/lib/families.ts`
- `frontend/src/lib/familyGraph.ts`
- `frontend/src/lib/graphLayout.ts`
- `frontend/src/lib/familyLinks.ts`
- `frontend/src/lib/family.ts`
- `frontend/src/lib/personJoined.ts`
- `frontend/src/lib/personName.ts`
- `frontend/src/lib/guests.ts`
- `frontend/src/lib/searchMatch.ts`
- `frontend/src/lib/pageOpening.ts`
- `frontend/src/lib/notificationLink.ts`
- `frontend/src/lib/liveTables.ts`
- `supabase/migrations/0149_a_family_is_a_household.sql`
- `supabase/migrations/0319_whoever_runs_the_church_can_link_a_family.sql`
- `supabase/migrations/0327_the_pastor_sees_dbs_and_families.sql`
- `supabase/migrations/0361_an_admin_starts_with_everything_and_a_claim_pdf_carries_its_receipts.sql`
- `frontend/src/pages/FamiliesPage.test.tsx`
- `frontend/src/components/FamilyLinksDialog.test.tsx`
- `frontend/src/components/FamilyGraph.test.tsx`
- `frontend/src/lib/graphLayout.test.ts`
