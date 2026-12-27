import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { allowDocumentation, documentationPage } from '../lib/documentation'
import { useErrorText } from '../lib/useErrorText'
import { ActionButton, SectionTile } from './Surface'

/**
 * Settings › Documentation: the way in to everything written down about the
 * app. The Owner's alone, and the server refuses anybody else.
 *
 * A page of it opened from a bookmark, or after the sign-in it was opened
 * with has run out, comes here with `to`, and is sent straight back. Not
 * when it was `refused`, or the two would pass each other for ever.
 */
export function DocumentationCard() {
  const { isSuperAdmin } = useAuth()
  const [params] = useSearchParams()
  const errorText = useErrorText()
  const refused = params.has('refused')
  const page = documentationPage(params.get('to'))
  const goOn = isSuperAdmin && params.has('to') && !refused
  const [error, setError] = useState<unknown>(null)
  const [opening, setOpening] = useState(goOn)

  const open = useCallback(
    () =>
      allowDocumentation().then(
        () => window.location.assign(page),
        (e: unknown) => {
          setError(e)
          setOpening(false)
        },
      ),
    [page],
  )

  useEffect(() => {
    if (goOn) void open()
  }, [goOn, open])

  if (!isSuperAdmin) return null
  return (
    <SectionTile
      title="Documentation"
      hint="Everything about this app, written down: every page and each thing on it, who can see and do what, every email and notification, what is kept and what clears itself, what is growing, and every table in the database. It has a search. Only you can open it."
    >
      <div className="flex flex-col gap-3">
        {error || refused ? (
          <p role="alert" className="text-body-sm text-accent-red-soft">
            {error ? errorText(error, 'The documentation could not be opened.') : 'The documentation did not open. Try again, or sign out and in first.'}
          </p>
        ) : null}
        <ActionButton
          size="sm"
          className="self-start"
          disabled={opening}
          onClick={() => {
            setError(null)
            setOpening(true)
            void open()
          }}
        >
          {opening ? 'Opening…' : 'Open the documentation'}
        </ActionButton>
      </div>
    </SectionTile>
  )
}
