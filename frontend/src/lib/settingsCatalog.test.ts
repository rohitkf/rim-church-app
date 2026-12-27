import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, type AppSettings } from './appSettings'
import { DISPLAY_DEFAULTS, readDisplay } from './display'
import { PAGE_RULES } from './pageAccess'
import { PERMISSIONS } from './permissionMatrix'
import { PAGE_ROOMS, SETTINGS_PAGES, capabilitiesFor, pageForSlug, pageSlug } from './pageSettings'
import {
  ALERTS,
  APP,
  BELL,
  SERVICE_PAGES,
  SERVICE_PAGES_REF,
  SETTINGS_CATALOG,
  columnsOf,
  pageName,
  settingsForPage,
  FEEDBACK_ROOM,
  GENERAL_ROOM,
  settingsForRoom,
} from './settingsCatalog'

/*
 * The catalog is the one place a setting is written down, and Page by
 * page is drawn from it — so what it leaves out, no page shows, and a
 * page it names wrongly files the setting nowhere.
 */

/** The settings-row columns that are not a setting of their own: the logo, the two objects, the colour, one nothing reads, and one the Owner alone sets on the Church Card Tracker (0448). */
const NOT_A_ROW: (keyof AppSettings)[] = [
  'logo_url',
  'video_tutorial_url',
  'display',
  'overwatch_pages',
  'coordinator_color',
  'planner_upcoming_limit',
  'church_card_keep_months',
]

const KNOWN_PAGES = new Set([...SETTINGS_PAGES.map((p) => p.to), SERVICE_PAGES_REF])

describe('the settings catalog', () => {
  it('lets every dial land on what the app starts with: HMRC’s 10,000 miles was between two marks', () => {
    const stuck = SETTINGS_CATALOG.flatMap((e) =>
      e.kind === 'dial' ? [[e.id, ((e.fallback as number) - e.min) % (e.dialStep ?? 1)] as const] : [],
    ).filter(([, off]) => Math.abs(off) > 1e-9)
    expect(stuck).toEqual([])
  })

  it('names every column of the settings row that is a setting, once', () => {
    const ids = SETTINGS_CATALOG.map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
    const columns = new Set(columnsOf(SETTINGS_CATALOG))
    for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof AppSettings)[]) {
      if (NOT_A_ROW.includes(key)) continue
      expect(columns.has(key), key).toBe(true)
    }
  })

  it('names every preference inside display', () => {
    const ids = new Set(SETTINGS_CATALOG.map((e) => e.id))
    const leaves = (prefix: string, value: unknown): string[] =>
      typeof value === 'object' && value !== null
        ? Object.entries(value).flatMap(([k, v]) => leaves(`${prefix}.${k}`, v))
        : [prefix]
    for (const path of leaves('display', DISPLAY_DEFAULTS)) expect(ids.has(path), path).toBe(true)
  })

  it('files each setting under pages that exist, and says their names', () => {
    for (const entry of SETTINGS_CATALOG) {
      expect(entry.affects.length, entry.id).toBeGreaterThan(0)
      for (const ref of entry.affects) {
        expect(KNOWN_PAGES.has(ref), `${entry.id} → ${ref}`).toBe(true)
        expect(pageName(ref)).not.toBe(ref)
      }
    }
    expect(pageName('/rota')).toBe('Team Rota')
    expect(pageName(BELL)).toBe('Notifications')
    expect(pageName(SERVICE_PAGES_REF)).toBe('Services')
  })

  it('reads back what it writes, at every default', () => {
    for (const entry of SETTINGS_CATALOG) {
      const written = entry.put({}, entry.fallback as never)
      expect(entry.get(written), entry.id).toEqual(entry.fallback)
      // And a stored null is a value, not a gap to fill with the default.
      if (entry.kind === 'forever') expect(entry.get({ [entry.keys[0]]: null })).toBeNull()
    }
    const forever = SETTINGS_CATALOG.find((e) => e.id === 'team_chat_retention_days')!
    expect(forever.get({ team_chat_retention_days: null })).toBeNull()
    const closes = SETTINGS_CATALOG.find((e) => e.id === 'availability_closes_time')!
    expect(closes.get({ availability_closes_time: '22:30:00' })).toBe('22:30')
    expect(closes.put({}, '22:30' as never)).toEqual({ availability_closes_time: '22:30:00' })
    const panel = SETTINGS_CATALOG.find((e) => e.id === 'display.dashboard.show.activity')!
    expect(readDisplay(panel.put({}, false as never).display).dashboard.show.activity).toBe(false)
  })

  it('lets the church set the Dashboard’s call-time card: whether, from when, until when, for whom', () => {
    const ids = ['show', 'days', 'stayMinutes', 'who', 'countdown', 'next'].map((k) => `display.callTimes.${k}`)
    const entries = ids.map((id) => SETTINGS_CATALOG.find((e) => e.id === id)!)
    expect(entries.every(Boolean)).toBe(true)
    expect(settingsForPage('/').map((e) => e.id)).toEqual(expect.arrayContaining(ids))
    // Each writes its own key and leaves the others, and the rest of the display, as they were.
    const draft = { display: { celebrations: { weeks: 3 }, callTimes: { who: 'rota' } } }
    const stay = entries[2].put(draft, 20 as never)
    expect(readDisplay(stay.display).callTimes).toMatchObject({ stayMinutes: 20, who: 'rota', days: 7 })
    expect(readDisplay(stay.display).celebrations.weeks).toBe(3)
    expect(readDisplay(entries[3].put({}, 'rota' as never).display).callTimes.who).toBe('rota')
    // The dials and choices wait on the switch: off, there is nothing to tune.
    const off = { display: { callTimes: { show: false } } }
    for (const entry of entries.slice(1)) {
      expect(entry.when?.(off), entry.id).toBe(false)
      expect(entry.when?.({}), entry.id).toBe(true)
    }
  })

  it('lets the church choose the colour behind “Your sessions”, as swatches, on the Dashboard', () => {
    const entry = SETTINGS_CATALOG.find((e) => e.id === 'display.sessions.colour')!
    expect(entry).toBeTruthy()
    expect(settingsForPage('/').map((e) => e.id)).toContain(entry.id)
    if (entry.kind !== 'choice') throw new Error('a choice')
    expect(entry.style).toBe('swatch')
    expect(entry.options.map((o) => o.label)).toEqual(['Blue', 'Indigo', 'Teal', 'Green', 'Orange', 'Plain'])
    expect(entry.fallback).toBe('blue')
    // It writes its own key and leaves the rest of the display as it was.
    const next = entry.put({ display: { callTimes: { who: 'rota' } } }, 'teal')
    expect(readDisplay(next.display).sessions.colour).toBe('teal')
    expect(readDisplay(next.display).callTimes.who).toBe('rota')
    expect(entry.get(next)).toBe('teal')
  })

  it('gives each page the settings that move it', () => {
    // Each setting has one home. The rota keeps what is only the rota's…
    const rota = settingsForPage('/rota').map((e) => e.id)
    expect(rota).toContain('always_show_my_services')
    expect(rota).not.toContain('issue_open_minutes_before')
    // …and what every service page shares is in Services, once.
    const shared = settingsForPage(SERVICE_PAGES_REF).map((e) => e.id)
    expect(shared).toEqual(
      expect.arrayContaining(['rota_window_days', 'lead_in_minutes', 'edit_grace_minutes', 'display.lists.upcomingOpen', 'display.lists.finishedOpen', 'service_retention_days']),
    )
    for (const id of shared) expect(rota, id).not.toContain(id)
    // No setting is filed under two pages.
    for (const entry of SETTINGS_CATALOG) expect(entry.affects, entry.id).toHaveLength(1)
    expect(settingsForPage('/team-chat').map((e) => e.id)).toEqual(['team_chat_retention_days'])
    // What is the whole church's has a room of its own, and its page points there.
    expect(settingsForPage(BELL)).toEqual([])
    expect(settingsForRoom(GENERAL_ROOM).map((e) => e.id)).toEqual(['timezone', 'notification_keep_count', 'toast_seconds', 'recycle_bin_days', 'notification_retention_days'])
    expect(settingsForRoom(FEEDBACK_ROOM).map((e) => e.id)).toEqual(['feedback_retention_days'])
    expect(PAGE_ROOMS[BELL].map((r) => r.to)).toContain(GENERAL_ROOM)
    expect(PAGE_ROOMS['/availability'].map((r) => r.to)).toContain(GENERAL_ROOM)
    expect(PAGE_ROOMS['/feedback'].map((r) => r.to)).toContain(FEEDBACK_ROOM)
    // Every setting is drawn somewhere exactly once: in its room, or under its page.
    for (const entry of SETTINGS_CATALOG) {
      const homes = (entry.room ? 1 : 0) + SETTINGS_PAGES.filter((p) => settingsForPage(p.to).includes(entry)).length
      expect(homes, entry.id).toBe(1)
    }
    // Every service page points to them instead.
    for (const page of SERVICE_PAGES) expect(PAGE_ROOMS[page].map((r) => r.to)).toContain('/settings/pages#service-pages')
  })
})

describe('how the deadline for answers is set (0309)', () => {
  const entry = (id: string) => SETTINGS_CATALOG.find((e) => e.id === id)!
  const shown = (id: string, draft: Partial<AppSettings>) => entry(id).when?.(draft) ?? true

  it('offers the two ways, on Availability, and starts on the night before', () => {
    const mode = entry('availability_closes_mode')
    expect(mode.kind).toBe('choice')
    if (mode.kind !== 'choice') return
    expect(mode.options).toEqual([
      { value: 'clock', label: 'The night before' },
      { value: 'hours', label: 'Hours before the service' },
    ])
    expect(mode.affects).toEqual(['/availability'])
    expect(mode.get({})).toBe('clock')
    expect(mode.put({}, 'hours')).toEqual({ availability_closes_mode: 'hours' })
    // Anything else it could be handed is the night before, never a third rule.
    expect(mode.put({}, 'nonsense')).toEqual({ availability_closes_mode: 'clock' })
  })

  it('shows the time under the night before, and the hours under hours before — never both', () => {
    expect(shown('availability_closes_time', {})).toBe(true)
    expect(shown('availability_closes_hours', {})).toBe(false)
    expect(shown('availability_closes_time', { availability_closes_mode: 'hours' })).toBe(false)
    expect(shown('availability_closes_hours', { availability_closes_mode: 'hours' })).toBe(true)
  })

  it('takes from the start of the service to a week before, as the database does (0310)', () => {
    const hours = entry('availability_closes_hours')
    expect(hours.kind).toBe('dial')
    if (hours.kind !== 'dial') return
    expect([hours.min, hours.max, hours.unit, hours.fallback, hours.zeroText]).toEqual([0, 168, 'hours', 12, 'When it begins'])
  })

  it('sets how long before the deadline people are reminded, and Never (0310)', () => {
    const remind = entry('availability_reminder_hours')
    expect(remind.kind).toBe('dial')
    if (remind.kind !== 'dial') return
    expect([remind.min, remind.max, remind.unit, remind.fallback, remind.zeroText]).toEqual([0, 168, 'hours', 24, 'Never'])
    expect(remind.affects).toEqual(['/availability'])
    // Whichever way the deadline is said: it is not one of the two choices' own controls.
    expect(remind.when).toBeUndefined()
  })

  it('lets the church turn the heads’ notice off, and starts with it on (0310)', () => {
    const notice = entry('availability_closed_notice')
    expect(notice.kind).toBe('switch')
    if (notice.kind !== 'switch') return
    expect(notice.fallback).toBe(true)
    expect(notice.put({}, false)).toEqual({ availability_closed_notice: false })
  })
})

describe('Page by Page', () => {
  it('lists every page in the menu, and the three places that are not pages', () => {
    const tos = SETTINGS_PAGES.map((p) => p.to)
    expect(tos).toEqual(
      expect.arrayContaining(['/', '/service-planner', '/availability', '/rota', '/checklists', '/set-lists', '/debriefs', '/inventory', BELL, ALERTS, APP]),
    )
    expect(tos).not.toContain('/serving')
    expect(new Set(tos).size).toBe(tos.length)
  })

  it('gives every page something to set, and every rule a page', () => {
    for (const page of SETTINGS_PAGES) {
      const has =
        settingsForPage(page.to).length > 0 ||
        capabilitiesFor(PERMISSIONS, page.to).length > 0 ||
        !!PAGE_RULES[page.to] ||
        (PAGE_ROOMS[page.to] ?? []).length > 0
      expect(has, page.label).toBe(true)
    }
    // Every row of the grid lands on at least one page, so none is unreachable.
    const filed = new Set(SETTINGS_PAGES.flatMap((p) => capabilitiesFor(PERMISSIONS, p.to).flatMap((a) => a.capabilities.map((c) => c.action))))
    for (const c of PERMISSIONS.flatMap((a) => a.capabilities)) expect(filed.has(c.action), c.action).toBe(true)
    // And every page an area or a row names is one of these pages.
    for (const area of PERMISSIONS) {
      for (const ref of area.pages) expect(KNOWN_PAGES.has(ref), `${area.area} → ${ref}`).toBe(true)
      for (const c of area.capabilities) for (const ref of c.at ?? []) expect(KNOWN_PAGES.has(ref), `${c.action} → ${ref}`).toBe(true)
    }
  })

  it('files a row of a several-page area under its own page', () => {
    const chat = capabilitiesFor(PERMISSIONS, '/team-chat').flatMap((a) => a.capabilities.map((c) => c.key))
    expect(chat).toEqual(expect.arrayContaining(['msg.chat', 'msg.chat_moderate', 'msg.alert_team']))
    expect(chat).not.toContain('msg.board_post')
    const dashboard = capabilitiesFor(PERMISSIONS, '/').flatMap((a) => a.capabilities.map((c) => c.action))
    expect(dashboard).toEqual(['See the activity feed'])
    expect(capabilitiesFor(PERMISSIONS, '/events').flatMap((a) => a.capabilities.map((c) => c.key))).toContain('svc.events')
  })

  it('has an anchor per page', () => {
    expect(pageSlug('/')).toBe('dashboard')
    expect(pageSlug('/service-planner')).toBe('service-planner')
    expect(pageForSlug('rota')?.label).toBe('Team Rota')
    expect(pageForSlug('nowhere')).toBeUndefined()
  })
})
