import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useLocationPermission } from '../lib/locationPermission'
import { READER_LOCALE } from '../lib/readerLocale'
import { fetchWeather, type Sky } from '../lib/weather'
import { DashboardFold, FoldHandle } from './DashboardFold'
import { CloudIcon, FogIcon, MoonIcon, RainIcon, SnowIcon, StormIcon, SunIcon } from './icons'
import { IconBadge, Tile } from './Surface'

const ICONS = { clear: SunIcon, cloud: CloudIcon, fog: FogIcon, rain: RainIcon, snow: SnowIcon, storm: StormIcon } satisfies Record<Sky, unknown>
const QUARTER = 15 * 60_000

/**
 * The weather where the person is, now and for the week ahead. Nothing else
 * on the Dashboard waits for it: with no answer, no place or no signal the
 * tile is simply not there, and a reading an hour old is no longer "now".
 * With location off it is the church's town (0415), and the foot of the open
 * tile says how to have their own.
 */
export function WeatherCard({ clock }: { clock: number }) {
  const near = useLocationPermission() === 'granted'
  const { data, isPlaceholderData } = useQuery({
    queryKey: ['weather', near],
    queryFn: () => fetchWeather(near),
    // The tile stays while the phone is found.
    placeholderData: keepPreviousData,
    staleTime: QUARTER,
    refetchInterval: QUARTER,
  })
  if (!data || clock - data.at > 4 * QUARTER) return null
  const { now, days } = data
  const icon = now.sky === 'clear' && !now.isDay ? MoonIcon : ICONS[now.sky]
  const rain = days[0]?.rain

  return (
    <DashboardFold title="Weather" summary={`${now.temperature}° ${now.words}`} icon={icon}>
      <Tile as="section" aria-label="Weather">
        <div className="flex items-start gap-3">
          <FoldHandle>
            <IconBadge icon={icon} tone="blue" />
          </FoldHandle>
          <div className="min-w-0">
            <h2 className="text-headline-sm text-on-surface">
              {now.temperature}° {now.words}
            </h2>
            <p className="mt-0.5 text-body-sm text-on-surface-variant">
              At {now.clock}. Feels like {now.feelsLike}°, wind {now.wind} mph
              {typeof rain === 'number' && `, ${rain}% chance of ${days[0].sky === 'snow' ? 'snow' : 'rain'} today`}.
            </p>
          </div>
        </div>
        <ul aria-label="The week ahead" className="mt-4 flex flex-col">
          {days.map((day, i) => {
            const DayIcon = ICONS[day.sky]
            return (
              <li key={day.date} className="flex items-center gap-3 border-t border-border-subtle py-2.5 text-body-sm text-on-surface">
                <span className="w-12 shrink-0 font-medium">
                  {i === 0 ? 'Today' : new Date(`${day.date}T12:00:00`).toLocaleDateString(READER_LOCALE, { weekday: 'short' })}
                </span>
                <DayIcon aria-hidden="true" width={18} height={18} className="shrink-0 text-accent-blue-soft" />
                <span className="min-w-0 flex-1">
                  {day.words}
                  {day.rain !== null && day.rain >= 20 && <span className="text-on-surface-variant"> · {day.rain}% {day.sky === 'snow' ? 'snow' : 'rain'}</span>}
                </span>
                <span className="shrink-0 tabular-nums">
                  <span className="sr-only">High </span>
                  {day.high}°<span className="sr-only">, low</span> <span className="text-on-surface-variant">{day.low}°</span>
                </span>
              </li>
            )
          })}
        </ul>
        {!data.here && !isPlaceholderData && (
          <p className="mt-2 text-body-sm text-on-surface-variant">
            {near ? (
              'Your phone couldn’t say where you are, so this may be for another town.'
            ) : (
              <>
                Not where you are?{' '}
                <Link to="/location" className="text-accent-blue-soft">
                  Allow location
                </Link>
              </>
            )}
          </p>
        )}
        <p className="mt-2 text-label-sm text-on-surface-faint">
          Weather data by{' '}
          <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="text-accent-blue-soft">
            Open-Meteo.com
          </a>
        </p>
      </Tile>
    </DashboardFold>
  )
}
