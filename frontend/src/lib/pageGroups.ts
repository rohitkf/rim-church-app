import type { BadgeTone } from '../components/Surface'
import { ACCESS_LEVELS, type AccessLevel, type PageRule } from './pageAccess'

/**
 * The tint of each menu group's icons, so a page wears the same colour in
 * Page by Page (its settings) and in Access & Privileges › By page (its
 * rules), and is found the same way in both.
 */
export const PAGE_GROUP_TONES: Record<string, BadgeTone> = {
  Home: 'blue',
  'Teams & Rota': 'blue',
  Services: 'blue',
  Communications: 'indigo',
  'Pastoral Care': 'green',
  'Giving & Finance': 'green',
  Attendance: 'neutral',
  'People & Guests': 'neutral',
  Everywhere: 'indigo',
}

/**
 * Who opens a page, in the same words in both rooms: "Always open", "Opens
 * to Teams", or "Opens by a rule" for a page with a row of its own instead
 * of a level (`permission`).
 */
export function opensSaying(rule: PageRule | undefined, level: AccessLevel): string | null {
  if (!rule) return null
  if (rule.enforcement === 'fixed') return 'Always open'
  if (rule.enforcement === 'permission') return 'Opens by a rule'
  return `Opens to ${ACCESS_LEVELS.find((l) => l.value === level)?.short ?? level}`
}
