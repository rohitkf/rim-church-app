import { errorMessage } from './errorMessage'
import { EdgeFunctionRefusal } from './edgeFunctionRefusal'
import { noAnswerText } from './networkFailure'
import { NotAName } from './personName'

/**
 * Turn a database rejection into something a volunteer can act on.
 *
 * Postgres speaks in constraint names — "duplicate key value violates unique
 * constraint rota_assignments_service_id_user_id_key" — which tells a
 * developer exactly what happened and tells everyone else nothing. Each rule
 * we rely on gets a sentence here saying what the rule is, so the person who
 * hit it knows what to do instead.
 */
const BY_CONSTRAINT: Record<string, string> = {
  rota_assignments_one_role_per_service:
    'They already have a role in this service — apart from Team Coordinator, someone can only hold one role per service, in this team or any other. Remove the existing one first, or pick someone else.',
  rota_assignments_one_coordinator_per_team:
    'They are already this team’s Coordinator for this service.',
  departments_one_service_flow:
    'Another team already signs checklists off. Choose it again in Team setup to move the sign-off.',
  inventory_items_asset_tag_key: 'That asset tag is already in use by another item.',
  availability_user_id_service_id_department_id_key:
    'There is already an answer recorded for that person on this service.',
  user_roles_user_id_role_type_department_id_service_id_key: 'They already hold that role.',
  department_members_user_id_department_id_key: 'They are already on that team.',
  department_members_department_id_user_id_key: 'They are already on that team.',
  department_guests_department_id_guest_id_key: 'They are already on that team.',
  guest_rota_assignments_service_id_guest_id_key:
    'They already have a role in this service — someone can only hold one role per service. Remove the existing one first, or pick someone else.',
  guest_rota_not_a_coordinator:
    'Somebody with no account cannot be Team Coordinator — coordinating means signing in to run the team’s checklist.',
  team_join_requests_one_pending:
    'You have already asked to join that team — the head has it.',
  rota_checklist_progress_assignment_id_item_id_key:
    'That checklist item already has an entry — reload the page and try again.',
  services_date_service_type_key: 'A service of that name already exists on that date.',
}

const BY_CODE: Record<string, string> = {
  '23505': 'That already exists.',
  '23503': 'Something this depends on is missing — it may have been deleted while you were working.',
  '23514': "That isn't allowed by the rules for this record.",
  '23502': 'Something required was left blank.',
  '42501': "You don't have permission to do that.",
  '42703': 'This needs a database update before it can be saved.',
  '42P01': 'This needs a database update before it can be used.',
  '22P02': "That value isn't in the right format.",
}

/**
 * Errors our own functions raise are already written for people — plpgsql
 * RAISE comes back as P0001 — so they pass straight through rather than
 * being replaced by something vaguer.
 *
 * Many of ours name a code as well: 22023 for something typed that will not
 * do, 42501 for a step that is not this person's. Postgres raises both too,
 * in its own style, a small letter first and no full stop; ours are
 * sentences, and that is how the two are told apart.
 */
function isOurOwnMessage(code: unknown, message: unknown): boolean {
  if (code === 'P0001') return true
  return (code === '22023' || code === '42501') && typeof message === 'string' && /^\p{Lu}.*[.?]$/su.test(message.trim())
}

/** A refusal the app words itself, for whoever it stops to read: shown as it is, Admin or not. */
export class PlainRefusal extends Error {}

function translate(err: unknown): string | null {
  if (err instanceof PlainRefusal || err instanceof EdgeFunctionRefusal || err instanceof NotAName) return err.message
  if (typeof err !== 'object' || err === null) return null
  const { code, message, details } = err as Record<string, unknown>
  if (isOurOwnMessage(code, message)) return typeof message === 'string' ? message : null

  const haystack = `${typeof message === 'string' ? message : ''} ${typeof details === 'string' ? details : ''}`
  for (const [constraint, text] of Object.entries(BY_CONSTRAINT)) {
    if (haystack.includes(constraint)) return text
  }

  if (haystack.includes('row-level security')) return BY_CODE['42501']
  if (typeof code === 'string' && BY_CODE[code]) return BY_CODE[code]
  return null
}

/**
 * Whether this is the rota refusing a second role at one service — the
 * one mistake worth stopping somebody for, rather than a line at the top
 * of a long page they have scrolled away from.
 */
export function isRotaClash(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false
  const { message, details } = err as Record<string, unknown>
  const haystack = `${typeof message === 'string' ? message : ''} ${typeof details === 'string' ? details : ''}`
  return (
    haystack.includes('rota_assignments_one_role_per_service') ||
    haystack.includes('rota_assignments_one_coordinator_per_team') ||
    haystack.includes('guest_rota_assignments_service_id_guest_id_key') ||
    haystack.includes('guest_rota_not_a_coordinator')
  )
}

/**
 * What to put on screen.
 *
 * Admins get the raw message — they are the ones who fix the database, and
 * a constraint name is the fastest route to the cause. Everyone else gets
 * the explanation, or a plain fallback when we have nothing better; showing
 * them Postgres's own words only teaches them the app is broken.
 *
 * One case is the same for all: a request that got no answer. There is no
 * database message to show, only the browser's stack for the failed
 * fetch, and what anybody needs is to be told to try again.
 */
export function humanError(err: unknown, fallback: string, isAdmin: boolean): string {
  // No answer at all is the same for everybody, and worth more than the
  // fallback: "could not save" does not say that trying again will work.
  const noAnswer = noAnswerText(err)
  if (noAnswer) return noAnswer
  const friendly = translate(err)
  if (isAdmin) {
    const raw = errorMessage(err, fallback)
    return friendly && friendly !== raw ? `${friendly}\n\n${raw}` : raw
  }
  return friendly ?? fallback
}
