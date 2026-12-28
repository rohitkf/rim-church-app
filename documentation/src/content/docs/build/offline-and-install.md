---
title: Installing, updates and no signal
description: How the app gets onto a home screen, what it does without a connection, and how a new version reaches a phone that has it open.
sidebar:
  order: 6
---

The app is a website that can behave like an app. Added to a home screen it has its own icon, opens in its own window with no address bar, and can send notifications to a locked phone. Nothing comes from an app store: the browser does it, in about a second, with files it mostly already has.

This page covers the four things that follow from that: installing it, the church's own icon on it, what it does when the signal goes, and how a new version reaches everybody.

## The parts

Two files make it possible, and a third stands by for the worst case.

| File | What it is |
|---|---|
| The **manifest** (`/manifest.webmanifest`) | A short description a phone reads before installing: the name, the short name, the icons, the colours, and four shortcuts |
| The **service worker** (`/sw.js`) | A small program the browser keeps running beside the app. It holds copies of the app's own files, receives notifications while the app is closed, and tells the app when a new version has arrived |
| `/offline.html` | A plain page with no program behind it, for when nothing else can be opened |

The service worker is written by hand for this app and is only used in the published app, not on a developer's own computer.

```mermaid
flowchart TD
  P["The app on the phone"] --> W["The service worker"]
  W --> K["Copies of the app's own files"]
  W --> S["The website"]
  P --> D["The database"]
  N["The phone maker's notification service"] --> W
  W --> L["A notification on the locked screen"]
```

The line from the app to the database does not go through the copies. That is on purpose, and it is the most important rule on this page: **nothing read from the database is ever kept by the service worker.** What one person may read is not what another may, and a kept copy could be shown to the wrong one.

## Installing

### The button

**Install app** sits in the strip at the top for as long as the app is being used in a browser. On a phone it is a picture without words. It goes when the app runs from the home screen. The list of things left to set up also has a line for it, with **Show me how**.

Pressing it opens a sheet called **Keep this on your home screen**, which says: "It becomes a proper app: its own icon, no address bar, opens in one tap". It adds that this is the only way notifications reach an iPhone.

| In the sheet | What it does |
|---|---|
| **Install now** | Asks the browser to install the app straight away. Above it: "Your browser can do this for you". Below it: "If nothing happens, or you would rather see where it lives, the steps are below." It is there only when the browser has offered to, which some browsers never do, and only over the steps for this browser |
| **Steps for …** | Numbered steps for the browser the app thinks it is in, for example "Chrome on Android" |
| **Not this one?** | Opens the list of every set of steps, by device. Useful for helping somebody else with their phone. While the list is open the button says **Never mind** |
| **Done**, or the round button at the top right | Closes the sheet |

### The eleven sets of steps

Every browser hides this behind a different menu, so the steps are written for each way of doing it. They are always shown, whether or not **Install now** is there.

| Device | Steps for | Can **Install now** do it |
|---|---|---|
| iPhone or iPad | Safari | No. Apple does not allow it |
| iPhone or iPad | Chrome, Edge, Firefox or Opera | No |
| iPhone or iPad | Inside Instagram, Facebook or WhatsApp | No. The steps are how to get out into Safari first |
| Android phone or tablet | Chrome, Edge, Brave or Opera | Yes |
| Android phone or tablet | Samsung Internet | When the browser offers it |
| Android phone or tablet | Firefox | No |
| Android phone or tablet | Inside Instagram, Facebook or WhatsApp | No. The steps are how to open it in Chrome |
| Computer | Chrome, Brave or Opera | Yes |
| Computer | Edge | Yes |
| Computer | Safari on a Mac | No |
| Computer | Firefox | It cannot install web apps at all. The steps say so and suggest another browser or pinning the tab |

The app works out which it is from what the browser says about itself. An iPad says it is a Mac, so a Mac with a touch screen is taken for an iPad.

:::note
On an iPhone this is not optional for somebody who wants notifications. Apple only lets the app send them once it has been added to the home screen and opened from there.
:::

### What an installed app can do that a tab cannot

| | In a tab | Installed |
|---|---|---|
| Its own icon and window | No | Yes |
| Notifications on an iPhone with the app closed | No | Yes, once allowed |
| Notifications on Android or a computer | Yes, once allowed | Yes, once allowed |
| Shortcuts from a long press on the icon | No | Checklists, Availability Tracker, Team Rota and Message Board, on devices that offer them |

It is the same app in both. An installed copy on an iPhone keeps its own memory, so somebody signs in once more after adding it.

## The church's own icon

The icon on the home screen is the church's logo, taken from [App Logo](/settings/app-logo). A phone asks for it with nobody signed in, so it has to be ready as a set of plain pictures.

```mermaid
sequenceDiagram
  participant O as Whoever may change the logo
  participant B as The logo's file store
  participant W as The website
  participant P as A phone
  O->>B: New logo
  O->>B: Four icons drawn from it, in their browser
  P->>W: What is this app called, and what is its icon
  W->>B: Which set of icons is newest
  B-->>W: The newest set
  W-->>P: The name, and the addresses of those icons
```

- The four icons are 192 and 512 pixels square, a 512 one with room round it for Android to cut into its own shape, and a 180 one for an iPhone.
- They are drawn in the browser of somebody who may change the logo, which is the right `settings.logo`. Out of the box the Owner and Admins have it. The app does this by itself when such a person has the app open and the newest set was not made from the logo in use.
- A logo that comes on a coloured tile fills the icon. A logo with a clear background is put on white, or on black if the logo itself is light.
- If there is no logo, or the store cannot be asked, the app's own icon is used. It is never an error.
- The website keeps its answer for five minutes, so a new logo reaches a new install within minutes.

### Phones that already have the app

A phone keeps the icon and name it was given. What it does about a new one is up to its maker, and the app cannot hurry it. So an installed app compares what it was last told with what the website now says, and shows a notice once.

| Device | What happens | What the notice says to do |
|---|---|---|
| Android, in Chrome and its relatives | It changes by itself, usually within a day or two, while the app is closed and the phone is charging on Wi-Fi. It may ask first | Say OK if it asks |
| A computer, in Chrome or Edge | It offers the change, usually within a day | Open the menu at the top of the window and choose "Review app update" |
| iPhone or iPad | It never changes | Remove the app and add it again. **Show me how** opens the four steps, and **Hide the steps** shuts them |
| Firefox, or Safari on a Mac | It never changes | Remove the app and install it again |

The notice is headed **This device**, says "The app has a new icon", "a new name" or "a new name and icon", and shows the new icon. **Got it**, or the cross at its corner, puts it away for good on that device. On the first two kinds of device it adds that, if nothing has changed after a few days, the app can be removed and installed again.

The app asks the website again after an hour, when somebody comes back to it. A copy that has only just been installed is not told, because it already has the new one. A copy from before the app kept count is told only if the icon is less than 30 days old.

## When there is no signal

The app can be opened without a connection, but it cannot read anything new. What works depends on whether the app was already open.

| Situation | What happens |
|---|---|
| The app is open and the signal goes | What is on the screen stays. Pages visited in the last few minutes can be gone back to. The notice below appears |
| Going to a page not yet read | "This has not been read yet, and there is no signal. It loads as soon as there is some." A list with nothing in it says "Nothing to show here: not everything on this page has been read", and the same after it. It reads by itself when the signal is back |
| Going to a page whose files the phone has never had | **This page couldn't be loaded** |
| The app is opened with no signal | The app's own files open from the copies on the phone. Nothing can be read from the database, so there are no rotas or lists to see, and each part says "Could not reach the server. Check your connection and try again." If the kept sign-in is due for renewal, which it is after some time away, the whole app says **Can't reach the server** instead |
| The app is open and the sign-in cannot be renewed | Pages say they could not reach the server. They read again by themselves once the renewal goes through |
| The app has no copies on the phone | The browser's own message, or the plain page headed **You're offline** with **Try again** |

The first time somebody ever opens the app, the service worker is only being set up. It keeps the first page and the plain page straight away, and the app's program files from the second visit on. So the app opens without a signal once it has been opened twice with one.

### What is kept on the phone, and what is not

| Kind of file | How it is fetched |
|---|---|
| The app's first page | From the website when there is a signal. The last good copy is kept, and refreshed after every successful opening |
| The app's program files (`/assets/`) | From the copy if there is one. Their names change whenever they change, so a copy can never be out of date |
| Pictures and icons of the app itself | From the copy if there is one |
| The manifest | From the website first. The copy is for when there is no signal, and for the picture on a notification |
| What is new in the waiting version (`/releases.json`) | Always from the website |
| This documentation | Always from the website. Never kept |
| Everything from the database, the sign-in and the live connection | Always from the network. Never kept |

### The notice

While there is no signal a line floats at the bottom of the screen.

| When | What it says |
|---|---|
| Nothing is waiting to be saved | "Offline. You can read what's here; nothing saves until the signal is back." |
| One save is waiting | "Waiting for signal: 1 change is held until it is back. Keep the app open." |
| More are waiting | "Waiting for signal: 3 changes are held until it is back. Keep the app open." |

### Saving with no signal

A tick on a checklist in a hall with one bar of signal is worth keeping. So a save made with no signal is not refused. The app holds it and sends it when the signal is back.

```mermaid
stateDiagram-v2
  [*] --> Pressed
  Pressed --> Saved: There is a signal
  Pressed --> Held: There is none
  Held --> Sent: The signal is back
  Held --> Lost: The app is closed first
  Sent --> Saved: The database took it
  Sent --> Refused: The database said no
```

The app says so each time, in a short message:

| When | Message |
|---|---|
| A save starts to wait | "No signal. This is waiting, and saves when the signal is back. Keep the app open." |
| All of them have been saved | "The signal is back, and what was waiting is saved." |
| One could not be | "The signal is back, but a change that was waiting did not save. Check it and try again." |
| Several could not be | The same, with how many |

:::caution
What is waiting is held in the open app and nowhere else. If the app is closed or reloaded before the signal returns, it is gone.
:::

Three things are never held, because they would be wrong if they went out late: an alert, a church update and a poll. With no signal they are refused at once.

When a signal drops at exactly the wrong moment, the app may not know whether a save arrived. For the kinds of record where a second copy would do harm, it asks again in a way that cannot add the thing twice. That is explained on [How the app on the phone is built](/build/frontend#saving-the-same-thing-twice).

## How a new version reaches everybody

A new version is published on the website by itself when a release is made ([Deploying](/build/deploying)). Nobody installs anything. Two cases are different.

**The app is opened after a release.** The first page always comes from the website when there is a signal, so the new version simply opens.

**The app is already open.** It would go on running the old one, on a phone that is never closed for days. So it looks for a new one and offers it.

```mermaid
sequenceDiagram
  participant A as The open app
  participant B as The browser
  participant W as The website
  loop Every two minutes, and on coming back to the app
    A->>B: Is there a new service worker
    B->>W: Fetch sw.js
  end
  W-->>B: It has changed
  B->>B: Fetches the new one and keeps it waiting
  A->>B: Which version are you
  B-->>A: Not the one you are running
  A->>A: Shows New version ready
  A->>B: Reload was pressed, so take over
  A->>W: Opens again on the new version
```

The website's build writes the version's number into the service worker file. That is what makes the file different each time, and it is the only thing a browser looks at. If the place for the number is ever missing, the build stops, because otherwise nobody would be told about new versions again.

### The line that says so

A small pill floats just above the bar at the bottom: **New version ready**.

| Button | What it does |
|---|---|
| **Reload** | Takes the new version and opens the app again. It says **Reloading…** meanwhile. If the new one does not take over within three seconds the app reloads anyway |
| **Show details** | Opens what is new in the version that is waiting. The notes are fetched from the website, because the open app only knows its own. Somebody signed in is shown what they have not yet been told, and somebody signed out the newest three. Closing the notes counts them as read |
| **Later** | Puts the pill away until they next come back to the app |

The app never reloads itself under somebody's hands. If the page is already the new version, nothing is said.

Checks are at least 30 seconds apart, however often somebody leaves and returns.

### A page from a version that is gone

A release changes the names of the app's files. A phone still on the old version can ask for a page whose file no longer exists. When that happens the app reloads by itself, once, which fetches the new version. If it happens again within a minute it stops and says **This page couldn't be loaded**, with **Reload the app** and **Back to the Dashboard**, so it can never go round in circles.

### The database is behind the app

A release has two halves: the app, which publishes itself, and the database, which is changed first and by hand. If the app ever arrives first, pages would fail. So the app carries the number of the last database change it needs, and asks the database which it has reached.

| Rule | Value |
|---|---|
| Asked when the app opens, and believed for | 5 minutes |
| Asked again while the database is behind | Every 15 seconds |
| **Open the app anyway** is offered after | 45 seconds |

While it is behind, everybody sees **The app is being updated** instead of the app, signed in or not. The page goes by itself. Only a clear, lower number closes the app. If the question cannot be answered, the app opens as usual. The page itself is described on [Closed, blocked and updating](/screens/closed-blocked-updating).

## When the app will not start

| What somebody sees | When | What they can do |
|---|---|---|
| **Loading…** | While the app's files arrive | Wait |
| "The app is taking longer than it should to start." | After 8 seconds without the app starting | **Try again** reloads |
| "This app needs JavaScript switched on." | The browser has it turned off | Turn it on |
| "This is taking longer than it should…" | The app started, but has been finding out who somebody is for 5 seconds | A button that clears the app's data and reloads |
| **Can't reach the server** | The sign-in could not be read, or took more than 8 seconds | **Try again**, or **Clear this app's data and reload** |

Clearing the app's data removes the copies on the phone, the service worker and the sign-in, and opens the app fresh. The person signs in again. Their choices about how the app looks stay, and nothing in the database is touched.

## Notifications

The service worker is also what shows a notification when the app is closed. The browser wakes it, it shows the title and text it was sent, and a press opens the app at the right page, or brings it to the front if it is already open. Ten of one kind show as one, not ten. How a phone is signed up for them and what is sent is on [Notifications on the phone](/messages/phone-push).

## Rules for whoever changes this

- The service worker file is never kept by the website's own stores. A bad one would otherwise pin itself to every phone.
- Nothing from the database goes into the copies.
- To throw away every kept copy on every phone, raise `CACHE_VERSION` in `sw.js`.
- The new service worker never takes over a page while it is loading. It waits for **Reload**, or for the next opening.
- The base description for the manifest is kept twice, as a file for ordinary builds and in the web function that answers for it on the live site. A test holds the two together.

## In the code

- `frontend/public/sw.js`: the service worker
- `frontend/public/offline.html`, `frontend/public/boot.js` and `frontend/index.html`
- `frontend/public/manifest.webmanifest`
- `frontend/src/lib/pwa.ts` and `frontend/src/lib/usePwa.ts`: installing, updates and the lost signal
- `frontend/src/lib/installGuide.ts`: which browser this is, and the eleven sets of steps
- `frontend/src/components/InstallApp.tsx`
- `frontend/src/components/UpdateNotice.tsx` and `frontend/src/components/FloatingNotice.tsx`
- `frontend/src/components/PwaBanners.tsx`: the lost-signal notice
- `frontend/src/lib/heldSaves.ts`: what is said about saves that wait
- `frontend/src/lib/installedIdentity.ts` and `frontend/src/components/AppIdentityNotice.tsx`
- `frontend/src/lib/appIcon.ts` and `frontend/src/lib/useAppIconSync.ts`
- `frontend/api/manifest.js`, `frontend/api/app-icon.js`, `frontend/api/_appIcon.js` and `frontend/api/_manifestBase.js`
- `frontend/src/lib/latestReleases.ts` and `frontend/build/releasesFile.ts`: the notes of the waiting version
- `frontend/build/swBuildId.ts`: writes the version into the service worker
- `frontend/build/manifestFromFunction.ts`
- `frontend/src/lib/databaseVersion.ts`, `frontend/src/lib/schemaNeeds.ts` and `frontend/src/components/DatabaseGate.tsx`
- `frontend/src/lib/pageErrors.ts` and `frontend/src/lib/resetApp.ts`
- `frontend/vercel.json`: how long each file may be kept
