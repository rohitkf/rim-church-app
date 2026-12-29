---
title: Notifications
description: Every notification the app can send, with its words, what sets it off, who gets it, where a tap goes and whether a person can switch it off.
sidebar:
  order: 2
---

A notification is one line written for one person: something happened that they should know about. It always goes to the [bell](/screens/notifications-bell) inside the app. If that person has turned on [phone push](/messages/phone-push), it goes to their phone as well.

This page lists every kind there is, grouped by subject. Emails are separate and are listed in [Emails](/messages/emails).

## How a notification is made

```mermaid
flowchart TD
  A["Somebody does something, or a timed job runs"] --> B["The database works out who should know"]
  B --> C["One line is saved for each person"]
  C --> D["It shows in that person's bell at once"]
  C --> E{"Is it a kind they switched off for their phone?"}
  E -->|"Yes"| F["It stays in the bell only"]
  E -->|"No"| G{"Is a phone or computer registered?"}
  G -->|"No"| F
  G -->|"Yes"| H["It is pushed to each of their devices"]
  D --> I["Opening it marks it read and goes to its page"]
  H --> I
```

Notifications are made by the database, not by the page somebody is on. So they are sent whichever device the change was made from, and even if the person who made it closes the app straight after.

Three rules hold almost everywhere:

- **You are not told about what you did yourself.** The person who did the thing is left out of the list.
- **You are only told about pages you can open.** For example, the answers-closed notice goes only to Heads who can open Availability.
- **The same thing is not said twice in a short time.** Each kind has its own rule. They are in [Repeats](#repeats) below.

## What a person can switch off

Only two kinds can be switched off, in [Settings › Notifications](/settings/notifications):

| Switch | Kind | Out of the box |
|---|---|---|
| **Message board posts** | `message` | On |
| **Team chat** | `team_chat` | On |

- A switch stops the phone. **The bell keeps everything**, whatever is chosen.
- The choice belongs to the account, so it is the same on every device the person uses.
- An @mention and a team alert always come through, even when the chat or the board they came from is switched off.
- Every other kind has no switch. To stop all of them on a device, press **Turn off** in Settings › Notifications there.

## How to read the tables

- **Key** is the name the database and the code use for the kind.
- **Words** are what the person reads. Words in brackets are filled in. When a kind has no words of its own for that moment, the fixed sentence in quotes is shown.
- **Opens** is where a tap goes, from the bell and from the phone. Where the two differ, both are given.
- **Can be switched off** is about the phone. The bell always shows it.
- "The Heads" means the team's Team Head and its Assisting Heads.
- A right such as `reg.edit` can be given or taken away in [Settings › Access & Privileges](/settings/access-and-privileges). Who holds it out of the box is given beside it. The Owner may always do everything.

## Talk

| Key | Words | What sets it off | Who gets it | Opens | Can be switched off |
|---|---|---|---|---|---|
| `message` | "(Name): (what they wrote)", 160 letters in all. Otherwise "New message board post" | A new post on the [Message Board](/screens/messages) | Everybody who can open the board, except the author and anybody mentioned in the post | Messages | **Yes** |
| `team_chat` | "(Name) in (Team): (what they wrote)", 160 letters in all. Otherwise "New message in your team chat" | A new message in a [team chat](/screens/team-chat) that is not an alert | The team's members and Heads who may chat there, except the author and anybody mentioned | That team's room | **Yes** |
| `mention` | The first 140 letters of the post. Otherwise "Someone mentioned you" | Somebody is named with @ in a post on the board | The person named, if they can open the board. It goes when the post does | Messages | No |
| `team_mention` | The message itself. Otherwise "Someone mentioned you in your team chat" | Somebody is named with @ in a team chat | The person named, if they are a member or a Head of that team, or an Admin. It goes when the message is deleted | That team's room | No |
| `team_alert` | The alert's own words, up to 500 letters. Otherwise "A message from your team" | An alert is sent from a team chat (`msg.alert_team`: an Admin for any team, a Team Head or Assisting Head for their own) | Everybody on the team's member list, and its Heads and Assisting Heads. Or, when it is for one service, those on the team's rota for that service and its members who answered yes or maybe. Not the sender | That team's room. It also fills the page, see [Alerts that stop the page](#alerts-that-stop-the-page) | No |
| `announcement` | The words written, up to 500 letters. Otherwise "A message from the church" | Something is sent from [Settings › Send an Alert](/settings/send-an-alert) (`msg.alert`: Admin) | Everybody, chosen teams with their Heads, or chosen people. Not the sender | Dashboard. It also fills the page | No |
| `team_poll` | The question. Otherwise "There is a poll for you" | A [poll](/screens/polls) is asked | Whoever the poll is for: everybody, a team with its Heads, named people, or those on one service's rota. A team's guests are left out unless the poll is set to include them. Only people who can open Polls. Not the person asking | The poll | No |
| `church_update` | The update's title. Otherwise "News from the church" | A [Church Update](/screens/church-updates) is posted (`msg.updates`: Admin) | Everybody who can open Church Updates, except whoever posted it | The update | No |
| `service_issue` | The issue's title. Otherwise "An issue has been raised for your team" | An [issue](/screens/issues) is raised | The members and Heads of the team it is for, except whoever raised it | The issue | No |

## Teams and families

| Key | Words | What sets it off | Who gets it | Opens | Can be switched off |
|---|---|---|---|---|---|
| `team_join_requested` | "Someone has asked to join your team" | Somebody asks to join a [team](/screens/teams) | The team's Heads and every Admin, except whoever asked | Teams | No |
| `team_join_approved` | "You have been added to a team" | The request is accepted (`team.join`: an Admin for any team, Heads for their own) | Whoever asked | The team's own page | No |
| `team_join_declined` | "Your request to join a team was declined" | The request is declined | Whoever asked | Teams | No |
| `family_link_request` | "Somebody has added you as their (spouse, child or parent). Open the app to see who and say if that is right." Otherwise "Somebody has added you to their family" | Somebody adds an account to their own [family](/screens/families) | The person added | Dashboard, where they can confirm it | No |
| `family_link_answered` | "The person you added as your (spouse, child or parent) confirmed it. You are linked.", or that they "did not confirm it". Otherwise "Your family request was answered" | The request is answered | Whoever asked | Settings › Your profile | No |
| `family_link_answered` | "Your family in the app has changed. Open your profile to see." | Somebody in a family unlinks somebody who has an account | The adults of the household who have accounts and whoever was unlinked, but not whoever did it | Settings › Your profile | No |
| `family_link_answered` | "A church Admin has updated your family in the app. Open your profile to see." | Somebody who looks after families (`people.family`: Admin and Pastor) changes a household | The adults of the household who have accounts, the person whose family it is, and anybody linked or moved in with them. Not whoever changed it | Settings › Your profile | No |
| `celebration_wish` | "(Name) wished you a happy birthday 🎂", "(Name) wished you a happy anniversary ❣️", or "(Name) wished you both a happy anniversary ❣️". Otherwise "Somebody wished you a happy day" | Somebody presses the wish on the [Dashboard](/screens/dashboard) on the day | The person, or both of a couple. One from each person who wishes | Dashboard | No |
| `ownership_offered` | "You have been offered ownership of the app" | The Owner offers ownership of the app to somebody in [Volunteers](/screens/volunteers) | The person it is offered to | Volunteers, where it is answered | No |
| `ownership_accepted` | "Your offer of ownership was accepted" | They accept | Whoever offered it | Volunteers | No |
| `ownership_declined` | "Your offer of ownership was declined" | They decline | Whoever offered it | Volunteers | No |

## Availability

| Key | Words | What sets it off | Who gets it | Opens | Can be switched off |
|---|---|---|---|---|---|
| `availability_reminder` | "Can you serve at the (service) on (Sunday 4 January)? (Team and Team) are waiting on your answers. Answers close (Saturday at 23:59)." Otherwise "Can you serve? Your team is waiting on you" | By itself, a set time before answers close (24 hours out of the box). Or by hand, when somebody presses **Remind the 4 still to answer** for one team or **Remind everyone still to answer** (`avail.nudge`: an Admin for all, Heads for their own team) | Core members of the serving teams who have not answered for that service. The automatic one goes only to those who can open Availability | [Availability](/screens/availability) | No |
| `availability_closed` | "Answers have closed for the (service) on (day).", then for each team how many said yes and no, how many said maybe if anybody did, how many did not answer, and up to five of their names with "and 3 more" after them. Or that everybody answered. Otherwise "Answers have closed for a service" | Answers close for a service that is still to come. Not sent if more than 24 hours have passed since they closed | The Heads, one message covering all their teams, if they can open Availability | Availability | No |
| `availability_change_request` | "(Name) asks to be marked (answer) for (Team) at (service) on (day)", and that answers had already closed. Otherwise "Somebody is asking to change their answer" | Somebody asks to change their answer after the deadline | The team's Heads | Availability | No |
| `availability_change_decision` | "Your answer for (Team) at (service) is now (answer)", or "Your request to change your answer for (Team) at (service) was not approved", with the reason if one was given. Otherwise "Your request to change your answer was answered" | A Head answers that request | Whoever asked | Availability | No |

- The reminder keeps itself true. When somebody on three teams answers for one, the unread line is rewritten to name the two still waiting. When they have answered for all, it goes.
- The automatic reminder and the answers-closed notice are held back at night. See [Times of day](#times-of-day).

## Rota and call times

| Key | Words | What sets it off | Who gets it | Opens | Can be switched off |
|---|---|---|---|---|---|
| `rota_dropout` | "(Name) can no longer serve at (service) on (day)", and that their role is unassigned again. Otherwise "Somebody has dropped off your rota" | Somebody on the rota changes their answer to No | The team's Heads | [Team Rota](/screens/team-rota) | No |
| `rota_release_request` | "A team has asked to borrow one of your volunteers" | A team asks for somebody another team has on its rota | The Heads of the team that has the person, except whoever asked | Team Rota | No |
| `rota_release_approved` | "Your rota release request was approved" | The request is approved | Whoever asked | Team Rota | No |
| `rota_release_denied` | "Your rota release request was denied" | The request is denied | Whoever asked | Team Rota | No |
| `call_time`, a change | "(Team)'s call time for (Sunday 4 January) is now (08:30).", or "is back to the usual (07:00)." | A call time is set, changed or put back, for today or later | Everybody on the team and its Heads, except whoever did it | Team Rota | No |
| `call_time`, by hand | "Reminder: (Team) is called at (08:30) on (Sunday 4 January)." For every team at once: "Call times for (Sunday 4 January): (Team) 07:00, (Team) 08:30." | **Remind everyone** for one team, or **Remind every team of its call time** (`svc.call_times`: an Admin for all, Heads for their own team) | The same people | Team Rota | No |
| `call_time`, every week | "Call times for (Sunday 4 January): (Team) 07:00, (Team) 08:30." | A timed job, Saturday at 20:00 out of the box | Everybody on a serving team and its Heads. One message for each service day in the next seven days, naming each of their teams | Team Rota | No |

When a `call_time` has no words of its own, it says "When your team is due in".

Being put on a role, or taken off one, sends nothing by itself. The person sees it on the Dashboard and in Team Rota.

## On the day of a service

| Key | Words | What sets it off | Who gets it | Opens | Can be switched off |
|---|---|---|---|---|---|
| `session_assigned` | "You are (leading, translating or standing in for) (session) at (service) on (day), (time)." Otherwise "You are on a session of a service" | Somebody is put on a session of the [running order](/screens/running-order), and it is not skipped, finished or past | The person put on it, unless they did it themselves | Dashboard | No |
| `session_description` | "(First name) (wrote or changed) what to do in (session) ((service, day and time)). It is on your Dashboard." Otherwise "There is a description for you about your session" | What to do in a session is written or changed for one person, or in a [service template](/screens/service-templates) | That person. From a template, the people on sessions of that name, told once about their soonest. Not translators, and not somebody who has words written for them alone | Dashboard | No |
| `clock_in_reminder` | "Clock in when you arrive", and "you are called for (08:30)." | A timed job, when [clocking in](/screens/clock-in) opens for that person: 5 minutes before their call time out of the box | Everybody on today's rota who is not clocked in. If the setting is on, those who only answered yes as well | Dashboard, where the button is | No |
| `on_my_way_ask` | "You were called for (08:30) and have not clocked in. Tell your team when you will be there." Otherwise "Tell your team when you will be there" | A timed job, at the call time and for 20 minutes after | Somebody on today's rota who has not clocked in, has not asked to be, and has said nothing | Dashboard | No |
| `on_my_way_change` | "(Name) cannot make it today ((Teams)).", or "(Name) is coming after all, about (09:10) ((Teams))." Otherwise "Somebody on your team has said whether they are coming" | Somebody says they cannot make it, or changes their mind | The Heads of the teams they are down for today. If they are down for none, the Heads of every team they are on | Dashboard | No |
| `clock_in_request` | "(Name) asks to be clocked in at (08:40) (the time they say they arrived)", and how far from church their phone was, or that it gave no location. Otherwise "Somebody is asking to be clocked in" | Somebody asks a person to clock them in | Whoever holds `clockin.approve` (out of the box, Admin), except the person asking | Dashboard | No |
| `clock_in_decided` | "You are clocked in at (08:40)", and who approved it. Or "Your request to be clocked in was declined by (Name)", with why. Otherwise "Your request to be clocked in was answered" | That request is answered | Whoever asked | Dashboard | No |
| `checklist_reminder` | "Your service checklist still has something on it" | **Remind whoever hasn't finished** is pressed on [Checklists](/screens/checklists) (`day.nudge`: an Admin for all, Heads for their own team). The button appears at the team's call time on the day, for the Owner too, and works until the service has finished | Everybody on the rota with a needed job still to tick | Checklists | No |

- The two timed messages, `clock_in_reminder` and `on_my_way_ask`, are sent only once the church's place has been saved on the [Clock In page](/screens/clock-in#where-the-church-is).
- A `clock_in_request` is marked read for everybody who got it once one of them answers, the person withdraws it, or they are clocked in another way.

## Stage Layout

| Key | Words | What sets it off | Who gets it | Opens | Can be switched off |
|---|---|---|---|---|---|
| `stage_template_request` | "Somebody wants to keep a stage layout as a template" | Somebody asks for a [stage layout](/screens/stage-layout) to become a template | The Owner, every Admin and whoever else holds `settings.stage`, except whoever asked | Settings › Stage Layout | No |
| `stage_template_decided` | "Your stage template request was answered" | It is answered | Whoever asked | Stage Layout | No |
| `stage_move_request` | "Somebody wants to move a locked block on a stage layout" | Somebody asks to move a locked block | The Owner and every Admin, except whoever asked | Stage Layout | No |
| `stage_move_decided` | "Your request to move a block was answered" | It is answered | Whoever asked | Stage Layout | No |

## Money

### Expense claims

All of these have one key, `expense_claim`, and none can be switched off. A tap opens that claim on [Expense Claims](/screens/expense-claims). In the words, "14" and "£20" are examples. If the words are missing, it says "An expense claim".

Out of the box, `claims.decide` (the final approvers) belongs to Admin and Pastor, and `claims.handle` (the accounts) to Admin.

| What sets it off | Who gets it | Words |
|---|---|---|
| A claim is sent | Its first approvers. With none, everybody who holds `claims.handle` or `claims.decide` | "New expense claim 14: £20 from (Name)", who it is for if it is for somebody else, whether the church card paid or it is self sponsored, "for you to approve first" when it is, and what it was for |
| The same | The person owed, if they have an account and somebody else raised it | "(Name) claimed £20 back for you", and what for |
| The same | The raiser, only if they listed an address for claim emails | "Your expense claim 14 (£20) has been sent. You will be told at each step." |
| The raiser changes it | Whoever is reviewing it | "Claim 14 (£20) from (Name) was updated", and what changed. Not in the first 10 minutes after it was sent, and then at most every 10 minutes for one claim |
| It is changed after an approval | Whoever is reviewing it | That it needs approving again once the question is answered |
| The first approval is given | The raiser | "Claim 14 (£20) was approved by (Name). It is now with the final approvers." |
| The same | Holders of `claims.decide` | That it needs their final approval |
| One category's approver approves it | The raiser, and whoever is next | Which category, by whom, and who it is with now. When it was the last category, holders of `claims.decide` are told that it needs their final approval |
| A question is asked | The raiser | "(Name) has a question about claim 14", and the question |
| The question is answered | Whoever asked it | Who answered, and the answer |
| The final approval is given | The raiser | That it was approved, and by whom |
| The same | The person owed | "The claim for your £20 was approved." |
| The same | Holders of `claims.handle` | That it "is approved and ready to pay", or that there is nothing to pay back |
| It is turned down | The raiser, with the reason, and the person owed, without it | That it "was not approved" |
| It is paid | The person owed | That £20 "has been paid to the account ending" and its last four digits |
| The same | The raiser, when somebody else was owed | That it has been paid |
| The same | Holders of `claims.decide` | Who paid it, and that it "is ready to close" |
| Proof of payment is added | The raiser | That proof was added |
| A church card or self sponsored claim is closed | The raiser | That it is closed, and why nothing is paid back. Closing any other claim tells nobody |
| A first approver is said to be away | Holders of `claims.decide` | Who says so, and that somebody must choose who approves it first |
| A stand-in is chosen | The stand-in, and the raiser | Who will give the first approval |
| The final approvers decide that no stand-in is needed | The raiser | "Your claim 14 stays with (Names) for its approval." |
| The category of an item is changed | The new category's approvers | That the claim was changed and is now for them to approve |
| A guest who is owed the money confirms their details, or says something is wrong | The raiser and whoever is reviewing it | What they said |
| The raiser withdraws it | Whoever is reviewing it | Who withdrew it |
| Somebody else deletes it | The raiser | Who removed it |
| It is put back | The raiser, or the reviewers when the raiser did it | Who put it back |
| Somebody asks for a copy by email | That person only | "A copy of expense claim 14 (£20), as you asked." |
| Somebody tests their claim emails | That person only | "A test of expense claim emails. If this reached your inbox, claims will too." |

A new claim is announced when the raiser finishes with its form. If they leave without finishing, a job announces it after about 5 minutes. Many of these are also sent by email: see [Emails](/messages/emails).

### Purchase requests

All of these have one key, `purchase_request`, and none can be switched off. A tap opens that request on [Purchase Requests](/screens/purchase-requests). "7" is an example. If the words are missing, it says "A purchase request".

| What sets it off | Who gets it | Words |
|---|---|---|
| A request is sent | Whoever checks the price: the team's Heads who hold `inv.purchase_decide`. With none, the Secondary Approvers (`buy.approve`). With none of those, the Owner | "(Name) sent purchase request 7 for (item). Check its price and link." |
| The same | The person named as responsible | "(Name) named you as responsible for (item), on purchase request 7." |
| The price is checked | The Secondary Approvers | That it "needs your approval" |
| The same | Whoever asked for it or sent it | "was approved by (Name). It is now with the Secondary Approvers." |
| It is approved | The Purchasing Team (`buy.purchase`). With none, the Owner | "Purchase request 7 is approved and ready to buy", with the item, how many and the price |
| The same | Whoever asked for it, sent it or checked it | That it was approved, and by whom |
| It is bought | The team's Heads, everybody who took a step, whoever asked, the person responsible, the Secondary Approvers, the Church Office (`buy.office`), the Purchasing Team and every Pastor | "(Name) bought (item)", with what was paid and the request's number |
| A question is asked | Whoever it was put to. With nobody chosen, whoever asked for it, whoever sent it and the person responsible | "(Name) has a question about purchase request 7", the item, and the first 120 letters of the question |
| It is answered | Whoever asked it | The start of the answer |
| A message is written | Whoever was chosen. With nobody chosen, whoever the request is with | The start of the message |
| It is sent back a step | Whoever has it now, and those who have had it | That it must be checked or approved again, and why |
| It is sent back to whoever asked | Whoever asked for it, sent it, checked it or approved it | Who sent it back, and why |

### The church card

All of these have one key, `church_card`, and none can be switched off. A tap opens the [Church Card Tracker](/screens/church-card). "4821" is an example. If the words are missing, it says "About the church card". "The keepers" are the Owner and whoever holds `card.manage`. Whoever pressed the button is never told.

| What sets it off | Who gets it | Words |
|---|---|---|
| Somebody gives the card, by code or by name | Whoever it is being given to | That they are being given it, what for, and to say yes once they have it |
| It was given by name, and they say yes | Whoever gave it | "(Name) has the church card ending 4821 now." |
| They say no | Whoever gave it | That they do not have it, and "It is still in your name." |
| Somebody says they have the card | Whoever it is in the name of | "(Name) says they have the church card ending 4821 now, for: Sunday lunch. Is that right?" |
| The holder agrees | Whoever said so | That it is in their name now |
| The holder says no | Whoever said so, and the keepers | That both say they have it |
| Somebody says they have it, and the holder is no longer on the card list | The keepers | That it moved without the holder being asked, and what for |
| It goes into the safe, or comes out | The keepers | Who, which, and what for when it comes out |
| It is lost, or found | The keepers and the holder | "(Name) says the church card ending 4821 is lost. Call the bank now: the app cannot stop the card." |
| A card is added in somebody's name | That person | That it is in their name on the tracker |
| The tracker is put right | Who had it, and who has it | Who put it right, and where the card is |

## Pastoral care

| Key | Words | What sets it off | Who gets it | Opens | Can be switched off |
|---|---|---|---|---|---|
| `call_request`, new | "(Name) asks for a call" with how soon ("as soon as possible", "today" or "this week"), the category, and what it is about. Otherwise "Somebody asked the Pastor to call them" | Somebody asks for a call on [Call Requests](/screens/call-requests) | Holders of `calls.take` and `calls.oversee` (out of the box, Admin and Pastor). The Owner only when nobody else holds the right | Call Requests | No |
| `call_request`, answered | "(Name) will call you back about your request.", or "(Name) tried to call you on (number) and could not get through. They will try again." | Somebody takes the request, or tries the call | Whoever asked | Call Requests | No |
| `call_request`, handed over | "(Name) asks you to call (Name)", how soon and what about. To whoever had it, "(Name) will call (Name) instead: no need for you to." To whoever asked, "(Name) will call you back about your request." | Somebody who holds `calls.oversee` hands it to somebody | Whoever has it now, whoever had it, and whoever asked | Call Requests | No |
| `call_request`, taken back | "(Name) took (Name)’s call request back: no need to call." | It is taken back and given to nobody | Only whoever was to call | Call Requests | No |
| `call_request`, reminder | "(Name) reminds you to call (Name) and report back", and what it is about | Somebody who holds `calls.oversee` reminds them. At least one hour apart | Whoever said they would call | Call Requests | No |
| `call_request`, report | That a report is in, that more is needed, or that it has been read and the request is closed | A report is written, sent back or read | Holders of `calls.oversee` and whoever handed the call over, then whoever wrote the report. When the caller holds `calls.oversee` themselves, the request is closed at once and nobody is told | Call Requests | No |
| `call_request`, ended | That it was closed without a call, withdrawn, deleted or put back | One of those | Whoever asked when it is closed for them. Otherwise whoever was to call, or everybody who takes calls | Call Requests | No |
| `diary_booking` | "(Name) asked to meet you", with the day, the time and what about | Somebody asks for a time in the [Pastor's Diary](/screens/pastors-diary) | Whose diary it is | Pastor's Diary | No |
| `diary_booking` | "(Name) will meet you", with the day, the time and whether it is in person, by phone or by video call. Or that they cannot, or that the time went to somebody else | The request is answered | Whoever asked | Pastor's Diary | No |
| `diary_booking` | "(Name) moved your meeting to (day and time)" or "(Name) cancelled your meeting" | Whoever keeps the diary moves or removes the meeting | Whoever asked | Pastor's Diary | No |
| `diary_booking` | "(Name) cancelled the meeting", or "(Name) no longer needs to meet" when it was not answered yet | Whoever asked cancels. They cannot move it | Whose diary it is | Pastor's Diary | No |
| `guest_pastor` | "(Title and name) has filled in the guest form", "has changed their guest form", or "registered as a guest pastor through the open link. Approve them, or remove the entry." The first two add what they are coming for, when it is known. Otherwise "A guest pastor has sent their form" | A guest pastor sends or changes the [guest form](/screens/guest-form) | Holders of `guests.pastors` (out of the box, Admin and Pastor) | From the bell, that [pastor's page](/screens/guest-pastor). From the phone, [Guest Pastors](/screens/guest-pastors) | No |
| `prayer_private` | "A private prayer request from (Name)". Otherwise "A private prayer request has come in" | A private [prayer request](/screens/prayer-requests) is sent | Holders of `prayer.pastoral` (out of the box, Admin and Pastor), except the person it is for | Prayer Requests, **Pastors** | No |
| `prayer_assigned` | "(Name) asked you to pray", and the first 80 letters of the request. Otherwise "You have been asked to pray for somebody" | Somebody is asked to pray for a request (`prayer.assign`) | Each person newly asked | Prayer Requests, **Asked of me** | No |
| `prayer_listed` | "Added to (list)", and the first 80 letters. Otherwise "A request was added to a prayer list you are on" | A request is added to a prayer list | Everybody on the list, except whoever added it and whoever wrote it | Prayer Requests, **Lists** | No |
| `prayer_update` | "An update on (the request)", and the start of the update. Otherwise "An update on a request you are praying for" | An update is written | Whoever answered that they are praying or fasting, and may still read the request | Prayer Requests | No |
| `prayer_answered` | "A prayer answered", "praise God!" and the first 80 letters. Otherwise "A prayer you were praying for has been answered" | The request is marked answered | The same people, once each | Prayer Requests, **Testimonies** | No |

When a `diary_booking` has no words of its own, it says "About a meeting in the Pastor’s diary".

## Registrations

Both go to whoever holds `reg.edit` or `reg.manage`. Out of the box that is Admin.

| Key | Words | What sets it off | Who gets it | Opens | Can be switched off |
|---|---|---|---|---|---|
| `registration_sold_out` | The ticket type's name, then "has sold out for (event) on (day)." The day is there only when people choose one. Otherwise "A ticket type has sold out" | The last ticket of a type goes, for an [event](/screens/registration-event) | Holders of either right | From the bell, the event. From the phone, [Registrations](/screens/registrations) | No |
| `registration_message` | "(Name) asked for help with (event)." Otherwise "Somebody asked for help with an event" | Somebody writes from the event's public page | Holders of either right | From the bell, the event's messages. From the phone, Registrations | No |

A new registration by itself tells nobody.

## The app itself

| Key | Words | What sets it off | Who gets it | Opens | Can be switched off |
|---|---|---|---|---|---|
| `feedback_received` | The kind, then the first line, up to 140 letters. Otherwise "New feedback about the app" | [Feedback](/screens/feedback) is sent | The Owner and holders of `feedback.manage` (out of the box, Admin), except the sender | That feedback | No |
| `feedback_answered` | "Your feedback is being looked into.", "Your feedback has been dealt with.", "Your feedback has been answered." or "Your feedback has a reply." Otherwise "Your feedback has an answer" | It is marked or replied to | Whoever sent it | That feedback | No |
| `church_feedback_received` | The first line, up to 140 letters, and never who it is from. Otherwise "New church feedback" | [Church Feedback](/screens/church-feedback) is sent | The Owner and holders of `voice.manage` (out of the box, Admin), except the sender | That feedback | No |
| `church_feedback_answered` | "Your church feedback has a reply.", "Your church feedback is being looked into.", "Your church feedback has been dealt with." or "Your church feedback has been updated." Otherwise "Your church feedback has an answer" | It is marked or replied to | Whoever sent it, named or anonymous | That feedback | No |
| `tour_pushed` | "A tour of the app is waiting for you. It opens the next time you open the app." | The tour is sent from [Settings › Onboarding](/settings/onboarding) (`people.onboard`: Admin) | Everybody, or the people chosen | Dashboard, where the [tour](/screens/tour-and-news) starts | No |
| `setup_prompt` | "A few things are still to do to finish setting up the app. Open it to see them." Otherwise "A few things are left to set up in the app" | People are asked from Settings › Onboarding | Those asked who still have something left to do | Dashboard, with the card **A few things are left to set up** | No |
| `location_prompt` | "Please allow location for the app on this phone, so you can clock in on Sunday. Tap to see how." Otherwise "Please allow location for the app" | People are asked to allow location, from Settings › Onboarding or Settings › Clock In | Those chosen, or everybody whose phone does not allow it yet | The page that shows how | No |
| `health_note` | "App health:", what failed and how many times, and "Settings › App Health has the details." Otherwise "Something in the app has failed" | A daily check at 07:05 [UTC](/start/words#keeping-and-clearing), only when there is something new | Holders of `settings.health` (out of the box, Admin) | [Settings › App Health](/settings/app-health) | No |
| `health_note` | "File storage is (85)% full (870 MB of 1 GB). Settings › App Health shows what is using it; uploads stop working once it is full." | A daily check at 07:35 UTC, when storage is 80% full or more. At most once a week | The same people | Settings › App Health | No |

- `setup_prompt` is marked read when the person closes the card, and `location_prompt` when their phone allows location.
- Nothing is pushed to the phones of a blocked account.

## Alerts that stop the page

Two kinds do more than ring the bell: `team_alert` and `announcement`. When somebody has an unread one and opens the app, or has it open already, it covers the page.

- It says **From your team** or **From the church**, and the words.
- It says how long ago it was sent.
- The only way on is **Okay**, which marks it read. It says **One moment…** while it saves.
- With several waiting, the oldest comes first, and a line says how many come after it, such as "2 more alerts after this".
- The app looks again every 60 seconds, so one that was missed when the connection dropped still appears.

## Repeats

| Kind | The rule |
|---|---|
| `message` | One line for each person, read or not. A newer post replaces the one before |
| `team_chat` | One unread line for each team's room. A newer message replaces the one before |
| `mention`, `team_mention`, `team_alert`, `announcement`, `team_poll`, `church_update`, `service_issue`, `checklist_reminder`, `feedback_received`, `church_feedback_received`, the family ones, `tour_pushed` | Not sent again to somebody who still has the same one unread from the last 6 hours |
| `feedback_answered`, `church_feedback_answered` | Replaces an unread older one about the same piece of feedback |
| `availability_reminder`, automatic | Not if there is an unread one for that service, or one in the last 6 days |
| `availability_reminder`, by hand | Not if there is an unread one for that service, or one in the last 6 hours |
| `availability_closed` | Once for a service. Again only if the deadline is moved forward and passes again |
| `call_time`, a change | Replaces an unread older one about the same team and day |
| `call_time`, by hand | Not twice within 10 minutes |
| `clock_in_reminder`, `on_my_way_ask` | Once a day |
| `on_my_way_change` | At most three times a day about the same person |
| `session_assigned`, `session_description` | Not again about the same session within 30 minutes. An unread one is removed if the person is taken off, or the words are taken out |
| `stage_template_request`, `stage_move_request` | Asking again replaces the first request, without a second message |
| `expense_claim`, an update | Not in the first 10 minutes after the claim was sent, and then at most every 10 minutes for one claim |
| `expense_claim`, a copy or a test by email | At least 2 minutes apart |
| `registration_sold_out` | Not the same line twice in a day |
| `registration_message` | One unread line for each event |
| `location_prompt`, `setup_prompt` | Asking again marks the one not yet read as read, and sends a new one |
| `team_join_requested` | Somebody has one request waiting for a team at a time |
| `call_request`, reminder | At least one hour apart for one request |

## Times of day

Most notifications are sent the moment the thing happens, at any hour. The timed ones are these. Church time is the time zone in [Settings › General](/settings/general).

| What | When it is looked at | When it is sent |
|---|---|---|
| Availability reminder | Every hour | Between 08:00 and 21:00 church time. One that would fall in the night goes at 20:00 the evening before |
| Answers have closed | Every hour | Between 08:00 and 21:00 church time. If answers close in the night, it waits until 08:00 |
| The week's call times | On the chosen day and time | Saturday at 20:00 church time, out of the box |
| Clock-in reminder | Every minute | When clocking in opens for the person, up to 30 minutes after |
| "Tell your team when you will be there" | Every minute | From the call time, up to 20 minutes after |
| A claim whose form was left open | Every 5 minutes | Once it is about 5 minutes old |
| App Health | Daily, 07:05 UTC, and 07:35 UTC for storage | At once, if there is something to say |

See [Timed jobs](/database/timed-jobs) for the jobs themselves.

## What is kept, and for how long

Notifications are kept in one table, `notifications`, one line for each person told. See [the notifications tables](/database/notifications).

| What | How long |
|---|---|
| Read ones | Until they are no longer among that person's newest 10, out of the box |
| Unread ones | They stay until read, up to a ceiling of 50 for each person (or five times the number above, if that is more) |
| Board posts | One line at a time. It goes when the post is deleted, when the board is cleared, or when a newer post takes its place |
| By age | No limit out of the box. If one is set, a job each night at 03:00 UTC deletes older ones, read or unread |
| When an account is deleted | All of that person's notifications go with it |

- Each person reads only their own.
- Deleting a notification does not touch the thing it is about.
- They cannot be brought back, and they do not need to be: the claim, the request or the post is still on its own page.

The Dashboard's "Waiting on you" list is not made from these lines, apart from mentions. It is worked out from the things themselves, so it stays until the thing is done even when the notification has gone.

## Settings that change notifications

| Setting | Where | What it does |
|---|---|---|
| **Message board posts**, **Team chat** | [Settings › Notifications](/settings/notifications) | Each person's own two switches for their phone |
| **Each person’s bell keeps** | [Settings › General](/settings/general) | How many of their newest notifications each person keeps once read. From 5 to 50. 10 out of the box |
| **Bell notifications are also cleared after** | Settings › General | An age limit on top. None out of the box |
| **The church’s time zone** | Settings › General | The clock the timed messages follow |
| **Remind whoever has not answered** | [Page by Page](/settings/page-by-page), Availability | How long before answers close the reminder goes. 24 hours out of the box. **Never** turns it off |
| **Tell the heads when answers close** | The same | On out of the box |
| **Call times are sent to each team every** and **Call times are sent at** | [Page by Page](/settings/page-by-page), Team Rota | The day and time of the weekly message. Saturday at 20:00 out of the box. **Never** turns it off |
| **On my way** | [Settings › Clock In](/settings/clock-in) | Whether people are asked at their call time. On out of the box |
| **Clock-in opens** and **People who said Yes clock in too** | Page by Page, Clock In. The second is also in Settings › Clock In | When the clock-in reminder goes, and to whom |
| Who holds each right | [Settings › Access & Privileges](/settings/access-and-privileges) | Everything that goes to "holders of" a right follows who holds it now |

## When something goes wrong

- **Nothing arrived on the phone, but it is in the bell.** The notification was made. The way to the phone is on [Phone push](/messages/phone-push).
- **The push could not be sent.** What was done in the app is still saved, and the line is still in the bell. [Settings › App Health](/settings/app-health) shows the failure.
- **The page it points at is closed to you now.** The app shows that the page is not open to you, as it does for any link.
- **The thing has been deleted since.** The tap opens the page it was on.
- **A new kind the app does not know yet.** It opens the Dashboard, and on the phone says "Something needs you in the app."

## Where it lives in the code

- `frontend/src/lib/notificationLink.ts` (the list of kinds, their fixed sentences and where each goes)
- `frontend/src/lib/notificationLink.test.ts` (checks that the phone's list is the same as the app's)
- `supabase/functions/push-notify/index.ts` (the same list, for the phone)
- `frontend/src/components/NotificationsBell.tsx`
- `frontend/src/components/AlertBanner.tsx`
- `frontend/src/components/NudgeButton.tsx` (every "Remind" button)
- `frontend/src/lib/reminders.ts` (the Dashboard's separate list)
- `frontend/src/lib/lifespan.ts` (what the bell says about how long it keeps things)
- `frontend/src/lib/settingsCatalog.ts`
- `supabase/migrations` (the database functions and triggers that write each notification, such as `notify_people`)
