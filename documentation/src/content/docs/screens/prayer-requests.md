---
title: Prayer Requests
description: Where anybody asks the whole church, or the pastors privately, to pray, prays for others, and shares what God has done.
sidebar:
  order: 47
---

Prayer Requests is where people ask for prayer and pray for each other. A request goes either to the whole church, with or without a name, or privately to the pastors. Others press a button to say they are praying. When a prayer is answered, the person who asked marks it, and it can become a testimony. Pastors can also ask people to pray for a request, and put requests on prayer lists. Its address is `/prayer`. In the menu it is under Pastoral Care.

On this page "the pastors" means everybody who holds the right `prayer.pastoral`: out of the box that is the Owner, every Pastor and every Admin.

## Who can open it

| Who | Out of the box |
|---|---|
| Owner | Yes, always |
| Admin | Yes |
| Overwatch | Yes |
| Pastor | Yes, always |
| Team Head | Yes |
| Assisting Head | Yes |
| Team Coordinator | Yes |
| Team Member | Yes |
| Church Member | Yes |
| Signed out | No |

- The right is `page.prayer`. The church can keep the page to people on teams, to Heads, to Admins or to the Owner, in [Access & Privileges](/settings/access-and-privileges). It can also be given to one team or one person.
- Whoever holds `prayer.pastoral` gets in whatever the church chooses for everybody else.
- An Overwatch and a Team Coordinator get in because everybody signed in does. If the church closes the page to Church Members, an Overwatch still opens it, until its switch in [Settings › Overwatch](/settings/overwatch) is turned off.
- A Pastor has no cell of their own on this row of the grid, because the page opens to them through `prayer.pastoral`.
- Somebody the page is closed to does not see it in the menu, and the address takes them to the [Dashboard](/screens/dashboard). Being asked to pray, or being on a prayer list, does not open the page to them.
- **The database enforces it**, and it enforces who reads what. The page asks one question, and the answer already leaves out every request this person may not read and every name they may not know. Nobody can read the prayer tables directly.

## Who can do what

These are the values out of the box.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| Read requests to the church, and testimonies | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | `page.prayer` or `prayer.pastoral` |
| Ask the church, or the pastors, to pray | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | `page.prayer` or `prayer.pastoral` |
| Say they are praying for somebody else's open request they can read | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | none needed |
| Edit a request, add or remove an update, mark it answered, change its testimony, close it, reopen it | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | none needed |
| Delete a request of their own, in any state | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | Own only | none needed |
| Read private requests | Yes | Yes | Own only | Yes | Own only | Own only | Own only | Own only | Own only | `prayer.pastoral` |
| See who wrote an anonymous request or testimony | Yes | Yes | No | Yes | No | No | No | No | No | `prayer.pastoral` |
| See the names of who is praying | Yes | Yes | Own only | Yes | Own only | Own only | Own only | Own only | Own only | `prayer.pastoral` |
| Take down a request to the church, or a testimony | Yes | Yes | No | Yes | No | No | No | No | No | `prayer.pastoral`, or being an Admin |
| Take down a private request | Yes | Yes | No | Yes | No | No | No | No | No | `prayer.pastoral` |
| Ask somebody to pray for a request, or stop asking them | Yes | Yes | No | Yes | No | No | No | No | No | `prayer.assign` or `prayer.pastoral` |
| See who was asked to pray for a request, and their answers | Yes | Yes | No | Yes | No | No | No | No | No | `prayer.assign` or `prayer.pastoral` |
| Make, change, fill and delete prayer lists | Yes | Yes | No | Yes | No | No | No | No | No | `prayer.lists` or `prayer.pastoral` |

- Nobody can change somebody else's words, or mark or close somebody else's request. Not even the Owner.
- `prayer.pastoral` brings the other two rights with it. Each of the other two can be given alone. Somebody with only `prayer.assign` or only `prayer.lists` can use it just on requests they can already read.
- If the Owner takes `prayer.pastoral` away from Admins, an Admin can still take down a request to the church and any testimony, but no longer reads private requests or hidden names. Asking people to pray and running lists are rights of their own, so an Admin keeps those two until they are taken away as well.
- A private request can also be read by somebody who was asked to pray for it, and by everybody on a prayer list it is on. See [Who sees a request](#who-sees-a-request).
- Teams and people are given these rights in [Settings › Prayer](/settings/prayer).

## What is on the page

### The top

| What you see | What it does |
|---|---|
| **Prayer Requests** and **Ask the pastors privately, or ask the whole church. Pray for each other, and see what God has done.** | Names the page |
| **+ Ask for prayer** | Opens the form below. Everybody has it |
| A green line, **Shared with the church.** or **Sent to the pastors. The pastors, the Admins and the Owner can read it, and anybody they ask to pray for it.** | Shows after a request has gone. It stays until you press **Ask for prayer** again or leave the page |

### The list of sections

One row for each section, with a name, a line under it, a count and an arrow. The one you are in is filled blue.

| Row | The line under it | What it holds | Order | Who has the row |
|---|---|---|---|---|
| **Requests** | **Open, for the whole church** | Every open request to the church, your own included | Newest first | Everybody |
| **Mine** | **Everything you have asked** | All your own: open, answered and closed, to the church and private | Newest first | Everybody |
| **Testimonies** | **What God has done** | Answered requests to the church, and private ones whose owner shared them | Newest answer first | Everybody |
| **Asked of me** | **A pastor asked you to pray** | Open requests you were asked to pray for | Newest first | Only while there is at least one |
| **Lists** | **Prayer lists you are on** | Prayer lists | By name | People on a list, and whoever may run lists (they see all of them) |
| **Pastors** | **Private requests, for the pastors** | Private requests, open or answered | Open first, then answered, each newest first | Whoever holds `prayer.pastoral` |

The count on **Pastors** is only the open ones. The others count everything in the section.

The page starts on **Requests**. The section is in the address, such as `/prayer?tab=mine`, so it survives a reload and can be sent as a link. A link to a section you do not have opens **Requests**.

Under the rows is the chosen section's name again with its count, then what it holds.

### The search box

**Find a request by what it says or who asked** shows when the section holds two or more requests. It does not show on **Lists**. It looks in the request, the name of who asked where you may see it, the testimony and the updates. Words can be in any order and a small slip is forgiven. The best match comes first. Under the box it says **3 requests found** (or **1 request found**), or **Nothing matches “…”. Try fewer letters.** The cross empties it. What you typed stays when you change section.

### A request

| What you see | What it means or does | When, or for whom |
|---|---|---|
| A tinted strip: "(name) asked you to pray for this: “…”" | Who asked you, and their note. **A pastor** stands in for the name if that account is gone | You were asked to pray for it |
| Who asked | See the table below. A green dot or a grey ring after a name says whether they are using the app now. See [Who is online](/screens/app-frame#who-is-online) | Always |
| "2 hours ago" | When it was asked: **just now**, then minutes, hours and days. It never becomes a date | Always |
| **Private**, indigo | It was sent to the pastors | Private requests |
| **Answered**, green | It was marked answered | **Mine**, **Pastors** and **Lists** |
| **Closed**, grey | It is no longer needed | **Mine**, and **Lists** for the pastors and the person who asked |
| Three dots | The menu below | When there is something in it |
| The request | In full, with its own line breaks | Always |
| A quoted line | The testimony | Answered, with words written |
| **Update · 3 days ago** and some words | What has happened since. Newest first | When there are updates |
| **Remove update** | Deletes that update at once, without asking | Your own request |
| **I prayed**, **Still praying**, **Fasting**, each with a number | Your answer. See [Saying you are praying](#saying-you-are-praying) | Somebody else's open request |
| "12 prayed · 5 still praying · 2 fasting" | The same counts as a line. A kind nobody chose is left out | Your own, and any that is not open |
| **Who is praying** | Opens the names, each with their answer, newest first | Your own request, and the pastors. Only when somebody has answered |
| **Asked to pray** and a pill for each person | Their name, and their answer or **not yet** | Whoever may ask people to pray. Only when somebody has been asked |
| **×** on a pill | Stops asking that person, at once. They are not told | The same |
| **Mark answered**, green | Opens [Praise God — answered](#praise-god--answered) | Your own, open. Hidden while you are editing it or writing an update |
| **Add an update** | Opens the small form for one | The same |
| A red line | Why something did not work, such as **Could not do that.** | After a failure |

**Who asked** reads like this:

| Words | When |
|---|---|
| **You** | It is your own |
| A name | The person asked under their name, or a testimony was shared with a name |
| **Anonymous** | They hid their name, and you may not know it |
| "(name) **(anonymous to others)**" | They hid their name from others, and you are one of the pastors |
| **Name kept private** | A private request was passed on to you without the name |

### The menu on a request

| Item | What it does | When, or for whom |
|---|---|---|
| **Edit** | Turns the request into a form in place | Your own, open. Not while you are editing it or writing an update |
| **Close**, with **No longer needed** | Asks first, then closes it | The same |
| **Change testimony** | Opens the answered form again with your words in it | Your own, answered |
| **Reopen** | Makes it open again at once, without asking | Your own, answered or closed |
| **Ask someone to pray** | Opens [its form](#ask-someone-to-pray) | Open, for whoever may. Works on your own request too |
| **Add to a list** | Opens [its form](#add-to-a-prayer-list) | Open, for whoever may run lists, once there is a list. Not on a card inside a list |
| **Take off this list** | Takes it off that list at once. The request stays | On a card inside a list, for whoever may run lists |
| **Delete**, red | Asks first, then deletes it | Your own, in any state. Not inside a list |
| **Take down**, red | Asks first, then deletes it | Somebody else's, for whoever may. Not inside a list |

With the keyboard, the arrows move through the menu, Home and End jump, Enter chooses and Escape closes it.

### A testimony

In **Testimonies** a card shows **Answered**, who it is from, and when it was answered. Then come the testimony in larger letters, **Asked ·** with the request, and **Prayed for:** with the counts. A testimony with no words shows only the request. The three dots hold **Delete** on your own, or **Take down** for an Admin and the pastors.

To change the words of your own testimony, or to reopen the request, find it in **Mine**. Updates are not shown here, though the search looks in them.

### When there is nothing to show

| Section | Words |
|---|---|
| Requests | **No requests at the moment. Be the first to ask.** |
| Mine | **You have not asked for prayer yet.** |
| Testimonies | **No testimonies yet. When a prayer is answered, it is shared here.** |
| Pastors | **No private requests.** |
| Lists | **No prayer lists yet. Make one for a chain prayer, then add requests to it from Requests or the Pastors tab.** Only whoever may run lists meets this |

While loading there are three grey bars. If it cannot load there is a red strip with the reason, **Try again** and a link to the **Dashboard**.

### Ask for prayer

A sheet that rises from the bottom on a phone and sits in the middle on a wide screen. It opens with **Everybody here can pray with you, or it can go to the pastors, if you prefer.**

| Field | Kind | Needed | Limits and starting value |
|---|---|---|---|
| Who it is for | Two choices: **The church** or **The pastors** | Yes | Starts on **The church** |
| What to pray for | Plain text, saying "What can the church pray for?" or "What would you like the pastors to pray about?" | Yes | Up to 2,000 letters. More cannot be typed |
| **Post anonymously** | A switch, with **Your name is hidden from everyone except the pastors, the Admins and the Owner.** | No | Off. Only for the church |

With **The pastors** the switch is replaced by **The pastors, the Admins and the Owner can read it, and anybody they ask to pray for it.**

The writing box is ready to type in as the sheet opens. The button is **Ask the church** or **Send to the pastors**, and **Sending…** while it works. It is grey until something is written. **Cancel**, the cross, Escape and a press outside the sheet all close it. What was typed is then lost, and the app does not ask first. If it fails: **Could not send it.**, or the reason. The sheets for marking answered, asking someone to pray and adding to a list open and close the same way.

### Editing your request

| Field | Kind | Needed | Limits |
|---|---|---|---|
| What to pray for | Plain text | Yes | Up to 2,000 letters |
| **Post anonymously** | A switch | No | Only on a request to the church |

Buttons: **Save** and **Cancel**. If it fails: **Could not save it.** A request to the church cannot be turned into a private one, or the other way round. Delete it and ask again instead. Nobody is told of an edit.

### Adding an update

One box, "How are things now?", up to 1,000 letters. **Post update** is grey until something is written. **Cancel** hides the form, and the words are still there if you open it again. An update cannot be edited, only removed.

### Praise God — answered

The sheet for **Mark answered** and **Change testimony**. On a request to the church it says **It moves to Testimonies, for everybody to see what God has done.** On a private one, **It stays with the pastors, the Admins and the Owner, unless you share it as a testimony. Anybody who was asked to pray for it stops seeing it.**

| Field | Kind | Needed | Notes |
|---|---|---|---|
| What happened | Plain text, "What happened? (optional)" | No | Up to 2,000 letters |
| **Share as a testimony** | A switch, with **Everybody sees what you wrote and the request.** | No | Off. Only on a private request |
| **Show my name** | A switch, with **Off: it is shared anonymously.** | No | Off, even when the request itself carried your name. Shows only when everybody will see it |

Buttons: **Cancel** and, in green, **Mark answered** (**Saving…** while it works). If it fails: **Could not mark it answered.**

### Ask someone to pray

For whoever may ask people. The sheet shows the first lines of the request.

| Field | Kind | Needed | Notes |
|---|---|---|---|
| Who to ask | Type part of a name in **Add a person…**. Up to six matches appear as **Add** and the name | At least one | **Nobody chosen yet.** when empty, **Nobody else by that name.** when nothing matches. **Remove** takes one off |
| **Show who asked** | A switch, with **Only if they are happy to be named. Off: just the request.** | No | Off. Only on a private request |
| "A word for them (optional)" | One line | No | Up to 500 letters. Shown to them on the card |

On an anonymous request to the church the switch is replaced by **It was asked anonymously, so they will not see who asked.**

The button is **Ask them**, or **Ask 3 people**, and **Asking…** while it works. If it fails: **Could not ask them.** Only people with an account can be chosen, not teams. For a team, use a list. The search also offers the person who asked and people already asked. Choosing them changes nothing, and nothing says so.

### Add to a prayer list

| Field | Kind | Needed | Notes |
|---|---|---|---|
| Which list | Below the first lines of the request. A drop-down of the lists this request is not on yet | Yes | Starts on the first by name. **It is on every list already.** when there are none left |
| **Show who asked** | The same switch as above | No | Off. Only on a private request |

It says **Everybody on the list is told.** Buttons: **Cancel** and **Add** (**Adding…**). If it fails: **Could not add it.**

### Prayer lists

| What you see | What it does | Who sees it |
|---|---|---|
| **+ New prayer list** | Opens the form for one | Whoever may run lists |
| A list's name, with "3 requests" (or "1 request") | Press to open or shut it. Lists start shut. The number counts only the requests you may read | People on it, and whoever may run lists |
| "· 2 teams and people on it", "· 1 team or person on it", or **nobody on it yet** | How many teams and people were added, not how many people are in those teams | Whoever may run lists |
| **Edit list** | Opens the form with what the list has now | Whoever may run lists |
| **Delete list** | Asks first | Whoever may run lists |
| The requests | The same cards as elsewhere, in the order they were added | Anybody who sees the list. Each person sees only the requests they may read |
| **Nothing on this list yet.** | | When it is empty |

The form:

| Field | Kind | Needed | Limits |
|---|---|---|---|
| "Name, e.g. Friday chain prayer" | One line | Yes | Up to 80 letters |
| Who is on it | **Add a team…** and **Add a person…** | No | **Nobody yet — add teams or people.** when empty. A team means everybody on it, its Head and its Assisting Heads, whoever they are at the time |

Buttons: **Make list** or **Save list** (**Saving…**), and **Cancel**. If it fails: **Could not save the list.** People on a list do not see who else is on it.

### The questions it asks first

| Title | Text | Button |
|---|---|---|
| **Close this request?** | **For when it is no longer needed. It leaves the list, and is deleted after the days set in Settings › Page by Page. You can reopen it until then.** | **Close it** |
| **Delete your request?** | **It is gone for everybody, with its updates and who prayed.** | **Delete** |
| **Take this request down?** | **It is deleted for everybody, with its updates and who prayed. The person who asked is not told.** | **Take it down** |
| **Delete your testimony?** or **Take this testimony down?** | **It is deleted for everybody.** | **Delete** or **Take it down** |
| **Delete** and the list's name | **The list goes. The requests on it stay where they are.** | **Delete list** |

Each has **Cancel**, which is the one chosen to begin with. The other is red. Escape and a press outside the question are the same as **Cancel**.

## How it works

### The life of a request

```mermaid
stateDiagram-v2
  [*] --> Open: "asked"
  Open --> Answered: "marked answered"
  Open --> Closed: "no longer needed"
  Answered --> Open: "reopened"
  Closed --> Open: "reopened"
  Open --> Deleted: "deleted or taken down"
  Answered --> Deleted: "30 days after it was answered"
  Closed --> Deleted: "30 days after it was closed"
  Deleted --> [*]
```

- An open request stays until its owner answers, closes or deletes it, or it is taken down. No clock deletes it.
- Reopening removes the testimony and stops sharing it. The answers of who prayed stay, and so do the updates. Marking it answered again starts the 30 days again.
- **Change testimony** changes the words, the sharing and the name. It does not start the 30 days again.
- Deleting works in any state, and so does taking down a request you can see.

### Who sees a request

```mermaid
flowchart TD
  A["A request"] --> B{"Yours, or are you one of the pastors?"}
  B -->|"Yes"| Y["You see it"]
  B -->|"No"| C{"Is it closed?"}
  C -->|"Yes"| N["You do not"]
  C -->|"No"| D{"Asked to pray for it, or on a list it is on?"}
  D -->|"Yes, and it is to the church, or still open"| Y
  D -->|"No, or it is private and answered"| E{"To the church, or a shared testimony?"}
  E -->|"No"| N
  E -->|"Yes, and the page is open to you"| Y
```

Being asked, or being on the list, counts for a private request only while it is open. Once it is answered, only its author and the pastors see it, unless the author shares it as a testimony.

### Who sees the name

| The request | You see the name if |
|---|---|
| Your own | Always |
| Any | You are one of the pastors |
| To the church, not answered | It was not posted anonymously |
| Private, passed on to you, not answered | **Show who asked** was on when you were asked, or when it was put on a list you are on |
| Answered | **Show my name** was on, and everybody may see the testimony. Switching the sharing off hides the name too |

So a request asked under a name becomes anonymous when it is answered, unless **Show my name** is switched on.

### Saying you are praying

- Each person has one answer on a request: **I prayed**, **Still praying** or **Fasting**. Yours is filled blue.
- Press another to change it. Press the same one again to take it back.
- The number changes at once, and is put right if the database refuses.
- Everybody sees the numbers. Only the person who asked and the pastors see the names.
- **Still praying** and **Fasting** also mean you are told of updates, and when it is answered. **I prayed** does not.

### Passing a private request on

```mermaid
sequenceDiagram
  participant A as "Person who asked"
  participant P as "A pastor"
  participant M as "Somebody asked to pray"
  A->>P: "Sends a private request"
  P->>M: "Ask someone to pray, with or without the name"
  M->>A: "Presses Still praying"
  A->>M: "Adds an update"
  A->>M: "Marks it answered"
```

- The person who asked cannot be asked to pray for their own, and is not told that it was passed on.
- Somebody already asked is not asked twice. The first note, and the choice about the name, stay. To change them, press **×** and ask again.
- The card is in **Asked of me** while the request is open.

### From a call

When somebody who took a [call request](/screens/call-requests) reports the call, they can add a private prayer request with the person's agreement. It is made in the name of the person who asked for the call, so it is in their **Mine**. Its first update says who added it: "Added by (name) after a call, with (name)’s agreement."

### Keeping up to date

While the page is open on screen, a change anybody makes shows almost at once. The page also asks again every minute, and when you come back to it. Put away for more than a minute, it stops listening and catches up when you return.

### Previewing the page as somebody else

In a [preview](/access/previews), other people's private requests, the hidden names and the pastors' tools are taken off the screen, unless the kind of person previewed has the right in Access & Privileges. Out of the box that is a Pastor and an Admin. A private request you were asked to pray for, or that is on a list you are on, stays. Anything done in a preview is still done as yourself.

## What it tells people

| When | Who is told | Words | Bell | Phone | Opens |
|---|---|---|---|---|---|
| A private request is sent, or added after a call | Everybody who holds `prayer.pastoral`, except the person it is for | "A private prayer request from (name)" | Yes | Yes | **Pastors** |
| Somebody is asked to pray | Each person newly asked | "(name) asked you to pray: “(the first 80 letters)”" | Yes | Yes | **Asked of me** |
| A request is added to a list | Everybody on the list, except whoever added it and whoever asked | "Added to (list): “(the first 80 letters)”" | Yes | Yes | **Lists** |
| An update is added | Whoever answered **Still praying** or **Fasting** and can still read it | "An update on “(the first 80 letters)”: (the first 120 letters of the update)" | Yes | Yes | **Requests** |
| It is marked answered | The same people, if they may still read it. For a private request that was not shared, that is only the pastors | "A prayer answered — praise God! “(the first 80 letters)”" | Yes | Yes | **Testimonies** |

- The name of the person who asked is only in the first of these.
- The last two open the same section whether the request is private or not. A private request is not in **Requests**, and is in **Testimonies** only if it was shared. Whoever was asked to pray finds it in **Asked of me** while it is open, and whoever is on its prayer list in **Lists**, for a private one also only while it is open.
- If a request is reopened and answered again, somebody who still has the first notice in their bell is not told a second time.
- A phone is reached only if its owner turned notifications on. See [Phone push](/messages/phone-push). These cannot be switched off one kind at a time.
- **Nobody is told** when a request to the church is asked, edited, closed, reopened, deleted or taken down, when somebody presses an answer, when somebody is no longer asked, or when a request leaves a list.
- This page sends no emails.

## What is kept, and for how long

The tables are described in [Pastoral care](/database/pastoral).

| What | Table | How long |
|---|---|---|
| The request, its state and its testimony | `prayer_requests` | Open: until answered, closed or deleted. Closed: 30 days after closing. Answered: 30 days after it was marked answered |
| Updates | `prayer_updates` | Until removed, or with the request |
| Who prayed, and how | `prayer_responses` | Until taken back, or with the request |
| Who was asked to pray, by whom, and the note | `prayer_assignments` | Until they are no longer asked, or with the request |
| Prayer lists, their name and who is on them | `prayer_lists` | Until deleted |
| Which requests are on a list | `prayer_list_items` | Until taken off, or with the list or the request |

- The clearing runs every night at 02:55 UTC, the world's standard clock. That is 02:55 in Britain in winter and 03:55 in summer.
- The answered clock covers every answered request, a private one that was never shared included.
- A deleted request cannot be brought back. It does not go to [Recently deleted](/data/recently-deleted).
- Deleting an account deletes that person's requests, answers and what they were asked to pray for. Lists they made stay.
- There is no export on this page. A person's own requests, their answers and what they were asked to pray for are in the copy of their data they can download from [Your account](/settings/your-account).

## Settings that change this page

| Setting | Where | Out of the box | What it does |
|---|---|---|---|
| **Closed prayer requests are kept for** | [Page by Page](/settings/page-by-page), under Prayer Requests | 30 days, from 1 to 365 | How long a closed request can still be reopened |
| **Testimonies are kept for** | The same | 30 days, from 1 to 365, or for ever | How long an answered request stays |
| Who opens the page | [Access & Privileges](/settings/access-and-privileges) | Everyone | `page.prayer` |
| **Who reads private requests** | [Settings › Prayer](/settings/prayer) | Nobody added | Teams and people given `prayer.pastoral` |
| **Who asks people to pray** | The same | Nobody added | Teams and people given `prayer.assign` |
| **Who runs prayer lists** | The same | Nobody added | Teams and people given `prayer.lists` |
| Each kind of person's answer for those three | Access & Privileges, under Prayer | Yes for Admins and Pastors | The same three rights |
| Who is a Pastor | [Volunteers](/screens/volunteers), **Make Pastor** and **Remove Pastor** | Nobody | Gives or takes the Pastor role. The right is `people.roles`, an Admin's out of the box |
| Whether an Overwatch opens the page | [Overwatch](/settings/overwatch) | Open | Only counts once the page is closed to Church Members |

## When something goes wrong

| What happens | What you see |
|---|---|
| No signal when something is sent | **No signal. This is waiting, and saves when the signal is back. Keep the app open.** Then **The signal is back, and what was waiting is saved.**, or **The signal is back, but a change that was waiting did not save. Check it and try again.** |
| The connection drops part way | **Could not reach the server. Check your connection and try again.**, or **The server took too long to respond. Check your connection and try again.** Sending the same request or update again, word for word and within ten minutes, does not make two |
| You press an answer on a request that has just been deleted | **That request has gone.** Your number is put back |
| You ask somebody to pray for a request, or add it to a list, and it has just been deleted | **That request has gone.** |
| The person has just answered or closed it | **That request is no longer open.** |
| You remove an update that is already gone | **That update has gone.** |
| You delete or take down a request that is already gone | **That request cannot be removed by you.** |
| Your own request changed on another device first | **That request cannot be changed now.**, **That request cannot be closed now.**, **That request cannot be marked answered now.** or **That request cannot be reopened.** |
| An update on a request that is no longer open | **Only the person who asked can add an update, while it is open.** |
| A list was deleted by somebody else | **That list has gone.** |
| A right was taken away while the page was open | **You cannot ask people to pray for a request.**, **You cannot change who is asked to pray.**, **You cannot run prayer lists.** or **That request cannot be removed by you.** |
| The page was closed to you while it was open | **Prayer Requests is not open to you.** |

An Admin and the Owner see the database's own words where there are any.

## Where it lives in the code

- `frontend/src/pages/PrayerPage.tsx`
- `frontend/src/lib/prayer.ts`
- `frontend/src/lib/usePrayerLive.ts`
- `frontend/src/lib/pageOpening.ts`
- `frontend/src/lib/pageAccess.ts`
- `frontend/src/lib/notificationLink.ts`
- `frontend/src/lib/settingsCatalog.ts`
- `frontend/src/components/AudienceEditor.tsx`
- `frontend/src/components/ActionMenu.tsx`
- `frontend/src/components/ListSearch.tsx`
- `frontend/src/components/Named.tsx`
- `frontend/src/lib/useListSearch.ts`
- `frontend/src/lib/saveOnce.ts`
- `frontend/src/components/ConfirmAction.tsx`
- `frontend/src/pages/PrayerPage.test.tsx`
- `frontend/src/lib/prayer.test.ts`
- `supabase/functions/push-notify/index.ts`
- `supabase/migrations/0197_prayer_requests.sql`
- `supabase/migrations/0198_praying_on_the_pastors_behalf.sql`
- `supabase/migrations/0199_prayer_and_clock_in_are_live.sql`
- `supabase/migrations/0210_prayers_three_lists_are_rows_in_the_grid.sql`
- `supabase/migrations/0286_a_save_sent_twice_is_carried_out_once.sql`
- `supabase/migrations/0331_a_rule_the_app_follows_the_database_holds_too.sql`
- Database functions: `prayer_board`, `prayer_ask`, `prayer_edit`, `prayer_respond`, `prayer_add_update`, `prayer_remove_update`, `prayer_answer`, `prayer_close`, `prayer_reopen`, `prayer_remove`, `prayer_assign`, `prayer_unassign`, `prayer_list_save`, `prayer_list_delete`, `prayer_list_add`, `prayer_list_remove`, `prayer_may_see`, `prayer_names_author`, `prayer_on_list`, `prayer_snippet`, `prayer_changed`, `prayer_tell`, `delete_old_prayer_requests`
