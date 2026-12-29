/**
 * An export, by email (0458): { to, name, content }.
 *
 * The file is one the app has just made in the caller's browser, sent here as
 * base64. Whether they may send it, to how many and how often is
 * export_email_begin's to say, asked as the caller; the words of the email are
 * written here and never taken from the caller, and only the kinds of file the
 * app makes are taken. So this cannot be made to say anything in the church's
 * name beyond "so-and-so sent you this file".
 *
 * Sent through Resend, from REGISTRATION_FROM, with RESEND_API_KEY: one email to
 * all of them, as anybody would send it. A reply goes to whoever sent it.
 */
import { createClient } from 'jsr:@supabase/supabase-js@2.119.0'
import { isOneOfOurs, oneLine, sizeOf } from './file.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

const CHURCH = 'Rehoboth International Ministries'
/** 10 MB as base64, and the words around it. */
const MOST_CHARS = Math.ceil((10 * 1024 * 1024) / 3) * 4 + 8192
const TOO_BIG = 'That file is too big to email. Download it instead.'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405)

  const url = Deno.env.get('SUPABASE_URL')!
  const asCaller = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } })
  const { data: who, error: whoError } = await asCaller.auth.getUser()
  if (whoError || !who?.user) return json({ error: 'Not signed in.' }, 401)

  if (Number(req.headers.get('content-length') ?? 0) > MOST_CHARS) return json({ error: TOO_BIG }, 413)
  let body: { to?: unknown; name?: unknown; content?: unknown }
  try {
    body = (await req.json()) ?? {}
  } catch {
    return json({ error: 'Expected a JSON body.' }, 400)
  }
  const { to, name, content } = body
  if (!Array.isArray(to) || !to.every((a) => typeof a === 'string') || typeof name !== 'string' || typeof content !== 'string') {
    return json({ error: 'Expected the addresses, the file’s name and the file.' }, 400)
  }
  if (content.length > MOST_CHARS) return json({ error: TOO_BIG }, 413)
  if (!isOneOfOurs(name, content)) return json({ error: 'Only a file the app has made can be emailed.' }, 400)

  const key = Deno.env.get('RESEND_API_KEY')
  const from = Deno.env.get('REGISTRATION_FROM')
  if (!key || !from) return json({ error: 'The email service is not set up. Download the file instead.' }, 503)

  const { data, error } = await asCaller.rpc('export_email_begin', { p_to: to, p_file: name, p_bytes: sizeOf(content) })
  if (error) return json({ error: error.code === '42501' || error.code === '22023' ? error.message : 'That could not be checked. Try again.' }, error.code === '42501' ? 403 : error.code === '22023' ? 400 : 500)
  const sending = data as { id: string; to: string[]; name: string | null; email: string | null }

  const sender = oneLine(sending.name ?? '') || 'Somebody at the church'
  const said = `${sender} sent you this file from the ${CHURCH} app: ${name}`
  const why = 'It may hold people’s personal details, so please keep it to yourself. If you were not expecting it, reply to say so and delete it.'
  let detail: string | null = null
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': `export-email/${sending.id}` },
      body: JSON.stringify({
        from,
        to: sending.to,
        ...(sending.email ? { reply_to: sending.email } : {}),
        subject: `${name}, from ${sender}`,
        text: `${said}\n\n${why}`,
        html: `<div style="max-width:560px;margin:0 auto;padding:24px;font:16px/1.5 system-ui,sans-serif;color:#1a1a1a"><p style="margin:0 0 16px">${esc(said)}</p><p style="margin:0;font-size:13px;color:#666">${esc(why)}</p></div>`,
        attachments: [{ filename: name, content }],
      }),
      signal: AbortSignal.timeout(40_000),
    })
    if (!res.ok) detail = `resend ${res.status}: ${(await res.text().catch(() => '')).slice(0, 200)}`
  } catch (err) {
    detail = `could not reach resend: ${String(err).slice(0, 200)}`
  }
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { error: endError } = await admin.rpc('export_email_end', { p_id: sending.id, p_failed: detail })
  if (endError) console.error('the record of an export email was not finished', sending.id, endError.message)
  if (detail) {
    // Why is on the record; the service's own words can repeat an address, so they stay out of the log.
    console.error('an export was not emailed', sending.id, detail.split(':')[0])
    return json({ error: 'The email service did not take it. Try again, or download the file instead.' }, 502)
  }
  return json({ ok: true, count: sending.to.length })
})
