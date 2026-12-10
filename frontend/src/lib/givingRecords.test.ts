import { describe, expect, it } from 'vitest'
import {
  giftAidOn,
  guessColumns,
  hmrcDate,
  hmrcScheduleRows,
  parseBankAmount,
  parseBankDate,
  parseCsv,
  recentTaxYears,
  giverIn,
  referenceIn,
  referenceToRemake,
  statementCsv,
  statementLines,
  summarise,
  taxYearOf,
  toCsv,
  type Gift,
  type Giver,
} from './givingRecords'

const giver = (over: Partial<Giver> = {}): Giver => ({
  id: 'v1',
  number: 42,
  reference: 'RIM-0042',
  user_id: null,
  title: 'Mrs',
  first_name: 'Grace',
  last_name: 'Oyelaran',
  house: '14',
  postcode: 'SE15 4QT',
  address: null,
  email: null,
  phone: null,
  notes: null,
  created_at: '2026-04-01T00:00:00Z',
  ...over,
})
const gift = (over: Partial<Gift> = {}): Gift => ({
  id: 'g1',
  giver_id: 'v1',
  amount_pence: 2500,
  given_on: '2026-05-03',
  method: 'bank',
  fund: 'Tithe',
  aidable: true,
  note: null,
  bank_text: null,
  claim_id: null,
  created_at: '2026-05-03T10:00:00Z',
  ...over,
})

describe('the UK tax year', () => {
  it('runs from 6 April to 5 April', () => {
    expect(taxYearOf('2026-04-05')).toMatchObject({ start: 2025, from: '2025-04-06', to: '2026-04-05', label: '2025–26' })
    expect(taxYearOf('2026-04-06')).toMatchObject({ start: 2026, label: '2026–27' })
    expect(taxYearOf('2027-01-10').start).toBe(2026)
  })

  it('offers this year and the six before it, which HMRC wants kept', () => {
    expect(recentTaxYears('2026-12-03').map((y) => y.start)).toEqual([2026, 2025, 2024, 2023, 2022, 2021, 2020])
  })

  it('works out Gift Aid at 25p in the pound, down to the penny', () => {
    expect(giftAidOn(10000)).toBe(2500)
    expect(giftAidOn(1001)).toBe(250)
  })
})

describe('a bank statement', () => {
  it('reads quoted cells, doubled quotes and line breaks inside quotes', () => {
    expect(parseCsv('﻿Date,Description,Amount\r\n03/12/2026,"SMITH, J ""TITHE""",25.00\n\n04/12/2026,"two\nlines",-3')).toEqual([
      ['Date', 'Description', 'Amount'],
      ['03/12/2026', 'SMITH, J "TITHE"', '25.00'],
      ['04/12/2026', 'two\nlines', '-3'],
    ])
  })

  it('reads the dates UK banks write', () => {
    expect(parseBankDate('03/12/2026')).toBe('2026-12-03')
    expect(parseBankDate('3/12/26')).toBe('2026-12-03')
    expect(parseBankDate('2026-12-03')).toBe('2026-12-03')
    expect(parseBankDate('03 Dec 2026')).toBe('2026-12-03')
    expect(parseBankDate('3-Dec-26')).toBe('2026-12-03')
    expect(parseBankDate('31/02/2026')).toBeNull()
    expect(parseBankDate('Opening balance')).toBeNull()
  })

  it('reads amounts in and out', () => {
    expect(parseBankAmount('1,250.00')).toBe(125000)
    expect(parseBankAmount('£12.5')).toBe(1250)
    expect(parseBankAmount('-3.00')).toBe(-300)
    expect(parseBankAmount('(3.00)')).toBe(-300)
    expect(parseBankAmount('')).toBeNull()
    expect(parseBankAmount('n/a')).toBeNull()
  })

  it('guesses which column is which from the heading row', () => {
    expect(guessColumns(['Date', 'Type', 'Description', 'Paid out', 'Paid in', 'Balance'])).toEqual({ date: 0, amount: 4, text: [2] })
    expect(guessColumns(['Transaction Date', 'Reference', 'Amount'])).toEqual({ date: 0, amount: 2, text: [1] })
  })

  it('keeps the money that came in and counts what it left out', () => {
    const rows = [
      ['03/12/2026', 'RIM-0042 TITHE', '50.00'],
      ['03/12/2026', 'BANK FEE', '-4.00'],
      ['', 'Opening balance', '100.00'],
    ]
    expect(statementLines(rows, { date: 0, amount: 2, text: [1] })).toEqual({ lines: [{ on: '2026-12-03', pence: 5000, text: 'RIM-0042 TITHE' }], left: 2 })
  })

  it('finds a giver’s reference however the bank spaced it', () => {
    expect(referenceIn('FP RIM-FRANCIS-0042 REF')).toEqual({ number: 42, name: 'FRANCIS' })
    expect(referenceIn('rim francis 0042 tithe')).toEqual({ number: 42, name: 'FRANCIS' })
    expect(referenceIn('RIMFRANCIS0042')).toEqual({ number: 42, name: 'FRANCIS' })
    // As references read before they carried a name (0386), and before they were RIM- at all (0365).
    expect(referenceIn('FP RIM-0042 REF')).toEqual({ number: 42, name: null })
    expect(referenceIn('RIM0042')).toEqual({ number: 42, name: null })
    expect(referenceIn('give 0042 tithe')).toEqual({ number: 42, name: null })
    expect(referenceIn('GIVE0042 TITHE')).toEqual({ number: 42, name: null })
    // The church's name earlier in the line does not hide the reference after it.
    expect(referenceIn('RIM CHURCH RIM-FRANCIS-0042')).toEqual({ number: 42, name: 'FRANCIS' })
    // Not the tail of another word, nor the head of a longer number.
    expect(referenceIn('TRIM 0042')).toBeNull()
    expect(referenceIn('RIM-00421')).toBeNull()
    expect(referenceIn('RIM-FRANCIS-00421')).toBeNull()
    expect(referenceIn('J SMITH')).toBeNull()
  })

  it('puts a line with its giver by the number, and only if a name on it is theirs', () => {
    const francis = { number: 42, reference: 'RIM-FRANCIS-0042' }
    const ade = { number: 43, reference: 'RIM-ADE-0043' }
    const unnamed = { number: 44, reference: 'RIM-0044' }
    const givers = [francis, ade, unnamed]
    expect(giverIn('FP RIM-FRANCIS-0042', givers)).toBe(francis)
    expect(giverIn('rim francis 0042', givers)).toBe(francis)
    // The reference a standing order was set up with before today still finds them.
    expect(giverIn('RIM-0042 TITHE', givers)).toBe(francis)
    expect(giverIn('GIVE0043', givers)).toBe(ade)
    expect(giverIn('RIM 0044', givers)).toBe(unnamed)
    // A mistyped number under somebody else's name: matched by hand, not put with the wrong giver.
    expect(giverIn('RIM-FRANCIS-0043', givers)).toBeNull()
    expect(giverIn('RIM-SMITH-0044', givers)).toBeNull()
    // Nobody of that number, and no reference at all.
    expect(giverIn('RIM-FRANCIS-0099', givers)).toBeNull()
    expect(giverIn('J SMITH TITHE', givers)).toBeNull()
  })

  // 0387. The Owner, 10 December 2026: "Add a button to remake the reference from a corrected name".
  it('still finds a giver by the reference they had before it was remade', () => {
    const grace = { number: 42, reference: 'RIM-FRANCIS-0042', reference_was: ['RIM-FANCIS-0042'] }
    const ade = { number: 43, reference: 'RIM-ADE-0043', reference_was: [] }
    const givers = [grace, ade]
    expect(giverIn('RIM-FRANCIS-0042', givers)).toBe(grace)
    // A standing order set up with the misspelt one.
    expect(giverIn('SO RIM FANCIS 0042', givers)).toBe(grace)
    // Her old name under somebody else's number is still nobody's.
    expect(giverIn('RIM-FANCIS-0043', givers)).toBeNull()
    expect(giverIn('RIM-ADE-0042', givers)).toBeNull()
  })

  it('offers a remake only where the saved name gives another reference', () => {
    expect(referenceToRemake({ reference: 'RIM-FANCIS-0042', reference_from_name: 'RIM-FRANCIS-0042' })).toBe('RIM-FRANCIS-0042')
    expect(referenceToRemake({ reference: 'RIM-FRANCIS-0042', reference_from_name: 'RIM-FRANCIS-0042' })).toBeNull()
    // An answer from before 0387 says nothing of what the name gives: nothing is offered.
    expect(referenceToRemake({ reference: 'RIM-FRANCIS-0042' })).toBeNull()
    expect(referenceToRemake({ reference: 'RIM-FRANCIS-0042', reference_from_name: null })).toBeNull()
  })
})

describe('HMRC’s schedule', () => {
  it('writes dates as DD/MM/YY', () => {
    expect(hmrcDate('2026-12-03')).toBe('03/12/26')
  })

  it('is one row per gift, in date order, in HMRC’s columns, with names they accept', () => {
    const givers = new Map([['v1', giver({ first_name: 'Grace (Gigi)', last_name: 'Oyelaran-Smith' })]])
    const rows = hmrcScheduleRows([gift({ id: 'b', given_on: '2026-06-01', amount_pence: 1000 }), gift({ id: 'a' }), gift({ id: 'c', giver_id: null })], givers)
    expect(rows).toEqual([
      ['Mrs', 'Grace Gigi', 'Oyelaran-Smith', '14', 'SE15 4QT', '', '', '03/05/26', '25.00'],
      ['Mrs', 'Grace Gigi', 'Oyelaran-Smith', '14', 'SE15 4QT', '', '', '01/06/26', '10.00'],
    ])
  })

  it('quotes cells that need it and never hands a spreadsheet a formula', () => {
    expect(toCsv([['a,b', 'say "hi"', '=SUM(A1)', '-3.00']])).toBe('"a,b","say ""hi""",\'=SUM(A1),-3.00\r\n')
  })
})

describe('the year added up', () => {
  const year = taxYearOf('2026-12-03')
  const gifts = [
    gift({ id: 'g1', amount_pence: 5000, given_on: '2026-04-10', fund: 'Tithe' }),
    gift({ id: 'g2', amount_pence: 2000, given_on: '2026-04-12', method: 'cash', fund: 'Offering' }),
    gift({ id: 'g3', amount_pence: 1000, given_on: '2026-11-01', giver_id: null, method: 'cash', fund: 'Offering' }),
    gift({ id: 'g4', amount_pence: 4000, given_on: '2026-11-02', claim_id: 'c1' }),
  ]
  const s = summarise(gifts, { g1: 'claimable', g2: 'no_declaration', g3: 'no_giver', g4: 'claimed' }, year)

  it('says how much, how many and from how many people', () => {
    expect(s).toMatchObject({ total: 12000, count: 4, givers: 1, unmatched: 1, claimable: 5000, claimed: 4000 })
  })

  it('has every month of the year, April first', () => {
    expect(s.byMonth).toHaveLength(12)
    expect(s.byMonth[0]).toEqual({ month: '2026-04', pence: 7000 })
    expect(s.byMonth[7]).toEqual({ month: '2026-11', pence: 5000 })
    expect(s.byMonth[11].month).toBe('2027-03')
  })

  it('splits it by fund and by how it came, largest first', () => {
    expect(s.byFund).toEqual([
      { fund: 'Tithe', pence: 9000 },
      { fund: 'Offering', pence: 3000 },
    ])
    expect(s.byMethod.map((m) => m.method)).toEqual(['bank', 'cash'])
  })

  it('counts small cash gifts Gift Aid is not claimed on, for the small donations scheme', () => {
    expect(s.smallCash).toBe(3000)
  })
})

describe('a member’s statement', () => {
  it('holds the year’s gifts and the total', () => {
    const csv = statementCsv(giver(), [gift(), gift({ id: 'x', given_on: '2025-01-01' })], taxYearOf('2026-12-03'))
    expect(csv).toContain('Mrs Grace Oyelaran,RIM-0042')
    expect(csv).toContain('3 May 2026,£25.00,Bank transfer,Tithe')
    expect(csv).toContain('Total,£25.00')
    expect(csv).not.toContain('2025')
  })
})
