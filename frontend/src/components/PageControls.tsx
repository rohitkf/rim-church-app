import { Suspense, lazy, useId, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useNavNames } from '../lib/navNames'
import { pageAt, roomsFor, type SettingsPage } from '../lib/pageSettings'
import { settingsForPage } from '../lib/settingsCatalog'
import { UnsavedGroup, useAnythingUnsaved } from '../lib/unsaved'
import { usePermissions } from '../lib/usePermissions'
import { Chevron } from './Collapsible'
import { Tile } from './Surface'
import { UnsavedChangesDialog, useUnsavedChangesGuard } from './UnsavedChangesGuard'

// Fetched when the card is opened: the two editors are Settings', and every page carries this card.
const AccessByPage = lazy(() => import('./AccessByPage').then((m) => ({ default: m.AccessByPage })))
const PagesCard = lazy(() => import('./PagesCard').then((m) => ({ default: m.PagesCard })))

/**
 * Who may open the page and do what on it, and the page's own settings, at
 * the foot of the page itself (0457). The Owner, 29 December 2026: "i wanna
 * introduce this for all the pages ... so that i have those controls i see
 * in settings here as well".
 *
 * The same two editors as Settings, narrowed to one page, so a rule or a
 * setting still has one editor and the two places cannot differ. Seeing the
 * card is `app.page_controls`; each half is for whoever may change it.
 */
export function PageControls() {
  const { pathname } = useLocation()
  const { isAdmin, isSuperAdmin } = useAuth()
  const { can } = usePermissions()
  const page = pageAt(pathname)
  if (!page || !can('app.page_controls')) return null
  const rules = can('app.permissions')
  const settings =
    can('settings.pages') && (settingsForPage(page.to).length > 0 || roomsFor(page.to, { isAdmin, isSuperAdmin, can }).length > 0)
  if (!rules && !settings) return null
  // One address's draft is never left over on the next.
  return <Card key={pathname} page={page} rules={rules} settings={settings} />
}

function Card({ page, rules, settings }: { page: SettingsPage; rules: boolean; settings: boolean }) {
  const names = useNavNames()
  const [open, setOpen] = useState(false)
  // Drawn from the first opening on, and only hidden when folded: a draft goes with what holds it.
  const [opened, setOpened] = useState(false)
  const bodyId = useId()
  // Its own changes, and anything's on the page: Expense Claims has cards above this one with a Save of their own.
  const unsavedHere = useAnythingUnsaved(bodyId)
  const unsaved = useAnythingUnsaved()
  return (
    <Tile as="section" className="mt-10 scroll-mt-24">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => {
          setOpen(!open)
          setOpened(true)
        }}
        className="tap -m-2 flex w-[calc(100%+1rem)] items-start gap-3 rounded-[var(--radius-row)] p-2 text-left"
      >
        <span className="min-w-0 flex-1">
          <h2 className="text-body-lg font-semibold text-on-surface">{names[page.to] ?? page.label}: access and settings</h2>
          <p className="mt-0.5 text-body-sm text-on-surface-variant">
            {!rules
              ? 'This page’s settings'
              : settings
                ? 'Who can open this page, what each role may do on it, and its settings'
                : 'Who can open this page, and what each role may do on it'}
          </p>
          {unsavedHere && !open && <p className="mt-0.5 text-body-sm text-accent-orange-soft">Changes here are not saved yet.</p>}
        </span>
        <span className="mt-0.5 text-body-lg">
          <Chevron open={open} />
        </span>
      </button>
      {opened && (
        <div id={bodyId} hidden={!open} className="mt-5">
          <UnsavedGroup.Provider value={bodyId}>
            <Suspense fallback={<p className="text-body-sm text-on-surface-variant">Loading…</p>}>
              <div className="flex flex-col gap-6">
                {rules && <AccessByPage only={page.to} />}
                {rules && settings && <hr className="border-t border-border-subtle" />}
                {settings && <PagesCard only={page.to} />}
              </div>
            </Suspense>
          </UnsavedGroup.Provider>
        </div>
      )}
      {unsaved && <LeaveGuard here={unsavedHere} />}
    </Tile>
  )
}

/**
 * Asks before the page is left with a change not saved, as Settings does.
 * There only while there is one: the router listens to the last blocker
 * drawn, so one with nothing to say would silence a page's own.
 */
function LeaveGuard({ here }: { here: boolean }) {
  const { blocker } = useUnsavedChangesGuard(true)
  return (
    <UnsavedChangesDialog
      blocker={blocker}
      message={
        here
          ? 'The access or settings you changed at the foot of this page are not saved. Leaving now discards them.'
          : 'Something you changed on this page is not saved. Leaving now discards it.'
      }
    />
  )
}
