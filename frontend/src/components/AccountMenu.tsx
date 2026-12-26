import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth, type ViewAs } from '../auth/AuthContext'
import { fetchDepartments } from '../lib/queries'
import { viewAsLabel, type TeamPreview } from '../lib/viewAs'
import { useTheme } from '../lib/useTheme'
import { useTeamStyle } from '../lib/useTeamStyle'
import { usePageZoom } from '../lib/usePageZoom'
import { Switch } from './SettingRows'
import { THEME_CHOICES } from '../lib/theme'
import { TEAM_STYLE_CHOICES } from '../lib/teamStyle'
import { ChevronRightIcon, EyeIcon, QuestionIcon, ReloadIcon, SettingsIcon, CompassIcon, UserCircleIcon } from './icons'
import { useAppSettings } from '../lib/appSettings'
import { safeVideoLink } from '../lib/videoTutorial'
import { useStartTour } from '../lib/useStartTour'
import { applyUpdate } from '../lib/pwa'
import { ageFrom } from '../lib/celebrations'
import { ROLE_NAME } from '../lib/roleNames'
import { Named } from './Named'

const itemClasses =
  'flex w-full items-center gap-2.5 px-3 py-2 text-left text-body-sm text-on-surface hover:bg-surface-container'
/** A line inside something the menu has unfolded: under the words of the line above, not under its icon. */
const subItemClasses =
  'w-full rounded-sm py-1.5 pl-[2.375rem] pr-3 text-left text-body-sm text-on-surface hover:bg-surface-container'

interface AccountMenuProps {
  initials: string
  onSignOut: () => void
}

/**
 * The avatar in the top bar, and what sits behind it: your name, your
 * profile settings, and signing out. Closes on a click anywhere else or on
 * Escape, the way a menu is expected to.
 */
/**
 * The one role a person is described by, most senior first.
 *
 * Roles are undefined for the moment between mount and the profile
 * landing, so this must not assume the list is there — an avatar menu is
 * not worth a crash.
 */
function primaryRoleLabel(
  isAdmin: boolean,
  roles?: { role_type: string }[],
  viewAs?: ViewAs | null,
): string {
  if (viewAs?.as === 'church') return ROLE_NAME.newcomer
  if (isAdmin) return ROLE_NAME.admin
  if (roles?.some((r) => r.role_type === 'pastor')) return ROLE_NAME.pastor
  if (roles?.some((r) => r.role_type === 'overwatch')) return ROLE_NAME.overwatch
  if (roles?.some((r) => r.role_type === 'department_head')) return ROLE_NAME.head
  if (roles?.some((r) => r.role_type === 'assisting_head')) return ROLE_NAME.assistant
  if (viewAs?.as === 'coordinator') return ROLE_NAME.coordinator
  return ROLE_NAME.member
}

export function AccountMenu({ initials, onSignOut }: AccountMenuProps) {
  const videoLink = safeVideoLink(useAppSettings().video_tutorial_url)
  const startTour = useStartTour()
  const { profile, roles, isAdmin, canPreview, viewAs } = useAuth()
  const age = ageFrom(profile?.dob)
  const { preference, choose } = useTheme()
  const { teamStyle, choose: chooseTeamStyle } = useTeamStyle()
  const { zoomAllowed, setZoomAllowed } = usePageZoom()
  const [open, setOpen] = useState(false)
  const wrapper = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: MouseEvent) => {
      if (!wrapper.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={wrapper} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account"
        data-tour="account"
        className="flex h-10 w-10 items-center justify-center rounded-full sm:h-9 sm:w-9 bg-surface-container font-mono text-label-sm text-on-surface hover:bg-surface-high"
      >
        {initials || <UserCircleIcon width={18} height={18} />}
      </button>

      {open && (
        <div
          role="menu"
          // Never taller than the screen below the header: it grew past the
          // bottom of a phone (the previews, appearance, the tour, the video link)
          // and, pinned to a header that does not scroll, could not be reached.
          // It scrolls inside itself instead, without dragging the page, and
          // on a phone it stops above the bottom menu, which would otherwise
          // sit over Settings and Log out.
          className="absolute right-0 z-50 mt-2 max-h-[calc(100dvh-12.5rem-env(safe-area-inset-bottom))] sm:max-h-[calc(100dvh-6rem)] w-56 overflow-y-auto overscroll-contain rounded-[var(--radius-card)] bg-surface-lowest hairline py-1 shadow-lg"
        >
          <div className="border-b border-border-subtle px-3 py-2.5">
            <div className="flex items-center gap-2">
              <span className="break-words text-body-sm font-medium text-on-surface">
                {profile ? <Named text={`${profile.first_name} ${profile.last_name}`} /> : 'Signed in'}
              </span>
              {/* What you are allowed to do here. The sidebar used to say it
                  under the church's name; this is where it lives now. */}
              <span className="ml-auto shrink-0 rounded-full bg-raised-strong px-2 py-0.5 font-mono text-[0.75rem] font-medium text-on-surface-variant">
                {primaryRoleLabel(isAdmin, roles, viewAs)}
              </span>
            </div>
            {profile?.email && (
              <div className="mt-0.5 break-all text-label-sm text-on-surface-faint">
                {profile.email}
              </div>
            )}
            {/* Only once a birthday is on file, and only the number: the
                date itself is on the profile page, and this is a menu. */}
            {age !== null && (
              <div className="mt-0.5 font-mono text-label-sm text-on-surface-faint">
                {age} years old
              </div>
            )}
          </div>

          <div className="border-b border-border-subtle px-3 py-2.5">
            <div className="font-mono text-label-sm text-on-surface-variant">
              Appearance
            </div>
            <div className="mt-2 flex rounded-full hairline p-0.5">
              {THEME_CHOICES.map((choice) => (
                <button
                  key={choice.value}
                  type="button"
                  onClick={() => choose(choice.value)}
                  aria-pressed={preference === choice.value}
                  className={`flex-1 rounded-sm px-2 py-1 text-label-sm transition-colors ${
                    preference === choice.value
                      ? 'bg-primary font-semibold text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {choice.label}
                </button>
              ))}
            </div>

            <div className="mt-3 font-mono text-label-sm text-on-surface-variant">
              Teams
            </div>
            <div className="mt-2 flex rounded-full hairline p-0.5">
              {TEAM_STYLE_CHOICES.map((choice) => (
                <button
                  key={choice.value}
                  type="button"
                  onClick={() => chooseTeamStyle(choice.value)}
                  aria-pressed={teamStyle === choice.value}
                  className={`flex-1 rounded-sm px-2 py-1 text-label-sm transition-colors ${
                    teamStyle === choice.value
                      ? 'bg-primary font-semibold text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {choice.label}
                </button>
              ))}
            </div>

            {/* Off unless you turn it on, and only for you (lib/pageZoom). */}
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="font-mono text-label-sm text-on-surface-variant">Pinch to zoom</span>
              <Switch checked={zoomAllowed} onChange={setZoomAllowed} label="Pinch to zoom" />
            </div>
          </div>

          {/* Reload the app — onto the new version, if one has come down. An
              installed app on a phone has no address bar to pull down on. */}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              applyUpdate()
            }}
            className={itemClasses}
          >
            <ReloadIcon width={16} height={16} className="shrink-0" />
            Reload
          </button>

          {/* The Owner's link (Settings › Video Tutorial); not there at all without one. */}
          {videoLink && (
            <a
              href={videoLink}
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              onClick={() => setOpen(false)}
              className={itemClasses}
            >
              <QuestionIcon width={16} height={16} className="shrink-0" />
              Video tutorial
            </a>
          )}

          <Link to="/settings" role="menuitem" onClick={() => setOpen(false)} className={itemClasses}>
            <SettingsIcon width={16} height={16} className="shrink-0" />
            Settings
          </Link>

          {/* Seeing the app as somebody else does, folded into one line: it
              was a block of eight buttons in the middle of everybody's menu. */}
          {canPreview && <PreviewAsItem onChosen={() => setOpen(false)} />}

          {/* The whole tour for your standing, again, whenever you like. */}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              startTour()
            }}
            className={itemClasses}
          >
            <CompassIcon width={16} height={16} className="shrink-0" />
            Take the tour
          </button>

          <button
            role="menuitem"
            onClick={() => {
              setOpen(false)
              onSignOut()
            }}
            className={`${itemClasses} text-error hover:bg-error-container/40`}
          >
            <LogOutIcon />
            Log out
          </button>
        </div>
      )}
    </div>
  )
}

/**
 * Seeing the app as somebody else sees it — an Admin checking what a
 * Church Member is offered, what a Head of Media can press, or what
 * Overwatch is shown under Settings › Overwatch, without borrowing their
 * phone. Admins and the owner only — and an Admin preview is the owner's,
 * since for an Admin it would be themselves. The preview is of the pages
 * and buttons, and the banner it raises says the data is not.
 */
const TEAM_PICKS: { as: TeamPreview; chip: string; ask: string }[] = [
  { as: 'member', chip: `${ROLE_NAME.member}…`, ask: 'Member of which team?' },
  { as: 'coordinator', chip: `${ROLE_NAME.coordinator}…`, ask: 'Coordinator of which team?' },
  { as: 'assistant', chip: `${ROLE_NAME.assistant}…`, ask: 'Assisting Head of which team?' },
  { as: 'head', chip: `${ROLE_NAME.head}…`, ask: 'Head of which team?' },
]

/**
 * One line in the menu, "Preview as", which unfolds to the names (the
 * Owner, November 2026: "collapse the preview as buttons into a menu ...
 * with name PREVIEW AS and when i click it it should show the names like
 * church member, pastor"). It was a block of chips that every Admin's
 * menu opened on, for something used now and then.
 *
 * While a preview is on it starts unfolded, so the way out is in sight.
 */
function PreviewAsItem({ onChosen }: { onChosen: () => void }) {
  const { viewAs, setViewAs, isSuperAdmin } = useAuth()
  const navigate = useNavigate()
  const [shown, setShown] = useState(!!viewAs)
  const [picking, setPicking] = useState<TeamPreview | null>(null)
  const departmentsQuery = useQuery({
    queryKey: ['departments'],
    queryFn: fetchDepartments,
    enabled: picking !== null,
  })

  function choose(next: ViewAs | null) {
    setViewAs(next)
    setPicking(null)
    onChosen()
    // Wherever the Admin was may be a page the preview cannot open.
    navigate('/')
  }

  return (
    <>
      <button
        type="button"
        role="menuitem"
        aria-expanded={shown}
        onClick={() => {
          setShown((s) => !s)
          setPicking(null)
        }}
        className={itemClasses}
      >
        <EyeIcon width={16} height={16} className="shrink-0" />
        Preview as
        <ChevronRightIcon
          width={14}
          height={14}
          className={`ml-auto shrink-0 text-on-surface-faint transition-transform duration-200 ${shown ? 'rotate-90' : ''}`}
        />
      </button>
      {shown && (
        <div role="group" aria-label="Preview as" className="border-b border-border-subtle pb-1.5">
          {viewAs ? (
            <div className="px-3 pb-1 pl-[2.375rem]">
              <p className="text-label-sm text-on-surface-variant">Previewing as {viewAsLabel(viewAs)}.</p>
              <button
                type="button"
                role="menuitem"
                onClick={() => choose(null)}
                className="tap mt-2 w-full rounded-full bg-primary px-3 py-1.5 text-label-md font-semibold text-on-primary"
              >
                Exit preview
              </button>
            </div>
          ) : picking ? (
            <div>
              <p className="py-1 pl-[2.375rem] pr-3 text-label-sm text-on-surface-variant">
                {TEAM_PICKS.find((t) => t.as === picking)?.ask}
              </p>
              <ul className="flex max-h-40 flex-col overflow-y-auto">
                {(departmentsQuery.data ?? []).map((d) => (
                  <li key={d.id}>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => choose({ as: picking, departmentId: d.id, departmentName: d.name })}
                      className={subItemClasses}
                    >
                      {d.name}
                    </button>
                  </li>
                ))}
                {departmentsQuery.isLoading && <li className="pl-[2.375rem] text-label-sm text-on-surface-faint">Loading…</li>}
              </ul>
              <button
                type="button"
                onClick={() => setPicking(null)}
                className="tap mt-1 pl-[2.375rem] text-label-sm text-on-surface-faint hover:text-on-surface"
              >
                Back
              </button>
            </div>
          ) : (
            <>
              <button type="button" role="menuitem" onClick={() => choose({ as: 'church' })} className={subItemClasses}>
                Church Member
              </button>
              {TEAM_PICKS.map((t) => (
                <button key={t.as} type="button" role="menuitem" onClick={() => setPicking(t.as)} className={subItemClasses}>
                  {t.chip}
                </button>
              ))}
              <button type="button" role="menuitem" onClick={() => choose({ as: 'overwatch' })} className={subItemClasses}>
                Overwatch
              </button>
              <button type="button" role="menuitem" onClick={() => choose({ as: 'pastor' })} className={subItemClasses}>
                Pastor
              </button>
              {isSuperAdmin && (
                <button type="button" role="menuitem" onClick={() => choose({ as: 'admin' })} className={subItemClasses}>
                  Admin
                </button>
              )}
            </>
          )}
        </div>
      )}
    </>
  )
}

function LogOutIcon() {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
      aria-hidden="true"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="M16 17l5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  )
}
