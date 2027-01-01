---
title: The grid
description: Every right in the app, what it lets somebody do, and who has it out of the box.
sidebar:
  order: 2
---

The grid is the list in [Settings › Access & Privileges](/settings/access-and-privileges) that says who may do what. Each row is one right. Each column is one kind of person. This page lists all 159 rights, in the same groups as the app, with what each one lets somebody do and what a new church starts with.

How a yes or a no is worked out, and what beats what, is on [How rights work](/access/how-rights-work). Who opens which page is on [Page access](/access/page-access).

## How to read the tables

| Word in a cell | On screen | What it means |
|---|---|---|
| No | **No** | This kind of person gets nothing from the right |
| Own team | **Their team**, or **Team** | Only for a team they lead, assist, coordinate or are on |
| Yes | **Everywhere**, or **All** | For the whole church |
| (fixed) | Not a choice | Nobody can change this cell |
| – | Nothing to choose | There is no such cell. The notes under the table say why |

The longer words are in **One role**. The shorter ones are in **Compare all** and **By page**, where eight columns have to fit. One right can also be kept to **Their own**, or **Own**: `avail.history`. A tick or a dash stands where the app sets the answer itself.

- **The Owner is not in the tables because every answer is Yes.** The Owner may always do everything, and no cell can change that. The only exceptions are the two rights whose name says "as Overwatch".
- **Everybody signed in is a Church Member.** A Yes in the last column is a Yes for the whole church, even where another column on that row says No.
- **The widest answer wins.** Somebody who is both a Pastor and a Team Member gets the better of the two on every row.
- **These are the starting answers.** The church can change every cell that is not marked as fixed. The app puts an orange dot, **Changed from the app’s default**, beside a cell that has been changed.
- **A yes does not open the page.** Somebody who may do a thing also has to be able to open the page it is done on. Access & Privileges warns before saving a change that gives a right to people who cannot reach its page.

The words in bold in each row are the words on the screen. The short key, such as `svc.manage`, is the name the code and the database use.

## The grid in short

| Kind of person | What they start with |
|---|---|
| Owner | Everything, always |
| Admin | Everything, except the staff rota, keeping the church card tracker, the card at the foot of each page, and the two Overwatch rights. The Owner can take any of it away |
| Overwatch | Its own five actions, asking for a call, asking for time in a diary and sending church feedback. What it can look at is set in [Settings › Overwatch](/settings/overwatch) |
| Pastor | Prayer, calls, the diary, families, safeguarding, giving records, guest pastors, the staff rota, final decisions on claims, and a second look at purchases |
| Team Head | Runs their own team: people, roles, rota, checklists, inventory, messages |
| Assisting Head | The same as a Team Head |
| Team Coordinator | Ticks off and green-lights their team at the one service they coordinate |
| Team Member | Talks in the team, asks for things to be bought, adds to a debrief, claims expenses |
| Church Member | Opens the pages meant for everybody, asks for a call, asks for time in a diary, sends church feedback |

## Opening pages

Each of these opens one page. They are the only rights in the grid that do nothing else. The levels, the pages that open some other way, and what a closed page really hides are on [Page access](/access/page-access). A right in this group can be given by name but not refused by name.

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `page.service_planner` | **Open the Service Planner.** The list of services and each [running order](/screens/running-order). | Yes | – | No | Yes | Yes | No (fixed) | Yes | Yes |
| `page.availability` | **Open Availability.** The page where people say whether they can serve. | Yes | – | No | Yes | Yes | No (fixed) | Yes | No (fixed) |
| `page.rota` | **Open the Team Rota.** Who is serving in each team at each service. | Yes | – | No | Yes | Yes | No (fixed) | Yes | No |
| `page.checklists` | **Open Checklists.** The jobs to tick off before a service. Anybody named as a final approver of checklists opens it too, whatever this says. | Yes | – | No | Yes | Yes | No (fixed) | Yes | No (fixed) |
| `page.set_lists` | **Open Set Lists.** The songs chosen for each service. | Yes | – | No | Yes | Yes | No (fixed) | Yes | Yes |
| `page.songs` | **Open the song library.** The list of all the church's songs. | Yes | – | No | Yes | Yes | No (fixed) | Yes | Yes |
| `page.debriefs` | **Open Debriefs.** What each team wrote about a service afterwards. | Yes | – | No | Yes | Yes | No (fixed) | Yes | No (fixed) |
| `page.messages` | **Open the message board.** The church-wide message board. | Yes | – | No | Yes | Yes | No (fixed) | Yes | No |
| `page.team_chat` | **Open Team Chat.** The chat room of each team they are on. | Yes | – | No | Yes | Yes | No (fixed) | Yes | No (fixed) |
| `page.updates` | **Open Church Updates.** News from the church. | Yes | – | No | Yes | Yes | No (fixed) | Yes | Yes |
| `page.polls` | **Open Polls.** The polls that are addressed to them. | Yes | – | No | Yes | Yes | No (fixed) | Yes | Yes |
| `page.events` | **Open the Calendar, the church diary.** The church diary, on the [Calendar](/screens/calendar) page. | Yes | – | No | Yes | Yes | No (fixed) | Yes | Yes |
| `page.giving` | **Open Giving.** How to give: links and bank details. | Yes | – | No | Yes | Yes | No (fixed) | Yes | Yes |
| `page.departments` | **Open the Teams page.** The list of teams, and each [team's page](/screens/team-page). | Yes | – | No | Yes | Yes | No (fixed) | Yes | No |
| `page.prayer` | **Open Prayer Requests.** The page for asking for prayer. A Pastor always opens it, so there is no Pastor cell to set. | Yes | – | – | Yes | Yes | No (fixed) | Yes | Yes |
| `page.on_my_way` | **Open Arrivals.** Every team's arrivals on a service day. | Yes | – | Yes | No | No | No (fixed) | No | No (fixed) |
| `page.volunteers` | **Open Volunteers.** The list of everybody with an account, and each [person's page](/screens/person). | Yes | – | No | No | No | No (fixed) | No | No (fixed) |
| `page.stage` | **Open Stage Layout.** The drawings of who stands where on the stage. | Yes | – | No | Yes | Yes | No (fixed) | Yes | Yes |
| `page.inventory` | **Open Inventory.** The registers of what each team owns. | Yes | – | No | Yes | Yes | No (fixed) | Yes | No (fixed) |

- Overwatch has no cells here. What it opens is set page by page in [Settings › Overwatch](/settings/overwatch), and it starts with every page open except Volunteers.
- A Team Coordinator is always on a team, so they open pages as the Team Member they are. Their own cells are fixed at No.
- A Church Member cell that is fixed at No is a page that only makes sense for somebody on a team, or that holds things about people.

## Services & planning

These are about services, their running orders and the church diary. Everybody signed in can read the services themselves. The page for them is [Service Planner](/screens/service-planner).

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `countdown.view` | **See the Countdown: the running order’s clock, large.** Opens the [Countdown](/screens/countdown) page, a large clock that follows the running order. | Yes | No | No | Yes | Yes | No | Yes | No |
| `svc.manage` | **Create, edit or delete a service.** Adds a service, changes its name, date and details, and deletes it. Also chooses which teams' rotas show with the service. | Yes | No | No | No | No | No | No | No |
| `svc.templates` | **Build and edit service templates.** Makes, changes and deletes [service templates](/screens/service-templates) and the kinds of session. A template can also pass its changes on to services that are coming up, but only for somebody who holds `svc.sessions` as well. | Yes | No | No | No | No | No | No | No |
| `svc.sessions` | **Set session times and the run sheet.** Adds, changes, moves and removes the sessions of a running order, and says who leads each one. It stops when the service has finished. | Yes | No | No | No | No | No | No | No |
| `svc.comment` | **Comment on a session.** Writes a comment on a session. The writer can always read their own. | Yes | No | Yes | No | No | No | No | No |
| `svc.comment_read` | **Read the comments on sessions.** Reads everybody's comments on sessions. | Yes | No | No | No | No | No | No | No |
| `svc.guests` | **Add a guest to a service.** Keeps the list of guests who take part in services, and links a guest to an account once they have one. | Yes | No | No | No | No | No | No | No |
| `svc.repeat` | **Set a service to repeat, or stop it repeating.** Makes a service come back every so often, such as each week, and stops it. | Yes | No | No | No | No | No | No | No |
| `svc.events` | **Add, edit or remove an event in the church diary.** Writes in the church diary. Own team: only an event for teams they lead or are on, and for a shared event it must be true of every team on it. An event for the whole church needs Yes. | Yes | No | No | Own team | Own team | No | No | No |
| `svc.call_times` | **Set a team’s call time.** Sets the time a team must arrive, and sends the reminder about it. The same person is not reminded again within 10 minutes. A reminder to every team needs Yes. | Yes | No | No | Own team | Own team | No | No | No |

- `svc.sessions` and `svc.manage` already include the buttons in [Service Planner buttons](#service-planner-buttons), so nobody who holds them needs those as well.

## Team rota

Everybody on a team can read the rota. These rights change it. The page is [Team Rota](/screens/team-rota).

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `rota.assign` | **Assign somebody to a role.** Puts a person or a guest in a role for a service, takes them out, and sets who does a role every time. It stops when the service has finished. A person must be on the team to be given a role for good. | Yes | No | No | Own team | Own team | No | No | No |
| `rota.tag` | **Tag an assignment — Shadow, and the church’s other tags.** Puts a tag on somebody's place, such as Shadow for a person who is learning. | Yes | No | No | Own team | Own team | No | No | No |
| `settings.rota` | **Choose the rota’s tags and the Coordinator’s colour.** Opens [Settings › Team Rota](/settings/team-rota): makes the tags, and picks the colour that marks the Team Coordinator. | Yes | No | No | No | No | No | No | No |
| `rota.release_ask` | **Ask another team to release a volunteer.** Asks for somebody who is already serving in another team. Somebody who asked can always take the request back. | Yes | No | No | Own team | Own team | No | No | No |
| `rota.release_decide` | **Approve or refuse a release request.** Answers a request for one of their own team's people. Approving takes the person off that team's rota. | Yes | No | No | Own team | Own team | No | No | No |
| `rota.release_delete` | **Delete a release request outright.** Removes a release request altogether, whether their team asked or was asked. | Yes | No | No | No | No | No | No | No |

- Naming somebody as **Team Coordinator** takes more than `rota.assign`. The person doing it must be an Admin, that team's Team Head or Assisting Head, or somebody who holds both `day.verify` and `day.ready` there and is naming another person, not themselves. A coordinator is given those two, so nobody can hand out what they do not have. Making somebody the Coordinator every time is for an Admin, the Team Head or an Assisting Head only.
- Everything here except `settings.rota` and the last row can be set for a Team Coordinator, and then holds for their team at that one service.

## Teams & roles

These are about the teams themselves. The pages are [Teams](/screens/teams) and a [team's own page](/screens/team-page).

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `team.request_join` | **Ask to join a team.** Asks to be let into a team. Not twice while a request is waiting, and not again within a day of being declined or taking it back. | Yes | No (fixed) | No | Yes | Yes | No | Yes | No |
| `team.create` | **Create or delete a team.** Makes a new team, and deletes one. | Yes | No | No | No | No | No | No | No |
| `team.edit` | **Rename a team, set its colour or handbook.** Changes a team's name, colour and details, and its handbook files. With Yes, also names the people who give the final approval on checklists. | Yes | No | No | Own team | Own team | No | No | No |
| `team.members` | **Add or remove team members.** Adds people and guests to a team and takes them off. Finds a person by their email address to add them. | Yes | No | No | Own team | Own team | No | No | No |
| `team.roles` | **Add, rename or reorder roles.** Keeps the list of roles in a team, such as Camera 1. | Yes | No | No | Own team | Own team | No | No | No |
| `team.groups` | **Group roles, and file roles into groups.** Puts roles under headings. | Yes | No | No | Own team | Own team | No | No | No |
| `team.checklists` | **Write a role’s standing checklist.** Writes the jobs that come up for a role at every service. | Yes | No | No | Own team | Own team | No | No | No |
| `team.join` | **See and answer requests to join a team.** Reads the requests to join, and accepts or declines them. | Yes | No | No | Own team | Own team | No | No | No |

- Overwatch can never ask to join a team. That cell is fixed at No, unless the person is an Admin too.

## On the day

These are about checklists and the green light just before a service. The pages are [Checklists](/screens/checklists) and [Team preparation](/screens/team-preparation). Ticking your own jobs needs no right.

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `day.verify` | **Tick off and verify somebody else’s checklist.** Confirms (verifies) that another person's jobs are done, and takes their tick back, while the checklist is open. An Admin who holds it can also tick a job for them, and does not have to wait for the team's call time. | Yes | No | No | Own team | Own team | Own team | No | No |
| `day.check_all` | **Tick a whole role’s checklist at once (Check all).** Ticks every job under one role in one press, up to the last box they are allowed to sign. Optional jobs nobody has touched are left alone. | Yes | No | No | No | No | No | No | No |
| `day.ready` | **Mark a team ready for the service (the green light).** Marks a team as ready for the service, or not ready. It works from the team's call time on the day until the service has finished. The Owner does not have to wait for the call time. | Yes | No | No | Own team | Own team | Own team | No | No |
| `day.attendance` | **Log a team’s headcount for a service — expected and actual.** Writes down how many people a team expects and how many came. It is also the right for marking who turned up. | Yes | No | No | Own team | Own team | No | No | No |
| `day.nudge` | **Nudge somebody who has not finished.** Sends a reminder to somebody whose jobs are not done. It works on the day of the service, from the team's call time until the service has finished. The Owner does not have to wait for the call time. Reminding every team at once needs Yes. | Yes | No | No | Own team | Own team | No | No | No |

## Availability

These are about other people's answers to "can you serve?". Answering for yourself needs no right. The page is [Availability](/screens/availability).

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `avail.edit_others` | **Change somebody else’s answer.** Changes an answer that is already there, a guest's included, even after answers have closed. Marking who turned up is `day.attendance`; this right is needed as well only for a person's own row. | Yes | No | No | Own team | Own team | No | No | No |
| `avail.late_decide` | **Approve or refuse a late change.** Answers somebody who asks to change their reply after the deadline. It can be answered while it is waiting and until the service has finished. | Yes | No | No | Own team | Own team | No | No | No |
| `avail.add_others` | **Add or remove somebody else’s answer.** Writes an answer for somebody who gave none, or removes one, until the service has finished. | Yes | No | No | No | No | No | No | No |
| `avail.nudge` | **Nudge whoever has not answered.** Reminds the people who have not answered. The same person is not reminded again within 6 hours, or while the last reminder is unread. Reminding every team at once needs Yes. | Yes | No | No | Own team | Own team | No | No | No |
| `avail.history` | **See the history of somebody’s answers.** Reads the list of changes somebody made to their answers. | Yes | – | No | Own team | Own team | No | No | No |

- The last row is the only one that offers **Their own** as a choice.
- Overwatch has no cell for the last row. It reads the history when Availability is open to it in [Settings › Overwatch](/settings/overwatch).

## Inventory

These are about what a team owns and what it wants to buy. The pages are [Inventory](/screens/inventory) and [Purchase Requests](/screens/purchase-requests).

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `inv.items` | **Add, edit or remove an item.** Keeps the register: the things, the shelves they are filed under, and their photos and documents. | Yes | No | No | Own team | Own team | No | No | No |
| `inv.stock` | **Record stock movements and stock checks.** Writes down what came in, what went out and what was counted. | Yes | No | No | Own team | Own team | No | No | No |
| `inv.purchase_ask` | **Ask for something to be bought.** Adds something to a team's wish list, sends it as a purchase request, adds details to it, and reads the team's other requests. | Yes | No | No | Own team | Own team | No | Own team | No |
| `inv.purchase_decide` | **Check the price of a purchase request, and turn a wish down.** Gives the team's own approval by checking the price, or sends the request back. Also turns a wish down and deletes wishes. This right opens Purchase Requests too. | Yes | No | No | Own team | Own team | No | No | No |

- Saying whether a bought thing goes into the inventory needs both `inv.items` and `inv.purchase_decide`.

## Messages, polls & updates

These are about talking to people. The pages are [Message Board](/screens/messages), [Team Chat](/screens/team-chat), [Polls](/screens/polls) and [Church Updates](/screens/church-updates).

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `msg.board_post` | **Post to the message board.** Writes on the church-wide board. Own team: in the name of a team they are on or lead. | Yes | Yes | No | Own team | Own team | No | Own team | No |
| `msg.board_moderate` | **Delete anybody’s message board post, or clear the board.** Deletes anybody's post, and empties the whole board. Everybody may delete their own. | Yes | No | No | No | No | No | No | No |
| `msg.chat` | **Read and post in a team’s chat.** Reads and writes in a team's chat. This is the right that lets somebody read the room, not only write in it. | Yes | Yes | No | Own team | Own team | No | Own team | No |
| `msg.chat_moderate` | **Delete anybody’s post in a team’s chat.** Deletes another person's message in a team's chat. | Yes | No | No | No | No | No | No | No |
| `msg.polls` | **Ask a poll question, and change or remove anybody’s.** Asks a poll. Own team: only a poll for one of their teams, or for that team's people at one service. Who may change or remove a poll is told under the table. | Yes | Yes | No | Own team | Own team | No | No | No |
| `msg.updates` | **Post, pin, edit or delete a church update.** Writes church news, pins it, changes it and deletes it. A new one is told to everybody. | Yes | No | No | No | No | No | No | No |
| `msg.alert_team` | **Send an alert to a team that reaches phones.** Sends a short alert, 500 characters at most, to one team. It goes to phones. | Yes | No | No | Own team | Own team | No | No | No |
| `msg.alert` | **Send an alert to the whole church, several teams, or named people.** Opens [Settings › Send an Alert](/settings/send-an-alert). Sends an alert, 500 characters at most, to everybody, to chosen teams or to chosen people, and reads the record of alerts sent. | Yes | No | No | No | No | No | No | No |

- For Overwatch, `msg.board_post`, `msg.chat` and `msg.polls` are three of its five own actions. Each works only while its page is open to Overwatch.
- A poll can be changed or removed by whoever asked it, by an Admin and by the Owner. The Team Head and Assisting Heads of the poll's team may do so too, when the poll settings in [Page by Page](/settings/page-by-page) say so. The cell for `msg.polls` does not decide this for anybody else.

## Issues

These are about things that went wrong at a service. The page is [Issues](/screens/issues). Raising an issue is not in the grid: the setting **Who can raise one** decides it.

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `issue.as_overwatch` | **Raise an issue as Overwatch.** Raises an issue in Overwatch's name. It is for Overwatch only and every other cell is fixed. | No (fixed) | Yes | – | No (fixed) | No (fixed) | No (fixed) | No (fixed) | No (fixed) |
| `issue.mark` | **Mark an issue resolved, not resolved or persistent, with remarks — or reopen it.** Says how an issue ended, with remarks, or opens it again. Own team: issues raised for their team. | Yes | No | No | Own team | Own team | No | No | No |
| `issue.delete` | **Delete anybody’s issue.** Deletes an issue whoever raised it. The person who raised one may delete it until it is marked. | Yes | No | No | No | No | No | No | No |

## Songs

This is about the library of all songs. The page is [Songs](/screens/songs). Everybody signed in can read the library.

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `songs.edit` | **Add, change and remove songs in the library.** Adds songs, changes their words and details, and removes them. There is one library for the whole church, so own team covers the whole library. | Yes | No | No | No | No | No | No | No |

- The church-wide cells start at No for everybody but Admins. The worship team starts with a rule of its own that says own team for its Team Head, Assisting Heads and Team Members. That is how the people who lead the songs have it. A team made later starts without such a rule.

## Set lists

This is about the songs chosen for one service. The page is [Set Lists](/screens/set-lists).

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `set.edit` | **Write and change a set list.** Chooses the songs for a service, their order and their keys. Own team counts only for people on a team that is marked as a worship team. | Yes | No | No | No | No | No | Own team | No |

## After the service

These are about what a team writes down afterwards. The page is [Debriefs](/screens/debriefs).

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `debrief.manage` | **Write a team’s debrief, tick its points, and change any of them.** Writes the team's debrief, ticks its points off, and changes or removes anybody's point, at any time. | Yes | No | No | Own team | Own team | No | No | No |
| `debrief.contribute` | **Add to a team’s debrief, and edit or remove their own points.** Adds points while the debrief is open, and changes or removes their own. | Yes | No | No | No | No | No | Own team | No |
| `debrief.as_overwatch` | **Write Overwatch’s own debrief of a service.** Writes the one debrief Overwatch has for each service. It is for Overwatch only and every other cell is fixed. | No (fixed) | Yes | – | No (fixed) | No (fixed) | No (fixed) | No (fixed) | No (fixed) |

## Giving

This is about the page that tells people how to give. The page is [Giving](/screens/giving). It is not about who gave what: that is [Giving records](#giving-records).

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `give.edit` | **Change the Giving page.** Opens [Settings › Giving](/settings/giving) and changes the wording, the links, the QR code and the bank accounts shown. | Yes | No | No | No | No | No | No | No |

## Expense claims

These are about money people spent and want back. The page is [Expense Claims](/screens/expense-claims).

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `claims.raise` | **Raise an expense claim, for themselves or somebody on their team.** Sends in a claim for a team they are on. They can also be named as the stand-in or the approver for a kind of spending. | Yes | No | Yes | Yes | Yes | No | Yes | No |
| `claims.handle` | **See every expense claim, ask a question about it, and mark it paid with proof.** Reads every claim, asks a question about one, and marks it paid. | Yes | No | No | No | No | No | No | No |
| `claims.decide` | **Give the final approval, reject and close expense claims, as well as everything handling them does.** Everything handling gives, and also the final approval, rejecting and closing a claim. Sets the categories and the stand-ins, deletes a claim that is not paid, and brings one back from the bin. | Yes | No | Yes | No | No | No | No | No |

- Nobody deals with their own claim, except the Owner.
- The person who gave a claim its first approval cannot give the final one, except the Owner.
- A claim's first approval comes from the team's Head or Assisting Head, or from whoever is named for it, not from a cell here.

## Purchase requests

These three are lists of people more than rights of a role. The page is [Purchase Requests](/screens/purchase-requests). Asking, and the team's own price check, are under [Inventory](#inventory).

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `buy.approve` | **Give purchase requests their second approval.** The **Secondary Approver**. Reads every request that was sent, and approves it or sends it back, after the team's Head has checked the price. | Yes | No | Yes | No | No | No | No | No |
| `buy.purchase` | **Buy what is approved, and add its receipt.** The **Purchasing Team**. Reads what is approved, marks it bought and adds the receipt, or sends it back. | Yes | No | No | No | No | No | No | No |
| `buy.office` | **Be told what has been bought, with its receipt.** The **Church Office**. Reads only what has been bought, and is told about it by email with the receipt. | Yes | No | No | No | No | No | No | No |

- Nobody gives the second approval to a request they asked for or checked, except the Owner.

## Church staff

This is about the people the church employs, not the volunteers. The page is [Church Staff Rota](/screens/staff-rota).

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `staff.manage` | **Keep the church staff’s rota and time sheets, and sign a week off.** Opens the page and does everything on it: the staff list, the plan, the hours worked, holidays and sick days, and signing off a week. | No | No | Yes | No | No | No | No | No |

- An Admin starts without this one. Apart from the two rights that belong to Overwatch, the only others are `card.manage` and `app.page_controls`, both below.

## Church card

This is about the church's bank card, which is passed from person to person. The page is [Church Card Tracker](/screens/church-card).

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `card.hold` | **Be given the church’s bank card, and see who has it now.** Opens the page. Being on the card list is holding this right. | Yes | No | Yes | No | No | No | No | No |
| `card.manage` | **Keep the church card tracker: the cards, the whole record, and who is on the card list.** Also opens the page. | No | No | Yes | No | No | No | No | No |

- **Only the Owner** changes either of these by role, and only the Owner gives `card.manage` to somebody.
- `card.hold` is given to people by the Owner and by whoever holds `card.manage`. An Admin gives neither: the two are not offered to them in Settings, and the database refuses.

## Giving records

This is about who gave what. The page is [Giving Records](/screens/giving-records).

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `giving.records` | **Keep the giving records: every gift and giver, Gift Aid declarations, bank statements and claims to HMRC.** Opens the page and does everything on it: gifts, givers, Gift Aid declarations, bank statements, collections, and claims made to the tax office. | Yes | No | Yes | No | No | No | No | No |

- A giver with an account reads their own gifts and declaration on the Giving page without this right.

## Guest pastors

This is about visiting preachers. The page is [Guest Pastors](/screens/guest-pastors).

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `guests.pastors` | **Keep the guest pastors directory: every visiting pastor, their guest forms, and the church’s notes, money and files on each visit.** Opens the page and does everything on it: the visitors, each visit, what they wrote on the [guest form](/screens/guest-form), and the church's notes, money and files. Is told when a form comes in. | Yes | No | Yes | No | No | No | No | No |

## Call requests

These are about asking the Pastor to ring. The page is [Call Requests](/screens/call-requests).

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `calls.ask` | **Ask the Pastor to call them back.** Sends a request. Somebody who only asks sees only their own. | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| `calls.take` | **See every call request, be told the moment one comes, and deal with it.** Reads every request, is told the moment one comes, says they will call, and says how it went. | Yes | No | Yes | No | No | No | No | No |
| `calls.oversee` | **Hand a call request to somebody, read the reports, and close a request or ask for a follow-up.** Hands a request to somebody, reads their report, and closes it or asks for a follow-up. Opens [Settings › Call Requests](/settings/call-requests), where the kinds of call are kept. | Yes | No | Yes | No | No | No | No | No |
| `calls.help` | **Be handed a call request: ring the person, and report back.** Can be handed a request. Sees only those, rings the person and writes a report. | Yes | No | Yes | No | No | No | No | No |

- Nobody deals with a request of their own, except the Owner.

## Pastor's Diary

These are about a private diary and the free times in it. The page is [Pastor's Diary](/screens/pastors-diary).

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `diary.keep` | **Keep a diary of their own: appointments, and when they are free or unavailable.** Has a diary: writes appointments and says when they are free, and answers people who ask for a time. | Yes | No | Yes | No | No | No | No | No |
| `diary.others` | **Open and change the diary of whoever keeps one.** Opens and changes the diary of anybody who keeps one, but never the Owner's. | Yes | No | No | No | No | No | No | No |
| `diary.book` | **See when a diary’s keeper is free, and ask for a time to meet.** Sees when a keeper is free, never what they are doing, and asks for a time. | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |

## People

These are about accounts and what is known about a person. The pages are [Volunteers](/screens/volunteers) and a [person's page](/screens/person). Everybody signed in can see names, and birthdays as a day and month without the year.

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `people.ages` | **See how old people are — their whole date of birth.** Sees the year of birth, and so the age. | Yes | No | No | No | No | No | No | No |
| `people.minors` | **See who is under 18.** Sees an **Under 18** label beside a name. It tells nothing more: not the age, not the date. | Yes | No | No | Yes | Yes | No | No | No |
| `people.contacts` | **See everybody’s email address, phone number and household.** Sees everybody's email address, phone number, emergency contact, marital status and household, and when they joined and last signed in. | Yes | No | No | No | No | No | No | No |
| `people.edit_others` | **Edit somebody else’s profile.** Changes another person's profile and picture. | Yes | No | No | No | No | No | No | No |
| `people.compliance` | **See everybody’s visa and DBS details, and mark a DBS verified.** Opens [DBS Checks](/screens/dbs-checks). Sees everybody's visa and DBS details (DBS is the UK's criminal record check), and marks a DBS as verified. Nobody verifies their own, except the Owner. | Yes | No | Yes | No | No | No | No | No |
| `people.invite` | **Invite somebody to the app, and see who has been invited.** Invites somebody to make an account, and sees the invitations. Own team: only to teams they lead or are on. | Yes | No | No | Own team | Own team | No | No | No |
| `people.clear_records` | **Clear old people records — accepted invitations, answered join requests.** Deletes old invitations, and requests to join a team that have been answered. A waiting request cannot be cleared. | Yes | No | No | No | No | No | No | No |
| `people.onboard` | **Send the tour of the app to somebody, see who has set up what, and ask them to finish.** Opens [Settings › Onboarding](/settings/onboarding). Sees who has set up what as ticks, sends the tour, and asks people to finish or to allow location. Own team: people on their team. | Yes | No | No | No | No | No | No | No |
| `people.remove` | **Remove somebody’s account.** Deletes somebody's account. Not their own, and never the Owner's. For anybody but the Owner, not while that person is an Admin. | Yes | No | No | No | No | No | No | No |
| `people.block` | **Block somebody’s account, and unblock it.** Stops an account from being used, and lets it back in. The same limits as removing one. | Yes | No | No | No | No | No | No | No |
| `people.family` | **Link two people as family, write in family who have no account, and undo either.** Opens [Families](/screens/families). Links accounts as husband and wife, parent and child or brother and sister, and writes in relatives who have no account. Linking themselves to somebody needs `people.contacts` as well. | Yes | No | Yes | No | No | No | No | No |

## Service Planner buttons

These are single buttons on a [running order](/screens/running-order), for somebody who runs a service on the day but does not plan it. Each is a cell of its own so that a person or a team can be given just one.

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `planner.start` | **Press “Session started”.** Says that a session has started. | Yes | No | No | No | No | No | No | No |
| `planner.hold` | **Press “Not started”.** Says that a session has not started yet, so the clock waits. | Yes | No | No | No | No | No | No | No |
| `planner.add_time` | **Add time to a session.** Gives a session more minutes. | Yes | No | No | No | No | No | No | No |
| `planner.skip` | **Skip a session, and put it back.** Passes over a session, and brings it back. | Yes | No | No | No | No | No | No | No |
| `planner.substitute` | **Name a substitute for a session.** Writes who is leading a session in place of the person planned. | Yes | No | No | No | No | No | No | No |
| `planner.translator` | **Name a translator for a session.** Writes who is translating in a session. | Yes | No | No | No | No | No | No | No |
| `planner.add_below` | **Add a session below another.** Puts a new session under another one. | Yes | No | No | No | No | No | No | No |
| `planner.remove` | **Remove a session.** Takes a session out. | Yes | No | No | No | No | No | No | No |
| `planner.end` | **End the service, and reopen it.** Ends the service, and opens it again. It changes nothing else about the service. | Yes | No | No | No | No | No | No | No |

- All of them except `planner.end` stop when the service has finished.
- Whoever holds `svc.sessions` has the buttons that change sessions already, and whoever holds `svc.manage` may already end the service.

## Registrations

These are about events people sign up for, and the desk at the door. The pages are [Registrations](/screens/registrations) and [Reception](/screens/reception).

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `reg.manage` | **Run registrations: all of the parts below, at once.** All the parts below at once, except verifying a payment and deleting an event. Also locks and unlocks Reception. | Yes | No | No | No | No | No | No | No |
| `reg.view` | **View registrations: the events, who registered, and the Excel export.** Reads the events and who registered, and downloads the list. | Yes | No | Yes | No | No | No | No | No |
| `reg.edit` | **Make and edit events: details, dates, tickets, promo codes, invite links, the picture; publish and close.** Makes and changes events, and opens and closes them. | Yes | No | No | No | No | No | No | No |
| `reg.approve` | **Approve payments: mark received, waive, or ask again when nothing matches.** Marks a payment as received or not needed, asks again when nothing matches, and puts a promo code on a registration. | Yes | No | No | No | No | No | No | No |
| `reg.verify` | **Verify payments: say a payment has arrived in the bank or PayPal.** Says a payment has really arrived in the bank. Running registrations does not include it. | Yes | No | Yes | No | No | No | No | No |
| `reg.email` | **Correct an email address, and send the email again.** Puts an email address right, which sends the email again. | Yes | No | No | No | No | No | No | No |
| `reg.refund` | **Refunds: see where to send one, and mark it refunded.** Reads where a refund should go, and marks it paid back. | Yes | No | No | No | No | No | No | No |
| `reg.cancel` | **Cancel registrations and events, and delete an event once nothing is owed.** Cancels a registration or a whole event, puts a registration back, and deletes an event when no money is owed. | Yes | No | No | No | No | No | No | No |
| `reg.door` | **Check people in at Reception: scan tickets, find people, undo a check-in.** Checks people in at the door, and takes a check-in back. | Yes | No | No | No | No | No | No | No |
| `reg.door_view` | **See Reception, read only: who is here, who has paid.** Looks at Reception and changes nothing. | Yes | No | Yes | No | No | No | No | No |
| `reg.door_pay` | **Take payments at the door, and check people in.** Takes money at the door, and checks people in. | Yes | No | No | No | No | No | No | No |
| `reg.walk_in` | **Register walk-ins at Reception, and check them in.** Registers somebody who just turned up, and checks them in. | Yes | No | No | No | No | No | No | No |
| `reg.door_fix` | **Sort out problems at Reception: correct an email, add a note, apply a promo code, waive a payment or put it back to not paid, cancel a registration or put one back.** Puts small things right at the door: an email address, a note, a promo code, a payment that is not needed, one cancelled registration. | Yes | No | No | No | No | No | No | No |

- The last five are the door's rights. While Reception is locked they give nothing. `reg.manage` and the office rights are not affected by the lock.
- Somebody given a door right by name, or through a team, can be kept to certain events. That is set in [Settings › Reception](/settings/reception).
- Any one of the first eight opens Registrations. Any one of them, or any door right, opens Reception.

## Clock in

These are about people clocking in when they arrive to serve. The page is [Clock In](/screens/clock-in). Clocking yourself in needs no right.

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `clockin.view` | **See the Clock In page and every clock-in.** Opens the Clock In page and sees when and where everybody clocked in. | Yes | – | No | No | No | No | No | No |
| `clockin.approve` | **Approve or refuse a request to be clocked in.** Answers somebody who could not clock in with their phone and asked to be clocked in. | Yes | No | No | No | No | No | No | No |

- Overwatch has no cell for the first row. It opens the page when [Settings › Overwatch](/settings/overwatch) leaves it open.

## Prayer

These are about prayer requests that are not for everybody. The page is [Prayer Requests](/screens/prayer-requests).

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `prayer.pastoral` | **Read private prayer requests, and who wrote an anonymous one.** Reads private requests and sees who wrote one without a name. Includes the two rights below, and opens the page whatever its level. | Yes | No | Yes | No | No | No | No | No |
| `prayer.assign` | **Ask people to pray for a request.** Asks chosen people to pray for one request. | Yes | No | Yes | No | No | No | No | No |
| `prayer.lists` | **Run prayer lists.** Makes prayer lists, says who is on them, and puts requests on them. | Yes | No | Yes | No | No | No | No | No |

## Stage Layout

These are about drawing the stage. The page is [Stage Layout](/screens/stage-layout). Seeing it comes with the page. The drawing can no longer be changed when the service has finished.

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `stage.add` | **Put new blocks on the stage.** Puts something new on the drawing. | Yes | No | No | No | No | No | No | No |
| `stage.edit` | **Move, resize, rename and recolour blocks; put a person on one; apply a template.** Changes what is there, says who stands where, and uses a template. Can also ask for a drawing to be kept as a template. | Yes | No | No | No | No | No | No | No |
| `stage.delete` | **Take blocks off, and clear the whole stage.** Takes things off, clears the drawing, and deletes other people's comments. A block an Admin has locked cannot be taken off, and the drawing cannot be cleared while it is locked. | Yes | No | No | No | No | No | No | No |
| `stage.comment` | **Write under the stage, and pin a note to a block.** Writes a comment under the drawing or on one block. | Yes | No | No | No | No | No | No | No |
| `stage.templates` | **Keep a layout as a template without asking; rename or delete templates.** Saves a drawing as a template straight away, and renames or deletes templates. | Yes | No | No | No | No | No | No | No |

- Each cell is only No or Yes. A team that draws the stage is given these by name in [Settings › Stage Layout](/settings/stage-layout).

## Newcomers

These are about people who are new to the church, and the list the church keeps of them. The pages are [Newcomers](/screens/newcomers).

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `newcomers.register` | **Register newcomers: open the page and start the form on your phone.** Opens the Register tab, and nothing of the list. | Yes | No | No | No | No | No | No | No |
| `newcomers.day` | **See the newcomers of a day: who registered on one day, and move between the days.** Opens the By day tab: everything each person gave but a prayer request, with nothing to search, export or change. | Yes | No | Yes | No | No | No | No | No |
| `newcomers.view` | **See the newcomers list, search it and export it.** Opens the Full list tab, and By day. | Yes | No | Yes | No | No | No | No | No |
| `newcomers.manage` | **Keep the newcomers list: change, remove and import people, and set what the form says.** Opens all three tabs, reads the list and starts the form. | Yes | No | No | No | No | No | No | No |

- Each cell is only No or Yes.
- Somebody who holds only one of the first three sees no tabs, only their own page.

## Church feedback

These are about what people say about the church itself, with their name or without. The page is [Church Feedback](/screens/church-feedback).

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `voice.send` | **Send feedback about the church.** Opens the page and sends feedback, choosing each time whether to put a name to it. Sees their own and the replies. | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| `voice.manage` | **Read everybody’s church feedback, mark where it stands and reply.** Also opens the page. Is told when something comes in. | Yes | No | No | No | No | No | No | No |

- Each cell is only No or Yes.
- **Who sent an anonymous one is the Owner's alone to see.** It is not a right, so it has no row and cannot be given to anybody. Whoever holds `voice.manage` reads the words, and **Anonymous** in place of the name.
- Only the Owner can delete what somebody else sent.

## Feedback

These are about telling the people who run the app what works and what does not. The page is [Feedback](/screens/feedback).

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `feedback.send` | **Send feedback about the app.** Opens the page and sends feedback. Sees their own and the replies. | Yes | No | No | Yes | Yes | No | Yes | No |
| `feedback.manage` | **Read everybody’s feedback, mark where it stands and reply.** Reads everybody's, says where each one stands, replies and deletes. Is told when something comes in. | Yes | No | No | No | No | No | No | No |
| `settings.feedback` | **Choose how long settled feedback is kept.** Opens [Settings › Feedback](/settings/feedback) and sets how long finished feedback is kept. | Yes | No | No | No | No | No | No | No |

## Settings & the keys

These open the rooms of [Settings](/settings/hall) and hand out power. Holding a room's right is what opens the room.

| Right | What it lets somebody do | Admin | Overwatch | Pastor | Team Head | Assisting Head | Team Coordinator | Team Member | Church Member |
|---|---|---|---|---|---|---|---|---|---|
| `app.permissions` | **Change who can do what — Access & Privileges.** Opens [Access & Privileges](/settings/access-and-privileges) and changes every cell, grant and refusal in this grid. Give it only to people trusted with everything. | Yes | No | No | No | No | No | No | No |
| `people.admins` | **Make somebody an Admin.** Makes somebody an Admin. | Yes | No | No | No | No | No | No | No |
| `people.unadmin` | **Take Admin away from somebody else.** Takes the Admin role from another person. Anybody may give up their own. The Owner's cannot be taken. | Yes | No | No | No | No | No | No | No |
| `people.roles` | **Make somebody a Head, an Assisting Head, Overwatch or a Pastor — or take it away.** Gives and takes the other roles, on Volunteers. | Yes | No | No | No | No | No | No | No |
| `settings.pages` | **Change each page’s settings — Page by Page.** Opens [Page by Page](/settings/page-by-page) and changes each page's times, how long it keeps things and what it shows. | Yes | No | No | No | No | No | No | No |
| `settings.general` | **Change the church’s time zone and the bell — General.** Opens [General](/settings/general): the time zone, how long the bell and the bin keep things, how long a short message stays up, and the church's details on the privacy page. | Yes | No | No | No | No | No | No | No |
| `settings.menu` | **Arrange the menu — its groups, their names, and the order of pages.** Opens [Menu](/settings/menu) and arranges the menu for everybody. | Yes | No | No | No | No | No | No | No |
| `settings.overwatch` | **Choose which pages Overwatch sees — Overwatch.** Opens [Overwatch](/settings/overwatch): which pages Overwatch sees, and its five own actions. | Yes | No | No | No | No | No | No | No |
| `settings.stage` | **Set up the stage’s areas and when layouts clear — Stage Layout.** Opens [Stage Layout](/settings/stage-layout) settings: the areas of the stage, when old drawings are cleared, and answering people who ask to keep a template. | Yes | No | No | No | No | No | No | No |
| `settings.clockin` | **Set where church is and how clocking in works — Clock in.** Opens the [Clock In](/settings/clock-in) room, and saves where church is and how near counts on the [Clock In page](/screens/clock-in#where-the-church-is). When clocking in opens is set in [Page by Page](/settings/page-by-page), with `settings.pages`. | Yes | No | No | No | No | No | No | No |
| `settings.prayer` | **Choose who reads private prayer requests, asks people to pray and runs prayer lists — Prayer.** Opens the [Prayer](/settings/prayer) room, which names who else reads private requests, asks people to pray and runs prayer lists. How long requests are kept is set in [Page by Page](/settings/page-by-page), with `settings.pages`. | Yes | No | No | No | No | No | No | No |
| `settings.logo` | **Change the app’s logo — App Logo.** Opens [App Logo](/settings/app-logo) and changes the picture at the top of every page and on the installed app. | Yes | No | No | No | No | No | No | No |
| `settings.notices` | **Write notices for the whole app, and close it for maintenance — App Notices.** Opens [App Notices](/settings/app-notices): writes a line at the top of every page, and closes the app for maintenance. Always gets in while it is closed. | Yes | No | No | No | No | No | No | No |
| `app.open_when_closed` | **Use the app while it is closed for maintenance.** Uses the app as usual while it is closed for everybody else. | Yes | No | No | No | No | No | No | No |
| `settings.health` | **See what has gone wrong in the app, and be told — App Health.** Opens [App Health](/settings/app-health): sees errors and failed jobs, and is told in the bell when something new fails. | Yes | No | No | No | No | No | No | No |
| `settings.video` | **Set the Video tutorial link — Video Tutorial.** Opens [Video Tutorial](/settings/video-tutorial) and sets the link behind it. | Yes | No | No | No | No | No | No | No |
| `settings.erase` | **Erase the app’s data — Erase Data.** Opens [Erase Data](/settings/erase-data) and empties the app. It cannot be undone. The Owner's account is never removed. | Yes | No | No | No | No | No | No | No |
| `app.page_controls` | **See each page’s access and settings at the foot of the page.** Shows [the card at the foot of each page](/screens/app-frame#a-pages-access-and-settings). It only shows it: changing who may do what still takes `app.permissions`, and changing a setting still takes `settings.pages`. | No | No | No | No | No | No | No | No |
| `app.email_exports` | **Email an export to any address.** Offers to email a file as soon as somebody has made one: see [Emailing a file](/data/exports#emailing-a-file). It opens no export by itself. | Yes | No | No | No | No | No | No | No |

- Some room rights also let their holder give out the rights of that page, without holding `app.permissions`. `settings.prayer` gives out the prayer rights, `settings.clockin` the clock-in rights, `settings.stage` the stage rights, `settings.pages` the Service Planner buttons, and `calls.oversee` gives out `calls.help`. They give them to people and teams by name. They do not change the cells of a role.
- **Only the Owner** gives `app.page_controls`, by role or by name. It is not offered to an Admin in Settings, and the database refuses.
- `settings.overwatch` is the one room right that changes cells: the five in the Overwatch column that are Overwatch's own actions, and no others.
- [App Look](/settings/app-look) and the Documentation room have no right in the grid. They are the Owner's alone.

## Rights that can be kept to one team

Most rights are only No or Yes. These 40 also offer **Their team**. They are the only ones where a team can have a rule of its own that differs from the rest of the church.

| Right | Team Head and Assisting Head | Team Member | Team Coordinator |
|---|---|---|---|
| `svc.events` | Yes | Yes | No |
| `svc.call_times` | Yes | Yes | No |
| `rota.assign` | Yes | Yes | Yes |
| `rota.tag` | Yes | Yes | Yes |
| `rota.release_ask` | Yes | Yes | Yes |
| `rota.release_decide` | Yes | Yes | Yes |
| `rota.release_delete` | Yes | No | No |
| `team.edit` | Yes | Yes | No |
| `team.members` | Yes | Yes | No |
| `team.roles` | Yes | Yes | No |
| `team.groups` | Yes | Yes | No |
| `team.checklists` | Yes | Yes | No |
| `team.join` | Yes | Yes | No |
| `day.verify` | Yes | Yes | Yes |
| `day.check_all` | Yes | Yes | Yes |
| `day.ready` | Yes | Yes | Yes |
| `day.attendance` | Yes | Yes | No |
| `day.nudge` | Yes | Yes | Yes |
| `avail.edit_others` | Yes | Yes | No |
| `avail.late_decide` | Yes | Yes | No |
| `avail.add_others` | Yes | Yes | No |
| `avail.nudge` | Yes | Yes | No |
| `avail.history` | Yes | Yes | No |
| `inv.items` | Yes | Yes | No |
| `inv.stock` | Yes | Yes | No |
| `inv.purchase_ask` | Yes | Yes | No |
| `inv.purchase_decide` | Yes | Yes | No |
| `msg.board_post` | Yes | Yes | No |
| `msg.chat` | Yes | Yes | No |
| `msg.chat_moderate` | Yes | Yes | No |
| `msg.polls` | Yes | Yes | No |
| `msg.alert_team` | Yes | Yes | Yes |
| `issue.mark` | Yes | Yes | No |
| `issue.delete` | Yes | Yes | No |
| `songs.edit` | Yes | Yes | Yes |
| `set.edit` | Yes | Yes | No |
| `debrief.manage` | Yes | Yes | No |
| `debrief.contribute` | Yes | Yes | Yes |
| `people.invite` | Yes | Yes | No |
| `people.onboard` | Yes | Yes | No |

"Yes" here means that **Their team** can be chosen, not that it is chosen. For Admin, Overwatch, Pastor and Church Member no right offers it, because none of them belongs to a team by being what they are.

A team's own rule can never reach wider than the team. Two rights in the list work a little differently. With `songs.edit`, own team covers the one library the whole church shares. With `set.edit`, own team counts only on a worship team.

## Giving and refusing by name

| Way | Which rights | Which not |
|---|---|---|
| Give a right to one person or one team | 157 of them | `issue.as_overwatch` and `debrief.as_overwatch`, which belong to Overwatch |
| Refuse a right to one person | 138 of them | The 19 that open a page, and the two above |

- A right can be given with an end date.
- A right given to a team can be for everybody on it or for its Heads only.
- For somebody who is Overwatch, `msg.board_post`, `msg.chat` and `msg.polls` are not offered for refusing by name. They are turned off for all of Overwatch at once.
- The Owner cannot be refused anything. An Admin cannot be refused by name. Take the Admin role away first, or change the Admin column.
- No right can be given that is wider than its row allows. The database checks this when it is saved.

## What is not in the grid

Some things are the same for everybody or follow another setting, so there is nothing to choose. The app shows most of them in the grid as plain rows, folded away in **Compare all** under a line such as **Show 3 rows the app sets**. **Hide what the app sets** folds them away again.

| What | Who may |
|---|---|
| Handing over ownership | The Owner alone. The other person has to accept |
| Choosing the app's look for everybody | The Owner alone, in [App Look](/settings/app-look) |
| Reading this documentation | The Owner alone, from the Documentation room in Settings |
| Seeing who sent anonymous [church feedback](/screens/church-feedback), and deleting what somebody sent | The Owner alone |
| Seeing services and their running orders | Everybody signed in |
| Seeing the song library and the set lists | Everybody signed in |
| Reading the rota | Everybody on a team, anybody the Team Rota page is open to, and whoever is named to give the final approval on checklists |
| Seeing the teams and their roles | Everybody signed in |
| Seeing who leads a team | The people on that team, Admins, Overwatch, whoever may give out roles, and anybody Volunteers is open to |
| Seeing names, and birthdays without the year | Everybody signed in |
| Reading the church diary, the message board, church updates, debriefs, the inventory, stage drawings and how to give | Whoever can open that page. See [Page access](/access/page-access) |
| Seeing what a team has answered for a service | The people on that team, Admins, Overwatch, and the sign-off team, which the app calls Service Flow |
| Seeing the activity list | Everybody on a team, Admins and Overwatch |
| Ticking off your own checklist | Whoever the rota put on |
| Answering your own availability, and asking to change it late | Everybody on a team |
| Raising an issue | Whoever the setting **Who can raise one** says |
| Reading the issues | Everybody on a team, whoever may raise one, and Overwatch |
| Reading a poll | Whoever it was sent to, whoever asked it, the Heads of its team, Admins and Overwatch |
| Editing your own profile and settings | Everybody, for themselves |
| Clocking yourself in | Everybody on a team, and whoever is serving, on a day with a service |
| Locking a block on the stage, and answering a request to move one | Admins and the Owner |

## The short names

Where there is no room for the whole sentence, a right is shown by two or three words: in a team's own table in **By page**, in **By team**, and in the window for giving and blocking, which has the sentence under it. A right that opens a page goes by **Open the page**. The few others that are not listed are shown there in nearly the same words as in their own table above.

| Group | Short name and key |
|---|---|
| Services & planning | **See the Countdown** (`countdown.view`), **Manage services** (`svc.manage`), **Templates** (`svc.templates`), **Run sheet** (`svc.sessions`), **Comment on sessions** (`svc.comment`), **Read session comments** (`svc.comment_read`), **Add guests** (`svc.guests`), **Repeat services** (`svc.repeat`), **Diary events** (`svc.events`), **Call times** (`svc.call_times`) |
| Team rota | **Assign roles** (`rota.assign`), **Tag roles** (`rota.tag`), **Rota settings** (`settings.rota`), **Ask a release** (`rota.release_ask`), **Decide releases** (`rota.release_decide`), **Delete releases** (`rota.release_delete`) |
| Teams & roles | **Ask to join** (`team.request_join`), **Create teams** (`team.create`), **Edit the team** (`team.edit`), **Members** (`team.members`), **Roles** (`team.roles`), **Role groups** (`team.groups`), **Checklists** (`team.checklists`), **Join requests** (`team.join`) |
| On the day | **Verify checklists** (`day.verify`), **Check all** (`day.check_all`), **Mark ready** (`day.ready`), **Headcount** (`day.attendance`), **Nudge** (`day.nudge`) |
| Availability | **Change answers** (`avail.edit_others`), **Late changes** (`avail.late_decide`), **Add or remove answers** (`avail.add_others`), **Nudge** (`avail.nudge`), **History** (`avail.history`) |
| Inventory | **Items** (`inv.items`), **Stock** (`inv.stock`), **Ask to buy** (`inv.purchase_ask`), **Decide purchases** (`inv.purchase_decide`) |
| Messages, polls & updates | **Post** (`msg.board_post`), **Moderate the board** (`msg.board_moderate`), **Chat** (`msg.chat`), **Moderate the chat** (`msg.chat_moderate`), **Ask polls** (`msg.polls`), **Post updates** (`msg.updates`), **Alert a team** (`msg.alert_team`), **Alert the church** (`msg.alert`) |
| Issues | **Raise as Overwatch** (`issue.as_overwatch`), **Mark issues** (`issue.mark`), **Delete issues** (`issue.delete`) |
| Songs | **Add songs** (`songs.edit`) |
| Set lists | **Edit set lists** (`set.edit`) |
| After the service | **Write the debrief** (`debrief.manage`), **Add points** (`debrief.contribute`), **Overwatch’s debrief** (`debrief.as_overwatch`) |
| Giving | **Edit Giving** (`give.edit`) |
| Expense claims | **Raise claims** (`claims.raise`), **Handle claims** (`claims.handle`), **Decide claims** (`claims.decide`) |
| Purchase requests | **Secondary Approver** (`buy.approve`), **Purchasing Team** (`buy.purchase`), **Church Office** (`buy.office`) |
| Church staff | **Keep the staff rota** (`staff.manage`) |
| Church card | **Church card list** (`card.hold`), **Keep the card tracker** (`card.manage`) |
| Giving records | **Keep the giving records** (`giving.records`) |
| Guest pastors | **Keep the guest pastors directory** (`guests.pastors`) |
| Call requests | **Ask for a call** (`calls.ask`), **Take calls** (`calls.take`), **Oversee calls** (`calls.oversee`), **Make the calls they are handed** (`calls.help`) |
| Pastor's Diary | **Keep a diary** (`diary.keep`), **Open others’ diaries** (`diary.others`), **Ask for time in a diary** (`diary.book`) |
| People | **See ages** (`people.ages`), **See under 18s** (`people.minors`), **Contact details** (`people.contacts`), **Edit profiles** (`people.edit_others`), **Safeguarding details** (`people.compliance`), **Invite** (`people.invite`), **Clear records** (`people.clear_records`), **Send the tour** (`people.onboard`), **Remove accounts** (`people.remove`), **Block accounts** (`people.block`), **Link families** (`people.family`) |
| Service Planner buttons | **Session started** (`planner.start`), **Not started** (`planner.hold`) |
| Registrations | **Run registrations (all of it)** (`reg.manage`), **View & export** (`reg.view`), **Make & edit events** (`reg.edit`), **Approve payments** (`reg.approve`), **Verify payments** (`reg.verify`), **Correct email addresses** (`reg.email`), **Refunds** (`reg.refund`), **Cancel & delete** (`reg.cancel`), **Check people in** (`reg.door`), **See Reception (read only)** (`reg.door_view`), **Take payments at the door** (`reg.door_pay`), **Register walk-ins** (`reg.walk_in`), **Sort out problems** (`reg.door_fix`) |
| Clock in | **See clock-ins** (`clockin.view`), **Approve clock-in requests** (`clockin.approve`) |
| Prayer | **Read private requests** (`prayer.pastoral`), **Ask people to pray** (`prayer.assign`) |
| Stage Layout | **Add to the stage** (`stage.add`), **Edit the stage** (`stage.edit`), **Delete from the stage** (`stage.delete`), **Comment on the stage** (`stage.comment`), **Keep templates** (`stage.templates`) |
| Newcomers | **Register newcomers** (`newcomers.register`), **See the newcomers of a day** (`newcomers.day`), **See the newcomers list** (`newcomers.view`), **Keep the newcomers list** (`newcomers.manage`) |
| Church feedback | **Send church feedback** (`voice.send`), **Read church feedback** (`voice.manage`) |
| Feedback | **Send feedback** (`feedback.send`), **Read feedback** (`feedback.manage`), **Feedback settings** (`settings.feedback`) |
| Settings & the keys | **Permissions** (`app.permissions`), **Make Admins** (`people.admins`), **Remove Admins** (`people.unadmin`), **Give roles** (`people.roles`), **Page settings** (`settings.pages`), **General settings** (`settings.general`), **Menu** (`settings.menu`), **Overwatch settings** (`settings.overwatch`), **Stage settings** (`settings.stage`), **Clock-in settings** (`settings.clockin`), **Prayer settings** (`settings.prayer`), **App logo** (`settings.logo`), **App notices** (`settings.notices`), **Open when closed** (`app.open_when_closed`), **App health** (`settings.health`), **Video link** (`settings.video`), **Erase data** (`settings.erase`), **Controls on each page** (`app.page_controls`), **Email exports** (`app.email_exports`) |

## Where the answers are kept

| Table | What it holds |
|---|---|
| `permission_catalog` | Every right, each kind of person's starting answer, and the answers they may be given |
| `role_permissions` | The cells the church has changed |
| `department_permissions` | The cells one team has changed for itself |
| `permission_grants` | Rights given to a person or a team by name |
| `permission_blocks` | Rights refused to a person by name |

Nobody can write to these tables directly. Changes go through functions in the database that check who is asking and whether the answer is one the row allows. They are described on [Permissions](/database/permissions).

**Restore defaults** in Access & Privileges puts every cell back to its starting answer and removes every team's own rule. Nothing changes until **Save permissions** is pressed. Rights given or refused by name stay as they are. **Start from a preset** fills in a ready set of answers in the same way: **Strict**, **Balanced** or **Open**. It leaves alone the cells of Admins, Overwatch and Pastors, the rights that open pages, and every team's own rule.

## Source files

- `frontend/src/lib/permissionMatrix.ts`
- `frontend/src/lib/permissions.ts`
- `frontend/src/lib/pageCells.ts`
- `frontend/src/lib/pageAccess.ts`
- `frontend/src/lib/overwatch.ts`
- `frontend/src/lib/presets.ts`
- `frontend/src/lib/pageNeeds.ts`
- `frontend/src/lib/registrationRights.ts`
- `frontend/src/lib/settingsSections.ts`
- `frontend/src/components/PermissionsCard.tsx`
- `frontend/src/components/OverwatchCard.tsx`
- `supabase/migrations/0133_the_church_writes_its_own_permissions.sql`
- `supabase/migrations/0162_a_teams_own_rules_and_the_assisting_heads_own_column.sql`
- `supabase/migrations/0208_a_person_or_a_team_can_be_given_one_thing_more.sql`
- `supabase/migrations/0214_overwatch_and_pastor_are_columns_in_the_grid.sql`
- `supabase/migrations/0215_who_may_open_a_page_is_a_row_in_the_grid.sql`
- `supabase/migrations/0243_a_songs_page_for_the_song_library.sql`
- `supabase/migrations/0277_nothing_in_settings_is_fixed.sql`
- `supabase/migrations/0418_the_staff_have_a_rota_and_a_time_sheet.sql`
