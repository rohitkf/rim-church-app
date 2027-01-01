/*
 * Every page, on a small phone, in one run.
 *
 * Individual page tests pass on their own and still let pages drift apart
 * — a Sunday split across two headings on one page and not another, a
 * service "over" on the planner and "running" on the rota. This opens all
 * of them against the same fixtures (two services every Sunday, one of
 * them already over today) and fails if any page crashes, logs an error,
 * scrolls sideways at 360px, or shows an answer it could not parse.
 *
 * Needs the preview from SKILL.md running on :4411. Then:
 *   S=<scratch dir> node .claude/skills/verify/sweep.mjs
 * Screenshots land in $S as sweep_<route>.png. Exit code 1 on any problem.
 *
 * And it looks at each page as well as loading it (defects.mjs): a switch
 * knob off its track, text cut off or over other text, a circle drawn as
 * an oval. Up to 1024px wide it is a touch screen, as a phone or tablet
 * is, so the rules that size things for a finger apply — the Owner's
 * phone showed a defect a mouse never would. Set:
 *   WIDTH=412        the screen’s width (360 unless set)
 *   HEIGHT=1800      its height (1000 unless set): a long sheet, whole
 *   NAV=<file>       a saved menu (the nav_layout JSON), served as the church’s own
 *   SCHEME=dark      light unless set
 *   LOOK=glass       the look the Owner has set for the church (classic unless set)
 *   PALETTE=rose     this person's own colour, and SEASON=winter (or off) their own season
 *   TOUCH=0 or 1     a mouse or a finger (a finger up to 1024px unless set)
 *   ONLY=/,/rota     these pages only
 *   SHOTS=0          no screenshots (faster)
 *   NEAR=<words>     also a screen-sized shot centred on those words
 *   HEAR=<name>      what a screen reader is told about the control of that name
 *   SLIDE=<name>:<px> drag the control of that name sideways (a toast, by its Dismiss button)
 *   LOGO=1           the church has a logo, drawn on the pages opened from a link
 *   TOUR=1           walk the tour instead: every step's card has to be whole on
 *                    the screen with its buttons in reach (set HEIGHT to a
 *                    phone's, 640 or 915). TOUR=events,owner walks those parts
 *   FONT=android     draw it in Roboto and Roboto Mono, as an Android phone
 *                    does (this machine has Inter, which is wider): needs
 *                    FONT_DIR, a folder holding @fontsource's roboto-latin-*
 *                    and roboto-mono-latin-* woff2 files
 */
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { readFileSync } from 'node:fs'
import { detect } from './defects.mjs'

/** NAV=<file>: a saved menu (the `nav_layout` JSON), served as the church's own. */
const NAV = process.env.NAV ? JSON.parse(readFileSync(process.env.NAV, 'utf8')) : null

const S = process.env.S ?? '.'
const BASE = process.env.BASE ?? 'http://localhost:4411'
const WIDTH = Number(process.env.WIDTH ?? 360)
const SCHEME = process.env.SCHEME === 'dark' ? 'dark' : 'light'
const { LOOK = 'classic', PALETTE = '', SEASON = '' } = process.env
const TOUCH = process.env.TOUCH ? process.env.TOUCH === '1' : WIDTH <= 1024
const SHOTS = process.env.SHOTS !== '0'
const ANDROID = process.env.FONT === 'android'
// VIEW=head|assistant|member|coordinator|church|pastor|overwatch|admin: the app as that preview (View as), on Media.
const VIEW = process.env.VIEW || ''
// TOUR=1: walk the whole tour instead of the pages (TOUR=events,owner: those parts only). See the end of the file.
const TOUR = process.env.TOUR || ''
const TAG = `${WIDTH}${SCHEME === 'dark' ? '_dark' : ''}${TOUCH ? '' : '_mouse'}${ANDROID ? '_android' : ''}${VIEW ? `_as-${VIEW}` : ''}${[LOOK === 'classic' ? '' : LOOK, PALETTE, SEASON].filter(Boolean).map((v) => `_${v}`).join('')}`
const now = new Date().toISOString()
const day = (n) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}
const at = (n, hoursFromNow) => new Date(Date.now() + n * 86400e3 + hoursFromNow * 3600e3).toISOString()

const user = { id: 'u1', aud: 'authenticated', role: 'authenticated', email: 'sweep@example.test',
  app_metadata: { provider: 'email' }, user_metadata: {}, created_at: now }
const media = { id: 'd1', name: 'Media', group_id: 'tg1', handbook_url: null, color: '#a855f7', is_service_flow: false,
  is_worship: false, created_at: now, updated_at: now }
const worship = { id: 'd2', name: 'Worship', handbook_url: null, color: '#ef4444', is_service_flow: false,
  is_worship: true, created_at: now, updated_at: now }
// A church team (0421): never on the rota. Named long, as one may be.
const food = { ...media, group_id: null, id: 'd3', name: 'Food Team', color: '#f97316', kind: 'church' }
const office = { ...media, group_id: null, id: 'd4', name: 'Church Office and Accounts Administration', color: '#0ea5e9', kind: 'church' }
const svc = (id, n, t) => ({ id, date: day(n), service_type: t, created_at: now, ended_at: null, series_id: null })
const session = (id, service, n, h, mins) => ({ id, service_id: service, start_time: at(n, h), duration_minutes: mins,
  session_name: 'Worship', order_index: 0, department_id: 'd2', role_label: null, updated_at: now, assignees: [],
  follows_role_id: null, follows_group_id: null, follow_chosen: false })
const me = { id: 'u1', first_name: 'Rohit', last_name: 'Test', email: user.email, phone: null, avatar_url: null }

// What the database's functions answer with, where an answer is a single
// object rather than rows: without these a page parsing the answer shows
// its "not in the shape the app expects" line instead of itself.
const RPC = {
  // The weather at church (0415); the forecast itself is answered beside the supabase route below.
  church_weather_spot: { latitude: 51.5, longitude: -0.1 },
  // Prayer Requests: one general request from somebody else, prayed for.
  // On my way (0337): a team called an hour ago, somebody in, somebody coming, somebody silent.
  team_arrivals: {
    on: true, on_date: day(0), due: true, first_call: at(0, -1), closes_at: at(0, 6), clocked: false, word: null, eta_at: null, said_at: null, sees_all: true,
    teams: [{ id: 'd1', name: 'Media', color: '#a855f7', mine: true, on_duty: true, call_at: at(0, -1), people: [
      { id: 'u1', first_name: 'Rohit', last_name: 'Test', on_rota: true, state: 'none', eta_at: null, said_at: null },
      { id: 'u9', first_name: 'Grace', last_name: 'Mensah', on_rota: true, state: 'coming', eta_at: at(0, 0.4), said_at: at(0, -0.1) },
      { id: 'p-long', first_name: 'Bartholomew-Alexander', last_name: 'Kunnumpurathu-Varghesekutty', on_rota: true, state: 'not_coming', eta_at: null, said_at: at(0, -2) },
      { id: 'p-sam', first_name: 'Sam', last_name: 'Varghese', on_rota: true, state: 'here', eta_at: null, said_at: null } ] }],
  },
  // Your sessions (0339): leading one next Sunday, with a note for you.
  my_sessions: [{ assignee_id: 'as1', part: 'lead', session_id: 'x3', session_name: 'Worship', starts_at: at(7, -8), minutes: 90, note: 'Communion follows.',
    my_note: 'Start with the new song, then the offering. Keep it to three songs so the sermon starts on time.',
    service: { id: 'n1', date: day(7), service_type: 'English Service' }, with: [{ name: 'Grace Mensah', part: 'lead' }, { name: 'Sam Varghese', part: 'substitute' }] }],
  prayer_board: {
    pastoral: true, moderator: true, may_assign: true, may_run_lists: true, lists: [],
    requests: [{ id: 'pr1', kind: 'general', status: 'open', anonymous: false, mine: false,
      body: 'For my mum, who goes into hospital on Thursday for her knee operation.',
      created_at: at(0, -20), updated_at: at(0, -20), answered_at: null, closed_at: null,
      testimony: null, testimony_named: false, shared: false,
      author: { id: 'u9', first_name: 'Grace', last_name: 'Mensah' },
      counts: { prayed: 4, praying: 2, fasting: 0 }, my_response: null, responders: [], updates: [],
      assigned_to_me: null, assignees: [] }],
  },
  // App Health: a quiet month.
  health_overview: {
    at: now, jobs: [{ name: 'clear-message-board', schedule: '0 0 * * 2', active: true, runs: 4, failed: 0, last_at: at(-1, 0), last_ok: true }],
    pushes: { asked: 120, answered: 118, failed: 2, hours: 24 },
    database: { bytes: 48_000_000, connections: 6, connections_max: 60 },
    errors: { day: 0, kept: 0 },
    schema: null,
  },
  // File storage (0343): a little of the free plan's 1 GB.
  // Who a claim's receipts went to (0349): a long name, a partial one, and the viewer.
  expense_claims_emailed: [
    { claim_id: 'ec1', user_id: 'p-long', name: 'Bartholomew-Alexander Kunnumpurathu-Varghesekutty', receipts: 2, last_sent: now },
    { claim_id: 'ec1', user_id: 'u3', name: 'Paul Pastor', receipts: 1, last_sent: now },
    { claim_id: 'ec1', user_id: 'u1', name: 'Me', receipts: 2, last_sent: now },
  ],
  storage_overview: { bytes: 8_400_000, limit: 1073741824, buckets: [{ bucket: 'registration-proofs', files: 13, bytes: 5_400_000 }, { bucket: 'expense-receipts', files: 3, bytes: 700_000 }] },
  // Your own DBS: none given yet.
  dbs_of: { user_id: 'u1', first_name: 'Rohit', last_name: 'Test', dob: '1990-01-01', has_dbs: false, details: null, log: [] },
}

// ARRIVE=paired|onway|near|late|clocked: the Dashboard's Who is here card at
// each stage of the morning (Clock in inside it, 29 November 2026).
const ARRIVE = process.env.ARRIVE
if (ARRIVE) {
  const call = ARRIVE === 'late' || ARRIVE === 'clocked' ? at(0, -0.25) : at(0, 0.33)
  const a = RPC.team_arrivals
  a.first_call = call
  a.sees_all = false
  a.teams = a.teams.map((t) => ({ ...t, call_at: call }))
  if (ARRIVE === 'onway') Object.assign(a, { word: 'coming', eta_at: at(0, 0.68), said_at: at(0, -0.05) })
  if (ARRIVE === 'near') Object.assign(a, { word: 'coming', eta_at: at(0, 0.05), said_at: at(0, -0.3) })
  if (ARRIVE === 'clocked') a.clocked = true
  const mine = a.teams[0].people[0]
  if (a.word) Object.assign(mine, { state: 'coming', eta_at: a.eta_at, said_at: a.said_at })
  if (ARRIVE === 'clocked') Object.assign(mine, { state: 'here' })
  RPC.my_clock_in_today = {
    due: true, on_date: day(0), first_call: call, opens_at: at(0, -0.5), closes_at: at(0, 6), place_set: true,
    accuracy_m: 50, radius_m: 100, clocked_at: ARRIVE === 'clocked' ? at(0, -0.01) : null, method: ARRIVE === 'clocked' ? 'location' : null,
  }
}

const T = {
  profiles: [{ ...me, dob: '1990-01-01', anniversary: null, welcomed_at: now, onboarded_at: now, marital_status: 'single' }],
  user_roles: [{ id: 'r1', user_id: 'u1', role_type: 'admin', department_id: null, service_id: null }],
  departments: [media, worship, food, office],
  // The groups teams are kept under (0456), one named at length with nothing under it.
  team_groups: [{ id: 'tg1', name: 'Media and Broadcast' }, { id: 'tg2', name: 'Hospitality, Welcome and Everything at the Front Door' }],
  // Toured already: a sweep of every page is not the place for the tour
  // to start itself over each one.
  // TOUR=1 (or TOUR=events,owner) leaves those parts unseen, so the tour starts itself and is walked below.
  onboarding: [{ user_id: 'u1', seen: Object.fromEntries(['welcome', 'around', 'church', 'serving', 'team', 'talk', 'events', 'leading', 'running', 'owner'].filter((k) => !TOUR || (TOUR !== '1' && !TOUR.split(',').includes(k))).map((k) => [k, now])), pushed_at: null, pushed_by: null }],
  department_members: [{ id: 'm1', department_id: 'd1', user_id: 'u1', member_type: 'core', created_at: now, profiles: me }],
  // Two services every Sunday; today's both already over, English first.
  services: [svc('p1', -7, 'English Service'), svc('p2', -7, 'Malayalam Service'),
    svc('t1', 0, 'English Service'), svc('t2', 0, 'Malayalam Service'),
    svc('n1', 7, 'English Service'), svc('n2', 7, 'Malayalam Service'), svc('f1', 14, 'English Service')],
  service_sessions: [session('x1', 't1', 0, -8, 90), session('x2', 't2', 0, -6, 180),
    session('x3', 'n1', 7, -8, 90), session('x4', 'n2', 7, -6, 180)],
  rota_assignments: [{ id: 'a1', service_id: 'n1', department_id: 'd1', user_id: 'u1', role_label: 'Camera',
    role_id: null, include_pre: true, include_post: true, assignment_tags: [],
    profile: { id: 'u1', first_name: 'Rohit', last_name: 'Test' }, department: { id: 'd1', name: 'Media', color: '#a855f7' } }],
  // Today's English service took two issues: one still open for another
  // team, one a Head has called persistent with remarks.
  service_issues: [
    { id: 'i1', service_id: 't1', department_id: 'd2', title: 'The foldback wedge on the left of the stage keeps cutting out mid-song',
      details: 'Happened twice during the second song.', raised_by: 'u1', raised_by_department_id: 'd1', created_at: at(0, -3),
      outcome: null, remarks: null, marked_at: null, marked_by: null,
      team: { id: 'd2', name: 'Worship', color: '#ef4444' }, raiser_team: { id: 'd1', name: 'Media', color: '#a855f7' },
      raiser: { first_name: 'Rohit', last_name: 'Test' }, marker: null },
    { id: 'i2', service_id: 't1', department_id: 'd1', title: 'Projector slow to wake', details: null, raised_by: 'u9',
      raised_by_department_id: 'd2', created_at: at(0, -4), outcome: 'persistent',
      remarks: 'Third week running. The lamp is near the end of its life; a replacement is on order.',
      marked_at: at(0, -1), marked_by: 'u1', team: { id: 'd1', name: 'Media', color: '#a855f7' },
      raiser_team: { id: 'd2', name: 'Worship', color: '#ef4444' }, raiser: { first_name: 'Grace', last_name: 'Mensah' },
      marker: { first_name: 'Rohit', last_name: 'Test' } },
  ],
}

// Expense claims (0343): one waiting with a long description and two receipts, one asked about, one paid and wiped, and two with no receipt (0351).
const claimEvent = (id, kind, by, note, h) => ({ id, kind, by_id: null, by_name: by, note, at: at(0, h) })
T.expense_claims = [
  { id: 'ec1', number: 14, raised_by: 'u9', raised_by_name: 'Grace Mensah', owed_to: 'p-long', owed_to_name: 'Bartholomew-Alexander Kunnumpurathu-Varghesekutty',
    department_id: 'd1', team_name: 'Media', amount_pence: 12999, spent_on: day(-2),
    what_for: 'Two 10-metre HDMI cables and a USB-C adaptor for the projector, from Argos on the high street, because the old one stopped working mid-sermon',
    account_name: 'B A Kunnumpurathu-Varghesekutty', sort_code: '123456', account_number: '12345678', account_last4: '5678', bank_wiped_at: null,
    status: 'raised', held_status: null, reject_reason: null, created_at: at(0, -5), paid_at: null,
    files: [{ id: 'f1', path: 'ec1/a.jpg', file_name: 'receipt-argos.jpg', mime: 'image/jpeg', bytes: 240000, created_at: at(0, -5) },
      { id: 'f2', path: 'ec1/b.pdf', file_name: 'Argos order confirmation 2026-11-27 (with VAT breakdown).pdf', mime: 'application/pdf', bytes: 90000, created_at: at(0, -5) }],
    events: [claimEvent('e1', 'raised', 'Grace Mensah', null, -5), claimEvent('e2', 'file_added', 'Grace Mensah', 'receipt-argos.jpg', -5)] },
  { id: 'ec2', number: 13, raised_by: 'u9', raised_by_name: 'Grace Mensah', owed_to: null, owed_guest: 'g1', owed_to_name: 'Pastor Gideon Clayton', department_id: 'd2', team_name: 'Worship',
    amount_pence: 800, spent_on: day(-6), what_for: 'Guitar strings', account_name: 'G Mensah', sort_code: '223344', account_number: '11112222', account_last4: '2222',
    bank_wiped_at: null, status: 'question', held_status: 'checked', reject_reason: null, created_at: at(-3, 0), paid_at: null, files: [],
    events: [claimEvent('e3', 'raised', 'Grace Mensah', null, -72), claimEvent('e4', 'checked', 'Ada Accounts', null, -50), claimEvent('e5', 'asked', 'Ada Accounts', 'Is there a receipt for these?', -49)] },
  { id: 'ec3', number: 9, raised_by: 'u1', raised_by_name: 'Rohit Test', owed_to: 'u1', owed_to_name: 'Rohit Test', department_id: 'd1', team_name: 'Media',
    amount_pence: 4250, spent_on: day(-40), what_for: 'Gaffer tape', account_name: 'R Test', sort_code: null, account_number: null, account_last4: '4321',
    bank_wiped_at: at(-2, 0), status: 'paid', held_status: null, reject_reason: null, created_at: at(-40, 0), paid_at: at(-32, 0), files: [],
    events: [claimEvent('e6', 'raised', 'Rohit Test', null, -960), claimEvent('e7', 'paid', 'Ada Accounts', 'Faster payment 991', -770)] },
  // 0351: one the viewer approved, with no receipt and the reason why;
  // and one waiting with no receipt and no reason (it cannot be approved yet).
  { id: 'ec4', number: 15, raised_by: 'u9', raised_by_name: 'Grace Mensah', owed_to: 'u9', owed_to_name: 'Grace Mensah', department_id: 'd1', team_name: 'Media',
    amount_pence: 1850, spent_on: day(-3), what_for: 'Extension leads for the foyer', account_name: 'G Mensah', sort_code: '223344', account_number: '11112222', account_last4: '2222',
    bank_wiped_at: null, status: 'approved', held_status: null, reject_reason: null, decided_by: 'u1', no_receipt_reason: 'Paid cash at the market; the stall gave no receipt',
    created_at: at(-1, 0), paid_at: null, files: [],
    events: [claimEvent('e8', 'raised', 'Grace Mensah', null, -26), claimEvent('e9', 'approved', 'Rohit Test', null, -20)] },
  { id: 'ec5', number: 16, raised_by: 'u9', raised_by_name: 'Grace Mensah', owed_to: 'u9', owed_to_name: 'Grace Mensah', department_id: 'd2', team_name: 'Worship',
    amount_pence: 2400, spent_on: day(-1), what_for: 'Batteries for the radio mics', account_name: 'G Mensah', sort_code: '223344', account_number: '11112222', account_last4: '2222',
    bank_wiped_at: null, status: 'raised', held_status: null, reject_reason: null, created_at: at(0, -2), paid_at: null, files: [],
    events: [claimEvent('e10', 'raised', 'Grace Mensah', null, -2)] },
]

// Who each is with (0416): one with the team's Head, one whose Head is said to be away, the rest with the final approvers.
const claimStage = (claim_id, over = {}) => ({ claim_id, first_people: [], first_mine: false, final_people: ['Church Office', 'the Pastors', 'Dariya Test'], pay_people: ['Church Office', 'the Pastors'],
  stand_in_status: null, stand_in_reason: null, stand_in_suggested: null, stand_in_suggested_name: null, stand_in_name: null, categories: [], own_team: true, left_out: [], ...over })
RPC.expense_claim_stages = [
  claimStage('ec1', { first_people: ['Food Team', 'the Pastors', 'Bartholomew-Alexander Kunnumpurathu-Varghesekutty'], first_mine: process.env.TEAMHEAD === '1', categories: [{ id: 'cat2', name: 'Food and hospitality', done: false }] }), claimStage('ec2'), claimStage('ec3'), claimStage('ec4'),
  claimStage('ec5', { first_people: ['Hana Head'], left_out: [{ list: 'Food Team', name: 'Grace Mensah', why: 'raised', for: 'Food and hospitality' }], stand_in_status: 'asked', stand_in_reason: 'Both of them are away at the conference until the 14th, and the shop holds the price until Friday', stand_in_suggested: 'u3', stand_in_suggested_name: 'Paul Pastor' }),
  claimStage('ec6'), claimStage('ec7'), claimStage('ec-card'),
]
RPC.expense_claim_route = { category: [{ name: 'Food and hospitality', people: ['the Pastors'] }], first: ['Bartholomew-Alexander Kunnumpurathu-Varghesekutty', 'Hana Head'], final: ['Church Office', 'the Pastors', 'Dariya Test'], left_out: [{ list: 'Food Team', name: 'Rohit Test', why: 'raised', for: 'Food and hospitality' }], not_owed: [] }
RPC.expense_claims_to_approve = []

// Purchase requests (0417): one at each step, one sent back, one wish. Files and events come embedded in the row.
const buyEvent = (id, kind, by, note, h) => ({ id, kind, by_name: by, note, at: at(0, h) })
const buyFile = (id, kind, file_name, mime, h) => ({ id, kind, path: `pr/${file_name}`, file_name, mime, created_at: at(0, h) })
const LONG = 'Bartholomew-Alexander Kunnumpurathu-Varghesekutty'
const buy = (id, over = {}) => ({
  id, department_id: 'd1', requested_by: 'u9', item_name: 'Wireless handheld microphone', kind: 'asset', quantity: 2, estimated_cost: 249.99, product_url: 'https://www.gear4music.com/wireless-handheld-microphone',
  reason: 'The old one drops out in the middle of worship, and the spare is on loan to the youth team', unit: null, brand: 'Shure', model: 'BLX24/SM58', serial_number: null, location: 'Media cupboard, second shelf',
  category: null, category_id: null, reorder_level: null, decision_note: null, decided_at: null, created_at: at(-4, 0), inventory_item_id: null, status: 'requested', step: 'head', number: 1,
  specs: 'Handheld, UK band (Channel 38), with its own receiver and a hard case. It has to work with the X32 desk.', supplier: 'Gear4music', insurance: '3-year guarantee offered for £35; covered by the church policy once it is on the inventory',
  responsible_id: 'p-long', responsible_name: LONG, requester: { first_name: 'Grace', last_name: 'Mensah' }, decider: null, department: { name: 'Media', color: '#a855f7' },
  submitted_by: 'u9', submitted_at: at(-3, 0), updated_at: at(-3, 0), question_at: null, head_at: null, head_total: null, head_url: null, head_note: null, second_at: null, second_note: null, bought_at: null, paid_total: null, bought_note: null,
  files: [buyFile(`${id}-f1`, 'detail', 'Gear4music quote 2026-12 (with VAT breakdown and delivery).pdf', 'application/pdf', -72)], events: [buyEvent(`${id}-e1`, 'sent', 'Grace Mensah', null, -72)], ...over })
const checked = { head_at: at(-2, 0), head_total: 479.98, head_url: 'https://www.thomann.de/gb/shure-blx24', head_note: 'Compared four shops. Thomann is £20 less than Gear4music and the delivery is free.' }
const checkedFile = (id) => buyFile(`${id}-f2`, 'price_check', 'prices-compared.png', 'image/png', -48)
const checkedEvent = (id) => buyEvent(`${id}-e2`, 'head_approved', 'Hana Head', checked.head_note, -48)
const approved = { second_at: at(-1, 0), second_note: 'Yes, before Easter please', decided_at: at(-1, 0), decider: { first_name: 'Paul', last_name: 'Pastor' } }
const approvedEvent = (id) => buyEvent(`${id}-e3`, 'approved', 'Paul Pastor', approved.second_note, -24)
T.purchase_requests = [
  buy('pr1', { other_links: ['https://www.thomann.de/gb/shure_blx24_sm58_s8.htm', 'https://www.thomann.de/gb/sennheiser_xsw_1_835_gb_band_with_a_name_long_enough_to_be_cut_short.htm?ref=search', 'https://www.amazon.co.uk/dp/B00F3HYPMW'] }),
  // Asked and answered before, and one more question waiting on whoever sent it.
  buy('pr2', { number: 2, item_name: 'Projector lamp', quantity: 1, step: 'second', question_at: at(0, -2), ...checked, files: [checkedFile('pr2')], events: [...buy('pr2').events,
    buyEvent('pr2-q1', 'asked', 'Hana Head', 'Which projector is it for, the hall or the youth room?', -60), buyEvent('pr2-q2', 'answered', 'Grace Mensah', 'The hall. The youth room has a new one.', -55), buyEvent('pr2-q3', 'emailed', null, `Hana Head, ${LONG}`, -55),
    checkedEvent('pr2'), buyEvent('pr2-q4', 'asked', 'Paul Pastor', 'Can it wait until the January budget? If not, please say what happens on Sunday without it, and whether we can borrow one from another church until then.', -2)] }),
  // The viewer's own, with a question to answer.
  buy('pr7', { number: 6, item_name: 'Choir folders', quantity: 20, estimated_cost: 4.5, step: 'head', requested_by: 'u1', submitted_by: 'u1', self_sponsored: true, question_at: at(0, -1), events: [buyEvent('pr7-e1', 'sent', 'Rohit Test', null, -20), buyEvent('pr7-q1', 'asked', 'Hana Head', 'Black or navy?', -1)] }),
  buy('pr3', { number: 3, item_name: 'Two 10-metre HDMI cables with locking connectors, a USB-C adaptor and a wall plate for the projector at the back of the main hall', quantity: 1, step: 'buying', ...checked, ...approved,
    files: [checkedFile('pr3')], events: [...buy('pr3').events, checkedEvent('pr3'), approvedEvent('pr3')] }),
  buy('pr4', { number: 4, item_name: 'Guitar stands', quantity: 4, estimated_cost: 18.5, step: 'bought', status: 'purchased', ...checked, head_total: 74, ...approved, bought_at: at(0, -3), paid_total: 79.99, bought_note: 'Delivery was £5.99 more by the time it was ordered',
    files: [checkedFile('pr4'), buyFile('pr4-f3', 'receipt', 'receipt.pdf', 'application/pdf', -3)], events: [...buy('pr4').events, checkedEvent('pr4'), approvedEvent('pr4'), buyEvent('pr4-e4', 'bought', 'Mary Jacob', 'Delivery was £5.99 more by the time it was ordered', -3)] }),
  buy('pr5', { number: 5, item_name: 'Haze machine', quantity: 1, step: 'declined', status: 'declined', decision_note: 'It sets the fire alarm off. Is there one the building allows?', decided_at: at(-1, 0), decider: { first_name: 'Paul', last_name: 'Pastor' }, ...checked,
    files: [checkedFile('pr5')], events: [...buy('pr5').events, checkedEvent('pr5'), buyEvent('pr5-e3', 'declined', 'Paul Pastor', 'It sets the fire alarm off. Is there one the building allows?', -24)] }),
  // A wish, not sent.
  buy('pr6', { number: null, item_name: 'Spare XLR cables', kind: 'consumable', quantity: 10, estimated_cost: 6, step: null, specs: null, supplier: null, insurance: null, responsible_id: null, responsible_name: null, submitted_by: null, submitted_at: null, files: [], events: [] }),
]
const buyStage = (request_id, over = {}) => ({ request_id, head_people: [LONG, 'Hana Head'], second_people: ['Church Office', 'the Pastors'], buy_people: ['Purchase Team'], mine: false, ...over })
// The Owner's breakdown (0431): one answer with what both pages read. A team nobody is on, a long name, thirteen teams.
const who = (kind, people, asked = true, source = null) => ({ kind, source, asked, people })
RPC.approval_breakdown = {
  heads: ['Audio Visual', 'Children’s Ministry', 'Food Team', 'Hospitality and Welcome', 'Media', 'Prayer', 'Production', 'Reception', 'Transport', 'Ushers', 'Worship', 'Youth', 'Church Office']
    .map((team, i) => ({ team, people: i % 3 === 2 ? [] : i === 4 ? [LONG, 'Hana Head', 'Dariya Test'] : ['Hana Head'] })),
  categories: [{ category: 'Food and hospitality', ...who('team', [], true, 'Food Team') }, { category: 'Food and hospitality', ...who('person', [LONG]) }],
  approve: [who('team', ['Mary Jacob'], true, 'Church Office'), who('person', ['Dariya Test']), who('pastors', ['Paul Pastor']), who('owner', ['Rohit Test'], false), who('admins', ['Ada Admin', LONG], false)],
  pay: [who('owner', ['Rohit Test']), who('admins', ['Ada Admin', LONG])],
  buy: [who('team', [], true, 'Purchase Team'), who('owner', ['Rohit Test']), who('admins', ['Ada Admin', LONG])],
  office: [who('heads', ['Mary Jacob'], true, 'Church Office'), who('owner', ['Rohit Test'], false)],
  pastors: ['Paul Pastor'], listed: ['Rohit Test'],
}
RPC.purchase_stages = [buyStage('pr1', { mine: true, head_people: ['the Pastors'], left_out: [{ list: 'Church Office', name: 'Grace Mensah', why: 'asked' }] }), buyStage('pr2', { mine: true }), buyStage('pr3', { mine: true }), buyStage('pr4'), buyStage('pr5'), buyStage('pr7')]

// The church card (0447): being handed to the viewer by somebody with a long name; a second one lost; a third put away.
const cardRow = (id, over = {}) => ({ id, name: 'Church card', last_four: '4821', name_on_card: 'RIM CHURCH', safe_name: 'The office safe', in_safe: false, holder_id: 'u9', holder_name: 'Grace Mensah', held_since: at(-3, 0), lost_at: null, lost_by_name: null, active: true, created_at: at(-60, 0), ...over })
const cardLine = (id, seq, d, kind, who, over = {}) => ({ id, seq, card_id: 'cc1', at: at(d, 0), kind, moves: true, in_safe: false, person_id: null, person_name: who, from_id: null, from_name: null, by_name: 'Rohit Test', note: null, ...over })
T.church_cards = [
  cardRow('cc1'),
  cardRow('cc2', { name: 'Youth and children’s ministry card for outings', last_four: '0073', holder_id: 'u1', holder_name: 'Rohit Test', held_since: at(-1, 0) }),
  cardRow('cc3', { name: 'Hall card', last_four: '5510', in_safe: true, holder_id: null, holder_name: 'The office safe' }),
  cardRow('cc4', { name: 'Old card', last_four: '1108', holder_id: 'p-long', holder_name: LONG, lost_at: at(0, -4), lost_by_name: LONG }),
]
// A request to be clocked in, as Waiting on you answers it (0194).
T.clock_in_requests = [{ id: 'ci1', user_id: 'u9', on_date: day(0), asked_at: at(0, 0), arrived_at: null, note: 'I was in the hall setting up', latitude: 51.45, longitude: -0.97, accuracy_m: 40, distance_m: 210,
  read_at: at(0, 0), failed_because: 'too_far', address: '1 Hall Road, Reading', address_tries: 1, status: 'pending', person: { first_name: 'Grace', last_name: 'Mensah' } }]
// Asks to join a team (0465): one waiting on whoever heads Media, with a long note, and two of mine that were declined,
// one with the head's reason and one with none.
T.team_join_requests = [
  { id: 'jr1', user_id: 'u7', department_id: 'd1', status: 'pending', note: 'I ran the slides at my last church for six years and would like to help with the livestream as well', created_at: at(-1, 0), responded_at: null, granted_type: null, decline_reason: null, requester: { id: 'u7', first_name: 'Sam', last_name: 'Varghese-Kunnumpurathu', avatar_url: null }, department: { id: 'd1', name: media.name, color: media.color ?? null } },
  { id: 'jr2', user_id: 'u1', department_id: worship.id, status: 'declined', note: null, created_at: at(-3, 0), responded_at: at(0, -2), granted_type: null, decline_reason: 'The band is full until Easter. Come to a rehearsal on a Thursday and we will talk then.', requester: null, department: { id: worship.id, name: worship.name, color: worship.color ?? null } },
  { id: 'jr3', user_id: 'u1', department_id: food.id, status: 'declined', note: null, created_at: at(-9, 0), responded_at: at(-8, 0), granted_type: null, decline_reason: null, requester: null, department: { id: food.id, name: food.name, color: food.color ?? null } },
]
T.church_card_offers = [{ id: 'co1', card_id: 'cc1', kind: 'scan', from_id: 'u9', from_name: LONG, to_id: 'u1', to_name: 'Rohit Test', reason: 'Food and paper plates for the lunch after the anniversary service, from the cash and carry', created_at: at(0, 0) }]
T.church_card_events = [
  cardLine('ce1', 1, -60, 'start', 'Paul Pastor', { person_id: 'u3' }), cardLine('ce2', 2, -40, 'safe_in', 'The office safe', { in_safe: true, from_name: 'Paul Pastor' }),
  cardLine('ce3', 3, -20, 'safe_out', LONG, { person_id: 'p-long', note: 'Flowers and three vases for the front of the hall' }), cardLine('ce4', 4, -10, 'lost', LONG, { moves: false }), cardLine('ce5', 5, -9, 'found', LONG, { moves: false }),
  cardLine('ce6', 6, -3, 'correct', 'Grace Mensah', { person_id: 'u9', from_name: LONG, note: 'Handed over after the service without scanning; both of them agreed on the phone.' }), cardLine('ce7', 7, -90, 'memory', 'The last treasurer'),
]
RPC.church_feedback_list = [
  { id: 'cf1', topic: 'services', body: 'The second service starts late most weeks, and families with small children cannot stay to the end.', anonymous: true, mine: false, sender: 'Grace Mensah', created_at: at(0, -3), status: 'new', reply: null, replier: null, status_changed_at: null },
  { id: 'cf2', topic: 'teaching', body: 'The series on the Psalms has been a real help this month.', anonymous: false, mine: false, sender: LONG, created_at: at(-2, 0), status: 'looking', reply: 'Thank you. There are three more weeks of it to come.', replier: 'Rohit', status_changed_at: at(-1, 0) },
  { id: 'cf3', topic: 'building', body: 'Could the side door have a ramp?', anonymous: true, mine: true, sender: 'Rohit Test', created_at: at(-4, 0), status: 'new', reply: null, replier: null, status_changed_at: null },
]
// Newcomers (0460): one by each way of registering, a long name and a long prayer request, and a year of others so the
// list has a second page. What the form says, with its QR code on.
const newcomer = (id, first, last, days, over = {}) => ({ id, registered_on: day(days), first_name: first, last_name: last, phone: '07700 900' + String(100 + Math.abs(days)).slice(-3), email: null, heard_from: null, referrer: null,
  other_details: null, location: null, other_church: null, photo_consent: true, consent_text: 'I hereby grant Rehoboth permission to take photographs and videos of me during church events and activities.', consent_at: at(days, 0),
  prayer_request: null, source: 'form', taken_by_name: 'Grace Mensah', created_at: at(days, 0), updated_at: null, ...over })
RPC.newcomers_list = [
  newcomer('nc1', 'Abigail', 'Okonkwo-Fitzgerald', -2, { first_visit: false, attends_service: 'malayalam', contact_ok: true, contact_by: 'whatsapp', age_group: '26-35', with_children: true, email: 'abigail.okonkwo-fitzgerald@example.org', heard_from: 'Friend', referrer: LONG, location: 'Barking and Dagenham', other_church: false,
    prayer_request: 'Please pray for my mother, who is in hospital this week, and for my brother who is looking for work. I have just moved to London and do not know many people yet.' }),
  newcomer('nc2', 'Tomasz', 'Zielinski', -2, { first_visit: true, contact_ok: false, phone: '+48600123456', phone_2: '+447400123456', heard_from: 'Other', other_details: 'Walked past on Sunday and heard the singing', photo_consent: false, source: 'link', taken_by_name: null }),
  newcomer('nc3', 'Blessing', null, -9, { heard_from: 'YouTube', location: 'Ilford', other_church: true, source: 'hand', photo_consent: null, consent_text: null, consent_at: null }),
  newcomer('nc4', 'Samuel', 'Adeyemi', -40, { email: 'samuel@example.org', heard_from: 'Instagram', source: 'import', taken_by_name: 'Rohit Test', photo_consent: null, consent_text: null, consent_at: null }),
  ...Array.from({ length: 56 }, (_, i) => newcomer(`nc-old${i}`, ['Ruth', 'Daniel', 'Esther', 'Joshua', 'Naomi', 'Caleb', 'Lydia'][i % 7], ['Mathew', 'Thomas', 'George', 'Philip', 'Varghese'][i % 5], -60 - i * 6,
    { heard_from: ['Friend', 'Facebook', 'Instagram', null][i % 4], source: 'import', taken_by_name: 'Rohit Test', photo_consent: null, consent_text: null, consent_at: null })),
]
// WELCOME="…": other welcome words, to see the longest the church may write. NOQR=1: the QR code off. OWNPHONE=1: the form as the QR code opens it.
// One day's registrations (0461): today's are the newest two of the list, and the days anybody registered on.
RPC.newcomers_days = Object.entries(RPC.newcomers_list.reduce((by, n) => ({ ...by, [n.registered_on]: (by[n.registered_on] ?? 0) + 1 }), { [day(0)]: 0 })).map(([d, people]) => ({ day: d, people: people || 2 })).sort((a, b) => (a.day < b.day ? 1 : -1))
RPC.newcomers_on = RPC.newcomers_list.slice(0, 2).map((n, i) => ({ ...n, registered_on: day(0), prayer_request: i === 0 && process.env.DAYONLY !== '1' ? n.prayer_request : null }))
T.newcomer_form = [{ welcome_text: process.env.WELCOME || 'Welcome to Rehoboth', consent_text: 'I hereby grant Rehoboth permission to take photographs and videos of me during church events and activities. I understand that these images may be used on the church’s social media platforms, website, and promotional materials. I acknowledge that I will not receive any compensation for the use of these images. I understand that I can withdraw my consent at any time by contacting the church office in writing.', heard_from: ['Facebook', 'Instagram', 'YouTube'], asks_prayer: true, link: process.env.NOQR === '1' ? null : 'efefefefefefefefefefefefefefefef' }]
RPC.newcomer_form_view = { way: process.env.OWNPHONE === '1' ? 'link' : 'person', welcome: T.newcomer_form[0].welcome_text, consent: T.newcomer_form[0].consent_text, heard_from: T.newcomer_form[0].heard_from, asks_prayer: true }
RPC.newcomer_form_pass = '0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f'
RPC.church_card_people = [{ id: 'u1', name: 'Rohit Test' }, { id: 'u9', name: 'Grace Mensah' }, { id: 'p-long', name: LONG }, { id: 'u3', name: 'Paul Pastor' }]
RPC.my_church_card_code = '0123456789abcdef0123456789abcdef'
RPC.church_card_purchases = [
  { id: 'cp1', claim_id: 'ec-card', number: 21, people: ['p-long'], spent_on: day(-15), amount_pence: 128750, what_for: 'Flowers, ribbon and three vases for the front of the hall at the anniversary service', status: 'approved', receipt: true },
  { id: 'cp2', claim_id: 'ec7', number: 18, people: ['u9'], spent_on: day(-2), amount_pence: 899, what_for: 'Milk', status: 'submitted', receipt: false },
  { id: 'cp3', claim_id: 'ec7', number: 19, people: [], spent_on: day(-30), amount_pence: 500, what_for: 'Stamps', status: 'submitted', receipt: true },
]

// The church staff's rota (0418): a week signed off, one part filled in with a very long name, somebody with no shifts, and one taken off.
const mon = (n) => day(n - ((new Date().getDay() + 6) % 7))
const staffShift = (id, staff_id, n, over = {}) => ({ id, staff_id, day: mon(n), kind: 'work', starts: '09:00:00', ends: '17:00:00', break_minutes: 30, note: null, worked_starts: null, worked_ends: null, worked_break: null, created_at: at(0, 0), ...over })
const worked = { worked_starts: '09:00:00', worked_ends: '17:15:00', worked_break: 30 }
const away = (kind, note = null) => ({ kind, starts: null, ends: null, break_minutes: 0, note })
T.church_staff = [
  { id: 'cs1', user_id: 'u3', name: 'Paul Pastor', job_title: 'Pastor', weekly_hours: 37.5, active: true, created_at: at(0, 0) },
  { id: 'cs2', user_id: null, name: 'Oluwaseun Adéyemí-Featherstonehaugh Venkatanarasimharajuvaripeta', job_title: 'Church administrator and bookings', weekly_hours: 20, active: true, created_at: at(0, 0) },
  { id: 'cs3', user_id: null, name: 'Ruth Mathew', job_title: 'Caretaker', weekly_hours: null, active: true, created_at: at(0, 0) },
  { id: 'cs4', user_id: null, name: 'Tom Jacob', job_title: 'Youth worker', weekly_hours: 16, active: false, created_at: at(0, 0) },
]
T.staff_shifts = [
  staffShift('ss1', 'cs1', 0, worked), staffShift('ss2', 'cs1', 1, worked), staffShift('ss3', 'cs1', 2, away('holiday')), staffShift('ss4', 'cs1', 3, worked), staffShift('ss5', 'cs1', 4, away('off')),
  staffShift('ss6', 'cs1', 6, { starts: '08:30:00', ends: '13:30:00', break_minutes: 0, worked_starts: '08:15:00', worked_ends: '14:00:00', worked_break: 0, note: 'Both services' }),
  staffShift('ss7', 'cs2', 0, { ends: '12:00:00', break_minutes: 0, worked_starts: '09:00:00', worked_ends: '12:30:00', worked_break: 0 }),
  staffShift('ss8', 'cs2', 0, { starts: '18:00:00', ends: '20:00:00', break_minutes: 0, note: 'Trustees’ meeting, taking the minutes' }),
  staffShift('ss9', 'cs2', 1, away('sick', 'Rang in at eight')), staffShift('ss10', 'cs2', 3),
]
T.staff_weeks = [{ staff_id: 'cs1', week: mon(0), approved_by: 'u3', approved_name: 'Paul Pastor', approved_at: at(0, 0) }]

// Categories (0352): the seeded seven, one hidden; two claims filed under one, one an honorarium (no receipt expected).
T.expense_claim_categories = [
  ['cat1', 'Supplies and equipment', true], ['cat2', 'Food and hospitality', true], ['cat3', 'Travel', true], ['cat4', 'Gifts', true],
  ['cat5', 'Honorarium', false], ['cat6', 'Remuneration', false], ['cat7', 'Other', true],
].map(([id, name, receipt_expected], position) => ({ id, name, receipt_expected, tax_declaration: !receipt_expected, position, hidden: false, approver_teams: id === 'cat2' ? ['d3'] : [], approver_people: id === 'cat2' ? ['u7'] : [], approver_pastors: id === 'cat2' }))
T.expense_claim_categories.push({ id: 'cat8', name: 'Flowers (old)', receipt_expected: true, tax_declaration: false, position: 8, hidden: true })
const filed = (id) => { const c = T.expense_claim_categories.find((x) => x.id === id); return { category_id: id, category: { id, name: c.name, receipt_expected: c.receipt_expected, tax_declaration: c.tax_declaration } } }
// The tax declaration (0355): the guest's claim has it, accepted; the honorarium (ec6) waits for it.
Object.assign(T.expense_claims[0], filed('cat1'))
Object.assign(T.expense_claims[3], filed('cat1'))
Object.assign(T.expense_claims[1], { payee_email: 'gideon.clayton@example.org', status_token: '0123456789abcdef0123456789abcdef', payee_confirmed_at: null, tax_declared_by_name: 'Grace Mensah', tax_declared_at: at(-3, 0),
  tax_declaration: 'Tax declaration\nI have shown these words to Pastor Gideon Clayton, and Pastor Gideon Clayton has agreed that:\n• Pastor Gideon Clayton is not employed by Rehoboth International Ministries, and this payment is not a wage.' })
T.expense_claims.push({ id: 'ec6', number: 17, raised_by: 'u3', raised_by_name: 'Paul Pastor', owed_to: null, owed_guest: 'g1', owed_to_name: 'Pastor Gideon Clayton', department_id: null, team_name: null,
  amount_pence: 15000, spent_on: day(-1), what_for: 'Honorarium for preaching at the anniversary service', account_name: 'G Clayton', sort_code: '404040', account_number: '87654321', account_last4: '4321',
  bank_wiped_at: null, status: 'raised', held_status: null, reject_reason: null, created_at: at(0, -1), paid_at: null, files: [], ...filed('cat5'),
  events: [claimEvent('e11', 'raised', 'Paul Pastor', null, -1)] })

// Several items on one claim, and a journey by the mile (0403): one receipt for the first item, a reason for the second, the journey none.
const claimItem = (id, position, over) => ({ id, position, kind: 'spend', spent_on: day(-4), what_for: '', category_id: null, category: null, department_id: 'd1', team_name: 'Media',
  amount_pence: 0, no_receipt_reason: null, from_place: null, to_place: null, miles: null, return_trip: false, vehicle: null, passengers: 0, rate_note: null, ...over })
T.expense_claims.push({ id: 'ec7', number: 18, raised_by: 'u9', raised_by_name: 'Grace Mensah', owed_to: 'u9', owed_to_name: 'Grace Mensah', department_id: 'd1', team_name: 'Media',
  amount_pence: 19951, spent_on: day(-9), what_for: 'Food for lessons; Pizza for the volunteers’ evening; Mileage, Grace’s house in Bartholomew Road to the church hall and back',
  account_name: 'G Mensah', sort_code: '223344', account_number: '11112222', account_last4: '2222', bank_wiped_at: null, status: 'raised', held_status: null, reject_reason: null,
  created_at: at(0, -3), paid_at: null, ...filed('cat2'),
  files: [{ id: 'f7', path: 'ec7/a.jpg', file_name: 'grubs-receipt.jpg', mime: 'image/jpeg', bytes: 120000, created_at: at(0, -3), item_id: 'it1' }],
  items: [
    claimItem('it1', 1, { what_for: 'Food for lessons', amount_pence: 1799, ...filed('cat2') }),
    claimItem('it2', 2, { what_for: 'Pizza for the volunteers’ evening', amount_pence: 16552, spent_on: day(-9), no_receipt_reason: 'The shop emailed it to the wrong address', ...filed('cat2'), department_id: 'd2', team_name: 'Worship' }),
    claimItem('it3', 3, { kind: 'journey', what_for: 'Collect the PA from the hire shop', from_place: 'Grace’s house in Bartholomew Road', to_place: 'The church hall', miles: 16, return_trip: true,
      vehicle: 'car', passengers: 1, amount_pence: 1600, rate_note: '32 miles at 45p, and 1 passenger at 5p a mile', ...filed('cat3') }),
  ],
  events: [claimEvent('e12', 'raised', 'Grace Mensah', null, -3)] })

// Call Requests (0353): one urgent and waiting with a long name, one the viewer will call, one called; and the viewer's own, waiting.
const callEvent = (id, kind, by, note, h) => ({ id, kind, by_name: by, note, at: at(0, h) })
const call = (o) => ({ best_times: null, taken_by: null, taken_by_name: null, taken_at: null, called: null, close_reason: null, finished_at: null, category: null, assigned_by_name: null, reported_at: null, events: [], ...o })
// The church's categories (0383), and who a call can be handed to.
T.call_categories = ['Prayer', 'Counselling or advice', 'Family or marriage', 'Illness or hospital', 'Bereavement', 'Just to talk', 'Something else']
  .map((name, i) => ({ id: `cc${i + 1}`, name, position: i + 1, hidden: false }))
  .concat([{ id: 'cc9', name: 'Finance', position: 9, hidden: true }])
RPC.call_assignable = [{ id: 'u3', name: 'Paul Pastor' }, { id: 'u9', name: 'Grace Mensah' }, { id: 'p-long', name: 'Bartholomew-Alexander Kunnumpurathu-Varghesekutty' }, { id: 'u1', name: 'Rohit Test' }]
T.call_requests = [
  call({ id: 'cr1', number: 7, asked_by: 'p-long', asked_by_name: 'Bartholomew-Alexander Kunnumpurathu-Varghesekutty', phone: '+44 7700 900123',
    about: 'My father was taken into hospital this morning and the family would like the Pastor to pray with us on the phone before the operation this evening.',
    urgency: 'now', best_times: 'Any time before 6pm, but not while the ward round is on, and never on a Thursday morning', best_slots: [{ day: 'weekdays' }, { day: 'weekend', from: '08:00', to: '12:00' }, { day: 'mon', from: '18:00', to: '20:00' }, { day: 'date', date: day(2), from: '09:30' }, { day: 'date', date: day(4), until: day(9), from: '12:00', to: '14:00' }, { day: 'date', date: day(-3) }], status: 'waiting', category: { id: 'cc4', name: 'Illness or hospital' }, created_at: at(0, -1), events: [callEvent('c1', 'asked', 'Bartholomew-Alexander Kunnumpurathu-Varghesekutty', null, -1)] }),
  call({ id: 'cr2', number: 6, asked_by: 'u9', asked_by_name: 'Grace Mensah', phone: '07700 900456', about: 'Advice about baptism for my son', urgency: 'week',
    status: 'taken', taken_by: 'u1', taken_by_name: 'Rohit Test', taken_at: at(0, -3), created_at: at(-1, 0), category: { id: 'cc2', name: 'Counselling or advice' }, assigned_by_name: 'Paul Pastor',
    events: [callEvent('c2', 'asked', 'Grace Mensah', null, -24), callEvent('c3', 'assigned', 'Paul Pastor', 'Rohit Test', -3), callEvent('c4', 'tried', 'Rohit Test', 'No answer, left a voicemail', -2)] }),
  // With somebody else, tried twice and reminded twenty minutes ago (0393): tracked under "Others", the next reminder still to wait for.
  call({ id: 'cr6', number: 10, asked_by: 'u9', asked_by_name: 'Grace Mensah', phone: '07700 900456', about: 'A word of encouragement before my interview on Friday', urgency: 'today',
    status: 'taken', taken_by: 'p-long', taken_by_name: 'Bartholomew-Alexander Kunnumpurathu-Varghesekutty', taken_at: at(0, -26), created_at: at(0, -30),
    category: { id: 'cc1', name: 'Prayer' }, assigned_by_name: 'Paul Pastor',
    events: [callEvent('c20', 'asked', 'Grace Mensah', null, -30), callEvent('c21', 'assigned', 'Paul Pastor', 'Bartholomew-Alexander Kunnumpurathu-Varghesekutty', -26),
      callEvent('c22', 'tried', 'Bartholomew-Alexander Kunnumpurathu-Varghesekutty', 'No answer', -20), callEvent('c23', 'tried', 'Bartholomew-Alexander Kunnumpurathu-Varghesekutty', 'Voicemail left', -4),
      { ...callEvent('c24', 'reminded', 'Rohit Test', 'Bartholomew-Alexander Kunnumpurathu-Varghesekutty', 0), at: new Date(Date.now() - 20 * 60_000).toISOString() }] }),
  // Sent back after a report, with what still needs doing; nothing heard since, and a reminder may go.
  call({ id: 'cr7', number: 11, asked_by: 'u9', asked_by_name: 'Grace Mensah', phone: '07700 900456', about: 'Help finding a home group', urgency: 'week',
    status: 'taken', taken_by: 'u7', taken_by_name: 'Kofi Helper', taken_at: at(-4, 0), created_at: at(-5, 0), category: { id: 'cc2', name: 'Counselling or advice' }, assigned_by_name: 'Rohit Test',
    events: [callEvent('c30', 'asked', 'Grace Mensah', null, -120), callEvent('c31', 'assigned', 'Rohit Test', 'Kofi Helper', -96), callEvent('c32', 'called', 'Kofi Helper', 'Gave her the Tuesday group’s details.', -72),
      callEvent('c33', 'follow_up', 'Rohit Test', 'Ring her after the first Tuesday and ask how it went, and whether she would like to be introduced to the leaders', -48)] }),
  // Called by somebody it was handed to, the report in, and waiting on whoever oversees calls (0383).
  call({ id: 'cr5', number: 9, asked_by: 'u9', asked_by_name: 'Grace Mensah', phone: '07700 900456', about: 'Prayer for my mother, who goes into hospital on Thursday', urgency: 'today',
    status: 'reported', called: true, taken_by: 'p-long', taken_by_name: 'Bartholomew-Alexander Kunnumpurathu-Varghesekutty', taken_at: at(0, -5), reported_at: at(0, -1), created_at: at(0, -6),
    category: { id: 'cc1', name: 'Prayer' }, assigned_by_name: 'Paul Pastor',
    events: [callEvent('c6', 'asked', 'Grace Mensah', null, -6), callEvent('c7', 'assigned', 'Paul Pastor', 'Bartholomew-Alexander Kunnumpurathu-Varghesekutty', -5),
      callEvent('c8', 'called', 'Bartholomew-Alexander Kunnumpurathu-Varghesekutty', 'We spoke for twenty minutes. Her mother has the operation on Thursday morning and the family are anxious; we prayed together, and she would welcome a visit from the Pastor afterwards.', -1)] }),
  call({ id: 'cr3', number: 5, asked_by: 'u9', asked_by_name: 'Grace Mensah', phone: '07700 900456', about: 'Visiting a neighbour', urgency: 'today',
    status: 'done', called: true, taken_by: 'u1', taken_by_name: 'Rohit Test', taken_at: at(-3, 0), finished_at: at(-3, 2), created_at: at(-3, -1),
    events: [callEvent('c5', 'called', 'Rohit Test', null, -70)] }),
  call({ id: 'cr4', number: 8, asked_by: 'u1', asked_by_name: 'Rohit Test', phone: '07700 900789', about: 'A question about the youth weekend', urgency: 'today',
    best_times: 'After 5pm', best_slots: [{ day: 'sat' }, { day: 'any', from: '17:00', to: '21:00' }], status: 'waiting', created_at: at(0, -0.5) }),
]

// Waiting on the viewer, on the Dashboard: a call report to read (0385), who was called and who called.
RPC.my_open_requests = [{ kind: 'card_offer', ref_id: 'cc1', title: `${LONG} is giving you the church card`, detail: 'Food and paper plates for the lunch after the anniversary service, from the cash and carry', on_date: null, due_at: null, created_at: at(0, 0) }, { kind: 'call_report', ref_id: 'cr5', title: 'Grace Mensah', detail: 'Bartholomew-Alexander Kunnumpurathu-Varghesekutty called them and wrote a report', on_date: null, due_at: null, created_at: at(0, -1) },
  // The yearly Gift Aid check (0390).
  { kind: 'gift_aid_check', ref_id: 'gd1', title: 'Your Gift Aid declaration', detail: 'Is it still right? You pay enough UK tax, and your name and address are the same', on_date: null, due_at: null, created_at: at(-35, 0) },
  // Claims and purchase requests (0422).
  ...[['claim_question', 'ec1', '£1,042.50', 'Grace Mensah asked: Which of the two services was this for, and who else came in the taxi?'],
    ['claim_first', 'ec2', '£24.00 · Bartholomew-Alexander Kunnumpurathu-Varghesekutty', 'Taxi to and from the conference centre for the visiting worship team. No receipt yet'],
    ['claim_pay', 'ec3', '£18.50 · Grace Mensah', 'Batteries'],
    ['purchase_approve', 'pr1', '£499.98 · Wireless handheld microphone', 'For Media, asked for by Grace Mensah'],
    ['purchase_inventory', 'pr4', '£79.99 · Guitar stands', 'For Media, asked for by Bartholomew-Alexander Kunnumpurathu-Varghesekutty']].map(([kind, ref_id, title, detail]) => ({ kind, ref_id, title, detail, on_date: null, due_at: null, created_at: at(0, -1) })),
  // The approvals brought in from their own pages (0455).
  ...[['late_answer', 'la1', LONG, 'Asks to change to Maybe for Media, with a reason that runs on for a good while: a shift moved at the last minute'],
    ['release_request', 'rr1', 'Grace Mensah', 'Asks to come off Camera Operator'],
    ['join_request', 'jr1', 'Sam Varghese', 'Wants to join Media'],
    ['clock_in_request', 'ci1', 'Grace Mensah', 'Asks to be clocked in, 07:52'],
    ['guest_pastor', 'gp1', 'Pastor Gideon Clayton', 'Sent their details to be checked']].map(([kind, ref_id, title, detail]) => ({ kind, ref_id, title, detail, on_date: day(4), due_at: null, created_at: at(0, -2) }))]

// Recently deleted (0359): one thing in the bin on each page, with a long label.
RPC.recycle_bin_list = [{ id: 'bin1', kind: 'expense_claim', item_id: 'ec9', label: 'Claim 12 · £64.20 · Taxi to and from the conference centre for the visiting worship team, both nights · for Bartholomew-Alexander Kunnumpurathu-Varghesekutty', deleted_at: at(-2, 0), deleted_by_name: 'Grace Mensah', kept_until: at(28, 0) }]
// A guest's claim status page (0358), as the link in their emails opens it.
RPC.expense_claim_status_view = { number: 17, payee: 'Pastor Gideon Clayton', raised_by: 'Paul Pastor', amount_pence: 15000, what_for: 'Honorarium for preaching at the anniversary service, and the train fare from Manchester Piccadilly', category: 'Honorarium', spent_on: day(-1), raised_on: day(-1), stage: 'approved', paid_on: null, account_last4: null, check: { account_name: 'G Clayton', sort_code: '401122', account_last4: '7319' }, confirmed_at: null, may_confirm: true }
// Whose diary the Owner may open (0356): the sweep signs in as the Owner, so the page offers the Pastor's.
RPC.diary_keepers = [{ id: 'u3', name: 'Paul Pastor' }]
// The Pastor's Diary (0354): this week's office hours every week, a visit today, and a day off.
const hour = (n, h) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(h, 0, 0, 0); return d.toISOString() }
T.diary_entries = [
  { id: 'de1', kind: 'available', title: 'Office hours', starts_at: hour(-7, 10), ends_at: hour(-7, 12), all_day: false, place: 'Church office', notes: null, repeat_weekly_until: day(60) },
  { id: 'de2', kind: 'appointment', title: 'Hospital visit — Bartholomew-Alexander Kunnumpurathu-Varghesekutty’s father', starts_at: hour(0, 15), ends_at: hour(0, 16), all_day: false,
    place: 'Royal Infirmary, ward 12', notes: 'Bring the communion set', repeat_weekly_until: null },
  { id: 'de3', kind: 'unavailable', title: 'Day off', starts_at: hour(2, 0), ends_at: hour(3, 0), all_day: true, place: null, notes: null, repeat_weekly_until: null },
  // One that repeats, with nothing over it, and next week's taken out (0375): CLICK="Prayer and study" opens one of a repeat.
  { id: 'de4', kind: 'unavailable', title: 'Prayer and study', starts_at: hour(-7, 7), ends_at: hour(-7, 9), all_day: false, place: null, notes: null, repeat_weekly_until: day(60), repeat_days: null, repeat_every: 1, repeat_except: [day(7)] },
]

// Meetings asked for in the diary (0362): one waiting on the Pastor, and one of the sweep's own, booked.
const halfPast = (n, h) => { const d = new Date(hour(n, h)); d.setMinutes(30); return d.toISOString() }
T.diary_bookings = [
  { id: 'bk1', keeper_id: 'u3', keeper_name: 'Paul Pastor', asked_by: 'u7', asked_by_name: 'Grace Mensah', starts_at: hour(0, 11), ends_at: halfPast(0, 11),
    about: 'Advice about baptism for my son, and which Sunday would suit the family', how: 'in_person', status: 'waiting', reply: null, entry_id: null, created_at: hour(-1, 9) },
  { id: 'bk2', keeper_id: 'u3', keeper_name: 'Paul Pastor', asked_by: 'u1', asked_by_name: 'Rohit Test', starts_at: hour(1, 10), ends_at: halfPast(1, 10),
    about: 'Talking through the youth weekend', how: 'phone', status: 'approved', reply: 'See you then', entry_id: null, created_at: hour(-1, 10) },
  // The sweep's own, still waiting, second in the queue behind somebody who asked for the same time (0381).
  { id: 'bk3', keeper_id: 'u3', keeper_name: 'Paul Pastor', asked_by: 'u1', asked_by_name: 'Rohit Test', starts_at: hour(2, 14), ends_at: halfPast(2, 14),
    about: 'A blessing for the new flat', how: 'in_person', status: 'waiting', reply: null, entry_id: null, created_at: hour(-1, 11) },
]
RPC.diary_queue = [{ booking: 'bk3', place: 2, waiting: 2, same_time_before: 1 }]
// What other people have asked for or been given (0382): when, never who.
RPC.diary_taken = [
  { starts_at: hour(2, 14), ends_at: halfPast(2, 14), state: 'waiting' },
  { starts_at: hour(4, 18), ends_at: halfPast(4, 18), state: 'booked' },
]
// Whose diary has free time, and when (0362): what somebody booking sees.
RPC.diary_bookable = [{ id: 'u3', name: 'Paul Pastor' }]
RPC.diary_free_slots = [
  { starts_at: halfPast(1, 10), ends_at: hour(1, 12) },
  { starts_at: hour(2, 14), ends_at: hour(2, 16) },
  // From 18:30: the half hour before it was given to somebody else (diary_taken).
  { starts_at: halfPast(4, 18), ends_at: halfPast(4, 19) },
]

// Giving records and Gift Aid (0364): the sweep is a giver with a declaration; another giver
// with a long name and no address; a statement line nobody is matched to; a claim already sent.
const g = (id, giver, pence, n, method, fund, over = {}) => ({ id, giver_id: giver, amount_pence: pence, given_on: day(n), method, fund,
  aidable: true, note: null, bank_text: null, claim_id: null, created_at: now, ...over })
T.givers = [
  { id: 'gv1', number: 42, reference: 'RIM-ROHITT-0042', reference_was: ['RIM-TEST-0042', 'RIM-ROHIT-0042'], reference_from_name: 'RIM-ROHITT-0042', user_id: 'u1', title: 'Mr', first_name: 'Rohit', last_name: 'Test', house: '14', postcode: 'SE15 4QT',
    address: null, residence: 'uk', country: null, email: null, phone: null, notes: null, created_at: now },
  { id: 'gv2', number: 43, reference: 'RIM-BARTOLOK-0043', reference_was: ['RIM-KUNNUMPU-0043', 'RIM-BARTOLOM-0043', 'RIM-0043'], reference_from_name: 'RIM-BARTHOLK-0043', user_id: null, title: null, first_name: 'Bartholomew-Alexander', last_name: 'Kunnumpurathu-Varghesekutty',
    // 0390: a home outside the UK, with a long address, and a declaration made out loud whose written record has not gone.
    house: '100 Avenue des Champs-Élysées', postcode: '75008', address: 'Huitième arrondissement, Paris, Île-de-France', residence: 'abroad', country: 'France', email: null, phone: null, notes: null, created_at: now },
  { id: 'gv3', number: 44, reference: 'RIM-GRACEM-0044', reference_was: [], reference_from_name: 'RIM-GRACEM-0044', user_id: null, title: 'Mrs', first_name: 'Grace', last_name: 'Mensah',
    house: '3', postcode: 'E1 6AN', address: null, residence: 'uk', country: null, email: null, phone: null, notes: null, created_at: now },
]
// The signed-in member's own, made over a year ago: the yearly check is asked on Giving. One made out
// loud and waiting for its record; and one nobody has checked in over two years.
T.gift_aid_declarations = [{ id: 'gd1', giver_id: 'gv1', made_on: day(-400), covers_from: day(-1800), how: 'app',
  wording: 'I want to Gift Aid my donation and any donations I make in the future or have made in the past 4 years to the church. I am a UK taxpayer…', cancelled_on: null, written_sent_on: null, confirmed_on: null },
  { id: 'gd2', giver_id: 'gv2', made_on: day(-5), covers_from: day(-5), how: 'spoken',
    wording: 'I want to Gift Aid my donation and any donations I make in the future to the church. I am a UK taxpayer and understand that if I pay less Income Tax and/or Capital Gains Tax than the amount of Gift Aid claimed on all my donations in that tax year it is my responsibility to pay any difference. I am a non-UK donor: my home address is outside the UK.', cancelled_on: null, written_sent_on: null, confirmed_on: null },
  { id: 'gd3', giver_id: 'gv3', made_on: day(-900), covers_from: day(-900), how: 'paper', wording: 'I want to Gift Aid my donation and any donations I make in the future to the church. I am a UK taxpayer…', cancelled_on: null, written_sent_on: null, confirmed_on: null }]
T.gifts = [
  g('gf1', 'gv1', 5000, -1, 'bank', 'Tithe'),
  g('gf2', 'gv2', 125050, -3, 'cheque', 'Building fund'),
  g('gf3', null, 2000, -2, 'bank', 'General', { bank_text: 'FP J SMITH SUNDAY OFFERING REF 99812' }),
  g('gf4', 'gv1', 2500, -9, 'standing_order', 'Tithe', { claim_id: 'gc1' }),
  g('gf5', null, 1500, -1, 'cash', 'Offering'),
]
T.gift_aid_claims = [{ id: 'gc1', number: 1, period_from: day(-40), period_to: day(-8), gifts: 1, total_pence: 2500, aid_pence: 625,
  made_by_name: 'Rohit Test', made_at: now, sent_on: day(-7), hmrc_reference: 'X1234567' }]
// The small donations scheme (0391): a cash collection still to be paid in, one banked, a contactless one
// in a claim, and a year held back by the matching rule.
T.giving_collections = [
  { id: 'gcol1', number: 3, collected_on: day(-3), kind: 'cash', amount_pence: 18650, banked_on: null, place: 'At the church', event: 'Sunday service', attendance: 120, counted_by: 'Grace Mensah and Bartholomew-Alexander Kunnumpurathu-Varghesekutty', denominations: { 2000: 4, 1000: 6, 500: 7, 100: 9, 50: 3 }, note: null, claim_id: null, created_at: now },
  { id: 'gcol2', number: 2, collected_on: day(-10), kind: 'cash', amount_pence: 22140, banked_on: day(-8), place: 'At the church', event: 'Sunday service, with the thanksgiving offering for the building fund', attendance: 140, counted_by: 'Paul Pastor', denominations: null, note: null, claim_id: null, created_at: now },
  { id: 'gcol3', number: 1, collected_on: day(-17), kind: 'contactless', amount_pence: 9000, banked_on: null, place: 'At the church', event: 'Sunday service', attendance: 110, counted_by: null, denominations: null, note: null, claim_id: 'gsc1', created_at: now },
]
T.giving_small_claims = [{ id: 'gsc1', number: 1, tax_year: Number(day(0).slice(0, 4)) - (day(0).slice(5) < '04-06' ? 1 : 0), collections: 1, collected_pence: 9000, total_pence: 9000, top_up_pence: 2250,
  limited_by: 'none', made_by_name: 'Rohit Test', made_at: now, sent_on: null, hmrc_reference: null }]
RPC.small_donations_year = { tax_year: Number(day(0).slice(0, 4)) - (day(0).slice(5) < '04-06' ? 1 : 0), collected: 49790, waiting: 18650, ready: 22140, ready_collections: 1, claimed: 9000,
  gift_aided: 2500, yearly_limit: 800000, claimable: 16000, limited_by: 'matching', claim_by: `${Number(day(0).slice(0, 4)) - (day(0).slice(5) < '04-06' ? 1 : 0) + 3}-04-05` }
RPC.gift_aid_standings = [
  { gift_id: 'gf1', standing: 'claimable' }, { gift_id: 'gf2', standing: 'no_written_record' }, { gift_id: 'gf3', standing: 'no_giver' },
  { gift_id: 'gf4', standing: 'claimed' }, { gift_id: 'gf5', standing: 'no_giver' },
]
RPC.gift_aid_wording = 'I want to Gift Aid my donation and any donations I make in the future or have made in the past 4 years to the church. I am a UK taxpayer and understand that if I pay less Income Tax and/or Capital Gains Tax than the amount of Gift Aid claimed on all my donations in that tax year it is my responsibility to pay any difference.'

// The guest pastors directory (0366): one coming whose form is not back (the link emailed), with a long name;
// one who has been twice, the last visit with a whole form, a talk, money, a file and a possible duplicate.
const gAnswers = { full_name: 'Pastor Gideon Clayton', phone: '+91 98470 12345', email: 'gideon.clayton@gracechurch-kochi.example.org', home_church: 'Grace Community Church',
  place: 'Kochi, Kerala, India', meeting_times: 'Saturday afternoon, or Sunday after the second service', arrival: `${day(-12)}T14:30`, departure: `${day(-9)}T09:00`,
  travel_mode: 'airplane', travel_details: 'EK 17 into Manchester, then the train', assist_local: true, assist_notes: 'A lift from the station if somebody is free',
  accommodation: 'pastors_house', accessibility: 'A ground-floor room if possible', diet: ['vegetarian', 'allergies'], allergies: 'Peanuts and shellfish',
  other_needs: 'A lectern, and a translator for the evening meeting', confirmed: true, signed_name: 'Gideon Clayton', signed_on: day(-30),
  arrival_from: 'Kochi, by way of Dubai', departure_to: 'Leicester', accessibility_needed: true,
  signature: 'M60 96 L72 60 L90 44 L104 58 L96 96 L88 120 L120 92 L150 70 L160 96 L176 100 L196 74 L214 96 L240 88 L262 64 L270 100 L300 96 L330 80 L360 104 L420 92 L500 96 M300 120 L420 126' }
T.guest_pastors = [
  { id: 'gp1', number: 1, title: 'Pastor', name: 'Gideon Clayton', email: 'gideon.clayton@gracechurch-kochi.example.org', phone: '+91 98470 12345', home_church: 'Grace Community Church',
    // Their other numbers (0369): the one they message on, and the church office.
    more_phones: [{ label: 'whatsapp', number: '+447400123456' }, { label: 'office', number: '+914842345678' }],
    place: 'Kochi, Kerala, India', photo_path: null, notes: 'Preaches for forty minutes. Prefers tea to coffee.', guest_id: 'g1', created_at: now },
  { id: 'gp2', number: 2, title: 'Evangelist', name: 'Bartholomew-Alexander Kunnumpurathu-Varghesekutty', email: null, phone: null, home_church: null, place: null,
    photo_path: null, notes: null, guest_id: null, created_at: now },
  // Registered through the open link, and waiting to be approved (0384).
  { id: 'gp3', number: 3, title: null, name: 'Pastor Mary Koshy', email: 'mary.koshy@hopechapel-leeds.example.org', phone: '+447700900222', home_church: 'Hope Chapel',
    place: 'Leeds, United Kingdom', photo_path: null, notes: null, guest_id: null, pending: true, created_at: now },
]
// The open link is on (0384).
T.guest_open_link = [{ token: 'cd'.repeat(16) }]
RPC.guest_open_view = { state: 'open' }
// What the church has arranged for a visit (0384), as the pastor sees it on their link.
const gPlan = { stay: 'The Grange Hotel, 4 Mill Lane, SE15 4QT\nCheck in from 3pm; the room is booked in your name.', contact_name: 'Bartholomew-Alexander Kunnumpurathu-Varghesekutty', contact_phone: '+44 7700 900111',
  travel: 'Kofi meets you at Arrivals, Terminal 2, at 14:30 on Friday and drives you to the hotel.', meals: 'Dinner on Saturday with the Pastor’s family. Lunch after the service on Sunday.',
  schedule: 'Leaders’ meeting on Saturday at 10am. Sunday afternoon is free.', note: 'We are so glad you are coming. Dress is smart casual.' }
const gv = (id, pastor, from, to, over = {}) => ({ id, pastor_id: pastor, occasion: null, from_date: day(from), to_date: day(to), token: 'ab'.repeat(16), answers: null,
  submitted_at: null, answered_at: null, notes: null, maybe_same_as: null, created_at: now, ...over })
T.guest_pastor_visits = [
  // The pastor has been asked for the days (0368): none yet.
  { ...gv('gvD', 'gp1', 0, 0, { occasion: 'New Year convention', days_theirs: true }), from_date: null, to_date: null },
  gv('gvA', 'gp1', 20, 22, { occasion: 'Church anniversary weekend', plan: gPlan }),
  { ...gv('gvE', 'gp3', 30, 32, { days_theirs: true, answers: { full_name: 'Pastor Mary Koshy', email: 'mary.koshy@hopechapel-leeds.example.org', phone: '+447700900222', home_church: 'Hope Chapel' }, submitted_at: at(0, -2), answered_at: at(0, -2) }) },
  gv('gvB', 'gp1', -12, -9, { occasion: 'Missions conference', answers: gAnswers, submitted_at: at(-30, 0), answered_at: at(-29, 0),
    notes: 'Stayed with Pastor Paul. Took him to the airport on the Monday.', maybe_same_as: 'gp2' }),
  // Filled in by the church from a paper form (0367): not signed.
  gv('gvC', 'gp2', 40, 41, { answers: { full_name: 'Evangelist Bartholomew-Alexander Kunnumpurathu-Varghesekutty', phone: '+2348031234567', arrival_from: 'Lagos', diet: ['non_vegetarian'] },
    answers_by: 'u-admin', submitted_at: at(-2, 0), answered_at: at(-2, 0) }),
]
// A claim paid for somebody on the guest list: the overview says it beside what was written on visits.
T.expense_claims.push({ ...T.expense_claims.find((c) => c.id === 'ec6'), id: 'ec7', number: 18, status: 'paid', amount_pence: 8800, spent_on: day(-11), what_for: 'Train from the airport' })
// What givers have told the church they gave (0395): two waiting, one with a gift already on the records that it may be; and one of the viewer's own turned down.
T.gift_reports = [
  { id: 'gr1', giver_id: 'gv2', amount_pence: 5000, given_on: day(-1), method: 'card', fund: 'Tithe', via: 'PayPal', note: 'For December, from the two of us', status: 'waiting', gift_id: null, decided_by_name: null, decided_at: null, reason: null, created_at: at(0, -3) },
  { id: 'gr2', giver_id: 'gv3', amount_pence: 125575, given_on: day(-4), method: 'bank', fund: 'Building fund', via: null, note: null, status: 'waiting', gift_id: null, decided_by_name: null, decided_at: null, reason: null, created_at: at(-1, 0) },
  { id: 'gr3', giver_id: 'gv1', amount_pence: 2000, given_on: day(-9), method: 'card', fund: 'Offering', via: 'PayPal', note: null, status: 'declined', gift_id: null, decided_by_name: 'Paul Pastor', decided_at: at(-2, 0),
    reason: 'Nothing came in from PayPal on that day. Could it have been a different day, or a different amount?', created_at: at(-8, 0) },
  { id: 'gr4', giver_id: 'gv1', amount_pence: 3000, given_on: day(0), method: 'card', fund: 'Tithe', via: 'PayPal', note: null, status: 'waiting', gift_id: null, decided_by_name: null, decided_at: null, reason: null, created_at: at(0, -1) },
]
// Years of visits for the timeline and the overview: one on now, two long over, and a sum long enough to test a tile.
T.guest_pastor_visits.push(
  gv('gvG', 'gp3', -1, 1, { occasion: 'Women’s conference', answers: { full_name: 'Pastor Mary Koshy' }, submitted_at: at(-9, 0), answered_at: at(-9, 0) }),
  gv('gvF', 'gp2', -400, -398, { occasion: 'Easter convention and the leaders’ retreat at the conference centre' }),
  gv('gvH', 'gp1', -800, -797, { occasion: 'Church dedication' }),
)
T.guest_pastor_talks = [{ id: 'gt3', visit_id: 'gvF', service_id: null, on_date: day(-399), service_name: 'Good Friday Service', topic: null },
  { id: 'gt4', visit_id: 'gvF', service_id: null, on_date: day(-398), service_name: 'Easter Sunday Service', topic: 'He is not here: the empty tomb and what it asks of a church that says it believes it' },
  { id: 'gt5', visit_id: 'gvH', service_id: null, on_date: day(-798), service_name: 'Dedication Service', topic: 'Unless the Lord builds the house' },
  { id: 'gt1', visit_id: 'gvB', service_id: null, on_date: day(-10), service_name: 'Sunday Service', topic: 'Faith that moves mountains (Mark 11)' },
  { id: 'gt2', visit_id: 'gvA', service_id: null, on_date: day(21), service_name: 'English Service', topic: 'Faith that works' }]
T.guest_pastor_money = [{ id: 'gm3', visit_id: 'gvF', kind: 'accommodation', amount_pence: 12000, note: null, paid_on: null },
  { id: 'gm4', visit_id: 'gvF', kind: 'meals', amount_pence: 3550, note: null, paid_on: null },
  { id: 'gm5', visit_id: 'gvG', kind: 'gift', amount_pence: 5000, note: null, paid_on: null },
  { id: 'gm6', visit_id: 'gvH', kind: 'honorarium', amount_pence: 10000, note: null, paid_on: day(-797) },
  { id: 'gm7', visit_id: 'gvH', kind: 'travel', amount_pence: 125575, note: 'Flights from Kochi', paid_on: day(-810) },
  { id: 'gm1', visit_id: 'gvB', kind: 'honorarium', amount_pence: 15000, note: 'In cash, by the treasurer', paid_on: day(-10) },
  { id: 'gm2', visit_id: 'gvB', kind: 'travel', amount_pence: 4250, note: null, paid_on: null }]
T.guest_pastor_files = [{ id: 'gf1', pastor_id: 'gp1', visit_id: 'gvB', path: 'files/gp1/x.pdf', file_name: 'Signed guest form - Missions conference 2026.pdf', mime: 'application/pdf', bytes: 348211, created_at: now }]
T.guest_pastor_mail = [{ id: 'gml1', visit_id: 'gvA', kind: 'invite', email: 'gideon.clayton@gracechurch-kochi.example.org', created_at: at(-1, 0), sent_at: at(-1, 0), failed: null }]
// What the pastor's own link opens: a returning pastor, last time's answers in it.
RPC.guest_form_view = { state: 'open', name: 'Pastor Gideon Clayton', occasion: 'Church anniversary weekend', from: day(20), to: day(22), sent: false, sent_at: null,
  plan: gPlan, talks: [{ on: day(21), name: 'English Service', time: '10:30', topic: 'Faith that works' }, { on: day(21), name: 'Youth evening', time: '18:00' }],
  from_last_time: true, has_photo: false, answers: { full_name: 'Pastor Gideon Clayton', phone: '+91 98470 12345', email: 'gideon.clayton@gracechurch-kochi.example.org',
    home_church: 'Grace Community Church', place: 'Kochi, Kerala, India', accommodation: 'pastors_house', diet: ['vegetarian', 'allergies'], allergies: 'Peanuts and shellfish' } }

// Where the sweep's own claims notifications are emailed (0345).
T.expense_claim_email_to = [{ email: 'rohit.test@example.com' }, { email: 'church.office@example.org' }]

// The guest list on Volunteers: enough for its search box, one with a long name and note.
T.guests = [
  { id: 'g1', name: 'Gideon Clayton', title: 'Pastor', note: 'Visiting from Kochi', became_member: null },
  { id: 'g2', name: 'Bartholomew-Alexander Kunnumpurathu-Varghesekutty', title: 'Evangelist', note: 'Guest speaker for the anniversary weekend, staying with the Thomas family', became_member: null },
  { id: 'g3', name: 'Anna George', title: null, note: null, became_member: 'u9' },
]

// One person with everything on record, for their page (/volunteers/u7): a long
// name, a head of one team and a guest on another, an address, a family, a
// status with an expiry, a verified DBS, and a rota behind and ahead of them.
const whole = { id: 'u7', first_name: 'Ebenezer-Chrysostom', last_name: 'Kunnumpurathu-Varghese', email: 'ebenezer.kunnumpurathu-varghese@example.test',
  phone: '+447700900123', avatar_url: null, dob: '1988-03-14', anniversary: '2014-06-21', welcomed_at: now, onboarded_at: now, marital_status: 'married',
  emergency_contact_name: 'Annamma Kunnumpurathu-Varghese', emergency_contact_phone: '+919847012345', emergency_contact_relation: 'spouse' }
T.profiles.push(whole)
// HEADOF=d1,d2: the viewer is the Head of these teams as well.
T.user_roles.push(...(process.env.HEADOF?.split(',') ?? []).map((d, i) => ({ id: `rh${i}`, user_id: 'u1', role_type: 'department_head', department_id: d, service_id: null })))
T.user_roles.push({ id: 'r7', user_id: 'u7', role_type: 'department_head', department_id: 'd1', service_id: null },
  { id: 'r8', user_id: 'u7', role_type: 'pastor', department_id: null, service_id: null })
T.department_members.push({ id: 'm7', department_id: 'd1', user_id: 'u7', member_type: 'core', created_at: now, profiles: whole },
  { id: 'm8', department_id: 'd2', user_id: 'u7', member_type: 'guest', created_at: now, profiles: whole })
// A session that takes its leaders from the worship rota (0376): next Sunday's Worship follows everybody in
// Worship Leaders, the rota has two of them, a band and singers, and one long name; a second session follows
// one role nobody holds yet. The Dashboard shows the sweep's own person a session their team is in.
T.department_role_groups = [...(T.department_role_groups ?? []),
  { id: 'wg1', department_id: 'd2', name: 'Worship Leaders', sort_order: 1 }, { id: 'wg2', department_id: 'd2', name: 'Band', sort_order: 2 },
  { id: 'wg3', department_id: 'd2', name: 'Backing Vocals', sort_order: 3 }]
T.department_roles = [...(T.department_roles ?? []),
  { id: 'wr1', department_id: 'd2', name: 'Worship Leader 1', sort_order: 18, group_id: 'wg1' }, { id: 'wr2', department_id: 'd2', name: 'Worship Leader 2', sort_order: 19, group_id: 'wg1' },
  { id: 'wr3', department_id: 'd2', name: 'Worship Leader 3', sort_order: 20, group_id: 'wg1' },
  { id: 'wr4', department_id: 'd2', name: 'Keys 1', sort_order: 15, group_id: 'wg2' }, { id: 'wr5', department_id: 'd2', name: 'Electric guitar 1 (E GTR)', sort_order: 11, group_id: 'wg2' },
  { id: 'wr6', department_id: 'd2', name: 'Backing Vocal 1', sort_order: 2, group_id: 'wg3' }, { id: 'wr7', department_id: 'd2', name: 'Backing Vocal 2', sort_order: 3, group_id: 'wg3' },
  { id: 'wr8', department_id: 'd2', name: 'Song Verse', sort_order: 17, group_id: null }]
const band = [['w1', 'Joel', 'Mathew', 'Worship Leader 1', 'wr1'], ['w2', 'Rose', 'Kurian', 'Worship Leader 2', 'wr2'], ['w3', 'Ben', 'Thomas', 'Keys 1', 'wr4'],
  ['p-long', 'Bartholomew-Alexander', 'Kunnumpurathu-Varghesekutty', 'Electric guitar 1 (E GTR)', 'wr5'], ['w5', 'Anu', 'George', 'Backing Vocal 1', 'wr6'],
  ['w6', 'Nijimol', 'Varghese', 'Backing Vocal 2', 'wr7'], ['w7', 'Sam', 'Varghese', 'Song Verse', 'wr8']]
T.rota_assignments.push(...band.map(([uid, first, last, role, roleId], i) => ({ id: `wa${i}`, service_id: 'n1', department_id: 'd2', user_id: uid, role_label: role, role_id: roleId,
  // Joel does not lead the second worship; Rose leads both (0379, 0380).
  not_sessions: uid === 'w1' ? ['x5'] : null,
  include_pre: true, include_post: true, assignment_tags: [], profile: { id: uid, first_name: first, last_name: last }, department: { id: 'd2', name: 'Worship', color: '#ef4444' } })))
// The planner's picker names people from the church's list of them, so the band is on it (0380).
T.profiles.push(...band.filter(([uid]) => !T.profiles.some((p) => p.id === uid)).map(([uid, first, last]) => ({ ...T.profiles[0], id: uid, first_name: first, last_name: last, email: `${uid}@example.test` })))
const fromRota = (id, uid, first, last, order) => ({ id, user_id: uid, guest_id: null, order_index: order, is_substitute: false, is_translator: false, from_rota: true,
  profile: { id: uid, first_name: first, last_name: last }, guest: null })
Object.assign(T.service_sessions.find((x) => x.id === 'x3'), { session_name: 'Worship 1', follows_group_id: 'wg1', follows_role_id: null,
  assignees: [fromRota('sa1', 'w1', 'Joel', 'Mathew', 0), fromRota('sa2', 'w2', 'Rose', 'Kurian', 1)] })
T.service_sessions.push({ ...session('x5', 'n1', 7, -6.4, 20), session_name: 'Worship 2', order_index: 1, follows_role_id: null, follows_group_id: 'wg1',
  assignees: [fromRota('sa3', 'w2', 'Rose', 'Kurian', 0)] },
  { ...session('x6', 'n1', 7, -6, 40), session_name: 'Message', order_index: 2 })
T.service_template_follows = []
// LATE=1: a service dated yesterday that began at nine in the evening and was ended at seven past one this morning,
// as a watchnight service is. It is one of today's finished services (lib/useServiceDay). Run it after two in the morning.
if (process.env.LATE) {
  const sinceMidnight = (Date.now() - new Date().setHours(0, 0, 0, 0)) / 3600e3
  T.services.push({ ...svc('late', -1, 'New Year Celebration Service'), ended_at: at(0, -(sinceMidnight - 1.12)), end_held_at: null })
  T.service_sessions.push({ ...session('xl', 'late', 0, -(sinceMidnight + 3), 240), session_name: 'Watchnight' })
}
// A template with enough sessions to move about, one of them named at length: CLICK="Edit" opens it.
T.service_templates = [{ id: 'tp1', name: 'English Service', start_time: '10:00:00', created_at: now }]
T.service_template_sessions = [['Welcome', 5], ['Worship 1', 25], ['Welcome | Introduction | Short Message from the visiting team', 10], ['Message', 40], ['Conclusion | Live Ens', 2]]
  .map(([name, mins], i) => ({ id: `tps${i}`, template_id: 'tp1', order_index: i, session_name: name, duration_minutes: mins, department_id: null, role_label: null }))
T.service_template_descriptions = []
// The people on the teams that service's sessions follow, as service_follow_teams() answers (0377).
RPC.service_follow_teams = band.map(([uid, first, last, role, roleId], i) => ({ id: `wa${i}`, department_id: 'd2', person: uid, name: `${first} ${last}`, role, role_id: roleId, shadow: false }))
// The teams' rotas the service shows under its running order, as service_rotas() answers (0406).
RPC.service_rotas = {
  chosen: ['d2', 'd1'],
  teams: [
    { id: 'd2', name: 'Worship', color: '#ef4444', lines: [
      { group: 'Worship Leaders', people: [{ name: 'Rose Kurian', role: 'Worship Leader', shadow: false }] },
      { group: 'Band', people: band.slice(0, 4).map(([, first, last, role]) => ({ name: `${first} ${last}`, role, shadow: false })) },
    ] },
    { id: 'd1', name: 'Media', color: '#a855f7', lines: [
      { group: 'Camera Operators', people: [{ name: 'Rohit Test', role: 'Camera 1', shadow: false }, { name: 'Anu Joseph', role: 'Camera 2', shadow: true }] },
      { group: null, people: [{ name: 'Sam Paul', role: 'Livestream', shadow: false }] },
    ] },
  ],
}
// Polls answered in the person's own words (0407): one the signed-in person asked, and one asked of them.
const writtenPoll = (id, by, question, seenBy, anonymous) => ({ id, audience: 'everyone', department_id: null, service_id: null, recipient_ids: [],
  include_guests: true, guest_ids: null, created_by: by, question, choice_mode: 'single', answer_kind: 'written', answers_seen_by: seenBy,
  anonymous, closes_at: at(3, 0), clears_at: at(10, 0), created_at: at(-1, 0), department: null, service: null, options: [], votes: [] })
T.team_polls = [
  writtenPoll('wp1', 'u1', 'What would make Sunday mornings easier for your team?', 'asker', true),
  writtenPoll('wp2', 'u2', 'Ideas for the Christmas lunch?', 'everyone', false),
]
// And one picked from options, where an option asks for a detail (0409): the signed-in person asked it and picked Saturday.
T.team_polls.unshift({ id: 'cp1', audience: 'everyone', department_id: null, service_id: null, recipient_ids: [], include_guests: true, guest_ids: null,
  created_by: 'u1', question: 'Which day can you help set up for the Christmas service?', choice_mode: 'multiple', answer_kind: 'choice', answers_seen_by: 'asker',
  anonymous: false, closes_at: at(3, 0), clears_at: at(10, 0), created_at: at(0, -1), department: null, service: null,
  options: [
    { id: 'co1', label: 'Saturday 26th', sort_order: 0, asks_note: true, note_prompt: 'What time are you free?' },
    { id: 'co2', label: 'Sunday 27th, before the service', sort_order: 1, asks_note: true, note_prompt: null },
    { id: 'co3', label: 'I cannot make either', sort_order: 2, asks_note: false, note_prompt: null },
  ],
  votes: [
    { option_id: 'co1', user_id: 'u1', voter: { first_name: 'Rohit', last_name: 'Test', teams: [] } },
    { option_id: 'co1', user_id: 'u2', voter: { first_name: 'Joel', last_name: 'Mathew', teams: [] } },
    { option_id: 'co2', user_id: 'u3', voter: { first_name: 'Rose', last_name: 'Kurian', teams: [] } },
  ] })
RPC.poll_tallies = [
  { poll_id: 'cp1', option_id: 'co1', votes: 2, voters: 3 },
  { poll_id: 'cp1', option_id: 'co2', votes: 1, voters: 3 },
]
RPC.poll_option_notes = { cp1: { mine: { co1: 'After 2pm' }, notes: [
  { option_id: 'co1', note: 'After 2pm', name: 'Rohit Test', mine: true },
  { option_id: 'co1', note: '10 till 1, and I can bring the van for the staging', name: 'Joel Mathew', mine: false },
  { option_id: 'co2', note: 'From 8, need a lift from the station', name: 'Rose Kurian', mine: false },
] } }
// A first name saved with a title in front of it, as real ones are: typing "samuel" has to find him.
T.profiles.push({ ...T.profiles[0], id: 'u-titled', first_name: 'Ps Samuel', last_name: 'Varghese', email: 'samuel@example.test' })
// People named to give the final approval, on the Teams page (0410).
T.checklist_final_approvers = [
  { user_id: 'u7', signs_pre: false, signs_during: false, signs_post: true, may_undo: false, created_at: at(0, -3), profile: { first_name: 'Grace', last_name: 'Mensah' } },
  { user_id: 'u8', signs_pre: true, signs_during: true, signs_post: true, may_undo: true, created_at: at(0, -2), profile: { first_name: 'Joel', last_name: 'Mathew' } },
]
RPC.poll_written = {
  wp1: { count: 3, mine: null, answers: [
    { id: 'a1', answer: 'Earlier coffee, before the sound check, so the band is not rushing.', name: 'Joel Mathew', mine: false, at: at(0, -2) },
    { id: 'a2', answer: 'A quieter room for the children during the message.', name: null, mine: false, at: at(0, -1) },
    { id: 'a3', answer: 'Print the running order for the back table.\nAnd a list of who is on.', name: 'Rose Kurian', mine: false, at: at(0, -1) },
  ] },
  wp2: { count: 4, mine: 'A bring-and-share table, and a vegetarian main.', answers: [
    { id: 'b1', answer: 'A bring-and-share table, and a vegetarian main.', name: 'Rohit Test', mine: true, at: at(0, -3) },
    { id: 'b2', answer: 'Carols after lunch.', name: 'Ben Thomas', mine: false, at: at(0, -2) },
  ] },
}
RPC.my_team_sessions = [{ rota_id: 'wa9', role: 'Electric guitar 1 (E GTR)', team: 'Worship', session_id: 'x5', session_name: 'Worship 2', starts_at: at(7, -6.4), minutes: 20, note: null,
  service: { id: 'n1', date: day(7), service_type: 'English Service' }, leaders: ['Rose Kurian', 'Bartholomew-Alexander Kunnumpurathu-Varghesekutty'] }]
// What PostgREST embeds for `service:services(date, service_type)`.
for (const a of T.rota_assignments) a.service = T.services.find((v) => v.id === a.service_id) ?? null
const served = (id, service, label, shadow = false) => ({ id, service_id: service, department_id: 'd1', user_id: 'u7', role_label: label, role_id: null,
  is_shadow: shadow, include_pre: true, include_post: true, assignment_tags: [], profile: { id: 'u7', first_name: whole.first_name, last_name: whole.last_name },
  department: { id: 'd1', name: 'Media', color: '#a855f7' }, service: T.services.find((v) => v.id === service) })
T.rota_assignments.push(served('a7', 'p1', 'Vision mixing and the live stream'), served('a8', 'p2', 'Camera 2'), served('a9', 't1', 'Camera 1'), served('a10', 'n2', 'Director'), served('a11', 'f1', 'Sound desk', true))
// After-the-service lists (0452): last Sunday's, one waiting for its final approval and one closed by it.
const line = (id, phase, label, sort_order) => ({ id, department_id: 'd1', role_id: 'rc1', phase, label, sort_order, optional: false, created_at: at(-60, 0) })
T.department_role_checklist_items = [...(T.department_role_checklist_items ?? []), line('ci1', 'pre', 'Check the batteries in every camera and transmitter', 1), line('ci2', 'post', 'Pack the camera away', 2), line('ci3', 'post', 'Take the memory cards to the edit desk and sign them in with whoever is there', 3)]
T.service_sessions.push(session('xp1', 'p1', -7, -8, 90), session('xp2', 'p2', -7, -6, 90))
const camera = (id, service) => ({ ...T.rota_assignments.find((a) => a.id === 'a1'), id, service_id: service, role_id: 'rc1', service: T.services.find((v) => v.id === service) })
T.rota_assignments.push(camera('ap1', 'p1'), camera('ap2', 'p2'))
T.rota_checklist_progress = [...(T.rota_checklist_progress ?? []), { id: 'cp1', assignment_id: 'ap1', item_id: 'ci2', status: 'coordinator_verified' }, { id: 'cp2', assignment_id: 'ap1', item_id: 'ci3', status: 'head_verified' },
  { id: 'cp3', assignment_id: 'ap2', item_id: 'ci2', status: 'coordinator_verified' }, { id: 'cp4', assignment_id: 'ap2', item_id: 'ci3', status: 'coordinator_verified' }]
T.households = [{ id: 'h7', address_line1: 'Flat 14, Wilberforce House', address_line2: '221 Stretford Road', town: 'Manchester', postcode: 'M15 5TQ', has_children: true }]
T.household_members = [{ id: 'hm7', household_id: 'h7', kind: 'adult', user_id: 'u7', first_name: null, last_name: null, dob: null, gender: 'male', school: null, year_group: null }]
T.profile_sensitive = [{ user_id: 'u7', visa_type: 'skilled_worker', has_dbs: true, visa_has_expiry: true, visa_expiry: day(400), visa_note: 'Applied to extend; waiting on a decision.' }]
Object.assign(RPC, {
  // Somebody's birthday today, already wished, and one in two days, so the Dashboard's Celebrations card has
  // both kinds of row: the Owner's screenshot of 9 December 2026 was of a row on the day.
  birth_dates: [{ id: 'u1', dob: '1990-01-01', birthday: '01-01' }, { id: 'u7', dob: '1988-03-14', birthday: '03-14' },
    { id: 'w6', dob: `1999-${day(0).slice(5)}`, birthday: day(0).slice(5) }, { id: 'p-long', dob: `1985-${day(2).slice(5)}`, birthday: day(2).slice(5) }],
  celebration_wishes_today: [{ kind: 'birthday', people: ['w6'], count: 1, mine: true }],
  people_details: [{ id: 'u1', marital_status: 'single', joined_at: at(-400, 0), email_confirmed_at: at(-400, 1), last_sign_in_at: at(0, -2) },
    { id: 'u7', marital_status: 'married', joined_at: at(-212, 0), email_confirmed_at: at(-212, 2), last_sign_in_at: at(-3, 5) }],
  people_setup: [{ user_id: 'u1', joined: true, gaps: [], notifications: true, completed_at: at(-399, 0) },
    { user_id: 'u7', joined: true, gaps: ['addressLine1', 'postcode'], notifications: false, completed_at: null }],
  family_of: { spouse: [{ id: 'u1', first_name: 'Rohit', last_name: 'Test', gender: 'female' }], children: [], parents: [], siblings: [],
    written_people: { spouse: [], children: [{ id: 'w1', first_name: 'Hephzibah', last_name: 'Kunnumpurathu-Varghese', dob: '2015-06-07', gender: 'female', school: 'Stretford Grammar School', year_group: 'Year 7' },
      { id: 'w2', first_name: 'Joel', last_name: '', dob: '2019-11-02', gender: 'male', school: null, year_group: null }], parents: [], siblings: [] } },
})
// The answer to dbs_of() for that one person: a check somebody has verified.
const DBS_OF_WHOLE = { user_id: 'u7', first_name: whole.first_name, last_name: whole.last_name, dob: whole.dob, has_dbs: true, log: [],
  details: { kind: 'enhanced', certificate_number: '001234567890', surname: 'Kunnumpurathu-Varghese', issued_on: day(-500), workforce: 'both', update_service: true, share_code: null,
    consented_at: at(-200, 0), consent_wording: 'I agree.', verified_at: at(-190, 0), verified_by: 'u1', verified_by_name: 'Rohit Test', status_checked: true, certificate_seen: true, id_seen: false, seen: 'x' } }

// What Guest Pastors has in Recently deleted: a pastor with a long name, a visit of gp1's and one of somebody else's.
const BIN_GUESTS = [
  { id: 'bing1', kind: 'guest_pastor', item_id: 'gp9', label: 'Evangelist Bartholomew-Alexander Kunnumpurathu-Varghesekutty', deleted_at: at(-3, 0), deleted_by_name: 'Grace Mensah', kept_until: at(27, 0), parent_id: null },
  { id: 'bing2', kind: 'guest_visit', item_id: 'gv9', label: 'Pastor Gideon Clayton · Anniversary weekend and the leaders’ retreat · 14 Mar 2026', deleted_at: at(-1, 0), deleted_by_name: 'Paul Pastor', kept_until: at(29, 0), parent_id: 'gp1' },
  { id: 'bing3', kind: 'guest_visit', item_id: 'gv8', label: 'Anna George · A visit', deleted_at: at(-9, 0), deleted_by_name: null, kept_until: at(21, 0), parent_id: 'gp2' },
]

// GRID="head:page.volunteers:all,head:people.contacts:none": cells the church has changed in
// Access & Privileges, so a preview (VIEW) can be shown a page its role does not open out of the box.
if (process.env.GRID) T.role_permissions = [...(T.role_permissions ?? []), ...process.env.GRID.split(',').map((c) => { const [role_key, capability, reach] = c.split(':'); return { role_key, capability, reach } })]

const ROUTES = ['/', '/service-planner', '/availability', '/rota', '/checklists', '/debriefs', '/issues', '/set-lists',
  '/messages', '/team-chat', '/updates', '/polls', '/events', '/giving', '/departments', '/departments/d1',
  '/volunteers', '/families', '/dbs', '/expenses', '/purchases', '/church-card', '/staff-rota', '/calls', '/diary', '/giving-records', '/guest-pastors', '/guest-pastors/gp1', '/volunteers/u7', '/guest-form/abababababababababababababababab', '/guest-register/cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd', '/claim/0123456789abcdef0123456789abcdef', '/inventory', '/settings', '/settings/profile', '/settings/appearance', '/settings/notifications', '/settings/account', '/settings/general', '/settings/feedback', '/settings/timings',
  '/settings/retention', '/settings/display', '/settings/rota', '/settings/giving', '/settings/menu',
  '/feedback', '/church-feedback', '/newcomers', '/newcomers-day', '/newcomers-list', '/welcome', '/welcome/efefefefefefefefefefefefefefefef', '/stage', '/settings/stage', '/settings/access', '/settings/pages', '/settings/alerts', '/settings/look', '/settings/documentation', '/settings/logo',
  '/settings/data',
  // Every other page and room App.tsx has, so none of them goes unlooked-at.
  '/service-planner/templates', '/service-planner/n1', '/checklists/d1/n1', '/inventory/d1', '/stage/n1',
  '/countdown', '/songs', '/clock-in', '/on-my-way', '/registrations', '/registrations/new', '/door', '/prayer', '/serving',
  '/location', '/settings/notices', '/settings/health', '/settings/onboarding', '/settings/reception',
  '/settings/overwatch', '/settings/clock-in', '/settings/prayer', '/settings/calls', '/settings/video', '/settings/church',
  // Page by Page opens one page's settings at a time, by its anchor: each of them, so none goes unlooked-at.
  '/settings/pages#dashboard', '/settings/pages#events', '/settings/pages#availability', '/settings/pages#rota',
  '/settings/pages#checklists', '/settings/pages#clock-in', '/settings/pages#on-my-way',
  '/settings/pages#service-planner', '/settings/pages#set-lists', '/settings/pages#songs', '/settings/pages#stage',
  '/settings/pages#countdown', '/settings/pages#debriefs', '/settings/pages#issues', '/settings/pages#updates',
  '/settings/pages#messages', '/settings/pages#team-chat', '/settings/pages#polls', '/settings/pages#feedback',
  '/settings/pages#prayer', '/settings/pages#giving', '/settings/pages#registrations', '/settings/pages#door',
  '/settings/pages#departments', '/settings/pages#volunteers', '/settings/pages#families', '/settings/pages#dbs',
  '/settings/pages#inventory', '/settings/pages#service-pages', '/settings/pages#bell', '/settings/pages#alerts',
  '/settings/pages#expenses', '/settings/pages#app']

const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' })
const ctx = await b.newContext({ viewport: { width: WIDTH, height: Number(process.env.HEIGHT ?? 1000) }, deviceScaleFactor: 2, colorScheme: SCHEME, hasTouch: TOUCH })
if (VIEW && VIEW !== '1') {
  const view = ['head', 'assistant', 'member', 'coordinator'].includes(VIEW) ? { as: VIEW, departmentId: 'd1', departmentName: 'Media' } : { as: VIEW }
  await ctx.addInitScript((v) => sessionStorage.setItem('rim-view-as', v), JSON.stringify(view))
}
if (PALETTE || SEASON) await ctx.addInitScript(([palette, season]) => {
  if (location.protocol === 'about:') return
  if (palette) localStorage.setItem('rim-palette', palette)
  if (season) localStorage.setItem('rim-season', season)
}, [PALETTE, SEASON])
await ctx.addInitScript(([u]) => {
  // A blank page between two of Page by Page's sections has no storage of its own to sign in to.
  if (location.protocol === 'about:') return
  localStorage.setItem('sb-supabase-auth-token', JSON.stringify({ access_token: 'x.eyJzdWIiOiJ1MSIsImV4cCI6OTk5OTk5OTk5OX0.x',
    refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: u }))
}, [user])
if (ANDROID) {
  // The fonts an Android phone draws the app in, served from the page's own address.
  const dir = process.env.FONT_DIR
  await ctx.route('**/__android-fonts/*', (route) => route.fulfill({ path: `${dir}/${new URL(route.request().url()).pathname.split('/').pop()}`, contentType: 'font/woff2' }))
  await ctx.addInitScript(() => {
    if (location.protocol === 'about:') return
    const faces = [['Roboto', 'roboto', [400, 500, 600, 700]], ['Roboto Mono', 'roboto-mono', [400, 500, 600]]]
      .flatMap(([family, file, weights]) => weights.map((w) => `@font-face{font-family:'${family}';font-weight:${w};src:url(/__android-fonts/${file}-latin-${w}-normal.woff2) format('woff2')}`))
      .join('')
    const style = document.createElement('style')
    style.textContent = `${faces}:root{--font-sans:Roboto,sans-serif!important;--font-mono:'Roboto Mono',monospace!important}`
    // Before the page has a root there is nowhere to put it: wait for one.
    const put = () => document.documentElement && (document.documentElement.appendChild(style), true)
    if (!put()) new MutationObserver((_, watch) => put() && watch.disconnect()).observe(document, { childList: true })
  })
}
// CSP=1: the app's own pages are served with production's Content-Security-Policy (vercel.json), so
// something that needs a looser one (eval, a script from elsewhere) fails here as it would live.
if (process.env.CSP === '1') {
  const { readFileSync } = await import('node:fs')
  const vercel = JSON.parse(readFileSync(new URL('../../../vercel.json', import.meta.url), 'utf8'))
  const policy = vercel.headers.find((h) => h.source === '/(.*)').headers.find((x) => x.key === 'Content-Security-Policy').value
  await ctx.route(`${BASE}/**`, async (route) => {
    if (route.request().resourceType() !== 'document') return route.continue()
    const res = await route.fetch()
    return route.fulfill({ response: res, headers: { ...res.headers(), 'content-security-policy': policy.replace("connect-src 'self'", "connect-src 'self' http://supabase.test") } })
  })
}
// Paid with the church card (0413): owed to nobody, no account, and closed once approved.
T.expense_claims.push({ ...T.expense_claims[0], id: 'ec-card', number: 21, status: 'approved', held_status: null, church_card: true, owed_to: null, owed_guest: null, owed_to_name: 'Church card', account_name: '', sort_code: null, account_number: null, account_last4: '', what_for: 'Flowers for the front', payee_email: null, events: [] })
// Self sponsored (0434): the same, and whoever paid does not want it back.
T.expense_claims.push({ ...T.expense_claims.at(-1), id: 'ec-self', number: 22, self_sponsored: true, owed_to_name: 'Self sponsored', what_for: 'Cakes for the youth night' })
// EMPTY=1: a church with nothing in it yet. Who is signed in, their role, the tour they have seen and the settings stay; every other
// table has no rows, and every list inside an RPC's answer is an empty one.
if (process.env.EMPTY === '1') {
  const keep = ['app_settings', 'user_roles', 'profiles', 'onboarding']
  for (const t of Object.keys(T)) if (!keep.includes(t)) T[t] = []
  T.profiles = T.profiles.filter((x) => x.id === user.id)
  T.user_roles = T.user_roles.filter((x) => x.user_id === user.id)
  const bare = (v) => (Array.isArray(v) ? [] : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, bare(x)])) : v)
  for (const fn of Object.keys(RPC)) RPC[fn] = bare(RPC[fn])
}
// OFFLINE=1: the page opens, then the connection goes, before CLICK and TYPE. Nothing after that is answered.
let offline = false

// WEATHER=<a WMO code>: the sky now (3, cloudy, unless said). WEATHER=off: the service does not answer.
await ctx.route('https://api.open-meteo.com/**', (route) => {
  const { WEATHER = '3' } = process.env
  if (offline || WEATHER === 'off') return route.abort('internetdisconnected')
  return route.fulfill({ json: {
    current: { time: `${day(0)}T09:30`, temperature_2m: 12.5, apparent_temperature: 10.1, weather_code: Number(WEATHER), is_day: 1, wind_speed_10m: 9.4 },
    daily: { time: [0, 1, 2, 3, 4, 5, 6].map(day), weather_code: [Number(WEATHER), 61, 0, 71, 45, 95, 2], temperature_2m_max: [13, 9.6, 7, 1.2, 4, 8, 10], temperature_2m_min: [6.4, 3, -0.4, -5, 0, 2, 4], precipitation_probability_max: [100, 80, 0, 60, 5, 90, null] },
  } })
})

await ctx.route('http://supabase.test/**', async (route) => {
  const req = route.request(); const url = req.url()
  if (offline) return route.abort('internetdisconnected')
  if (url.includes('/auth/v1/')) return route.fulfill({ json: user })
  // FN_PDF=<a .pdf file>: push-notify answers a claim's Download / Preview PDF with it (0361).
  if (url.includes('/functions/v1/push-notify') && process.env.FN_PDF) {
    const { readFileSync } = await import('node:fs')
    return route.fulfill({ status: 200, contentType: 'application/pdf', body: readFileSync(process.env.FN_PDF) })
  }
  if (url.includes('/realtime/')) return route.abort()
  // LOGO=1: the church has a logo, a wide wordmark, so the pages that draw it can be looked at with one
  // (the top bar's mark needs app_settings.logo_url too; the pages opened from a link ask church_logo_path()).
  if (process.env.LOGO === '1' && url.includes('/storage/v1/object/sign/branding/')) {
    if (req.method() === 'POST') return route.fulfill({ json: { signedURL: '/object/sign/branding/logo/church.svg?token=sweep' } })
    return route.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 72"><rect width="300" height="72" rx="14" fill="#0b57d0"/><text x="150" y="47" font-family="sans-serif" font-size="30" font-weight="700" fill="#fff" text-anchor="middle">Rehoboth Intl</text></svg>' })
  }
  if (url.includes('/rest/v1/rpc/')) {
    // Your own profile comes through my_profile() (0126), the Owner's view
    // of everybody's contacts through people_contacts(); profiles itself
    // no longer hands out email or phone (0127).
    const fn = new URL(url).pathname.split('/rpc/')[1]
    // my_profile() is your own row and no other. The client asks for a list and takes the one row
    // itself now (postgrest-js no longer sends the "one object" header for maybeSingle), so every
    // profile in the fixtures came back, the client called that "more than one row", and the app
    // ran with nobody's profile: no name in the greeting, and a tour that never started.
    const rows = fn === 'my_profile' ? (T.profiles ?? []).filter((p) => p.id === user.id)
      : fn === 'people_contacts' ? (T.profiles ?? []).filter((p) => !req.postDataJSON()?.p_ids || req.postDataJSON().p_ids.includes(p.id)).map((p) => ({ id: p.id, email: p.email ?? null, phone: p.phone ?? null,
        emergency_contact_name: p.emergency_contact_name ?? null, emergency_contact_phone: p.emergency_contact_phone ?? null, emergency_contact_relation: p.emergency_contact_relation ?? null }))
      : null
    if (fn === 'dbs_of' && req.postDataJSON()?.p_person === 'u7') return route.fulfill({ json: DBS_OF_WHOLE })
    // Recently deleted answers by kind (0373): a claim under Expense Claims, a pastor and a visit under Guest Pastors.
    if (fn === 'recycle_bin_list' && String(req.postDataJSON()?.p_kind).startsWith('guest_')) return route.fulfill({ json: BIN_GUESTS.filter((b) => b.kind === req.postDataJSON().p_kind) })
    if (fn === 'church_look') return route.fulfill({ json: LOOK })
    if (fn === 'church_logo_path') return route.fulfill({ json: process.env.LOGO === '1' ? 'logo/church.svg' : null })
    if (rows === null && fn in RPC) return route.fulfill({ json: RPC[fn] })
    if (rows === null) return route.fulfill({ json: url.includes('can_edit_set_list') ? true : null })
    if ((req.headers()['accept'] || '').includes('pgrst.object'))
      return rows.length ? route.fulfill({ json: rows[0] }) : route.fulfill({ status: 406, json: { code: 'PGRST116', message: 'no rows' } })
    return route.fulfill({ json: rows })
  }
  if (req.method() !== 'GET') return route.fulfill({ status: 204, body: '' })
  const t = new URL(url).pathname.replace('/rest/v1/', '')
  // NAV=<file>: the church's own saved menu, so the menu is drawn as the church has it
  // (its headings, its order, its names for pages) and not as the app would with none.
  if (t === 'app_settings' && NAV && new URL(url).searchParams.get('select') === 'nav_layout') {
    const row = { nav_layout: NAV }
    return route.fulfill({ json: (req.headers().accept ?? '').includes('vnd.pgrst.object') ? row : [row] })
  }
  let rows = t === 'app_owner' ? [{ user_id: 'u1' }] : (T[t] ?? [])
  // Honour simple eq filters, so a page asking for one row (a team by id)
  // gets that row rather than the whole table.
  for (const [k, v] of new URL(url).searchParams)
    if (v.startsWith('eq.') && rows.length && k in rows[0]) rows = rows.filter((r) => String(r[k]) === v.slice(3))
    // "not null" and "one of these": the guest pastors' ledger asks for paid claims owed to a guest, and gets those.
    else if (v === 'not.is.null') rows = rows.filter((r) => r[k] != null)
    else if (v.startsWith('in.(') && rows.length && k in rows[0]) rows = rows.filter((r) => v.slice(4, -1).split(',').map((x) => x.replace(/^"|"$/g, '')).includes(String(r[k])))
  if ((req.headers()['accept'] || '').includes('pgrst.object'))
    return rows.length ? route.fulfill({ json: rows[0] }) : route.fulfill({ status: 406, json: { code: 'PGRST116', message: 'no rows' } })
  return route.fulfill({ json: rows })
})

const p = await ctx.newPage()
let errors = []
p.on('pageerror', (e) => errors.push(`crash: ${e.message}`))
p.on('console', (m) => {
  if (m.type() === 'error' && !/Failed to load resource|WebSocket|realtime/i.test(m.text())) errors.push(m.text().slice(0, 200))
})

/*
 * TOUR=1: the tour, step by step, as somebody who has seen none of it.
 *
 * A step's card has to be whole on the screen and its buttons have to be
 * there to press. The Owner's screenshot of 11 December 2026 was a step
 * with so much to say that the card ran off the bottom of a phone and took
 * Next and Skip with it; and the tour lets nothing underneath be pressed,
 * so nobody could get out. No test in jsdom can see that: nothing there
 * has a size.
 */
if (TOUR) {
  const tall = Number(process.env.HEIGHT ?? 1000)
  await p.goto(BASE + '/')
  let bad = 0
  let walked = 0
  let scrolled = 0
  let was = null
  for (let n = 0; n < 250; n += 1) {
    // The next step: its own key on the overlay, and its card landed.
    let key = null
    for (let waited = 0; waited < 9000; waited += 150) {
      key = await p.evaluate(() => {
        const o = document.querySelector('[data-tour-overlay]')
        return o && o.querySelector('[role="dialog"]') ? o.getAttribute('data-tour-step') : null
      })
      if (key && key !== was) break
      if (!key && was && waited > 1500) break
      await p.waitForTimeout(150)
    }
    if (!key || key === was) break
    was = key
    await p.waitForTimeout(450)
    // The fixtures have somebody handing over the church card, and that asks at once, over the tour too: put it away as a person would.
    const asks = p.locator('[role="dialog"]:not([data-tour-overlay] *)').getByRole('button', { name: /close/i })
    if (await asks.count()) { await asks.first().click({ timeout: 2000 }).catch(() => {}); await p.waitForTimeout(400) }
    const seen = await p.evaluate(() => {
      const card = document.querySelector('[data-tour-overlay] [role="dialog"]')
      const vw = window.innerWidth
      const vh = window.innerHeight
      const r = card.getBoundingClientRect()
      const out = []
      const inside = (b) => b.top >= -0.5 && b.left >= -0.5 && b.bottom <= vh + 0.5 && b.right <= vw + 0.5
      if (!inside(r)) out.push(`the card is off the screen (top ${Math.round(r.top)}, bottom ${Math.round(r.bottom)} of ${vh}; left ${Math.round(r.left)}, right ${Math.round(r.right)} of ${vw})`)
      for (const b of card.querySelectorAll('button')) {
        if (b.disabled) continue
        const br = b.getBoundingClientRect()
        const name = b.textContent.trim()
        if (!inside(br)) { out.push(`"${name}" is off the screen`); continue }
        const top = document.elementFromPoint(br.left + br.width / 2, br.top + br.height / 2)
        if (!top || !(b === top || b.contains(top))) out.push(`"${name}" has something over it`)
      }
      const words = card.querySelector('[data-tour-words]')
      const scrolls = !!words && words.scrollHeight > words.clientHeight + 1
      if (scrolls) {
        // More than fits: then it has to scroll to its last word, and Tab has to reach it.
        words.scrollTop = words.scrollHeight
        const last = words.lastElementChild.getBoundingClientRect()
        const wr = words.getBoundingClientRect()
        if (last.bottom > wr.bottom + 1) out.push('the words do not scroll to their end')
        if (words.tabIndex !== 0) out.push('the words scroll and the keyboard cannot reach them')
        words.scrollTop = 0
      }
      return { title: card.querySelector('h2')?.textContent ?? '', where: location.pathname, height: Math.round(r.height), scrolls, out }
    })
    walked += 1
    if (seen.scrolls) scrolled += 1
    const problems = [...seen.out, ...errors]
    errors = []
    if (problems.length) bad += 1
    console.log(`${problems.length ? 'FAIL' : 'ok  '} ${key.padEnd(10)} ${seen.where}  ${seen.title}  (${seen.height}px${seen.scrolls ? ', scrolls' : ''})${problems.length ? '\n       ' + problems.join('\n       ') : ''}`)
    if (SHOTS && (seen.scrolls || problems.length)) await p.screenshot({ path: `${S}/tour_${key.replace(/[^0-9a-z]+/g, '-')}_${TAG}.png` })
    const go = p.locator('[data-tour-overlay] [role="dialog"]').getByRole('button', { name: /^(Next|Done)/ })
    // Pressed as a finger or a mouse would: a button nothing can reach fails here too.
    await go.click({ timeout: 4000 }).catch(() => {})
  }
  const left = await p.locator('[data-tour-overlay]').count()
  if (left) { bad += 1; console.log('FAIL the tour did not end: Next could not be pressed on the step above') }
  if (!walked) {
    bad += 1
    console.log('FAIL the tour did not start')
    if (errors.length) console.log('       ' + errors.join('\n       '))
    if (SHOTS) await p.screenshot({ path: `${S}/tour_did-not-start_${TAG}.png` })
  }
  await b.close()
  const size = `${WIDTH}x${tall}, ${SCHEME}, ${TOUCH ? 'touch' : 'mouse'}`
  console.log(bad ? `\n${bad} tour step(s) with problems at ${size}` : `\nAll ${walked} tour steps fit at ${size} (${scrolled} scroll)`)
  process.exit(bad ? 1 : 0)
}

let failed = 0
const only = process.env.ONLY ? process.env.ONLY.split(',') : null
// ONLY="/expenses?claim=ec3" follows a link to a page that is listed, as somebody sent it would.
const routes = only ? only.filter((r) => ROUTES.includes(r.split('?')[0]) || ROUTES.includes(r)) : ROUTES
let found = 0
for (const route of routes) {
  errors = []
  if (offline) {
    offline = false
    await ctx.setOffline(false)
  }
  if (route.includes('#')) await p.goto('about:blank')
  await p.goto(BASE + route)
  await p.waitForTimeout(2200)
  if (process.env.OFFLINE === '1') {
    offline = true
    await ctx.setOffline(true)
    await p.waitForTimeout(300)
  }
  // CLICK="Raise a claim,Who is owed": press each button of that name, in turn, before anything is measured.
  // An option in an open list counts too: CLICK="Raise a claim,Category,Honorarium" chooses one.
  // So does one of a set of choices: CLICK="Add a visit,Ask them".
  // And something in a menu: CLICK="Actions for Message,Take who leads from a rota".
  for (const asked of (process.env.CLICK ?? '').split(',').filter(Boolean)) {
    // "type:Find somebody=gideon" types into the box of that name in the middle of the presses, a key at a time.
    if (asked.startsWith('type:')) {
      const [label, ...words] = asked.slice(5).split('=')
      const box = p.getByLabel(label, { exact: true }).first()
      await box.fill('')
      await box.pressSequentially(words.join('='), { delay: 40 })
      await p.waitForTimeout(700)
      continue
    }
    // "in:May we contact you?=No" is the button of that name in the question of that name: a form with several
    // Yes and No rows has only one of each inside a question. The row is the last group so named, inside its heading's.
    if (asked.startsWith('in:')) {
      const [group, ...button] = asked.slice(3).split('=')
      await p.getByRole('group', { name: group, exact: true }).last().getByRole('button', { name: button.join('='), exact: true }).click()
      await p.waitForTimeout(350)
      continue
    }
    // "=Next" is the button called exactly that: the tour's Next, and not a calendar's "Next month" behind it.
    if (asked.startsWith('=')) {
      await p.getByRole('button', { name: asked.slice(1), exact: true }).first().click()
      await p.waitForTimeout(350)
      continue
    }
    // "@Export" is the button of that name in the sheet that is open, and not the one behind it that opened it.
    // "@~don’t have it" is the sheet's button whose name has those words in it: a name with a comma in it cannot be
    // written whole here, where a comma is what parts one press from the next.
    if (asked.startsWith('@~')) {
      await p.getByRole('dialog').last().getByRole('button', { name: asked.slice(2), exact: false }).first().click()
      await p.waitForTimeout(600)
      continue
    }
    if (asked.startsWith('@')) {
      await p.getByRole('dialog').last().getByRole('button', { name: asked.slice(1), exact: true }).first().click()
      await p.waitForTimeout(1200)
      continue
    }
    const name = asked
    // A switch is a hidden box under its own drawing, so it is pressed as a keyboard does.
    const flip = p.getByRole('switch', { name, exact: true })
    if (await flip.count()) {
      await flip.first().press('Space')
      await p.waitForTimeout(350)
      continue
    }
    await p.getByRole('button', { name, exact: false }).or(p.getByRole('tab', { name, exact: true })).or(p.getByRole('combobox', { name, exact: false })).or(p.getByRole('option', { name, exact: false })).or(p.getByRole('radio', { name, exact: false })).or(p.getByRole('menuitem', { name, exact: false })).first().click()
    await p.waitForTimeout(350)
  }
  // VIEW=1: a picture of the screen as it stands after the clicks, and no more of the page than that: for
  // something drawn over the page (the tour's card, a guide), which a whole-page picture cannot show.
  if (VIEW === '1') {
    await p.waitForTimeout(900)
    await p.screenshot({ path: `${S}/view_${route.replace(/[^a-z0-9]+/gi, '_')}_${WIDTH}.png` })
    console.log('view  ', route)
    continue
  }
  // SLIDE="Dismiss: Copied:160": hold the control of that name and drag it that many pixels to the right (or
  // left, if negative), in steps, as a hand does: a toast slid off the screen. PROBE then says what is left.
  if (process.env.SLIDE) {
    const at = process.env.SLIDE.lastIndexOf(':')
    const box = await p.getByRole('button', { name: process.env.SLIDE.slice(0, at), exact: false }).first().boundingBox()
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    await p.mouse.move(x, y)
    await p.mouse.down()
    for (let step = 1; step <= 12; step += 1) {
      await p.mouse.move(x + (Number(process.env.SLIDE.slice(at + 1)) * step) / 12, y)
      await p.waitForTimeout(15)
    }
    await p.mouse.up()
    await p.waitForTimeout(350)
  }
  // PROBE="<expression>": evaluate it in the page and print what it gives, to measure something a check flagged.
  if (process.env.PROBE) console.log('probe', JSON.stringify(await p.evaluate(process.env.PROBE)))
  // HEAR="How soon,Category": what the browser tells a screen reader about the control of that name: what it is,
  // whether it is required or refused, and the reason read out with it. A picture cannot show any of that.
  for (const name of (process.env.HEAR ?? '').split(',').filter(Boolean)) {
    const { nodes } = await (await ctx.newCDPSession(p)).send('Accessibility.getFullAXTree')
    for (const n of nodes.filter((x) => !x.ignored && x.name?.value === name && /radiogroup|combobox|textbox|group/.test(x.role?.value ?? ''))) {
      const is = (k) => n.properties?.find((x) => x.name === k)?.value?.value
      console.log('hear ', JSON.stringify({ name, role: n.role.value, required: is('required'), invalid: is('invalid'), description: n.description?.value ?? '' }))
    }
  }
  // DRAG="Reorder Conclusion:-260": hold the grip of that name and drag it that many pixels down (or up,
  // if negative), in steps, as a hand does. The shot then shows where the row landed.
  if (process.env.DRAG) {
    const [grip, by] = process.env.DRAG.split(':')
    const box = await p.getByRole('button', { name: grip, exact: false }).first().boundingBox()
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    await p.mouse.move(x, y)
    await p.mouse.down()
    for (let step = 1; step <= 20; step += 1) {
      await p.mouse.move(x, y + (Number(by) * step) / 20)
      await p.waitForTimeout(25)
    }
    await p.mouse.up()
    await p.waitForTimeout(400)
  }
  // DOWNLOAD="JPG": press the button of that name and keep the file it hands over, in $S, so what an
  // export draws can be looked at. With CLICK="Actions for this service,Export" it is the running order.
  if (process.env.DOWNLOAD) {
    const [file] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: process.env.DOWNLOAD, exact: false }).first().click()])
    const to = `${S}/download_${file.suggestedFilename().replace(/[^A-Za-z0-9._-]+/g, '_')}`
    await file.saveAs(to)
    console.log(`saved ${to}`)
  }
  // TYPE="Find somebody=gideon": type into the box with that label before anything is measured.
  if (process.env.TYPE) {
    const [label, ...words] = process.env.TYPE.split('=')
    await p.getByLabel(label, { exact: true }).first().fill(words.join('='))
    await p.waitForTimeout(400)
  }
  const { scroll, client } = await p.evaluate(() => ({
    scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }))
  const problems = [...errors]
  if (scroll > client) problems.push(`scrolls sideways by ${scroll - client}px`)
  // A query whose answer did not parse shows a line on the page rather
  // than an error in the console, so the page looked "clean" while half of
  // it was missing. Usually the fixtures above lack a field; either way it
  // is a page nobody could check.
  const shape = await p.getByText('not in the shape the app expects', { exact: false }).count()
  if (shape) problems.push(`${shape} answer(s) not in the shape the app expects`)
  // Folded explanations open, so what they hold is looked at too.
  await p.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)))
  await p.waitForTimeout(150)
  const defects = await p.evaluate(detect)
  found += defects.length
  for (const d of defects) problems.push(`${d.kind}: ${d.what} — ${d.detail}`)
  if (SHOTS) await p.screenshot({ path: `${S}/sweep${route.replace(/\//g, '_')}_${TAG}.png`, fullPage: true })
  // NEAR="Tax declaration": a second, screen-sized shot with those words in the middle, for a part of a long page.
  if (SHOTS && process.env.NEAR) {
    await p.getByText(process.env.NEAR, { exact: false }).first().evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await p.waitForTimeout(300)
    await p.screenshot({ path: `${S}/sweep${route.replace(/\//g, '_')}_${TAG}_near.png` })
  }
  // The bell's panel has to be the top thing wherever it opens, on every page and however far the
  // page is scrolled. On the Pastor's Diary the week's own sticky day header was drawn across it
  // (the Owner's screenshot, 5 December 2026): anything in a page raised as high as the top bar
  // does that. BELL=0 skips it.
  if (process.env.BELL !== '0') {
    const bell = p.getByRole('button', { name: 'Notifications', exact: true })
    // A question that opened with the page covers the bell, as it should: the church card being handed over.
    if (await bell.count() && !(await p.locator('[aria-modal=true]').count())) {
      const tall = await p.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)
      const over = new Set()
      for (const y of [0, 300, 600, 900].filter((top) => top === 0 || top <= tall)) {
        await p.evaluate((top) => window.scrollTo(0, top), y)
        await bell.first().click()
        await p.waitForTimeout(120)
        const what = await p.evaluate(() => {
          const panel = document.querySelector('[data-tour="bell"]')?.parentElement?.querySelector(':scope > div')
          if (!panel) return ['the panel did not open']
          const r = panel.getBoundingClientRect()
          const seen = []
          for (let i = 1; i < 8; i += 1) for (let j = 1; j < 8; j += 1) {
            const x = r.left + (r.width * i) / 8
            const yy = r.top + (r.height * j) / 8
            if (x < 0 || yy < 0 || x >= window.innerWidth || yy >= window.innerHeight) continue
            const el = document.elementFromPoint(x, yy)
            if (el && !panel.contains(el)) seen.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ').slice(0, 4).join('.')}`)
          }
          return [...new Set(seen)]
        })
        what.forEach((w) => over.add(w))
        await bell.first().click()
        await p.waitForTimeout(40)
      }
      await p.evaluate(() => window.scrollTo(0, 0))
      if (over.size) {
        found += 1
        problems.push(`drawn over the notifications panel: ${[...over].slice(0, 3).join(' ; ')}`)
      }
    }
  }
  console.log(`${problems.length ? 'FAIL' : 'ok  '} ${route}${problems.length ? '\n       ' + problems.join('\n       ') : ''}`)
  if (problems.length) failed += 1
}
await b.close()
const how = `${WIDTH}px, ${SCHEME}, ${TOUCH ? 'touch' : 'mouse'}`
console.log(failed ? `\n${failed} page(s) with problems at ${how} (${found} visual defect(s))` : `\nAll ${routes.length} pages clean at ${how}`)
process.exit(failed ? 1 : 0)
