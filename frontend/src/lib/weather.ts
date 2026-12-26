import { z } from 'zod'
import { supabase } from './supabaseClient'

/*
 * The weather at church, for the Dashboard (0415): Open-Meteo, which is free
 * for a church, needs no key and answers the browser itself. It is told the
 * church's place to about ten kilometres, never where the person is. Its data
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

export function readWeather(answer: unknown): Weather {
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

/** Null until the church's spot is set (Settings › Clock in). */
export async function fetchWeather(fetcher: typeof fetch = (...args) => fetch(...args)): Promise<Weather | null> {
  const { data, error } = await supabase.rpc('church_weather_spot')
  if (error) throw error
  const place = placeSchema.parse(data)
  if (!place) return null
  const res = await fetcher(
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
      '&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
      '&wind_speed_unit=mph&timezone=auto&forecast_days=7',
  )
  if (!res.ok) throw new Error(`The weather service answered ${res.status}.`)
  return readWeather(await res.json())
}
