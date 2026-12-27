---
title: Settings › Video Tutorial
description: One link, to a video that walks people through the app, shown in everybody's account menu.
sidebar:
  order: 22
---

This room holds one link: a video that shows people how to use the app. When there is a link, **Video tutorial** appears in everybody's account menu. Its address is `/settings/video`. In the settings hall it is the blue card **Video Tutorial** under **The app itself**, with the line **The link behind Video tutorial in everybody’s account menu.**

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

- The right is `settings.video`. In the grid it is the row "Set the Video tutorial link — Video Tutorial". The Owner can take it from Admins, or give it to anybody else, in [Access & Privileges](/settings/access-and-privileges).
- Somebody without it does not see the card, and the address takes them back to the settings hall.
- **The database enforces it.** Without the right, a save is refused with **Changing that setting is not open to you.**

## Who can do what

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Set, change or remove the link | Yes | Yes | No | No | No | No | No | No | No | `settings.video` |
| Open the video from the account menu | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | None needed |

## What is on the page

There is one tile, **Video tutorial**. Under the heading it says: "A link to a video that walks people through the app — YouTube, Google Drive, anything that opens in a browser. It shows as Video tutorial in everybody’s account menu, and is not there at all without a link."

| What you see | Kind | What it does | When it shows |
|---|---|---|---|
| A box with **https://** in grey | Box | Paste the video's address here | Always |
| **That needs to be a link starting https://** | Red line | What is in the box is not a web address | When it is wrong |
| **Save** | Button | Saves the link. Enter does the same. **Saving…** while it does | Ready once the box has changed and holds a proper link, or is empty |
| **Remove the link** | Button | Takes the link away at once, with no second question | When a link is saved |
| **Open it** | Link | Opens the saved video in a new tab, so you can check it | When a link is saved |

Emptying the box and pressing **Save** also removes the link.

| Message | When |
|---|---|
| **Video tutorial link saved** | The link was saved |
| **Video tutorial link removed** | The link was taken away |

## How it works

```mermaid
flowchart TD
  A["A link is saved here"] --> B["The account menu gets Video tutorial"]
  B --> C["Somebody taps their initials, then Video tutorial"]
  C --> D["The video opens in a new tab"]
  E["The link is removed"] --> F["Video tutorial is gone from the menu"]
```

- The account menu is the one under your initials at the top of every page. **Video tutorial** sits between **Reload** and **Settings**. See [The app's frame](/screens/app-frame).
- Apps that are open pick up a new link by themselves.
- The video is not kept in the app. The app holds only the address.
- The app does not check that the video is still there, or who is allowed to watch it. If it is on Google Drive or a private channel, share it so the whole church can open it. **Open it** shows you what you can see, which may be more than others can.

This is not the [tour](/screens/tour-and-news). The tour walks through the pages inside the app and is always there. The video is something the church makes itself.

## What it tells people

Nobody is told when the link is set, changed or removed. To point people to it, use [Church Updates](/screens/church-updates).

## What is kept, and for how long

The link is `video_tutorial_url` in the church's single row of settings, see the [settings table](/database/settings-table). It stays until it is changed or removed. The one before it is not kept.

The database accepts a web address with no spaces in it, up to 2,000 characters.

## Settings that change this page

| Setting | Where | What it does |
|---|---|---|
| Who can open this room | [Settings › Access & Privileges](/settings/access-and-privileges) | `settings.video` |

## When something goes wrong

| What happens | What you see |
|---|---|
| The address is not a web address | **That needs to be a link starting https://**, and **Save** stays grey |
| The save is refused | **Changing that setting is not open to you.** or **Could not save the link.** |
| There is no signal when you save | **No signal. This is waiting, and saves when the signal is back. Keep the app open.** |
| The connection drops part way | **Could not reach the server. Check your connection and try again.** |
| People say the video does not open | Check with the place the video is kept that everybody may watch it |

## Where it lives in the code

- `frontend/src/pages/SettingsPage.tsx`
- `frontend/src/components/VideoTutorialCard.tsx`
- `frontend/src/components/AccountMenu.tsx`
- `frontend/src/lib/videoTutorial.ts`
- `frontend/src/lib/settingsSections.ts`
- Database function: `app_settings_guard_rooms`
