import type { ComponentType } from 'react'
import {
  createBrowserRouter,
  createRoutesFromElements,
  Navigate,
  Route,
  RouterProvider,
} from 'react-router-dom'
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from './auth/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { PageGate } from './components/PageGate'
import { OldServingLink } from './components/OldServingLink'
import { AppShell } from './components/AppShell'
import { ErrorBoundary } from './components/ErrorBoundary'
import { isSupabaseConfigured, supabase } from './lib/supabaseClient'
import { handleAccountRemoved, isAccountRemoved } from './lib/accountRemoved'
import { STANDING_KEY, isTurnedAway } from './lib/standing'
import { SECOND_STEP_KEY, isSecondStepNeeded, noteSecondStepRefusal } from './lib/secondStep'
import { isDatabaseFault, reportError } from './lib/clientErrors'
import { DATABASE_VERSION_KEY } from './lib/databaseVersion'
import { DatabaseGate } from './components/DatabaseGate'
import { ConfigErrorPage } from './pages/ConfigErrorPage'
import { LoginPage } from './pages/LoginPage'
import { SignupPage } from './pages/SignupPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { ResetPasswordPage } from './pages/ResetPasswordPage'
import { DashboardPage } from './pages/DashboardPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RouteErrorPage } from './pages/RouteErrorPage'
import { UpdateNotice } from './components/UpdateNotice'
import { AppLook } from './components/SeasonLayer'
import { ChurchSettingsRedirect } from './pages/ChurchSettingsRedirect'
import { watchHeldSaves } from './lib/heldSaves'

/*
 * Each page's code arrives when the page is first opened, not with the
 * app. Everything used to ship as one 1.4 MB file before the first screen
 * could draw — the inventory's QR scanner included, for somebody who only
 * ever opens Availability on a phone. Sign-in and the Dashboard stay in
 * the first download, because they are where everybody lands.
 */
function PageLoading() {
  return (
    <div className="ground flex min-h-[100svh] items-center justify-center bg-background text-body-sm text-on-surface-variant">
      Loading…
    </div>
  )
}

function page<M>(load: () => Promise<M>, name: keyof M) {
  return async () => ({ Component: (await load())[name] as ComponentType })
}

function askStandingAgain() {
  void queryClient.invalidateQueries({ queryKey: STANDING_KEY })
}

/**
 * The database wants the code from an authenticator app before it will
 * answer (0334). Read the account again from the server, and the page
 * that asks for the code takes over (lib/secondStep, ProtectedRoute).
 */
function askSecondStepAgain() {
  noteSecondStepRefusal()
  void queryClient.invalidateQueries({ queryKey: SECOND_STEP_KEY })
}

/**
 * The database said something the app asked for does not exist. That is
 * what a release half out looks like, so ask which migration the database
 * has reached (lib/databaseVersion, 0285): if it is behind this build,
 * the page that says "being updated" takes over from the red line.
 */
function askDatabaseVersionAgain(error: unknown) {
  if (isDatabaseFault(error)) void queryClient.invalidateQueries({ queryKey: DATABASE_VERSION_KEY })
}

const queryClient: QueryClient = new QueryClient({
  // Every read in the app comes through here, which makes it the one place
  // that sees a session the database has stopped accepting. Somebody
  // removed while they had the app open is signed out rather than left
  // staring at a page where nothing loads and nothing says why.
  queryCache: new QueryCache({
    onError: (error) => {
      if (isAccountRemoved(error)) void handleAccountRemoved()
      // The app closed for maintenance while it was open (0278), or this
      // account was blocked (0279): ask where this person stands, and the
      // page that says so takes over from there.
      if (isTurnedAway(error)) askStandingAgain()
      // Refused for want of the code from an authenticator app (0334):
      // one was set up on another device since this one signed in.
      if (isSecondStepNeeded(error)) askSecondStepAgain()
      // A read that failed because the app asked for something the
      // database has not got, or could not read the answer, is told to
      // the church (0284). No signal and "not found" are not: the page
      // already says those, and reportError judges which is which.
      void reportError('query', error)
      askDatabaseVersionAgain(error)
    },
  }),
  // A write refused for the same reason: somebody pressing Save a minute
  // after the door shut should get the page that says so, not a red line.
  mutationCache: new MutationCache({
    onError: (error) => {
      if (isTurnedAway(error)) askStandingAgain()
      if (isSecondStepNeeded(error)) askSecondStepAgain()
      // A save the database rightly refused is its job done; one that
      // failed because the two disagree about what exists is reported.
      void reportError('save', error)
      askDatabaseVersionAgain(error)
    },
  }),
  defaultOptions: {
    queries: {
      retry: 1,
      // Kept on: it's what recovers a query whose in-flight fetch was
      // killed by a navigation (see the pageshow handler below).
      refetchOnWindowFocus: true,
    },
  },
})

// A save made with no signal is held until it is back: said, for every save there is (lib/heldSaves).
watchHeldSaves(queryClient.getMutationCache())

// The sign-in could not be renewed for a while (lib/signedInFetch) and now it has been: what failed meanwhile is
// asked again. In a fresh task, because nothing may be asked from inside this callback (auth/AuthContext).
supabase.auth.onAuthStateChange((event) => {
  if (event !== 'TOKEN_REFRESHED') return
  setTimeout(() => void queryClient.refetchQueries({ type: 'active', predicate: (query) => query.state.status === 'error' }), 0)
})

// Mobile browsers restore pages from the back/forward cache with their JS
// state frozen mid-flight: a fetch that was pending when the user
// navigated away is dead on arrival, leaving queries stuck in "Loading…"
// forever. On a bfcache restore (event.persisted), reset any still-
// "fetching" queries so they re-run instead of waiting on a corpse.
if (typeof window !== 'undefined') {
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      queryClient.cancelQueries()
      queryClient.invalidateQueries()
    }
  })
}

// A data router (rather than <BrowserRouter>) is what makes useBlocker
// available, which the unsaved-changes guard on the template and service
// forms relies on to intercept an in-app navigation.
const router = createBrowserRouter(
  createRoutesFromElements(
    // Shown while a page opened straight from a link fetches its code.
    // …and whatever a page does instead of opening: its code would not
    // download, or it threw. Without an errorElement the router shows a
    // screen written for developers.
    <Route hydrateFallbackElement={<PageLoading />} errorElement={<RouteErrorPage />}>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      {/* The registration pages anybody opens from a link, no account
          needed (0244): the event, and a ticket. Pinned by
          registrationLinks.test.ts — posters and QR codes say these. */}
      {/* What the app keeps about you: open to anybody, so it can be read before signing up. */}
      <Route path="/privacy" lazy={page(() => import('./pages/PrivacyPage'), 'PrivacyPage')} />
      <Route path="/register/:slug" lazy={page(() => import('./pages/RegisterPage'), 'RegisterPage')} />
      <Route path="/ticket/:code" lazy={page(() => import('./pages/TicketPage'), 'TicketPage')} />
      {/* Where a guest's expense claim stands (0358): the link in their emails, for somebody not in the app. */}
      <Route path="/guest-form/:token" lazy={page(() => import('./pages/GuestFormPage'), 'GuestFormPage')} />
      <Route path="/guest-register/:token" lazy={page(() => import('./pages/GuestFormPage'), 'GuestOpenFormPage')} />
      {/* The newcomers' form (0460): on a phone handed over by whoever may register them, or from the church's QR code. */}
      <Route path="/welcome" lazy={page(() => import('./pages/NewcomerFormPage'), 'NewcomerFormPage')} />
      <Route path="/welcome/:link" lazy={page(() => import('./pages/NewcomerFormPage'), 'NewcomerFormPage')} />
      <Route path="/claim/:token" lazy={page(() => import('./pages/ClaimStatusPage'), 'ClaimStatusPage')} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/" element={<DashboardPage />} />
          {/* Settings became four unrelated jobs on one scroll. Each is a
              page now, so a section can be linked to rather than described.
              /profile kept working: it is in the account menu, the search
              and whatever anybody has bookmarked. */}
          <Route path="/profile" element={<Navigate to="/settings/profile" replace />} />
          {/* Allowing location on this phone: where "please allow location" lands (0228). Everybody's. */}
          <Route path="/location" lazy={page(() => import('./pages/LocationPage'), 'LocationPage')} />
          <Route path="/settings" lazy={page(() => import('./pages/SettingsPage'), 'SettingsPage')}>
            {/* The index is the hall: every room, grouped. */}
            <Route index element={null} />
            <Route path="profile" lazy={page(() => import('./pages/ProfilePage'), 'ProfilePage')} />
            <Route path="pages" lazy={page(() => import('./pages/SettingsPage'), 'PagesPane')} />
            <Route path="appearance" lazy={page(() => import('./pages/SettingsPage'), 'AppearanceSettingsPane')} />
            <Route path="notifications" lazy={page(() => import('./pages/SettingsPage'), 'NotificationsSettingsPane')} />
            <Route path="account" lazy={page(() => import('./pages/SettingsPage'), 'YourAccountPane')} />
            {/* Timings, Data & Retention and Dashboard & Lists were rooms
                of their own, each a second way to rows Page by Page holds
                under their pages. Their addresses still land there. */}
            <Route path="timings" element={<Navigate to="/settings/pages" replace />} />
            <Route path="retention" element={<Navigate to="/settings/pages" replace />} />
            <Route path="display" element={<Navigate to="/settings/pages#dashboard" replace />} />
            <Route path="rota" lazy={page(() => import('./pages/SettingsPage'), 'RotaSettingsPane')} />
            <Route path="giving" lazy={page(() => import('./pages/SettingsPage'), 'GivingSettingsPane')} />
            <Route path="general" lazy={page(() => import('./pages/SettingsPage'), 'GeneralSettingsPane')} />
            <Route path="feedback" lazy={page(() => import('./pages/SettingsPage'), 'FeedbackSettingsPane')} />
            <Route path="menu" lazy={page(() => import('./pages/SettingsPage'), 'MenuSettingsPane')} />
            <Route path="access" lazy={page(() => import('./pages/SettingsPage'), 'AccessSettingsPane')} />
            <Route path="alerts" lazy={page(() => import('./pages/SettingsPage'), 'SendAlertPane')} />
            <Route path="notices" lazy={page(() => import('./pages/SettingsPage'), 'AppNoticesPane')} />
            <Route path="health" lazy={page(() => import('./pages/SettingsPage'), 'AppHealthPane')} />
            <Route path="onboarding" lazy={page(() => import('./pages/SettingsPage'), 'OnboardingPane')} />
            <Route path="stage" lazy={page(() => import('./pages/SettingsPage'), 'StageSettingsPane')} />
            <Route path="reception" lazy={page(() => import('./pages/SettingsPage'), 'ReceptionSettingsPane')} />
            <Route path="overwatch" lazy={page(() => import('./pages/SettingsPage'), 'OverwatchSettingsPane')} />
            <Route path="clock-in" lazy={page(() => import('./pages/SettingsPage'), 'ClockInSettingsPane')} />
            <Route path="prayer" lazy={page(() => import('./pages/SettingsPage'), 'PrayerSettingsPane')} />
            <Route path="calls" lazy={page(() => import('./pages/SettingsPage'), 'CallSettingsPane')} />
            <Route path="look" lazy={page(() => import('./pages/SettingsPage'), 'AppLookPane')} />
            <Route path="logo" lazy={page(() => import('./pages/SettingsPage'), 'AppLogoPane')} />
            <Route path="video" lazy={page(() => import('./pages/SettingsPage'), 'VideoTutorialPane')} />
            <Route path="documentation" lazy={page(() => import('./pages/SettingsPage'), 'DocumentationPane')} />
            <Route path="data" lazy={page(() => import('./pages/SettingsPage'), 'EraseDataPane')} />
            {/* App settings was one room holding four. Its old address,
                and its old anchors, still land somewhere sensible. */}
            <Route path="church" element={<ChurchSettingsRedirect />} />
            <Route path="*" element={<Navigate to="/settings" replace />} />
          </Route>
          {/* Issues decides for itself: teams always, everybody when the
              church lets everybody raise one (Settings › Page by Page). */}
          <Route path="/issues" lazy={page(() => import('./pages/IssuesPage'), 'IssuesPage')} />
          {/* Every other page a church can open or close to some of its
              people (Settings › Access & Privileges, lib/pageAccess).
              Somebody a page is closed to goes back to the dashboard rather
              than meeting an empty room — and wherever it can, the database
              refuses the rows too (0123). */}
          <Route element={<PageGate />}>
            <Route path="/service-planner" lazy={page(() => import('./pages/ServicePlannerIndexPage'), 'ServicePlannerIndexPage')} />
            <Route path="/service-planner/templates" lazy={page(() => import('./pages/ServiceTemplatesPage'), 'ServiceTemplatesPage')} />
            <Route path="/service-planner/:serviceId" lazy={page(() => import('./pages/ServicePlannerPage'), 'ServicePlannerPage')} />
            {/* The running order's clock, large and read-only. */}
            <Route path="/countdown" lazy={page(() => import('./pages/CountdownPage'), 'CountdownPage')} />
            <Route path="/set-lists" lazy={page(() => import('./pages/SetListsPage'), 'SetListsPage')} />
            <Route path="/songs" lazy={page(() => import('./pages/SongsPage'), 'SongsPage')} />
            <Route path="/clock-in" lazy={page(() => import('./pages/ClockInPage'), 'ClockInPage')} />
            <Route path="/on-my-way" lazy={page(() => import('./pages/OnMyWayPage'), 'OnMyWayPage')} />
            <Route path="/registrations" lazy={page(() => import('./pages/RegistrationsPage'), 'RegistrationsPage')} />
            <Route path="/registrations/new" lazy={page(() => import('./pages/RegistrationEditorPage'), 'RegistrationEditorPage')} />
            <Route path="/registrations/:id" lazy={page(() => import('./pages/RegistrationEventPage'), 'RegistrationEventPage')} />
            <Route path="/registrations/:id/edit" lazy={page(() => import('./pages/RegistrationEditorPage'), 'RegistrationEditorPage')} />
            <Route path="/door" lazy={page(() => import('./pages/DoorPage'), 'DoorPage')} />
            <Route path="/prayer" lazy={page(() => import('./pages/PrayerPage'), 'PrayerPage')} />
            <Route path="/events" lazy={page(() => import('./pages/EventsPage'), 'EventsPage')} />
            <Route path="/giving" lazy={page(() => import('./pages/GivingPage'), 'GivingPage')} />
            <Route path="/updates" lazy={page(() => import('./pages/ChurchUpdatesPage'), 'ChurchUpdatesPage')} />
            <Route path="/polls" lazy={page(() => import('./pages/PollsPage'), 'PollsPage')} />
            <Route path="/departments" lazy={page(() => import('./pages/DepartmentsPage'), 'DepartmentsPage')} />
            <Route path="/departments/:id" lazy={page(() => import('./pages/DepartmentDetailPage'), 'DepartmentDetailPage')} />
            <Route path="/volunteers" lazy={page(() => import('./pages/VolunteersPage'), 'VolunteersPage')} />
            <Route path="/volunteers/:id" lazy={page(() => import('./pages/PersonPage'), 'PersonPage')} />
            {/* Every family, one family as a tree, and linking (0326): whoever holds people.family. */}
            <Route path="/families" lazy={page(() => import('./pages/FamiliesPage'), 'FamiliesPage')} />
            {/* Everybody's DBS, and marking one verified (0324): whoever holds people.compliance. */}
            <Route path="/dbs" lazy={page(() => import('./pages/DbsPage'), 'DbsPage')} />
            <Route path="/expenses" lazy={page(() => import('./pages/ExpenseClaimsPage'), 'ExpenseClaimsPage')} />
            {/* What a team asks to be bought, approved in steps (0417). */}
            <Route path="/purchases" lazy={page(() => import('./pages/PurchaseRequestsPage'), 'PurchaseRequestsPage')} />
            {/* Who has the church's bank card (0447): the card list, and whoever keeps the tracker. */}
            <Route path="/church-card" lazy={page(() => import('./pages/ChurchCardPage'), 'ChurchCardPage')} />
            {/* The church staff's rota and time sheets (0418): a Pastor's and the Owner's. */}
            <Route path="/staff-rota" lazy={page(() => import('./pages/StaffRotaPage'), 'StaffRotaPage')} />
            {/* Asking the Pastor to call (0353): whoever may ask, or take the requests. */}
            <Route path="/guest-pastors" lazy={page(() => import('./pages/GuestPastorsPage'), 'GuestPastorsPage')} />
            <Route path="/guest-pastors/:id" lazy={page(() => import('./pages/GuestPastorPage'), 'GuestPastorPage')} />
            <Route path="/giving-records" lazy={page(() => import('./pages/GivingRecordsPage'), 'GivingRecordsPage')} />
            <Route path="/calls" lazy={page(() => import('./pages/CallRequestsPage'), 'CallRequestsPage')} />
            {/* The Pastor's own diary (0354): whoever keeps one; a tab beside the Calendar. */}
            <Route path="/diary" lazy={page(() => import('./pages/PastorDiaryPage'), 'PastorDiaryPage')} />
            {/* Answer, get put on, tick it off: three pages of their own.
                /serving was the one menu entry that held them as tabs; a
                link kept from then still opens somewhere. */}
            <Route path="/serving" element={<OldServingLink />} />
            <Route path="/availability" lazy={page(() => import('./pages/AvailabilityPage'), 'AvailabilityPage')} />
            <Route path="/rota" lazy={page(() => import('./pages/TeamRotaPage'), 'TeamRotaPage')} />
            <Route path="/checklists" lazy={page(() => import('./pages/ChecklistsIndexPage'), 'ChecklistsIndexPage')} />
            <Route path="/checklists/:departmentId/:serviceId" lazy={page(() => import('./pages/DepartmentPrepPage'), 'DepartmentPrepPage')} />
            <Route path="/inventory" lazy={page(() => import('./pages/InventoryIndexPage'), 'InventoryIndexPage')} />
            <Route path="/inventory/:id" lazy={page(() => import('./pages/InventoryPage'), 'InventoryPage')} />
            {/* Where a scanned label lands; it forwards to the item's own team. */}
            <Route path="/inventory/scan/:itemId" lazy={page(() => import('./pages/InventoryScanPage'), 'InventoryScanPage')} />
            <Route path="/messages" lazy={page(() => import('./pages/MessageBoardPage'), 'MessageBoardPage')} />
            <Route path="/team-chat" lazy={page(() => import('./pages/TeamChatPage'), 'TeamChatPage')} />
            {/* A team's notes on its own Sunday (0109 closes the rows too). */}
            <Route path="/debriefs" lazy={page(() => import('./pages/DebriefsPage'), 'DebriefsPage')} />
            {/* What the teams think of the app; Admins answer it (0124). */}
            <Route path="/feedback" lazy={page(() => import('./pages/FeedbackPage'), 'FeedbackPage')} />
            {/* About the church, not the app (0459). */}
            <Route path="/church-feedback" lazy={page(() => import('./pages/ChurchFeedbackPage'), 'ChurchFeedbackPage')} />
            {/* Newcomers (0460): starting the form for whoever may register them, and the list for whoever keeps it. */}
            <Route path="/newcomers" lazy={page(() => import('./pages/NewcomersPage'), 'NewcomersRegisterPage')} />
            <Route path="/newcomers-day" lazy={page(() => import('./pages/NewcomersPage'), 'NewcomersDayPage')} />
            <Route path="/newcomers-list" lazy={page(() => import('./pages/NewcomersPage'), 'NewcomersListPage')} />
            {/* Where everything stands on the morning, one workspace per service (0155–0158). */}
            <Route path="/stage" lazy={page(() => import('./pages/StageLayoutIndexPage'), 'StageLayoutIndexPage')} />
            <Route path="/stage/:serviceId" lazy={page(() => import('./pages/StageLayoutPage'), 'StageLayoutPage')} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Route>,
  ),
)

function App() {
  if (!isSupabaseConfigured) {
    return <ConfigErrorPage />
  }

  // AuthProvider sits outside the router: it uses no router hooks, only
  // Supabase's session, so it doesn't need route context.
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          {/* While the database is behind this build, the page that says
              the app is being updated stands in for all of it — the
              sign-in and registration pages included (DatabaseGate). */}
          <DatabaseGate>
            <RouterProvider router={router} />
          </DatabaseGate>
          {/* Above the router rather than inside the shell: a build that
              has gone stale is stale on the sign-in page too. A line at
              the top with Reload on it; it holds nothing up. */}
          <UpdateNotice />
          {/* The church's look and the season behind every page, signed in or not. */}
          <AppLook />
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}

export default App
