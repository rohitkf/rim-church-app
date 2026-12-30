import type { AppSettings } from './appSettings'
import { levelOf, standingMayOpen, type AccessLevel, type PageAccess, type Standing } from './pageAccess'
import { overwatchOpens } from './overwatch'
import { maySeeClockIns } from './clockIn'
import { pageCapability } from './pageCells'
import type { CapabilityKey, Where } from './permissions'

/** Who is asking, for the purpose of opening pages. */
export interface PageWho {
  myId: string | null | undefined
  /** As pageAccess's standingOf() works it out. */
  standing: Standing
  isAdmin: boolean
  isOwner: boolean
  isOverwatch: boolean
  isPastor: boolean
  /** Teams they are on or lead. */
  teamIds: readonly string[]
  /** The grid's answer for `clockin.view` (0209): a profile given it, or a grant. */
  clockInViewer: boolean
  /** The grid's answer for `prayer.pastoral` (0210). */
  prayerCarer: boolean
  /** The grid's answer for `reg.manage` (0244): a profile given it, or a grant. */
  regManager?: boolean
  /** The grid's answer for `reg.door` (0247). */
  doorWorker?: boolean
  /**
   * The grid's answer for a page's own capability (0215), grants
   * included — what opens a page to somebody its level does not.
   */
  opens?: (cap: CapabilityKey, where?: Where) => boolean
  /** Named to give the final approval on checklists (0410): opens Checklists whatever their standing (0411). */
  finalApprover?: boolean
  /** Named on a purchase that has been sent (0417): opens Purchase Requests whatever their standing. */
  namedOnPurchase?: boolean
}

/** Why a page opens to somebody, or what it waits for when it does not. */
export type PageOpening =
  | { open: true; via: 'level'; level: AccessLevel }
  /** Settings › Overwatch left it open to them. */
  | { open: true; via: 'overwatch'; level: AccessLevel }
  /** Given `clockin.view`: in the grid, or by a grant (0209). */
  | { open: true; via: 'clock-in'; level: AccessLevel }
  /** A pastor: the Pastor role, the Owner, or given `prayer.pastoral` (0210). */
  | { open: true; via: 'pastoral'; level: AccessLevel }
  /** The Owner, or given `reg.manage` (0244). */
  | { open: true; via: 'registrations'; level: AccessLevel }
  /** The Owner, or given `reg.manage` or `reg.door` (0247). */
  | { open: true; via: 'door'; level: AccessLevel }
  /** Given the page itself, by name or through a team (0215). */
  | { open: true; via: 'grant'; level: AccessLevel }
  | { open: false; level: AccessLevel }

/**
 * Whether this person may open this page, and why — the one answer the
 * menu (usePageAccess) and Settings › Access › By person both read.
 * `levels` is every page's level, as the grid has it (usePageLevels).
 */
export function pageOpening(path: string, who: PageWho, settings: AppSettings, levels: PageAccess): PageOpening {
  const level = levelOf(path, levels, settings.issues_raise_scope)
  // Registrations (0244) opens to the Owner and to whoever the grid gives
  // `reg.manage` — never by level, so an Admin needs the cell as well.
  if (path === '/registrations' || path.startsWith('/registrations/')) {
    return who.isOwner || !!who.regManager ? { open: true, via: 'registrations', level } : { open: false, level }
  }
  // The Countdown (0264): whoever the grid gives "See the Countdown" — a
  // role's cell, or a grant to a team or a person — and the Owner. Never
  // by level, so an Admin the church said no for does not see it.
  if (path === '/countdown') {
    return who.isOwner || !!who.opens?.('countdown.view') ? { open: true, via: 'grant', level } : { open: false, level }
  }
  // Families (0326) and DBS checks (0324): each opens by the one right that
  // is the page — linking families, seeing everybody's DBS — and to the
  // Owner. Never by level: an Admin without the cell has nothing to see.
  if (path === '/families') {
    return who.isOwner || !!who.opens?.('people.family') ? { open: true, via: 'grant', level } : { open: false, level }
  }
  // Expense claims (0343): whoever may raise, handle or decide on one, and the Owner.
  if (path === '/expenses') {
    return who.isOwner || (['claims.raise', 'claims.handle', 'claims.decide'] as CapabilityKey[]).some((c) => !!who.opens?.(c))
      ? { open: true, via: 'grant', level }
      : { open: false, level }
  }
  // Purchase requests (0417): anybody on a team, whoever is on one of its lists, and whoever is named on one. Asking and
  // deciding reach only their own teams out of the box, so each is asked for team by team as well.
  if (path === '/purchases') {
    const onTheirs = (c: CapabilityKey) => who.teamIds.some((departmentId) => !!who.opens?.(c, { departmentId }))
    return who.isOwner || !!who.namedOnPurchase || (['inv.purchase_ask', 'inv.purchase_decide', 'buy.approve', 'buy.purchase', 'buy.office'] as CapabilityKey[]).some((c) => !!who.opens?.(c) || onTheirs(c))
      ? { open: true, via: 'grant', level }
      : // Overwatch looks at every team's and changes none (0425), where its room leaves the page open.
        who.isOverwatch && overwatchOpens(path, settings.overwatch_pages)
        ? { open: true, via: 'overwatch', level }
        : { open: false, level }
  }
  // The church staff's rota (0418): whoever keeps it, and the Owner.
  if (path === '/staff-rota') {
    return who.isOwner || !!who.opens?.('staff.manage') ? { open: true, via: 'grant', level } : { open: false, level }
  }
  // The church's bank card (0447): whoever is on its list or keeps its tracker, and the Owner.
  if (path === '/church-card') {
    return who.isOwner || !!who.opens?.('card.hold') || !!who.opens?.('card.manage') ? { open: true, via: 'grant', level } : { open: false, level }
  }
  // Giving Records (0364): whoever keeps them, and the Owner.
  if (path === '/giving-records') {
    return who.isOwner || !!who.opens?.('giving.records') ? { open: true, via: 'grant', level } : { open: false, level }
  }
  // Guest Pastors (0366): whoever keeps the directory, and the Owner.
  if (path === '/guest-pastors' || path.startsWith('/guest-pastors/')) {
    return who.isOwner || !!who.opens?.('guests.pastors') ? { open: true, via: 'grant', level } : { open: false, level }
  }
  // Call Requests (0353): whoever may ask or take them, oversee them or be handed one (0383), and the Owner.
  if (path === '/calls') {
    return who.isOwner || (['calls.ask', 'calls.take', 'calls.oversee', 'calls.help'] as CapabilityKey[]).some((c) => !!who.opens?.(c))
      ? { open: true, via: 'grant', level }
      : { open: false, level }
  }
  // The Pastor's Diary (0354): whoever keeps one, whoever may open others' (0357: an Admin), the Owner,
  // and whoever may ask for time in one (0362: everybody), who sees only the free time.
  if (path === '/diary') {
    return who.isOwner || (['diary.keep', 'diary.others', 'diary.book'] as CapabilityKey[]).some((c) => !!who.opens?.(c))
      ? { open: true, via: 'grant', level }
      : { open: false, level }
  }
  if (path === '/dbs') {
    return who.isOwner || !!who.opens?.('people.compliance') ? { open: true, via: 'grant', level } : { open: false, level }
  }
  // Newcomers (0460): starting the form is for whoever may register them, the list for whoever may read or keep it.
  if (path === '/newcomers') {
    return who.isOwner || !!who.opens?.('newcomers.register') || !!who.opens?.('newcomers.manage') ? { open: true, via: 'grant', level } : { open: false, level }
  }
  if (path === '/newcomers-day') {
    return who.isOwner || (['newcomers.day', 'newcomers.view', 'newcomers.manage'] as CapabilityKey[]).some((c) => !!who.opens?.(c)) ? { open: true, via: 'grant', level } : { open: false, level }
  }
  if (path === '/newcomers-list') {
    return who.isOwner || !!who.opens?.('newcomers.view') || !!who.opens?.('newcomers.manage') ? { open: true, via: 'grant', level } : { open: false, level }
  }
  // Church Feedback (0459): whoever may send it, everybody out of the box, and whoever reads it.
  if (path === '/church-feedback') {
    return who.isOwner || !!who.opens?.('voice.send') || !!who.opens?.('voice.manage') ? { open: true, via: 'grant', level } : { open: false, level }
  }
  // Feedback (0277): whoever the grid lets send it — anybody on a team out
  // of the box — and whoever reads everybody's. Asked by standing only
  // where the caller brought no grid to ask.
  if (path === '/feedback') {
    if (who.opens) {
      return who.isOwner || who.opens('feedback.send') || who.opens('feedback.manage')
        ? { open: true, via: standingMayOpen(who.standing, level) ? 'level' : 'grant', level }
        : { open: false, level }
    }
    return standingMayOpen(who.standing, level) ? { open: true, via: 'level', level } : { open: false, level }
  }
  // Reception (0247): the same people, and whoever works the door.
  if (path === '/door') {
    return who.isOwner || !!who.regManager || !!who.doorWorker ? { open: true, via: 'door', level } : { open: false, level }
  }
  // Clock In (0209) opens to whoever the grid gives `clockin.view` — a
  // profile the church said yes for, an Admin's cell included since 0275,
  // or a grant — and to Overwatch where its room leaves it open. Never by
  // level, so an Admin the church said no for does not see it.
  if (path === '/clock-in' || path.startsWith('/clock-in/')) {
    if (maySeeClockIns({ isOwner: who.isOwner, watching: false, granted: who.clockInViewer })) {
      return { open: true, via: standingMayOpen(who.standing, level) ? 'level' : 'clock-in', level }
    }
    return who.isOverwatch && overwatchOpens(path, settings.overwatch_pages)
      ? { open: true, via: 'overwatch', level }
      : { open: false, level }
  }
  // Checklists (0411): somebody the church named to give the final
  // approval has the page, on a team or not — can_open_page says the same.
  if (path === '/checklists' && who.finalApprover) return { open: true, via: 'grant', level }
  // A page in the grid (0215) opens by the grid's own answer — the same
  // may() can_open_page asks — so a cell closed to Heads or to Admins
  // (0274) closes it for them, and a grant by name or through a team opens
  // it whatever its level. Asked by standing only where there is no grid
  // answer to ask: a page with no cells, or a caller that brought none.
  const cap = pageCapability(path)
  if (cap && who.opens) {
    if (who.isOwner || who.opens(cap)) {
      return { open: true, via: standingMayOpen(who.standing, level) ? 'level' : 'grant', level }
    }
  } else if (standingMayOpen(who.standing, level)) {
    return { open: true, via: 'level', level }
  }
  // Overwatch opens what the church left open to it (Settings ›
  // Overwatch, 0187), and whatever its own teams would open besides.
  if (who.isOverwatch && overwatchOpens(path, settings.overwatch_pages)) return { open: true, via: 'overwatch', level }
  // Prayer Requests is always open to the pastors — the Pastor role, the
  // Owner, and whoever Settings › Prayer adds (0197) — whatever level
  // Page by page sets for everybody else.
  if (path === '/prayer' && (who.isOwner || who.isPastor || who.prayerCarer)) {
    return { open: true, via: 'pastoral', level }
  }
  return { open: false, level }
}
