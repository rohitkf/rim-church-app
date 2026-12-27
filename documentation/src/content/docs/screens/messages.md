---
title: Messages (the Message Board)
description: One board for every team, where a post speaks for the team on its badge and everything clears once a week.
sidebar:
  order: 23
---

The Message Board is one shared notice board for everybody who serves on a team. A post on it carries a badge saying which team it speaks for, everybody who can read the board is told about it, and the whole board empties itself once a week. Its address is `/messages`. In the menu it sits under Communications as **Chat**, which holds two pages: **Messages** (this one) and **Team Chat** ([its own page](/screens/team-chat)). Somebody who may open only one of the two sees that page under its own name.

## Who can open it

| Who | Out of the box |
|---|---|
| Owner | Yes, always |
| Admin | Yes |
| Overwatch | Yes, unless the page is closed to it in Settings › Overwatch |
| Pastor | Not as a Pastor. Yes if they are also on a team |
| Team Head | Yes |
| Assisting Head | Yes |
| Team Coordinator | Yes, as the Team Member they also are |
| Team Member | Yes |
| Church Member | No |
| Signed out | No |

- The right is `page.messages`. The church can change it in [Access & Privileges](/settings/access-and-privileges): it can be opened to everybody signed in, kept to teams, or narrowed to Heads, to Admins or to the Owner.
- **The database enforces it.** Somebody the page is closed to is not sent the posts at all, wherever they ask from. The page itself takes them to the Dashboard instead.
- Overwatch has no cell for opening pages. Which pages it sees is chosen in [Settings › Overwatch](/settings/overwatch).

## Who can do what

These are the values out of the box.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Read the board | Yes | Yes | Yes | No | Yes | Yes | Yes | Yes | No | `page.messages` |
| Post for a team | Yes | Yes | No | No | Own team | Own team | Own team | Own team | No | `msg.board_post` |
| Post for the whole church, with no team on it | Yes | Yes | Yes, as Overwatch | No | No | No | No | No | No | `msg.board_post` at "Everywhere" |
| Mention somebody with @ | Yes | Yes | Yes | No | Yes | Yes | Yes | Yes | No | comes with posting |
| Delete their own post | Yes | Yes | Own only | No | Own only | Own only | Own only | Own only | No | none needed |
| Delete anybody's post | Yes | Yes | No | No | No | No | No | No | No | `msg.board_moderate` |
| Clear the whole board now | Yes | Yes | No | No | No | No | No | No | No | `msg.board_moderate` |
| Edit a post | No | No | No | No | No | No | No | No | No | there is no editing |

- A Pastor who is on a team has what a Team Member has. A Team Coordinator posts as the Team Member they are.
- "Own team" means a team they are on, or one they lead. Being a guest on a team counts.
- A team can set its own answer for its Heads, Assisting Heads and Team Members on `msg.board_post`. See [how rights work](/access/how-rights-work).

## What is on the page

### The top

| What you see | What it does | When it shows |
|---|---|---|
| Two tabs, **Messages** and **Team Chat** | Moves between the two pages | Only for somebody who may open both |
| The title **Message Board** and the line **A post speaks for the team on its badge.** | Names the page. If the church has renamed it in Settings › Menu, the new name shows here | Always |
| **Clear board now**, in red letters | Asks, then deletes every post | Only with `msg.board_moderate`, and only when there is at least one post |
| A small clock, then **Clears in** with days, hours, minutes and seconds | Counts down to the next weekly clear, second by second. At zero it reads **any moment now** | Always |
| **Every post is deleted each Tuesday at 00:00, along with its notifications.** | Says what the clear does. The day and the hour are written in the reader's own clock | Always |

### The box for writing a post

It shows only for somebody who may post.

| What you see | What it does |
|---|---|
| A box saying **Post an announcement…  @ to mention someone** | Where the post is written. Three lines tall; drag its corner to make it taller. Enter starts a new line, it does not send |
| **Post as** and a menu | Chooses the badge the post will carry |
| **Post**, which reads **Posting…** while it saves | Posts it. With nothing written, pressing it does nothing |
| A red line beside the button | Says why a post was refused |

| Field | Kind | Needed | Limits |
|---|---|---|---|
| The post | Plain text, several lines | Yes | Up to 4,000 letters, and up to 20 people mentioned |
| **Post as** | A list | It starts filled in | One choice |

**What is in the Post as list.** Somebody who may post everywhere gets one choice with no team, called **Admin** for an Admin or the Owner, **Overwatch** for Overwatch, and **The whole church** for anybody else given that reach. Under it come the teams they are on or lead and may post for. A team they are only a guest on has **(guest)** after its name.

**What it starts on.** For an Admin, **Admin**. For everybody else, the first team they are a full member of; failing that, the first team in the list.

### Mentioning somebody

Type @ at the start of a word and a list called "People you can mention" opens above the box.

- It shows up to six people, with their initials and name. The start of a first name is matched first, then the start of a last name, then letters anywhere in the name.
- The up and down arrows move through it, Enter or Tab picks, Escape closes it. A tap picks too.
- Anybody with an account can be picked. Only people who can open this page are told.
- Who was mentioned is worked out at the moment the post is written. Somebody who changes their name later is still the person who was meant.

### When somebody cannot post

Somebody who can read the board but has no team to post for sees a panel in place of the box:

- **You’re not on a team yet.**
- **A post here speaks for a team, so joining one comes first. Ask a team to take you on and the head will decide — you can read the board in the meantime.**
- A button, **Find a team to join →**, which opens [Teams](/screens/teams).

### The posts

Newest first.

| What you see | What it does | When it shows |
|---|---|---|
| A search box, **Find a message**, saying **Find a message by what it says or who posted it** | Narrows the list as you type. Words can be in any order and small slips are forgiven. The best match comes first | When there are two posts or more |
| A small cross in the search box | Clears the search | When something is typed |
| **3 messages found**, or **Nothing matches “x”. Try fewer letters.** | Says how the search went | While searching |
| The author's name | Says who wrote it. **Unknown** if the name cannot be read | On every post |
| A green dot or a grey ring after the name | Green: they are using the app now. Grey ring: they are not | When the phone is connected and can tell |
| A badge in a team's colour | The team the post speaks for | When it was posted for a team |
| A badge saying **Admin** | An Admin or the Owner posted for the church | When there is no team |
| A badge saying **Overwatch** | Overwatch posted it | When there is no team |
| No badge | Somebody else who was given the right to post for the whole church posted it, or its team has since been deleted | When there is no team |
| "just now", "5 mins ago", "3 hours ago" | How long ago it was posted | On every post |
| **Delete** | Asks, then deletes the post | On your own posts, and on every post with `msg.board_moderate` |
| A name in blue on a tint | Somebody who was mentioned | In the text |
| A web address in the text | Opens in a new tab when tapped | When the text has one starting `http://`, `https://` or `www.` |

**Empty:** **No messages yet.** **Loading:** three grey bars. **Failed:** a red strip with the reason, **Try again** and a link to the **Dashboard**.

Nothing on this page is remembered between visits: not the search, not the choice in **Post as**, not a half-written post.

### Delete this message?

| Part | Words |
|---|---|
| Title | **Delete this message?** |
| Text | **The post disappears for everyone, along with the notification it sent. There is no undo.** |
| Buttons | **Cancel**, and in red **Yes, delete** (**Deleting…** while it works) |

### Clear the whole board?

| Part | Words |
|---|---|
| Title | **Clear the whole board?** |
| Text | **Every post disappears for everyone, along with the notifications pointing at them. There is no undo. The board clears itself on Tuesday anyway.** The day is the one the church has set |
| Buttons | **Cancel**, and in red **Yes, clear the board** (**Deleting…** while it works) |

The red button is grey while it works. If either is refused, the reason shows in a red strip inside the box, and the box stays open.

## How it works

### From a post to a phone

```mermaid
flowchart TD
  A["Somebody writes a post and presses Post"] --> B{"May they post for that team, or for the church?"}
  B -->|"No"| C["Refused, and the words stay in the box"]
  B -->|"Yes"| D["The post is saved with its badge"]
  D --> E["A line is added to the Dashboard's activity feed"]
  D --> F["Everybody mentioned with @ is told by name"]
  D --> G["Everybody else who can open the board is told"]
  F --> H["Bell and phone, always"]
  G --> I["Bell, and phone unless they turned it off"]
```

- **The badge is decided by the database**, not by the screen. A post with no team is stamped **Admin** if an Admin or the Owner wrote it, or **Overwatch** if Overwatch did. The stamp stays with the post, so it still says how it was made if that person's role changes.
- **It arrives by itself.** Everybody with the page open sees a new post, or a post going, without reloading.
- **A post cannot be changed.** To put a mistake right, delete it and post again.
- **Posts can be found from the app's own [search](/screens/search)**, by anybody who may read the board. It opens the board, not the one post.

### The weekly clear

Every night at 00:00 UTC (the world's standard clock, the same as the time in Britain in winter and one hour behind it in summer) the database asks whether today is the board's day. If it is, it deletes:

1. every post on the board,
2. every bell notice about a new post,
3. the Dashboard's whole activity feed.

The day out of the box is Tuesday. In British summer time the clear happens at 01:00.

**Clear board now** does the first two only. The activity feed stays until the weekly clear, unless an Admin empties it on the [Dashboard](/screens/dashboard).

```mermaid
flowchart TD
  A["Every night at 00:00 UTC"] --> B{"Is today the board's day?"}
  B -->|"No"| C["Nothing happens"]
  B -->|"Yes"| D["Every post goes"]
  D --> E["Every bell notice about a post goes"]
  E --> F["The Dashboard's activity feed empties"]
```

## What it tells people

| When | Who is told | Words | Bell | Phone | Opens |
|---|---|---|---|---|---|
| A post goes up | Everybody who can open the board, except the author and anybody mentioned in it | The author's name, then the start of the post, 160 letters in all | Yes | Yes, unless they turned **Message board posts** off | The board |
| Somebody is mentioned | The person named, if they can open the board | The first 140 letters of the post | Yes | Yes, always | The board |

- **One at a time.** Each person's bell holds one notice about a post, the newest. A new post replaces the one before it, read or not, so a busy day leaves one line in the bell, not twenty. On a phone the newest replaces the last as well.
- Each person chooses for themselves in [Settings › Notifications](/settings/notifications). The switch is **Message board posts**: "Who posted and what they said, the newest replacing the last." It is on out of the box. Turning it off stops the phone, not the bell.
- **No emails** come from this page.

See also [every notification](/messages/notifications) and [phone push](/messages/phone-push).

## What is kept, and for how long

| What | How long | Table |
|---|---|---|
| A post | Until the board's next weekly clear, or until it is deleted | `messages` |
| The bell notice about a post | Until the next post replaces it, the post is deleted or the board clears, or until newer notices push it out of the bell | `notifications` |
| The bell notice for a mention | As long as any other notice in the bell. It goes when the post does | `notifications` |
| The line in the activity feed | Until the weekly clear, or until an Admin clears the feed on the Dashboard | `activity` |

- **There is no undo.** A deleted post does not go to [Recently deleted](/data/recently-deleted).
- If a team is deleted, its posts stay until the next clear, without the team's badge. If somebody's account is deleted, their posts go with it.
- There is no export of the board. Your own posts are in the copy of your data you can ask for, under "Messages you posted". See [privacy](/data/privacy).
- [Erase data](/settings/erase-data) empties the board too.

The tables are described in [Talk](/database/talk) and [Notifications](/database/notifications), and the nightly job in [Timed jobs](/database/timed-jobs).

## Settings that change this page

| Setting | Where | What it does |
|---|---|---|
| **The message board clears every** | [Settings › Page by Page](/settings/page-by-page), Messages | The day of the week everything goes. Tuesday out of the box. There is no "never". The Service Planner's Finished list uses the same day |
| Who can open the page | [Settings › Access & Privileges](/settings/access-and-privileges) | `page.messages` |
| Who can post, and who can tidy | The same place | `msg.board_post` and `msg.board_moderate` |
| What Overwatch sees and may do | [Settings › Overwatch](/settings/overwatch) and the grid | Whether the page is open to it, and whether it may post |
| The name in the menu | [Settings › Menu](/settings/menu) | Renames the page, and the **Chat** entry that holds it |
| **Message board posts** | [Settings › Notifications](/settings/notifications) | Each person's own choice about their phone |

## When something goes wrong

| What happens | What you see |
|---|---|
| No signal when posting or deleting | **No signal. This is waiting, and saves when the signal is back. Keep the app open.** When it is back: **The signal is back, and what was waiting is saved.** |
| Something that waited for the signal is then refused | **The signal is back, but a change that was waiting did not save. Check it and try again.** With more than one it gives the number. Do it again |
| The connection drops part way | **Could not reach the server. Check your connection and try again.** Sending the same post again does not make a second one if the first did arrive |
| The post is too long | **Keep a post to 4,000 characters; this is** and how long it is |
| The post is refused | A red line by the button, such as **You don't have permission to do that.** or **Could not post message.** An Admin also sees the database's own words. What was written stays in the box |
| The post is too long | It is refused with **That isn't allowed by the rules for this record.** Shorten it and press **Post** again |
| Somebody else deleted it first | **That message no longer exists** |
| Deleting somebody else's post without the right | **You can only delete your own posts** |
| Clearing without the right | **Clearing the message board is not open to you.** |

## Where it lives in the code

- `frontend/src/pages/MessageBoardPage.tsx`
- `frontend/src/components/MentionInput.tsx`
- `frontend/src/components/MessageBody.tsx`
- `frontend/src/components/BoardPostBadge.tsx`
- `frontend/src/components/Lifespan.tsx`
- `frontend/src/components/Named.tsx`
- `frontend/src/lib/boardClear.ts`
- `frontend/src/lib/mentions.ts`
- `frontend/src/lib/links.ts`
- `frontend/src/lib/navItems.ts`
- `frontend/src/lib/pageAccess.ts`
- `supabase/functions/push-notify/index.ts`
- Database functions: `delete_message`, `clear_message_board`, `clear_message_board_if_due`, `messages_set_posted_as`, `notify_on_new_message`, `notify_mentions_on_message`, `activity_from_message`
