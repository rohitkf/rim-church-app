import { describe, expect, it } from 'vitest'
import { FORM_PATH } from './guestPastors'

/*
 * Emails to a guest pastor about a visit (0366): which ids a call carries,
 * what each says, and the link to their form.
 *
 * The function's own file, found by pattern rather than named in an
 * import, for the reason pushBatch.test.ts gives.
 */
interface Facts {
  name: string
  occasion: string | null
  from: string | null
  to: string | null
  token: string
  by: string | null
  returning: boolean
  plan?: Record<string, string> | null
  talks?: { on: string; name: string; time?: string; topic?: string }[] | null
}
type Kind = 'invite' | 'reminder' | 'received' | 'plan'
interface Guest {
  guestIdsFrom: (body: unknown) => string[]
  guestFormLink: (site: string, token: string) => string
  visitDays: (from: string, to: string) => string
  guestEmail: (kind: Kind, f: Facts, site: string, church: string) => { subject: string; text: string; html: string }
}
const [guest] = Object.values(import.meta.glob('../../../supabase/functions/push-notify/guestPastor.ts', { eager: true })) as Guest[]

const facts: Facts = { name: 'Pastor Godlee <Cherian>', occasion: 'Anniversary weekend', from: '2027-06-05', to: '2027-06-07', token: 'a'.repeat(32), by: 'Ada Admin', returning: false }
const SITE = 'https://church.example/'

describe('a guest pastor’s emails', () => {
  it('takes only the ids the database sends, as guest pastor emails', () => {
    const id = '00000000-0000-4000-8000-000000000001'
    expect(guest.guestIdsFrom({ guest_pastor: [id, id.toUpperCase(), 'nope', 3] })).toEqual([id])
    expect(guest.guestIdsFrom({ payee: [id] })).toEqual([])
    expect(guest.guestIdsFrom(null)).toEqual([])
  })

  it('links to the form where the app serves it', () => {
    expect(guest.guestFormLink(SITE, facts.token)).toBe(`https://church.example${FORM_PATH}/${facts.token}`)
  })

  it('says the days of a visit as a sentence has them', () => {
    expect(guest.visitDays('2027-06-05', '2027-06-05')).toBe('5 June 2027')
    expect(guest.visitDays('2027-06-05', '2027-06-07')).toBe('5 to 7 June 2027')
    expect(guest.visitDays('2027-05-30', '2027-06-02')).toBe('30 May to 2 June 2027')
    expect(guest.visitDays('2026-12-30', '2027-01-02')).toBe('30 December 2026 to 2 January 2027')
  })

  it('invites with the link, what the visit is, and who is arranging it', () => {
    const mail = guest.guestEmail('invite', facts, SITE, 'Grace Church')
    expect(mail.subject).toBe('Grace Church: your visit, 5 to 7 June 2027')
    expect(mail.text).toContain('Dear Pastor Godlee <Cherian>,')
    expect(mail.text).toContain('Anniversary weekend, 5 to 7 June 2027')
    expect(mail.text).toContain(`Fill in the form: https://church.example/guest-form/${facts.token}`)
    expect(mail.text).toContain('Ada Admin at Grace Church is arranging your visit')
    expect(mail.text).not.toContain('last time')
  })

  it('tells a returning pastor that last time’s answers are in it', () => {
    expect(guest.guestEmail('invite', { ...facts, returning: true }, SITE, 'Grace Church').text).toContain('What you told us last time is already filled in')
  })

  it('reminds, and thanks, each under its own subject', () => {
    expect(guest.guestEmail('reminder', facts, SITE, 'Grace Church').subject).toBe('Grace Church: a reminder about your visit, 5 to 7 June 2027')
    const thanks = guest.guestEmail('received', { ...facts, by: null }, SITE, 'Grace Church')
    expect(thanks.subject).toBe('Grace Church: thank you, we have your details')
    expect(thanks.text).toContain('Change my details: https://church.example/guest-form/')
  })

  // A visit added by asking them for the days (0368): there are none to name yet.
  it('asks for the days where the visit has none, and names no days it does not have', () => {
    const asked = { ...facts, from: null, to: null }
    const invite = guest.guestEmail('invite', asked, SITE, 'Grace Church')
    expect(invite.subject).toBe('Grace Church: your visit')
    expect(invite.text).toContain('(Anniversary weekend)')
    expect(invite.text).toContain('the days you can come')
    expect(invite.text).not.toMatch(/null|undefined|NaN/)
    const reminder = guest.guestEmail('reminder', { ...asked, occasion: null }, SITE, 'Grace Church')
    expect(reminder.subject).toBe('Grace Church: a reminder about your visit')
    expect(reminder.text).toContain('the days you are coming first')
    // Nothing to put in brackets: no empty pair is left behind.
    expect(reminder.text).not.toContain('()')
    expect(reminder.text).not.toMatch(/null|undefined|NaN/)
  })

  it('never puts a name into the page as markup', () => {
    const { html } = guest.guestEmail('invite', facts, SITE, 'Grace Church')
    expect(html).toContain('Pastor Godlee &lt;Cherian&gt;')
    expect(html).not.toContain('<Cherian>')
  })

  // What the church has arranged (0384): every part in the email itself, in the order somebody arriving needs them.
  it('writes out the visit as arranged: when they speak, where they stay, who to call, and the rest', () => {
    const mail = guest.guestEmail(
      'plan',
      {
        ...facts,
        talks: [{ on: '2027-06-06', name: 'English Service', time: '10:30', topic: 'Faith that works' }, { on: '2027-06-06', name: 'Youth evening' }],
        plan: { stay: 'The Grange Hotel\n4 Mill Lane', contact_name: 'Ada Admin', contact_phone: '07700 900111', travel: 'Kofi meets you at Arrivals <gate 4>', note: 'Welcome' },
      },
      SITE,
      'Grace Church',
    )
    expect(mail.subject).toBe('Grace Church: the details of your visit, 5 to 7 June 2027')
    expect(mail.text).toContain('When you are speaking\nSunday 6 June 2027, 10:30: English Service (Faith that works)\nSunday 6 June 2027: Youth evening')
    expect(mail.text).toContain('Where you are staying\nThe Grange Hotel\n4 Mill Lane')
    expect(mail.text).toContain('Who to call\nAda Admin, 07700 900111')
    expect(mail.text).toContain('From the church\nWelcome')
    // Nothing headed that has nothing in it.
    expect(mail.text).not.toContain('Meals')
    expect(mail.text).toContain(`See your visit: https://church.example/guest-form/${facts.token}`)
    // What somebody typed is text, never markup.
    expect(mail.html).toContain('Kofi meets you at Arrivals &lt;gate 4&gt;')
    expect(mail.html).not.toContain('<gate 4>')
  })
})
