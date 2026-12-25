/**
 * How the reader writes a date and a clock: the first language their browser asks for.
 *
 * Not the empty default. Chrome answers that with the language of its own menus, so on a
 * browser set to UK English with American menus "in the reader's own words" came out as
 * "December 27, 2026, 09:30 AM", beside the times that are always the church's 24-hour
 * clock (25 December 2026). `undefined` where there is no browser, which is the default.
 */
export const READER_LOCALE: string | undefined = globalThis.navigator?.language || undefined
