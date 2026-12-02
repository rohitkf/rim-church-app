const digits = (text: string) => text.replace(/\D/g, '')

/**
 * A sort code as it is typed or pasted: its digits, six at most, with the
 * dashes put in — "123456", "12 34 56" and "Sort code: 12.34.56" all
 * become 12-34-56. No dash trails a half-typed one, so deleting never
 * sticks on it.
 */
export function typingSortCode(text: string): string {
  const d = digits(text).slice(0, 6)
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4, 6)].filter(Boolean).join('-')
}

/**
 * The field's next value, from what it held and what the browser now says.
 * A backspace over a dash takes the digit before it — otherwise the dash
 * would be put straight back and the key would seem to do nothing.
 */
export function nextSortCode(prev: string, raw: string): string {
  const next = typingSortCode(raw)
  if (raw.length >= prev.length || next !== prev) return next
  let at = 0
  while (at < raw.length && raw[at] === prev[at]) at += 1
  const before = digits(prev.slice(0, at)).length
  const all = digits(prev)
  return typingSortCode(all.slice(0, Math.max(0, before - 1)) + all.slice(before))
}
