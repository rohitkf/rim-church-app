---
title: Settings › Onboarding
description: One table of who has set up what, with buttons to send the tour and to ask people to finish.
sidebar:
  order: 19
---

This room shows, person by person, who has filled in their details, taken the tour, allowed location, turned on notifications and put the app on their phone. From here you can send the tour, and ask people to finish what is left. Its address is `/settings/onboarding`. In the settings hall it is the blue card **Onboarding** under **Tools**, with the line **Who has set up what — details, tour, location, notifications — and asking the rest. Send the tour.**

## Who can open it

| Who | Out of the box |
|---|---|
| Owner | Yes, always |
| Admin | Yes |
| Overwatch | No |
| Pastor | No |
| Team Head | No |
| Assisting Head | No |
| Team Coordinator | No |
| Team Member | No |
| Church Member | No |
| Signed out | No |

- The right is `people.onboard`. In the grid it is the row "Send the tour of the app to somebody, see who has set up what, and ask them to finish". It can be changed in [Access & Privileges](/settings/access-and-privileges).
- The room opens to somebody who holds the right for the **whole church**, or for **their own team**. For a team, it lists and sends to the people on that team only.
- Somebody without it does not see the card, and the address takes them back to the settings hall.
- **The database enforces it.** It lists only the people you may onboard, and refuses a send to anybody else.

The same right also opens the list of phones in [Clock In's settings](/settings/clock-in), and shows what somebody has set up on [Volunteers](/screens/volunteers) and on [their own page](/screens/person).

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| See who has set up what | Yes | Yes | No | No | No | No | No | No | No | `people.onboard` |
| Send the tour to everyone, or to some | Yes | Yes | No | No | No | No | No | No | No | `people.onboard` |
| Ask people to finish setting up | Yes | Yes | No | No | No | No | No | No | No | `people.onboard` |
| See the link to which phone each person uses | Yes | Yes | No | No | No | No | No | No | No | Being an Admin |
| Tick something off for somebody else | No | No | No | No | No | No | No | No | No | Nobody. The ticks are the app's own record |

## What is on the page

On a phone, **All settings** at the top goes back to the hall. On a wide screen the list of rooms stays at the side. The page has two tiles.

### Send the tour

Under the heading it says: "Whoever you send it to gets a notification, and the tour opens for them the next time they open the app — the whole tour for their standing, whether or not they have seen it before."

| Button | What it does | When it can be pressed |
|---|---|---|
| **Send to everyone** | Asks first, then sends the tour to everybody the room lists | Always |
| **Send to those ticked below** | Becomes **Send to 1 person**, or **Send to 5 people**. Sends at once, with no second question | When at least one person is ticked in the table |

### Getting set up

Under the heading it says how it stands, for example "30 all done · 10 with something left. A tick is the app’s own record — it shows that a detail is on their profile, never what it is. Whoever has a detail missing is asked for it before the app opens; asking here is for the rest." Until everything has been read, it says "Who has filled in their details, taken the tour, allowed location and notifications, and put the app on their phone.", and grey bars stand where the table will be.

| What you see | Kind | What it does |
|---|---|---|
| **Ask everyone not yet set up** | Button | Asks first, then asks everybody with something left. Grey when nobody has anything left |
| **Ask the people ticked below** | Button | Becomes **Ask 1 person**, or **Ask 5 people**. Sends at once. Grey until somebody is ticked |
| **Find somebody** | Box | Finds people by name. Capital letters do not matter |
| **Everyone**, **Something left**, **All done** | Three pills | Narrow the table. It starts on **Everyone** each time you come in |
| The table | Table | One row for each person, by first name |

While something is being sent, all the buttons are grey. Afterwards the ticked people are unticked.

### The table

It scrolls inside itself. The headings stay at the top and the names stay at the side. The small sign beside a name shows whether that person is using the app now.

The box beside a name only **picks** the person for the buttons. The green ticks in the columns cannot be pressed.

| Heading | In full | It is ticked when |
|---|---|---|
| **Name** | | This column holds the box, the name, and the small line described below |
| **Profile** | Profile complete | They have been through the [joining form](/screens/joining-form) and nothing on it is missing |
| **Phone** | Phone number | There is a phone number |
| **Birthday** | Date of birth | There is a date of birth, and it can be somebody's. A date that cannot be right counts as missing |
| **Marital** | Marital status | It is answered. If they are married, the anniversary is needed too |
| **Status** | Status in the UK | The kind of visa, whether it runs out, and when. A British or Irish citizen, and somebody settled for good, is asked for nothing more than that |
| **Address** | Home address | First line, town and postcode. The second line may be empty |
| **Emergency** | Emergency contact | A name, how they are related, and a phone number |
| **Tour** | Tour taken | They have taken the tour since it was last sent to them. Sending it again takes the tick away |
| **Location** | Location allowed | Their phone last said that location is allowed |
| **Alerts** | Notifications on | At least one device is set up to receive notifications. A device that has stopped taking them does not count |
| **App** | App installed | They last opened the app from its own icon, not in a browser tab |

A green tick means done. An empty box means not yet.

Under a name there can be a small line made of these parts:

| Words | Meaning |
|---|---|
| "details completed 18 Nov, 07:42" | When they finished their details. Shown only while their profile is complete |
| "tour sent 18 Nov" | The tour has been sent and they have not taken it since |
| "asked 18 Nov" | They were asked to finish. Shown only while something is left |

An empty table says **Nobody by that name.** or **Nobody here.**

Under the table, Admins and the Owner see: "Which phone and browser each person uses, for walking them through allowing location, is in Clock In’s settings." The last words are a link to [Settings › Clock In](/settings/clock-in).

### The question before sending the tour to everyone

| Part | Words |
|---|---|
| Title | **Send the tour to everyone?** |
| Text | "Everybody on the list below", how many that is, and that they get the tour for their standing the next time they open the app, and a notification saying so |
| Buttons | **Cancel** and **Send to everyone** |

### The question before asking everyone

| Part | Words |
|---|---|
| Title | **Ask everyone not yet set up?** |
| Text | It says how many people it is, that they get a notification and a card listing what is left, and that "They can close it and carry on." |
| Buttons | **Cancel** and **Ask them** |

Escape, or a tap outside, closes either question and sends nothing.

### Messages after a press

| Message | When |
|---|---|
| **Tour sent to everyone (40)** | The tour went to everybody the room lists |
| **Tour sent to 3 people** | The tour went to those ticked |
| **Asked 3 people to finish setting up** | The ask went out |
| **Nobody to ask — they have nothing left** | Everybody you ticked was already done |

## How it works

### Sending the tour

```mermaid
sequenceDiagram
  participant A as "Admin"
  participant D as "Database"
  participant P as "Person"
  A->>D: "Send the tour"
  D->>D: "Checks the right for every person on the list"
  D->>D: "Writes down when it was sent"
  D->>P: "Notification in the bell and on the phone"
  P->>D: "Opens the app"
  D->>P: "The tour opens by itself"
  P->>D: "Finishes it or skips it"
  D->>A: "The Tour tick comes back"
```

- The person gets the whole tour for what they are, even if they have seen it before. See [The tour and what is new](/screens/tour-and-news).
- Skipping counts as taken. The tour can always be opened again from the menu under your initials.
- The tour waits until the person has finished the joining form.

### Asking people to finish

```mermaid
flowchart TD
  A["Somebody is asked"] --> B{"Anything left to do?"}
  B -->|"No"| C["Not asked"]
  B -->|"Yes"| D["Notification, and the card is ready"]
  D --> E["They open the app"]
  E --> F{"Anything left on this phone?"}
  F -->|"No"| G["The card closes itself"]
  F -->|"Yes"| H["The card shows what is left"]
  H -->|"They do it"| I["The table shows the new ticks"]
  H -->|"Not now"| J["Closed until they are asked again"]
```

The card is headed **A few things are left to set up**. Under that it says: "The church has asked you to finish these on this phone. None of them stops you using the app — but each one is why something works on a Sunday." It lists only what is left on the phone in the person's hand:

| Line | What it says | Button |
|---|---|---|
| **Take the tour** | "A walk round the pages you can open, a couple of minutes." | **Start the tour** |
| **Allow location** | "Clocking in on a Sunday needs to know this phone is at church." | **Show me how**, which opens the page of steps for that phone |
| **Turn on notifications** | "So a rota change or an alert reaches you while the app is shut." | **Turn on notifications**, which makes the phone ask |
| **Add the app to your home screen** | "Its own icon, no address bar, one tap to open." On an iPhone it adds that this is the only way notifications reach it | **Show me how**, which opens the steps over the page |

- It comes up a second or two after the app opens.
- **Not now**, the cross, Escape or a tap outside closes it until they are asked again. It also marks the line in the bell as read.
- **Start the tour**, and **Show me how** beside location, only put the card aside. What is still left comes up again the next time the app is opened.
- If the person has blocked notifications in their browser, that line says "They are blocked for this site. Your browser’s site settings can undo that." and has no button.
- On an iPhone, the line about notifications comes only once the app is on the home screen, because an iPhone allows notifications only there.
- Missing details are **not** on the card. Somebody with a detail missing is asked for it by the joining form before the app opens.
- The card does not show during the tour, while a new version of the app is waiting, or to an Admin who is [previewing the app as somebody else](/access/previews).

### What the ticks are made from

Nobody sets a tick by hand. The details come from the person's profile. Location and the installed app come from what the phone says each time the app opens. Alerts come from the devices set up to receive them. A phone that has not opened the app lately still shows its last answer.

## What it tells people

| When | Who | Where | What it says |
|---|---|---|---|
| The tour is sent | Everybody it was sent to, except whoever pressed the button | The bell, and the phone | "A tour of the app is waiting for you. It opens the next time you open the app." |
| Somebody is asked to finish | Those with something left, except whoever pressed the button | The bell, and the phone | "A few things are still to do to finish setting up the app. Open it to see them." |

- Both open the Dashboard. No email is sent.
- Somebody cannot turn these two off for their phone.
- Asking again replaces the older unread notice, so they do not pile up.
- Sending the tour twice within six hours does not add a second notice if the first is still unread. The tour is still sent.

## What is kept, and for how long

| What | Where | How long |
|---|---|---|
| Tour seen, tour sent, asked to finish, and by whom | `onboarding` | As long as the account |
| Whether location is allowed, the kind of phone and browser, and whether the app is installed. Never where somebody is | `location_access` | As long as the account |
| When somebody finished their details | `profile_completions` | As long as the account |
| The devices that receive notifications | `push_subscriptions` | As long as the account, or until the device is taken off |

See [Dashboard tables](/database/dashboard), [People](/database/people) and [Notifications](/database/notifications).

## Settings that change this page

| Setting | Where | What it does |
|---|---|---|
| Who can open this room | [Settings › Access & Privileges](/settings/access-and-privileges) | `people.onboard` |

## When something goes wrong

| What happens | What you see |
|---|---|
| You send the tour to somebody who is not yours to send to | **Sending the tour to those people is not open to you.** Nobody on the list gets it |
| You ask somebody who is not yours to ask | **Asking those people is not open to you.** Nobody on the list is asked |
| It could not be sent for another reason | **Could not send the tour.** or **Could not send that.** in a red strip under the second tile's buttons |
| There is no signal when you press | **No signal. This is waiting, and saves when the signal is back. Keep the app open.** It is sent once the signal is back |
| The connection drops part way | **Could not reach the server. Check your connection and try again.** |
| The same press reaches the database twice | It is carried out once |
| The table could not be read | A red strip with the reason, **Try again** and a link to the **Dashboard** |

## Where it lives in the code

- `frontend/src/pages/SettingsPage.tsx`
- `frontend/src/components/OnboardingCard.tsx`
- `frontend/src/components/SetupPrompt.tsx`
- `frontend/src/components/Tour.tsx`
- `frontend/src/lib/onboarding.ts`
- `frontend/src/lib/gettingSetUp.ts`
- `frontend/src/lib/locationAccess.ts`
- `frontend/src/lib/settingsSections.ts`
- `frontend/src/components/OnboardingCard.test.tsx`
- Database functions: `people_setup`, `push_onboarding`, `prompt_setup`, `may_onboard`, `profile_gaps`, `setup_outstanding`, `notify_people`
