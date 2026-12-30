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

/**
 * The most a step may say, in words. The Owner, 11 December 2026, of a step that
 * had grown to 358 words as features were added and filled a phone: "these
 * update messages should never be so long. Add it to the rule. Because it's too
 * much". A step says what the page is for and the one or two things to press;
 * the rest is the page's own to say. `tour.test.ts` holds every step to this.
 */
export const TOUR_STEP_WORDS = 60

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
        body: 'Your profile, how the app looks, this tour again whenever you want it, and sign out. The green sign after your name says you are online. Anybody else’s name has one too, wherever it appears: green while they are using the app, a grey ring when they are not.',
      },
      {
        path: '/',
        target: 'page-title',
        title: 'The dashboard',
        body: 'First, anything waiting on you, under the page it belongs to; shut it and a red bar says how many. Then small tiles: your sessions, call time, who is here, the weather. Tap one to open it. Below, Next service with its countdown, then Upcoming services. While one runs, its card says what is on now.',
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
        body: 'Services, on the Calendar, is where services are planned. Open one for its running order: each session, who takes it, who stands in and who translates. Add sessions from Add a session. A session’s ⋯ duplicates it; the service’s ⋯ saves a template. Team rotas, at the foot, shows the rotas of the teams you choose.',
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
        body: 'When the church asks a question, it lands here. Tap an option, or write your answer when it asks for your own words. A clock on each says how long until it is deleted. Share hands somebody the link to that poll.',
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
        body: 'First your own reference: type it every time you send a tithe or an offering by bank, so the church knows it is yours. Then how to give, a Gift Aid declaration if you pay UK tax, and what the church has recorded. Given already? Press “Tell the church about a gift”; it shows once confirmed.',
      },
      {
        path: '/prayer',
        target: 'page-title',
        title: 'Prayer Requests',
        body: 'Ask the church to pray, or ask privately: the pastors, the Admins and the Owner read those, and anybody they ask to pray. Press Praying or Prayed on somebody’s request, and when a prayer is answered, share the testimony.',
      },
      {
        path: '/calls',
        target: 'page-title',
        title: 'Call Requests',
        body: 'For when you need to talk to the Pastor and cannot get through. Press Ask for a call: what it is about, the number to ring, how soon, and the best times. The Pastor is told at once, and takes it or hands it to somebody, who reports back after calling. Yours is here to follow.',
      },
      {
        path: '/feedback',
        target: 'page-title',
        title: 'Feedback',
        body: 'Something wrong with the app, or something you wish it did? Tell the people who run it.',
      },
      {
        path: '/church-feedback',
        target: 'page-title',
        title: 'Church Feedback',
        body: 'Say what is good at church, and what could be better. Put your name to it, or send it as anonymous: then only the Owner of the app can see it was you. Any reply shows here.',
      },
      {
        path: '/settings/profile',
        target: 'page-title',
        title: 'Your profile',
        body: 'Your name, birthday and anniversary, your DBS and visa, your address and family, and who to ring for you in an emergency. Everybody is asked for these, and changes save on their own. One name only? Tick the box under your name. A DBS check has a card with its own Save.',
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
        body: 'The rest of the app belongs to the teams: the rota, the checklists, the boards. Ask to join yours and its head will let you in. Service teams are on the rota; church teams do the rest of church life.',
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
        body: 'The first of three pages for your Sunday; Team Rota and Checklists follow. One tap per service, for each team you are on. Answers close ahead of the service, and each service says when. Your head builds the rota from them.',
      },
      {
        path: '/rota',
        target: 'page-title',
        title: 'Team Rota',
        body: 'Who is doing what. Call times, at the top, says when your own teams are due; press it for every team. Yours is on your Dashboard too, and comes to your phone on Saturday evening. If a role is yours permanently, you are on the rota without being asked, unless you cannot serve.',
      },
      {
        path: '/',
        target: 'page-title',
        title: 'Your sessions',
        body: 'If you are put on a session of a service, to lead it, stand in or translate, it is first on your Dashboard and your phone tells you. Each service has its own block, with your sessions, their times, who else is on them, and what to do when there is something to say.',
      },
      {
        path: '/',
        target: 'clock-in',
        title: 'Clock in when you arrive',
        body: 'On a service day, press Clock in on the dashboard when you get to church. Your phone is read once, and you are marked Present on your teams. If it will not let you, ask to be clocked in. Before then, On my way tells your team roughly when: only the time is kept, never where you are.',
      },
      {
        path: '/checklists',
        target: 'page-title',
        title: 'Checklists',
        body: 'Your role’s list for the day, in three parts: before, during and after the service. Press a part to open it. It opens for ticking at your call time, and packing up stays until it is signed off. Done is yours to tick; your Head or Team Coordinator checks it, then somebody signs it off.',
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
        body: 'Two tabs: the teams that serve at services, and the church’s other teams, like the office and food. Your team’s page has its roster, its handbook and the kit it looks after. Other teams’ pages show who is on them.',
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
        body: 'The service’s clock, large: how long the session has left, green, then amber, then red as the end comes, and past zero how far over it is running. It follows the Service Planner as the running order changes. Under it, how long until the service starts, or the next one does.',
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
        body: 'The tab beside the board. Each team has its own room. The Admins and Overwatch can read it too.',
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
        body: 'Events anybody can sign up for from a link, no account needed: tickets, promo codes and invite links, an agenda, who has paid and who was checked in. Filter the list by status or payment method, as cards or a table. Anything pressed by accident has Undo for ten minutes.',
      },
      {
        path: '/door',
        target: 'page-title',
        title: 'Reception',
        body: 'The door on the day, a tab beside Registrations or a page of its own. Scan a ticket’s QR code or find the name, check people in, take a payment, register a walk-in. Green lets somebody in; blue records their money only. Whatever you press has Undo, and you are shown only the buttons that are yours.',
      },
      {
        path: '/settings',
        target: 'settings:/settings/reception',
        title: 'Who works the door',
        body: 'Who works the door, and what each may press: check people in, take payments, register walk-ins, sort out problems, or look only. “Chosen events” keeps a person or a team to the events ticked. Whoever runs registrations can lock Reception between events without changing anybody’s rights.',
      },
      {
        path: '/families',
        target: 'page-title',
        title: 'Families',
        body: 'Every family the church has linked, and everybody not in one yet. Search for anybody and their family is drawn out, with what each is to the other. The box under it links another account, or writes in somebody not on the app. “View all” draws the whole church. For the Owner, a Pastor, Admins, and whoever holds “Link families”.',
      },
      {
        path: '/dbs',
        target: 'page-title',
        title: 'DBS Checks',
        body: 'A tab beside Volunteers. Everybody’s DBS on one page: who is still to check, who has not given their certificate’s details, and who is verified. Filter or search, and open one to mark it verified. For the Owner, a Pastor, Admins, and whoever holds “Safeguarding details”.',
      },
      {
        path: '/expenses',
        target: 'page-title',
        title: 'Expense Claims',
        body: 'Money spent for the church, claimed back. Anybody on a team presses Raise a claim: items with receipts, or journeys by the mile, and where to pay. An approver for that category comes first, then your Team Head and a final approver. Press a claim to open it, and Share to send somebody its link.',
      },
      {
        path: '/purchases',
        target: 'page-title',
        title: 'Purchase Requests',
        body: 'Ask for something to be bought, or turn a wish from your team’s inventory into a request. Add other links worth a look. Your Team Head checks the price, a Secondary Approver approves it, and the Purchasing Team buys it. Share sends somebody its link. Paid with your own money? Claim it back from the request.',
      },
      {
        path: '/church-card',
        target: 'page-title',
        title: 'Church Card Tracker',
        body: 'Who has the church’s bank card. To hand it over, press Scan their code or Search by name and say what it is for: it is theirs once they say yes. Show my code is for being given it. Whoever keeps the tracker has the record, how long it is kept, and who can use the card.',
      },
      {
        path: '/newcomers',
        target: 'page-title',
        title: 'Register newcomers',
        body: 'For somebody new to the church. Press Start registration and hand your phone over: they fill in the form, are welcomed, and hand it back, ready for the next person. With the QR code on, they can use their own phone. Whoever keeps the list sets the welcome words and the consent wording here.',
      },
      {
        path: '/newcomers-day',
        target: 'page-title',
        title: 'Newcomers by day',
        body: 'The By day tab, for whoever may see it. Everybody who registered on one day, opening on today. The arrows go to the day before or after that somebody registered on, or choose any day. Press a name for what they gave. Nothing here can be searched, exported or changed.',
      },
      {
        path: '/newcomers-list',
        target: 'page-title',
        title: 'Newcomers list',
        body: 'The Full list tab, for whoever may see it. Everybody who has registered: search by name, phone or email, filter by day or how they heard, and press a name for everything they gave. Export to Excel. Whoever keeps the list can add, change, remove and import people.',
      },
      {
        path: '/staff-rota',
        target: 'page-title',
        title: 'Church Staff Rota',
        body: 'For a Pastor and the Owner. Add the church’s staff, then press a name to open their week: plan it, and put down holidays and sick days. Fill in what was worked, or press Worked as planned, then sign the week off. Shut, a line says the hours. Copy last week’s plan, and export the time sheets.',
      },
      {
        path: '/diary',
        target: 'page-title',
        title: 'Pastor’s Diary',
        body: 'Under Pastoral Care, beside Call Requests. Whoever keeps a diary sees the week as hours down and days across: drag down a day, or press a date, to mark time Free, Unavailable or an Appointment, once or repeating. Everybody else sees only the free time, in green, and taps it to ask for a meeting.',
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
        body: 'Each team’s bar shows who said yes, maybe or no, with the names still to answer under it. They are reminded for you before answers close, and when they close you are told who did not answer. Remind somebody yourself with one tap, and approve a change somebody asks for after answers close.',
      },
      {
        path: '/checklists',
        target: 'ready-light',
        title: 'Ready for service',
        body: 'Each service is a card. Mark your team ready on the morning, and remind whoever has not finished their list. Both wait for the call time on the day: the switch is held and the reminder is not there until then, and the card counts down to when they come.',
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
        body: 'Beside Clock In, under Attendance. Everybody who pressed “On my way”: every team today, name by name, who is here, who is on the way and roughly when, who can’t make it, and who has said nothing. Only the times people gave, never where they are.',
      },
      {
        path: '/guest-pastors',
        target: 'page-title',
        title: 'Guest Pastors',
        body: 'Everybody who has come to minister, or is coming, for whoever keeps the directory. Add a guest pastor, then a visit; a visit still to come has a link to send them, and they fill in the church’s guest form with no account. Timeline and Overview show every visit and what was given. Recently removed is under the three dots.',
      },
      {
        path: '/giving-records',
        target: 'page-title',
        title: 'Giving Records',
        body: 'The second tab on the Giving page, for whoever keeps the books. What was given, by whom, one tax year at a time: add a gift by hand or import a bank statement, confirm what givers say they gave, and see who has made a Gift Aid declaration. The Gift Aid tab makes the claim for HMRC.',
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
        body: 'The one place to change who can open each page and who can do what. The box at the top finds any page, action, role, team or person. By page opens a page to its level, a table of every role, and each team’s own rules. By role, By team and By person read the same rules another way.',
      },
      {
        path: '/settings',
        target: 'settings:/settings/general',
        title: 'General',
        body: 'The settings that belong to no one page: the church’s time zone, the bell, how long a message stays on screen, and how many days something deleted can be put back (30 out of the box). And what the church says about itself on the page that tells people what is kept about them.',
      },
      {
        path: '/settings',
        target: 'settings:/settings/pages',
        title: 'Page by Page',
        body: 'Every page’s own settings: when answers close, when checklists open, how long things are kept, what the page shows. Each page says who opens it, with a link to change that in Access & Privileges.',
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
        title: 'Clock In',
        body: 'Where the church is, how close counts, how long after a call time is late, when the reminder goes, and who answers requests to be clocked in. Fix or add anybody’s time on the Clock In page.',
      },
      {
        path: '/volunteers',
        target: 'people-invite',
        title: 'Volunteers',
        body: 'Everybody with an account. The box at the top finds somebody by name, team or what they are, and looks through the guest list too. Invite people, or export to a spreadsheet. A name opens their full profile; the rest of a card, behind its arrow on a phone, makes somebody a Head or an Admin, or blocks them.',
      },
      {
        path: '/volunteers',
        target: 'people-export',
        title: 'Email an export',
        body: 'Every export ends the same way: download the file, or type an address or several and email it. Over 10 MB it can only be downloaded. Send it only to people who should have what is in it.',
      },
      {
        path: '/departments',
        target: 'page-title',
        title: 'Teams',
        body: 'Team setup makes a team: a service team, on the rota, or a church team, like the office. It also makes a group, one name with several teams under it. A team’s card renames it, changes its kind and opens “What it may do”; its head is named on its page.',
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
        body: 'You and your Admins see email addresses, phone numbers and households, on the page and in the export; a Pastor sees visa and DBS details too. The DBS button on each card says where that person stands, opens what a check needs, and is where you mark it verified once you have seen the certificate. You can mark your own.',
      },
      {
        path: '/volunteers',
        target: 'page-title',
        title: 'Ownership',
        body: 'You and your Admins can take Admin away from somebody; keep it to yourself in Access & Privileges. While an account is an Admin’s, only you can remove or block it. Only you can hand the app to somebody else. All are on a person’s row.',
      },
      {
        path: '/feedback',
        target: 'page-title',
        title: 'Everyone’s feedback',
        body: 'What people tell the app lands with you, to answer or to mark done.',
      },
      {
        path: '/church-feedback',
        target: 'page-title',
        title: 'Everyone’s church feedback',
        body: 'What people say about the church, to answer or mark as dealt with. You see who sent every one, with an Anonymous tag on those who asked for it. Your Admins read them too, without the names on those.',
      },
      {
        path: '/',
        title: 'Settings on every page',
        body: 'At the foot of each page is a card only you see. Open it for who may open that page, who may do each thing on it, and its settings. It is the same as in Settings, and saves the same. Give it to others in Access & Privileges.',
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
        target: 'settings:/settings/look',
        title: 'App Look',
        body: 'Choose how the app looks for everybody, from nine looks. Tap one to try it on your own screen, then save it for the church. Only you can change it. Somebody who chose a look of their own in Appearance keeps it.',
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
        path: '/settings',
        target: 'settings:/settings/documentation',
        title: 'Documentation',
        body: 'Everything about the app written down, with a search: every page and who may do what, every email, what is kept and what clears itself, and the database. Only you can open it.',
      },
      {
        path: '/checklists',
        target: 'page-title',
        title: 'Check all',
        body: 'One press ticks every open line up to Sign-off: for one part of a list, a whole team, or every team at a service, which asks first. You and your Admins have it; give it to others, or take it away, in Access & Privileges.',
      },
      {
        path: '/settings',
        target: 'settings:/settings/data',
        title: 'Erase Data',
        body: 'The one that empties the diary. It asks twice. Your Admins have it too, until you take it away in Access & Privileges.',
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
  /**
   * Started by the app because it was due, or by the person asking; or a
   * guide to one job, from a page's own "How it works" button (lib/guides):
   * walked the same way, never marked on the account, and there every time.
   */
  mode: 'auto' | 'manual' | 'guide'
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
