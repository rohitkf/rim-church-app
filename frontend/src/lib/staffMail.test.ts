import { describe, expect, it } from 'vitest'

/*
 * Emails about a paid claim (0416) and a purchase request at each step
 * (0417). The function's own file, found by pattern, for the reason
 * pushBatch.test.ts gives.
 */
interface Facts {
  subject: string
  headline: string
  lines: [string, string][]
  button: string
  path: string
  why: string
}
interface StaffMail {
  staffMailIdsFrom: (body: unknown) => string[]
  staffEmail: (f: Facts, site: string, church: string, o?: { files?: number; left?: number; pdf?: boolean }) => { subject: string; text: string; html: string }
}
const [mail] = Object.values(import.meta.glob('../../../supabase/functions/push-notify/staffMail.ts', { eager: true })) as StaffMail[]
const ID = '00000000-0000-4000-8000-00000000000A'
const facts: Facts = {
  subject: 'To check: purchase request 4,\nTwo mics',
  headline: 'Mia sent purchase request 4 for <b>Two mics</b>.',
  lines: [['What', 'Two mics & a stand'], ['Specification', 'SM58\nblack']],
  button: 'Open the request',
  path: '/purchases?request=1',
  why: 'You check this team’s purchase requests.',
}

describe('an email to an approver or a buyer', () => {
  it('takes only the ids the database sends, as these emails', () => {
    expect(mail.staffMailIdsFrom({ mail: [ID, ID, 'x', 3] })).toEqual([ID.toLowerCase()])
    for (const body of [null, 'mail', { payee: [ID] }, { mail: ID }]) expect(mail.staffMailIdsFrom(body)).toEqual([])
  })

  it('says everything in words and in the page, with nothing typed read as a tag', () => {
    const m = mail.staffEmail(facts, 'https://church.example/', 'The church')
    expect(m.subject).toBe('To check: purchase request 4, Two mics')
    expect(m.text).toContain('What: Two mics & a stand')
    expect(m.text).toContain('Open the request: https://church.example/purchases?request=1')
    expect(m.html).toContain('&lt;b&gt;Two mics&lt;/b&gt;')
    expect(m.html).not.toContain('<b>')
    expect(m.text).not.toMatch(/attached/)
  })

  it('says what is attached, and what was too big to be', () => {
    expect(mail.staffEmail(facts, 'https://c.example', 'C', { files: 2, left: 1, pdf: true }).text).toContain(
      'The whole claim is attached as a PDF, with its receipts. 2 files are attached. One more file was too big to attach and is in the app.',
    )
  })

  it('never links anywhere but the app’s own site', () => {
    expect(mail.staffEmail({ ...facts, path: 'https://elsewhere.example' }, 'https://c.example', 'C').html).toContain('href="https://c.example/"')
  })
})
