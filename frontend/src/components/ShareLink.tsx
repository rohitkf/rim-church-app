import { useState } from 'react'
import { shareLink } from '../lib/shareLink'
import { ShareIosIcon } from './icons'
import { ActionButton, inputClasses } from './Surface'

/**
 * Share, on something with a link of its own: the phone's sheet, or a copy of the link, or the link itself to copy by
 * hand (lib/shareLink). A link is not a way in, and the line after a copy says who it opens for.
 */
export function ShareLink({
  name,
  title,
  text,
  url,
  copied,
  linkLabel,
}: {
  /** What a screen reader calls the button: "Share claim 14". */
  name: string
  title: string
  text: string
  url: string
  /** Said once the link is copied. */
  copied: string
  /** What the box with the link is called, when it could not be copied. */
  linkLabel: string
}) {
  const [how, setHow] = useState<'copied' | 'failed' | null>(null)
  const share = async () => {
    const came = await shareLink({ title, text, url })
    setHow(came === 'copied' || came === 'failed' ? came : null)
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <ActionButton size="sm" tone="quiet" glyph={<ShareIosIcon width={15} height={15} aria-hidden="true" />} onClick={() => void share()} aria-label={name}>
          Share
        </ActionButton>
        {how === 'copied' && (
          <p role="status" className="min-w-0 flex-1 basis-52 text-label-md text-on-surface-variant">
            {copied}
          </p>
        )}
      </div>
      {how === 'failed' && (
        <div className="flex flex-col gap-1.5">
          <p role="status" className="text-label-md text-on-surface-variant">
            This browser would not copy it. Here is the link, to copy by hand:
          </p>
          <input readOnly value={url} aria-label={linkLabel} onFocus={(e) => e.currentTarget.select()} className={`${inputClasses} font-mono text-label-md`} />
        </div>
      )}
    </div>
  )
}

/** A link was followed to something that is not here for this person: said, rather than a list with nothing opened. */
export function LinkMissing({ what }: { what: string }) {
  return (
    <p role="status" className="rounded-[var(--radius-chip)] bg-raised px-3 py-2.5 text-body-sm text-on-surface hairline">
      The {what} that link was for isn’t one you can see. It is for other people, or it has been deleted. Ask whoever sent you the link.
    </p>
  )
}
