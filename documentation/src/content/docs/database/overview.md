---
title: How the database is built
description: What the database is, how it is divided up and joined together, and how its rules decide who may see and change every row.
sidebar:
  order: 1
---

The database is where everything the church puts into the app is kept. It is PostgreSQL, a well known free database, run for us by a company called Supabase.

It does more than keep things. **The rules about who may do what live here, not in the app.** A page may hide a button to be helpful, but it is the database that says yes or no. So the same answer is given whether the request comes from the website, the app on a phone, or anything else.

## The words

| Word | Meaning |
| --- | --- |
| Table | A list of one kind of thing, such as services or people |
| Row | One thing in it, such as one service |
| Column | One fact about it, such as its date |
| Key | The column that tells one row from every other. Nearly always a long random id |
| Join | A column that holds the key of a row in another table, so a rota place knows its service |
| Row rule | A sentence that decides whether this person may see or change this row |
| Function | A named piece of work the database does when asked |
| Trigger | A function the database runs by itself when a row changes |
| Check | A limit on what a column may hold |
| Migration | A numbered file that changes the database's shape |

## Numbers in total

| What | How many |
| --- | --- |
| Tables | 175, in 24 areas |
| Columns | 1,745 |
| Joins between tables | 377 |
| Checks on what a column may hold | 599 |
| Rules that a value may not appear twice | 51, besides the 175 keys |
| Indexes, which make looking things up fast | 508 |
| Functions | 893 |
| Triggers | 320 |
| Row rules | 404 |
| Shared lists of allowed values | 11 |
| Timed jobs | 34 |
| Places for files | 10, with 38 rules |
| Migrations | 459 |
| Size | 56 MB, of 500 MB on the free plan |

Of the 56 MB, the app's own tables take 17. The rest is the database's own workings (20), live messages of the last few days (12), the log of the timed jobs (3.5) and sign-in (3). See [What grows](/data/what-grows).

## The areas

The tables are sorted into areas, one page for each. Every page lists each table, each column, who can see it and change it, and how long it is kept.

| Area | Tables | What is in it |
| --- | --- | --- |
| [Services](/database/services) | 11 | Services, their running order, who takes each session, templates, repeating services |
| [Rota](/database/rota) | 8 | Who is on which role at which service, call times, tags |
| [Availability](/database/availability) | 5 | Who can serve, and the history of each answer |
| [Checklists](/database/checklists) | 9 | Checklists, readiness, debriefs and issues |
| [Clock in](/database/clockin) | 9 | Clock-ins, requests, where church is, who is on their way |
| [Stage](/database/stage) | 8 | Stage layouts, their blocks, and templates |
| [Songs](/database/songs) | 2 | Songs and set lists |
| [Teams](/database/teams) | 8 | Teams and the groups they are kept under, who is on them, their roles, guests |
| [People](/database/people) | 8 | People, roles, invitations, blocked accounts, the Owner |
| [Families](/database/families) | 5 | Households and DBS checks |
| [Talk](/database/talk) | 11 | The message board, team chat, updates, alerts, polls, church feedback |
| [Notifications](/database/notifications) | 4 | The bell, phones to notify, emails waiting |
| [Calendar](/database/calendar) | 2 | Church events and repeating events |
| [Registrations](/database/registrations) | 14 | Events, tickets, registrations and Reception |
| [Expense claims](/database/claims) | 9 | Claims, receipts, history, categories |
| [Purchases](/database/purchases) | 4 | Wishes and purchase requests |
| [The church card](/database/church-card) | 4 | Who has the church's bank card, and everybody who has had it |
| [Newcomers](/database/newcomers) | 3 | People who registered as new to the church, and what their form says |
| [Giving](/database/giving) | 10 | The Giving page, givers, gifts and Gift Aid |
| [Staff and guests](/database/staff-guests) | 10 | The staff rota and guest pastors |
| [Pastoral](/database/pastoral) | 11 | Prayer, call requests and the Pastor's Diary |
| [Inventory](/database/inventory) | 4 | Things the church owns, and their history |
| [Dashboard](/database/dashboard) | 3 | Wishes, the tour, and whether location is allowed |
| [Permissions](/database/permissions) | 7 | The grid of rights, and everything given or taken |
| [Platform](/database/platform) | 9 | Settings, notices, errors, emailed exports, Recently deleted |

Some things that cross areas have pages of their own: [timed jobs](/database/timed-jobs), [live updates](/database/live-updates), [file rules](/database/file-rules), [the settings table](/database/settings-table) and [fixed values](/database/values).

## How the areas join

Three tables hold the rest together. `profiles` is people, and 200 of the 377 joins point at it. `departments` is teams, with 41. `services` is services, with 21.

### Serving on a Sunday

```mermaid
erDiagram
  profiles ||--o{ department_members : "is on"
  departments ||--o{ department_members : "has"
  departments ||--o{ department_roles : "has"
  profiles ||--o{ user_roles : "holds"
  departments ||--o{ user_roles : "is led through"
  services ||--o{ rota_assignments : "is staffed by"
  profiles ||--o{ rota_assignments : "serves in"
  department_roles ||--o{ rota_assignments : "names the role"
  services ||--o{ availability : "asks for"
  profiles ||--o{ availability : "answers"
```

A place on the rota is one row that names a service, a team, a person and a role. An answer to "can you serve?" is one row that names the person, the service and the team, and there can only be one for the three together.

### What hangs on a service

```mermaid
erDiagram
  service_templates ||--o{ services : "is copied into"
  service_series ||--o{ services : "repeats as"
  services ||--o{ service_sessions : "runs through"
  service_sessions ||--o{ service_session_assignees : "is taken by"
  services ||--o{ checklists : "one for each team"
  checklists ||--o{ checklist_items : "lists"
  services ||--o{ set_list_items : "sings"
  services ||--o| stage_layouts : "is laid out in"
  stage_layouts ||--o{ stage_blocks : "holds"
  services ||--o{ service_debriefs : "is looked back on"
  services ||--o{ service_issues : "raised"
```

Everything here except the template and the series goes when the service is deleted.

### Money and events

```mermaid
erDiagram
  registration_events ||--o{ registration_event_dates : "is held on"
  registration_events ||--o{ registration_ticket_types : "sells"
  registration_events ||--o{ registration_orders : "takes"
  registration_orders ||--o{ registration_order_tickets : "is made of"
  purchase_requests ||--o{ purchase_request_files : "carries"
  purchase_requests ||--o{ expense_claims : "may be claimed back in"
  expense_claims ||--o{ expense_claim_items : "adds up"
  expense_claims ||--o{ expense_claim_files : "is proved by"
  givers ||--o{ gifts : "gave"
  givers ||--o{ gift_aid_declarations : "declared"
  gift_aid_claims ||--o{ gifts : "claims on"
```

### What happens to joined rows on a delete

| What happens | How many joins | Example |
| --- | --- | --- |
| They go with it | 193 | Delete a service, and its running order goes |
| The join is emptied and the row stays | 176 | Remove a person, and a claim they checked stays, with nobody named |
| The delete is refused | 6 | A giver with gifts recorded cannot be deleted, nor a member of staff who still has shifts |
| Checked at the very end of the whole piece of work | 2 | A registration cannot be left pointing at a date or a kind of ticket that is gone |

## People and sign-in

Sign-in is kept apart from the app's tables, in a part of the database the platform looks after. That is where email addresses are confirmed and passwords are held, scrambled so that nobody can read them. The app never sees a password.

Three triggers tie the two together:

| When | What happens |
| --- | --- |
| An account is made | A row is made in `profiles` for the person, and one beside it in `profile_sensitive` |
| Their email address changes | The copy in `profiles` changes too |
| They sign in for the first time | Their invitation is marked as used, and they join the team it named |

## How the rules work

Every request goes through several doors, one after the other.

```mermaid
flowchart TD
  A["A request arrives"] --> B{"Does the account still exist?"}
  B -->|"No"| X["Refused, with the reason"]
  B -->|"Yes"| C{"Is it blocked?"}
  C -->|"Yes"| X
  C -->|"No"| D{"Is a second step needed, and not given?"}
  D -->|"Yes"| X
  D -->|"No"| E{"Is the app closed for maintenance?"}
  E -->|"Yes, for this person"| X
  E -->|"No"| F{"A table, or a function?"}
  F -->|"Table"| G["The row rules decide, row by row"]
  F -->|"Function"| H["The function checks the right first"]
  G --> I["The checks and triggers"]
  H --> I
  I --> J["The answer"]
```

### Before anything else

One function, `reject_removed_user`, runs ahead of every request from somebody signed in. It turns them away, with a message, in four cases:

| Case | Message |
| --- | --- |
| Their account was removed | **Your account is no longer active.** |
| It was blocked | **Your account has been blocked by an administrator.** |
| They use an authenticator app and have not given its code | **Enter the code from your authenticator app to finish signing in.** |
| The app is closed | **The app is closed for maintenance.** |

Somebody who may open the app while it is closed, or who may change notices, is let through in the last case. In the last three cases one question is still answered, so that the app can show the right page: where this person stands. See [Closed, blocked and updating](/screens/closed-blocked-updating).

### Row rules

A row rule belongs to one table and one action: see, add, change or delete. It is a question with a yes or no answer, asked about each row. If no rule says yes, the answer is no.

- For **seeing**, rows that fail are left out. The person is not told that there was more.
- For **adding**, the row is refused.
- For **changing** and **deleting**, a row that fails is treated as not there. A change that would leave the row breaking the rule is refused.

Row rules are switched on for all 175 tables. They come in three sorts:

| Tables | How many | What it means |
| --- | --- | --- |
| Can be read and written, under rules | 81 | The app reads and writes them directly |
| Can only be read, under a rule | 71 | Changes go through a function, which can check more than one row at a time |
| Neither | 23 | Nobody reads or writes them directly. Only functions do |

The last sort is for what should never be handed out as it is: who wrote an anonymous prayer request, who sent anonymous church feedback, the marks of what has been emailed, and the database's own notes.

Most rules are one short question put to a function, so that each question is written in one place:

| Function | The question |
| --- | --- |
| `may` | May this person do this thing, on this team? |
| `can_open_page` | May they open this page? |
| `is_admin` | Are they an Admin, or the Owner? |
| `is_super_admin` | Are they the Owner? |
| `account_is_blocked` | Is their account blocked? |

An example, said in words. For `services`: anybody signed in may see them. Whoever may manage services (`svc.manage`, the Owner and Admins out of the box) may add, change and delete them. And whoever may end a service (`planner.end`, the Owner and Admins too) may change it for that.

### How `may` decides

Most of the app's rights are answered by this one function. It asks, in this order, and stops at the first answer:

1. Is this the Owner? Then yes.
2. Is the account blocked? Then no.
3. Has this one thing been taken from this one person? Then no, unless they are an Admin.
4. Does [the grid](/access/the-grid) give it to any role they have: Church Member, Admin, Pastor, Overwatch, Team Head, Assisting Head, Team Member, Coordinator? For the last four, a team's own rule comes before the church's. Then yes.
5. Has it been given to them, or to a team they are on, by name, and is that still in date? Then yes.
6. Otherwise, no.

Page by page, that is explained in [How rights work](/access/how-rights-work).

### Functions

When a change touches several rows that must agree, such as approving a claim, writing its history and telling three people, the app calls a function. Either all of it happens or none of it does.

Of the 893 functions, 807 run with the database's own rights and not the person's. That is what lets a function write to a table nobody may write to directly. So each one that people can call checks the person's right itself.

| Who may call it | How many |
| --- | --- |
| Anybody signed in | 494 |
| Somebody signed out as well | 32, for the public pages: registering, a ticket, a guest's form, the state of a claim, how the app looks, and reporting an error |
| Only the database itself and the server functions | 243 |
| Nobody: they do the work of triggers | 156 |

The 32 are part of the 494. The database runs the 156 itself when a row changes.

### Checks

A check is the plainest rule: a date must come after another, a colour must be written a certain way, a title may be so long. It holds for everybody, the Owner included. Lists of allowed words are on [Fixed values](/database/values).

## Triggers

A trigger is work the database does by itself when a row is added, changed or deleted. Because it is the database that does it, it cannot be forgotten by a page. There are 320:

| What they do | How many | Example |
| --- | --- | --- |
| Tell open apps that a table changed | 134 | See [Live updates](/database/live-updates) |
| Stamp the time of a change | 18 | `updated_at` on a team |
| Tell the Prayer page | 6 | A new answer to a request |
| All the others | 162 | Below |

The others fall into five sorts:

- **Guards** refuse a change that must not happen. The Owner cannot be blocked, nor lose their Admin role. An answer about serving cannot change once its service has finished.
- **History** writes down what was: each answer about serving, each clock-in, each change to a stage layout, each change to a right.
- **Keeping in step** changes what depends on it. Lengthen a session, and the ones after it move. Say you cannot serve after all, and your place on the rota is freed.
- **Telling people** writes a notification or an email.
- **Tidying** removes what is no longer wanted, such as a reminder once it has been answered.

91 run **before** the change is made, so they can alter or refuse it. 229 run **after**, when it is certain. One waits until the very end of the whole piece of work: the one that sends notifications to phones, so that everything written in one go is handed over in one call.

## Names

| Thing | How it is named | Example |
| --- | --- | --- |
| Table | Small letters, joined by `_`, in the plural where it is a list of things | `service_sessions` |
| A table that belongs to another | Begins with the other's name | `expense_claim_files` |
| Key | `id` | |
| Join | The thing, then `_id` | `service_id` |
| Who did something | The deed, then `_by` | `decided_by` |
| When | The deed, then `_at` | `paid_at` |
| A day with no time | `date`, or ends in `_on` | `spent_on` |
| Money | Ends in `_pence`, a whole number. Inventory and purchase requests keep pounds and pence instead, such as `paid_total` | `amount_pence` |
| Row rule | The table, then what it allows | `services_select` |
| Trigger that tells open apps | The table, then `_live` | `services_live` |

Some older names do not match the words on screen:

| In the database | On screen |
| --- | --- |
| `departments` | Teams |
| `department_head`, `assisting_head` | Team Head, Assisting Head |
| `newcomer`, in the grid of rights | Church Member |
| `church_updates` | Church Updates |
| `app_owner` | The Owner |

Times are kept in [UTC](/start/words#keeping-and-clearing) and shown in the reader's own clock or the church's. A plain date, such as a service's, has no time zone.

## What the database can do besides

| Extra part | What it is for |
| --- | --- |
| `pg_cron` | The [timed jobs](/database/timed-jobs) |
| `pg_net` | Lets the database call a web address, to send an email or a phone notification |
| `supabase_vault` | Keeps the few secrets the database needs, scrambled |
| `pgcrypto`, `uuid-ossp` | Making random ids and codes |
| `pg_stat_statements` | Counting which questions take the most time |

## How it changes

The shape of the database is only ever changed by a migration: a file with a number and a name, kept with the app's code. They are applied in order, each once. A list in the database, `schema_migrations`, says which have been, and the app compares it with the version it needs. If the database is behind, the app says so instead of showing broken pages. On Tuesdays a check on GitHub reads the database's own list of migrations and compares it with the files. See [Going live](/build/deploying) and [Monitoring](/build/monitoring).

## Source files

- `supabase/migrations`
- `frontend/src/lib/permissions.ts`
- `frontend/src/lib/useDatabaseVersion.ts`
- `.github/workflows/database-drift.yml`
