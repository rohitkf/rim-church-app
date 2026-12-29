import { afterEach, beforeEach, expect, it } from 'vitest'
import { askWhereFilesGo, base64Of, doneWithFile, givenFile } from './giveFile'
import { writeWorkbook } from './writeWorkbook'

const [{ isOneOfOurs }] = Object.values(import.meta.glob('../../../supabase/functions/export-email/file.ts', { eager: true })) as { isOneOfOurs: (name: string, base64: string) => boolean }[]

beforeEach(() => askWhereFilesGo(true))
afterEach(() => {
  askWhereFilesGo(false)
  doneWithFile()
})

it('writes a real workbook, given to whoever asked, and one that can be emailed', async () => {
  await writeWorkbook([{ name: 'Orders', columns: [{ label: 'Code', width: 14 }, { label: 'Total', width: 8 }], rows: [['ABC', 12.5], [null, 0]] }], 'registrations-e.xlsx')
  const file = givenFile()!
  expect(file.name).toBe('registrations-e.xlsx')
  expect(file.type).toContain('spreadsheetml')
  expect(isOneOfOurs(file.name, base64Of(file.bytes))).toBe(true)
})
