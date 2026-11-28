import { z } from 'zod'
import { supabase } from './supabaseClient'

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
