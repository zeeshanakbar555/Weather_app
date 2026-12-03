import { useEffect, useState } from 'react'
import axios from 'axios'
import WeatherScene from './WeatherScene'
import './App.css'

// Put VITE_OWM_KEY in a .env file; the old key stays as a fallback so nothing breaks.
const KEY = import.meta.env.VITE_OWM_KEY || '2e4e1e0c27fa3bf005a6ecc866a70b85'

const kindOf = (id) =>
  id >= 200 && id < 300 ? 'thunder' : id >= 300 && id < 600 ? 'rain' : id >= 600 && id < 700 ? 'snow'
  : id >= 700 && id < 800 ? 'mist' : id === 800 ? 'clear' : 'clouds'

const clock = (ts, tz) => new Date((ts + tz) * 1000).toISOString().slice(11, 16)

function useCountUp(target) {
  const [val, setVal] = useState(0)
  useEffect(() => {
    if (target == null) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return setVal(target)
    let raf, start
    const from = 0
    const step = (now) => {
      start ??= now
      const k = Math.min((now - start) / 900, 1)
      setVal(Math.round(from + (target - from) * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target])
  return val
}

export default function App() {
  const [data, setData] = useState(null)
  const [city, setCity] = useState('')
  const [state, setState] = useState('loading')

  const load = async (q) => {
    setState('loading')
    try {
      const res = await axios.get('https://api.openweathermap.org/data/2.5/weather', {
        params: { q, appid: KEY, units: 'metric' },
      })
      setData(res.data); setState('ok')
    } catch {
      setState('error')
    }
  }

  useEffect(() => { load('Karachi') }, [])

  const submit = (e) => {
    e.preventDefault()
    if (city.trim()) { load(city.trim()); setCity('') }
  }

  const w = data?.weather?.[0]
  const night = w ? w.icon.endsWith('n') : true
  const kind = w ? kindOf(w.id) : 'clear'
  const temp = useCountUp(data ? Math.round(data.main.temp) : null)

  const rows = data && [
    ['Feels like', `${Math.round(data.main.feels_like)}°`],
    ['Humidity', `${data.main.humidity}%`],
    ['Wind', `${Math.round(data.wind.speed * 3.6)} km/h`],
    ['Pressure', `${data.main.pressure} hPa`],
    ['Visibility', `${(data.visibility / 1000).toFixed(1)} km`],
    ['Sunrise', clock(data.sys.sunrise, data.timezone)],
    ['Sunset', clock(data.sys.sunset, data.timezone)],
  ]

  return (
    <main className={`sky ${kind} ${night ? 'night' : 'day'}`}>
      <WeatherScene kind={kind} night={night} />
      {(kind === 'clear') && <div className="orb" aria-hidden="true" />}
      {kind === 'thunder' && <div className="flash" aria-hidden="true" />}

      <div className="wrap">
        <form className="search" onSubmit={submit}>
          <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Search a city" aria-label="City name" />
          <button type="submit" aria-label="Search">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          </button>
        </form>

        {state === 'error' && <p className="error" role="alert">We couldn't find that city. Check the spelling and try again.</p>}

        {data && (
          <section className={`stage ${state === 'loading' ? 'busy' : ''}`} key={data.id}>
            <div className="hero">
              <h1 className="city">{data.name}<span>{data.sys.country}</span></h1>
              <div className="temp" aria-label={`${Math.round(data.main.temp)} degrees`}>{temp}<sup>°</sup></div>
              <p className="desc">{w.description}</p>
            </div>
            <dl className="rows">
              {rows.map(([k, v], i) => (
                <div key={k} style={{ '--i': i }}><dt>{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
          </section>
        )}
        {!data && state === 'loading' && <p className="loading">Loading weather…</p>}
      </div>
    </main>
  )
}
