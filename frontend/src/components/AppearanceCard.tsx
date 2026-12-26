import type { ReactNode } from 'react'
import { useTheme } from '../lib/useTheme'
import { useTeamStyle } from '../lib/useTeamStyle'
import { usePageZoom } from '../lib/usePageZoom'
import { THEME_CHOICES } from '../lib/theme'
import { TEAM_STYLE_CHOICES } from '../lib/teamStyle'
import { LOOKS, PALETTE_CHOICES, paletteShown, SEASON_CHOICES, seasonShown, type LookChoices } from '../lib/looks'
import { radioKeys } from '../lib/radioKeys'
import { chooseLook, useLookChoices, wearLook } from '../lib/useLooks'
import { CalendarIcon, GridIcon, MoonIcon, PaletteIcon, SearchIcon, SunIcon } from './icons'
import { LookChoice } from './LookChoice'
import { Switch } from './SettingRows'
import { SegmentedControl, Tile } from './Surface'

/**
 * How the app looks to you. (Whether it may reach your phone is its own
 * room, Notifications — `NotificationsCard`.)
 *
 * These lived only in the account menu (and as two unlabelled glyphs in
 * the top bar), which is where somebody who knows they exist finds them.
 * Somebody looking for "dark mode" opens Settings. Both places drive the
 * same shared preference, so they can never disagree.
 *
 * Nothing here is saved to the church: every choice is this browser's
 * own, and takes effect the moment it is tapped.
 */
export function AppearanceCard() {
  const { preference, choose } = useTheme()
  const { teamStyle, choose: chooseTeamStyle } = useTeamStyle()
  const { zoomAllowed, setZoomAllowed } = usePageZoom()
  const looks = useLookChoices()
  const { season, look, own } = looks

  return (
    <div className="flex flex-col gap-4">
      <Setting
        title="Theme"
        hint="Auto follows your phone or computer, sunset and all."
        glyph={preference === 'light' ? <SunIcon width={18} height={18} /> : <MoonIcon width={18} height={18} />}
      >
        <Segmented
          label="Theme"
          value={preference}
          onChange={choose}
          options={THEME_CHOICES}
        />
      </Setting>

      <Setting title="Look" hint="Corners, lines, shadows and titles, on every page." glyph={<GridIcon width={18} height={18} />}>
        <LookChoice
          label="Look"
          value={own ?? 'church'}
          onChange={(next) => wearLook(next === 'church' ? null : next)}
          first={{ value: 'church', label: 'Church’s', blurb: `What the Owner has set: ${LOOKS.find((l) => l.value === look)?.label} now.`, sample: look }}
        />
      </Setting>

      <Setting title="Colour" hint="Buttons, links and what is chosen, on every page. Season changes them with the season below; Look is the look’s own." glyph={<PaletteIcon width={18} height={18} />}>
        <PaletteChoice looks={looks} />
      </Setting>

      <Setting
        title="Season"
        hint={`The season behind the page, and its colours if Colour is on Season. Auto follows the calendar: ${seasonShown('auto')} now.`}
        glyph={<CalendarIcon width={18} height={18} />}
      >
        <SegmentedControl label="Season" value={season} onChange={(next) => chooseLook('season', next)} options={SEASON_CHOICES} threeAcross />
      </Setting>

      <Setting
        title="Teams"
        hint="The same colours either way — a dot beside a name, or a wash across the row."
        glyph={
          <span className="flex gap-1" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-accent-blue" />
            <span className="h-2.5 w-4 rounded-full bg-[linear-gradient(90deg,var(--color-accent-indigo),transparent)]" />
          </span>
        }
      >
        <Segmented
          label="How teams are drawn"
          value={teamStyle}
          onChange={chooseTeamStyle}
          options={TEAM_STYLE_CHOICES}
        />
        <TeamPreview style={teamStyle} />
      </Setting>

      <Setting
        title="Pinch to zoom"
        hint="Off, the app holds still the way an app does. On, two fingers make the page bigger on a phone or tablet."
        glyph={<SearchIcon width={18} height={18} />}
        action={<Switch checked={zoomAllowed} onChange={setZoomAllowed} label="Pinch to zoom" />}
      />

      <p className="px-2 text-label-sm text-on-surface-faint">
        These are yours and this browser’s — nobody else’s screen changes.
      </p>
    </div>
  )
}

function Setting({
  title,
  hint,
  glyph,
  action,
  children,
}: {
  title: string
  hint: string
  glyph: ReactNode
  /** An on/off that sits beside the title, as the platform's switches do. */
  action?: ReactNode
  children?: ReactNode
}) {
  return (
    <Tile as="section" padded={false} className="px-5 py-5">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-[18px] items-center text-on-surface-variant">{glyph}</span>
        <div className="min-w-0 flex-1">
          <h2 className="text-body-md font-medium text-on-surface">{title}</h2>
          <p className="mt-0.5 text-body-sm text-on-surface-variant">{hint}</p>
        </div>
        {action && <span className="shrink-0">{action}</span>}
      </div>
      {children && <div className="mt-4 flex flex-col gap-3">{children}</div>}
    </Tile>
  )
}

/** A choice between a few answers: the segmented control, a value at a time. */
function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: T
  onChange: (next: T) => void
  options: { value: T; label: string }[]
}) {
  return (
    <SegmentedControl label={label} value={value} onChange={onChange} options={options} />
  )
}

/** The colours, each under its name: a choice is never made by colour alone. Season and Look wear the one they give now. */
function PaletteChoice({ looks }: { looks: LookChoices }) {
  return (
    <div role="radiogroup" aria-label="Colour" onKeyDown={radioKeys} className="grid grid-cols-3 gap-1 min-[380px]:grid-cols-5 sm:grid-cols-9">
      {PALETTE_CHOICES.map((p) => {
        const on = p.value === looks.palette
        return (
          <button
            key={p.value}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => chooseLook('palette', p.value)}
            className={`palette-${paletteShown({ ...looks, palette: p.value })} flex flex-col items-center gap-2 rounded-[var(--radius-row)] px-1 py-3 text-label-md transition-colors duration-200 ${
              on ? 'bg-raised-strong font-medium text-on-surface' : 'text-on-surface-variant hover:bg-raised'
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-8 w-8 rounded-full bg-[var(--p-fill)] ${on ? 'shadow-[0_0_0_2px_var(--color-surface-lowest),0_0_0_4px_var(--p-fill)]' : ''}`}
            />
            {p.label}
          </button>
        )
      })}
    </div>
  )
}

/** One rota row in each style, so the choice is made by looking. */
function TeamPreview({ style }: { style: 'dot' | 'gradient' }) {
  return (
    <div
      aria-hidden="true"
      className={`flex items-center gap-3 rounded-[var(--radius-row)] px-4 py-3 ${
        style === 'gradient'
          ? 'bg-[linear-gradient(90deg,color-mix(in_oklab,var(--color-accent-indigo)_32%,transparent),var(--color-raised)_70%)]'
          : 'bg-raised'
      }`}
    >
      {style === 'dot' && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-accent-indigo" />}
      <span className="text-body-sm font-medium text-on-surface">Media</span>
      <span className="ml-auto font-mono text-label-sm text-on-surface-faint">Camera · Rohit</span>
    </div>
  )
}
