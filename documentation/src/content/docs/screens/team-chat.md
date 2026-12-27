---
title: Team Chat
description: A chat room for each team, and the place a Team Head sends an alert that has to be read.
sidebar:
  order: 24
---

Team Chat gives every team a room of its own. The team talks there, its Heads can send an alert that everybody has to press **Okay** on, and each message goes by itself after 30 days. Its address is `/team-chat`. In the menu it is the second tab inside **Chat**, beside [Messages](/screens/messages). The Message Board speaks to every team; this page speaks to one.

## Who can open it

| Who | Out of the box |
|---|---|
| Owner | Yes, always, and every room |
| Admin | Yes, and every room |
| Overwatch | Yes, and every room, unless the page is closed to it in Settings › Overwatch |
| Pastor | Not as a Pastor. Yes if they are also on a team |
| Team Head | Yes, the rooms of their teams |
| Assisting Head | Yes, the rooms of their teams |
| Team Coordinator | Yes, as the Team Member they also are |
| Team Member | Yes, the rooms of their teams |
| Church Member | No, and it cannot be given to them |
| Signed out | No |

- The right that opens the page is `page.team_chat`. The church can narrow it to Heads, to Admins or to the Owner in [Access & Privileges](/settings/access-and-privileges). It can also give it to Pastors, who then need `msg.chat` too before there is a room to read.
- What may be read goes by a second right, `msg.chat`, which the **database** enforces: a message is only ever sent to somebody who may chat in that team, or to Overwatch while the page is open to it.

## Who can do what

These are the values out of the box.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Read a room | Yes | Yes | Yes | No | Own team | Own team | Own team | Own team | No | `msg.chat`; for Overwatch, the page being open to it |
| Post in a room | Yes | Yes | Yes | No | Own team | Own team | Own team | Own team | No | `msg.chat` |
| Edit a message | Own only | Own only | Own only | No | Own only | Own only | Own only | Own only | No | only ever the author |
| Delete their own message | Yes | Yes | Own only | No | Own only | Own only | Own only | Own only | No | none needed |
| Delete anybody's message | Yes | Yes | No | No | No | No | No | No | No | `msg.chat_moderate` |
| Send an alert to a team | Yes | Yes | No | No | Own team | Own team | No | No | No | `msg.alert_team` |

- A Pastor who is on a team has what a Team Member has. A Team Coordinator chats as the Team Member they are.
- `msg.chat_moderate` can be given to Heads and Assisting Heads, for their own team or everywhere.
- `msg.alert_team` can be given to a Team Coordinator, for the team and service they coordinate.
- A team can set its own answers for its Heads, Assisting Heads and Team Members. See [how rights work](/access/how-rights-work).
- **Nobody can reword somebody else's message**, the Owner included. A moderator can only take it down.

## What is on the page

### The top

| What you see | What it does | When it shows |
|---|---|---|
| Two tabs, **Messages** and **Team Chat** | Moves between the two pages | For somebody who may open both |
| **Team Chat** and **The room for your team. The Admins and Overwatch can read it too.** | Names the page | Always |
| A small clock and **Messages are deleted 30 days after they are posted.** | Says how long messages last, from the church's own setting | Always. If the church keeps them for ever it reads **Nothing here clears on its own — messages stay until they are deleted.** |
| A row of team names | Picks the room. The chosen one is filled in | Only when you have more than one room |

With no room to show: **You are not on a team yet, so there is no room to show. A team head adds you to their team.** While it loads there are three grey bars. If it fails there is a red strip with the reason, **Try again** and a link to the **Dashboard**.

The page opens on the first team in the list. A link or a notification about a team, or about one message in its room, opens that team's room instead, if it is one of yours. The choice of room is not remembered between visits.

### The room

On a wide screen the room is on the left and the alert box on the right. On a phone they are one above the other.

| What you see | What it does |
|---|---|
| The team's coloured mark and name, and **This team, the Admins and Overwatch can read it** | Heads the room |
| Messages, oldest at the top | The room scrolls by itself, and jumps to the newest message when it opens and whenever one arrives |
| A grey bubble on the left, with a circle of initials, a first name and a time | Somebody else's message. After the name, a green dot means they are using the app now, a grey ring means they are not |
| A filled bubble on the right, with a time under it and no name | Your own message |
| **· edited** after the time | The author changed it after sending |
| **This message was deleted** in a plain outline | A message was here. The gap stays so the replies under it still make sense. On your own, **deleted** stands where the time was |
| An orange box headed **Alert**, with a time, the words and a full name | An alert sent to this team |
| A name in blue on a tint | Somebody who was mentioned |
| A web address | Opens in a new tab |

The time is the hour and minute only. **Loading:** **Loading…** **Empty:** **Nothing here yet. Say what you’d say in the corridor.**

### Changing or deleting a message

Tap a message you may change, or move to it with the Tab key and press Enter or Space. Two words appear under it. Tap again to put them away.

| What you see | What it does | Who sees it |
|---|---|---|
| **Edit** | Turns the bubble into a box holding the words, with **Cancel** and **Save**. Enter saves, Shift+Enter starts a new line. **Save** is grey while the box is empty | The author |
| **Delete** | Asks **Delete it?** with **Yes, delete** and **Keep** | The author, and anybody with `msg.chat_moderate` |

An alert has neither. It stays until its time is up.

### Writing a message

| What you see | What it does |
|---|---|
| A box saying **Message the team…** | Where you write |
| **@ to mention · Enter sends · Shift+Enter for a new line** | Reminds you how it works |
| **Send** | Sends it. Grey while the box is empty |
| **You can read this room. Posting in it isn’t open to you.** | Stands in place of the box for somebody who may read but not post |

| Field | Kind | Needed | Limits |
|---|---|---|---|
| The message | Plain text | Yes | Up to 2,000 letters, and up to 20 people mentioned |

Typing @ opens a list of the **people on this team**, up to six at a time. Arrows move, Enter or Tab picks, Escape closes. It is the team's own list of people: somebody who leads the team without being on that list is not offered.

### Send an alert

A box with an orange edge and a warning triangle. Only somebody with `msg.alert_team` for at least one team sees it.

It says: **Goes to their notifications, their phone, and a message they have to dismiss. It lands on the team’s own board too, so it can be read again later.**

| Field | Kind | Needed | What it is |
|---|---|---|---|
| **Team** | A list | Yes, starts filled in | Which team. Shows when you may alert more than one, and starts from the room you have open. With only one, the box says which: **To Media** |
| **Who** | Two buttons: **Everyone** or **One service** | Yes, starts on **Everyone** | Everybody on the team, or only the people for one service |
| **Service** | A list | With **One service** | The next six services from today, each with its name and day. **No services coming up** if there are none. Under it: **Anyone rostered on it, plus anyone who said yes or maybe.** |
| The words | Plain text, saying **Sound check moved to 8:30 — please be set up before doors.** | Yes | Up to 500 letters. The box stops there, and a count such as `120/500` shows how many are used |

**Send alert** sends it (**Sending…** while it works). It is grey until something is written. There is no second question: pressing it sends it.

| After sending | Meaning |
|---|---|
| **Sent to 12 people.** | How many were told. The line goes after six seconds |
| **Nobody to send that to — everyone it applies to has already been told, or the list is empty.** | Nobody else was on the list |
| **That alert didn't send.** or a reason | It was refused |

### The note about polls

Under the alert box: **Team polls have moved to the Polls page, where a question can go to one team, a service, or the whole church.** The words "Polls page" open [Polls](/screens/polls).

## How it works

### Which rooms you have

```mermaid
flowchart TD
  A["Open Team Chat"] --> B{"Owner, Admin or Overwatch?"}
  B -->|"Yes"| C["Every team's room"]
  B -->|"No"| D{"On a team, or leading one?"}
  D -->|"No"| E["No room to show"]
  D -->|"Yes"| F{"May they chat in that team?"}
  F -->|"Yes"| G["That team's room"]
  F -->|"No"| E
```

An Admin has every room because `msg.chat` starts at "Everywhere" for Admins. If the Owner takes it away, an Admin has only the rooms of teams they are on.

### A message's life

```mermaid
stateDiagram-v2
  [*] --> Posted
  Posted --> Edited: "the author changes it"
  Edited --> Edited: "again"
  Posted --> Marked: "deleted by the author or a moderator"
  Edited --> Marked: "deleted by the author or a moderator"
  Posted --> Gone: "30 days after posting"
  Edited --> Gone: "30 days after posting"
  Marked --> Gone: "30 days after posting"
  Gone --> [*]
```

- **Deleting blanks the words straight away.** The database wipes the text and the mentions, takes the notice away from whoever was mentioned, takes the words out of everybody else's notice, and keeps only the mark that a message was there. A deleted message cannot be edited or brought back.
- An edited message keeps its first posting time, so editing does not make it last longer. Editing tells nobody again.
- The author, the team, the time and the kind of a message can never be changed.
- Everything arrives by itself: new messages, edits and deletions show without reloading.
- Messages and alerts can be found from the app's own [search](/screens/search), by anybody who may read that room. It opens the room.

### An alert

```mermaid
sequenceDiagram
  participant H as "Team Head"
  participant D as "Database"
  participant P as "Each person"
  H->>D: "Send alert"
  D->>D: "Checks the right and the length"
  D->>D: "Puts it in the team's room"
  D->>P: "Bell, phone, and a full page"
  P->>D: "Okay"
  D->>D: "Marks it read"
```

- **Everyone** is everybody on the team's own list of people, and its Head and Assisting Heads. The sender is left out.
- **One service** is everybody on the rota for that team at that service, and everybody on the team who answered yes or maybe for it. Somebody who said no is left alone.
- The next time each person has the app open they get a full page with an orange warning triangle, headed **From your team**, with the words, how long ago it was sent and one button, **Okay** (**One moment…** while it saves). It cannot be closed any other way, and if it could not be saved it says so under the button. The oldest comes first. If there are more waiting, it says how many: **2 more alerts after this**. The app looks for a new one every 60 seconds while it is open.
- Pressing **Okay** marks the notice in the bell as read.

An alert to the whole church, to several teams or to named people is sent from [Settings › Send an Alert](/settings/send-an-alert) instead.

## What it tells people

| When | Who is told | Words | Bell | Phone | Opens |
|---|---|---|---|---|---|
| A message is posted | Everybody on the team and its Heads and Assisting Heads who may chat there, except the author and anybody mentioned | "Name in Team: " and the start of the message, 160 letters in all | Yes | Yes, unless they turned **Team chat** off | The room |
| Somebody is mentioned | The person named, if they are on the team, lead it, or are an Admin | The whole message | Yes | Yes, always | The room |
| An alert is sent | The people it is for, except the sender | The alert's words | Yes | Yes, always | The room, after the full page has been answered |

- A new message in a room replaces the unread notice about the one before it, for each team separately. The bell holds one line for each room.
- Each person's own switch is **Team chat** in [Settings › Notifications](/settings/notifications): "A message in one of your teams’ chats. @mentions and alerts always come through." It is on out of the box, and turning it off stops the phone, not the bell.
- **No emails** come from this page.

## What is kept, and for how long

| What | How long | Table |
|---|---|---|
| A message, an alert, or the mark a deleted message leaves | 30 days from when it was posted, then deleted at 03:00 [UTC](/start/words#keeping-and-clearing) that night | `team_messages` |
| The words of a deleted message | Wiped at once | `team_messages` |
| A whole room | Goes with its team if the team is deleted | `team_messages` |

- Each message has its own clock, so a room never empties all at once.
- If somebody's account is deleted, their messages go with it.
- **There is no undo and no export.** Your own messages are in the copy of your data you can ask for, under "What you wrote in team chat". See [privacy](/data/privacy).

The table is described in [Talk](/database/talk). Every clock is listed in [How long things are kept](/data/how-long-things-are-kept).

## Settings that change this page

| Setting | Where | What it does |
|---|---|---|
| **Team chat is kept for** | [Settings › Page by Page](/settings/page-by-page), Team Chat | From 1 to 365 days, or for ever. 30 days out of the box. A shorter time deletes the older messages the same night |
| Who can open the page | [Settings › Access & Privileges](/settings/access-and-privileges) | `page.team_chat` |
| Who can chat, tidy and alert | The same place | `msg.chat`, `msg.chat_moderate`, `msg.alert_team` |
| A team's own answers | The same place, for one team | Overrides the church's for that team |
| What Overwatch sees and may do | [Settings › Overwatch](/settings/overwatch) and the grid | Whether it reads the rooms, and whether it may post |
| **Team chat** | [Settings › Notifications](/settings/notifications) | Each person's own choice about their phone |

## When something goes wrong

| What happens | What you see |
|---|---|
| No signal when sending, editing or deleting | **No signal. This is waiting, and saves when the signal is back. Keep the app open.** It goes when the signal is back |
| Something that waited for the signal is then refused | **The signal is back, but a change that was waiting did not save. Check it and try again.** With more than one it gives the number. Do it again |
| The connection drops part way | **Could not reach the server. Check your connection and try again.** The same message or alert sent again is not carried out twice if the first did arrive |
| No signal when alerting | **Could not reach the server. Check your connection and try again.** An alert is never kept back to go later |
| A message is too long | **Keep a message to 2,000 characters; this is** and how long it is |
| A message is refused | **That message did not send.** or the reason. The words stay in the box |
| An edit is refused | **That edit did not save.** |
| A deletion is refused | **That message could not be deleted.** |
| An alert to a team you may not alert | **Alerting that team is not open to you.** |
| An empty alert, or one too long | **An alert needs something to say.** or **Keep an alert under 500 characters.** |

## Where it lives in the code

- `frontend/src/pages/TeamChatPage.tsx`
- `frontend/src/components/TeamBoard.tsx`
- `frontend/src/components/TeamAlertPanel.tsx`
- `frontend/src/components/AlertBanner.tsx`
- `frontend/src/components/MentionInput.tsx`
- `frontend/src/components/MessageBody.tsx`
- `frontend/src/components/Lifespan.tsx`
- `frontend/src/lib/mentions.ts`
- `frontend/src/lib/useOwnMemberships.ts`
- `frontend/src/lib/notificationLink.ts`
- `supabase/functions/push-notify/index.ts`
- Database functions: `alert_team`, `notify_on_team_message`, `guard_team_message_edit`, `team_message_stamp_insert`, `notify_people`
