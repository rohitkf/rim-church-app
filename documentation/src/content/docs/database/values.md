---
title: Fixed values
description: Every list of allowed values in the database, with what each one means in plain words and what the app calls it on screen.
sidebar:
  order: 6
---

Many columns may only hold one of a few words. A checklist item is `pending` or `member_complete`, and never anything else. The database refuses any other word, whoever sends it.

There are two ways the database holds such a list:

- An **enum** is a list with a name of its own, which several tables can share. There are 11.
- A **check** is a rule written on one column of one table. Most of the lists here are checks.

This page has them all. The word in the first column is what is stored. Where the app shows something different on screen, it is in **bold**.

## The shared lists (enums)

### role_type

The standing a person can be given, in `user_roles`. The Owner is not in the list: that is a table of its own with one row. Team Members have no row here either. They are in `department_members`.

| Value | Meaning | What the row must name |
| --- | --- | --- |
| `admin` | Admin | No team and no service |
| `overwatch` | Overwatch | No team and no service |
| `pastor` | Pastor | No team and no service |
| `department_head` | Team Head | The team |
| `assisting_head` | Assisting Head | The team |
| `service_flow_coordinator` | **Service Flow Coordinator** of one service. It is a title shown beside the person's name. The right to sign off comes from the team marked as running the service, or from being named for it | The service |

See [People and roles](/start/people-and-roles).

### member_type

How somebody belongs to a team. Used in `department_members`, `department_guests` and `invitations`.

| Value | Meaning |
| --- | --- |
| `core` | A regular member of the team, who is asked for availability |
| `guest` | Helps now and then |

### availability_status

An answer to "can you serve?". Used in `availability`, its history, the requests to change one, and the same for guests.

| Value | Meaning |
| --- | --- |
| `available` | Yes |
| `tentative` | Maybe |
| `unavailable` | No |

### availability_request_status and rota_request_status

A request to change an answer after answers closed, and a request to be taken off the rota.

| Value for availability | Value for the rota | Meaning |
| --- | --- | --- |
| `pending` | `pending` | Waiting for the Head |
| `approved` | `approved` | Agreed, and the change was made |
| `rejected` | `denied` | Refused |

### join_request_status

A request to join a team.

| Value | Meaning |
| --- | --- |
| `pending` | Waiting for an answer |
| `approved` | They are on the team |
| `declined` | Refused |
| `withdrawn` | Taken back by the person who asked |

### checklist_item_status

How far an item on a [checklist](/screens/checklists) has got. Each step follows the one before.

| Value | On screen | Meaning |
| --- | --- | --- |
| `pending` | **Pending** | Not done |
| `member_complete` | **Member Complete** | Ticked by the person it was given to |
| `head_verified` | **Head Verified** | Checked by the team's Head, Assisting Head or Team Coordinator |
| `coordinator_verified` | **Coordinator Verified** | Signed off by the team that runs the service, or by somebody named for it |

```mermaid
stateDiagram-v2
  state "pending" as s1
  state "member_complete" as s2
  state "head_verified" as s3
  state "coordinator_verified" as s4
  [*] --> s1
  s1 --> s2
  s2 --> s3
  s3 --> s4
  s4 --> s3
  s3 --> s2
  s2 --> s1
```

A step can also be taken back, which is what the second arrow of each pair shows. Admins and the Owner may go straight to any step.

### The inventory's lists

| List | Value | Meaning |
| --- | --- | --- |
| `inventory_kind` | `asset` | A thing with its own label, such as a camera |
| `inventory_kind` | `consumable` | Something that is used up and counted, such as batteries |
| `inventory_status` | `in_service` | **In service** |
| `inventory_status` | `on_loan` | **Signed out** |
| `inventory_status` | `in_repair` | **In repair** |
| `inventory_status` | `missing` | **Missing** |
| `inventory_status` | `retired` | **Retired** |
| `inventory_condition` | `good` | **Good** |
| `inventory_condition` | `fair` | **Fair** |
| `inventory_condition` | `poor` | **Poor** |

`inventory_event_type` is what can happen to an item, kept in its history:

| Value | Meaning |
| --- | --- |
| `created` | Added to the inventory |
| `checked_out` | Signed out to somebody |
| `checked_in` | Brought back |
| `quantity_adjusted` | The number was changed |
| `status_changed` | Marked in repair, missing, retired or back in service |
| `moved` | Its place was changed |
| `audited` | Seen and confirmed to be there |
| `note` | A note was written |

## Dashboard and tour

| Table and column | Value | Meaning |
| --- | --- | --- |
| `celebration_wishes`, `kind` | `birthday` | A wish for a birthday |
| | `anniversary` | A wish for a wedding anniversary |
| `location_access`, `state` | `granted` | The device lets the app know where it is |
| | `denied` | The device refuses |
| | `unknown` | Not asked yet, or the device does not say |
| `location_access`, `platform` | `ios` | An iPhone or iPad |
| | `android` | An Android phone or tablet |
| | `desktop` | A computer |
| | `other` | Anything else |

## Calendar

| Table and column | Value | Meaning |
| --- | --- | --- |
| `church_events` and `church_event_series`, `category` | `event` | An event |
| | `meeting` | A meeting |
| `church_events`, `repeat_rule` | `daily` | Every day |
| | `weekly` | Every week |
| | `fortnightly` | Every second week |
| | `monthly_date` | The same date each month, such as the 14th |
| | `monthly_weekday` | The same weekday each month, such as the second Tuesday |
| | `yearly` | Every year |
| | empty | Does not repeat |
| `church_event_series`, `rule` | the same, without `daily` | A repeating event with no end date |

## Services

| Table and column | Value | Meaning |
| --- | --- | --- |
| `service_series`, `frequency` | `weekly` | Every week |
| | `fortnightly` | Every second week |
| | `monthly_date` | The same date each month |
| | `monthly_weekday` | The same weekday each month |

## Stage

| Table and column | Value | Meaning |
| --- | --- | --- |
| `stage_blocks`, `kind` | `block` | A named box |
| | `seats` | A row of seats, drawn as chairs |
| | `item` | A thing drawn as a picture, such as a microphone |
| `stage_blocks`, `corners` | `sharp` | Square corners |
| | `rounded` | Rounded corners |
| `stage_move_requests` and `stage_template_requests`, `status` | `pending` | Waiting for an answer |
| | `approved` | Agreed |
| | `declined` | Refused |

`stage_layout_log`, `kind`, is what can happen to a layout:

| Value | Meaning |
| --- | --- |
| `added` | A block was added |
| `moved`, `resized`, `rotated` | Its place, size or angle changed |
| `renamed`, `recoloured` | Its name or colour changed |
| `assigned` | Who stands on it changed |
| `deleted` | It was removed |
| `commented` | A comment was written |
| `template_applied` | A saved template was laid out |
| `cleared` | The stage was emptied |
| `locked`, `unlocked` | A block was fixed in place, or freed |
| `move_requested`, `move_approved`, `move_declined` | Somebody asked to move a locked block, and the answer |

A block may be turned from -180 to 180 degrees.

## Rota and availability

| Table and column | Value | Meaning |
| --- | --- | --- |
| `availability_history`, `kind` | `answered` | The first answer |
| | `changed` | A different answer |
| | `note` | Only the note changed |
| | `removed` | The answer was taken away. Only this one has no answer beside it |
| | `before_log` | What the answer was when the history began to be kept |
| `guest_availability_history`, `kind` | the first four above | The same, for a guest |

A guest with no account can be put on the rota in any role **except** `Coordinator` or `Team Coordinator` (`guest_rota_assignments`, `role_label`). Those two role names carry rights, and rights need an account.

## Checklists and issues

| Table and column | Value | Meaning |
| --- | --- | --- |
| `department_role_checklist_items`, `phase` | `pre` | **Before the service** |
| | `during` | **During the service** |
| | `post` | **After the service** |
| `service_issues`, `outcome` | `resolved` | **Resolved** |
| | `not_resolved` | **Not resolved** |
| | `persistent` | **Persistent**: it keeps coming back |
| | empty | Nobody has marked it yet |

## Clock in

| Table and column | Value | Meaning |
| --- | --- | --- |
| `clock_ins`, `method` | `location` | The phone showed they were at church |
| | `request` | They asked, and somebody agreed |
| | `added` | Somebody added it for them |
| `clock_in_history`, `kind` | `clocked_in` | Clocked in by their phone |
| | `approved` | A request was agreed |
| | `added` | Added by somebody else |
| | `changed` | The time was put right |
| | `removed` | Taken away |
| `clock_in_requests`, `status` | `pending` | Waiting for an answer |
| | `approved` | Agreed |
| | `declined` | Refused |
| | `cancelled` | Taken back |
| `clock_in_requests`, `failed_because` | `too_rough` | **Phone was not sure enough of where it was** |
| | `too_far` | **Phone placed them outside the circle** |
| | `blocked` | **Location is blocked on their phone** |
| | `nothing` | **Phone could not find where it was** |
| `on_my_way`, `word` | `coming` | On the way, with a time |
| | `not_coming` | **Can't make it** |
| `on_my_way`, `how` | `estimate` | The phone worked out how long it would take |
| | `chosen` | The person picked the time |

## Teams

| Table and column | Value | Meaning |
| --- | --- | --- |
| `departments`, `kind` | `service` | **Service teams**: on the rota, asked who can serve, and called for a time |
| | `church` | **Church teams**: the office, food, missions. Never on the rota |

Only a service team can be the one that runs the service or the one that leads worship.

## Messages, alerts and polls

| Table and column | Value | Meaning |
| --- | --- | --- |
| `messages`, `posted_as` | `admin` | A post with no team, made as an Admin |
| | `overwatch` | Made as Overwatch |
| | empty | A post from a team |
| `team_messages`, `kind` | `post` | A message in team chat |
| | `alert` | An alert that was sent to the team |
| `announcements`, `audience` | `everyone` | An alert to everybody |
| | `teams` | To chosen teams |
| | `people` | To chosen people |
| `team_polls`, `audience` | `everyone` | A poll for everybody |
| | `team` | For one team, which must be named |
| | `service` | For the people at one service, which must be named |
| | `people` | For chosen people, at least one |
| `team_polls`, `answer_kind` | `choice` | Answered by picking |
| | `written` | Answered in the person's own words |
| `team_polls`, `choice_mode` | `single` | One option |
| | `multiple` | Several options |
| `team_polls`, `answers_seen_by` | `asker` | Written answers are seen by whoever asked, and whoever may see an anonymous poll's names |
| | `everyone` | By everybody the poll is for |

## People and families

| Table and column | Value | Meaning |
| --- | --- | --- |
| `profiles`, `marital_status` | `single` | **Single** |
| | `married` | **Married** |
| | `widowed` | **Widowed** |
| | `divorced` | **Divorced** |
| `profiles`, `emergency_contact_relation` | `husband`, `wife`, `partner`, `father`, `mother`, `son`, `daughter`, `brother`, `sister`, `friend`, `other` | The same word on screen |
| | `relative` | **Other relative** |
| | `spouse`, `parent`, `child`, `sibling` | **Husband or wife**, **Parent**, **Son or daughter**, **Brother or sister**. Kept where somebody chose them, and not offered any more |
| `ownership_transfers`, `status` | `pending` | The app has been offered to somebody |
| | `accepted` | They are the Owner now |
| | `declined` | They said no |
| | `cancelled` | The offer was taken back |
| `household_members`, `kind` | `adult`, `child` | A grown-up or a child in a family |
| `household_members`, `gender` | `male`, `female` | Chooses the right word for a relation, such as son or daughter |
| `family_link_requests`, `relation` | `spouse`, `child`, `parent` | How the two people are related |
| `dbs_details`, `kind` | `enhanced`, `standard`, `basic` | The kind of DBS check. **Enhanced**, **Standard**, **Basic** |
| `dbs_details`, `workforce` | `child` | **Children** |
| | `adult` | **Adults** |
| | `both` | **Children and adults** |
| | `other` | **Other** |
| `dbs_log`, `event` | `consent` | The person agreed to their check being kept |
| | `verified` | Somebody checked it |
| | `unverified` | The mark was taken off |
| | `removed` | The details were taken away |

A person with a single name has no last name stored, and the database holds the two together. A share code is only kept for a basic check. The other two kinds need a certificate number, who the check covers, and whether it is on the update service.

## Registrations

| Table and column | Value | Meaning |
| --- | --- | --- |
| `registration_events`, `status` | `draft` | **Draft** |
| | `published` | **Taking registrations** |
| | `closed` | **Closed** |
| `registration_events`, `attendance` | `in_person` | **In person** |
| | `online` | **Online** |
| | `both` | **In person and online** |
| `registration_events`, `date_mode` | `all` | A ticket is for every date |
| | `choose` | Each person picks a date |
| `registration_ticket_types`, `kind` | `free` | **Free** |
| | `paid` | **Paid** |
| | `donation` | **Donation**: the person says how much |
| `registration_promo_codes`, `kind` and `registration_invites`, `discount_kind` | `amount` | So many pounds off |
| | `percent` | So many per cent off |
| `registration_invites`, `kind` | `personal` | For one person |
| | `group` | For several |
| `registration_orders`, `status` | `confirmed` | The registration stands |
| | `cancelled` | It was cancelled |
| `registration_orders`, `payment_status` | `not_needed` | **Nothing to pay** |
| | `awaiting` | **Awaiting payment** |
| | `reported` | **Receipt sent — being checked** |
| | `received` | **Paid** |
| | `waived` | **Paid (waived)** |
| `registration_orders`, `payment_method` | `paypal` | **Online link** |
| | `bank` | **Bank transfer** |
| | `reception` | **At reception** |
| `registration_orders`, `refund_status` | `owed` | Money is to go back |
| | `refunded` | It has gone back |
| `registration_orders`, `source` | `online` | Registered on the public page |
| | `walk_in` | **Walk-in**: added at Reception on the day |
| `registration_orders`, `email_status` | `sent` | **Email sent**, and nothing heard yet |
| | `delayed` | **Email delayed**: held up on the way |
| | `delivered` | **Email delivered** |
| | `complained` | **Email delivered**, and then marked as spam |
| | `bounced` | **Email bounced**: the address refused it |
| | `suppressed` | **Email bounced**: not sent, because the address refused an earlier one |
| | `failed` | **Email not sent** |

A group invite that makes tickets free can be used 20 times at most. An event may have up to 10 payment links and 10 bank accounts.

## Expense claims

| Table and column | Value | Meaning |
| --- | --- | --- |
| `expense_claims`, `status` | `raised` | **Waiting** |
| | `checked` | **Approved by the team** |
| | `question` | **Question asked** |
| | `approved` | **Approved** |
| | `rejected` | **Not approved** |
| | `paid` | **Paid** |
| | `closed` | **Closed** |
| `expense_claims`, `held_status` | `raised`, `checked`, `approved` | Where the claim was when a question was asked, and where it goes back to. Filled in only while there is a question |
| `expense_claims`, `stand_in_status` | `asked` | Somebody said the Head is not available |
| | `set` | Somebody was chosen to stand in |
| `expense_claim_items`, `kind` | `spend` | Something bought |
| | `journey` | A journey, with where from, where to, the miles and the vehicle |
| `expense_claim_items`, `vehicle` | `car`, `motorcycle`, `bicycle` | **Car or van**, **Motorcycle**, **Bicycle** |
| `expense_claim_files`, `kind` | `receipt` | A receipt |
| | `payment_proof` | Proof that the claim was paid |

`expense_claim_events`, `kind`, is a line in the claim's history:

| Value | On screen |
| --- | --- |
| `raised` | **Raised** |
| `edited` | **Changed** |
| `file_added` | **Receipt added** |
| `proof_added` | **Proof of payment added** |
| `first_approved` | **Approved for the team** |
| `category_approved` | **Approved for its category** |
| `checked` | **Checked** |
| `asked`, `answered` | **Asked**, **Answered** |
| `stand_in_asked` | **Said the Head is not available** |
| `stand_in_set` | **Chose who stands in** |
| `stand_in_declined` | **Left it with the Head** |
| `approved`, `rejected` | **Approved**, **Not approved** |
| `paid`, `closed` | **Paid**, **Closed** |
| `bank_wiped` | **Bank details wiped** |
| `emailed`, `email_failed` | **Emailed**, **The email did not go to** |

`expense_claim_payee_news`, `kind`, is an email to somebody with no account who is owed the money: `sent` (their claim was sent in), `approved`, `paid`, `not_approved` and `withdrawn`.

## Purchases

| Table and column | Value | Meaning |
| --- | --- | --- |
| `purchase_requests`, `status` | `requested` | **Asked for** |
| | `approved` | **Approved** |
| | `purchased` | **Bought** |
| | `declined` | **Declined** |
| `purchase_requests`, `step` | `head` | **Price check** |
| | `second` | **Waiting for approval** |
| | `buying` | **Being bought** |
| | `bought` | **Bought** |
| | `declined` | **Sent back** |
| | empty | Only a wish so far |
| `purchase_requests`, `kind` | `asset`, `consumable` | What it will be in the inventory |
| `purchase_request_files`, `kind` | `detail` | Describes the thing |
| | `price_check` | Shows the price |
| | `receipt` | Shows it was bought |

A request that has a step is described by its step. Its status stays `requested` until it is bought.

`purchase_request_events`, `kind`, is a line in its history:

| Value | On screen |
| --- | --- |
| `sent`, `edited` | **Sent**, **Changed** |
| `head_approved` | **Price checked** |
| `approved` | **Approved** |
| `declined` | **Sent back** |
| `back_head` | **Sent back to the Team Head** |
| `back_second` | **Sent back to the Secondary Approvers** |
| `bought` | **Bought** |
| `file_added` | **File added** |
| `asked`, `answered`, `message` | **Asked**, **Answered**, **Wrote** |
| `in_inventory` | **Put in the inventory** |
| `not_inventory` | **Left out of the inventory** |
| `claimed` | **Claimed back** |
| `emailed`, `email_failed` | **Emailed**, **The email did not go to** |

## Staff and guest pastors

| Table and column | Value | Meaning |
| --- | --- | --- |
| `staff_shifts`, `kind` | `work` | **Work**. Only this kind can have the hours really worked |
| | `holiday` | **Holiday** |
| | `sick` | **Sick** |
| | `off` | **Day off** |
| `guest_pastor_mail`, `kind` | `invite` | The first email with the link to their form |
| | `reminder` | The same link again |
| | `received` | Their form arrived |
| | `plan` | What the church has arranged |
| `guest_pastor_money`, `kind` | `honorarium` | **Honorarium** |
| | `travel` | **Travel** |
| | `accommodation` | **Accommodation** |
| | `meals` | **Meals** |
| | `gift` | **Gift** |
| | `other` | **Other** |

## Giving

| Table and column | Value | Meaning |
| --- | --- | --- |
| `gifts` and `gift_reports`, `method` | `bank` | **Bank transfer** |
| | `standing_order` | **Standing order** |
| | `card` | **Card** |
| | `cash` | **Cash** |
| | `cheque` | **Cheque** |
| | `other` | **Other** |
| `gift_reports`, `status` | `waiting` | **Waiting to be confirmed** |
| | `confirmed` | **Confirmed** |
| | `declined` | **Not found** |
| | `withdrawn` | **Withdrawn** |
| `givers`, `residence` | `uk` | **In the UK** |
| | `islands` | **Channel Islands or Isle of Man** |
| | `abroad` | **Outside the UK** |
| `gift_aid_declarations`, `how` | `app` | **In the app** |
| | `paper` | **On paper** |
| | `spoken` | **Said out loud** |
| `giving_collections`, `kind` | `cash` | **Cash**. Only this kind has a banking date and a count of notes and coins |
| | `contactless` | **Contactless** |
| `giving_small_claims`, `limited_by` | `none` | Everything collected could be claimed |
| | `yearly` | Held back by the most that can be claimed in a year |
| | `matching` | Held back because the claim may be no more than ten times the gifts claimed with Gift Aid |

## Prayer, calls and the diary

| Table and column | Value | Meaning |
| --- | --- | --- |
| `prayer_requests`, `kind` | `private` | **Only the pastors**. Once answered, its testimony can be shared with the church |
| | `general` | **The church**, to pray for. Only this kind can be anonymous |
| `prayer_requests`, `status` | `open` | Being prayed for |
| | `answered` | **Answered**: a testimony |
| | `closed` | **Closed** |
| `prayer_responses`, `kind` | `prayed` | **I prayed** |
| | `praying` | **Still praying** |
| | `fasting` | **Fasting** |
| `call_requests`, `urgency` | `now` | **As soon as possible** |
| | `today` | **Today** |
| | `week` | **This week** |
| `call_requests`, `status` | `waiting` | **Waiting**: nobody has taken it |
| | `taken` | **Will be called** |
| | `reported` | **Called**. The report is waiting to be read |
| | `done` | **Done** |
| | `withdrawn` | **Withdrawn** |
| `diary_entries`, `kind` | `appointment` | **Appointment** |
| | `unavailable` | **Unavailable** |
| | `available` | **Free** |
| `diary_entries`, `repeat_every` | `1`, `2` | Every week, or every second week |
| `diary_entries`, `repeat_days` | `1` to `7` | The days it repeats on, at least one and at most seven |
| `diary_bookings`, `how` | `in_person` | **In person** |
| | `phone` | **By phone** |
| | `video` | **By video call** |
| `diary_bookings`, `status` | `waiting` | **Waiting for an answer** |
| | `approved` | **Booked** |
| | `declined` | **Not possible** |
| | `cancelled` | **Cancelled** |

A single diary entry can last 31 days at most. A finishing time is kept on a call request only once it is done or withdrawn.

`call_request_events`, `kind`, is a line in a call request's history:

| Value | On screen |
| --- | --- |
| `asked` | **Asked** |
| `taken` | **Said they will call** |
| `assigned`, `unassigned` | **Handed over**, **Taken back** |
| `reminded` | **Reminded** |
| `tried` | **Could not get through** |
| `called` | **Called** |
| `follow_up` | **Asked for a follow-up** |
| `finished` | **Closed after the report** |
| `closed` | **Closed without a call** |
| `withdrawn` | **Withdrawn** |

## Inventory papers

| Table and column | Value | Meaning |
| --- | --- | --- |
| `inventory_documents`, `kind` | `invoice` | **Invoice / receipt** |
| | `insurance` | **Insurance** |
| | `warranty` | **Warranty** |
| | `other` | Anything else |

## Rights

| Table and column | Value | Meaning |
| --- | --- | --- |
| `role_permissions`, `reach` | `none` | **No** |
| | `own` | **Their own** |
| | `team` | **Their team** |
| | `all` | **Yes**: everywhere |
| `department_permissions`, `reach` | `none`, `own`, `team` | A team's own rule. It can never reach beyond the team |
| `permission_grants`, `reach` | `team`, `all` | Something given to one person or team: on their teams, or everywhere |
| `permission_catalog`, `reaches` | any of the four | Which of them each right offers to each role |
| `permission_changes`, `kind` | `cell` | The church's own grid was changed |
| | `team` | A team's own rule was changed |
| | `grant` | Something was given to a person or a team |
| | `block` | Something was taken from one person |

See [How rights work](/access/how-rights-work).

## The app itself

| Table and column | Value | Meaning |
| --- | --- | --- |
| `app_notices`, `kind` | `info` | **Information** |
| | `warning` | **Warning** |
| | `maintenance` | **Maintenance**. Only this kind can close the app |
| `app_feedback`, `kind` | `bug` | **Bug** |
| | `idea` | **Idea** |
| | `improvement` | **Improvement** |
| | `confusing` | **Confusing** |
| | `praise` | **Praise** |
| | `other` | **Other** |
| `app_feedback`, `status` | `new` | **New** |
| | `looking` | **Looking into it** |
| | `done` | **Done** |
| | `wont_do` | **Won't do** |
| `church_feedback`, `topic` | `services` | **Sunday services** |
| | `worship` | **Worship and music** |
| | `teaching` | **Preaching and teaching** |
| | `children` | **Children and youth** |
| | `welcome` | **Welcome and fellowship** |
| | `events` | **Events** |
| | `building` | **Building and facilities** |
| | `other` | **Something else** |
| `church_feedback`, `status` | `new` | **New** |
| | `looking` | **Looking into it** |
| | `done` | **Dealt with** |
| `client_errors`, `source` | `page` | **A page could not be drawn** |
| | `boundary` | **The app itself failed** |
| | `window` | **An error outside a page** |
| | `promise` | **Something left running failed** |
| | `query` | **A read failed** |
| | `save` | **A save failed** |
| `health_events`, `kind` | `job` | **Timed job** |
| | `push` | **Notification to phones** |
| | `call` | **Background request** |
| `recycle_bin`, `kind` | `expense_claim` | An expense claim |
| | `call_request` | A call request |
| | `diary_entry` | A diary entry |
| | `guest_pastor` | A guest pastor |
| | `guest_visit` | One visit of a guest pastor |

The settings that take one of a few words are on [The settings table](/database/settings-table): `availability_closes_mode`, `issues_raise_scope`, `expense_claim_email_bank`, `poll_voters_seen_by`, `poll_top_seen_by`, `poll_managed_by` and `ui_look`.

## Adding a value

A new word has to be added to the list in the database before the app can store it. It is done with a migration, which goes on the live database first and is followed by the app that uses it. The app reads these lists with checks of its own, so where a screen meets a word it does not know, the way it copes is part of that change too.

## Source files

- `supabase/migrations`
- `frontend/src/lib/types.ts`
- `frontend/src/lib/expenses.ts`
- `frontend/src/lib/purchaseRequest.ts`
- `frontend/src/lib/registrations.ts`
- `frontend/src/lib/givingRecords.ts`
- `frontend/src/lib/giftReports.ts`
- `frontend/src/lib/callRequests.ts`
- `frontend/src/lib/diaryBookings.ts`
- `frontend/src/lib/pastorDiary.ts`
- `frontend/src/lib/clockIn.ts`
- `frontend/src/lib/feedback.ts`
- `frontend/src/lib/churchFeedback.ts`
- `frontend/src/lib/appNotices.ts`
- `frontend/src/lib/appHealth.ts`
- `frontend/src/lib/inventory.ts`
- `frontend/src/lib/issues.ts`
- `frontend/src/lib/joining.ts`
- `frontend/src/lib/dbs.ts`
- `frontend/src/lib/emailDelivery.ts`
- `frontend/src/components/ChecklistStatus.tsx`
- `frontend/src/components/ExpenseClaimCard.tsx`
- `frontend/src/components/PurchaseRequestCard.tsx`
- `frontend/src/pages/CallRequestsPage.tsx`
