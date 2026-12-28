import { usePageTitle } from '../lib/pageTitle'
import { useAnythingUnsaved, useUnsaved } from '../lib/unsaved'
import { UnsavedChangesDialog, useUnsavedChangesGuard } from '../components/UnsavedChangesGuard'
import { Link, NavLink, Navigate, Outlet, useLocation, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { usePermissions } from '../lib/usePermissions'
import { Eyebrow, IconBadge, PageHeader, SegmentedControl, Tile } from '../components/Surface'
import { ChevronLeftIcon, ChevronRightIcon } from '../components/icons'
import { AdminResetCard } from '../components/AdminResetCard'
import { RotaLookCard } from '../components/RotaLookCard'
import { GivingSettingsCard } from '../components/GivingSettingsCard'
import { NavLayoutCard } from '../components/NavLayoutCard'
import { PermissionsCard } from '../components/PermissionsCard'
import { AccessByPage } from '../components/AccessByPage'
import { AccessSearch } from '../components/AccessSearch'
import type { AccessTarget } from '../lib/accessIndex'
import { PagesCard } from '../components/PagesCard'
import { SendAlertCard } from '../components/SendAlertCard'
import { AppLogoCard } from '../components/AppLogoCard'
import { AppNoticesCard } from '../components/AppNoticesCard'
import { AppHealthCard } from '../components/AppHealthCard'
import { AppearanceCard } from '../components/AppearanceCard'
import { AppLookCard } from '../components/AppLookCard'
import { NotificationsCard } from '../components/NotificationsCard'
import { SecondStepCard } from '../components/SecondStepCard'
import { SECOND_STEP_OFFERED } from '../lib/secondStep'
import { SecondStepPeopleCard } from '../components/SecondStepPeopleCard'
import { CloseAccountCard, MyDataCard } from '../components/MyDataCard'
import { PrivacyDetailsCard } from '../components/PrivacyDetailsCard'
import { SettingsRoomCard } from '../components/SettingsRoomCard'
import { FEEDBACK_ROOM, GENERAL_ROOM } from '../lib/settingsCatalog'
import { PageAccessCard } from '../components/PageAccessCard'
import { PermissionLogCard } from '../components/PermissionLogCard'
import { TeamAccessCard } from '../components/TeamAccessCard'
import { PersonAccessCard } from '../components/PersonAccessCard'
import { OnboardingCard } from '../components/OnboardingCard'
import { VideoTutorialCard } from '../components/VideoTutorialCard'
import { DocumentationCard } from '../components/DocumentationCard'
import { StageSettingsCard } from '../components/StageSettingsCard'
import { ReceptionSettingsCard } from '../components/ReceptionSettingsCard'
import { OverwatchCard } from '../components/OverwatchCard'
import { ClockInCard } from '../components/ClockInCard'
import { PrayerSettingsCard } from '../components/PrayerSettingsCard'
import { CallSettingsCard } from '../components/CallSettingsCard'
import { useAppSettings } from '../lib/appSettings'
import { withPageAccess } from '../lib/permissionMatrix'
import { usePageLevels } from '../lib/usePageLevels'
import { usePermissionDraft } from '../lib/usePermissionDraft'
import {
  maySee,
  sectionFor,
  visibleGroups,
  type SettingsGroup,
  type SettingsSection,
} from '../lib/settingsSections'

/**
 * Settings, as a set of rooms off one hall.
 *
 * It began as one long corridor — your name, the church's clocks, who can
 * do what, and the button that erases everything, a flick apart — and then
 * as six rooms, one of which (App settings) was itself four long cards on
 * a single scroll. Too much in too few places.
 *
 * Now `/settings` is the hall: every room, grouped by whose it is, each
 * with a glyph, a name and one line. A room is its own page with its own
 * address, so "the Giving settings" can be sent to somebody rather than
 * described. On a wide screen the hall stays beside you as a sidebar; on a
 * phone it gets out of the way and a room has a way back to it instead.
 *
 * What a person sees is only what they may use. An ordinary member finds
 * their own two rooms and nothing else.
 */
/** The browser's tab names the room: "Menu · Settings · …". Its own component, so it can be drawn where the room is known. */
function RoomTitle({ name }: { name: string }) {
  usePageTitle(`${name} · Settings`)
  return null
}

export function SettingsPage() {
  const { isAdmin, isSuperAdmin } = useAuth()
  const { can, query } = usePermissions()
  const { pathname } = useLocation()
  const { blocker } = useUnsavedChangesGuard(useAnythingUnsaved())
  const standing = { isAdmin, isSuperAdmin, can }
  const groups = visibleGroups(standing)
  const current = sectionFor(pathname)

  // An address that is no room — the old App settings, a typo — goes
  // through the router, whose routes for those send it somewhere real.
  if (!current && pathname.replace(/\/+$/, '') !== '/settings') return <Outlet />

  // The hall itself.
  if (!current) {
    return (
      <div>
        <PageHeader
          title="Settings"
          description="Pick a room. Each one does one job."
        />
        <SettingsHome groups={groups} />
      </div>
    )
  }

  // A room this person has no key to: back to the hall, not an empty page.
  // Not until the grid has been read, though: a room given to somebody by
  // name (0277) is theirs by a grant, and a redirect on a guess would send
  // them away from a room they may open.
  if (!maySee(current, standing)) {
    if (query?.isLoading) return null
    return <Navigate to="/settings" replace />
  }

  return (
    <div>
      <UnsavedChangesDialog blocker={blocker} />
      {/* On a phone the hall is a page away, so the room carries the way
          back. On a wide screen the sidebar is the way back. */}
      <Link
        to="/settings"
        className="tap -ml-2 mb-1 inline-flex items-center gap-1 rounded-full px-2 py-1 text-label-md text-on-surface-variant transition-colors hover:text-on-surface lg:hidden"
      >
        <ChevronLeftIcon width={16} height={16} aria-hidden="true" />
        All settings
      </Link>

      <div className="flex flex-col gap-6 lg:flex-row lg:gap-10">
        <nav aria-label="Settings sections" className="hidden shrink-0 lg:block lg:w-60">
          <Link
            to="/settings"
            className="mb-4 block text-headline-md text-on-surface transition-colors hover:text-accent-blue-soft"
          >
            Settings
          </Link>
          <div className="flex flex-col gap-4">
            {groups.map((group) => (
              <div key={group.heading}>
                <Eyebrow className="px-3">{group.heading}</Eyebrow>
                <ul className="mt-1.5 flex flex-col gap-0.5">
                  {group.sections.map((section) => (
                    <li key={section.to}>
                      <SidebarLink section={section} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </nav>

        <div className="w-full min-w-0 max-w-4xl flex-1">
          <RoomTitle name={current.label} />
          <header data-tour="page-title" className="mb-6 flex items-start gap-4">
            <IconBadge icon={current.icon} tone={current.tone} size="lg" className="mt-1" />
            <div className="min-w-0">
              {/* No label over the title: the room's name is the title, and
                  the sidebar beside it already says these are Settings. */}
              <h1 className="text-headline-lg">{current.label}</h1>
              <p className="mt-1 text-body-md text-on-surface-variant">{current.blurb}</p>
            </div>
          </header>
          <Outlet />
        </div>
      </div>
    </div>
  )
}

function SidebarLink({ section }: { section: SettingsSection }) {
  return (
    <NavLink
      to={section.to}
      className={({ isActive }) =>
        `tap flex items-center gap-3 rounded-[var(--radius-chip)] px-3 py-2 text-body-sm transition-colors duration-200 ${
          isActive
            ? section.danger
              ? 'bg-[color-mix(in_oklab,var(--color-accent-red)_16%,transparent)] text-on-surface'
              : 'bg-secondary-container text-on-surface'
            : section.danger
              ? 'text-error hover:bg-raised'
              : 'text-on-surface-variant hover:bg-raised hover:text-on-surface'
        }`
      }
    >
      <IconBadge icon={section.icon} tone={section.tone} size="sm" />
      <span className="min-w-0 flex-1 font-medium">{section.label}</span>
    </NavLink>
  )
}

/**
 * The hall: who you are at the top, then every room you can open, a group
 * to a tile, the way a phone's own settings read.
 */
function SettingsHome({ groups }: { groups: SettingsGroup[] }) {
  const { profile } = useAuth()
  const name = profile ? `${profile.first_name} ${profile.last_name}`.trim() : ''
  const initials = profile
    ? `${profile.first_name?.[0] ?? ''}${profile.last_name?.[0] ?? ''}`.toUpperCase()
    : '?'

  return (
    <div className="flex max-w-3xl flex-col gap-7">
      {profile && (
        <Link
          to="/settings/profile"
          aria-label={`Your profile: ${name}`}
          className="group/me flex items-center gap-4 rounded-[var(--radius-tile)] bg-surface-lowest p-5 hairline-strong transition-colors duration-200 hover:bg-surface-low"
        >
          <span
            aria-hidden="true"
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-raised-strong font-mono text-headline-sm text-on-surface"
          >
            {initials || '?'}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block break-words text-headline-md text-on-surface">
              {profile.first_name ? `Hi, ${profile.first_name}` : 'Your profile'}
            </span>
            {/* Wrapped, not cut: this is where somebody checks which address they signed in with. */}
            <span className="block text-body-sm text-on-surface-variant [overflow-wrap:anywhere]">{profile.email}</span>
          </span>
          <ChevronRightIcon
            width={18}
            height={18}
            aria-hidden="true"
            className="shrink-0 text-on-surface-faint transition-transform duration-300 group-hover/me:translate-x-0.5"
          />
        </Link>
      )}

      {groups.map((group) => (
        <section key={group.heading} aria-labelledby={`settings-group-${slug(group.heading)}`}>
          <h2 id={`settings-group-${slug(group.heading)}`} className="px-2">
            <Eyebrow>{group.heading}</Eyebrow>
          </h2>
          <Tile padded={false} className="mt-2 overflow-hidden">
            <ul className="divide-y divide-border-subtle">
              {group.sections.map((section) => (
                <li key={section.to}>
                  <Link
                    to={section.to}
                    data-tour={`settings:${section.to}`}
                    className="group/row flex items-center gap-4 px-5 py-4 transition-colors duration-200 hover:bg-raised"
                  >
                    <IconBadge icon={section.icon} tone={section.tone} />
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block text-body-md font-medium ${
                          section.danger ? 'text-error' : 'text-on-surface'
                        }`}
                      >
                        {section.label}
                      </span>
                      <span className="block text-body-sm text-on-surface-variant">{section.blurb}</span>
                    </span>
                    <ChevronRightIcon
                      width={18}
                      height={18}
                      aria-hidden="true"
                      className="shrink-0 text-on-surface-faint transition-transform duration-300 group-hover/row:translate-x-0.5"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </Tile>
        </section>
      ))}
    </div>
  )
}

function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z]+/g, '-')
}

/** How the app looks to you. */
export function AppearanceSettingsPane() {
  return (
    <div className="flex flex-col gap-4">
      <AppearanceCard />
      {/* Phone notifications lived here until November 2026; whoever
          comes looking is one tap from where they went. */}
      <Link
        to="/settings/notifications"
        className="self-start rounded-full px-2 text-body-sm text-on-surface-variant underline-offset-4 hover:text-on-surface hover:underline"
      >
        Looking for phone notifications? They are in Settings › Notifications.
      </Link>
    </div>
  )
}

/** Whether the app may reach your phone, and with what. */
export function NotificationsSettingsPane() {
  return <NotificationsCard />
}

/**
 * Each page of the app, with its settings and its rules — who can open it,
 * and what each team's profiles may do on it, a team at a time.
 */
export function PagesPane() {
  return <PagesCard />
}

/**
 * Who can do what, two ways in: a profile at a time, and the pages alone
 * with a preview of each profile's menu. Both read the same choices,
 * redrawn with the Pages choices, so they can never tell different
 * stories; a page at a time, with a team's own rules (0162), is Page by
 * page.
 */
const ACCESS_TABS = ['page', 'rules', 'person', 'team', 'pages', 'history'] as const
type AccessTab = (typeof ACCESS_TABS)[number]
/** What each tab keeps in the address, so a link or the search box can open one thing in it. */
const TAB_PARAMS: Record<AccessTab, string[]> = { page: ['page', 'cap'], rules: ['role'], person: ['person'], team: ['team'], pages: [], history: [] }

export function AccessSettingsPane() {
  // The tab, and what it is open on, live in the address — so Volunteers,
  // History and the search box can open one page, role, team or person.
  const [params, setParams] = useSearchParams()
  const asked = params.get('tab') as AccessTab | null
  const tab: AccessTab = asked && ACCESS_TABS.includes(asked) ? asked : 'page'
  const open = (next: AccessTab, values: Record<string, string> = {}) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p)
        n.set('tab', next)
        for (const k of Object.values(TAB_PARAMS).flat()) if (!(k in values)) n.delete(k)
        for (const [k, v] of Object.entries(values)) n.set(k, v)
        return n
      },
      { replace: true },
    )
  const setTab = (next: AccessTab) => open(next)
  const settings = useAppSettings()
  const levels = usePageLevels()
  // Held here, so what is not saved yet outlives a switch of tab.
  const draft = usePermissionDraft()
  // …and is asked about before leaving the room, from a tab with no Save bar too.
  useUnsaved(draft.pending.length > 0)
  const areas = withPageAccess(levels, settings.issues_raise_scope, settings.overwatch_pages)
  const go = (target: AccessTarget) => {
    if (target.kind === 'page') open('page', { page: target.path })
    else if (target.kind === 'action') open('page', { page: target.path, cap: target.capability })
    else if (target.kind === 'role') open('rules', { role: target.role })
    else if (target.kind === 'team') open('team', { team: target.id })
    else open('person', { person: target.id })
  }
  return (
    <div className="flex flex-col gap-4">
      {/* December 2026, the Owner: "it's hard to find the proper permission
          for a page or role or something and change and update it". One box
          finds any of them and opens it where it is set. */}
      <AccessSearch areas={areas} onGo={go} />
      <SegmentedControl
        label="Access"
        kind="tab"
        threeAcross
        value={tab}
        onChange={setTab}
        options={[
          { value: 'page', label: 'By page' },
          { value: 'rules', label: 'By role' },
          { value: 'person', label: 'By person' },
          { value: 'team', label: 'By team' },
          { value: 'pages', label: 'Preview' },
          { value: 'history', label: 'History' },
        ]}
        className="sm:self-start"
      />
      <p className="px-1 text-body-sm text-on-surface-variant">
        {
          {
            page: 'Everything about one page in one place: who can open it, and what each role may do there.',
            rules: 'Everything one role may do, area by area, or every role side by side.',
            person: 'Give one person something extra without changing their role, for good or until a date. See everything they may do, and why.',
            team: 'What one team’s people may do, where it differs from the church’s rule.',
            pages: 'Pick a role to see which pages it opens.',
            history: 'Every change to who may do what: who made it, and when.',
          }[tab]
        }
      </p>
      {tab === 'history' ? (
        <PermissionLogCard />
      ) : tab === 'team' ? (
        <TeamAccessCard />
      ) : tab === 'pages' ? (
        <PageAccessCard />
      ) : tab === 'person' ? (
        <PersonAccessCard onOpenRoles={() => setTab('rules')} />
      ) : tab === 'rules' ? (
        <PermissionsCard key={params.get('role') ?? ''} areas={areas} initialRole={params.get('role')} draft={draft} />
      ) : (
        <AccessByPage areas={areas} draft={draft} />
      )}
    </div>
  )
}

/** The loudest thing the app can do, and who it is aimed at. */
export function SendAlertPane() {
  return <SendAlertCard />
}

/** Who has set up what, asking the rest, and sending the tour of the app. */
export function OnboardingPane() {
  return <OnboardingCard />
}

/** When Reception is locked, who works it and with which buttons, and what Undo does there (0288). */
export function ReceptionSettingsPane() {
  return <ReceptionSettingsCard />
}

/** Which teams may draw the stage, the template asks, and when layouts clear. */
export function StageSettingsPane() {
  return <StageSettingsCard />
}

/** What Overwatch sees, and the five things it may do (0187). */
export function OverwatchSettingsPane() {
  return <OverwatchCard />
}

/** Clock in: when it opens, how strict, who sees it, who approves (0191). */
export function ClockInSettingsPane() {
  return <ClockInCard />
}

/** Who reads the private prayer requests (0197). */
export function PrayerSettingsPane() {
  return <PrayerSettingsCard />
}

/** Call Requests (0383): the categories, and who a call can be handed to. */
export function CallSettingsPane() {
  return <CallSettingsCard />
}

/** The rota's tags and the Coordinator's colour. */
export function RotaSettingsPane() {
  return <RotaLookCard />
}

/** What the Tithes & offerings page offers. */
export function GivingSettingsPane() {
  return <GivingSettingsCard />
}

/** The More menu's arrangement, for everybody. */
/** Set once for the whole church: its time zone, and the bell. */
export function GeneralSettingsPane() {
  return (
    <div className="flex flex-col gap-4">
      <SettingsRoomCard room={GENERAL_ROOM} footnote="These are the whole church’s, not a page’s — every page reads them." />
      {/* What the church says about itself on /privacy (0334). */}
      <PrivacyDetailsCard />
    </div>
  )
}

/**
 * Your own data (0334): a copy of what is kept, and removing the account.
 * Everybody's. A second step at sign-in belongs here too, with the
 * Owner's list for clearing one, and is not offered for now
 * (`SECOND_STEP_OFFERED`, lib/secondStep).
 */
export function YourAccountPane() {
  return (
    <div className="flex flex-col gap-4">
      {SECOND_STEP_OFFERED && <SecondStepCard />}
      {SECOND_STEP_OFFERED && <SecondStepPeopleCard />}
      <MyDataCard />
      <CloseAccountCard />
    </div>
  )
}

/** The Owner's own mailbox: how long settled feedback is kept. */
export function FeedbackSettingsPane() {
  return <SettingsRoomCard room={FEEDBACK_ROOM} footnote="Open feedback is never cleared on a clock." />
}

export function MenuSettingsPane() {
  return <NavLayoutCard />
}

/** A line at the top of every page, and closing the app for maintenance (0278). */
export function AppNoticesPane() {
  return <AppNoticesCard />
}

export function AppHealthPane() {
  return <AppHealthCard />
}

/** How the app is drawn for everybody (0414). The Owner's alone, and the database agrees. */
export function AppLookPane() {
  return <AppLookCard />
}

/** The church's own mark. Owner only, and the database agrees. */
export function AppLogoPane() {
  return <AppLogoCard />
}

/** The account menu's Video tutorial link (0233). Owner only. */
export function VideoTutorialPane() {
  return <VideoTutorialCard />
}

/** Everything written down about the app. The Owner's alone, and the server agrees. */
export function DocumentationPane() {
  return <DocumentationCard />
}

/** The one that empties the diary. Owner only, and it says so itself. */
export function EraseDataPane() {
  return <AdminResetCard />
}
