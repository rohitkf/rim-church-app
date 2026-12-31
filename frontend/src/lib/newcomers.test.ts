import { describe, expect, it } from 'vitest'
import migration from '../../../supabase/migrations/0460_newcomers_register_and_the_church_keeps_the_list.sql?raw'
import questions from '../../../supabase/migrations/0464_a_newcomer_says_if_it_is_their_first_visit_and_how_to_reach_them.sql?raw'
import {
  AGE_GROUPS,
  CONTACT_WAYS,
  SERVICES,
  choiceFromCell,
  choiceLabel,
  contactWords,
  visitWords,
  BLANK_ANSWERS,
  FORM_PATH,
  MOST,
  NO_FILTER,
  SOURCES,
  answerFaults,
  choicesFromText,
  consentWord,
  dayFromCell,
  dayOrToday,
  daysEitherSide,
  filterNewcomers,
  formAddress,
  heardChoices,
  heardLabel,
  heardOnList,
  newcomersSheet,
  phoneFromCell,
  phoneWords,
  showPhone,
  planImport,
  sourceWords,
  tidyAnswers,
  type Newcomer,
} from './newcomers'

/*
 * Newcomers (0460): what the form asks and sends, how the list is narrowed and exported, and how a file such as the
 * church's old site gave is read into people.
 */

const person = (over: Partial<Newcomer> = {}): Newcomer => ({
  id: 'n1', registered_on: '2026-12-27', first_name: 'Grace', last_name: 'Mensah', phone: '07123 456789', email: 'grace@example.org', heard_from: 'Friend', referrer: 'Hana',
  other_details: null, location: 'Ilford', other_church: false, photo_consent: true, consent_text: 'May we?', consent_at: '2026-12-27T10:00:00Z', prayer_request: null, source: 'form',
  taken_by_name: 'Ben Test', created_at: '2026-12-27T10:00:00Z', updated_at: null, ...over,
})

describe('the form’s address', () => {
  it('is outside the app, with a pass or the QR code’s link on the end', () => {
    expect(FORM_PATH).toBe('/welcome')
    expect(formAddress(null, 'https://app.example')).toBe('https://app.example/welcome')
    expect(formAddress(undefined, 'https://app.example')).toBe('https://app.example/welcome')
    expect(formAddress('0123456789abcdef0123456789abcdef', 'https://app.example')).toBe('https://app.example/welcome/0123456789abcdef0123456789abcdef')
  })
})

describe('how they heard', () => {
  it('always ends with a friend and other, each once', () => {
    expect(heardChoices(['Facebook', 'Instagram'])).toEqual(['Facebook', 'Instagram', 'Friend', 'Other'])
    expect(heardChoices(['Other', 'Facebook', 'Friend'])).toEqual(['Facebook', 'Friend', 'Other'])
    expect(heardChoices([])).toEqual(['Friend', 'Other'])
    expect(heardLabel('Friend')).toBe('A friend')
    expect(heardLabel('YouTube')).toBe('YouTube')
  })

  it('is typed one on a line, each once, and never the two the form always has', () => {
    expect(choicesFromText(' TikTok \ntiktok\n\nA   flyer, Friend\nother\nA friend')).toEqual(['TikTok', 'A flyer'])
    expect(choicesFromText('')).toEqual([])
    expect(choicesFromText('x'.repeat(60))).toEqual(['x'.repeat(40)])
  })
})

describe('what is wrong with what was typed', () => {
  it('asks a newcomer for their own name and number, and nothing else', () => {
    expect(answerFaults(BLANK_ANSWERS).map((f) => f.text)).toEqual(['Please give your first name.', 'Please give your phone number.'])
    expect(answerFaults({ ...BLANK_ANSWERS, first_name: '   ', phone: '   ' }).map((f) => f.spot)).toEqual(['first_name', 'phone'])
    expect(answerFaults({ ...BLANK_ANSWERS, first_name: 'Grace', phone: '07123 456789' })).toEqual([])
  })

  it('goes by what the phone boxes say of their numbers, and refuses an email that is not one', () => {
    const typed = { ...BLANK_ANSWERS, first_name: 'Grace', phone: '+447700900123' }
    expect(answerFaults(typed, 'your', { phone: 'valid', phone_2: 'empty' })).toEqual([])
    expect(answerFaults(typed, 'your', { phone: 'valid', phone_2: 'valid' })).toEqual([])
    // A number that is not one of its country: the box has kept the last good one, and it is still refused.
    expect(answerFaults(typed, 'your', { phone: 'invalid', phone_2: 'empty' })).toEqual([{ spot: 'phone', text: 'That phone number does not look right for the country chosen.' }])
    expect(answerFaults({ ...typed, phone: '' }, 'your', { phone: 'empty', phone_2: 'empty' })).toEqual([{ spot: 'phone', text: 'Please give your phone number.' }])
    expect(answerFaults(typed, 'your', { phone: 'valid', phone_2: 'invalid' })).toEqual([{ spot: 'phone_2', text: 'The second phone number does not look right. Correct it, or take it off.' }])
    expect(answerFaults({ ...typed, email: 'grace@' }, 'your', { phone: 'valid', phone_2: 'empty' }).map((f) => f.spot)).toEqual(['email'])
    expect(answerFaults({ ...typed, email: ' grace@example.org ' })).toEqual([])
  })

  it('asks whoever keeps the list for somebody else’s, and takes the number as they have it', () => {
    expect(answerFaults(BLANK_ANSWERS, 'their').map((f) => f.text)).toEqual(['Give their first name.', 'Give their phone number.'])
    expect(answerFaults({ ...BLANK_ANSWERS, first_name: 'Grace', phone: 'ask her mum' }, 'their')).toEqual([])
  })
})

describe('what is sent', () => {
  it('is trimmed, with only the box that goes with how they heard', () => {
    const typed = { ...BLANK_ANSWERS, first_name: ' Grace ', phone: ' 07123 456789 ', phone_2: ' +919876543210 ', referrer: 'Hana', other_details: 'Walked past', photo_consent: true, other_church: false }
    // The same number given twice is one number, however each was written.
    expect(tidyAnswers({ ...typed, phone: '+447700900123', phone_2: '+44 7700 900123' })).toMatchObject({ phone: '+447700900123', phone_2: '' })
    expect(tidyAnswers({ ...typed, heard_from: 'Friend' })).toMatchObject({ first_name: 'Grace', phone: '07123 456789', phone_2: '+919876543210', heard_from: 'Friend', referrer: 'Hana', other_details: '', photo_consent: true, other_church: false })
    expect(tidyAnswers({ ...typed, heard_from: 'Other' })).toMatchObject({ referrer: '', other_details: 'Walked past' })
    expect(tidyAnswers({ ...typed, heard_from: 'Facebook' })).toMatchObject({ referrer: '', other_details: '' })
    expect(tidyAnswers(typed)).not.toHaveProperty('registered_on')
    expect(tidyAnswers({ ...typed, registered_on: '2026-12-01' })).toHaveProperty('registered_on', '2026-12-01')
  })
})

describe('the list', () => {
  const list = [
    person({ phone_2: '+353851234567', first_visit: false, attends_service: 'malayalam', contact_ok: true, contact_by: 'whatsapp', age_group: '26-35', with_children: true }),
    person({ id: 'n2', first_name: 'Ben', registered_on: '2026-11-02', heard_from: 'Facebook', referrer: null, photo_consent: false, source: 'link', taken_by_name: null }),
    person({ id: 'n3', first_name: 'Cara', registered_on: '2024-06-22', heard_from: null, referrer: null, photo_consent: null, consent_text: null, consent_at: null, source: 'import' }),
    person({ id: 'n4', first_name: 'Dan', registered_on: '2026-12-27', heard_from: 'Facebook', source: 'hand' }),
  ]

  it('is narrowed by the days and by how they heard', () => {
    expect(filterNewcomers(list, NO_FILTER)).toHaveLength(4)
    expect(filterNewcomers(list, { ...NO_FILTER, from: '2026-11-02' }).map((n) => n.id)).toEqual(['n1', 'n2', 'n4'])
    expect(filterNewcomers(list, { ...NO_FILTER, to: '2026-11-02' }).map((n) => n.id)).toEqual(['n2', 'n3'])
    expect(filterNewcomers(list, { from: '2026-12-01', to: '2026-12-31', heard: 'Facebook' }).map((n) => n.id)).toEqual(['n4'])
    expect(filterNewcomers(list, { ...NO_FILTER, heard: 'none' }).map((n) => n.id)).toEqual(['n3'])
  })

  it('offers the ways of hearing that are on it, most said first', () => {
    expect(heardOnList(list)).toEqual(['Facebook', 'Friend'])
    expect(heardOnList([])).toEqual([])
  })

  it('says how each came to be on it, and what they said about photographs', () => {
    expect(list.map(sourceWords)).toEqual(['On a phone handed to them by Ben Test', 'On their own phone, from the QR code', 'Brought in from a file by Ben Test', 'Typed in by Ben Test'])
    expect([true, false, null].map(consentWord)).toEqual(['Yes', 'No', 'Not recorded'])
  })

  it('exports with the old site’s columns first, so the file reads back in', () => {
    const sheet = newcomersSheet(list)
    expect(sheet.columns.map((c) => c.label).slice(0, 9)).toEqual(['Date Of Registration', 'First Name', 'Last Name', 'Phone', 'Email', 'Heard From', 'Referrer', 'Other Details', 'Location'])
    expect(sheet.columns.map((c) => c.label).slice(13, 19)).toEqual(['First Visit', 'Service', 'May Contact', 'Contact By', 'Age Group', 'Came With Children'])
    expect(sheet.rows[0]).toEqual(['2026-12-27', 'Grace', 'Mensah', '07123 456789', 'grace@example.org', 'Friend', 'Hana', '', 'Ilford', 'No', 'Yes', '', '+353851234567', 'No', 'Malayalam service', 'Yes', 'WhatsApp', '26 to 35', 'Yes', 'On a phone handed to them by Ben Test'])
    // Somebody from before the form asked has none of the six.
    expect(sheet.rows[2].slice(13, 19)).toEqual(['', '', '', '', '', ''])
    expect(sheet.rows[2].slice(9, 11)).toEqual(['No', 'Not recorded'])
    for (const row of sheet.rows) expect(row).toHaveLength(sheet.columns.length)
    // What it gives, it takes: everybody in the export is found again, and is on the list already.
    const back = planImport([sheet.columns.map((c) => c.label), ...sheet.rows], list)
    expect(back).toMatchObject({ unreadable: 0, repeated: 0, already: 4 })
    expect(back.rows[0]).toMatchObject({ first_visit: false, attends_service: 'malayalam', contact_ok: true, contact_by: 'whatsapp', age_group: '26-35', with_children: true })
    expect(back.rows[0]).toMatchObject({ first_name: 'Grace', phone: '07123 456789', phone_2: '+353851234567', registered_on: '2026-12-27', heard_from: 'Friend', referrer: 'Hana', other_church: false })
  })

  it('knows the same ways of being registered as the database, and cuts an answer where it does', () => {
    for (const [column, most] of Object.entries({ first_name: MOST.first_name, phone: MOST.phone })) expect(migration).toContain(`${column} text not null check (char_length(btrim(${column})) between 1 and ${most})`)
    for (const column of ['last_name', 'email', 'referrer', 'other_details', 'location', 'prayer_request'] as const) expect(migration).toContain(`${column} text check (char_length(${column}) <= ${MOST[column]})`)
    const kept = /source text not null default 'form' check \(source in \(([^)]+)\)\)/.exec(migration)![1].split(',').map((s) => s.trim().replace(/'/g, ''))
    expect(kept).toEqual([...SOURCES])
  })
})

describe('one day’s registrations', () => {
  const days = [{ day: '2026-12-27', people: 12 }, { day: '2026-12-20', people: 9 }, { day: '2024-06-22', people: 31 }]

  it('goes to the nearest day somebody registered on, either side', () => {
    expect(daysEitherSide(days, '2026-12-25')).toEqual({ earlier: days[1], later: days[0] })
    expect(daysEitherSide(days, '2026-12-20')).toEqual({ earlier: days[2], later: days[0] })
    expect(daysEitherSide(days, '2026-12-30')).toEqual({ earlier: days[0], later: null })
    expect(daysEitherSide(days, '2024-01-01')).toEqual({ earlier: null, later: days[2] })
    expect(daysEitherSide([], '2026-12-30')).toEqual({ earlier: null, later: null })
  })

  it('takes a day from an address only when it is one', () => {
    expect(dayOrToday('2026-12-27', '2026-12-30')).toBe('2026-12-27')
    for (const bad of [null, '', 'today', '2026-02-31', '27/12/2026', '2026-12-27T10:00', "2026-12-27'; drop", '2026-12-31', '2099-01-01']) expect(dayOrToday(bad, '2026-12-30'), String(bad)).toBe('2026-12-30')
  })
})

describe('the questions with a short list of answers', () => {
  it('has the same answers as the database, in the same words', () => {
    const inSql = (of: readonly { value: string }[]) => `array[${of.map((c) => `'${c.value}'`).join(', ')}]`
    expect(questions).toContain(`public.newcomer_services() returns text[]\nlanguage sql immutable set search_path to 'public'\nas $function$ select ${inSql(SERVICES)} $function$`)
    expect(questions).toContain(`public.newcomer_contact_ways() returns text[]\nlanguage sql immutable set search_path to 'public'\nas $function$ select ${inSql(CONTACT_WAYS)} $function$`)
    expect(questions).toContain(`public.newcomer_age_groups() returns text[]\nlanguage sql immutable set search_path to 'public'\nas $function$ select ${inSql(AGE_GROUPS)} $function$`)
    // And the table itself holds a made-up word out.
    for (const [column, of] of [['attends_service', SERVICES], ['contact_by', CONTACT_WAYS], ['age_group', AGE_GROUPS]] as const)
      expect(questions).toContain(`${column} text check (${column} in (${of.map((c) => `'${c.value}'`).join(', ')}))`)
  })

  it('says an answer in words, and one the list no longer has as it is kept', () => {
    expect(SERVICES.map((s) => s.label)).toEqual(['English service', 'Malayalam service'])
    expect(choiceLabel(AGE_GROUPS, '18-25')).toBe('18 to 25')
    expect(choiceLabel(CONTACT_WAYS, 'whatsapp')).toBe('WhatsApp')
    expect(choiceLabel(SERVICES, 'tamil')).toBe('tamil')
    for (const none of ['', null, undefined]) expect(choiceLabel(SERVICES, none)).toBe('')
  })

  it('says whether it was a first visit, with the service of somebody who has been before', () => {
    expect(visitWords({ first_visit: true, attends_service: null })).toBe('Yes')
    expect(visitWords({ first_visit: false, attends_service: 'english' })).toBe('No, they come to the English service')
    expect(visitWords({ first_visit: false, attends_service: null })).toBe('No')
    expect(visitWords({ first_visit: null, attends_service: 'english' })).toBe('')
    expect(visitWords({})).toBe('')
  })

  it('says whether they may be contacted, and how', () => {
    expect(contactWords({ contact_ok: true, contact_by: 'whatsapp' })).toBe('Yes, by WhatsApp')
    expect(contactWords({ contact_ok: true, contact_by: 'call' })).toBe('Yes, by phone call')
    expect(contactWords({ contact_ok: true, contact_by: 'email' })).toBe('Yes, by email')
    expect(contactWords({ contact_ok: true, contact_by: null })).toBe('Yes')
    expect(contactWords({ contact_ok: false, contact_by: 'call' })).toBe('No')
    expect(contactWords({})).toBe('')
  })

  it('reads an answer out of a file however it was written', () => {
    for (const typed of ['Malayalam service', 'malayalam', ' MALAYALAM ', 'Malayalam Service']) expect(choiceFromCell(SERVICES, typed)).toBe('malayalam')
    for (const typed of ['Phone call', 'call', 'Phone']) expect(choiceFromCell(CONTACT_WAYS, typed), typed).toBe('call')
    for (const typed of ['18 to 25', '18-25', '18–25', '18 - 25']) expect(choiceFromCell(AGE_GROUPS, typed), typed).toBe('18-25')
    expect(choiceFromCell(AGE_GROUPS, 'Under 18')).toBe('under18')
    expect(choiceFromCell(AGE_GROUPS, 'Over 65')).toBe('over65')
    for (const not of ['', '  ', 'Tamil', '40', 'service']) expect(choiceFromCell(SERVICES, not), not).toBe('')
  })

  it('sends the second half of a question only while the first half asks for it', () => {
    const typed = { ...BLANK_ANSWERS, first_name: 'Grace', phone: '+447400123456', attends_service: 'english', contact_by: 'whatsapp', age_group: '36-50', with_children: false }
    expect(tidyAnswers({ ...typed, first_visit: false, contact_ok: true })).toMatchObject({ first_visit: false, attends_service: 'english', contact_ok: true, contact_by: 'whatsapp', age_group: '36-50', with_children: false })
    // Changed their mind: a first visit after all, and not to be contacted.
    expect(tidyAnswers({ ...typed, first_visit: true, contact_ok: false })).toMatchObject({ first_visit: true, attends_service: '', contact_ok: false, contact_by: '' })
    expect(tidyAnswers(typed)).toMatchObject({ first_visit: null, attends_service: '', contact_ok: null, contact_by: '' })
  })

  it('asks for an email address from somebody who wants to be emailed', () => {
    const typed = { ...BLANK_ANSWERS, first_name: 'Grace', phone: '+447400123456', contact_ok: true, contact_by: 'email' }
    expect(answerFaults(typed)).toEqual([{ spot: 'email', text: 'Give your email address, or choose another way for us to contact you.' }])
    expect(answerFaults(typed, 'their')).toEqual([{ spot: 'email', text: 'Give their email address, or choose another way to contact them.' }])
    expect(answerFaults({ ...typed, email: 'grace@example.org' })).toEqual([])
    expect(answerFaults({ ...typed, contact_by: 'whatsapp' })).toEqual([])
    // Email was chosen, then they said not to be contacted: nothing is asked.
    expect(answerFaults({ ...typed, contact_ok: false })).toEqual([])
  })

  it('takes them from a file under the names the export gives', () => {
    const plan = planImport([
      ['First Name', 'Phone', 'First Visit', 'Service', 'May Contact', 'Contact By', 'Age Group', 'Came With Children'],
      ['Anna', '07000000001', 'No', 'English service', 'Yes', 'Email', 'Over 65', 'no'],
      ['Ben', '07000000003', 'yes', '', 'N', '', 'forty', ''],
    ])
    expect(plan.rows[0]).toMatchObject({ first_visit: false, attends_service: 'english', contact_ok: true, contact_by: 'email', age_group: 'over65', with_children: false })
    expect(plan.rows[1]).toMatchObject({ first_visit: true, attends_service: '', contact_ok: false, contact_by: '', age_group: '', with_children: null })
  })
})

describe('a phone number, shown and searched', () => {
  it('is shown with its country where it is a whole number, and as it was written where it is not', () => {
    expect(showPhone('+447400123456')).toBe('+44 7400 123456')
    expect(showPhone('07400 123456')).toBe('+44 7400 123456')
    expect(showPhone('+919876543210')).toBe('+91 98765 43210')
    for (const odd of ['123456', 'ask her mum', '']) expect(showPhone(odd)).toBe(odd)
    expect(showPhone(null)).toBe('')
  })

  it('is found however it is typed: with its country, as its digits, or as it is dialled at home', () => {
    const words = phoneWords('+447400123456').split(' ')
    expect(words).toEqual(['+447400123456', '447400123456', '07400123456'])
    expect(phoneWords('07400 123456')).toContain('07400123456')
    expect(phoneWords(null)).toBe('')
  })
})

describe('a day and a phone number out of a file', () => {
  it('reads the day as the church writes it, and a spreadsheet’s own', () => {
    expect(dayFromCell('2024-06-22')).toBe('2024-06-22')
    expect(dayFromCell('2024-6-2')).toBe('2024-06-02')
    expect(dayFromCell('22/06/2024')).toBe('2024-06-22')
    expect(dayFromCell('2.6.2024')).toBe('2024-06-02')
    expect(dayFromCell(new Date(Date.UTC(2024, 5, 22)))).toBe('2024-06-22')
    for (const bad of ['', 'yesterday', '31/02/2024', '2024-13-01', '06/22/2024', '22/06/24', null, undefined, new Date('x')]) expect(dayFromCell(bad), String(bad)).toBe('')
  })

  it('gives a mobile back the 0 a spreadsheet took, and leaves every other number as it was', () => {
    expect(phoneFromCell('7123456789')).toBe('07123456789')
    expect(phoneFromCell(7123456789)).toBe('07123456789')
    for (const kept of ['07123456789', '+447123456789', '+44 7123456789', '9876543210', '712345678', '71234567890']) expect(phoneFromCell(kept)).toBe(kept)
    expect(phoneFromCell(' 07123   456789 ')).toBe('07123 456789')
    expect(phoneFromCell(null)).toBe('')
  })
})

describe('a file read into people', () => {
  const HEAD = ['Date Of Registration', 'First Name', 'Last Name', 'Phone', 'Email', 'Heard From', 'Referrer', 'Other Details', 'Prayer Request']

  it('takes the old site’s export as it is', () => {
    const plan = planImport(
      [
        HEAD,
        ['2024-06-22', ' Anna ', 'A', '7000000001', 'ANNA@example.org', 'Youtube', '', '', 'For my  mum'],
        ['2025-01-05', 'anna', '', '+44 7000 000001', '', 'Friend', 'Ben', '', ''],
        ['2024-06-22', 'Ben', 'B', '07000000001', '', 'friend', 'Anna', '', ''],
        ['2024-06-23', '', 'Nameless', '07000000002', '', '', '', '', ''],
        ['2024-06-23', 'Nophone', '', '', '', '', '', '', ''],
        ['', '', '', '', '', '', '', '', ''],
        ['22/06/2024', 'Cara', '', '07000000003', '', 'A leaflet', '', '', ''],
      ],
      [{ first_name: 'CARA', phone: '+44 7000 000003' }],
      ['YouTube'],
    )
    expect(plan).toMatchObject({ unreadable: 2, repeated: 1, already: 1 })
    expect(plan.rows.map((r) => r.first_name)).toEqual(['Anna', 'Ben', 'Cara'])
    // The 0 is back, the way of hearing is spelled as the list spells it, and a prayer request keeps its own spaces.
    expect(plan.rows[0]).toEqual({ registered_on: '2024-06-22', first_name: 'Anna', last_name: 'A', phone: '07000000001', phone_2: '', email: 'ANNA@example.org', heard_from: 'YouTube', referrer: '', other_details: '', location: '', other_church: null, prayer_request: 'For my  mum', first_visit: null, attends_service: '', contact_ok: null, contact_by: '', age_group: '', with_children: null })
    expect(plan.rows[1]).toMatchObject({ heard_from: 'Friend', referrer: 'Anna' })
    expect(plan.rows[2]).toMatchObject({ heard_from: 'A leaflet', registered_on: '2024-06-22' })
  })

  it('takes a second number from a column of its own', () => {
    const plan = planImport([
      ['First Name', 'Phone', 'Second Phone'],
      ['Anna', '07000000001', '7000000002'],
      ['Ben', '07000000003', ''],
    ])
    expect(plan.found).toContain('phone_2')
    expect(plan.rows.map((r) => [r.first_name, r.phone, r.phone_2])).toEqual([['Anna', '07000000001', '07000000002'], ['Ben', '07000000003', '']])
  })

  it('knows a column by any of the names the church has used, in any order and any case', () => {
    const plan = planImport([
      ['MOBILE', 'name', 'Are you a member of any other church?', 'Where do you come from?', 'Something else', 'registered on'],
      ['07000000001', 'Anna Maria Jones', 'YES', 'Ilford', 'ignored', new Date(Date.UTC(2026, 0, 4))],
      ['07000000002', 'Ben', 'no', '', '', ''],
      ['07000000003', 'Cara', 'perhaps', '', '', 'no idea'],
    ])
    expect(plan.found.sort()).toEqual(['first_name', 'location', 'other_church', 'phone', 'registered_on'])
    // One column for the whole name: the first word is the first name.
    expect(plan.rows[0]).toMatchObject({ first_name: 'Anna', last_name: 'Maria Jones', other_church: true, location: 'Ilford', registered_on: '2026-01-04' })
    expect(plan.rows[1]).toMatchObject({ first_name: 'Ben', last_name: '', other_church: false, registered_on: '' })
    expect(plan.rows[2]).toMatchObject({ other_church: null, registered_on: '' })
  })

  it('takes nobody from a file whose first row does not name a first name and a phone', () => {
    expect(planImport([['Grace', '07123456789'], ['Ben', '07000000001']])).toMatchObject({ rows: [], found: [] })
    expect(planImport([['First Name', 'Email'], ['Grace', 'g@example.org']]).rows).toEqual([])
    expect(planImport([])).toMatchObject({ rows: [], unreadable: 0 })
  })
})
