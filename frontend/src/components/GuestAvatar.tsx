import { pastorInitials } from '../lib/guestPastors'

/** A guest pastor's photo in a circle, or two letters of their name where there is none. */
export function GuestAvatar({ url, name, size = 48 }: { url: string | null | undefined; name: string; size?: number }) {
  const box = { width: size, height: size }
  if (url) return <img src={url} alt="" style={box} className="shrink-0 rounded-full object-cover hairline" />
  return (
    <span aria-hidden="true" style={{ ...box, fontSize: Math.round(size * 0.36) }} className="flex shrink-0 items-center justify-center rounded-full bg-raised-strong font-semibold text-on-surface-variant">
      {pastorInitials(name)}
    </span>
  )
}
