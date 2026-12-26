import { useEffect, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabaseClient'
import { BRANDING_BUCKET } from '../lib/appLogo'
import { CHURCH_NAME } from '../lib/churchName'

/**
 * The frame round a page anybody opens from a link, signed in or not
 * (0244): the church's mark and name at the top, the page, and nothing of
 * the app's own menus — somebody registering for a conference is not a
 * member looking for the rota.
 *
 * The logo's path comes with the page's own data where the page has it
 * (the event pages' public functions carry it), and otherwise the frame
 * asks for it itself (`church_logo_path()`, 0398): the guest pastor's
 * form, the open registration page, a guest's claim and every "this link
 * is not right" page were handed nothing and showed the name alone, until
 * the Owner opened one (11 December 2026: "I want the logo in there as
 * well"). So no page has to remember to pass it. Signed here for an hour:
 * the bucket is private, and since 0244 anybody may read it.
 */
export function PublicShell({ title, logoPath, children }: { title: string; logoPath: string | null; children: ReactNode }) {
  useEffect(() => {
    const before = document.title
    document.title = `${title} · ${CHURCH_NAME}`
    return () => {
      document.title = before
    }
  }, [title])

  // The church's own, where the page did not bring it. A logo that cannot be had is not worth an
  // error on somebody's registration: the name stands alone, as it did.
  const own = useQuery({
    queryKey: ['public-logo-path'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('church_logo_path')
      return !error && typeof data === 'string' && data ? data : null
    },
    enabled: !logoPath,
    staleTime: 30 * 60_000,
  })
  const path = logoPath ?? own.data ?? null
  const logo = useQuery({
    queryKey: ['public-logo', path],
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(BRANDING_BUCKET).createSignedUrl(path!, 3600)
      if (error) return null
      return data.signedUrl
    },
    enabled: !!path,
    staleTime: 30 * 60_000,
  })

  return (
    <div className="ground flex min-h-[100svh] flex-col bg-background text-on-background">
      <header className="flex items-center gap-3 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] sm:px-6">
        {logo.data && <img src={logo.data} alt="" aria-hidden="true" className="h-9 w-auto max-w-[9rem] object-contain" />}
        <span className="text-label-md font-medium text-on-surface-variant">{CHURCH_NAME}</span>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-2 sm:px-6">{children}</main>
      <footer className="px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-center font-mono text-label-sm text-on-surface-faint">
        {CHURCH_NAME}
      </footer>
    </div>
  )
}

/** A page that has nothing to show: the link is wrong, or the event has gone. */
export function PublicNothing({ title, body, above }: { title: string; body: string; /** Something for the page's own people, over the message: the team's way back. */ above?: ReactNode }) {
  return (
    <PublicShell title={title} logoPath={null}>
      {above}
      <div className="mt-10 rounded-[var(--radius-card)] bg-surface-lowest p-6 text-center hairline">
        <h1 className="text-headline-md text-on-surface">{title}</h1>
        <p className="mt-2 text-body-md text-on-surface-variant">{body}</p>
      </div>
    </PublicShell>
  )
}
