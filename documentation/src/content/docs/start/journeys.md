---
title: Journeys, step by step
description: Twelve things people do in the app, each from the first press to the last, with a flowchart and who is told along the way.
sidebar:
  order: 4
---

The other pages describe one screen at a time. This page follows a person through several. Each journey has a picture, the steps in order, who is told, and where it can stop.

Rights are given as they are **out of the box**. The church can change most of them in [Settings › Access & Privileges](/settings/access-and-privileges). The Owner can take any step in any journey, except where a step belongs to one person, such as accepting an offer made to them.

| Journey | Who starts it |
|---|---|
| [Joining the app](#joining-the-app) | Anybody |
| [Joining a team](#joining-a-team) | Somebody signed in |
| [Being put on a rota](#being-put-on-a-rota) | A Team Head |
| [Swapping out](#swapping-out) | Somebody on a rota |
| [Clocking in](#clocking-in) | Somebody on a team, on a day with a service |
| [Raising a claim](#raising-a-claim) | Somebody who spent money for the church |
| [Asking to buy something](#asking-to-buy-something) | Somebody on a team |
| [Registering for an event, and the door](#registering-for-an-event-and-the-door) | Anybody with the link |
| [A prayer request](#a-prayer-request) | Somebody signed in |
| [A call request](#a-call-request) | Somebody signed in |
| [Inviting a guest pastor](#inviting-a-guest-pastor) | A Pastor or an Admin |
| [Handing over ownership](#handing-over-ownership) | The Owner |

## Joining the app

There are two ways in: signing up by yourself, or being invited.

```mermaid
flowchart TD
  A["Sign up form"] --> B["The email address and password are checked"]
  B --> C["Confirmation email"]
  C --> D{"Link pressed within 7 days?"}
  D -->|"No"| E["The account is removed"]
  D -->|"Yes"| F["Signed in"]
  G["Invited by a Head or an Admin"] --> H["Email with a link"]
  H --> I["Choose a password"]
  I --> F
  F --> J["The joining form"]
  J --> K["Finish and go in"]
  K --> L["The Dashboard, and the tour"]
```

### By signing up

1. The person fills in [Sign up](/screens/sign-up).
2. The app checks two things: that the address can receive mail, and that the password is not in a known list of leaked ones. If a check cannot be made in time, nobody is stopped for it.
3. The app shows the address and asks if it is right. Then the account is made and an email is sent.
4. Pressing the link in the email proves the address is theirs, and signs them in.
5. The [joining form](/screens/joining-form) asks for the things the church needs: name, phone, date of birth, marital status, status in the UK, DBS, address, and somebody to ring in an emergency.
6. **Finish and go in** opens the [Dashboard](/screens/dashboard), and the [tour](/screens/tour-and-news) shows them round.

Nobody has to approve a new account, and nobody is told about one. The new person is a Church Member. An Admin finds them on [Volunteers](/screens/volunteers), under **Church Members not on a team yet**.

### By invitation

1. Somebody with `people.invite` presses **Invite**, on [Volunteers](/screens/volunteers) or on [a team's page](/screens/team-page), and then **Send invite**. A Head may invite people to their own team. An Admin may invite to any.
2. The person gets an email with a link, and chooses a password.
3. The first time they sign in, they are put on the team the invitation named, as a core member or a guest member.
4. The joining form comes next, as above.

### What can hold somebody at the door

After signing in, the app asks these questions in this order:

| Question | If so, they see |
|---|---|
| Is a second step needed? It is switched off at present | [Second step](/screens/second-step) |
| Is the account blocked? | [The blocked page](/screens/closed-blocked-updating) |
| Is the app closed for now? | [The closed page](/screens/closed-blocked-updating) |
| Is something missing from the joining form? | [Joining form](/screens/joining-form) |

## Joining a team

Most people are added by a Head or an Admin. Somebody already on a team can also ask to join another.

```mermaid
stateDiagram-v2
  state "Not asked" as N
  state "Waiting on the head" as W
  state "On the team" as T
  state "Declined" as D
  [*] --> N
  N --> W: Request to join
  W --> N: Withdraw
  W --> T: Add as core member, or Add as guest
  W --> D: Decline
  D --> W: Ask again, a day later
```

1. On [Teams](/screens/teams), under **Join a team**, the person presses **Request to join** beside a team.
2. The button gives way to "Waiting on the head", with **Withdraw** beside it.
3. The team's Heads and Assisting Heads, and every Admin, get a notification.
4. One of them opens [Teams](/screens/teams). Under **Requests to join** they press **Add as core member**, **Add as guest** or **Decline**. **Decline** asks why first, and the reason can be left empty. The first answer counts.
5. The person is told either way.

**Rules**

- Asking needs `team.request_join`. A Team Member and a Head have it. A Church Member who is on no team does not, and is added by a Head or an Admin instead.
- Answering needs `team.join`: a Head for their own team, an Admin for any.
- There can be one request waiting for each team. After one is declined or withdrawn, the person waits a day before asking that team again.
- No email is sent.

**The other way round.** A Head opens [their team's page](/screens/team-page) and adds somebody who already has an account. An Admin can also use **Add to a team…** on [Volunteers](/screens/volunteers).

## Being put on a rota

```mermaid
flowchart TD
  A["The person says Yes on Availability"] --> B["The Head presses Assign role"]
  B --> C["Chooses a role, then a person who said Yes"]
  C --> D{"Has the person a role with another team?"}
  D -->|"No"| E["On the rota"]
  D -->|"Yes"| F["Inform department head"]
  F --> G{"What does that team's Head say?"}
  G -->|"Approve & release"| H["Taken off the old role"]
  H --> I["The Head assigns them"]
  I --> E
  G -->|"Deny"| J["They stay where they are"]
```

1. A service appears on [Availability](/screens/availability) 21 days ahead. The person presses **Yes**, **Maybe** or **No** for each team they are on.
2. The Head opens the service on [Team Rota](/screens/team-rota), then their team, and presses **Assign role**.
3. They choose a **Role** and a **Person · available only**. That list holds only the people who said **Yes** for this team at this service.
4. They choose which parts of the role's checklist the person carries: before, during and after.
5. They press **Assign**.

**When the person is taken.** Somebody can hold one role at a service. If they already have one with another team, the Head presses **Inform department head**. That team's Heads are told, and answer on their own Team Rota. **Approve & release** only takes the person off the old role. The Head who asked still has to assign them. A release cannot be approved once the service has finished.

**Two exceptions**

- **Team Coordinator** can be held beside another role.
- A person who is **permanent** in a role is put on every new service by the app. They are not put on one they have said no to.

**Who is told.** The person gets no notification for being given a role. They see it on their [Dashboard](/screens/dashboard) and on the Team Rota, and the week's call times reach the whole team on Saturday at 20:00. If the role leads a session of the service, they get a notification that begins **You are leading**, or **You are translating** for a translator.

## Swapping out

The app has no button to swap places with somebody. A person says they cannot come, which empties the role, and the Head finds somebody else.

```mermaid
flowchart TD
  A["They cannot come after all"] --> B{"Have answers closed?"}
  B -->|"No"| C["Change the answer to No"]
  B -->|"Yes"| D["Ask to change it, with a reason"]
  D --> E{"What does a Head say?"}
  E -->|"Reject"| F["They stay on the rota"]
  E -->|"Approve"| G["The answer becomes No"]
  C --> G
  G --> H["Their role is empty again"]
  H --> I["The Heads are told"]
  I --> J["A Head assigns somebody else"]
```

**Before answers close** (23:59 the night before, unless the church has changed it)

1. The person opens [Availability](/screens/availability) and presses **No**.
2. The app asks first, and says that it takes them off any role they are on and that their Head is told.
3. The answer changes, and the role is empty at once.

**After answers close**

1. The person presses **Ask to change it**, chooses the answer they want, writes why, and presses **Send the request**.
2. The team's Heads and Assisting Heads are told. The person stays on the rota meanwhile, and can press **Take it back**.
3. A Head approves or rejects it (`avail.late_decide`), and the person is told.
4. If it is approved, the role is emptied in the same way.

**On the day**, when a person will be late or cannot come, **Can’t make it** on the [Dashboard](/screens/dashboard) asks first, and **Tell them** then tells the Heads straight away. They are told three times a day at most. It does not take them off the rota. A Head does that by hand.

**Finding somebody else.** The Head uses **Assign role** again. They can choose anybody else who said Yes, change an answer for somebody they have spoken to (`avail.edit_others`), or ask another team to release a person.

:::caution
Changing the answer back to **Yes** does not give the role back. A Head has to assign the person again.
:::

## Clocking in

```mermaid
flowchart TD
  A["Clock in opens, 5 minutes before the call time"] --> B["The person presses it"]
  B --> C["The phone is asked once where it is"]
  C --> D{"Is the phone sure enough?"}
  D -->|"No"| H["Ask to be clocked in"]
  D -->|"Yes"| E{"Within 100 metres of church?"}
  E -->|"No"| H
  E -->|"Yes"| F["Clocked in, and marked Present"]
  H --> I["Whoever approves is told"]
  I --> J{"What do they say?"}
  J -->|"Approve"| K["Clocked in, at the time they say they arrived"]
  J -->|"Decline"| L["Told why"]
```

1. From two hours before the first call time, the [Dashboard](/screens/dashboard) shows **Who is here**. The person can say **On my way** and choose how many minutes, or **Can’t make it**.
2. Five minutes before the call time the button opens, and a notification reminds them.
3. They press **Clock in**. The phone is asked once for its position, there and then. It is never followed.
4. If the phone is sure to within 50 metres, and is within 100 metres of the church's pin, they are in. They are marked Present for each team they are on the rota for that day.
5. From 30 minutes after the call time, they are marked late.

**When the phone cannot do it.** Its location may be blocked, not exact enough, or it may put them outside the circle. They press **Ask to be clocked in**, say when they arrived, and can add a note. That can be done once a day. It goes to whoever holds `clockin.approve`, which is the Owner and Admins. They answer on their Dashboard or on [Clock In](/screens/clock-in). Nobody but the Owner can answer their own.

**When it is refused outright.** Before the button opens, after the day's last service has ended, on a day with no service, when they are on no team, and when the church has not set its pin. Somebody on a team who is not on the rota can still clock in.

## Raising a claim

An expense claim asks for money back that was spent for the church. The app keeps the record and the approvals. It never moves any money.

```mermaid
flowchart TD
  A["Raise a claim, with receipts"] --> B{"Is there somebody to approve it first?"}
  B -->|"Yes"| C["The category's approvers, then the team's Head"]
  B -->|"No"| D["Final approval"]
  C --> D
  D --> E{"Is anybody owed?"}
  E -->|"Yes"| F["Paid at the bank, then Mark paid"]
  F --> G["Close"]
  E -->|"No"| G
  C -->|"Reject"| H["Not approved"]
  D -->|"Reject"| H
```

1. On [Expense Claims](/screens/expense-claims), press **Raise a claim**. Anybody on a team can (`claims.raise`), and so can Pastors and Admins.
2. Choose the team and who is owed. Then add each item with its category, amount, date and what it was for. Add a receipt for each, or a reason why there is none.
3. Give the account to pay into. That is not asked for with **Church card** or **Self sponsored**, because nobody is owed.
4. Send it. The approvers are told once the receipts are up.
5. **First approval.** If a category has approvers of its own, one of them says yes first. Then the team's Head or Assisting Head does.
6. **Final approval.** Somebody with `claims.decide` approves it: a Pastor or an Admin. It cannot be whoever gave the first approval, or their own claim. The Owner is the exception.
7. Somebody pays from the church's bank and presses **Mark paid**. They can add a reference and proof of payment.
8. A final approver presses **Close**.

**What can happen on the way**

| What | How it goes on |
|---|---|
| Somebody asks a question | The raiser presses **Answer**, or changes the claim |
| A receipt is missing with no reason | It cannot be approved until there is one or the other |
| The raiser leads the team, or the team has no Head | It goes straight to the final approvers |
| The Head is away | The raiser says so. A final approver chooses who stands in, or gives the first approval |
| It is refused | That is final, and a reason is always given. The raiser can send a new one |
| The raiser changes their mind | **Withdraw**, until it is approved |

**Who is told.** The raiser is told at every step, by bell and phone, and by email for the ones that matter most to them. Whoever has it next is told too. A guest who is owed money, and has no account, can follow it on [their own page](/screens/claim-status). The sort code and account number are wiped 30 days after it is paid or turned down.

## Asking to buy something

A purchase request is made **before** anything is bought. If somebody has bought it already, that is an expense claim.

```mermaid
flowchart TD
  A["New purchase request"] --> B["The team's Head checks the price"]
  B --> C["A Secondary Approver approves it"]
  C --> D["The Purchasing Team buys it"]
  D --> E["Mark bought, with the receipt"]
  E --> F["Everybody who had a part is told"]
  F --> G["Put it in the inventory"]
  F --> H["Claim the money back"]
  B -->|"Send back"| I["Whoever asked changes it"]
  C -->|"Send back"| I
  D -->|"Send back"| I
  I -->|"Change and send again"| B
```

1. On [Purchase Requests](/screens/purchase-requests), press **New purchase request**. A Team Member can ask for their own team (`inv.purchase_ask`).
2. Say what is needed, how many, roughly what it costs, why, where it will be kept, how it will be protected, and who will be responsible for it. Give a link or the name of a shop. Then **Send request**.
3. **The price check.** The team's Head finds the best price. They write why it is the best place to buy it and add proof, then **Approve**. With no Head it goes to the Secondary Approvers, and if there are none of those, to the Owner.
4. **The second approval.** A Secondary Approver (`buy.approve`) approves it. Out of the box a Pastor can, and so can an Admin. It cannot be whoever asked for it, sent it or checked its price, unless that is the Owner.
5. **Buying.** Somebody with `buy.purchase` buys it and presses **Mark bought**, with what was paid and the receipt. If it cost more than was approved, they say why.
6. The Dashboard asks the team's Heads whether it belongs in the [inventory](/screens/inventory).
7. If somebody paid with their own money, **Claim the money back** starts an expense claim with most of it filled in.

**Sent back.** Each step can send it back, with a reason. It can go to whoever asked, or only to an earlier step: the Team Head, or the Secondary Approvers. When whoever asked sends it again, it starts from the price check.

**Who is told.** Each step tells the next person by bell, phone and email. When it is bought, everybody who had a part in it is told.

## Registering for an event, and the door

This journey needs no account. It starts from a link the church shares.

```mermaid
flowchart TD
  A["Open the event's link"] --> B["Choose tickets, fill in details, Register"]
  B --> C{"Is there anything to pay?"}
  C -->|"No"| D["Email with the ticket"]
  C -->|"Yes"| E["Email saying payment is needed, place held"]
  E --> F["Pay online and send the receipt"]
  E --> G["Pay at reception"]
  F --> H["The office matches it: Mark as paid"]
  H --> D
  D --> I["The ticket is scanned at the door"]
  G --> J["Paid and check in"]
  I --> K["Checked in"]
  J --> K
```

**Before the event**

1. The office makes the event in [Registrations](/screens/registrations), publishes it and shares the link. Out of the box that is the Owner and Admins.
2. The person opens the [registration form](/screens/register-form), chooses tickets, gives their name and email, and adds a promo code if they have one. Then they press **Register**.
3. The database checks everything again: that the event is open, how many are left, the prices and the code.
4. With nothing to pay, they have a [ticket](/screens/ticket) at once.
5. With something to pay, their place is held. The ticket page shows how to pay. After paying online they send a receipt or a reference, and the page says it is being checked.
6. The office finds the money in the church's account and presses **Mark as paid**. An email says the ticket is confirmed.

**At the door**

1. Somebody with `reg.door` opens [Reception](/screens/reception) and presses **Start scanning**, or types the code.
2. A good ticket is checked in as it is read. The whole registration comes in together.
3. Somebody who still owes is held up. Whoever has `reg.door_pay` takes the payment and presses **Paid & check in**.
4. A person with no registration can be added under **Walk-in**, by whoever has `reg.walk_in`.
5. A slip can be put right with **Undo**, for ten minutes, by whoever made it.

| What the door sees | What it means |
|---|---|
| **Not a ticket for this event** | The code belongs to nothing here |
| A red badge that begins **Cancelled** | The registration was cancelled, so the ticket is not valid |
| **Already checked in**, with the time | They came in earlier today |
| **Payment needed** | They cannot be checked in until it is paid or waived |
| "For another day" | It waits for somebody to press **Check in** |

People's details are removed from the registration 90 days after the event's last date.

## A prayer request

```mermaid
flowchart TD
  A["Ask for prayer"] --> B{"Who is it for?"}
  B -->|"The church"| C["Everybody sees it, with a name or without"]
  B -->|"Only the pastors"| D["The pastors are told"]
  D --> E["A pastor may ask people to pray, or put it on a list"]
  C --> F["I prayed, Still praying, Fasting"]
  E --> F
  F --> G["Updates"]
  G --> H["Mark answered, with a testimony"]
  H --> I["Deleted 30 days later"]
```

1. On [Prayer Requests](/screens/prayer-requests), press **+ Ask for prayer**.
2. Choose **The church** or **Only the pastors**, and write the request. For the church, **Post anonymously** hides the name from everybody but the Owner and the pastors.
3. A private request tells everybody who holds `prayer.pastoral`. A request to the church tells nobody. People find it on the page.
4. Others press **I prayed**, **Still praying** or **Fasting**. Everybody sees how many. Only the person who asked and the pastors see who.
5. A pastor can use **Ask someone to pray**, with or without the name, or **Add to a list**.
6. The person can **Add an update**. Whoever said they are still praying or fasting is told.
7. **Mark answered** asks for a testimony, which is optional. A private one is shared only if its owner says so, and their name shows only if they switch on **Show my name**.
8. If it is no longer needed, **Close** ends it.

An open request stays until somebody closes it. An answered or closed one is deleted after 30 days. Until then it can be opened again with **Reopen**.

## A call request

For somebody who needs to talk and cannot get through.

```mermaid
stateDiagram-v2
  state "Waiting" as W
  state "Will be called" as T
  state "Report in" as R
  state "Done" as D
  state "Withdrawn" as X
  [*] --> W
  W --> T: I’ll call, or handed to somebody
  T --> T: Couldn’t reach
  W --> D: Called, by an overseer
  W --> R: Called, by anybody else
  T --> W: Taken back
  T --> D: Called, by an overseer
  T --> R: Called, by anybody else
  R --> T: Ask for a follow-up
  R --> D: Close the request
  W --> D: Close without calling
  T --> D: Close without calling
  W --> X: Withdraw
  T --> X: Withdraw
```

1. On [Call Requests](/screens/call-requests), press **Ask for a call**. Everybody signed in can (`calls.ask`).
2. Say how soon, what kind of call, the number, what it is about, and the best times.
3. Whoever takes calls is told. Out of the box that is the Pastors and Admins.
4. One of them presses **I’ll call**, or whoever oversees calls hands it to somebody. The person who asked is told who will ring.
5. After ringing, the caller presses **Couldn’t reach**, which keeps it open, or **Called**.
6. If the caller oversees calls, it is done. If not, they write a report. An overseer reads it and presses **Close the request** or **Ask for a follow-up**.

**Rules**

- One person can have three open at once.
- The person who asked never sees the report. They can **Withdraw** until somebody has called them.
- An overseer can **Remind** the caller, once an hour.
- Whoever takes or oversees calls can press **Close without calling**, with a reason. The person who asked is told.
- With the person's agreement, the caller can add a private [prayer request](#a-prayer-request) for them.
- A finished request is deleted after 90 days. No emails are sent.

To ask for a set time instead, use [Pastor's Diary](/screens/pastors-diary).

## Inviting a guest pastor

```mermaid
flowchart TD
  A["Add a guest pastor"] --> B["Add a visit"]
  B --> C{"Are the days known?"}
  C -->|"Yes"| D["We know the days"]
  C -->|"No"| E["Ask them"]
  D --> F["Email them the link"]
  E --> F
  F --> G["They fill in the form, with no account"]
  G --> H["The church is told"]
  H --> I["Plan the visit: stay, travel, meals"]
  I --> J["Email them the details"]
  K["The open registration link"] --> L["They fill in the same form"]
  L --> M["Waiting, until somebody approves"]
```

1. On [Guest Pastors](/screens/guest-pastors), press **+ Add a guest pastor**. It needs `guests.pastors`, which the Owner, Admins and Pastors have. If the email or phone is already in the directory, the app opens that entry instead of making a second one.
2. On [their page](/screens/guest-pastor), press **+ Add a visit**. Say what it is for, and either the days or **Ask them**.
3. Press **Email them the link**, or **Copy the link** and send it yourself.
4. The pastor opens the [guest form](/screens/guest-form) without signing in, fills it in and signs it. They can come back and change it until the visit is over.
5. Whoever keeps the directory is told by bell and phone. The pastor gets a thank-you email.
6. Write where they stay, who to call, travel and meals. They see this on the same link. **Email them the details** sends it to them.
7. After the visit, write down what was given, and add files. An [expense claim](/screens/expense-claims) for them can show here too.

**The open link.** For pastors the church has not added, one link can be switched on at the foot of the directory. Whoever uses it waits under **Waiting for you** until somebody presses **Approve**. They are emailed nothing before that.

**How long a link works.** Until the end of the visit's last day. If the visit has no days yet, 180 days from when it was added.

## Handing over ownership

There is one Owner. The role moves only when the Owner offers it and the other person accepts.

```mermaid
sequenceDiagram
  participant O as The Owner
  participant D as The app
  participant N as The person chosen
  O->>D: Transfer ownership, Send the offer
  D->>N: Notification of the offer
  Note over O,N: Nothing has changed yet
  alt They accept
    N->>D: Accept ownership
    D->>D: Moves the Owner, both are Admins
    D->>O: Notification that it was accepted
  else They decline
    N->>D: Decline
    D->>O: Notification that it was declined
  end
```

1. The Owner opens [Volunteers](/screens/volunteers) and the three dots on an Admin's card, and presses **Transfer ownership**.
2. The app asks **Offer ownership to** and their name. **Send the offer** sends it.
3. A panel called **Ownership** stands at the top of Volunteers for both of them. The Owner sees who it was offered to, and **Withdraw the offer**.
4. The other person sees what accepting means, with **Accept ownership** and **Decline**.
5. On accepting, the role moves at once. The page loads again, so both see what they may now do.

**Rules**

- Only the Owner can offer, and only the person offered can answer.
- One offer can be open at a time. It does not run out: it stays until it is answered or withdrawn.
- The Owner before stays an Admin. The new Owner can take that away.
- The new Owner is made an Admin as well, if they were not one.

:::caution
There is no undo. Once it is accepted, only the new Owner can hand it back, in the same way.
:::

## Where it lives in the code

| Journey | Pages and parts | Database functions and tables |
|---|---|---|
| Joining the app | `SignupPage.tsx`, `JoiningPage.tsx` | `invitations`, `onboarding`, `delete_unconfirmed_accounts` |
| Joining a team | `DepartmentsPage.tsx`, `JoinTeamPanel.tsx` | `team_join_requests` |
| Being put on a rota | `TeamRotaPage.tsx` | `assign_to_rota`, `answer_release_request`, `rota_release_requests` |
| Swapping out | `AvailabilityPage.tsx` | `availability`, `availability_dropout_frees_the_rota` |
| Clocking in | `DashboardPage.tsx`, `ClockInPage.tsx` | `clock_ins`, `clock_in_requests`, `clock_in_place` |
| Raising a claim | `ExpenseClaimsPage.tsx` | `expense_claims`, `expense_claim_step` |
| Asking to buy | `PurchaseRequestsPage.tsx` | `purchase_requests`, `purchase_request_events` |
| Registering and the door | `RegisterPage.tsx`, `TicketPage.tsx`, `DoorPage.tsx` | `registration_orders`, `registration_check_ins` |
| Prayer | `PrayerPage.tsx` | `prayer_requests`, `prayer_responses`, `prayer_assignments` |
| Calls | `CallRequestsPage.tsx` | `call_requests`, `call_request_events` |
| Guest pastors | `GuestPastorsPage.tsx`, `GuestPastorPage.tsx`, `GuestFormPage.tsx` | `guest_pastors`, `guest_pastor_visits` |
| Ownership | `VolunteersPage.tsx`, `OwnershipTransfer.tsx` | `ownership_transfers`, `request_ownership_transfer`, `respond_ownership_transfer` |

The pages are in `frontend/src/pages/`, and the parts in `frontend/src/components/`.
