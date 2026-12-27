---
title: Privacy page
description: The public page that tells anybody what the app holds about them, who sees it, how long it is kept and how to have it removed.
sidebar:
  order: 61
---

This page tells people, in plain words, what the app keeps about them. It is headed **What the app keeps about you** and its address is `/privacy`. It can be read before anybody gives the app a single detail. The Owner, or whoever looks after the church's settings, can add who to ask and the church's own words.

This is the page people read. What lies behind it, for whoever runs the church's data, is in [Privacy](/data/privacy) and [How long things are kept](/data/how-long-things-are-kept).

## Who can open it

| Who | Can open it |
|---|---|
| Signed out | Yes, anybody with the address |
| Owner, Admin, Overwatch, Pastor, Team Head, Assisting Head, Team Coordinator, Team Member, Church Member | Yes, signed in or not |

There is no right for it and it cannot be closed. It stays open to people who are signed out while the app is closed for maintenance.

It is linked from:

- [Sign in](/screens/sign-in) and [Sign up](/screens/sign-up), as **What the app keeps about you**
- [Settings › Your account](/settings/your-account), beside downloading a copy of what is held, as **What the app keeps, and for how long**
- [Settings › General](/settings/general), beside the boxes that fill in its last parts

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Read it | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | none needed |
| Change who to ask, the postal address and the church's own words | Yes | Yes | No | No | No | No | No | No | No | `settings.general` |
| Download everything held about them, from the link on it | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | none needed |
| Remove their own account, from the link on it | No | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | none needed |

The Owner's account cannot be removed while they are the Owner. They hand the app to somebody else first. `settings.general` is a cell in [Access & Privileges](/settings/access-and-privileges), and the database checks it.

## What is on the page

There is nothing to fill in and nothing to press but links. At the top are the church's logo, if one is set, and its name. At the foot is its name again.

| Heading | What it tells the reader | When it shows |
|---|---|---|
| **What the app keeps about you** | Why the church runs the app, and what the page is for | Always |
| **What you give it** | Name, email and a password nobody can read. Phone, birthday, marriage, photo, emergency contact. Family, including a child written in by name. DBS and visa details for somebody who serves | Always |
| **What it keeps as you use it** | Teams and rota, answers, what a service's planner writes for them to do, what they tick and write, clock-ins with a place read once, being on the way, birthday wishes, expense claims and the addresses they are emailed to, the devices that get notifications, and errors | Always |
| **If you register for an event** | What a registration keeps, and that card numbers never reach the app | Always |
| **If you give to the church** | Gift Aid and gift records, and why they stay for six years even after an account is closed | Always |
| **If you come as a guest pastor** | What the guest form keeps and who sees it | Always |
| **Who can see it** | What everybody signed in can see, which takes in who is using the app at that moment, and what is kept to a few | Always |
| **How long it is kept** | Weeks for most things, and the few that stay longer | Always |
| **Where it is held** | Which companies hold or carry it, in which country, and what the weather service on the Dashboard is told | Always |
| **Your choices** | Correct it, download it, switch notifications and location off, remove the account | Always |
| **Who to ask** | **For anything about your information, ask** the name the church gave, at the email it gave. **By post:** the address it gave | Only when the church has filled in a name, an email or an address |
| **From** and the church's name | The church's own words, with their line breaks | Only when the church has written some |
| **If something is not right** | Speak to the church first, then the Information Commissioner's Office, the United Kingdom's regulator for this | Always |

The last line is **This page describes what the app does. For anything it does not answer, speak to the church.**

### The links in it

| Link | Where it goes |
|---|---|
| **Settings, About you** | [Settings › Profile](/settings/profile) |
| **Settings, Your account** | [Settings › Your account](/settings/your-account), to download a copy or remove the account |
| The email under **Who to ask** | Starts an email to it |

Somebody signed out who presses one of the first two is asked to sign in, and then taken there.

### The boxes that fill in its last parts

They are in [Settings › General](/settings/general), in a box headed **On the page about what is kept**. All are optional, and an empty one leaves its part off the page.

| Field | Kind | Limit | Where it shows |
|---|---|---|---|
| **Who to ask** | One line: a name, or a role such as "The church office" | 120 letters | **Who to ask**. With an email and no name, the page says to ask "the church" |
| **Their email address** | An email address | 254 letters | **Who to ask**, as a link |
| **The church's postal address** | A few lines | 500 letters | **Who to ask**, after **By post:**, on one line with commas |
| **In the church's own words** | A paragraph or more, plain text | 4,000 letters | Under **From** and the church's name |

**Save** (**Saving…**) puts it on the page. It is grey until something has changed and nothing is wrong. **Undo changes** shows once something has changed, and goes back to what is saved. What it may say:

| Message | Why |
|---|---|
| **Saved. It is on the page now.** | It worked |
| **That does not look like an email address.** | The email is not shaped like one |
| **That is longer than the page can show** and the limit | Too many letters |
| **Could not save that.** | The save failed and gave no reason of its own |

:::caution
Anybody at all can read these four, with no account. Put nothing in them that is not for everybody. The **In the church's own words** box is the place for what only the church can say: its reasons in law for keeping each thing, its charity number, its own policy.
:::

## How it works

```mermaid
flowchart TD
  A["Somebody opens /privacy"] --> B["The fixed parts are drawn at once"]
  A --> C["The database is asked for the church's four texts"]
  C --> D{"Anything filled in?"}
  D -- "Yes" --> E["Who to ask, and the church's own words, are added"]
  D -- "No, or no answer" --> F["Those parts are left out"]
```

- **Most of the page is written into the app.** It changes only when the app does. If the church starts keeping something new or changes who sees it, a developer has to change the words here as well.
- **The page does not follow the church's settings.** Where it gives a number, it is one that is fixed in the app: an account never confirmed goes after seven days, a claim's bank details go 30 days after it is paid or turned down. Where the church can choose the number, the page says "some weeks", and each page of the app gives the exact one. The church's own choices are on [How long things are kept](/data/how-long-things-are-kept).
- **It does not follow the grid either.** If the Owner gives somebody a right to read private details, this page does not mention it by itself. The church can say so in its own words.
- The church's own texts are asked for again when the page is opened after 5 minutes.

### Taking a copy, and leaving

```mermaid
flowchart TD
  A["Settings, Your account"] --> B{"What do they want?"}
  B -- "A copy" --> C["A document with everything held about them"]
  B -- "To leave" --> D["Type the account's own email address"]
  D --> E{"Is it theirs, and are they not the Owner?"}
  E -- "No" --> F["Nothing is removed"]
  E -- "Yes" --> G["The account and what is theirs goes at once"]
```

Removing an account cannot be undone. The details of both are on [Settings › Your account](/settings/your-account).

## What it tells people

Nothing. Opening the page, or changing the church's words on it, sends no notification, push or email. People who have read it before are not told that it changed.

## What is kept, and for how long

| What | Where | How long |
|---|---|---|
| The church's four texts | `app_settings`, in `privacy_details`. See [the settings table](/database/settings-table) | Until they are changed or emptied. The words before a change are not kept |

The page keeps nothing about who reads it.

## Settings that change this page

| Where | What it changes |
|---|---|
| [Settings › General](/settings/general), **On the page about what is kept** | Who to ask, their email, the postal address, the church's own words |
| [Settings › App logo](/settings/app-logo) | The logo at the top |

## When something goes wrong

| What happens | What the page does |
|---|---|
| The church's texts cannot be fetched | The page is shown without them. Nothing is said about it |
| The logo cannot be fetched | The church's name stands alone |
| Somebody without `settings.general` tries to save | The database answers **Changing that setting is not open to you.** The box is not shown to them in the first place |

## Where it lives in the code

- `frontend/src/pages/PrivacyPage.tsx`
- `frontend/src/components/PublicShell.tsx`
- `frontend/src/components/PrivacyDetailsCard.tsx`
- `frontend/src/components/MyDataCard.tsx`
- `frontend/src/lib/privacyDetails.ts`
- `frontend/src/lib/myData.ts`
- The database functions `privacy_details`, `set_privacy_details`, `church_logo_path`, `my_data` and `delete_my_account`
