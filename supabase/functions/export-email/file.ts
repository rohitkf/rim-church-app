/** How many bytes some base64 stands for. */
export function sizeOf(base64: string): number {
  const pad = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0
  return Math.max(0, Math.floor((base64.length * 3) / 4) - pad)
}

/** Whether some text is base64 all through. One look at each character and never back, whatever the size. */
function isBase64(text: string): boolean {
  const pad = text.endsWith('==') ? 2 : text.endsWith('=') ? 1 : 0
  return text.length > pad && text.length % 4 === 0 && !/[^A-Za-z0-9+/]/.test(pad ? text.slice(0, -pad) : text)
}

/**
 * Whether a file is a kind the app makes: its name, its ending, and the first
 * bytes that ending has. The name goes in the email's subject, so it is only
 * what the app's own names are made of: letters, numbers, hyphens. No space and
 * no dot, so it can hold neither a message nor a web address. Only the start of
 * the file is decoded, so a large one costs no more to look at.
 */
export function isOneOfOurs(name: string, base64: string): boolean {
  const ending = /^[\p{L}\p{M}\p{N}_–-]{1,155}\.(xlsx|csv|pdf|jpg)$/u.exec(name)?.[1]
  if (!ending || !isBase64(base64)) return false
  const start = atob(base64.slice(0, 4096))
  if (ending === 'xlsx') return start.startsWith('PK\x03\x04')
  if (ending === 'pdf') return start.startsWith('%PDF-')
  if (ending === 'jpg') return start.startsWith('\xff\xd8\xff')
  // A CSV is only text: no byte a program or a picture would have, and no page dressed as one. A byte order mark may come first.
  const text = start.replace(/^\xef\xbb\xbf/, '')
  // deno-lint-ignore no-control-regex
  return !/[\x00-\x08\x0e-\x1f]/.test(text) && !/^\s*<|^PK|^%PDF|^MZ/.test(text)
}

/** A person's name as an email's subject can carry it: one line, and not a paragraph. */
export const oneLine = (text: string): string => text.replace(/[\p{Cc}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069]+/gu, ' ').replace(/ +/g, ' ').trim().slice(0, 100)
