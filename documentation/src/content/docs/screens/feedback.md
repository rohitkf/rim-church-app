---
title: Feedback
description: Where people tell whoever runs the app what is broken, missing or good, and get an answer back.
sidebar:
  order: 27
---

Feedback is about the app itself: something broken, something missing, something somebody likes. People send it here, whoever runs the app reads it, says where it stands and writes back, and the sender is told. Its address is `/feedback`. In the menu it is under Communications.

Something about the church and not the app belongs in [Church Feedback](/screens/church-feedback), which anybody with an account can send, with their name or without. Something that went wrong at a service, such as a dead microphone, belongs in [Issues](/screens/issues).

## Who can open it

| Who | Out of the box |
|---|---|
| Owner | Yes, always |
| Admin | Yes |
| Overwatch | No, unless they are also on a team |
| Pastor | No, unless they are also on a team |
| Team Head | Yes |
| Assisting Head | Yes |
| Team Coordinator | Yes, as the Team Member they also are |
| Team Member | Yes |
| Church Member | No |
| Signed out | No |

- There is no right for opening this page. It opens to anybody who holds either of the two rights below: `feedback.send` or `feedback.manage`. The church gives those in [Access & Privileges](/settings/access-and-privileges), to any column or to one person by name.
- The page closes itself to everybody else, and **the database enforces who reads what**: you are only ever sent your own feedback, unless you hold `feedback.manage`.

## Who can do what

These are the values out of the box.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Send feedback | Yes | Yes | No | No | Yes | Yes | Yes | Yes | No | `feedback.send` |
| Read their own, and the reply | Yes | Yes | No | No | Own only | Own only | Own only | Own only | No | none needed |
| Take back their own while it is **New** | Yes | Yes | No | No | Own only | Own only | Own only | Own only | No | none needed |
| Read everybody's | Yes | Yes | No | No | No | No | No | No | No | `feedback.manage` |
| Say where it stands, and reply | Yes | Yes | No | No | No | No | No | No | No | `feedback.manage` |

An Overwatch or a Pastor who is on a team has what a Team Member has. The Owner can take `feedback.manage` away from Admins, who then see only what they sent themselves.

## What is on the page

### The top

| What you see | What it does |
|---|---|
| **Feedback** and **Something broken, something missing, something you love — tell the people who run the app.** | Names the page |
| A small clock and **Feedback marked Done or Won’t do is deleted 14 days after it was settled; anything still open stays.** | Says what is cleared. The number is the church's setting. If settled feedback is kept for ever it reads **Feedback stays until it is taken back or an Admin clears it.** |

### Send feedback

A box headed **Send feedback**, with **Pick what kind it is, then say it in your own words.** Only somebody with `feedback.send` sees it.

**Kind** is needed. It is six cards, and you pick one:

| Kind | Colour | What the card says | What the box then asks |
|---|---|---|---|
| **Bug** | Red | **Something is broken or wrong.** | "What happened, and what did you expect? Which page were you on?" |
| **Idea** | Indigo | **Something new the app could do.** | "What would you like the app to do, and what would it save you?" |
| **Improvement** | Blue | **Make something that exists better.** | "Which part, and how could it be better?" |
| **Confusing** | Orange | **You couldn’t work out how.** | "What were you trying to do, and where did you get stuck?" |
| **Praise** | Green | **Something that works well — keep it.** | "What do you like? It tells us what not to change." |
| **Other** | Grey | **Anything else about the app.** | "Tell us what’s on your mind." |

**Your feedback** is needed too: plain text, up to 4,000 letters, with a count. Before a kind is picked it says "Choose a kind above, then tell us about it."

**Send feedback** sends it (**Sending…** while it works). If something is missing, a red box headed **Not sent yet:** lists it: **Pick what kind it is.** and **Write your feedback.** Each line jumps to its field.

When it has gone: **Thank you — it’s with the Owner. You’ll hear back here.**

### Everybody's or yours

Somebody with `feedback.manage` gets a switch with two sides: **Everyone’s**, with how many are open, and **Yours**, with how many you sent. It starts on **Everyone’s** every time. Everybody else sees only their own, with no switch.

### Your feedback

Newest first.

| What you see | What it does |
|---|---|
| The kind's icon and name, in its colour | What sort it is |
| A label: **New**, **Looking into it**, **Done** or **Won’t do** | Where it stands |
| **Cleared in 9 days** | On settled feedback, how long until it is deleted. Rest the mouse on it for the exact day |
| "2 days ago" | When it was sent |
| Your words | As you wrote them |
| A box headed **Reply from** and a first name | The answer, when there is one. It is headed just **Reply** if the account of the person who wrote it is gone |
| **Take back** | Deletes it, after asking. Only while it is **New** |

**Empty:** **Nothing sent yet. Whatever you send shows here, with where it stands and any reply.**

### Take this feedback back?

| Part | Words |
|---|---|
| Title | **Take this feedback back?** |
| Text | **Nobody has picked it up yet, so it simply goes.** |
| Buttons | **Cancel**, and in red **Take back** |

### Everyone's feedback

For somebody with `feedback.manage`.

| What you see | What it does |
|---|---|
| Three filters with counts: **Open**, **Done & won’t do**, **All** | Picks what is listed. Starts on **Open**, which is **New** and **Looking into it** together |
| A search box, **Find a piece of feedback**, saying **Find feedback by what it says or who sent it** | Looks in the words, the sender's name, the reply, the kind and where it stands. Shows with two or more |
| A heading for each kind, with its icon and a count | Groups the list: Bug, Idea, Improvement, Confusing, Praise, Other, always in that order. A kind with nothing in it is left out |
| The sender's name, or **You** | Who sent it. **Somebody** if the name cannot be read |
| The same labels, times, words and reply as under **Your feedback** | See above |
| **Answer**, or **Change answer** once it has a reply or is no longer **New** | Opens the form below inside the card |
| **Take back** | On your own feedback only, while it is **New** |
| A ring round one card | The one a notification brought you to. The page scrolls to it. If it is already settled the page opens on **All**, so it can be seen |

Inside a kind, the newest is first. **Empty:** **Nothing waiting — every piece of feedback has been answered.** when nothing is open, or **No feedback yet.**

**Loading** is three grey bars. **Failed** is a red strip with the reason, **Try again** and a link to the **Dashboard**. Nothing is remembered between visits: not the switch, the filter, the search, or half-written words.

### Answering

| Field | Kind | Needed | Notes |
|---|---|---|---|
| **Where it stands** | Four choices: **New** (blue), **Looking into it** (orange), **Done** (green), **Won’t do** (grey) | Yes | Starts on **Looking into it** for something new, otherwise on what it already is |
| The reply | Plain text, saying "A line back — what you found, or what happens next. Optional." | No | Up to 2,000 letters |

**Save and tell them** saves it (**Saving…** while it works). It is grey until something has changed. **Cancel** closes the form.

## How it works

```mermaid
stateDiagram-v2
  [*] --> New: "sent"
  New --> Gone: "the sender takes it back"
  New --> Looking: "being looked into"
  New --> Settled: "done, or won't do"
  Looking --> Settled: "done, or won't do"
  Looking --> New: "put back"
  Settled --> Looking: "opened again"
  Settled --> New: "opened again"
  Settled --> Gone: "14 days after it was settled"
  Gone --> [*]
```

```mermaid
sequenceDiagram
  participant S as "Sender"
  participant D as "Database"
  participant R as "Owner, and whoever reads feedback"
  S->>D: "Send feedback"
  D->>R: "Bell and phone, with the first words"
  R->>D: "Save and tell them"
  D->>S: "Bell and phone, with where it stands"
```

- **The clock starts when it is settled**, not when it was sent. Changing only the reply does not start it again. Moving it between **Done** and **Won’t do** does. Moving it back to **New** or **Looking into it** stops it.
- **Open feedback is never cleared on a clock**, however old it is.
- Any of the four can be chosen at any time, so something settled by mistake can be opened again.
- The name on a reply is whoever last changed its words.
- Taking back stops being possible as soon as it moves on from **New**.
- Lists, counts and answers change on the screen by themselves, without reloading.

## What it tells people

| When | Who is told | Words | Bell | Phone | Opens |
|---|---|---|---|---|---|
| Feedback is sent | The Owner and everybody with `feedback.manage`, except the sender | The kind, then the first line of what was written, up to 140 letters of it, such as "Bug: The rota jumps when I scroll" | Yes | Yes | The page, at that feedback |
| It is marked **Looking into it** | The sender | **Your feedback is being looked into.** | Yes | Yes | The same |
| It is marked **Done** | The sender | **Your feedback has been dealt with.** | Yes | Yes | The same |
| It is marked **Won’t do** | The sender | **Your feedback has been answered.** | Yes | Yes | The same |
| It gets a reply while it is **New**, or is moved back to **New** | The sender | **Your feedback has a reply.** | Yes | Yes | The same |

- Changing a reply later tells the sender again, in the words for where it then stands.
- Each answer sends a new notice. One about the same piece of feedback that is still unread is taken away first, so the bell shows only the latest.
- Answering your own feedback tells nobody.
- **No emails** come from this page.

## What is kept, and for how long

| What | How long | Table |
|---|---|---|
| Feedback that is **New** or **Looking into it** | Until it is settled or taken back | `app_feedback` |
| Feedback that is **Done** or **Won’t do**, with its reply | 14 days after it was settled, then deleted at 03:00 [UTC](/start/words#keeping-and-clearing) that night | `app_feedback` |

- **There is no undo and no bin.**
- If somebody's account is deleted, their feedback goes with it. If the person who replied leaves, the reply stays.
- There is no export of everybody's feedback. Your own is in the copy of your data you can ask for, under "Feedback you sent". See [privacy](/data/privacy).

The table is described in [Platform](/database/platform), and the nightly job in [Timed jobs](/database/timed-jobs).

## Settings that change this page

| Setting | Where | What it does |
|---|---|---|
| **Settled feedback is kept for** | [Settings › Feedback](/settings/feedback) | How long **Done** and **Won’t do** stay. 14 days out of the box, up to a year on the dial, or for ever |
| Who can send | [Settings › Access & Privileges](/settings/access-and-privileges) | `feedback.send`, which also opens the page |
| Who reads and answers | The same place | `feedback.manage` |
| The name in the menu | [Settings › Menu](/settings/menu) | Renames the page |

## When something goes wrong

| What happens | What you see |
|---|---|
| No signal when sending or answering | **No signal. This is waiting, and saves when the signal is back. Keep the app open.** |
| Something that waited for the signal is then refused | **The signal is back, but a change that was waiting did not save. Check it and try again.** With more than one it gives the number. Do it again |
| The connection drops part way | **Could not reach the server. Check your connection and try again.** Sending the same feedback again does not make a second one if the first did arrive |
| Sending is refused | **Sending feedback is not open to you.** or **Could not send your feedback.** The words stay in the box |
| Taking back is refused | **Could not take that back.** |
| An answer is refused | **Answering feedback is not open to you.** or **Could not save that answer.** |
| The sender took it back while you were answering | **That feedback is no longer there.** |

## Where it lives in the code

- `frontend/src/pages/FeedbackPage.tsx`
- `frontend/src/lib/feedback.ts`
- `frontend/src/lib/expiry.ts`
- `frontend/src/lib/lifespan.ts`
- `frontend/src/lib/pageOpening.ts`
- `frontend/src/lib/pageAccess.ts`
- `frontend/src/lib/notificationLink.ts`
- `frontend/src/components/Lifespan.tsx`
- `frontend/src/pages/FeedbackPage.test.tsx`
- Database functions: `submit_feedback`, `mark_feedback`, `notify_people`, `apply_retention`
