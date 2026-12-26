import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Weather } from '../lib/weather'
import { forgetLocationPermission, reportLocation } from '../lib/locationPermission'
import { FoldGrid } from './DashboardFold'
import { WeatherCard } from './WeatherCard'

const { fetchWeather } = vi.hoisted(() => ({ fetchWeather: vi.fn() }))
vi.mock('../lib/weather', () => ({ fetchWeather }))

const snowing: Weather = {
  at: Date.now(),
  here: true,
  now: { temperature: 1, feelsLike: -3, wind: 9, words: 'Snow', sky: 'snow', isDay: true, clock: '09:30' },
  days: [
    { date: '2026-12-26', words: 'Snow', sky: 'snow', high: 2, low: -1, rain: 80 },
    { date: '2026-12-27', words: 'Cloudy', sky: 'cloud', high: 6, low: 0, rain: 5 },
  ],
}

function show(clock = Date.now()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <FoldGrid>
          <WeatherCard clock={clock} />
        </FoldGrid>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return client
}

describe('the weather on the Dashboard', () => {
  beforeEach(() => {
    fetchWeather.mockReset()
    forgetLocationPermission()
  })

  it('is a tile, and the week ahead when tapped', async () => {
    fetchWeather.mockResolvedValue(snowing)
    show()
    await userEvent.click(await screen.findByRole('button', { name: /Weather.*1° Snow/ }))
    expect(screen.getByText(/Feels like -3°, wind 9 mph, 80% chance of snow today/)).toBeInTheDocument()
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['TodaySnow · 80% snowHigh 2°, low -1°', 'SunCloudyHigh 6°, low 0°'])
    expect(screen.getByRole('link', { name: 'Open-Meteo.com' })).toBeInTheDocument()
    expect(screen.queryByText(/church/i)).toBeNull()
    expect(screen.queryByRole('link', { name: 'Allow location' })).toBeNull()
  })

  it('offers their own when it is not for where they are, and turns to it once location is allowed', async () => {
    let found: (w: Weather) => void = () => undefined
    fetchWeather.mockImplementation((near: boolean) => (near ? new Promise((resolve) => (found = resolve)) : Promise.resolve({ ...snowing, here: false })))
    show()
    await userEvent.click(await screen.findByRole('button', { name: /Weather.*1° Snow/ }))
    expect(screen.getByRole('link', { name: 'Allow location' })).toHaveAttribute('href', '/location')
    act(() => reportLocation('granted'))
    expect(screen.getByRole('heading', { name: '1° Snow' })).toBeInTheDocument()
    await act(async () => found({ ...snowing, now: { ...snowing.now, temperature: 9, words: 'Drizzle', sky: 'rain' } }))
    expect(await screen.findByRole('heading', { name: '9° Drizzle' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Allow location' })).toBeNull()
  })

  it('says so when location is allowed and the phone still could not find itself', async () => {
    reportLocation('granted')
    fetchWeather.mockResolvedValue({ ...snowing, here: false })
    show()
    await userEvent.click(await screen.findByRole('button', { name: /Weather.*1° Snow/ }))
    expect(screen.getByText(/may be for another town/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Allow location' })).toBeNull()
  })

  it.each([
    ['no place is set', () => fetchWeather.mockResolvedValue(null), 0],
    ['the service does not answer', () => fetchWeather.mockRejectedValue(new Error('no')), 0],
    ['the reading is over an hour old', () => fetchWeather.mockResolvedValue(snowing), 61 * 60_000],
  ])('is not there when %s', async (_why, answers, later) => {
    answers()
    const client = show(Date.now() + later)
    await waitFor(() => expect(client.getQueryState(['weather', false])?.status).not.toBe('pending'))
    expect(screen.queryByRole('button')).toBeNull()
  })
})
