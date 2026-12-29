import { downloadFile } from './downloadFile'

/*
 * A file the app has just made, on its way to whoever asked for it.
 *
 * Every export ends here. Somebody who may email one (`app.email_exports`,
 * 0458) is asked what to do with it, by the one <FileOffer /> in the shell;
 * for anybody else it downloads, as it always did. A store rather than a
 * context, like the toasts: exports are made in plain functions.
 */

export interface GivenFile {
  bytes: Uint8Array
  name: string
  type: string
}

/** The most an emailed file may weigh: many mailboxes turn away more once it is packed for sending. The database holds it too. */
export const EMAIL_LIMIT_BYTES = 10 * 1024 * 1024
/** The most addresses at once (export_email_begin). */
export const EMAIL_LIMIT_TO = 10

let file: GivenFile | null = null
let asks = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export const givenFile = (): GivenFile | null => file
export function onGivenFile(listener: () => void): () => void {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
/** Whether whoever is looking may email a file, said by the shell. */
export function askWhereFilesGo(yes: boolean): void {
  asks = yes
}

export function giveFile(bytes: Uint8Array, name: string, type: string): void {
  if (!asks) return downloadFile(bytes, name, type)
  file = { bytes, name, type }
  emit()
}
export function doneWithFile(): void {
  file = null
  emit()
}

/** "84 KB", "2.4 MB". */
export function sizeWords(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/** The addresses in what was typed or pasted: apart by commas, semicolons, spaces or lines, once each. */
export function addressesIn(text: string): string[] {
  return [...new Set(text.split(/[\s,;]+/).map((a) => a.replace(/^<|>$/g, '').toLowerCase()).filter(Boolean))]
}

/** Bytes as base64, a piece at a time so a large file does not overflow the call stack. */
export function base64Of(bytes: Uint8Array): string {
  let text = ''
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(text)
}
