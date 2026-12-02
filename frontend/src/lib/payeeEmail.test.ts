import { describe, expect, it } from 'vitest'

/*
 * Emails to a guest about their expense claim (0358): which ids a call
 * carries, what each step says, and the link to the status page — never on
 * a withdrawn claim, which has none.
 *
 * The function's own file, found by pattern rather than named in an
 * import, for the reason pushBatch.test.ts gives.
 */
interface Facts {
  number: number
  payee: string
  raised_by: string
  amount: string
  what_for: string
  token: string
  account_last4: string
}
type Kind = 'sent' | 'approved' | 'paid' | 'not_approved' | 'withdrawn'
interface Payee {
  payeeIdsFrom: (body: unknown) => string[]
  statusLink: (site: string, token: string) => string
  payeeEmail: (kind: Kind, f: Facts, site: string, church: string, pdf?: boolean) => { subject: string; text: string; html: string }
}
const [payee] = Object.values(import.meta.glob('../../../supabase/functions/push-notify/payee.ts', { eager: true })) as Payee[]

const facts: Facts = {
  number: 17,
  payee: 'Pastor Godlee Cherian',
  raised_by: 'Hana Head',
  amount: '£150.00',
  what_for: 'Honorarium for preaching <at> the anniversary',
  token: 'a'.repeat(32),
  account_last4: '4321',
}
const SITE = 'https://church.example/'

describe('a guest’s claim emails', () => {
  it('takes only the ids the database sends, as guest emails', () => {
    const id = '00000000-0000-4000-8000-000000000001'
    expect(payee.payeeIdsFrom({ payee: [id, id.toUpperCase(), 'nope', 3] })).toEqual([id])
    expect(payee.payeeIdsFrom({ ids: [id] })).toEqual([])
    expect(payee.payeeIdsFrom(null)).toEqual([])
  })

  it('links to the status page, which needs no account', () => {
    expect(payee.statusLink(SITE, facts.token)).toBe(`https://church.example/claim/${facts.token}`)
    const mail = payee.payeeEmail('sent', facts, SITE, 'Grace Church')
    expect(mail.subject).toBe('Grace Church: your expense claim for £150.00 — sent')
    expect(mail.text).toContain('Dear Pastor Godlee Cherian,')
    expect(mail.text).toContain('Hana Head has sent an expense claim for you.')
    expect(mail.text).toContain('Please check the name, the amount and your bank details on its page, and confirm them if they are right')
    expect(mail.text).toContain('It does not hold up the payment.')
    expect(mail.text).toContain(`Check and confirm your details: https://church.example/claim/${facts.token}`)
    expect(mail.text).toContain('You do not need an account.')
  })

  it('says where the money went once paid, by the last four digits only', () => {
    const mail = payee.payeeEmail('paid', facts, SITE, 'Grace Church')
    expect(mail.subject).toMatch(/— paid$/)
    expect(mail.text).toContain('£150.00 has been paid into the account ending 4321.')
    expect(mail.text).toContain(`See where it stands: https://church.example/claim/${facts.token}`)
  })

  it('says what is attached: a copy of the claim, and once paid the payment confirmation', () => {
    expect(payee.payeeEmail('sent', facts, SITE, 'Grace Church', true).text).toContain('A copy of the claim is attached as a PDF.')
    const paid = payee.payeeEmail('paid', facts, SITE, 'Grace Church', true)
    expect(paid.text).toContain('Your payment confirmation is attached as a PDF, for your records.')
    expect(paid.html).toContain('Your payment confirmation is attached')
    expect(payee.payeeEmail('paid', facts, SITE, 'Grace Church').text).not.toContain('attached')
  })

  it('points to whoever raised it when it is not approved or withdrawn, and a withdrawn one has no link', () => {
    expect(payee.payeeEmail('not_approved', facts, SITE, 'Grace Church').text).toContain('Hana can tell you more.')
    const gone = payee.payeeEmail('withdrawn', facts, SITE, 'Grace Church')
    expect(gone.text).not.toContain('/claim/')
    expect(gone.html).not.toContain('See where it stands')
  })

  it('escapes what was typed', () => {
    expect(payee.payeeEmail('approved', facts, SITE, 'Grace Church').html).toContain('preaching &lt;at&gt; the anniversary')
  })
})
