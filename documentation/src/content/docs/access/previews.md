---
title: Previews
description: How the Owner and Admins look at the app as another kind of person, what each preview shows, and what stays their own.
sidebar:
  order: 3
---

An Admin sees nearly every page and button, so it is hard to know what a Team Member sees. A **preview** solves that. It redraws the app as another kind of person would have it: their menu, their pages and their buttons. In the app it is called **Preview as**. In the code and in the house rules the same thing is called "View as".

:::caution
A preview changes what is drawn, not who you are. The information on the pages is still read as you, and anything you save is saved for real, in your name.
:::

## Who can preview

| Person | Can preview |
|---|---|
| Owner | Yes, as every kind of person below, an Admin included |
| Admin | Yes, as every kind of person below except an Admin |
| Everybody else | No. The line is not in their menu |

This is not a right in the grid. It comes with being the Owner or an Admin and cannot be given to anybody else.

## How to start one

1. Press your picture to open the account menu.
2. Press **Preview as**. It is just above **Take the tour**. The line unfolds to a list of names.
3. Choose a name. For the four that belong to a team, choose the team as well.

The menu closes and you are taken to the Dashboard, because the page you were on may be one that person cannot open.

| Name in the list | What it asks next |
|---|---|
| **Church Member** | Nothing |
| **Team Member…** | **Member of which team?** |
| **Team Coordinator…** | **Coordinator of which team?** |
| **Assisting Head…** | **Assisting Head of which team?** |
| **Team Head…** | **Head of which team?** |
| **Overwatch** | Nothing |
| **Pastor** | Nothing |
| **Admin** | Nothing. Only the Owner has this one |

The list of teams says **Loading…** until it is there. **Back** returns from it to the list of names.

## While it is on

An orange strip stays at the top of every page. It says **Previewing as** and who, such as "a Team Member of Media" or "the Head of Welcome". Then:

> Pages and buttons are what they would get; the data is still read with your own access, so lists can show more than theirs would. Anything you save is saved for real, as you.

At its end is **Exit preview**. The strip's button leaves you on the page you are on. The same button is in the account menu, where **Preview as** is already unfolded while a preview is on, and says who. That one takes you to the Dashboard. The label beside your name in the menu shows the kind of person you are previewing.

A preview belongs to one tab of the browser. It is still on after a reload, and it is gone when the tab or the app is closed. Other tabs and other phones are not affected. To change to another preview, leave this one first.

## The previews, one by one

| Preview | Treated as | Teams | Rights it answers with |
|---|---|---|---|
| Church Member | Signed in and nothing more | None | The Church Member column |
| Team Member | A full member of the team you chose | That team only | Church Member, Team Member, that team's own rules and what is given to the team |
| Team Coordinator | A member of that team who coordinates it at **every** service | That team only | The same as a Team Member, with the Team Coordinator column |
| Assisting Head | Assisting Head of that team, and on it | That team only | The same as a Team Member, with the Assisting Head column and what is given to the team's Heads |
| Team Head | Head of that team, and on it | That team only | The same as a Team Member, with the Team Head column and what is given to the team's Heads |
| Overwatch | Overwatch, on no team | Sees all, on none | Church Member, Overwatch, and what [Settings › Overwatch](/settings/overwatch) leaves open |
| Pastor | A Pastor, on no team | None | Church Member and Pastor. Prayer Requests is always open |
| Admin | An Admin, without what is the Owner's alone | Sees all, on none | Church Member and Admin, with every No the church has set for Admins |

Two things to know when reading a preview:

- A real Team Coordinator is one only at the service where the rota puts them. The preview treats every service as theirs, so there is always something to look at.
- A real person may be several kinds at once. A preview shows one kind. To see everything one particular person can do, look them up in [Access & Privileges](/settings/access-and-privileges), under **By person**.

## What it narrows

```mermaid
flowchart TD
  A["A preview is chosen"] --> B["Your roles are swapped for the chosen one"]
  A --> C["Your teams are swapped for the chosen team, or none"]
  B --> D["The menu and the pages that open"]
  B --> E["The buttons on each page"]
  C --> D
  C --> E
  A --> F["Your account stays the same"]
  F --> G["What the database returns"]
  F --> H["What is saved, and in whose name"]
```

| Part of the app | In a preview |
|---|---|
| The menu | Only the pages that kind of person can open |
| Opening a page by its address | Refused, as it would be for them |
| Buttons and forms | Drawn by the church's saved rules for that kind of person |
| The Owner's own things | Gone, in every preview, the Admin one included |
| Your teams | The chosen team, or none. Your own teams are set aside |
| What is given to a team | Counts, when the previewed person is on that team |
| What is given to you by name | Does not count |
| What you are blocked from by name | Does not count |
| Being named to give the [final approval](/screens/checklists) of checklists | Does not count |
| Being named on a [purchase request](/screens/purchase-requests) | Does not count |

### Pages that also narrow what they list

The database answers as you, so a page could show more than the previewed person would have. Where that would mislead most, the app takes the extra away on the screen.

| Page | What it does in a preview |
|---|---|
| [Prayer Requests](/screens/prayer-requests) | Shows general requests, your own, and those given to you or on a prayer list you are on. Private requests, names behind anonymous ones, asking people to pray, running lists and taking a request down follow what Access & Privileges gives that kind of person |
| [Church Feedback](/screens/church-feedback) | Says **Anonymous** in place of the name of an anonymous sender, which only the Owner sees |
| [Expense Claims](/screens/expense-claims) | Lists the claims you raised and those that kind of person would have a part in. Your own name still counts, so your own claims stay |
| [Purchase Requests](/screens/purchase-requests) | Lists what that kind of person could read, and works out whose turn it is from the preview |
| [Arrivals](/screens/arrivals) | Only the chosen team, or every team where that kind of person can open the page |
| The arrivals card on the Dashboard | Only the chosen team |
| Your call times on the [Dashboard](/screens/dashboard) | Shows the chosen team's call time, as if the whole team were called |
| Things waiting on you, on the Dashboard | Leaves out those the previewed person could not deal with |

On other pages a list can hold more than theirs would. The strip at the top says so.

## What stays yours

| Thing | Why |
|---|---|
| Everything read from the database, beyond the pages above | It is still asked for by you |
| Your name, picture and profile | A preview is of a kind of person, not of somebody |
| Your bell and its notifications | They were sent to you |
| Your colours and how the app looks | They are kept on your device |
| Anything you save, send or delete | It happens for real, and your name is on it |

## What is held back during a preview

Some things would be wrong or in the way, so the app leaves them out until the preview ends.

| Held back | Where |
|---|---|
| The tour starting by itself | Everywhere. **Take the tour** still works, and gives the previewed person's tour |
| The notice about what is new | Everywhere |
| The card asking to finish setting up | Dashboard |
| The question about your phone number | Everywhere |
| Emailing a claim to yourself, your own addresses for that, and opening or downloading its PDF | Expense Claims |
| Quiet clearing up of files left behind | Expense Claims, [Guest Pastors](/screens/guest-pastors) and [Inventory](/screens/inventory) |
| Removing your own account | [Your account](/settings/your-account), which says **You are previewing the app as somebody else. Leave the preview to remove your own account.** |

## Preview as, and the Preview tab

There are two things with nearly the same name.

| | **Preview as** in the account menu | The **Preview** tab in [Access & Privileges](/settings/access-and-privileges#preview) |
|---|---|---|
| Shows | The whole app, page by page | One list of pages, green or struck through |
| Who | Owner and Admins | Whoever holds `app.permissions` |
| Choices | Eight, four of them with a team | Six, without a team. Team Coordinator and Assisting Head are not among them |
| What is given to a team | Counted | Not counted |
| Changes | Can save, for real | Changes nothing |
| Good for | "What does a Head of Media have in front of them?" | "Which pages does a Church Member have?" |

## What a preview does not prove

A preview is a good way to check a rule after changing it: that a button has gone, or that a page is in the menu. It is not proof that the database would refuse somebody, because the database never knows a preview is on. The database's own answer is the one described on [How rights work](/access/how-rights-work#where-it-is-enforced), and it is checked by tests.

## What is kept

Only the choice itself, on the device, in the browser's memory for that tab under the name `rim-view-as`. Nothing about previews is stored in the database and nobody is told that one was used.

## For whoever builds the app

- Every rule about who sees or does something on the screen must read the narrowed answer: `can()`, the narrowed roles, and `useOwnMemberships()` or `useMyTeams()` for teams. A page that asks for its own teams by the signed-in account ignores the preview.
- `isSuperAdmin` is false in every preview, so use it only for what is the Owner's alone.
- A screen that hides something from a kind of person hides it in the drawing as well. In a preview the database does not hide it.
- A new kind of person needs a preview in the same change: a member of `ViewAs`, its narrowing in `AuthContext`, its words in `viewAsLabel`, its line in `AccountMenu`, and its name in the tour's step about previews. A test compares the tour with the list.

## Where it lives in the code

- `frontend/src/auth/AuthContext.tsx`
- `frontend/src/lib/viewAs.ts`
- `frontend/src/components/AccountMenu.tsx`
- `frontend/src/components/ViewAsBanner.tsx`
- `frontend/src/lib/usePermissions.ts`
- `frontend/src/lib/usePageAccess.ts`
- `frontend/src/lib/useMyTeams.ts`
- `frontend/src/lib/useOwnMemberships.ts`
- `frontend/src/lib/useTeamCoordinator.ts`
- `frontend/src/lib/useMyFinalApproval.ts`
- `frontend/src/lib/prayer.ts`
- `frontend/src/lib/purchases.ts`
- `frontend/src/lib/onMyWay.ts`
- `frontend/src/components/PageAccessCard.tsx`
- `frontend/src/lib/tour.test.ts`
