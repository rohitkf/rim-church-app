import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const saved = vi.hoisted(() => [] as { name: string; type: string; bytes: number }[])
vi.mock('./downloadFile', () => ({ downloadFile: (bytes: Uint8Array, name: string, type: string) => saved.push({ name, type, bytes: bytes.length }) }))

import { EMAIL_LIMIT_BYTES, addressesIn, askWhereFilesGo, base64Of, doneWithFile, giveFile, givenFile, onGivenFile, sizeWords } from './giveFile'

const bytes = new Uint8Array([1, 2, 3])

beforeEach(() => {
  saved.length = 0
})
afterEach(() => {
  askWhereFilesGo(false)
  doneWithFile()
})

describe('a file the app has made', () => {
  it('downloads at once for somebody who may not email one', () => {
    giveFile(bytes, 'givers.csv', 'text/csv')
    expect(saved).toEqual([{ name: 'givers.csv', type: 'text/csv', bytes: 3 }])
    expect(givenFile()).toBeNull()
  })

  it('waits to be asked about for somebody who may', () => {
    const heard = vi.fn()
    const stop = onGivenFile(heard)
    askWhereFilesGo(true)
    giveFile(bytes, 'givers.csv', 'text/csv')
    expect(saved).toEqual([])
    expect(givenFile()).toEqual({ bytes, name: 'givers.csv', type: 'text/csv' })
    doneWithFile()
    expect(givenFile()).toBeNull()
    expect(heard).toHaveBeenCalledTimes(2)
    stop()
    doneWithFile()
    expect(heard).toHaveBeenCalledTimes(2)
  })
})

describe('what is said and sent of it', () => {
  it('says a size in words', () => {
    expect(sizeWords(0)).toBe('1 KB')
    expect(sizeWords(84 * 1024)).toBe('84 KB')
    expect(sizeWords(2.4 * 1024 * 1024)).toBe('2.4 MB')
    expect(sizeWords(EMAIL_LIMIT_BYTES)).toBe('10.0 MB')
  })

  it('finds the addresses in what was typed or pasted, once each', () => {
    expect(addressesIn('')).toEqual([])
    expect(addressesIn(' , ; ')).toEqual([])
    expect(addressesIn('Ama@Example.org; <ben@example.org>,\n ama@example.org  cy@example.org')).toEqual(['ama@example.org', 'ben@example.org', 'cy@example.org'])
  })

  it('makes base64 of a file bigger than one piece, byte for byte', () => {
    for (const size of [0, 1, 0x8000, 0x8001, 200_001]) {
      const big = Uint8Array.from({ length: size }, (_, i) => (i * 31) % 256)
      const back = Uint8Array.from(atob(base64Of(big)), (c) => c.charCodeAt(0))
      expect(back.length).toBe(size)
      expect(back.every((b, i) => b === big[i])).toBe(true)
    }
  })
})

/*
 * "every export in the app": a new one that calls downloadFile itself would
 * never offer the email, and nothing would say so. What may: a person's own
 * papers, one claim's PDF, and labels to print.
 */
it('is how every export leaves the app', () => {
  const sources = import.meta.glob(['../**/*.{ts,tsx}', '!../**/*.test.{ts,tsx}'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>
  const straight = Object.entries(sources)
    .filter(([path, source]) => /from '[./]+(lib\/)?downloadFile'/.test(source) && !path.endsWith('downloadFile.ts'))
    .map(([path]) => path.split('/').pop())
    .sort()
  expect(straight).toEqual(['ClaimPdfPreview.tsx', 'ExpenseClaimsPage.tsx', 'FileOffer.tsx', 'GivingSheets.tsx', 'LabelSheetDialog.tsx', 'MyGiving.tsx', 'giveFile.ts', 'myData.ts'])
})
