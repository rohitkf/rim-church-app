---
title: Settings › App Logo
description: The church's logo at the top of every page, and the icon the installed app is made from.
sidebar:
  order: 21
---

This room holds the logo at the top left of every page. The app also makes the installed app's icon from it. Its address is `/settings/logo`. In the settings hall it is the blue card **App Logo** under **The app itself**, with the line **The mark at the top of every page, and the installed app’s icon.**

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

- The right is `settings.logo`. In the grid it is the row "Change the app’s logo — App Logo". The Owner can take it from Admins, or give it to anybody else, in [Access & Privileges](/settings/access-and-privileges).
- Somebody without it does not see the card, and the address takes them back to the settings hall.
- **The database enforces it**, both on the setting and on the stored picture. The picture itself can be read by everybody, because every page shows it.

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Upload or replace the logo | Yes | Yes | No | No | No | No | No | No | No | `settings.logo` |
| Remove the logo | Yes | Yes | No | No | No | No | No | No | No | `settings.logo` |
| Make the icon again | Yes | Yes | No | No | No | No | No | No | No | `settings.logo` |

## What is on the page

A line at the top says what the logo is used for: the mark at the top left of every page, the icon of the installed app, and the church's face.

### The logo

| What you see | Kind | What it does | When it shows |
|---|---|---|---|
| The logo at the size it has at the top of the page | Picture | Shows how it looks | Always |
| **In use** | Label | A logo has been uploaded | With a logo |
| **The app’s own mark** | Label | No logo has been uploaded, so the app draws its own small tile with letters | Without a logo |
| **Upload a logo** | Button | Opens your files | Without a logo |
| **Replace logo** | Button | Opens your files. The new logo takes the place of the old | With a logo |
| **Uploading…** | Button, grey | The logo is being saved | While it saves |
| **Remove** | Red button | Asks first, then takes the logo away. **Removing…** while it does | With a logo |

Under the buttons it says: "PNG, JPEG, WebP or SVG, up to 2 MB. Whatever you upload is trimmed of its blank margin and resized for you, so it stands the same height as everything else in the header — any shape will do."

There is no Save button. A logo is everybody's as soon as it has uploaded.

### The installed app’s icon

A small picture of the icon, and a line that says where it stands:

| Line | Meaning |
|---|---|
| "With no logo, the installed app wears the app’s own icon. Upload a logo and the icon becomes that logo." | There is no logo |
| "Making the icon from this logo…" | The icon is being made |
| "Made from this logo. It is what a phone or a computer shows once the app is installed, and the icon on the browser’s tab." | The icon is up to date |
| "Not made from this logo yet. The app does it by itself while you have it open; it should only take a moment." | The icon is still the old one. **Make it now** does it at once, and says **Making it…** |

Below that is a note on how each kind of device takes a new icon. It is explained further down this page.

### The dialog Remove the app logo?

| Part | Words |
|---|---|
| Title | **Remove the app logo?** |
| Text | "The app goes back to drawing its own mark. You can upload another at any time." |
| Buttons | **Cancel** and **Remove** |

### The dialog That file is too big

It opens by itself when the file is over 2 MB. It gives the file's name and size, and suggests the PNG or SVG the designer sent, not a scan or a screenshot. **Pick another** closes it, and then you press the upload button again.

## How it works

### From a file to the top of the page

```mermaid
flowchart TD
  A["You pick a picture"] --> B{"A picture, and 2 MB or less?"}
  B -->|"No"| C["You are told why. Nothing changes"]
  B -->|"Yes"| D["The see-through margin is cut away"]
  D --> E["Made smaller if it is over 512 dots"]
  E --> F["Saved as a new PNG file"]
  F --> G["The setting points to the new file"]
  G --> H["The old file is deleted"]
  G --> I["The icon is made from the new logo"]
```

- Only a see-through margin is cut away. A white or coloured background is part of the logo and stays.
- A small picture is never made bigger.
- At the top of the page every logo stands the same height, 36 dots. A very wide logo is made smaller until it fits, and gets less room on a phone than on a wide screen. It is never cropped.
- If the logo cannot be loaded, the app draws its own mark in its place.

### Making the icon

The icon is made in the browser of somebody who may change the logo. It happens by itself while they have the app open. There are four pictures in a set: two for computers and Android, one that Android can cut into any shape, and one for iPhones.

| The logo | The icon |
|---|---|
| Has a background of its own | The background is carried out to the edges |
| Is see-through and dark | It sits on white |
| Is see-through and light | It sits on black |

With no logo, the set is deleted and the installed app wears its own icon again.

### When an installed app changes its icon

The icon on a home screen is the device's own copy. The app cannot change it. A device that installs the app after the change gets the new icon within a few minutes.

| Device | What happens |
|---|---|
| Android | The phone changes it by itself, usually within a day or two, while the app is closed and the phone is charging on Wi-Fi. It may ask first |
| A computer, in Chrome or Edge | It offers the change in the ⋮ menu at the top of the app's window, as "Review app update" |
| iPhone and iPad | It never changes. Remove the app from the home screen and add it again |
| Firefox on Android, Safari on a Mac | The same as an iPhone |

## What it tells people

There is no notification and no email. Instead, somebody with the app **installed** sees a strip at the top of the page the next time they open it:

| Part | What it says or does |
|---|---|
| The picture | The new icon |
| Small words | **This device** |
| Heading | **The app has a new icon**. The same strip speaks up when the installed app's name changes, alone or with the icon |
| Text | What this device will do about it, or what they have to do |
| **Show me how** | On an iPhone or iPad, opens the steps. **Hide the steps** closes them |
| **Got it**, or the cross | Puts it away for good. Until then it is there each time the app is opened |

It also shows when the logo is removed, because the icon changes back.

Somebody using the app in a browser tab does not see it, because the tab follows the page. A device that was only just installed does not either, as it already has the new icon. A device that has never noted which icon it has is told only when the icon was made in the last 30 days.

## What is kept, and for how long

| What | Where | How long |
|---|---|---|
| Which file is the logo | `logo_url` in `app_settings`, see the [settings table](/database/settings-table) | Until it is replaced or removed |
| The logo, and the newest set of icons | The file store `branding`, see [Files](/data/files) | Until they are replaced or removed |

The old logo is deleted when a new one goes in, and cannot be brought back from the app. Keep your own copy.

## Settings that change this page

| Setting | Where | What it does |
|---|---|---|
| Who can open this room | [Settings › Access & Privileges](/settings/access-and-privileges) | `settings.logo` |

## When something goes wrong

| What happens | What you see |
|---|---|
| The file is over 2 MB | The dialog **That file is too big** |
| The file is not a picture the app can use | **That is not an image this app can draw.** or **That file could not be read as an image.** |
| The picture has no size of its own | **That image has no size to it.** This can happen with an SVG. Try a PNG |
| The browser cannot resize pictures | **This browser will not let the app resize an image.** or **The image could not be re-saved.** Try another browser |
| It could not be saved | **Could not set the logo.** The old logo stays |
| It could not be removed | **Could not remove the logo.** |
| The icon could not be made | **The icon could not be made.**, **The logo has no size to it.**, **This browser will not let the app draw an icon.** or **The icon could not be saved.** The logo is still in use. **Make it now** tries again |
| The new icon does not show on a phone | See the table of devices above. It can take a day or two on Android, and never happens by itself on an iPhone |

## Where it lives in the code

- `frontend/src/pages/SettingsPage.tsx`
- `frontend/src/components/AppLogoCard.tsx`
- `frontend/src/components/AppMark.tsx`
- `frontend/src/components/AppIdentityNotice.tsx`
- `frontend/src/lib/appLogo.ts`
- `frontend/src/lib/appIcon.ts`
- `frontend/src/lib/useAppIconSync.ts`
- `frontend/src/lib/logoImage.ts`
- `frontend/src/lib/installedIdentity.ts`
- `frontend/api/manifest.js`
- `frontend/api/app-icon.js`
- Database functions: `app_settings_guard_rooms`, `may`
