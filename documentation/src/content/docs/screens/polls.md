---
title: Polls
description: Questions put to the whole church, a team, named people or whoever serves at a service, answered by picking an option or in your own words.
sidebar:
  order: 25
---

Polls is where the church asks a question and counts the answers: which Sunday suits the picnic, who can come to a rehearsal, what would make mornings easier. A poll is asked of everybody, of one team, of people picked by name, or of whoever is on the rota for a service. People answer by tapping an option or by writing in a box. Each person sees only the polls that concern them. Its address is `/polls`. In the menu it is under Communications.

`/polls?poll=…` with a poll's own reference at the end opens the page at that one poll. It scrolls to the poll and draws a blue ring round it. Notifications and the **Share** button use this address. Somebody signed out who follows such a link signs in first and then lands on the poll.

## Who can open it

| Who | Out of the box | Why |
|---|---|---|
| Owner | Yes, always | The Owner opens every page |
| Admin | Yes | Their own column starts at Yes |
| Overwatch | Yes | Everybody signed in may open it. The page's switch in Settings › [Overwatch](/settings/overwatch), on to begin with, is what lets Overwatch see every poll, and opens the page to it even when it is not open to everybody |
| Pastor | Yes | Because everybody signed in may. Their own column starts at No |
| Team Head | Yes | Their own column starts at Yes |
| Assisting Head | Yes | Their own column starts at Yes |
| Team Coordinator | Yes | Because everybody signed in may. Their own column cannot be set |
| Team Member | Yes | Their own column starts at Yes |
| Church Member | Yes | Their own column starts at Yes, and this is what opens it to everybody |
| Signed out | No | There is nothing here without an account |

- The right is `page.polls`, called **Open Polls**.
- **The church can change it.** The page can be for everybody signed in, for anyone on a team, for Team Heads and Admins, for Admins only, or for the Owner only. One person or one team can also be given the page. It cannot be refused to one person by name. See [Page access](/access/page-access).
- **The database enforces it.** Somebody the page is closed to is not sent any polls. The page itself also sends them to the Dashboard.
- Opening the page is not the same as seeing every poll. Which polls are on your list is a second rule, told under [Who sees which poll](#who-sees-which-poll).

## Who can do what

These are the values out of the box. "Own only" means a poll that person asked. "Own team" means polls that belong to a team they lead.

| Action | Owner | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member | Right |
|---|---|---|---|---|---|---|---|---|---|---|
| See a poll asked of them | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | `page.polls` |
| See polls asked of other people | Yes | Yes | Yes | No | Own team | Own team | No | No | No | None, it goes with the standing |
| Answer a poll asked of them | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | `page.polls` |
| Ask everybody, or people by name | Yes | Yes | Yes | No | No | No | No | No | No | `msg.polls`, set to everywhere |
| Ask a team, or a team's people at a service | Yes | Yes | Yes | No | Own team | Own team | No | No | No | `msg.polls` |
| Change or delete a poll | Yes | Yes | Own only | No | Own team, and own | Own team, and own | No | No | No | None. See below |
| See the names on an anonymous poll | Yes | No | No | No | No | No | No | No | No | The setting **Who sees the names on an anonymous poll** |
| See the names on a named poll | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | None: everybody who has the poll on their list |
| See the most-picked options marked | Yes | Yes | Own only | Own only | Own only | Own only | Own only | Own only | Own only | The setting **Who sees the top options** |
| Share a link to a poll | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Everybody who sees the poll |

- **Asking** is the right `msg.polls`, called **Ask polls**. A Team Member can be given it for their own team or everywhere. A Team Coordinator can be given it everywhere. A Pastor and a Church Member can be given it everywhere too. One team can have its own answer, and one person can be given the right or have it taken away by name.
- For Overwatch the same right is the switch **Overwatch may ask polls** in Settings › [Overwatch](/settings/overwatch), and it works only while the Polls page is open to Overwatch.
- **Changing and deleting** belongs to whoever asked, and to the Owner and Admins for every poll. With the setting **Who may edit or delete a poll** at its starting value, a team's Head and Assisting Head can also change or delete any poll that belongs to their team. A poll asked of everybody, or of named people, belongs to no team.
- Whoever asked needs to still hold the asking right to save a change to their own poll.
- The page hides the buttons a person may not use, and **the database refuses** the same things by itself. The marking of the top options is a way of drawing the card, and everybody sees the counts.

## What is on the page

### The top

| What you see | What it does |
|---|---|
| **Polls** and **The questions put to you — by the church, your team, or for a service you are on.** | Names the page |
| **New poll** | Opens the form for asking. Shown only to somebody who may ask, and hidden while the form is open |
| A small clock and **Answers lock at a poll’s deadline, if it has one. Every poll is deleted at its own clear time — 1 week after its deadline unless whoever asked chose otherwise.** | Says how long polls last. The length comes from the church's setting. Whole weeks are said as weeks, anything else as days |
| A red strip | Shown only when an answer or a deletion failed, with the reason |
| **The poll that link was for isn’t on your list. It was asked of other people, or it has been cleared since.** | Shown when the page was opened from a link to a poll this person cannot see, or that is gone |

### Finding a poll

With two polls or more there is a search box saying **Find a poll by its question or an answer**. It looks in the questions and in the options. A match in the question counts for more, and the best match comes first. The words can be typed in any order, and a small slip in a longer word is forgiven. Under the box the page says how many were found, for example **3 polls found**, or **Nothing matches “picnic”. Try fewer letters.** The cross, **Clear the search**, empties the box. The search is not remembered when you leave the page.

### A poll on the list

The newest question is at the top. Each poll is a card.

| Element | What it shows or does |
|---|---|
| Coloured label | Who it is for. **Everyone** in blue. The team's name in indigo. The number of people asked by name, such as **2 people**, in orange. The kind of service and its date in green, with **Serving at** before it when everybody on the rota is asked, or the team's name when only one team is |
| Grey label | Only when some guests were left out: **No guests**, or how many were asked, such as **3 guests** |
| The question | In larger letters |
| **Edit** and **Delete** | Only for somebody who may change this poll. **Edit** opens the form for [changing a poll](#changing-a-poll) in the card, and **Delete** asks first |
| The small line | How it is answered (**Pick one**, **Pick any** or **Written answers**), then **Anonymous** or **Named**, then how many people have answered, then **Closed** if the deadline has passed |
| The clock | Only while a poll with a deadline is open. It counts down to the second and says when the deadline is, for example "3d 07:12:45 to answer, closes 11:59pm Sat" |
| The deletion clock | On every poll that will be deleted. It counts down to the second, for example "6d 07:12:45 until this poll is deleted". More than 100 days ahead it is plain words, such as **Deleted in 120 days** |
| The options, or the writing box | See the next two parts |
| **The deadline has passed — answers are final.** | Only when the deadline has passed |
| **This was asked of other people: you can read it, not answer it.** | For Overwatch, on a poll that was not asked of it |
| **Share** | Hands over a link to this poll |

- The number of answers counts people, not taps. Somebody who picked three options is one answer.
- Resting the pointer on the deletion clock shows the exact date and time.
- The clock says only the time if the deadline is today, "tomorrow" or the day of the week if it is within a week, and the date if it is later. A deadline more than 100 days away is told in plain orange words, such as "120d 4h left", with no running clock.

### Answering by picking an option

| Element | What it shows or does |
|---|---|
| An option | A button. Tap it to pick it, tap it again to take your answer back |
| The bar behind the words | How the option is doing. The option with the most answers has the full bar and the others are measured against it |
| The number on the right | How many people picked it |
| A tick and a blue bar | Your own answer |
| An orange outline and the word **Top** | One of the most-picked options. It is also moved to the top of the list. Only for people the church's setting names |
| Names under the option | Who picked it, only for people who may see the names, and only once somebody other than you has answered |
| A box under an option you picked | Only when whoever asked wants a detail with that option |
| Notes under an option | The details people wrote, only for people who may read them. Each has the writer's name beside it, or **Anonymous**, and yours says **You** |

In a **Pick one** poll, tapping another option moves your answer there. In a **Pick any** poll each option is picked and taken back by itself. All options are grey for a moment while an answer is being saved, and they no longer react once the deadline has passed.

**The box for a detail.** Its label is what the asker wants to know, for example "What time are you free?", or **Add a note** if the asker gave no words. The box says **Optional**, and an answer without a note counts like any other. A note is up to 200 characters. A longer one is refused with a message such as **Keep a note to 200 characters; this is 214.** The button beside it reads **Save**, then **Saving…**, then **Saved**. Empty the box and it reads **Clear**, which removes the note. After the deadline the box is gone. Your note is then shown as **Your note:** and its words, or, if you may read everybody's notes, in the list with them, marked **You**.

**Who answered.** For people who may see the names, a list under the options, headed **Who answered** and the number, gives each person once with their teams beside them. A team where the person has a guest place says "(guest)" after it. A team is listed only as far as the reader may see that team's people. For Admins and the Owner, somebody on no team is marked **Church member**. On an anonymous poll a line below says **Anonymous to everybody else — the names are shown to you as a leader.**

### Answering in your own words

| Element | What it shows or does |
|---|---|
| **Write your answer** | A box for up to 2,000 characters. Once you have answered it is called **Your answer** and holds what you wrote |
| **Send answer** | Saves it. It reads **Update answer** once you have one, and **Sending…** while it saves. It is grey until something has changed |
| **Take back** | Only when you have answered. Removes your answer at once, without asking whether you are sure |
| A count such as "1950/2000" | Appears once you have written more than 1,800 characters |
| The line under the box | Tells you, before you write, who reads the answers, and who can see whose they are |
| **Answers** and a number | The answers themselves, oldest first, for people who may read them. Each has the writer's name or **Anonymous** under it, and yours has the label **You** |
| **Nobody has answered yet.** | For whoever asked, while there are none |

The line under the box says who reads the answers, whether names go with them, and who else can read them or see whose they are, such as **Whoever asked reads the answers, without names. The Owner can read them too, and see whose they are.** It names the Admins and the team's Heads as well when the church's setting lets them. More is under [Who reads what, and who sees names](#who-reads-what-and-who-sees-names).

An empty answer is refused with **Write something first.**, and one that is too long with a message such as **Keep it to 2,000 characters; this is 2,010.** After the deadline the box is gone, and your answer stays to read under **Your answer**.

### Sharing a poll

**Share** is on every card, for everybody who sees the poll.

- On a phone it opens the phone's own share sheet, with the title "A poll for you", the question and the link.
- On a computer it copies the link and says **Link copied. It opens this poll for the people it was asked of, once they are signed in.**
- Closing the phone's share sheet without choosing anything says nothing.
- If the browser will not copy, the card says **This browser would not copy it. Here is the link, to copy by hand:** and shows the link in a box.

A link does not let anybody in. Somebody the poll is not for gets the message that it is not on their list.

### The form for a new poll

**New poll** opens the form at the top of the page. A red star marks what has to be filled in.

#### Who it is for

| Choice | What the form says | Who can choose it |
|---|---|---|
| **Everyone** | **Everybody signed in, Church Members too.** | Somebody who may ask everywhere |
| **A team** | **Everyone on the team, and whoever leads it.** | Everybody who may ask. Only teams they may ask are listed |
| **People** | **Only the names you pick.** | Somebody who may ask everywhere |
| **A service** | **Whoever the rota puts on that service.** | Everybody who may ask |

The form starts at **Everyone**. For somebody who may ask only their own team it starts at **A team**, with the first of their teams already chosen.

Under the choice come the boxes that belong to it:

| Field | Shown for | Kind | Needed | What it does, and what it says when wrong |
|---|---|---|---|---|
| **Team** | A team | List, saying **Choose a team…** | Yes | The team to ask. **Choose the team it is for.** |
| **Service** | A service | List, saying **Choose a service…** | Yes | The next 20 services from today on, with their dates. **Choose the service it is for.** |
| **Who on it** | A service | List | Yes for somebody who may ask only their own team | **Everybody serving**, or one team's people on that service. **Everybody serving** is offered only to somebody who may ask everywhere. **Choose which team on it.** |
| **Find somebody** | People | Search box, saying **Start typing a name…**, and a list to tick | At least one person | Narrows the list as you type. Each person ticked is also shown as a label above the list, and pressing the label takes them off. **Nobody by that name.** when none match. **Tick at least one person to ask.** |

#### Guests

A guest is somebody who has a guest place on a team. This part is there for every choice except **People**.

| Element | What it does |
|---|---|
| **Include guests** | A tick, on to begin with. Off means guests are left out: **Guests are left out: they are not told and do not see the poll.** |
| **A guest is somebody here only through a guest place on a team. Only the guests ticked are asked.** | Explains the list |
| "2 of 5 guests" | How many are ticked |
| **Select all** and **Unselect all** | Tick or untick every guest. A poll posted with none ticked leaves guests out, the same as clearing **Include guests** |
| Team buttons | When the guests come from two teams or more. Pressing a team ticks all its guests, and pressing it again when all are ticked unticks them |
| **Find a guest by name or team…** | Narrows the list. **No guest by that name or team.** when none match |
| The list | A tick for each guest, with the teams they are a guest on |

While the list is being fetched it says **Finding guests…**, and with no guests to ask, or no team or service chosen yet, it says **No guests in this audience.** All guests are ticked to begin with, and the ticks start again when you choose another audience, team or service.

#### The question and the answers

| Field | Kind | Needed | Limits and starting value | What it says when wrong |
|---|---|---|---|---|
| **Question** | One line | Yes | Up to 300 characters | **Write the question.** |
| **How they answer** | Two choices | Always set | **Pick from options** to begin with, or **In their own words** | |
| **Options** | One line each | At least two, when picking from options | Up to 120 characters each. Starts with two empty boxes. **+ Add option** adds one, with no upper limit in the form. The cross removes one while there are more than two. Empty boxes are left out when the poll is posted | **Write at least two options to pick from.** |
| **Ask for a detail** | A tick under each option | No | Off to begin with. When on, a box opens for what you want to know, up to 120 characters, such as "What time are you free?" | |
| **Answers** | Two choices | Always set | **Pick one** to begin with, or **Pick any** | |
| **Who reads the answers**, or **Who reads the notes** | Two choices | Always set | **Whoever asked** to begin with, or **Everyone it is for**. Shown for a poll in people's own words, or when an option asks for a detail | |
| **Names** | Two choices | Always set | **Anonymous** to begin with, or **Named** | |
| **Deadline (optional)** | Date and time | No | Empty to begin with. The calendar does not offer days before today. Choosing a date alone sets the time to 23:59 | **The deadline has already passed. Choose a later one.** |
| **Clears** | Date and time | Yes, it cannot be emptied | When the poll is deleted. It starts at the church's number of days, 7 out of the box, after the deadline, or after now if there is no deadline. It moves with the deadline until you choose a time yourself | **Choose when the poll clears.**, **The clear time has to be in the future.** or **A poll can’t clear before its deadline.** |

#### Choosing a date and a time

**Deadline (optional)** and **Clears** are each two boxes, **Date** and **Time**. Pressing one opens a sheet named after the box, such as "Poll deadline — date". The time box is grey until there is a date.

| Sheet | What is on it |
|---|---|
| Date | Arrows for the month before and the month after, a list of months, a list of years, and the days. Pressing a day chooses it and closes the sheet. **Today** chooses today. **No date** empties the deadline, and is not offered for **Clears**. **Cancel** changes nothing. Days that cannot be chosen are pale: before today, and for **Clears** any day before the deadline |
| Time | A column of hours and a column of minutes in steps of five, and **Or type it** for any other minute. **Done** keeps the time and **Cancel** does not. A time it cannot read is answered with **Type a time like 09.29, 9:29 or 21.45**, and **Done** stays grey |

#### What the form tells you before you post

The small lines at the bottom change with the choices above.

- When it goes: "Deleted with every answer in 7 days", and, unless you chose the time yourself, whether that is counted from the deadline or from when it is posted. When the clear time will not do, the reason stands here in red at once.
- Who sees the names or the answers, in one sentence for the choices made. For a named poll with options it reads **Everybody it is for sees who picked what.**
- What asking for a detail does, if an option asks for one.
- **Everyone it is for is told — their bell and their phone. After the deadline nobody can add, change or withdraw an answer.**

#### Posting

**Post poll** posts it and reads **Posting…** meanwhile. It is never greyed out because something is missing. Pressed too soon, it opens a red box headed **Not posted yet:** with one line for each thing to put right. Each line is a link to its box, the boxes concerned are ringed in red, and the page goes to the first one. **Cancel** closes the form, and what was typed is gone. The same happens when you leave the page.

### Changing a poll

**Edit** turns the card into a form with the same boxes. Two things cannot be changed after posting: who the poll is for, guests included, and whether it is answered from options or in people's own words. The clear time does not move with the deadline here: change both if both should move. While the form is open the answers and **Share** are hidden on that card. The buttons are **Cancel** and **Save**, which reads **Saving…** meanwhile. The red box is headed **Not saved yet:**.

| What | Before anybody has answered | After somebody has answered |
|---|---|---|
| Question, deadline and clear time | Can change | Can change |
| Add an option, change its words, ask for a detail | Can change | Can change |
| Remove an option | Yes, while there are more than two | The cross is there only on an option nobody has picked, while there are more than two. A picked one shows its count in its place |
| Pick one or pick any | Can change | Stays |
| Anonymous or named | Can change | Stays |
| Who reads the answers or notes | Can change | Can go from everyone to whoever asked. Never the other way |

The form says so itself once there are answers: **Somebody has answered, so pick-one or pick-any and anonymous or named stay as they are, and an option somebody picked can be renamed but not removed.** For a poll in people's own words it says **Somebody has answered, so anonymous or named stays as it is, and answers written for whoever asked stay theirs.**

The rules that protect what people were promised are also held by the database: an anonymous poll cannot become a named one after an answer, and answers written for the asker alone cannot be opened up to everybody.

### Deleting a poll

**Delete** asks first: **Delete this poll?** The question is repeated, "and every answer given to it go for good." The buttons are **Cancel** and **Delete**. It cannot be undone.

### Empty, loading and failed

| When | What you see |
|---|---|
| The polls are being fetched | Grey bars |
| There are none, for somebody who may ask | **No polls yet — ask something.** |
| There are none, for anybody else | **Nobody has asked you anything yet.** |
| The polls could not be fetched | The reason, or **Something went wrong loading this.**, with **Try again** and a way to the **Dashboard** |

## How it works

### From asking to clearing

```mermaid
flowchart TD
  A["Somebody presses New poll"] --> B["They fill in the form and press Post poll"]
  B --> C{"Is anything missing?"}
  C -->|"Yes"| D["Not posted yet, with a list of what to put right"]
  D --> B
  C -->|"No"| E{"Does the database agree they may ask these people?"}
  E -->|"No"| F["Refused, and what was typed stays in the form"]
  E -->|"Yes"| G["The poll is saved"]
  G --> H["Everybody it is for is told, except whoever asked"]
  G --> I["It appears on their Polls page and their Dashboard"]
  I --> J["They answer, change or take back their answer"]
  J --> K["The deadline passes and answers are final"]
  K --> L["The clear time comes and the poll is deleted with its answers"]
```

### The life of one poll

```mermaid
stateDiagram-v2
  state "Open for answers" as Open
  state "Closed, still there to read" as Closed
  state "Gone" as Gone
  [*] --> Open: "Posted"
  Open --> Closed: "The deadline passes"
  Closed --> Open: "Somebody moves the deadline later"
  Open --> Gone: "Clear time, with no deadline set"
  Closed --> Gone: "Clear time"
  Open --> Gone: "Deleted by hand"
  Closed --> Gone: "Deleted by hand"
```

A poll with no deadline takes answers until it clears.

### Who sees which poll

The database decides this for each person and each poll. The page never receives the others.

| The poll was asked of | Who has it on their list |
|---|---|
| Everyone | Everybody with an account |
| A team | The team's members, its Head and its Assisting Heads |
| People | The people named |
| A service | Whoever the rota puts on that service, or only one team's people on it if a team was chosen |

On top of that, these people always see it:

- whoever asked it
- the Owner and every Admin, for every poll
- the Head and the Assisting Heads of the team it belongs to
- Overwatch, for every poll: the question, the options and how many picked each. On a poll asked of named people or of a service, what people wrote in their own words or as a note does not reach Overwatch unless it is one of them.

Being on the rota is looked at live. Somebody put on the service after the poll was asked sees it from then on, and is reminded of it on their Dashboard, though the notification has already gone out without them. Somebody taken off no longer has it.

**Who counts as a guest.** For a team's poll: somebody whose place on that team is a guest place and who does not lead it. For a service: somebody on the rota who is no more than a guest in every team they serve with there. For everyone: somebody who has a guest place somewhere, no full place on any team, and no other role in the church. A poll asked of named people takes no notice of this. Leaving every guest ticked means "every guest", so somebody who becomes one later is included. Choosing some of them by name keeps the poll to those.

### Who may answer

A poll can be answered by somebody who sees it as one of its people, its asker, its team's lead or an Admin, until the deadline. Overwatch reads every poll, and is there to answer only the ones asked of it. Everybody has at most one answer to a **Pick one** poll and one written answer to a poll in their own words.

```mermaid
flowchart TD
  A["A person taps an option"] --> B{"May they see this poll?"}
  B -->|"No"| X["Refused"]
  B -->|"Yes"| C{"Has the deadline passed?"}
  C -->|"Yes"| X
  C -->|"No"| D{"Was this option already theirs?"}
  D -->|"Yes"| E["The answer is taken back, and its note goes too"]
  D -->|"No"| F{"Pick one or pick any?"}
  F -->|"Pick one"| G["The new answer is saved and the old one removed"]
  F -->|"Pick any"| H["The new answer is added to the others"]
```

The page stops the buttons at the deadline by its own clock, and the database checks the deadline again when an answer arrives.

### Who reads what, and who sees names

Everybody who sees a poll sees the counts and their own answer. The rest depends on two choices made by whoever asked, and one setting of the church.

| | Anonymous poll | Named poll |
|---|---|---|
| Counts for each option | Everybody who sees the poll | Everybody who sees the poll |
| Who picked what | The Owner, and whoever the church's setting adds | Everybody who sees the poll |
| Whoever asked it | Does **not** see the names, unless the setting covers them | Sees the names |

Written answers and notes follow one more choice:

- **Everyone it is for**: everybody who has the poll on their list reads them.
- **Whoever asked**: the asker reads them. So does the Owner always, and Admins or the team's Heads if the setting **Who sees the names on an anonymous poll** covers them.

A name is shown beside a written answer or a note only to somebody who may see the names on that poll. Everybody else reads **Anonymous**. The names are kept back by the database: they are not sent to a phone or computer that may not show them.

### Which options are marked Top

The church's setting says how many, two to begin with. The most-picked options are moved to the top and marked. If two options are level at the last place, both are marked. An option nobody picked is never marked. When a poll has no more options than the setting's number, none is marked, because marking all of them would say nothing.

### Staying up to date

The page changes by itself when somebody else asks, answers, edits or deletes. There is no need to load it again. The clock and the time to clearing move every second. A poll whose clear time comes while the page is open disappears from it at that moment.

## What it tells people

| When | Who is told | How | What it says |
|---|---|---|---|
| A poll is posted | Everybody it is for who can open the page, except whoever posted it. Guests who were left out are not told | The [notifications bell](/screens/notifications-bell), and the phone if they allowed it | The question. On a phone the title is the church's name. Tapping it opens the poll |

- On a phone only the newest poll stays on the lock screen: a new one takes the place of the one before.
- This is not one of the notices a person can switch off for themselves. See [Phone notifications](/messages/phone-push).
- Admins and Overwatch are told only when the poll is for them, although they can see it either way. The same goes for a team's Head and Assisting Head when the poll is for their team's people at one service: they are told if the rota has them on it.
- No email is sent.
- Nothing is sent when somebody answers, when a poll is changed or deleted, or when it closes, and there is no reminder message before the deadline.

**On the [Dashboard](/screens/dashboard).** A poll you have not answered is listed among what is waiting on you, as **A poll for you** with the question, when it closes, such as **Closes in 3 hours**, or **Open until you answer** if it has no deadline, and a button **Answer**. It is marked in orange when it closes within a day. It goes when you answer, when the poll closes, or when it clears. The person who asked is not reminded of their own poll.

**In [Search](/screens/search).** Polls you can see are found by their question, the four newest that match. Choosing one opens the Polls page at the top, not at that poll.

## What is kept, and for how long

| Table | What it holds | How long it stays |
|---|---|---|
| `team_polls` | The question, who it is for, who asked and how it is answered | Until its clear time |
| `team_poll_options` | The options, and what detail each asks for | As long as the poll, unless removed in an edit |
| `team_poll_votes` | Who picked which option | As long as the poll, or until taken back |
| `team_poll_answers` | What each person wrote, one row for each person and poll | As long as the poll, or until taken back |
| `team_poll_option_notes` | The detail each person added to an option | As long as the answer it belongs to |

- An anonymous poll still records who answered. That is how one person can change their answer and how nobody counts twice. "Anonymous" is about who is shown the names.
- At its clear time a poll vanishes from every list at once. A job deletes the rows themselves at five past every hour, and the nightly clear-out at 03:00 does the same. See [Timed jobs](/database/timed-jobs).
- A poll goes sooner when the service it was about is deleted, when its team is deleted, or when the account of whoever asked it is deleted. A person's answers go with their account.
- A deleted poll does not go to [Recently deleted](/data/recently-deleted). There is no way to bring it back.
- The page has no export. A person's copy of their own data has the polls they asked and their own answers. See [Privacy](/data/privacy).
- The notification in the bell can outlive its poll. Tapping it then shows the message that the poll is not on your list.

The page also reads names from `profiles`, teams and places on them from `departments` and `department_members`, the services from `services` and who is on one from `rota_assignments`. Posting a poll writes one line for each person told in `notifications`.

The tables are described in [Talk](/database/talk).

## Settings that change this page

In Settings › [Page by Page](/settings/page-by-page), under Polls:

| Setting | Choices | Out of the box | What it does |
|---|---|---|---|
| **A poll clears** | 1 to 365 days | 7 days | How long after its deadline, or after posting, a new poll is deleted if the asker does not choose. Polls already posted keep their time |
| **Who sees the names on an anonymous poll** | **Only the Owner**, **The Owner and Admins**, or **The Owner, Admins and the team's Heads** | Only the Owner | Also decides who, beside the asker, reads answers and notes meant for the asker |
| **Most-picked options shown at the top** | **Off**, or the top 1 to 5 | The top 2 | How many options are marked **Top** |
| **Who sees the top options** | **Whoever asked, and Admins**, **Whoever asked, Admins and the team's Heads**, or **Everybody the poll is for** | Whoever asked, and Admins | Hidden when the setting above is off |
| **Who may edit or delete a poll** | **Whoever asked, and Admins**, or **Whoever asked, Admins and the team's Heads** | Whoever asked, Admins and the team's Heads | Whether a team's Head and Assisting Head manage polls of their team that somebody else asked |

In other places:

| Setting | Where | What it does |
|---|---|---|
| **Open Polls** and **Ask polls** | [Access & Privileges](/settings/access-and-privileges) | Who opens the page, and who may ask |
| **Overwatch may ask polls**, and the page's own switch | [Overwatch](/settings/overwatch) | What Overwatch can do here |
| The page's name and place | [Menu](/settings/menu) | What the page is called and where it stands in the menu |
| **Services are kept for** | [Page by Page](/settings/page-by-page) | 14 days after the service, out of the box. A poll about a service is deleted with the service at the latest |

## When something goes wrong

| What happens | What you see |
|---|---|
| The poll could not be posted | **Could not create that poll.** or the reason, beside the button. What was typed stays |
| A change could not be saved | **Could not save that poll.** or the reason, beside the button |
| An option could not be picked or taken back | **Could not record that answer.** or the reason, at the top of the page |
| A written answer could not be saved | **Could not save your answer.** or the reason, under the box |
| A note could not be saved | **Could not save your note.** or the reason, under the box |
| A poll could not be deleted | **Could not delete that poll.** or the reason, at the top of the page |
| An option is tapped, and the answer arrives after the deadline | **You don't have permission to do that.** |
| A written answer or a note arrives after the deadline | **The deadline has passed; answers are final.** |
| The poll is no longer yours to answer | **This poll is not one of yours.** |
| The option no longer asks for a detail | **This option does not ask for a note.** |
| A note for an option that is not picked | **Pick the option first, then add your note.** |
| Somebody answered while a poll was being edited, and the edit would change what they were promised | **Whether a poll is anonymous cannot change once somebody has answered it.** or **Somebody has answered for the asker alone, so the answers cannot be opened up to everybody.** |
| The database says no for any other reason of rights | **You don't have permission to do that.** |
| The server did not answer | **Could not reach the server. Check your connection and try again.** |

An Admin is also shown the database's own message, to help find the cause.

**With no signal** there are two different behaviours, on purpose:

- Posting a poll and saving a change to one are **refused at once**, with what was typed still in the form. A question that goes out to people hours later would be wrong.
- An answer, a note or a deletion **waits** in the open app and is sent when the signal is back. A message says **No signal. This is waiting, and saves when the signal is back. Keep the app open.** Later it says **The signal is back, and what was waiting is saved.**, or that a change did not save. An answer that waited past the deadline is refused.

## Where it lives in the code

- `frontend/src/pages/PollsPage.tsx`
- `frontend/src/components/PollGuestPicker.tsx`
- `frontend/src/components/PollOptionNote.tsx`
- `frontend/src/components/PollWrittenAnswers.tsx`
- `frontend/src/components/ServiceCountdown.tsx`
- `frontend/src/components/Lifespan.tsx`
- `frontend/src/components/ListSearch.tsx`
- `frontend/src/components/DateTimeFields.tsx`
- `frontend/src/components/ConfirmAction.tsx`
- `frontend/src/components/PutRight.tsx`
- `frontend/src/components/ReminderBanner.tsx`
- `frontend/src/lib/polls.ts`
- `frontend/src/lib/pollAudience.ts`
- `frontend/src/lib/pollGuests.ts`
- `frontend/src/lib/pollWritten.ts`
- `frontend/src/components/ShareLink.tsx`
- `frontend/src/lib/shareLink.ts`
- `frontend/src/lib/expiry.ts`
- `frontend/src/lib/lifespan.ts`
- `frontend/src/lib/reminders.ts`
- `frontend/src/lib/heldSaves.ts`
- `frontend/src/lib/notificationLink.ts`
- `frontend/src/lib/settingsCatalog.ts`
- `frontend/src/lib/liveTables.ts`
- `frontend/src/pages/PollsPage.test.tsx`
- `frontend/src/pages/PollsWritten.test.tsx`
- `frontend/src/lib/polls.test.ts`
- `frontend/src/lib/pollGuests.test.ts`
- `frontend/src/lib/pollWritten.test.ts`
- `supabase/functions/push-notify/index.ts`
- `supabase/migrations/0053_team_polls.sql`
- `supabase/migrations/0114_a_poll_for_whoever_it_is_for.sql`
- `supabase/migrations/0128_everything_has_a_clock.sql`
- `supabase/migrations/0172_a_poll_can_keep_its_voters_to_itself.sql`
- `supabase/migrations/0177_a_poll_is_its_askers_and_guests_are_asked_by_name.sql`
- `supabase/migrations/0179_a_teams_head_manages_its_polls.sql`
- `supabase/migrations/0181_the_church_sets_how_polls_are_run.sql`
- `supabase/migrations/0187_overwatch_sees_everything_and_changes_almost_nothing.sql`
- `supabase/migrations/0407_a_poll_answered_in_your_own_words.sql`
- `supabase/migrations/0408_private_answers_stay_private.sql`
- `supabase/migrations/0409_an_option_can_ask_for_a_detail.sql`
