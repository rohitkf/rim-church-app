---
title: Phone push
description: How a notification reaches a phone or computer while the app is closed, how a person turns it on and off, and what can stop it.
sidebar:
  order: 3
---

A push is a notification that appears on a phone or computer by itself, even when the app is closed. It carries the same line that is already in the [bell](/screens/notifications-bell). The push is the copy, and the bell is the original: if a push never arrives, nothing is lost.

What each notification says and who gets it is in [Notifications](/messages/notifications). This page is about the way there.

## The words used here

| Word | What it means |
|---|---|
| Permission | The phone's or browser's own yes or no to "may this app show notifications?" The app can only ask. |
| Subscription | An address the browser gives the app for this one device. A message sent to that address reaches that device. |
| Push service | The delivery company behind the browser: Apple's, Google's, Mozilla's or Microsoft's. The app hands the message to it, and it wakes the phone. |
| Service worker | A small part of the app that the browser keeps ready even when the app is closed. It is what puts the message on the screen. |
| Home Screen app | The app added to the phone's Home Screen, opened from its own icon. |

Permission and subscription are two separate things. A device with permission but no subscription shows notifications only while the app is open.

## The way from the app to the phone

```mermaid
flowchart TD
  A["Something happens and is saved"] --> B["The database writes a line in each person's bell"]
  B --> C["When the whole change is saved, it gathers all the new lines"]
  C --> D["It hands them to the sender, 100 at a time"]
  D --> E["The sender asks for the devices of those people"]
  E --> F{"Kind switched off, account blocked, or no device?"}
  F -->|"Yes"| G["Bell only"]
  F -->|"No"| H["Sent to the push service of each device"]
  H --> I{"What did the push service say?"}
  I -->|"Taken"| J["The phone shows it"]
  I -->|"No such device any more"| K["The device is forgotten"]
  I -->|"Something else, or no answer"| L["Noted in App Health"]
```

1. **It starts from a saved line.** Every push begins as a line in the `notifications` table. There is no other way to make one.
2. **It waits for the whole change.** A push is handed over only when everything that was being saved has been saved. If the change fails half way, nobody's phone rings about it.
3. **One call for many people.** A reminder to 40 people is one call to the sender, not 40. More than 100 go in groups of 100.
4. **The sender** is a server function called `push-notify`. Only the church's own database can ask it to push.
5. **It asks one question for the whole group:** which of these lines are still there, whose devices do they go to, and who has switched that kind off. A line that has been deleted by then is not sent.
6. **It signs and sends.** Each message is encrypted for the one device it is for and signed with the church's push key, so the push service knows it came from the app and cannot read it.

If any of this fails, what the person did in the app stays saved. A failed push never undoes the thing it was about.

## What the phone shows

| Part | What it is |
|---|---|
| Title | The church's name |
| Text | The notification's own words. If it has none, the fixed sentence for its kind. If the kind is not known, "Something needs you in the app." |
| Icon | The church's own icon, when one is set in [Settings › App Logo](/settings/app-logo) and this device has already fetched it. Otherwise the icon the app came with |
| Small badge | A plain white mark that Android shows in the bar at the top |

The text is on the lock screen for anybody who picks the phone up, unless that phone is set to hide it. That is a setting of the phone, not of the app.

### One of each kind at a time

Each push has a label for its kind. A new one with the same label takes the place of the old one, so ten new board posts are one line on the lock screen, not ten.

- Board posts share one line. So does every other kind.
- Team chats have one line **for each team**, so a message in one room does not hide a message in another.
- The bell still keeps the lines that were replaced on the lock screen, by its own rules.

### Pressing it

- If the app is open somewhere on the device, that window comes to the front and goes to the page.
- If it is not, the app opens at that page.
- Somebody who is signed out is asked to sign in first.
- Pressing a push does not mark the line in the bell as read. Opening it from the bell does.

Where each kind goes is in the tables in [Notifications](/messages/notifications).

## Turning it on

It is turned on once for each device. A phone, a tablet and a laptop are three.

There are three places to do it, and all three do the same thing:

- The foot of the [bell](/screens/notifications-bell) panel.
- [Settings › Notifications](/settings/notifications), under **Phone notifications**.
- The card **A few things are left to set up**, which appears when somebody is asked from [Settings › Onboarding](/settings/onboarding).

```mermaid
flowchart TD
  A["Press Turn on notifications"] --> B{"The phone asks: allow?"}
  B -->|"No"| C["Blocked. Only the phone's settings can undo it"]
  B -->|"Yes"| D["The browser gives this device an address"]
  D --> E["The app saves the address for whoever is signed in"]
  E --> F["Notifications are on for this device"]
  D -->|"The browser cannot"| G["On only while the app is open"]
```

The app never asks by itself when it opens. The question comes only after the button is pressed.

### What the row says

| Words | What it means | Button |
|---|---|---|
| (no words) | Nobody has been asked on this device yet | **Turn on notifications**, which says **Just a moment…** while it works |
| **Notifications are on. Checking this device…** | Permission is given, and the app is making sure the device is registered | **Turn off** |
| **Notifications are on for this device.** | All is well. It is reached even while the app is closed | **Turn off** |
| **Notifications are on while the app is open.** | Permission is given, but this browser cannot be reached while the app is closed | **Turn off** |
| **Notifications are off for this device.** | **Turn off** was pressed here. It stays off until **Turn on** is pressed | **Turn on** |
| **Notifications are on here, but not while the app is closed.** | Registering the device failed | **Try again** |
| **Notifications are blocked for this site. Your browser’s site settings can undo that.** | The answer was No. The app may not ask again | None |
| **Add RIM to your Home Screen to get notifications on this phone.** | An iPhone or iPad using the app inside the browser | None |
| (nothing at all) | This browser has no notifications | None |

When it goes wrong, one of these shows under it:

- **Notifications are on, but this device couldn't register for alerts while the app is closed.**
- **Still couldn't register this device. A reload usually clears it.**

### It repairs itself

Browsers sometimes throw an address away without saying so. Whenever the bell panel or Settings › Notifications is opened on a device that has permission and was not turned off, the app registers the device again. If the address is the same, nothing changes. If it is new, the new one is saved.

### One device, one person

A device belongs to whoever registered on it last. When a second person signs in on the same phone and it registers for them, it stops being the first person's. So a shared tablet does not get both people's messages.

Signing out takes the device off the list as well. When the same person signs in there again, it is put back by itself.

:::tip
Before you give a phone or tablet to somebody else, sign out while it has a signal.
:::

## Turning it off

| To do this | Do this |
|---|---|
| Stop board posts or team chat on your phone | Use the two switches below |
| Stop everything on one device | Press **Turn off** there. The address is thrown away and deleted, and it stays off until **Turn on** is pressed |

## Choosing what reaches the phone

In [Settings › Notifications](/settings/notifications) there are two switches. Both are on out of the box.

| Switch | What it says | What it stops |
|---|---|---|
| **Message board posts** | "Who posted and what they said, the newest replacing the last." | Pushes about new posts on the [Message Board](/screens/messages) |
| **Team chat** | "A message in one of your teams’ chats. @mentions and alerts always come through." | Pushes about ordinary messages in [team chats](/screens/team-chat) |

- The choice belongs to the account. Every device the person uses follows it.
- Only the person can change their own. An Admin cannot.
- Nothing else has a switch: rota changes, alerts, reminders, answers and requests always push.
- "The bell inside the app keeps everything, whatever you choose here."
- If a switch does not save, it says **Could not save that.**

## Quiet rules

There are no general quiet hours. A notification caused by somebody is pushed when they do it, at any hour. To have quiet nights, use the phone's own Do Not Disturb.

What keeps it quiet:

| Rule | What it does |
|---|---|
| Night | Two timed messages, the [availability](/screens/availability) reminder and the notice that answers have closed, are sent only between 08:00 and 21:00 church time |
| Not your own doing | You are not pushed what you did yourself |
| Not twice | Most kinds are not sent again while the same one is unread and recent. The windows are in [Notifications](/messages/notifications#repeats) |
| One of each kind | A newer push replaces the older one on the lock screen |
| Not while you are looking | While the app is on the screen, the page does not add a notice of its own. The bell turns red |
| Blocked accounts | Nothing is pushed to them |

### While the app is open but not on screen

If the app is running behind something else, it hears about a new line straight away and can show a notice by itself, without the push service. A kind you switched off stays in the bell only. That notice always has the icon the app came with, and has one line for each kind, team chats included. This is why a device that says **Notifications are on while the app is open.** still gets some.

## Sending to many at once

| Limit | Number |
|---|---|
| Lines in one call from the database | 100 |
| The most the sender takes in one call | 500 |
| Devices being sent to at the same moment | 16 |
| How long a push service has to answer | 10 seconds |
| How long the database waits for the sender | 30 seconds |

Two messages for the same device are sent one after the other, the oldest first. That way the newest is always the one left on the lock screen.

## Devices that are gone

A phone gets lost, the app is removed, or a browser is cleared. The address then leads nowhere. Nobody has to tidy this up:

1. The next push to it is answered with "no such address" (the codes 404 or 410).
2. The app deletes that device at once and sends it nothing more.
3. This does not count as a failure and is not shown in App Health.
4. If the person opens the app on that device again with permission still given, it registers again.

Any other refusal is different. It may be a passing fault, so the device is kept and the next push is tried as usual. The one that failed is **not sent again**. It is in the bell.

An address that does not look like a push service's (a secure web address with a real name) is refused when a device registers, and checked again before anything is sent.

## iPhone, Android and computers

| | iPhone and iPad | Android | Computer |
|---|---|---|---|
| Works in the browser | No | Yes | Yes, in browsers that have push |
| Works from the Home Screen or as an installed app | **Yes, and only there** | Yes | Yes |
| How the app is added | By hand: the Share button in Safari, or the browser's own Share menu, then **Add to Home Screen**, then **Add** | The browser offers it, or use its menu | The browser offers it, or use its menu. Firefox on a computer cannot add it |
| What the row says before that | **Add RIM to your Home Screen to get notifications on this phone.** | **Turn on notifications** | **Turn on notifications** |
| When it is closed | Arrives | Arrives | Arrives if the browser is still running in the background |
| Where a No is undone | The phone's Settings, Notifications, the app | The app's or the site's settings in the browser | The site's settings in the browser |

- On an iPhone, adding the app is not optional: Apple only lets a web app send notifications once it has been added to the Home Screen **and opened from there**. The guide in the app says so.
- An app on an iPhone's Home Screen has to be allowed there. Pressing **Turn on notifications** in it is what makes the phone ask.
- An iPad is treated as an iPhone, even when it calls itself a Mac.
- Inside another app's own browser (opening a link from a chat app, for example) the app cannot be added. Open it in Safari or Chrome first.

How the app is added, step by step, is in [Offline and install](/build/offline-and-install).

## When something goes wrong

| What you see | Likely reason | What to do |
|---|---|---|
| It is in the bell, but no phone rang | The device is not registered, or that kind is switched off | Open Settings › Notifications on that device and read the row |
| **Notifications are blocked for this site…** | The answer was once No | Allow it in the phone's or browser's settings, then open the app again |
| Nothing on an iPhone | The app is being used in Safari | Add it to the Home Screen and open it from there |
| Only some kinds arrive | A switch is off, or the phone is set to group or silence the app | Check the two switches, then the phone's settings |
| It came late | The phone was off, out of signal or saving battery | Nothing. The push service delivers it when the phone is back |
| Nobody gets any | The church's push is not set up or is failing | Look at [Settings › App Health](/settings/app-health) |

### What App Health shows

- **Notifications to phones**: how many calls to the sender in the last 6 hours were answered, and how many failed. It says **None asked for** when there were none.
- A line for each group that did not all arrive, such as "3 of 41 pushes did not reach a phone: 403 ×2, no answer ×1". The number is the push service's own code.
- A line saying push is not set up, if the address or key the database needs is missing.
- A line for emails about claims, purchase requests or guest pastors that could not be sent, because the same sender sends them.

At most 20 such lines are written in an hour, so a bad day does not bury the rest. If there is something new, whoever holds `settings.health` (out of the box, Admin; the Owner always) gets one notification about it the next morning.

## What is kept, and for how long

| Table | What is in it | How long |
|---|---|---|
| `push_subscriptions` | One line for each device: whose it is, its address, the two keys that encrypt messages for it, and when it was added | Until **Turn off** is pressed or they sign out there, the push service says it is gone, or the account is deleted |
| `push_preferences` | Each person's two switches. Somebody with no line has both on | Until the account is deleted |
| `notifications` | The lines themselves | See [Notifications](/messages/notifications#what-is-kept-and-for-how-long) |
| `health_events` | Pushes and emails that failed: how many and why, never who or what it said | 30 days |

Each person can read and change only their own devices and switches. The app does not record whether a push was seen. See [the notifications tables](/database/notifications).

## What the church's set-up needs

These are set once by whoever looks after the servers. Their values are secret and are not in this documentation.

| Name | Where | What it is for |
|---|---|---|
| `VITE_VAPID_PUBLIC_KEY` | The app, when it is built | The public half of the push key. Without it the app offers notifications only while it is open |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | The `push-notify` server function | The pair that signs each push. The public half must be the same as the app's. Without them nothing is pushed |
| `VAPID_SUBJECT` | The same | A contact the push services can write to about problems |
| `push_notify_url`, `push_notify_key` | The database's vault, a locked store for secrets | Where the database sends its calls, and the key it shows |

If the push key is ever changed, an address made with the old one stops working and every device needs a new one. On each device, press **Turn off**, then **Turn on**.

The same server function also sends the emails about expense claims, purchase requests and guest pastors. Those go out whether or not a person has a phone registered. See [Emails](/messages/emails) and [Server functions](/build/server-functions).

## Where it lives in the code

- `supabase/functions/push-notify/index.ts` (the sender)
- `supabase/functions/push-notify/batch.ts` (sorting by device, limits, what counts as gone, the App Health line)
- `frontend/public/sw.js` (shows the push, and handles the press)
- `frontend/src/lib/push.ts` (permission, registering, and the notice while the app is open)
- `frontend/src/lib/pushDevice.ts`
- `frontend/src/lib/pushPreferences.ts`
- `frontend/src/lib/useNotificationRouting.ts` (goes to the page after a press)
- `frontend/src/components/PushPermission.tsx`
- `frontend/src/components/PushPreferences.tsx`
- `frontend/src/components/NotificationsCard.tsx`
- `frontend/src/components/SetupPrompt.tsx`
- `frontend/src/lib/installGuide.ts` (how to add the app, for each browser)
- `frontend/src/lib/pwa.ts`
- `supabase/migrations` (the database functions `push_send`, `push_batch`, `push_note_failures` and `register_push_device`, and the triggers on `notifications`)
