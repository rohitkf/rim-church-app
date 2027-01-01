import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { supabase } from './supabaseClient'
import { serviceDayIso } from './monthGrid'
import { useFinishedServices } from './useFinishedServices'

/**
 * The day a list of services counts as today, which a service that is still on holds open.
 *
 * The Owner, 1 January 2027. The watchnight service, dated 31 December, had gone from every list at midnight, two
 * hours before its end: "it shouldn't be doing that because it's midnight. Because the service itself isn't over".
 * The first answer was a day that turns at four in the morning (serviceDayIso); then, the same night: "make it stay
 * until the service is actually ended".
 *
 * So the day is the service day, and earlier than that while a service dated before it has begun and is not over, by
 * the one rule every page already closes a service by (useFinishedServices): End service was pressed, or its running
 * order has run out and nobody has marked it "Not ended". Four in the morning is what is left for a service with no
 * running order, which has no end to wait for.
 *
 * It only ever makes the day earlier, so a list that keeps "today or later" keeps the service that is on, and still
 * everything dated after it. What the lists then do with a finished service of that day is theirs, as before.
 */

/** How many days back a service may still be on: one that began two evenings ago is not. */
export const STILL_ON_LOOKS_BACK_DAYS = 2

/** The day that many days before one, as YYYY-MM-DD. */
export function daysBefore(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const then = new Date(y, m - 1, d - days)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${then.getFullYear()}-${pad(then.getMonth() + 1)}-${pad(then.getDate())}`
}

/** The earliest day among the services dated before `day` that are still on, or `day` when none is. */
export function serviceDayFrom(day: string, earlier: readonly { id: string; date: string }[], stillOn: (id: string) => boolean): string {
  return earlier.reduce((first, s) => (s.date < first && stillOn(s.id) ? s.date : first), day)
}

const rowsSchema = z.array(z.object({ id: z.string(), date: z.string() }))
const NONE: { id: string; date: string }[] = []

/** `enabled` false asks the database nothing, for a card that is switched off or has nobody signed in: the day is then the plain service day. */
export function useServiceDay(enabled = true): string {
  const day = serviceDayIso()
  const from = daysBefore(day, STILL_ON_LOOKS_BACK_DAYS)
  const earlier = useQuery({
    queryKey: ['services-still-on', from, day],
    queryFn: async () => {
      const { data, error } = await supabase.from('services').select('id, date').gte('date', from).lt('date', day)
      if (error) throw error
      return rowsSchema.parse(data ?? [])
    },
    staleTime: 60_000,
    enabled,
    // A list is never held up, or broken, by this: without an answer the day is the service day.
    retry: false,
  })
  const rows = earlier.data ?? NONE
  const ids = useMemo(() => rows.map((r) => r.id), [rows])
  const { hasStarted, isFinished } = useFinishedServices(ids)
  return useMemo(() => serviceDayFrom(day, rows, (id) => hasStarted(id) && !isFinished(id)), [day, rows, hasStarted, isFinished])
}
