import { z } from 'zod'
import { supabase } from './supabaseClient'
import { tidyPersonNote } from './sessionPersonNotes'

/*
 * What to do in a session, said once in the template (0341).
 *
 * A description written in the running order is for one person in one
 * service (lib/sessionPersonNotes). The Owner asked the same day for it
 * in the template too, "so that we don't need to add it everytime". So a
 * template says, session by session, what whoever takes it should do, and
 * every service made from that template carries it.
 *
 * Nothing is copied: the database looks it up when it is read, by the
 * service's template and the session's name. So it is kept by the name,
 * lower case, and a session renamed in one service reads nothing.
 *
 * It is tidied and measured exactly as one written for a person is
 * (`tidyPersonNote`, `PERSON_NOTE_MAX`).
 */

/** How the database keeps a session's name to find its description by. */
export function descriptionKey(sessionName: string): string {
  return sessionName.trim().toLowerCase()
}

/** Under the templates' own key, so saving or deleting a template reads these again. */
export const TEMPLATE_DESCRIPTIONS_KEY = ['service-templates', 'descriptions'] as const

const rowSchema = z.object({ session_key: z.string(), note: z.string() })

/** What one template says to do, by `descriptionKey(session name)`. Read by whoever builds templates. */
export async function fetchTemplateDescriptions(templateId: string): Promise<Map<string, string>> {
  const { data, error } = await supabase.from('service_template_descriptions').select('session_key, note').eq('template_id', templateId)
  if (error) throw error
  return new Map(z.array(rowSchema).parse(data ?? []).map((r) => [r.session_key, r.note]))
}

/**
 * What the template says to do in each session of one service, by the
 * session's id. The database answers whoever plans that service and
 * hands anybody else nothing.
 */
export async function fetchServiceTemplateDescriptions(serviceId: string): Promise<Map<string, string>> {
  const { data, error } = await supabase.rpc('service_template_descriptions_for', { p_service: serviceId })
  if (error) throw error
  return new Map(Object.entries(z.record(z.string(), z.string()).catch({}).parse(data ?? {})))
}

/** One session of a running order, as much of it as a template keeps. */
export interface RunningOrderSession {
  id: string
  order_index: number
  session_name: string
  duration_minutes: number
}

/**
 * A service's running order as a template's sessions: in order, named,
 * each as long as it was planned (minutes added on the day are the day's),
 * and with what the service's own template said to do in it, so saving
 * a service as a template does not lose those words.
 */
export function templateFromRunningOrder(
  sessions: readonly RunningOrderSession[],
  notesBySession: ReadonlyMap<string, string>,
): { session_name: string; duration_minutes: number; description: string }[] {
  return [...sessions]
    .sort((a, b) => a.order_index - b.order_index)
    .filter((s) => s.session_name.trim())
    .map((s) => ({
      session_name: s.session_name.trim(),
      duration_minutes: s.duration_minutes,
      description: tidyPersonNote(notesBySession.get(s.id)) ?? '',
    }))
}

/**
 * Save a service's running order as a new template, in one call: the
 * template, its sessions and their descriptions all go in, or none does.
 * A new template has made no services, so nothing else changes and
 * nobody is told. Answers the new template's id.
 */
export async function saveServiceAsTemplate(
  name: string,
  startTime: string,
  sessions: readonly RunningOrderSession[],
  notesBySession: ReadonlyMap<string, string>,
): Promise<string> {
  const { data, error } = await supabase.rpc('save_service_template_described', {
    p_id: null,
    p_name: name.trim(),
    p_start: startTime,
    p_sessions: templateFromRunningOrder(sessions, notesBySession),
    p_upcoming: 'none',
  })
  if (error) {
    if (error.code === '23505') throw new Error(`A template is already called "${name.trim()}". Give this one another name.`)
    throw error
  }
  return z.object({ id: z.string() }).parse(data).id
}
