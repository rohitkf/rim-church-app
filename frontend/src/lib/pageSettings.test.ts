import { describe, expect, it } from 'vitest'
import { PAGE_RULES } from './pageAccess'
import { PAGE_ROOMS, SETTINGS_PAGES, capabilitiesFor, pageAt, roomsFor } from './pageSettings'
import { PERMISSIONS } from './permissionMatrix'

describe('the page an address is', () => {
  it('is itself, with a slash at the end or without', () => {
    for (const page of SETTINGS_PAGES.filter((p) => p.to.startsWith('/'))) expect(pageAt(page.to)?.to, page.to).toBe(page.to)
    expect(pageAt('/rota/')?.to).toBe('/rota')
    expect(pageAt('')?.to).toBe('/')
  })

  it('is the page an address is under: one person, one event, one team', () => {
    expect(pageAt('/volunteers/x')?.to).toBe('/volunteers')
    expect(pageAt('/registrations/x')?.to).toBe('/registrations')
    expect(pageAt('/departments/x/more')?.to).toBe('/departments')
    expect(pageAt('/service-planner/x')?.to).toBe('/service-planner')
  })

  it('is not a page that only starts with the same letters, and the Dashboard is under nothing', () => {
    expect(pageAt('/rotas')).toBeUndefined()
    expect(pageAt('/giving-records')?.to).toBe('/giving-records')
    expect(pageAt('/church-feedback')?.to).toBe('/church-feedback')
    expect(pageAt('/anything')).toBeUndefined()
  })

  it('is none in Settings, nor by the name of a place that is no page', () => {
    for (const at of ['/settings', '/settings/pages', '/settings/access', '/bell', '/app', '/alerts', '/service-pages']) expect(pageAt(at), at).toBeUndefined()
  })
})

describe('what a page’s card has to show', () => {
  it('is something for every page: who can open it, or what somebody may do there', () => {
    for (const page of SETTINGS_PAGES.filter((p) => p.to.startsWith('/'))) {
      expect(!!PAGE_RULES[page.to] || capabilitiesFor(PERMISSIONS, page.to).length > 0, page.to).toBe(true)
    }
  })

  it('points only to rooms the person could open', () => {
    const nobody = { isAdmin: false, isSuperAdmin: false, can: () => false }
    const everybody = { isAdmin: true, isSuperAdmin: true, can: () => true }
    expect(roomsFor('/giving', nobody)).toEqual([])
    expect(roomsFor('/giving', everybody)).toEqual(PAGE_ROOMS['/giving'])
    expect(roomsFor('/nowhere', everybody)).toEqual([])
  })
})
