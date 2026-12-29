---
title: Your account
description: The Settings room where each person downloads a copy of what the app holds about them, and can remove their own account.
sidebar:
  order: 5
---

This room has two jobs. It gives you a copy of what the app holds about you, and it lets you remove your own account without asking anybody. Its address is `/settings/account`. In the [Settings front page](/settings/hall) it is under You: **Your account**, with the words **A copy of what is kept about you, and removing your account.**

To change your name, phone or address instead, go to [Profile](/settings/profile).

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

There is no right for this room, so the church cannot close it to anybody. The database works out who is asking from their own sign-in. Nobody can ask for another person's copy, or remove another person's account, from here.

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Download a copy of what is kept about you | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | None, everybody's |
| Remove your account | No | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | None, everybody's |

- **The Owner cannot remove their account here.** Somebody has to own the app. The Owner hands it to somebody else first, from [Volunteers](/screens/volunteers), and then this opens to them.
- Removing somebody else's account is done from [Volunteers](/screens/volunteers), with the right `people.remove`.

## What is on the page

The room sits in the [Settings frame](/settings/hall#inside-a-room) and has two cards.

### A copy of what is kept about you

Under the title: **What the app holds that is tied to your account, as one document you can read, print and keep. A place booked at an event is kept by the email address on it, so ask the church for that.** After it is a link, **What the app keeps, and for how long**, to the [privacy page](/screens/privacy-page).

| What you see | What it does |
|---|---|
| **Download a copy** | Makes a document and saves it to your downloads. It opens in any browser, and prints |
| **As a data file** | Saves the same information as the database stores it, column by column, for another program to read |
| **Gathering…** | Shows on the button you pressed while the copy is made. Both buttons wait |

When it is done, a line says what the file is called and how much is in it, such as "42 entries under 11 headings". For the document it adds **Open it from your downloads; it opens in your browser.** For the data file it adds **It opens in any text editor.**

| File | Name | Kind |
|---|---|---|
| The document | `my-data-` and the date, `.html` | A web page kept on your device. Teams, services and people are given by name, and dates are written out |
| The data file | `my-data-` and the date, `.json` | JSON, a plain-text form that programs read |

### Remove your account

A red card. Under the title: **Your details, answers, messages, clock-ins and prayer requests go with it, at once. It cannot be put back.**

What is under that depends on who you are:

| Who | What the card shows |
|---|---|
| Most people | The form below |
| The Owner | **You own this app, and somebody has to. Hand it to somebody else first, from Volunteers, and then your account can be removed here.** |
| Somebody previewing the app as another kind of person | **You are previewing the app as somebody else. Leave the preview to remove your own account.** |

The form starts with: **A line you wrote for a team, such as a debrief note, stays without your name. The church’s own records keep the name written on them: expense claims, giving and Gift Aid, event registrations and the staff rota. If you only want a break from the rota, speak to your team’s head instead: nothing needs removing for that.**

| What you see | Kind | What it does |
|---|---|---|
| **Type your email address to confirm** | Text, needed | Under it is a reminder of which address this account has. Capital letters and spaces at the ends do not matter |
| **Remove my account** | A red button | Greyed until what you typed matches. There is no second question after it |
| **Removing…** | On the button | While it is being done |

When it is done you are signed out on this device and taken to the [sign-in page](/screens/sign-in), which says **Your account has been removed, and what was only yours went with it. The church keeps its own records, such as expense claims and giving.** The line is shown for two minutes, in that tab only.

## How it works

### What the copy holds

The database looks through every table for the ones where your rows would be deleted along with your account, and gives you those rows. Because it looks each time, a new table is included without anybody having to add it. It also gives four facts about the account: the email address you sign in with, when the account was made, when the email address was confirmed, and when you last signed in.

The document puts them under plain headings, such as your profile, your DBS certificate, your family, your teams, your places on the rota, whether you could serve, when you clocked in, messages you posted, what you wrote in team chat, your prayer requests, and notifications sent to you. A heading with nothing in it is left out.

A few tables are left out because they hold only the app's own workings:

| Left out | What it is |
|---|---|
| `push_subscriptions` | The addresses your devices receive notifications at |
| `clock_in_reminded` | That a clock-in reminder was sent |
| `profile_completions` | When your details were first complete |
| `registration_order_undos` | The short time in which a registration can be undone |
| `reception_event_limits` | Which events somebody at Reception is limited to |

Some of the church's own records are in the copy as well, though they stay when an account goes: expense claims you raised or are owed, purchase requests you made, your giving record with its gifts, reports and Gift Aid declarations, your place on the staff rota with its shifts, your household's address and the family written in by hand, and the updates on your prayer requests. Each of these is added by name, so a new record of this kind has to be added too.

Event registrations are not in it. They are kept by an email address and not by an account, so the church has to be asked for them.

### Removing the account

```mermaid
flowchart TD
  A["You type your email address"] --> B{"Does it match this account?"}
  B -->|"No"| C["The button stays grey"]
  B -->|"Yes"| D["You press Remove my account"]
  D --> E{"The database checks again: is it your address, and are you not the Owner?"}
  E -->|"No"| F["Refused, with the reason. Nothing is removed"]
  E -->|"Yes"| G["The invitation and the account are deleted"]
  G --> H["Everything that was yours goes with it"]
  G --> I["Church records stay, no longer joined to an account"]
  H --> J["You are signed out and the sign-in page says it is done"]
  I --> J
```

It happens at once. There is no waiting time and no way back. To use the app again you would start as a new person, by the church's usual [way of joining](/screens/sign-up).

## What is kept, and for how long

### What goes with the account

| About | What goes |
|---|---|
| You | Your profile, emergency contact, dates, status in the UK, DBS details and their history |
| Your family | Your place in the household, and requests to be linked. The household and its address go too when nobody with an account is left in it |
| Serving | Your teams and roles, places on the rota, availability and its history, requests to join a team or be released, clock-ins and their history, "on my way" messages |
| What you wrote | Messages on the board, team chat, prayer requests and answers, call requests, feedback about the app and about the church, alerts you sent, polls you asked, your votes and notes, celebration wishes, your own diary and the times you asked for in a Pastor's |
| The app | The list of exports you emailed, notifications, notification choices and devices, tour progress, rights given to you or blocked for you by name |

### What stays

These are no longer joined to an account. Most of them then say nothing about who it was. Some hold a name written into the record itself, and that name stays.

| About | Stays without your name | Stays with the name written in it |
|---|---|---|
| Money | Purchase requests | Expense claims, whoever a purchase request names as responsible for the item, the history of a claim or a purchase request, and the giving records' list of givers, with their Gift Aid declarations |
| Services | Debriefs, issues you raised, ticks on checklists, who led a set list, places on a stage plan | None |
| Church life | Church updates, calendar events, the history of a piece of equipment | Event registrations, with the email address and phone number given, and the staff rota |
| The app | The activity list, and errors your device reported | None |

These are the church's records rather than yours. [How long things are kept](/data/how-long-things-are-kept) says when each of them is cleared.

Nothing is written down when you download a copy. The file is on your device, and the app keeps no copy of it.

## Settings that change this page

None. What the [privacy page](/screens/privacy-page) says about who to ask is set in [General](/settings/general).

## When something goes wrong

| Message | Why | What to do |
|---|---|---|
| **Could not make the copy.** | The database did not answer, or refused | Try again in a moment |
| **Could not remove the account.** | The same. Nothing was removed | Try again in a moment |
| **That is not the email address of this account, so nothing was removed.** | The address did not match when the database checked it | Type the address shown under the box |
| **The Owner's account cannot be removed. Hand the app to somebody else first.** | You own the app | Hand it on from Volunteers first |
| **Could not reach the server. Check your connection and try again.** | There was no answer | Check your signal |
| The button stays grey | What you typed does not match | Compare it with the address shown under the box |

An Admin sees the database's own words as well as the plain message.

## Where it lives in the code

- `frontend/src/pages/SettingsPage.tsx`
- `frontend/src/components/MyDataCard.tsx`
- `frontend/src/lib/myData.ts`
- `frontend/src/lib/myDataReadable.ts`
- `frontend/src/pages/LoginPage.tsx`
- `frontend/src/pages/PrivacyPage.tsx`
- `supabase/migrations/0334_a_second_step_and_your_own_data.sql`
