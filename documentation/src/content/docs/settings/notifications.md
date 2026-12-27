---
title: Notifications
description: The Settings room where each person turns phone notifications on for a device and chooses whether board posts and team chat reach it.
sidebar:
  order: 4
---

This room decides what buzzes your phone. It turns notifications on or off for the device in your hand, and has two switches for the kinds that come most often. Its address is `/settings/notifications`. In the [Settings front page](/settings/hall) it is under You: **Notifications**, with the words **What buzzes your phone.**

The [bell](/screens/notifications-bell) inside the app is a separate thing. It lists what has happened whatever you choose here. [Phone push](/messages/phone-push) explains the whole path from the app to a locked phone, and [Notifications](/messages/notifications) lists every kind there is.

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

There is no right for this room and the church cannot close it. The database lets each person read and change only their own devices and their own two switches.

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Turn notifications on or off for a device | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | None, everybody's |
| Choose whether board posts and team chat reach your phone | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | None, everybody's |

Nobody can turn notifications on for somebody else. A person allowed to run [Onboarding](/settings/onboarding) can ask people to do it.

## What is on the page

One card, inside the [Settings frame](/settings/hall#inside-a-room), with a bell and the title **Phone notifications**. Under the title: **Rota changes, alerts, reminders, board posts and team chat, even while the app is closed. Turning it on is for this device; what reaches it is for your account.**

Under the card: **The bell inside the app keeps everything, whatever you choose here.**

### This device

The first row is about the phone or computer you are holding. The same row is at the foot of the bell's list.

| What you see | What it means | What you can press |
|---|---|---|
| **Turn on notifications** | This device has not been asked yet | The button. The device then shows its own question, and you allow it there. **Just a moment…** shows meanwhile |
| **Notifications are on. Checking this device…** | You have allowed them, and the app is making sure this device can be reached | **Turn off** |
| **Notifications are on for this device.** | Everything works, with the app open or closed | **Turn off** |
| **Notifications are on while the app is open.** | This device is not registered to be reached while the app is closed. Its browser has no way to be reached | **Turn off** |
| **Notifications are off for this device.** | It was turned off here, and stays off until you turn it on | **Turn on** |
| **Notifications are on here, but not while the app is closed.** | Registering this device failed | **Try again** |
| **Notifications are blocked for this site. Your browser’s site settings can undo that.** | You, or the device, said no. A website cannot ask twice | Nothing here. Change it in the browser's or phone's own settings |
| **Add RIM to your Home Screen to get notifications on this phone.** | An iPhone or iPad with the app open in the browser. Apple allows notifications only for an app on the Home Screen | Nothing here. Add it to the Home Screen, open it from there, and come back |
| No row at all | This browser cannot show notifications | Nothing. The two switches still show |

### What reaches your phone

Two switches. Both are on at the start, and each saves the moment it is moved.

| Switch | What it says | Off means |
|---|---|---|
| **Message board posts** | **Who posted and what they said, the newest replacing the last.** | A new post on the [message board](/screens/messages) is not sent to your phone |
| **Team chat** | **A message in one of your teams’ chats. @mentions and alerts always come through.** | A new [team chat](/screens/team-chat) message is not sent to your phone, unless it names you |

These two are for your account, so every device you use follows them. Everything else always reaches a device that is on.

## How it works

### From something happening to a phone buzzing

```mermaid
flowchart TD
  A["Something happens that concerns you"] --> B["It is added to your bell"]
  B --> C{"Is it a board post or team chat you have switched off?"}
  C -->|"Yes"| D["It stays in the bell only"]
  C -->|"No"| E{"Do you have a device that is on?"}
  E -->|"No"| D
  E -->|"Yes"| F["It is sent to every device of yours that is on"]
  F --> G["The phone shows it, even with the app closed"]
  G --> H["A tap opens the page it is about"]
```

- The phone's own maker carries the message: Apple, Google or the browser's maker. This is called web push.
- Ten board posts do not make ten lines. There is one notification for each kind, and the newest takes the place of the last. Team chat has one for each team.
- With the app open in the background, the app itself shows the notification. With the app in front of you, only the bell changes.
- Somebody whose account is blocked is sent nothing.

### Turning a device on

```mermaid
stateDiagram-v2
  state "Not asked" as ask
  state "On for this device" as on
  state "On, but only while the app is open" as open
  state "Off for this device" as off
  state "Blocked" as blocked
  [*] --> ask
  ask --> on : "Turn on notifications, and you allow it"
  ask --> blocked : "You say no to the device's question"
  ask --> open : "Allowed, but registering failed"
  open --> on : "Try again, or this row or the bell is opened again"
  on --> off : "Turn off"
  off --> on : "Turn on"
  blocked --> on : "Allowed again in the browser's settings"
```

- Allowing notifications belongs to the device and registering it belongs to the app. Both are needed for a phone to buzz with the app closed.
- When this row or the bell is opened on a device that has allowed notifications and was not turned off, the app registers that device again. This repairs a device the browser has dropped.
- A device belongs to whoever signed in on it last. When another person signs in on a shared phone and it is registered for them, it stops getting the first person's notifications. Signing out takes the device off your list too, and signing in there again puts it back.
- You can have as many devices as you like. Each is turned on by itself.

## What it tells people

Choosing something here sends nothing to anybody. These are the kinds the switches cover, and some of the many that always come through:

| Kind | Follows a switch |
|---|---|
| A new message board post | **Message board posts** |
| A new message in your team's chat | **Team chat** |
| Somebody mentions you | Always sent |
| An alert from the church or from your team | Always sent |
| Rota changes, call times and somebody dropping out | Always sent |
| Reminders about availability, checklists and clocking in | Always sent |
| Answers to something you asked for, such as a purchase or a call | Always sent |

The full list, with the exact words, is on [Notifications](/messages/notifications).

## What is kept, and for how long

| What | Table | For how long |
|---|---|---|
| Each device that is on: an address given by the browser's maker, two keys for that device, and when it was added | `push_subscriptions` | Until you turn it off or sign out there, the browser says it no longer exists, or your account goes |
| Your two switches | `push_preferences` | While you have an account. Nobody has a row until they change one, and no row means both are on |

Both tables are described in [Notifications, in the database](/database/notifications). Your choices are in the [copy of your data](/settings/your-account). The device addresses are not.

## Settings that change this page

None. How many notifications the bell keeps is set in [General](/settings/general), and is 10 for each person out of the box.

## When something goes wrong

| Message, or what happens | Why | What to do |
|---|---|---|
| **Notifications are on, but this device couldn't register for alerts while the app is closed.** | The device allowed it, but the browser or the server did not finish | Press **Try again** |
| **Still couldn't register this device. A reload usually clears it.** | It failed a second time | Reload the app from the account menu, then try again |
| **Could not save that.** | A switch did not save. It goes back to where it was | Move it again |
| The row says it is on, but the phone is quiet | Something outside the app, such as a focus or silent mode or battery saving. The app cannot see those | Check the phone's own settings |
| Board posts or team chat do not arrive | The switch is off | Turn it on here |

A phone's push service sometimes refuses a message. If it says the device is gone, the app forgets that device. Any other refusal is written down in [App Health](/settings/app-health) for the people who look after the app.

## Where it lives in the code

- `frontend/src/components/NotificationsCard.tsx`
- `frontend/src/components/PushPermission.tsx`
- `frontend/src/components/PushPreferences.tsx`
- `frontend/src/components/NotificationsBell.tsx`
- `frontend/src/lib/push.ts`
- `frontend/src/lib/pushDevice.ts`
- `frontend/src/lib/pushPreferences.ts`
- `frontend/src/lib/notificationLink.ts`
- `frontend/public/sw.js`
- `supabase/functions/push-notify/index.ts`
- `supabase/functions/push-notify/batch.ts`
- `supabase/migrations/0185_board_posts_and_team_chat_reach_the_phone.sql`
- `supabase/migrations/0290_the_sender_is_handed_a_batch.sql`
