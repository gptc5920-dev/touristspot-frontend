import { useEffect, useState } from 'react'
import { readApiJson } from '../../api'
import useApiFetch from '../../hooks/useApiFetch'
import { RefreshCw } from '../../fontawesome-icons'
import { WEATHER_MAP_URL } from '../../config/travel'

function weatherDescription(code) {
  if (code === 0) return 'Clear skies'
  if ([1, 2].includes(code)) return 'Partly cloudy'
  if (code === 3) return 'Overcast'
  if ([45, 48].includes(code)) return 'Foggy'
  if ([51, 53, 55, 56, 57].includes(code)) return 'Drizzle'
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'Rain'
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Snow'
  if ([95, 96, 99].includes(code)) return 'Thunderstorms'
  return 'Current conditions'
}

export default function WeatherPanel({ showMap = false }) {
  const apiFetch = useApiFetch()
  const [weather, setWeather] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      setLoading(true)
      setError(false)
      try {
        const response = await apiFetch('/weather/', { signal: controller.signal })
        const body = await readApiJson(response)
        if (!response.ok || !body.current) throw new Error('Weather unavailable')
        if (!controller.signal.aborted) setWeather(body)
      } catch {
        if (!controller.signal.aborted) { setWeather(null); setError(true) }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    load()
    const timer = window.setInterval(load, 600_000)
    return () => { controller.abort(); window.clearInterval(timer) }
  }, [apiFetch, refresh])

  return <section className="weather-panel" aria-label="Weather in Sergio Osmeña Sr.">
    <header className="weather-heading"><div><span className="eyebrow">Local weather</span><h2>Sergio Osmeña Sr.</h2><p>Zamboanga del Norte</p></div><button type="button" className="outline-button" onClick={() => setRefresh((value) => value + 1)} disabled={loading} aria-label="Refresh weather"><RefreshCw size={16} className={loading ? 'spin' : ''} /></button></header>
    {loading && !weather ? <p role="status">Loading current weather...</p> : error ? <p role="status">Weather is temporarily unavailable. Use the refresh button to try again.</p> : weather && <>
      <div className="weather-readings"><div className="weather-temperature"><strong>{Math.round(weather.current.temperature_2m)}°C</strong><span>{weatherDescription(weather.current.weather_code)}</span></div><dl><div><dt>Rain</dt><dd>{weather.current.precipitation} mm</dd></div><div><dt>Wind</dt><dd>{weather.current.wind_speed_10m} km/h</dd></div><div><dt>Humidity</dt><dd>{weather.current.relative_humidity_2m}%</dd></div></dl></div>
      <p className="weather-source">As of {new Date(weather.observed_at).toLocaleString('en-PH', { timeZone: 'Asia/Manila', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} PHT · <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Weather data by Open-Meteo</a></p>
    </>}
    {showMap && <><iframe className="weather-map" title="Rain forecast map for Sergio Osmeña Sr." src={WEATHER_MAP_URL} loading="lazy" allowFullScreen /><p className="weather-source">Rain forecast by Windy · <a href="https://www.windy.com/8.300/123.506?rain,8.300,123.506,10" target="_blank" rel="noreferrer">Open full weather map</a></p></>}
  </section>
}
