import { ledOf, switchedFor } from '../lib/sessionFollow'

/*
 * Which of a service's sessions one leader on the rota leads (0379, 0380).
 *
 * The Owner: "Worship leader 3 doesn't mean link to worship 3. That's now
 * how it is. Worship leader 1, 2 , 3 etc are just head counts. There could
 * be one or more worship leaders for a single worship." So every leader on
 * the rota leads every session that takes its leaders from their role, and
 * where a service has two of those, whoever assigns the rota says here
 * which ones a leader takes. Asked who should say, the Owner chose the
 * worship head, on the rota.
 *
 * Whoever plans the service can take a leader off a session in the running
 * order too (0380), and that is the same fact: it shows here as that
 * session switched off, and is switched back on here.
 *
 * It is drawn only where there is something to say: a role two or more
 * sessions of the service follow, or a leader who is off the one there is.
 * Somebody who cannot assign sees words, and only when a leader does not
 * lead them all.
 */
export function RotaLeads({
  role,
  following,
  not,
  manage,
  busy,
  sky,
  onChange,
}: {
  /** The row's role, for what a screen reader is told. */
  role: string
  /** The service's sessions that take their leaders from this role, in running order. */
  following: { id: string; session_name: string }[]
  /** The rota row's `not_sessions`: the ones they do not lead. */
  not: string[] | null
  manage: boolean
  busy: boolean
  /** On the Coordinator's dark row, where words carry their own light colour. */
  sky?: boolean
  onChange: (not: string[] | null) => void
}) {
  const led = ledOf(not, following)
  const all = led.length === following.length
  if (following.length === 0 || (all && following.length < 2)) return null
  if (!manage) {
    if (all) return null
    return (
      <span className={`relative w-full font-mono text-label-sm ${sky ? 'text-white/75' : 'text-on-surface-variant'}`}>
        {led.length > 0
          ? `Leads ${led.map((s) => s.session_name).join(', ')} only`
          : `Not leading ${following.map((s) => s.session_name).join(' or ')}`}
      </span>
    )
  }
  return (
    <span
      role="group"
      aria-label={`The sessions ${role} leads`}
      title="Every leader on the rota leads every one of these, until somebody says otherwise here or in the running order."
      className="relative flex w-full flex-wrap items-center gap-1.5"
    >
      <span className={`font-mono text-label-sm ${sky ? 'text-white/60' : 'text-on-surface-faint'}`}>Leads</span>
      {following.map((s) => {
        const on = led.some((l) => l.id === s.id)
        return (
          <button
            key={s.id}
            type="button"
            aria-pressed={on}
            aria-label={`${role} leads ${s.session_name}`}
            disabled={busy}
            onClick={() => onChange(switchedFor(not, following, s.id))}
            // All of them is the usual case, drawn quietly, as a row that
            // carries every checklist part is: colour is kept for a leader
            // somebody has taken off one.
            className={`tap rounded-full px-2 py-0.5 font-mono text-label-sm transition-opacity disabled:cursor-not-allowed ${
              on && all
                ? sky
                  ? 'bg-white/15 text-white/80'
                  : 'bg-raised-strong text-on-surface-variant'
                : on
                  ? 'bg-[color-mix(in_oklab,var(--color-accent-blue)_22%,transparent)] text-accent-blue-soft'
                  : `${sky ? 'text-white/50' : 'text-on-surface-faint'} opacity-70 line-through`
            }`}
          >
            {s.session_name}
          </button>
        )
      })}
    </span>
  )
}
