import type { TourChapter } from './tour'

/*
 * Guides: one job, walked through on the page it is done on.
 *
 * The Owner, 21 December 2026, of expense claims: "show a HOW TO DO button
 * or something which takes them through how they can raise the expense
 * claims etc. you could do it like we do the tour if possible so that they
 * can visually see things". So a guide is drawn by the tour (components/
 * Tour, mode 'guide'): it goes to the place, dims the rest and points. It
 * is not a chapter of the tour: it is started from the page's own "How it
 * works" button, is never marked on the account, and is there every time.
 *
 * A step that points inside a form names the address that opens the form
 * (`at`, with `?guide=…`), and the page opens it for as long as the guide
 * is on: nothing is typed, sent or saved by being shown round.
 *
 * Each step is held to the tour's own length (TOUR_STEP_WORDS), and every
 * target to a `data-tour` mark that is really on the page (guides.test).
 */

/** The address that shows the claim form to a guide, with nothing in it. */
export const CLAIM_GUIDE_FORM = '/expenses?guide=raise'

/** Raising an expense claim, from "who is owed" to "what happens next". */
export const EXPENSE_CLAIM_GUIDE: TourChapter = {
  key: 'guide-expense-claim',
  standing: 'church',
  title: 'How to raise a claim',
  steps: [
    {
      path: '/expenses',
      at: CLAIM_GUIDE_FORM,
      target: 'claim-owed',
      title: 'Whose claim it is',
      body: 'Start with the team the spending was for, and who the money goes back to. That is you, unless you choose somebody on your team or a guest. If the church card paid, choose Church card. If you don’t want it back, choose Self sponsored.',
    },
    {
      path: '/expenses',
      at: CLAIM_GUIDE_FORM,
      target: 'claim-items',
      title: 'What you spent',
      body: 'One item is one thing you paid for: the kind of spending, the amount in pounds, the date, and a few words on what it was for.',
    },
    {
      path: '/expenses',
      at: CLAIM_GUIDE_FORM,
      target: 'claim-receipts',
      title: 'The receipt',
      body: 'Add a photo or a screenshot of the receipt. If there isn’t one, the form asks why, like “paid cash at a market stall”. A claim needs one or the other before it can be approved.',
    },
    {
      path: '/expenses',
      at: CLAIM_GUIDE_FORM,
      target: 'claim-add',
      title: 'More than one thing',
      body: 'Add another item puts a second purchase on the same claim. Add a journey is for miles driven for the church: give the miles, and the amount is worked out at the church’s rates. A journey needs no receipt.',
    },
    {
      path: '/expenses',
      at: CLAIM_GUIDE_FORM,
      target: 'claim-bank',
      title: 'Where to pay it',
      body: 'The account the money is paid into. It is not asked for when the church card paid or it is self sponsored. Only you and whoever deals with claims see it, and the sort code and account number are wiped 30 days after it is paid or turned down.',
    },
    {
      path: '/expenses',
      at: CLAIM_GUIDE_FORM,
      target: 'claim-confirm',
      title: 'Confirm it is true',
      body: 'Tick to say the money was spent on church business and is not being claimed anywhere else. The claim keeps who ticked it, and when.',
    },
    {
      path: '/expenses',
      at: CLAIM_GUIDE_FORM,
      target: 'claim-send',
      title: 'Send it',
      body: 'Send the claim. If something is missing, the form lists what to put right, and tapping a line takes you to it. Cancel leaves nothing behind.',
    },
    {
      path: '/expenses',
      target: 'claims-yours',
      title: 'Then it is approved and paid',
      body: 'Your claim shows here with what it waits for. Press it to open it and see who it goes to: whoever approves that category first, your Team Head, a final approver, then it is paid. You are told at each step. If somebody asks a question, answer it there. You can change it there until it is approved.',
    },
  ],
}
