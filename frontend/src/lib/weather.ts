import { z } from 'zod'
import { reportLocation } from './locationPermission'
import { supabase } from './supabaseClient'

/*
 * The weather where the person is, for the Dashboard: Open-Meteo, which is
 * free for a church, needs no key and answers the browser itself. It is told
 * the place to about ten kilometres, a town and not an address, and nothing
 * about who asks. With location off it is the church's town (0415). Its data
 * is CC BY 4.0, so the card names it.
 */
const placeSchema = z.object({ latitude: z.number(), longitude: z.number() }).nullable()

const answerSchema = z.object({
  current: z.object({
    time: z.string(),
    temperature_2m: z.number(),
    apparent_temperature: z.number(),
    weather_code: z.number(),
    is_day: z.number(),
    wind_speed_10m: z.number(),
  }),
  daily: z.object({
    time: z.array(z.string()),
    weather_code: z.array(z.number()),
    temperature_2m_max: z.array(z.number()),
    temperature_2m_min: z.array(z.number()),
    precipitation_probability_max: z.array(z.number().nullable()),
  }),
})

export type Sky = 'clear' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm'

export interface Weather {
  /** When it was read, by this phone's clock. */
  at: number
  /** For where the phone is; otherwise for the church's town. */
  here: boolean
  now: { temperature: number; feelsLike: number; wind: number; words: string; sky: Sky; isDay: boolean; clock: string }
  days: { date: string; words: string; sky: Sky; high: number; low: number; rain: number | null }[]
}

/** A WMO weather code, as the forecast sends it, in words and as one of six pictures. */
export function skyOf(code: number): { words: string; sky: Sky } {
  if (code === 0) return { words: 'Clear', sky: 'clear' }
  if (code === 1) return { words: 'Mostly clear', sky: 'clear' }
  if (code === 2) return { words: 'Partly cloudy', sky: 'cloud' }
  if (code === 45 || code === 48) return { words: 'Fog', sky: 'fog' }
  if (code >= 51 && code <= 55) return { words: 'Drizzle', sky: 'rain' }
  if (code === 56 || code === 57 || code === 66 || code === 67) return { words: 'Freezing rain', sky: 'rain' }
  if (code >= 61 && code <= 65) return { words: code === 65 ? 'Heavy rain' : 'Rain', sky: 'rain' }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { words: 'Snow', sky: 'snow' }
  if (code >= 80 && code <= 82) return { words: 'Showers', sky: 'rain' }
  if (code >= 95) return { words: 'Thunderstorms', sky: 'storm' }
  return { words: 'Cloudy', sky: 'cloud' }
}

/** Math.round(-0.4) is -0, which would be said as "-0°". */
const whole = (n: number) => Math.round(n) + 0

export function readWeather(answer: unknown): Omit<Weather, 'at' | 'here'> {
  const { current, daily } = answerSchema.parse(answer)
  return {
    now: {
      temperature: whole(current.temperature_2m),
      feelsLike: whole(current.apparent_temperature),
      wind: whole(current.wind_speed_10m),
      isDay: current.is_day === 1,
      clock: current.time.slice(11, 16),
      ...skyOf(current.weather_code),
    },
    days: daily.time.map((date, i) => ({
      date,
      high: whole(daily.temperature_2m_max[i]),
      low: whole(daily.temperature_2m_min[i]),
      rain: daily.precipitation_probability_max[i],
      ...skyOf(daily.weather_code[i]),
    })),
  }
}

type Place = z.infer<typeof placeSchema>

/** One decimal place, as the database rounds the church's (0415). */
const toTheTown = (degrees: number) => Math.round(degrees * 10) / 10 + 0

/** Where the phone is, to the town; null when it cannot say. */
function townOfThisPhone(geolocation: Pick<Geolocation, 'getCurrentPosition'> | undefined): Promise<Place> {
  if (!geolocation) return Promise.resolve(null)
  return new Promise((resolve) => {
    geolocation.getCurrentPosition(
      ({ coords }) => {
        reportLocation('granted')
        resolve({ latitude: toTheTown(coords.latitude), longitude: toTheTown(coords.longitude) })
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) reportLocation('denied')
        resolve(null)
      },
      // A town is near enough, so an old and rough reading will do.
      { enableHighAccuracy: false, maximumAge: 30 * 60_000, timeout: 10_000 },
    )
  })
}

async function townOfTheChurch(): Promise<Place> {
  const { data, error } = await supabase.rpc('church_weather_spot')
  if (error) throw error
  return placeSchema.parse(data)
}

/**
 * `near` is whether the phone may be read: only once location is allowed, so
 * the weather never raises the phone's question itself. Null with location
 * off and the church's spot not set (Settings › Clock in).
 */
export async function fetchWeather(
  near: boolean,
  fetcher: typeof fetch = (...args) => fetch(...args),
  geolocation: Pick<Geolocation, 'getCurrentPosition'> | undefined = typeof navigator !== 'undefined' ? navigator.geolocation : undefined,
): Promise<Weather | null> {
  const mine = near ? await townOfThisPhone(geolocation) : null
  const place = mine ?? (await townOfTheChurch())
  if (!place) return null
  const res = await fetcher(
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
      '&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
      '&wind_speed_unit=mph&timezone=auto&forecast_days=7',
  )
  if (!res.ok) throw new Error(`The weather service answered ${res.status}.`)
  return { ...readWeather(await res.json()), at: Date.now(), here: mine !== null }
}
