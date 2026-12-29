---
title: Church Feedback
description: Where anybody in the church says what is good and what could be better, with their name or without it.
sidebar:
  order: 27
---

Church Feedback is about the church itself: the services, the music, the welcome, the building. Anybody with an account can send it, and each time they choose whether to put their name to it. The Owner and the Admins read it, say where it stands and write back. Its address is `/church-feedback`. In the menu it is under Communications, just before Feedback.

Something wrong with the app belongs in [Feedback](/screens/feedback) instead. Something that went wrong at a service, such as a dead microphone, belongs in [Issues](/screens/issues).

## Who can open it

| Who | Out of the box |
|---|---|
| Owner | Yes, always |
| Admin | Yes |
| Overwatch | Yes |
| Pastor | Yes |
| Team Head | Yes |
| Assisting Head | Yes |
| Team Coordinator | Yes |
| Team Member | Yes |
| Church Member | Yes |
| Signed out | No |

- There is no right for opening this page. It opens to anybody who holds either of the two rights below: `voice.send` or `voice.manage`. The church gives those in [Access & Privileges](/settings/access-and-privileges), to any column or to one person by name.
- **The database enforces who reads what**: you are only ever sent your own feedback, unless you hold `voice.manage`.

## Who can do what

These are the values out of the box.

| Action | Owner | Admin | Everybody else with an account | Right |
|---|---|---|---|---|
| Send feedback, with a name or without | Yes | Yes | Yes | `voice.send` |
| Read their own, and the reply | Yes | Yes | Own only | none needed |
| Take back their own while it is **New** | Yes | Yes | Own only | none needed |
| Read everybody's | Yes | Yes | No | `voice.manage` |
| Say where it stands, and reply | Yes | Yes | No | `voice.manage` |
| See who sent an anonymous one | Yes | No | No | The Owner alone |
| Delete somebody else's | Yes | No | No | The Owner alone |

The last two are not rights, so they cannot be given to anybody. The page promises the sender that only the Owner sees their name.

## With a name, or without

| Who is looking | Sent with a name | Sent as anonymous |
|---|---|---|
| The sender | **You** | **You**, and a grey tag, **Anonymous** |
| The Owner | The name | The name, and a grey tag, **Anonymous** |
| Anybody else who reads feedback | The name | The word **Anonymous** in place of a name |

- The name is left out by the database, not hidden by the page. An Admin's app is never sent it.
- The search never finds an anonymous one by the sender's name, except for the Owner.
- The notification about new feedback never says who it is from, with a name or without.
- The reply reaches the sender either way, and they stay anonymous.
- Nobody can change afterwards whether one is anonymous, the sender included.

## What is on the page

### The top

**Church Feedback**, and under it **What is good at church, and what could be better. Put your name to it, or don’t.**

### Send feedback

A box headed **Send feedback**. Only somebody with `voice.send` sees it. Under the heading it says **About the church.**, and for somebody who may open Feedback as well, **For something wrong with the app, use Feedback in the menu.**

| Field | Kind | Needed | Notes |
|---|---|---|---|
| **What it is about** | A list, saying **Choose** | Yes | **Sunday services**, **Worship and music**, **Preaching and teaching**, **Children and youth**, **Welcome and fellowship**, **Events**, **Building and facilities** or **Something else** |
| **Your feedback** | Plain text, saying "What went well, or what would you change?" | Yes | Up to 4,000 letters, with a count |
| **Send it as anonymous** | A switch | No | Off to begin with, every time |

The words under the switch say what it means as it stands:

| The switch | What it says |
|---|---|
| Off | **Your name is shown to the Owner and whoever else reads the feedback.** |
| On | **It is marked Anonymous, and nobody who reads it sees your name except the Owner of the app.** |

**Send feedback** sends it (**Sending…** while it works). If something is missing, a red box headed **Not sent yet:** lists it: **Choose what it is about.** and **Write your feedback.** Each line jumps to its field.

When it has gone: **Thank you, it has been sent. Any reply shows here.**

### Everybody's or yours

Somebody with `voice.manage` gets a switch with two sides: **Everyone’s**, with how many are open, and **Yours**, with how many you sent. It starts on **Everyone’s** every time. Everybody else sees only **Your feedback**, with no switch.

### Your feedback

Newest first.

| What you see | What it does |
|---|---|
| **You**, and **Anonymous** if you asked for that | Whose it is |
| A label: **New** (blue), **Looking into it** (orange) or **Dealt with** (green) | Where it stands |
| "2 days ago" | When it was sent |
| What it is about, and your words | As you sent them |
| A box headed **Reply from** and a first name | The answer, when there is one. It is headed just **Reply** if the account of the person who wrote it is gone |
| **Take back** | Deletes it, after asking. Only while it is **New** |

**Empty:** **Nothing sent yet. Whatever you send shows here, with where it stands and any reply.**

### Everyone's feedback

For somebody with `voice.manage`. Newest first.

| What you see | What it does |
|---|---|
| Three filters with counts: **Open**, **Dealt with**, **All** | Picks what is listed. Starts on **Open**, which is **New** and **Looking into it** together |
| A search box, saying **Find feedback by what it says or who sent it** | Looks in the words, the name that is shown, the word "anonymous", what it is about and the reply. Shows with two or more |
| The sender's name, **You**, or **Anonymous** | Who sent it, as in [the table above](#with-a-name-or-without). **Somebody** if there is no name to show |
| The same labels, times, words and reply as under **Your feedback** | See above |
| **Answer**, or **Change answer** once it has a reply or is no longer **New** | Opens the form below inside the card |
| **Take back** | On your own feedback only, while it is **New** |
| **Delete** | The Owner only, on everything else, at any time |
| A ring round one card | The one a notification brought you to. The page scrolls to it. If it is already dealt with the page opens on **All**, so it can be seen |

**Empty:** **Nothing waiting: every piece of feedback has been dealt with.** when nothing is open, or **No feedback here yet.**

**Loading** is three grey bars. **Failed** is a red strip with the reason, **Try again** and a link to the **Dashboard**. Nothing is remembered between visits: not the switch, the filter, the search, or half-written words.

### Taking back and deleting

Both ask first.

| | Title | Text | Buttons |
|---|---|---|---|
| **Take back** | **Take this feedback back?** | **Nobody has answered it yet, so it simply goes.** With a reply on it already: **It goes for good, with its reply.** | **Cancel**, **Take back** |
| **Delete** | **Delete this feedback?** | **It goes for good, for you and for whoever sent it, with any reply.** | **Cancel**, **Delete** |

Nobody but the sender and the Owner can remove feedback. So what was said about somebody cannot be taken away by them before the Owner has read it. Any notification about it goes too.

### Answering

| Field | Kind | Needed | Notes |
|---|---|---|---|
| **Where it stands** | Three choices: **New**, **Looking into it**, **Dealt with** | Yes | Starts on **Looking into it** for something new, otherwise on what it already is |
| The reply | Plain text, saying "A line back, if you want to. Optional." For an anonymous one it says "A line back. It reaches them, and they stay anonymous. Optional." | No | Up to 2,000 letters |

**Save and tell them** saves it (**Saving…** while it works). It is grey until something has changed. **Cancel** closes the form.

## How it works

```mermaid
stateDiagram-v2
  [*] --> New: "sent"
  New --> Gone: "the sender takes it back"
  New --> Looking: "being looked into"
  New --> Dealt: "dealt with"
  Looking --> Dealt: "dealt with"
  Dealt --> Looking: "opened again"
  Dealt --> Gone: "the Owner deletes it"
  Gone --> [*]
```

```mermaid
sequenceDiagram
  participant S as "Sender"
  participant D as "Database"
  participant O as "Owner"
  participant R as "Admin who reads feedback"
  S->>D: "Send it as anonymous"
  D->>O: "The words, the name and the tag Anonymous"
  D->>R: "The words and the word Anonymous, with no name"
  R->>D: "Save and tell them"
  D->>S: "Bell and phone, with where it stands"
```

- Any of the three can be chosen at any time, so something can be opened again. The Owner can delete at every stage.
- The name on a reply is whoever last changed its words.
- One person can send 20 in a day.
- The list holds the newest 1,000.
- Pressing **Send feedback** twice on a weak signal sends it once.
- Lists, counts and answers change on the screen by themselves, without reloading.
- While the Owner looks at the app through [a preview](/access/previews), an anonymous one says **Anonymous**, as it would for that person.

## What it tells people

| When | Who is told | Words | Bell | Phone | Opens |
|---|---|---|---|---|---|
| Feedback is sent | The Owner and everybody with `voice.manage`, except the sender | The first line of what was written, up to 140 letters of it. Never who it is from | Yes | Yes | The page, at that feedback |
| It gets a reply, or the reply is changed | The sender | **Your church feedback has a reply.** | Yes | Yes | The same |
| It is marked **Looking into it**, with no new reply | The sender | **Your church feedback is being looked into.** | Yes | Yes | The same |
| It is marked **Dealt with**, with no new reply | The sender | **Your church feedback has been dealt with.** | Yes | Yes | The same |
| Anything else, such as going back to **New** or a reply taken off | The sender | **Your church feedback has been updated.**, or the words for where it stands | Yes | Yes | The same |

- An earlier notice about the same piece of feedback that is still unread is taken away first, so the bell shows only the latest.
- Answering your own feedback tells nobody.
- **No emails** come from this page.

## What is kept, and for how long

| What | How long | Table |
|---|---|---|
| Every piece of feedback, with its reply and who sent it | Until the sender takes it back while it is **New**, the Owner deletes it, or the sender's account is deleted | `church_feedback` |

- **No clock clears it.** This is different from Feedback about the app, where settled feedback goes after 14 days.
- **There is no undo and no bin.**
- If the person who replied leaves, the reply stays.
- There is no export of everybody's. Your own is in the copy of your data, under "Church feedback you sent". See [privacy](/data/privacy).

The table is described in [Messages, updates and polls](/database/talk).

## Settings that change this page

| Setting | Where | What it does |
|---|---|---|
| Who can send | [Settings › Access & Privileges](/settings/access-and-privileges) | `voice.send`, which also opens the page |
| Who reads and answers | The same place | `voice.manage` |
| The name in the menu | [Settings › Menu](/settings/menu) | Renames the page |

## When something goes wrong

| What happens | What you see |
|---|---|
| No signal when sending or answering | **No signal. This is waiting, and saves when the signal is back. Keep the app open.** |
| Something that waited for the signal is then refused | **The signal is back, but a change that was waiting did not save. Check it and try again.** With more than one it gives the number. Do it again |
| Sending is refused | **Sending church feedback is not open to you.** or **Could not send your feedback.** The words stay in the box |
| The 21st in a day | **You have sent 20 pieces of feedback in a day, which is the most. Send this tomorrow.** |
| Taking back is refused, because it has moved on from **New** | **That feedback can no longer be taken back.** |
| Taking back or deleting fails for another reason | **Could not remove that.** |
| An answer is refused | **Answering church feedback is not open to you.** or **Could not save that answer.** |
| The sender took it back while you were answering | **That feedback is no longer there.** |

## Where it lives in the code

- `frontend/src/pages/ChurchFeedbackPage.tsx`
- `frontend/src/pages/ChurchFeedbackPage.test.tsx`
- `frontend/src/lib/churchFeedback.ts`
- `frontend/src/lib/pageOpening.ts`
- `frontend/src/lib/pageAccess.ts`
- `frontend/src/lib/notificationLink.ts`
- `frontend/src/lib/permissionMatrix.ts`
- Database functions: `church_feedback_list`, `church_feedback_send`, `church_feedback_answer`, `church_feedback_remove`, `notify_people`
