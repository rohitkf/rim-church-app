import { supabase } from './supabaseClient'

/**
 * Take away the papers, handbooks and receipts whose item, team or request is gone (0440). The database names only
 * those this person may remove. Quiet, as sweepRegistrationFiles() is: whatever fails is tried again the next time.
 */
export async function sweepTeamFiles(): Promise<number> {
  const { data } = await supabase.rpc('team_file_orphans')
  const files = (data ?? []) as { bucket: string; name: string }[]
  let gone = 0
  for (const bucket of new Set(files.map((f) => f.bucket))) {
    const { data: removed } = await supabase.storage.from(bucket).remove(files.filter((f) => f.bucket === bucket).map((f) => f.name))
    gone += removed?.length ?? 0
  }
  return gone
}
