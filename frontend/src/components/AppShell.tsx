import { useState } from 'react'
import { useHeaderHeight } from '../lib/useHeaderHeight'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { AskIcon } from './icons'
import { NotificationsBell } from './NotificationsBell'
import { AccountMenu } from './AccountMenu'
import { InstallAppBadge } from './InstallApp'
import { AppMark } from './AppMark'
import { useNotificationRouting } from '../lib/useNotificationRouting'
import { useAppIconSync } from '../lib/useAppIconSync'
import { useScrolled } from '../lib/useScrolled'
import { GlobalSearch } from './GlobalSearch'
import { ComingSoonDialog } from './ComingSoonDialog'
import { AiAssistantPanel } from './AiAssistantPanel'
import { PwaBanners } from './PwaBanners'
import { useLiveData } from '../lib/useLiveData'
import { useOnlinePeople } from '../lib/online'
import { AlertBanner } from './AlertBanner'
import { AppNoticeBanner } from './AppNoticeBanner'
import { AppIdentityNotice } from './AppIdentityNotice'
import { DockNav } from './DockNav'
import { NAV_ITEMS as navItems, menuItems } from '../lib/navItems'
import { PageTabs } from './PageTabs'
import { PageControls } from './PageControls'
import { usePageAccess } from '../lib/usePageAccess'
import { NAV_LAYOUT_KEY, applyNavLayout, fetchNavLayout, navLabels } from '../lib/navLayout'
import { NavNamesContext } from '../lib/navNames'
import { useQuery } from '@tanstack/react-query'
import { ActionButton, Overlay } from './Surface'
import { Tour } from './Tour'
import { PhoneCheckDialog } from './PhoneCheckDialog'
import { WhatsNew } from './WhatsNew'
import { SetupPrompt } from './SetupPrompt'
import { ViewAsBanner } from './ViewAsBanner'
import { FileOffer } from './FileOffer'
import { Toaster } from './Toaster'
import { useReportLocationAccess } from '../lib/locationAccess'


/**
 * Which colour the page's ambient wash is lit with.
 *
 * Each section keeps one hue so you know where you are before you read
 * anything — Checklists green-lit, Teams indigo, Inventory amber. It is
 * light behind the tiles, never colour on them.
 */
const WASH: Record<string, string> = {
  '/': 'var(--color-accent-blue)',
  '/service-planner': 'var(--color-accent-blue)',
  '/countdown': 'var(--color-accent-blue)',
  '/checklists': 'var(--color-accent-green)',
  '/availability': 'var(--color-accent-green)',
  '/rota': 'var(--color-accent-blue)',
  // Set Lists belongs to the same Sunday as the rota it reads its leaders
  // from, so it is lit the same.
  '/set-lists': 'var(--color-accent-blue)',
  '/songs': 'var(--color-accent-blue)',
  '/stage': 'var(--color-accent-blue)',
  '/giving': 'var(--color-accent-green)',
  '/registrations': 'var(--color-accent-green)',
  '/purchases': 'var(--color-accent-green)',
  '/church-card': 'var(--color-accent-green)',
  '/staff-rota': 'var(--color-accent-indigo)',
  '/door': 'var(--color-accent-green)',
  '/departments': 'var(--color-accent-indigo)',
  '/volunteers': 'var(--color-accent-indigo)',
  '/families': 'var(--color-accent-indigo)',
  '/dbs': 'var(--color-accent-indigo)',
  '/inventory': 'var(--color-accent-orange)',
  '/messages': 'var(--color-accent-indigo)',
  '/team-chat': 'var(--color-accent-indigo)',
  '/updates': 'var(--color-accent-blue)',
  '/polls': 'var(--color-accent-indigo)',
  '/issues': 'var(--color-accent-orange)',
  '/settings': 'var(--color-accent-indigo)',
  '/church-feedback': 'var(--color-accent-green)',
  '/newcomers': 'var(--color-accent-teal)',
  '/newcomers-day': 'var(--color-accent-teal)',
  '/newcomers-list': 'var(--color-accent-teal)',
  '/feedback': 'var(--color-accent-indigo)',
  '/calls': 'var(--color-accent-green)',
  '/diary': 'var(--color-accent-blue)',
}

function washFor(pathname: string) {
  const match = Object.keys(WASH)
    .filter((key) => key !== '/' && pathname.startsWith(key))
    .sort((a, b) => b.length - a.length)[0]
  return WASH[match ?? '/']
}

const AI_ASSISTANT_ENABLED = import.meta.env.VITE_AI_ASSISTANT_ENABLED === 'true'

export function AppShell() {
  const { profile, session, signOut } = useAuth()
  // Everything the app reads goes stale when the database says so, rather
  // than when somebody thinks to refresh. Signed-in only, which is where
  // the shell lives and the only place any of it is readable.
  useLiveData(session?.user.id)
  useOnlinePeople()
  const [assistantOpen, setAssistantOpen] = useState(false)
  const [comingSoon, setComingSoon] = useState(false)
  const [confirmSignOut, setConfirmSignOut] = useState(false)
  const location = useLocation()
  useNotificationRouting()
  // Whether this phone allows location, for Settings › Onboarding (0228).
  useReportLocationAccess(!!profile)
  // The installed app's icon follows the App Logo (lib/appIcon).
  useAppIconSync()
  const scrolled = useScrolled()
  // Its height, for what floats beneath it (FloatingServiceTitle).
  const headerRef = useHeaderHeight<HTMLElement>()

  const initials = profile
    ? `${profile.first_name.charAt(0)}${profile.last_name.charAt(0)}`.toUpperCase()
    : ''

  // The church's own arrangement of the menu, when an Admin has saved one.
  const layoutQuery = useQuery({ queryKey: NAV_LAYOUT_KEY, queryFn: fetchNavLayout })
  // Only what this person may open, under the church's choices (Settings
  // › Access & Privileges) — the same answer PageGate gives at the door.
  const { canOpen } = usePageAccess()
  // And what the church calls each page, for the page's heading and the
  // search box to say the same as the menu.
  const names = navLabels(layoutQuery.data)
  // A page reached from inside another (the planner, from the Calendar)
  // is not a second entry beside it, and pages that are tabs of one
  // another are one entry, under the name the church has given it.
  const items = menuItems(applyNavLayout(navItems, layoutQuery.data ?? null), canOpen, names)

  return (
    <NavNamesContext.Provider value={names}>
    <div
      className="ground flex min-h-[100svh] flex-col bg-background text-on-background"
      style={{ '--wash-hue': washFor(location.pathname) } as React.CSSProperties}
    >
      {/* The first thing Tab reaches: past the strip and into the page.
          Somebody on a keyboard or a switch otherwise steps through the
          search box, the bell and the account menu on every page before
          anything the page is for. Unseen until it has the focus. */}
      <a
        href="#main"
        onClick={(e) => {
          // Not a jump to "#main" in the address: the page is the same page.
          e.preventDefault()
          document.getElementById('main')?.focus()
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-[calc(env(safe-area-inset-top)+0.75rem)] focus:z-[200] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-body-sm focus:font-semibold focus:text-on-primary focus:shadow-[var(--shadow-lifted)]"
      >
        Skip to the page
      </a>
      {/*
        The top strip carries only what is true on every page: what you are
        looking for, what wants you, and who you are. Everything that is a
        destination lives in the dock instead.

        At the top of a page it needs no background — it is sitting on the
        ground. Once content is passing underneath it, the two collide
        unless the strip stands on something, so it takes a translucent one
        with the page blurred behind it (`glass`, index.css) and a soft
        edge below where content fades out under it. It appears rather
        than being there all along, because the cleaner strip is the one
        worth having whenever it can be had.

        Above anything a page can raise (z-40; a page's own sticky headings
        and open lists stop at z-30, and a modal at z-50 still covers it).
        It was z-20, level with the Pastor's Diary's sticky day header,
        which was drawn straight across the notifications panel (the
        Owner's screenshot, 5 December 2026). The sweep opens the bell on
        every page to keep it so.
      */}
      <ViewAsBanner />
      <header
        ref={headerRef}
        className={`sticky top-0 z-40 flex items-center gap-3 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] transition-[background-color,box-shadow,backdrop-filter] duration-300 ease-[var(--ease-glide)] sm:px-6 lg:px-10 lg:pb-5 lg:pt-5 ${
          scrolled ? 'glass scroll-edge [--glass:var(--color-background)]' : ''
        }`}
      >
        {/*
          The app has to say what it is. The dock carries destinations and
          the page carries a greeting, so without this nothing on a signed-in
          screen names the church — which is how the sidebar's removal left
          the product anonymous. The name folds away on a phone, where the
          mark alone is enough.
        */}
        <Link
          to="/"
          // The name is hidden below xl, and the mark is decoration, so the
          // link says where it goes itself.
          aria-label="Home"
          className="tap flex shrink-0 items-center gap-2.5 rounded-full transition-opacity duration-200 ease-[var(--ease-glide)] hover:opacity-80"
        >
          <AppMark />
          <span className="hidden max-w-[13rem] text-label-md leading-tight text-on-surface-variant xl:block">
            Rehoboth International Ministries
          </span>
        </Link>

        <GlobalSearch />
        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <InstallAppBadge />
          {/* Appearance and team colours are in the account menu, under
              their own headings. They were here as well, which is two
              homes for one switch and a header carrying controls most
              people set once and never touch. */}
          <NotificationsBell />
          <AccountMenu initials={initials} onSignOut={() => setConfirmSignOut(true)} />
        </div>
      </header>

      {/* The dock floats over the page, so the page has to end above it, and above a notice floating over the dock (FloatingNotice). */}
      {/* Focusable only by the skip link above, and drawn with no ring: it
          is where reading starts, not a control. */}
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-[calc(7rem+env(safe-area-inset-bottom)+var(--notice-h,0px))] pt-2 outline-none sm:px-6 lg:px-10 lg:pt-4">
        {/* The church's notices stand above whatever page this is (0278). */}
        <AppNoticeBanner />
        {/* A new logo or name, said once on a device that already has the app (lib/installedIdentity). */}
        <AppIdentityNotice />
        {/* Pages that are one entry in the menu, as tabs (lib/navItems). */}
        <PageTabs />
        <Outlet />
        {/* The page's own access and settings, for the Owner and whoever they choose (0457). */}
        <PageControls />
      </main>

      <DockNav
        items={items}
        trailing={
          AI_ASSISTANT_ENABLED ? (
            <button
              type="button"
              onClick={() => setAssistantOpen((o) => !o)}
              className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-[color-mix(in_oklab,var(--color-accent-indigo)_22%,transparent)] px-4 text-label-md text-accent-indigo-soft transition-transform duration-300 ease-[var(--ease-glide)] active:scale-[0.97] active:duration-[80ms]"
            >
              <AskIcon width={17} height={17} className="shrink-0" />
              Ask
            </button>
          ) : (
            /* Not deployed here yet — but a greyed-out label reads as a
               button somebody broke. It presses, and says so. */
            <button
              type="button"
              onClick={() => setComingSoon(true)}
              className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-[color-mix(in_oklab,var(--color-accent-indigo)_14%,transparent)] px-4 text-label-md text-accent-indigo-soft transition-transform duration-300 ease-[var(--ease-glide)] active:scale-[0.97] active:duration-[80ms]"
            >
              <AskIcon width={17} height={17} className="shrink-0" />
              Ask
            </button>
          )
        }
      />

      {/* The tour: the app walked page by page, by standing, when chapters
          are due — and the once is on the account rather than in this
          browser. See lib/tour and components/Tour. */}
      <Tour />

      {/* Older phone numbers have no country code; this asks once per visit. */}
      <PhoneCheckDialog />

      {/* Asked to finish setting up (0276): what is left on this phone, closable. */}
      <SetupPrompt />

      {/* What is new since they last looked, once each. See lib/releases. */}
      <WhatsNew />

      <PwaBanners />

      {/* An alert interrupts wherever you are — it is worth nothing if it
          waits on the message board for someone to go and look. */}
      <AlertBanner />

      {confirmSignOut && (
        <Overlay closable={false} onDismiss={() => setConfirmSignOut(false)} label="Sign out?">
          <div className="w-full max-w-sm rounded-[var(--radius-card)] bg-surface-lowest p-7 shadow-[inset_0_0_0_1px_var(--color-outline-variant),var(--shadow-lifted)]">
            <h2 id="sign-out-title" className="text-headline-md">
              Sign out?
            </h2>
            <p className="mt-2 text-body-sm text-on-surface-variant">
              You&rsquo;ll need your email and password to get back in. Anywhere else you&rsquo;re signed in stays signed in.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              <ActionButton tone="quiet" onClick={() => setConfirmSignOut(false)}>
                Stay signed in
              </ActionButton>
              <ActionButton tone="danger" onClick={() => void signOut()}>
                Yes, sign out
              </ActionButton>
            </div>
          </div>
        </Overlay>
      )}

      {comingSoon && <ComingSoonDialog onClose={() => setComingSoon(false)} />}

      {AI_ASSISTANT_ENABLED && (
        <AiAssistantPanel open={assistantOpen} onClose={() => setAssistantOpen(false)} />
      )}

      <FileOffer />
      <Toaster />
    </div>
    </NavNamesContext.Provider>
  )
}
