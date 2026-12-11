import type { Standing } from './pageAccess'
import { ROLE_NAME } from './roleNames'

/*
 * The tour: the app, walked page by page, in chapters cut by standing.
 *
 * A new account used to get three welcome cards and then the whole app at
 * once. Now the welcome is the first chapter of a tour that goes to each
 * page and points at the thing it is talking about, and the chapters are
 * cut the way the app is: what a Church Member can open, what a team's
 * pages add, what a Head gets to control, what an Admin runs, and the
 * handful of things that are the Owner's alone. A person is shown the
 * chapters of their standing that they have not seen — so somebody put on
 * a team is shown the team's pages the next time they open the app, and
 * nothing they have already been walked through.
 *
 * One chapter is cut by a right instead of a standing: Registrations and
 * Reception open to whoever the grid names, a Church Member working the
 * door as much as the Owner; Families and DBS Checks (0326, 0327) to the
 * Owner, a Pastor and whoever is given them; Expense Claims (0343) to whoever may raise,
 * handle or decide on one. It sits at the bottom of the ladder, so
 * everybody is offered it, and its steps are on pages only its people may
 * open — so nobody else is shown it, and somebody given the door next
 * month is walked round it then.
 *
 * What has been seen is on the account (0153), not in the browser. An
 * Admin can send the tour again, to everybody or to a few, and a chapter
 * seen before that send is due again.
 *
 * The content is here, as data, so adding a page to the app means adding
 * a step here — and the tests hold every step to a page that exists, and
 * every page in the menu and every room of Settings to a step. A step is
 * a sentence about what is on the screen now: when a page changes what it
 * does, its sentence changes in the same commit (AGENTS.md §5).
 *
 * A chapter's key is what the account remembers, so it never changes. A
 * step added to a chapter people have seen is met by new accounts, and by
 * everybody when the tour is next sent; a new chapter is shown to
 * everybody who has steps in it, once, the next time they open the app.
 */

export type TourStanding = Standing | 'owner'

/** Lowest first: a standing is shown its own chapters and every one below. */
export const TOUR_LADDER: readonly TourStanding[] = ['church', 'member', 'lead', 'admin', 'owner']

export const TOUR_STANDING_LABEL: Record<TourStanding, string> = {
  church: ROLE_NAME.newcomer,
  member: ROLE_NAME.member,
  lead: ROLE_NAME.head,
  admin: ROLE_NAME.admin,
  owner: ROLE_NAME.owner,
}

/** What the steps may ask about the person in front of the screen. */
export interface TourContext {
  firstName: string
  onATeam: boolean
  /** Whether a page is open to them (Settings › Access & Privileges › Pages). */
  canOpen: (path: string) => boolean
  /** Whether a Settings room is theirs to enter (lib/settingsSections' maySee). */
  roomOpen: (path: string) => boolean
}

export interface TourStep {
  /** The page it is about: whoever may not open it is not shown the step. */
  path: string
  /**
   * Where it is shown, when that page is reached from inside another: the
   * services, planned from the Calendar. Used when the person may open
   * that other page; otherwise the step is shown on `path` itself.
   */
  at?: string
  /**
   * The `data-tour` anchor on that page to point at. `page-title` is every
   * page's header. None at all means a card in the middle of the screen,
   * for the beats that are about the app rather than a part of it.
   */
  target?: string
  title: string
  body: string
  /** Shown only when this is true of the person. */
  when?: (ctx: TourContext) => boolean
  /** The "three things a Sunday is made of" list, under the body. */
  list?: 'sunday'
}

export interface TourChapter {
  key: string
  standing: TourStanding
  title: string
  steps: TourStep[]
}

export const TOUR_CHAPTERS: TourChapter[] = [
  {
    key: 'welcome',
    standing: 'church',
    title: 'Welcome',
    steps: [
      {
        path: '/',
        title: 'Welcome.',
        body: 'This is where Sunday is put together: who is serving, when they are in, and what has to be ready before the doors open. This tour walks you round in a couple of minutes. Next moves on; Skip lets you skip a part, or all of it.',
      },
      {
        path: '/',
        title: 'How a Sunday works here',
        body: 'Three things, and that is all of it.',
        list: 'sunday',
      },
    ],
  },
  {
    key: 'around',
    standing: 'church',
    title: 'Finding your way',
    steps: [
      {
        path: '/',
        target: 'dock',
        title: 'The dock',
        body: 'Every page is here. On a phone it shows three at a time and slides along as you move; More holds the rest, and pressing and holding More gives you a quick menu.',
      },
      {
        path: '/',
        target: 'search',
        title: 'Search anything',
        body: 'A page, a person, a song, a piece of kit, a line somebody wrote. A few letters will do, in any order, and a slip of the thumb still finds it. Choosing a person opens them; choosing a song opens the song. What you chose last is offered first next time. On a keyboard, Ctrl K.',
      },
      {
        path: '/',
        target: 'bell',
        title: 'What wants you',
        body: 'The bell collects anything that needs you: a team waiting on an answer, a poll, a message. Tap one and it takes you there.',
      },
      {
        path: '/',
        target: 'account',
        title: 'Your account',
        body: 'Your profile, how the app looks, this tour again whenever you want it, and sign out.',
      },
      {
        path: '/',
        target: 'page-title',
        title: 'The dashboard',
        body: 'The next service and the countdown to it, what is coming up, this week’s birthdays and anniversaries, in a card each inside Celebrations, with balloons and hearts rising behind them — on the day, press Wish and the whole page fills; the person is told who wished them, and everybody sees how many — and whatever is waiting on you. While a service is running, its card says what is on now, who is taking it and how long it has left.',
      },
      {
        path: '/',
        target: 'at-church',
        title: 'Am I at church?',
        body: 'Under the date: green when your phone is at church, red when it is not. Tap it to see how far. It needs location allowed — if it says Location blocked, tap it and press Allow location, and it shows the steps for your phone.',
      },
      {
        path: '/',
        target: 'notices',
        title: 'A notice from the church',
        body: 'When the church has something everybody should know, it is a line across the top of every page for as long as it is true. Nothing buzzes and nothing needs pressing. A notice about maintenance says when the app will be closed, before it is.',
      },
    ],
  },
  {
    key: 'church',
    standing: 'church',
    title: 'What’s on',
    steps: [
      {
        path: '/events',
        target: 'page-title',
        title: 'Calendar',
        body: 'Birthdays, anniversaries, services, church events and the meetings that happen every week or month, in one diary. It shows a screen at a time; Show more brings the rest. The chips under the month choose what is shown, and Add to calendar starts a new service, event or regular meeting for whoever may add one.',
      },
      {
        path: '/service-planner',
        at: '/events?show=service',
        target: 'services',
        title: 'Planning a service',
        body: 'Services, on the Calendar, is where services are planned: today’s, the next, what is coming and what has finished. Opening one gives its running order, with links under its name to that service’s rota, set list, stage layout and the rest, each opening on that service. The running order goes session by session, who is taking each, who stands in, who translates and who is coordinating it. A session can carry a note for everybody who reads it, as many lines as it needs, which goes onto the exported sheet too. What whoever takes a session should do can be said once in the service’s template, under Service Templates, and every service made from it carries that to the person’s Dashboard; the running order shows it, and a session’s menu writes something different for one person. A session can take whoever leads it from a team’s rota: a worship session is led by everybody the worship team puts down as a worship leader, changes when their rota does, and shows the rest of that team under it, the band and the singers, to everybody who can open the running order, and on the exported sheet too. A session called Worship, or Worship and a number, links itself by its name, wherever it is named. Worship Leader 1, 2 and 3 are how many leaders there are, not which worship each leads: where a service has two worship sessions, every leader is on both until whoever assigns the worship rota says, on Team Rota, which one each of them takes. The session says “From the Worship rota”, and whoever plans the service can still change who leads it there and then, for a change on the day: somebody added leads it beside the rota’s people and stays until taken off; one of the rota’s leaders taken off it stays on the rota, kept as not leading that session, and can be added back. A session’s menu sets it by hand instead, or takes it from another rota. A template can say which of its sessions follow which rota, for names that do not say it themselves. Its sessions are put in order by the grip at the left of each (hold and drag, or the arrow keys), and “+ Session below” adds one where it belongs. Whoever plans it can drag the names on a session into order, and whoever may open the Countdown has a button to it on the running order. A service can carry a link, to its stream or its notes, and while it runs the clock there keeps time with the Dashboard and Countdown. Under its title it says when availability answers close for that service; whoever manages services can give one service a deadline of its own there.',
      },
      {
        path: '/updates',
        target: 'page-title',
        title: 'Church Updates',
        body: 'News from the church, and anything it wants everybody to read.',
      },
      {
        path: '/polls',
        target: 'page-title',
        title: 'Polls',
        body: 'When the church asks a question, it lands here. One tap to answer, and Share hands somebody the link to that poll.',
      },
      {
        path: '/stage',
        target: 'page-title',
        title: 'Stage Layout',
        body: 'Where everything and everybody stands on the morning, drawn once so the whole band sees the same picture. Tap a block to see who placed it.',
      },
      {
        path: '/giving',
        target: 'page-title',
        title: 'Giving',
        body: 'Tithes and offerings: how to give, and where it goes. Under it is your own: a giving reference of your own, with your first name and the initial of your surname in it, to put on a bank transfer so the church knows the gift is yours, a Gift Aid declaration if you pay UK tax (the church claims 25p on every £1, at no cost to you; you can make one living outside the UK too, with your address in full; once a year you are asked whether it is still right, and one press answers), and what the church has recorded from you each tax year, to download. A giving link does not tell the app what was paid, so when you come back from one you are asked whether you gave and how much; “Tell the church about a gift” under Given something? does the same at any time, for a bank transfer too. What you say waits, marked Waiting to be confirmed, until whoever keeps the giving records has seen the money; then it is in What you have given. One they could not find says why, and you can withdraw one while it waits. Whoever keeps the church’s books has a second tab beside this one, Giving Records.',
      },
      {
        path: '/prayer',
        target: 'page-title',
        title: 'Prayer Requests',
        body: 'Ask the church to pray, or ask the pastors alone, privately. Press Praying or Prayed on somebody’s request, and when a prayer is answered, share the testimony.',
      },
      {
        path: '/calls',
        target: 'page-title',
        title: 'Call Requests',
        body: 'For when you need to talk to the Pastor and cannot get through. Press Ask for a call: what kind of call it is, from the church’s list, the number to ring you on, what it is about, how soon — as soon as possible, today or this week — and the best times to ring: add as many as six, each a day (any day, weekdays, weekends, a day of the week, a date or a run of dates) and a time (any time, morning, afternoon, evening, around a time or between two), or say it in your own words. The Pastor is told at once, and it stays on the Pastor’s Dashboard until somebody says they will call. You see where it stands: waiting, who will call you, called, or closed with a reason, and you can withdraw it, or delete it (Undo, or Recently deleted, puts it back: for 30 days unless the church has changed that). Whoever takes calls — a Pastor and an Admin out of the box — sees every request, the most urgent first, with a button to ring the number, the times they said they can be rung, and a mark when now is one of them: I’ll call, Couldn’t reach (you are told), Called, or Close without calling. Whoever oversees calls — a Pastor and an Admin out of the box — can hand a request to somebody instead, who sees only what they are handed; Called then comes with a report, which only its writer and whoever oversees calls read, and with your agreement what was heard can be added as a private prayer request in your name. While a request is with somebody, its card shows where it stands — Asked, Calling, Report, Closed — who has it and since when, how often they have tried, and when they were last reminded; whoever oversees calls finds every one of them under Others, and Remind tells whoever has it once more, on their bell and their phone, an hour apart at most. A report waiting to be read stays on the Dashboard of whoever oversees calls until it is dealt with: it is read under Reports, and the request closed or sent back for a follow-up. The categories, and who a call can be handed to, are in Settings › Call Requests. A request is cleared 90 days after it is finished. Nobody deals with a request of their own, except the Owner, whose own request is in the lists with everybody’s.',
      },
      {
        path: '/feedback',
        target: 'page-title',
        title: 'Feedback',
        body: 'Something wrong with the app, or something you wish it did? Tell the people who run it.',
      },
      {
        path: '/settings/profile',
        target: 'page-title',
        title: 'Your profile',
        body: 'Your name, birthday and anniversary, your DBS and visa, your address and family, and who to ring for you in an emergency. Everybody is asked for these, and changes save on their own. If you have one name only, tick the box under your name and no last name is asked for. If you have a DBS check, its card asks for the certificate’s details and your permission to check it, has its own Save, and says once it has been verified.',
      },
      {
        path: '/settings/account',
        target: 'page-title',
        title: 'Your account',
        body: 'Your own data, in your own hands. Download a copy of everything the app holds about you, as a document you can read, print and keep. And remove your own account, with everything that is yours, by typing its email address.',
      },
      {
        path: '/departments',
        target: 'join-team',
        title: 'Find your team',
        body: 'The rest of the app belongs to the teams: the rota, the checklists, the boards. Ask to join yours and your head will let you in.',
        when: (ctx) => !ctx.onATeam,
      },
    ],
  },
  {
    key: 'serving',
    standing: 'member',
    title: 'Your Sunday',
    steps: [
      {
        path: '/availability',
        target: 'page-title',
        title: 'Can you serve?',
        body: 'The first of three pages for your Sunday; Team Rota and Checklists follow, each in the menu under its own name. One tap per service, for each team you are on. Answers close ahead of the service — the night before, or a number of hours before it begins, whichever your church has set; each service says when — and your head builds the rota from them.',
      },
      {
        path: '/rota',
        target: 'page-title',
        title: 'Team Rota',
        body: 'Who is doing what, and when each team is due in. Your own call time is on your Dashboard too, until the time you are due, and comes to your phone on Saturday evening and again whenever it changes. If a role is yours permanently, you are on the rota for it without being asked, unless you say you cannot serve. Where a service has two worship sessions, a worship leader’s row has a “Leads” line with both on it: whoever assigns the rota presses one off to give that leader the other alone, and the running order follows. A leader somebody took off a session in the running order shows here with that session struck through, and is pressed back on here.',
      },
      {
        path: '/',
        target: 'page-title',
        title: 'Your sessions',
        body: 'If you are put on a session of a service, to lead it, stand in or translate, it is the first thing on your Dashboard from that moment, and your phone tells you. It is said service by service: each service has its own block, headed by its day and its name, with your sessions in it one under another, each with its time and who else is on it. Under it, what to do, when there is something to say: written by whoever plans the service for you alone, or said once in the service’s template for whoever takes that session. And the session’s own note, as the running order has it. A session your team is in is there too: on the rota of a team whose rota a session follows, the band and the singers see “You are on Keys 1”, the session, its time and who leads it. What the card shows, and its colour, is set under Settings › Page by Page › Dashboard.',
      },
      {
        path: '/',
        target: 'clock-in',
        title: 'Clock in when you arrive',
        body: 'On a service day, press Clock in on the dashboard when you get to church. Your phone is read once, there and then, and you are marked Present on your teams. If it will not let you, ask to be clocked in, with the time you arrived. Clock in and On my way share one card, Who is here, with your team name by name. Before your call time the two sit side by side: press whichever is true. Once you have told your team “about 07:40”, Clock in steps down to a smaller button under it, and grows back big a few minutes before the time you gave, or at your call time if that comes first. Once you are in, your name says Here, with the time you clocked in under it. Only the time is sent, never where you are.',
      },
      {
        path: '/checklists',
        target: 'page-title',
        title: 'Checklists',
        body: 'Your role’s list for the day, grouped by team. It opens at your call time, and a packing-up list opens near the end of the service. Done is yours to tick; your Head or Team Coordinator checks it, and Service Flow signs it off.',
      },
    ],
  },
  {
    key: 'team',
    standing: 'member',
    title: 'Your team',
    steps: [
      {
        path: '/departments',
        target: 'page-title',
        title: 'Teams',
        body: 'Your team’s page has its roster, its handbook and the kit it looks after. Other teams’ pages show who is on them.',
      },
      {
        path: '/set-lists',
        target: 'page-title',
        title: 'Set Lists',
        body: 'The songs for each service, in order, with their keys. Songs, the tab beside it, is everything the church sings.',
      },
      {
        path: '/songs',
        target: 'page-title',
        title: 'Songs',
        body: 'A tab beside Set Lists. Every song the church sings, with its key, a link and the words. Start typing a song on a set list and it is found here.',
      },
      {
        path: '/countdown',
        target: 'page-title',
        title: 'Countdown',
        body: 'At the top of the menu, under its own name. The service’s clock, large: how long the session has left, green, then amber, then red as the end comes, and past zero how far over it is running. It follows the Service Planner as the running order changes, and sessions one after another that the same person takes are counted as one. Under it is the service itself: how long until it starts, and once it has, until the next one does.',
      },
      {
        path: '/inventory',
        target: 'page-title',
        title: 'Inventory',
        body: 'What each team looks after. Borrow something, bring it back, and say when something needs buying. Each item has a label number of its own (INV-000042) that never changes: its QR label says that number, so scan it here with Scan, or type the number into the search.',
      },
      {
        path: '/debriefs',
        target: 'page-title',
        title: 'Debriefs',
        body: 'Under Services in the menu. In the hours after a service, say how it went for your team. Your head reads it, and it is gone in a fortnight.',
      },
      {
        path: '/issues',
        target: 'page-title',
        title: 'Issues',
        body: 'Under Services in the menu. Something a team has to put right: a cable, a light, a slide. Raise it and that team hears about it.',
      },
    ],
  },
  {
    key: 'talk',
    standing: 'member',
    title: 'Talking',
    steps: [
      {
        path: '/messages',
        target: 'board-composer',
        title: 'Message Board',
        body: 'In the menu as Chat, with your own team’s room on the tab beside it. Everybody on a team reads this. @ somebody to mention them, and they are told.',
      },
      {
        path: '/team-chat',
        target: 'page-title',
        title: 'Team Chat',
        body: 'The tab beside the board. Just your team. Each team has its own.',
      },
    ],
  },
  {
    // Cut by a right, not a standing (see the top of the file): every step
    // is on a page or in a room that opens only to whoever the grid names.
    key: 'events',
    standing: 'church',
    title: 'Events, families, DBS, claims and the diary',
    steps: [
      {
        path: '/registrations',
        target: 'page-title',
        title: 'Registrations',
        body: 'Events anybody can sign up for from a link, no account needed: tickets, promo codes and invite links, a map, an agenda of the day, who has paid and who was checked in on each day — with a table of the tickets by how each is paid for, and two dropdowns over the list: Status (not paid yet, a receipt to check, paid, free, and what wants doing) and Payment method (bank transfer, the online link, at reception). The list shows as cards or as a table whose headings put it in order. A code can be put on a registration after it is made, a message to the organisers lands on the event’s page, and anything pressed by accident has Undo for ten minutes. Open somebody’s ticket, or the event’s own link, and a bar only the team sees, Back to registrations, brings you back to the event. A finished event counts down to the night the names and contact details come off its registrations; the event itself stays until somebody deletes it.',
      },
      {
        path: '/door',
        target: 'page-title',
        title: 'Reception',
        body: 'A tab beside Registrations for whoever runs them, and a page of its own for whoever only works the door. The door on the day. Scan a ticket’s QR code or find the name, check people in, take a payment, register a walk-in. Somebody who has not paid yet brings their QR code up with “At the event? Show my code” on their registration page. Green buttons let somebody in; the blue one, Mark as paid, records their money without checking them in. Find lists whoever is still to check in; people already in, and cancelled registrations, are under their own headings below it, and a search looks through all of them. Whatever you press says so with Undo, and the row keeps the offer for ten minutes. The ⋯ on a registration has the rest, for whoever may sort out problems: correct an email address, add a note, apply a promo code, waive a payment or put it back to not paid, cancel a registration or put one back, and open their ticket. You are shown the buttons that are yours to press.',
      },
      {
        path: '/settings',
        target: 'settings:/settings/reception',
        title: 'Who works the door',
        body: 'Who works the door, and what each of them may press: check people in, take payments, register walk-ins, sort out problems — or look only. Somebody new starts with all four ticked, for every event; “Chosen events” keeps a person or a team to the events ticked for them. A door right is given once and holds every day, so whoever runs registrations can lock Reception between events: while it is locked the door’s rights give nothing, and nobody’s rights are changed.',
      },
      {
        path: '/families',
        target: 'page-title',
        title: 'Families',
        body: 'Its own entry in the menu, under People & Guests, straight after People. Every family the church has linked, and everybody who is not in one yet. Search for anybody, open their family and it is drawn out: everybody a circle, and a line between two people with what they are to each other written on it. The box under it links another account as their husband, wife, son, daughter, father, mother, brother or sister, or writes in somebody who is not on the app. Where the account being linked is still on the guest list, the same step can mark them a member there. “View all” draws the whole church on one page. Pinch the picture to make it bigger or smaller, or hold Ctrl and turn the wheel; with a mouse, anybody in it can be dragged to another place. The Owner’s and a Pastor’s, and whoever else the Owner gives “Link families”.',
      },
      {
        path: '/dbs',
        target: 'page-title',
        title: 'DBS Checks',
        body: 'A tab beside Volunteers, under People in the menu. Everybody’s DBS on one page: who is still to check, who has not given their certificate’s details, and who is verified. Filter by where they stand or search a name, and open one to see what a check needs and mark it verified. The Owner’s and a Pastor’s, and whoever else the Owner gives “Safeguarding details”.',
      },
      {
        path: '/expenses',
        target: 'page-title',
        title: 'Expense Claims',
        body: 'Money spent for the church, claimed back. A Team Head, Assisting Head, Admin or Pastor presses Raise a claim: what kind of claim it is (a category, like Gifts, Honorarium or Travel), how much, when, what for, the bank details to pay into, and photos or screenshots of the receipts (with none, why there isn’t one: a claim needs one or the other to be approved, unless its category expects no receipt, as an honorarium does) — for themselves, for somebody on their team who spent it, or for somebody on the guest list, like a visiting worship leader — whose email, if given, has them told as it is sent, approved and paid, with a link to a page that shows where it stands and needs no account — where they can check the name, the amount and their bank details, read the declaration, and Confirm (or say something isn’t right): the claim says whether they have, but paying it doesn’t wait for it. A claim that pays somebody — for a guest, or an Honorarium or Remuneration — is not sent until the tax declaration is ticked: whoever is paid is not employed by the church, the church takes no tax off it, and they tell HMRC themselves; for somebody else, show them the words and tick once they agree. The words are kept on the claim, and it cannot be approved without them. They see only their own claims and are told at each step. Whoever deals with claims sees every one, the ones waiting on them under To do: the accounts mark it checked and, once approved, Mark paid; the Pastor approves, rejects with a reason, and closes it once paid. Whoever approved a claim is not who pays it: somebody else presses Mark paid, so two people see every payment. Ask a question sends it back to whoever raised it until they answer; a change made to it then, after it was checked or approved, sends it back to be approved again. Nobody deals with a claim of their own. Everything is kept; the sort code and account number are wiped 30 days after payment. Whoever raised a claim can Withdraw it until it is approved, and whoever decides can Delete one until it is paid: after being asked, the claim goes to Recently deleted, at the foot of the page, with its receipts and its history — Undo puts it straight back, and Put back does for 30 days, unless the church has changed that — and then it is gone for good. A paid claim is the church’s record of money paid out, and is kept. Under each claim’s receipts a line says who has them by email — “Receipts emailed to Paul and you” — so you know before deleting that they are safe in somebody’s inbox; Email it to me sends you the claim and every receipt again, in case an email went astray; Preview PDF shows the claim as a document, and Download PDF saves it — its details, who checked, approved and paid it, the account, the declaration, its history, and every receipt on a page of its own — and every claims email carries the same PDF. Whoever deals with claims is told when its raiser changes it after it was sent, or adds a receipt, once in ten minutes at most. Export gives every claim as a spreadsheet for the accounts, with who checked, approved and paid each, the payment’s reference, and a second sheet adding up each category. Whoever decides claims keeps the categories, at the foot of the page: Edit one to rename it or answer its two questions (does it need a receipt; does it pay somebody for their time, which asks for the tax declaration), hide it, or add another; the accounts can put a claim under the right one. Under Email me about claims, add up to five addresses and every claims notification you get is emailed to each of them as well, set out with the claim’s details and its receipts attached the first time, and you get a copy of a claim you raise; Send a test checks it arrives.',
      },
      {
        path: '/diary',
        target: 'page-title',
        title: 'Pastor’s Diary',
        body: 'Under Pastoral Care in the menu, beside Call Requests. For whoever keeps a diary — a Pastor and the Admins out of the box — and the Owner: the week as hours down and days across. Drag down a day to choose a time (on a phone, press and hold first, then drag), or press a day’s date, and a sheet opens already filled in: mark it Free, Unavailable or an Appointment, make it repeat every day, every weekday, every week or every two weeks, until a date or with no end date, and say where. Time marked Unavailable cannot be asked for. Press anything in the diary to change it; one of a repeat asks which ones first — only this one, this one and every one after it, or every one of them — and Save and Delete both do what was chosen, so one Monday of a day off can be moved or taken out and the rest stay. Only the keeper, the Owner and the Admins see what is in it. Everybody else sees only the free time, in green, and taps it — or drags in it — to ask for a meeting: when, how (in person, by phone, by video) and what it is about. Time somebody else has asked for or been given shows in grey, with no name; choosing a time already asked for says so and offers up to three others. While a request waits, it shows its place in the queue — 1st, 2nd, 3rd, how many asked before, and whether one of them wants the same time. The keeper answers under “asking for your time”, in the order people asked: yes puts the meeting in the diary and blocks the time, and anybody else waiting on it is told it has gone. One request waiting at a time, two meetings booked ahead at most, from five minutes to two hours each, at least two hours ahead; whoever asked can cancel, and is told if the meeting moves. A deleted entry can be put back: Undo, or Recently deleted, for 30 days unless the church has changed that.',
      },
    ],
  },
  {
    key: 'leading',
    standing: 'lead',
    title: 'Leading a team',
    steps: [
      {
        path: '/rota',
        target: 'rota-assign',
        title: 'Build the rota',
        body: 'Give a role to each person who said they can serve. Borrowing somebody from another team needs their head’s approval.',
      },
      {
        path: '/availability',
        target: 'page-title',
        title: 'Chase the answers',
        body: 'The tracker shows who has not answered yet. Everybody who has not is reminded for you before answers close, and when they close you are told how your team answered and who did not. Remind somebody yourself with one tap, and approve a change somebody asks for after answers close.',
      },
      {
        path: '/checklists',
        target: 'ready-light',
        title: 'Ready for service',
        body: 'Each service is a card. Mark your team ready on the morning, and remind whoever has not finished their list. Both wait for the call time on the day: until then the switch and the button are there but held, and the card counts down to when they open.',
      },
      {
        path: '/rota',
        target: 'page-title',
        title: 'Call times',
        body: 'Set when your team is due in. Everybody on it gets a push when it changes, and you can remind them all with one tap. Whoever may set every team’s can set them all to one time at once.',
      },
      {
        path: '/clock-in',
        target: 'page-title',
        title: 'Who has arrived',
        body: 'Each team’s card shows who is in, and who is still to come. Anybody late for their call time is in red and first, and Arrivals, person by person, keeps each person’s last four weeks. Requests to be clocked in come to whoever answers them.',
      },
      {
        path: '/on-my-way',
        target: 'page-title',
        title: 'Arrivals',
        body: 'Under Attendance in the menu, beside Clock In. It lists everybody who pressed “On my way” on their Dashboard. Every team today, name by name: who is here, who is on the way and roughly when, who can’t make it, and who has said nothing. Only the times people gave, never where they are. Who may open it is set in Access & Privileges.',
      },
      {
        path: '/guest-pastors',
        target: 'page-title',
        title: 'Guest Pastors',
        body: 'Everybody who has come to minister, or is coming, for whoever keeps the directory (a Pastor and an Admin out of the box). Add a guest pastor, then a visit: its days and what for. Where you do not know the days yet, choose “Ask them”: the visit is added without days, and the form they are sent asks when they arrive and leave and gives the visit those days. A visit still to come has a link of its own — email it to them from the card, or copy it — and they fill in the church’s guest form with no account. It asks what the paper form asks, under the same headings: who they are and how to reach them (a phone number of any country, and up to two more: a WhatsApp number, an office, a home), when they would like to meet, arrival and departure and where from and to, travel and the help they need, where they stay, access, diet, and their confirmation, dated and signed. A returning pastor finds last time’s answers already in it. A form that came back on paper is filled in for them from the card (“Fill it in for them”), for a visit that is over as well; it says it is not signed, and their link opens with it for them to check and sign. You are told when it comes back, and it sits on that visit’s card, closed until you open it, beside your own notes, the services they spoke at, money and files. Adding somebody whose email or phone is already here opens the one that is there. A pastor removed from the directory goes with every visit of theirs into Recently removed, under the three dots at the top of this page, and so does a visit removed, which is also at the foot of their own page: Undo, or Put back, returns either as it was, the form and the files included, for 30 days unless the church has changed that; Delete for good takes it now. On each visit, “What they see of their visit” is what you have arranged: where they stay, who to call, travel and pickup, meals, anything else planned and a note; with the services they speak at, it shows on their own link, and “Email them the details” sends it written out. For a pastor you have not added, turn on the open registration link at the foot of the directory and share it: they fill in the same form themselves, wait in a list of their own until you approve them, and no email goes to the address they typed until then; replacing the link stops the old one at once. Two more tabs read the same directory another way. Timeline: every visit hanging off a rail by the day it began, newest first or oldest first, with the services they spoke at and what they were given, and today marked between what is to come and what is over; pick one pastor, a few, or Everybody, or open one pastor’s from “See as a timeline” on their page. Overview: who is here now and who is next, then the totals for all time or one year — what was given, visits, pastors, services spoken at and days hosted — what the money was for, the record year by year (press a year to see it alone), and each pastor’s own line, sorted as you choose. Paid expense claims for them are said beside the total, never added into it.',
      },
      {
        path: '/giving-records',
        target: 'page-title',
        title: 'Giving Records',
        body: 'The second tab on the Giving page. What was given, by whom, one tax year at a time, for whoever keeps the books (a Pastor and an Admin out of the box; a treasurer as you choose). Overview adds it up month by month, by fund and by how it came, and says what is still to do. Gifts to confirm, above Overview and Gifts while any wait: what givers have told the church they gave. None is on the records until you confirm it against PayPal or the bank, at what the money really was; “It is this one” ties it to a gift the statement already brought in, so nothing is counted twice; Not found turns it down with a reason the giver reads. Gifts: add one, or bring in a bank statement as a CSV, and lines carrying a giver’s reference (RIM-GRACEF-0042: the giver’s first name, the initial of their surname and their number) are matched to them; a line whose name and number are not the same giver’s waits to be matched by hand. Givers: everybody on the records, what they gave and whether they have a Gift Aid declaration; record one made on paper or out loud. One made out loud does not count until its written record has been sent: the giver’s sheet writes the record and takes the day it went. A giver living outside the UK is recorded with the address in full. Each declaration shows when it was last checked, and Check due after two years. A reference is made once from the name and stays; where the name has been put right since, the giver’s sheet offers Remake the reference, and the one they had still finds them on a statement. Gift Aid: make a claim for a period, download the rows for HMRC’s Charities Online, and mark it sent. Under it, Small donations: record each plate collection (cash, or contactless taps, of £30 or less, with no declaration), say when the cash was paid in, and the page says how much of the year can be claimed on, why not more, and the last day to claim; Make the claim gives the total to tell HMRC. Declarations: everybody who has made a Gift Aid declaration, with when and how it was made, the day it covers gifts from, and where it stands — in force, a written record still to send, a check due, or cancelled; To do narrows to the ones that need something, None lists the givers with no declaration, and Download as a spreadsheet has every one, the cancelled too. Press anybody to open their record. The list is the same whichever tax year is chosen.',
      },
      {
        path: '/departments',
        target: 'page-title',
        title: 'Your team’s page',
        body: 'Join requests land here for you to answer. Set the team’s roles and each role’s checklist, upload the handbook, and invite somebody straight onto the team. Under a role, make somebody permanent and they are on the rota for it by default. Anybody under 18 has “Under 18” beside their name.',
      },
      {
        path: '/settings/alerts',
        target: 'page-title',
        title: 'Send an Alert',
        body: 'Interrupt your team when something cannot wait. It goes to their phones, not just the board.',
      },
    ],
  },
  {
    key: 'running',
    standing: 'admin',
    title: 'Running the app',
    steps: [
      {
        path: '/settings',
        target: 'page-title',
        title: 'Settings',
        body: 'The church’s set-up lives here, room by room, in six groups. You see the rooms that are yours to enter.',
      },
      {
        path: '/settings',
        target: 'settings:/settings/access',
        title: 'Access & Privileges',
        body: 'Who can open each page, and who can do what. The box at the top finds any page, action, role, team or person and opens it where it is set. By page, the first tab, shows everything about one page together: who can open it and what each role may do there, with a picker beside each role. Then by role, by team, or one person at a time, down to keeping one person from one thing. Giving or blocking by name opens a list of every right under the area it belongs to, to search and tick as many as are wanted. Every row is the church’s to change, and the database enforces what is chosen. Two of them are a Pastor’s private comments on a session of the running order: who may write one, and who reads them — the Admins and the Owner out of the box, never the team.',
      },
      {
        path: '/settings',
        target: 'settings:/settings/general',
        title: 'General',
        body: 'The church’s time zone, the bell, and how many days a deleted claim, call request, diary entry, guest pastor or visit can be put back (30 out of the box): the settings that belong to no one page. And what the church says about itself on the page that tells people what is kept about them: who to ask, where to write, and anything in its own words.',
      },
      {
        path: '/settings',
        target: 'settings:/settings/pages',
        title: 'Page by Page',
        body: 'Every page’s clocks and what it keeps — when answers close, when checklists open, how long things stay — and who may do what on it, team by team.',
      },
      {
        path: '/settings',
        target: 'settings:/settings/menu',
        title: 'Menu',
        body: 'Arrange the More menu for everybody: the order, the groups.',
      },
      {
        path: '/settings',
        target: 'settings:/settings/onboarding',
        title: 'Onboarding',
        body: 'One table of who has set up what: their details, this tour, location, the app installed, notifications. Ask whoever has something left to finish it, and send this tour to anybody, everyone at once or a few. It opens for them the next time they open the app.',
      },
      {
        path: '/settings',
        target: 'settings:/settings/clock-in',
        title: 'Clock in',
        body: 'Where the church is, how close counts, how long after a call time is late, when the reminder goes, and who answers requests to be clocked in. Fix or add anybody’s time on the Clock In page.',
      },
      {
        path: '/volunteers',
        target: 'people-invite',
        title: 'Volunteers',
        body: 'Everybody with an account. The box at the top finds somebody by name, by team, or by what they are (Admin, Pastor, on no team), and looks through the guest list as well: the Guests card further down opens on whoever it finds there, and has a box of its own. “+ Add guest” beside its heading opens the form to add somebody. Invite people, make somebody a Head or an Admin, and export everything that is known about everybody to a spreadsheet. Block stops an account without removing it, and Unblock puts everything back. Each card says how old the person is, and “Under 18” beside the name where they are. A person’s name, or “Full profile” under it, opens everything on record about them on one page: who they are, how to reach them, their address, teams, rota, family, status in the UK and DBS, and their account. Each part is there only for whoever already holds the right to it. Family on a person’s card links them to their husband or wife, children or parents on the app, with nobody having to confirm, and writes in the ones who are not on the app yet. When a guest joins the app, “Now a member” on the guest list links their account, and where they were also written into a family it offers to link them there in the same step.',
      },
      {
        path: '/departments',
        target: 'page-title',
        title: 'Teams',
        body: 'Create a team, name its head, and set what it looks after.',
      },
      {
        path: '/',
        target: 'account',
        title: 'Preview as',
        body: 'From your account menu, press “Preview as” to see the app as somebody else would: a Church Member; a Team Member, Team Coordinator, Assisting Head or Head of a team you pick; Overwatch; a Pastor. The pages, the menu and the buttons are theirs. The data is still read as you, and anything you save is saved for real.',
      },
    ],
  },
  {
    key: 'owner',
    standing: 'owner',
    title: 'The Owner’s keys',
    steps: [
      {
        path: '/volunteers',
        target: 'people-export',
        title: 'The contact book',
        body: 'Only you see email addresses, phone numbers and households, on the page and in the export; visa and DBS details are yours and a Pastor’s. The DBS button on each card says where that person stands, opens what a check needs, and is where you mark it verified once you have seen the certificate. You can mark your own, too.',
      },
      {
        path: '/volunteers',
        target: 'page-title',
        title: 'Ownership',
        body: 'Only you can take Admin away from somebody, and only you can hand the app to somebody else. Both are on a person’s row.',
      },
      {
        path: '/feedback',
        target: 'page-title',
        title: 'Everyone’s feedback',
        body: 'What people tell the app lands with you, to answer or to mark done.',
      },
      {
        path: '/',
        target: 'account',
        title: 'Preview as an Admin',
        body: '“Preview as” has one more for you: an Admin, without the Owner’s keys.',
      },
      {
        path: '/settings',
        target: 'settings:/settings/notices',
        title: 'App Notices',
        body: 'Put a line at the top of every page for everybody: information, a warning, or maintenance. A maintenance notice can close the app for a time; out of the box, Admins keep working while it is closed.',
      },
      {
        path: '/settings',
        target: 'settings:/settings/health',
        title: 'App Health',
        body: 'What has gone wrong, so you hear it from the app and not from somebody on Sunday: errors on people’s devices, timed jobs and notifications that failed.',
      },
      {
        path: '/settings',
        target: 'settings:/settings/logo',
        title: 'The app’s mark',
        body: 'The logo at the top of every page, and the icon of the app installed on people’s phones.',
      },
      {
        path: '/settings',
        target: 'settings:/settings/video',
        title: 'Video tutorial',
        body: 'Put a link to a video walkthrough here, and everybody gets Video tutorial in their account menu. Without one, the menu does not show it.',
      },
      {
        path: '/checklists',
        target: 'page-title',
        title: 'Check all',
        body: 'Each open half of a role’s checklist has Check all, which ticks every item up to Sign-off at once. It is yours alone until you give it to others in Access & Privileges.',
      },
      {
        path: '/settings',
        target: 'settings:/settings/data',
        title: 'Erase Data',
        body: 'The one that empties the diary. It asks twice, and it is yours alone until you give it to somebody in Access & Privileges.',
      },
    ],
  },
]

export const TOUR_CHAPTER_KEYS = TOUR_CHAPTERS.map((c) => c.key)

/** The tour's view of somebody: the page standing, with the Owner on top. */
export function tourStandingOf(who: { isOwner: boolean; standing: Standing }): TourStanding {
  return who.isOwner ? 'owner' : who.standing
}

/** Every chapter of this standing and the standings below it, in order. */
export function chaptersFor(standing: TourStanding): TourChapter[] {
  const rank = TOUR_LADDER.indexOf(standing)
  return TOUR_CHAPTERS.filter((c) => TOUR_LADDER.indexOf(c.standing) <= rank)
}

/** The room a step is about, when it is about one: its page, or the hall tile it points at. */
function roomOf(step: TourStep): string | null {
  if (step.target?.startsWith('settings:')) return step.target.slice('settings:'.length)
  if (step.path.startsWith('/settings/')) return step.path
  return null
}

/**
 * The steps of a chapter this person would actually see: on pages they
 * may open, in rooms they may enter, and true of them.
 */
/** Where a step is shown to this person: inside the page it is reached from, when that is open to them. */
export function placeOf(step: TourStep, ctx: Pick<TourContext, 'canOpen'>): string {
  return step.at && ctx.canOpen(step.at.split('?')[0]) ? step.at : step.path
}

export function stepsOf(chapter: TourChapter, ctx: TourContext): TourStep[] {
  return chapter.steps.filter((s) => {
    if (!ctx.canOpen(s.path)) return false
    const room = roomOf(s)
    if (room && !ctx.roomOpen(room)) return false
    return !s.when || s.when(ctx)
  })
}

/** What has been seen: chapter key -> when, as the database stores it. */
export type SeenChapters = Record<string, string>

/**
 * The chapters still owed: never seen, or seen before the tour was last
 * sent to this person.
 */
export function dueChapters(
  chapters: TourChapter[],
  seen: SeenChapters,
  pushedAt: string | null | undefined,
): TourChapter[] {
  const since = pushedAt ? Date.parse(pushedAt) : null
  return chapters.filter((c) => {
    const at = seen[c.key]
    if (!at) return true
    return since !== null && Date.parse(at) < since
  })
}

/* ---- The one tour that can be running ---- */

export interface TourRun {
  /** Increments each time one starts, so the engine starts afresh. */
  id: number
  chapters: TourChapter[]
  /** Started by the app because it was due, or by the person asking. */
  mode: 'auto' | 'manual'
}

let run: TourRun | null = null
let nextId = 1
const listeners = new Set<(run: TourRun | null) => void>()

const emit = () => {
  for (const listener of listeners) listener(run)
}

export function startTour(chapters: TourChapter[], mode: TourRun['mode']): void {
  if (chapters.length === 0) return
  run = { id: nextId++, chapters, mode }
  emit()
}

export function endTour(): void {
  run = null
  emit()
}

export function currentTour(): TourRun | null {
  return run
}

export function subscribeTour(listener: (run: TourRun | null) => void): () => void {
  listeners.add(listener)
  listener(run)
  return () => {
    listeners.delete(listener)
  }
}
