---
title: Church Updates
description: News from the church to everybody signed in, each piece ending at a time chosen when it is posted.
sidebar:
  order: 26
---

Church Updates is where the church tells everybody its news: new opening hours, a thank-you, something that is coming. Everybody with an account can read it, a few people can post, and every update has an end time, after which it is gone. Its address is `/updates`. In the menu it is under Communications.

It is not for a thing with a date ([Calendar](/screens/calendar)), nor for something that has to be read this minute ([Send an Alert](/settings/send-an-alert)).

## Who can open it

| Who | Out of the box |
|---|---|
| Owner | Yes, always |
| Admin | Yes |
| Overwatch | Yes, unless the page is closed to it in Settings › Overwatch |
| Pastor | Yes |
| Team Head | Yes |
| Assisting Head | Yes |
| Team Coordinator | Yes |
| Team Member | Yes |
| Church Member | Yes |
| Signed out | No |

- The right is `page.updates`. The church can keep the page to teams, to Heads, to Admins or to the Owner in [Access & Privileges](/settings/access-and-privileges).
- A Pastor and a Team Coordinator get in because everybody signed in does. If the church closes the page to Church Members, a Pastor who is on no team needs a Yes in their own column.
- **The database enforces it.** Somebody the page is closed to is not sent the updates, and nobody is sent one whose end time has passed.

## Who can do what

These are the values out of the box.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Read the updates | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | `page.updates` |
| Post an update | Yes | Yes | No | No | No | No | No | No | No | `msg.updates` |
| Pin or unpin any update | Yes | Yes | No | No | No | No | No | No | No | `msg.updates` |
| Edit any update, and its end time | Yes | Yes | No | No | No | No | No | No | No | `msg.updates` |
| Delete any update | Yes | Yes | No | No | No | No | No | No | No | `msg.updates` |

`msg.updates` is one right for all four. It is not about whose update it is: whoever holds it can change every one. The church can give it to any other column, or to one person by name.

## What is on the page

### The top

| What you see | What it does |
|---|---|
| **Church Updates** and **News from the church — what has changed, what is coming, and who to thank.** | Names the page |
| A small clock and **Every update ends at its own time and is deleted then, pinned or not. A new one ends 30 days after it is posted unless the Admin picks another time.** | Says how long updates last. The number comes from the church's setting, and whole weeks are said as weeks |

### The form for posting

It shows at the top only for somebody with `msg.updates`.

| Field | Kind | Needed | Limits and starting value | What it says when wrong |
|---|---|---|---|---|
| **Title** | One line, saying "The hall now opens at 9" | Yes | Up to 120 letters | **Give it a title.** |
| **What it says** | Several lines, saying "From this Sunday the side door opens at 9, so the teams setting up can get in before the car park fills." | Yes | Up to 5,000 letters | **Write what it says.** |
| **Ends** | A day and a time | Yes | Starts 30 days from now. Has to be in the future, and within a year | **Choose when the update ends.**, **The end time has to be in the future.** or **An update can run for a year at most.** |
| **Pin to the top** | A tick box | No | Starts off | |

Under **Ends** a line works out what you have chosen: **Gone for everybody then, pinned or not — in 30 days.** If the time cannot be used, the reason stands there in red straight away, before anything is pressed.

The tick box and the button share a row. Under them: **Everybody signed in is told — their bell and their phone. Never by email.**

**Post update** posts it (**Posting…** while it works). The button is never grey for something missing. Press it and a red box headed **Not posted yet:** lists what to put right. Each line is a link to its field, and the field itself turns red with the reason under it.

When it has worked the form empties and says **Posted — everybody has been told, in the app and on their phone.**

### Picking the day and the time

**Ends** is two buttons, one with a calendar and one with a clock.

| Sheet | What is in it |
|---|---|
| The day | Arrows for the month before and after, lists for **Month** and **Year**, and a grid from Monday to Sunday. Days already gone cannot be picked. Today has a ring. **Today** jumps to it, **Cancel** closes |
| The time | Two columns, **Hour** and **Minute** (in fives), the chosen time in large figures, and a box headed **Or type it** for any other minute. Enter in the box accepts it. A time it cannot read gets **Type a time like 09.29, 9:29 or 21.45**, and **Done** is grey until it can. **Cancel** closes |

A day picked with no time becomes 23:59 on that day. The clock button is grey until there is a day.

### The updates

Pinned ones first, then newest first.

| What you see | What it does | When it shows |
|---|---|---|
| A search box, **Find an update**, saying **Find an update by its title or what it says** | Narrows the list. Any word order, small slips forgiven, best match first | With two updates or more |
| **3 updates found**, or **Nothing matches “x”. Try fewer letters.** | Says how the search went | While searching |
| A blue label, **Pinned**, on a tinted card | It stays at the top until it ends or is unpinned | On a pinned update |
| A grey label, **Ends in 20 days** | How long it has left: days, then hours, then minutes. Rest the mouse on it for the exact day and time | On every update |
| The author's name and "2 days ago" | Who posted it and when. The name is left out if that account is gone. A green dot or a grey ring after it says whether they are using the app now | On every update |
| **· edited** | Its words or its end were changed more than a minute after it was posted. Pinning does not count | When true |
| The title, then the text | Line breaks are kept. A web address opens in a new tab | On every update |
| A ring round one card | The update a notification brought you to. The page scrolls to it | After opening a notification |
| **Pin to top** or **Unpin** | Moves it at once, without asking | With `msg.updates` |
| **Edit** | Turns the card into a form | With `msg.updates` |
| **Delete** | Asks, then deletes it | With `msg.updates` |

**Empty:** **No updates yet.** For somebody who may post: **Nothing posted yet — the first update goes to everybody.** **Loading:** three grey bars. **Failed:** a red strip with the reason, **Try again** and a link to the **Dashboard**.

An update leaves the screen by itself within a minute of ending, even if the page was open the whole time. Nothing is remembered between visits, a half-written update included.

### Editing an update

The same **Title**, **What it says** and **Ends**, with the same limits. There is no pin box here: pinning has its own button. The line under **Ends** is shorter: **Gone for everybody in 30 days.**

- **Editing does not notify anybody again.** stands beside the buttons.
- **Save** (**Saving…**) keeps it. What is missing is listed in a red box headed **Not saved yet:**.
- **Cancel** closes the form and drops the changes.

### Delete this update?

| Part | Words |
|---|---|
| Title | **Delete this update?** |
| Text | The update's title, then **goes for everybody. The notification they were sent stays in their bell.** |
| Buttons | **Cancel**, and in red **Delete** |

## How it works

```mermaid
stateDiagram-v2
  [*] --> Live: "Post update"
  Live --> Live: "edit, pin or unpin"
  Live --> Ended: "its end time passes"
  Live --> Gone: "Delete"
  Ended --> Gone: "within the hour"
  Gone --> [*]
```

```mermaid
flowchart TD
  A["Press Post update"] --> B{"Title, words and a good end time?"}
  B -->|"No"| C["Not posted yet, with a list"]
  B -->|"Yes"| D{"May this person post?"}
  D -->|"No"| E["Refused, the words stay"]
  D -->|"Yes"| F["Saved"]
  F --> G["Everybody who can open the page is told"]
  G --> H["Bell"]
  G --> I["Phone"]
```

1. **Posting and telling are one step.** The database saves the update and tells everybody in the same breath, so an update cannot go up without people being told.
2. **Every update ends.** The form starts at 30 days. The furthest it can be is a year.
3. **Ending is instant, clearing is hourly.** The moment the end time passes, nobody is sent the update any more. The row itself is deleted by a job at five past every hour.
4. **Pinning only decides the order.** A pinned update ends like any other.
5. **To keep one longer**, edit it before it ends and pick a later time.
6. Changes show on everybody's screen without reloading.

Updates can be found from the app's own [search](/screens/search). It opens this page at the top, not at the one update.

## What it tells people

| When | Who is told | Words | Bell | Phone | Opens |
|---|---|---|---|---|---|
| An update is posted | Everybody who can open the page, except the person posting | The update's title | Yes | Yes | The page, at that update |
| An update is edited, pinned, deleted, or ends | Nobody | | | | |

**No email** is ever sent. A notice stays in the bell after its update has gone, until the bell drops it. See [notifications](/messages/notifications) and [phone push](/messages/phone-push).

## What is kept, and for how long

| What | How long | Table |
|---|---|---|
| An update | Until its end time, or until it is deleted | `church_updates` |
| The notice in the bell | As long as any other notice in the bell | `notifications` |

- **There is no undo and no bin.** A deleted or ended update cannot be brought back.
- There is no export.
- If the author's account is deleted, the update stays and its name goes.

The table is described in [Talk](/database/talk), and the hourly job in [Timed jobs](/database/timed-jobs).

## Settings that change this page

| Setting | Where | What it does |
|---|---|---|
| **A new Church Update ends after** | [Settings › Page by Page](/settings/page-by-page), Church Updates | Where the end time starts in the form. 1 to 365 days, 30 out of the box. It does not touch updates already posted |
| Who can open the page | [Settings › Access & Privileges](/settings/access-and-privileges) | `page.updates` |
| Who can post, pin, edit and delete | The same place | `msg.updates` |
| Whether Overwatch sees the page | [Settings › Overwatch](/settings/overwatch) | Opens or closes it |
| The name in the menu | [Settings › Menu](/settings/menu) | Renames the page |

## When something goes wrong

| What happens | What you see |
|---|---|
| No signal when posting | It is refused at once: **Could not reach the server. Check your connection and try again.** It is not held back to send later, because news that tells everybody could be wrong by then. What was written stays in the form |
| The connection drops part way | The same words. Posting the same update again does not post it, or tell people, twice if the first did arrive |
| No signal when editing, pinning or deleting | **No signal. This is waiting, and saves when the signal is back. Keep the app open.** |
| Something that waited for the signal is then refused | **The signal is back, but a change that was waiting did not save. Check it and try again.** With more than one it gives the number. Do it again |
| The post is refused | **That update did not post.** or the reason, such as **Posting church updates is not open to you.** |
| An edit or a pin is refused | **Could not change that update.** An edit says it inside its own form |
| A deletion is refused | **Could not delete that update.** |
| The end time is wrong | **An update has to end in the future.** or **An update can run for a year at most.** |

## Where it lives in the code

- `frontend/src/pages/ChurchUpdatesPage.tsx`
- `frontend/src/lib/churchUpdates.ts`
- `frontend/src/lib/expiry.ts`
- `frontend/src/lib/lifespan.ts`
- `frontend/src/lib/links.ts`
- `frontend/src/lib/saveOnce.ts`
- `frontend/src/components/DateTimeFields.tsx`
- `frontend/src/components/Lifespan.tsx`
- `frontend/src/pages/ChurchUpdatesPage.test.tsx`
- Database functions: `post_church_update`, `church_update_default_end`, `notify_people`
