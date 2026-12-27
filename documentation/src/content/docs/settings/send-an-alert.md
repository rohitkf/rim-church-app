---
title: Send an Alert
description: How to send a message that stops everybody, some teams or a few people until they have read it, and what happens when it is sent.
sidebar:
  order: 17
---

This room sends an alert: a short message that rings a person's bell and phone, and stays on their screen until they press a button to say they have read it. It can go to everybody, to some teams, or to people picked by name. Its address is `/settings/alerts`. In Settings it is the row **Send an Alert**, "Interrupt everybody, a team, or a few people."

:::caution
An alert cannot be taken back or corrected. Once it is sent, it is on people's phones.
:::

## Who can open it

| Person | Out of the box |
| --- | --- |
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

- One right opens the room and sends: `msg.alert`.
- The church can change it in [Access & Privileges](/settings/access-and-privileges). The Owner can take it from Admins, and it can be given to another role, a team or one person by name.
- Whoever holds it can reach everybody. It cannot be given for one team only. A Team Head has a different, smaller alert for that. See [the team's own alert](#the-teams-own-alert).
- Somebody without the right does not see the row. If they go to the address, they are sent to the front of Settings.
- The database checks the right again as the alert is sent.

## Who can do what

| Action | Right | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Send an alert to everybody, any team or any person | `msg.alert` | Yes | Yes | No | No | No | No | No | No | No |
| See what was sent lately, here and in [search](/screens/search) | `msg.alert` | Yes | Yes | No | No | No | No | No | No | No |
| Choose when that record clears | `settings.pages` | Yes | Yes | No | No | No | No | No | No | No |
| Alert one team, from the team's own page | `msg.alert_team` | Yes | Yes | No | No | Their teams | Their teams | No | No | No |
| Receive an alert | None | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |

## What is on the page

At the top it says: "It rings their bell and phone, and stays on screen until they dismiss it."

### Who it goes to

Three buttons side by side. One is always chosen.

| Choice | What it means |
| --- | --- |
| **Everybody** | "Every account in the church." This is what is chosen when the page opens |
| **Teams** | "Everyone on the teams you pick, and whoever leads them." |
| **People** | "Only the names you pick." |

| What you see | What it does | When |
| --- | --- | --- |
| A list of teams with tick boxes, each with its colour | Tick every team it should go to | **Teams** is chosen |
| **Find somebody** | Type part of a name to make the list shorter | **People** is chosen |
| The names picked so far, each with a cross | Press one to take it off. They stay while you search for somebody else | Somebody is picked |
| A list of people with tick boxes | Tick everybody it should go to | **People** is chosen |
| **Nobody by that name.** | The search found nobody | **People** is chosen |

### What it says

| Field | Needed | Limit |
| --- | --- | --- |
| **What it says** | Yes | 500 letters. The count is under the box, and the box takes no more |

It is plain text. There is no picture and no link to press.

### Sending it

| Button | What it does |
| --- | --- |
| **Send this alert** | Checks what you wrote. If something is missing, a red box says **Not sent:** and lists it. Press a line in it to go to that place. If all is well, it asks you to be sure |
| **Yes, send it** | Sends it. It reads **Sending…** while it works. Then the box is emptied, and a green line says how many it reached, such as "Sent to 12 people." |
| **Not yet** | Goes back. Nothing is lost |

Before **Yes, send it** can be pressed, an orange line says in words who is about to be stopped: "This interrupts everybody in the church. They cannot carry on in the app until they have read it." For teams it names them, and adds "and whoever leads" them. For people it says their names. Read that line. It is the last chance to see that the alert is going to the wrong people.

### Recently sent

A list of the five newest alerts, newest first. It is not drawn at all when there is none.

| What you see | What it means |
| --- | --- |
| **Everybody**, **Teams** or **People** | Who it went to |
| "… reached" | How many people got it. The sender is not counted |
| How long ago | When it was sent |
| The words | What it said |
| "Clears in …" | A clock that counts down to when the list is emptied. It is not there when the day is Never |

## How it works

```mermaid
sequenceDiagram
  participant S as Sender
  participant D as Database
  participant P as Push service
  participant R as Each person
  S->>D: Yes, send it
  D->>D: Checks the right, the words and who it is for
  D->>D: Writes the record, and one notification a person
  D-->>S: Sent to N people
  D->>P: Asks for a push to each phone
  P-->>R: The phone buzzes
  D-->>R: The alert stops their screen
  R->>D: Okay: marked as read
```

- **Everybody** means every account there is, whatever the person's role, on a team or not.
- **Teams** means everybody on the team, and also its Team Heads and Assisting Heads who are not on its roster. Somebody on two of the teams gets it once.
- **The sender never gets their own alert**, even if they are on the team or picked themselves by name.
- An alert that comes out with nobody to send to is still written down in **Recently sent**, as "0 reached".
- Pressing twice does not send twice. The database knows it is the same press.
- With no signal it is refused at once. Other things in the app wait for the signal to come back. An alert does not, because one that went out hours late could do harm.
- It does not send an email.

### What people see

Whoever has the app open sees the alert in the middle of the screen, over whatever they were doing. Somebody whose app is closed gets a push, if they have allowed notifications on that phone, and sees the alert when they next open the app.

| What they see | What it does |
| --- | --- |
| **From the church** | So that they know it is not from their team |
| The words, and how long ago it was sent | |
| **Okay** | The only way past it. It reads **One moment…** while it is noted. The alert never comes back, and it is marked as read in the bell |
| "1 more alert after this" | More are waiting. The oldest is shown first |

- An open app hears of a new alert within a moment. It also asks once a minute, in case it missed one.
- People can turn off pushes for the message board and for team chat. An alert is not one of those: it is always pushed to a phone that takes notifications.
- Somebody whose account is blocked is not sent a push.

### The team's own alert

A Team Head or Assisting Head can alert their own team, from the team's page and not from here. It uses a different right, `msg.alert_team`, and says **From your team** at the top. See [a team's page](/screens/team-page).

### An alert or a notice

| | An alert | A [notice](/settings/app-notices) |
| --- | --- | --- |
| Where it is | In the middle of the screen, over the page | At the top of every page |
| Buzzes the phone | Yes | No |
| Stops people | Yes, until they press **Okay** | No |
| Who it is for | Everybody, teams or people | Everybody |
| Can be planned ahead | No, it goes now | Yes |
| Can be changed or taken back | No | Yes |

## What it tells people

| Who | How | What |
| --- | --- | --- |
| Each person it is for, except the sender | The bell | The words of the alert |
| The same people | A push, on each phone or computer that takes them | The words of the alert |
| The same people | The alert on the screen | The words, with **Okay** |

See [notifications](/messages/notifications) and [phone push](/messages/phone-push).

## What is kept, and for how long

| What | How long |
| --- | --- |
| The record of what was sent: the words, who sent it, who it was for, how many it reached | Until the chosen day of the week, at 00:00 [UTC](/start/words#keeping-and-clearing). Tuesday out of the box. It can be set to Never |
| Each person's own notification | As long as their bell keeps it. See [General](/settings/general) |

- Clearing the record does not take the alert out of anybody's bell, and does not stop one that somebody has not read yet.
- If the sender's account is removed, their alerts leave the record too. People's own notifications stay.
- The record of what was sent is described under [talk](/database/talk), and people's own notifications under [notifications](/database/notifications).

## Settings that change this page

| Setting | Where | Starts at |
| --- | --- | --- |
| **The record of sent alerts clears every** | [Page by Page](/settings/page-by-page), Send an Alert | Tuesday |
| Who may send | [Access & Privileges](/settings/access-and-privileges) | The Owner and Admins |
| How many notifications a bell keeps | [General](/settings/general) | 10 |

## When something goes wrong

| What you see | What it means | What to do |
| --- | --- | --- |
| **Tick at least one team to send it to.** | **Teams** is chosen, with none ticked | Tick one |
| **Tick at least one person to send it to.** | **People** is chosen, with nobody ticked | Tick somebody |
| **Write what it says.** | The box is empty | Write it |
| **Nobody to send that to — the audience came out empty, or you were the only one in it.** | The team has nobody else on it, or you picked only yourself | Choose somebody else |
| **Could not reach the server. Check your connection and try again.** | There is no signal, or no answer came back | Look in **Recently sent** first, once you have a signal. If it is not there, send it again |
| **That announcement didn't send.** | The database refused it for some other reason | Look in **Recently sent** first. If it is not there, send it again |
| **Sending alerts is not open to you.** | The right was taken from you while the page was open | Ask the Owner, or whoever looks after Access & Privileges |
| Somebody says their phone did not buzz | They have not allowed notifications on that phone | They can turn them on in [Notifications](/settings/notifications). The alert still waits for them in the app |
| You sent something wrong | It cannot be changed or taken back | Send a second alert that puts it right. People see the first one, then the second |

## Where it lives in the code

- `frontend/src/components/SendAlertCard.tsx`
- `frontend/src/components/AlertBanner.tsx`
- `frontend/src/components/PutRight.tsx`
- `frontend/src/lib/boardClear.ts`
- `frontend/src/lib/saveOnce.ts`
- `supabase/functions/push-notify/index.ts`

In the database: the tables `announcements` and `notifications`; the functions `send_announcement`, `notify_people` and `clear_sent_alerts_if_due`; the timed job `clear-sent-alerts`.
