import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchWeather, readWeather, skyOf } from './weather'

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }))
vi.mock('./supabaseClient', () => ({ supabase: { rpc } }))

const answer = {
  current: { time: '2026-12-26T02:30', temperature_2m: -0.4, apparent_temperature: -3.6, weather_code: 71, is_day: 0, wind_speed_10m: 8.2 },
  daily: {
    time: ['2026-12-26', '2026-12-27'],
    weather_code: [71, 3],
    temperature_2m_max: [2.5, 6.1],
    temperature_2m_min: [-1.2, 0.4],
    precipitation_probability_max: [90, null],
  },
}

describe('the weather', () => {
  beforeEach(() => {
    rpc.mockReset()
  })

  it('is said in whole degrees, and never as minus nought', () => {
    const { now, days } = readWeather(answer)
    expect(now).toEqual({ temperature: 0, feelsLike: -4, wind: 8, isDay: false, clock: '02:30', words: 'Snow', sky: 'snow' })
    expect(Object.is(now.temperature, 0)).toBe(true)
    expect(days[1]).toEqual({ date: '2026-12-27', high: 6, low: 0, rain: null, words: 'Cloudy', sky: 'cloud' })
  })

  it('has a word for every code the forecast sends', () => {
    const words = [0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 99].map((c) => skyOf(c).words)
    expect(words).toEqual([
      'Clear', 'Mostly clear', 'Partly cloudy', 'Cloudy', 'Fog', 'Fog', 'Drizzle', 'Drizzle', 'Drizzle', 'Freezing rain', 'Freezing rain',
      'Rain', 'Rain', 'Heavy rain', 'Freezing rain', 'Freezing rain', 'Snow', 'Snow', 'Snow', 'Snow', 'Showers', 'Showers', 'Showers', 'Snow', 'Snow',
      'Thunderstorms', 'Thunderstorms', 'Thunderstorms',
    ])
  })

  /** A phone that answers a request for its position. */
  const phone = (latitude: number, longitude: number) => ({
    getCurrentPosition: vi.fn((ok: PositionCallback) => ok({ coords: { latitude, longitude } } as GeolocationPosition)),
  })
  /** One that does not: 1 is refused, 3 took too long. */
  const lost = (code: number) => ({
    getCurrentPosition: vi.fn((_ok: PositionCallback, no?: PositionErrorCallback | null) => no?.({ code, PERMISSION_DENIED: 1 } as GeolocationPositionError)),
  })
  const asked = (fetcher: { mock: { calls: unknown[][] } }) => String(fetcher.mock.calls[0][0])

  it('is for where the phone is once location is allowed, told only to about ten kilometres', async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify(answer)))
    expect((await fetchWeather(true, fetcher, phone(53.480759, -2.242631)))?.here).toBe(true)
    expect(asked(fetcher)).toContain('latitude=53.5&longitude=-2.2&')
    expect(asked(fetcher)).not.toContain('53.48')
    expect(rpc).not.toHaveBeenCalled()
  })

  it('never reads the phone until location is allowed', async () => {
    const mine = phone(53.48, -2.24)
    rpc.mockResolvedValue({ data: { latitude: 51.5, longitude: -0.1 }, error: null })
    expect((await fetchWeather(false, async () => new Response(JSON.stringify(answer)), mine))?.here).toBe(false)
    expect(mine.getCurrentPosition).not.toHaveBeenCalled()
  })

  it.each([1, 3])('falls back to the church’s town when the phone cannot say (%i)', async (code) => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify(answer)))
    rpc.mockResolvedValue({ data: { latitude: 51.5, longitude: -0.1 }, error: null })
    expect((await fetchWeather(true, fetcher, lost(code)))?.here).toBe(false)
    expect(asked(fetcher)).toContain('latitude=51.5&longitude=-0.1&')
  })

  it('asks for the place the database gives, and for nothing when there is none', async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify(answer)))
    rpc.mockResolvedValueOnce({ data: null, error: null })
    expect(await fetchWeather(false, fetcher)).toBeNull()
    expect(fetcher).not.toHaveBeenCalled()
    rpc.mockResolvedValueOnce({ data: { latitude: 51.5, longitude: -0.1 }, error: null })
    expect((await fetchWeather(false, fetcher))?.now.words).toBe('Snow')
    expect(asked(fetcher)).toContain('latitude=51.5&longitude=-0.1&')
  })

  it('refuses an answer that is not a forecast', async () => {
    rpc.mockResolvedValue({ data: { latitude: 51.5, longitude: -0.1 }, error: null })
    await expect(fetchWeather(false, async () => new Response('{}', { status: 429 }))).rejects.toThrow('429')
    await expect(fetchWeather(false, async () => new Response('{"current":{}}'))).rejects.toThrow()
  })
})
