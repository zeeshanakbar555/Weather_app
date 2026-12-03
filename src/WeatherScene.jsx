import { useEffect, useRef } from 'react'

// Canvas layer: rain, snow, stars and drifting clouds depending on the weather.
export default function WeatherScene({ kind, night }) {
  const ref = useRef(null)

  useEffect(() => {
    const c = ref.current, ctx = c.getContext('2d')
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const rnd = (a, b) => a + Math.random() * (b - a)
    let w, h, raf, t = 0, items = []

    const build = () => {
      const k = w > 700 ? 1 : 0.5
      const count = { rain: 200, thunder: 280, snow: 110, clouds: 7, mist: 6, clear: 0 }[kind] * k
      items = Array.from({ length: count }, () => ({
        x: rnd(0, w), y: rnd(0, h), v: rnd(0.6, 1.4), s: rnd(0.5, 1), p: rnd(0, 6.28),
      }))
      const stars = night && (kind === 'clear' || kind === 'clouds') ? Math.round(120 * k) : 0
      items.stars = Array.from({ length: stars }, () => ({ x: rnd(0, w), y: rnd(0, h * 0.7), s: rnd(0.4, 1.6), p: rnd(0, 6.28) }))
    }

    const resize = () => {
      const d = Math.min(devicePixelRatio || 1, 2)
      w = c.clientWidth; h = c.clientHeight
      c.width = w * d; c.height = h * d
      ctx.setTransform(d, 0, 0, d, 0, 0)
      build()
    }

    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      t += 0.016
      items.stars.forEach((s) => {
        ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.65 * Math.abs(Math.sin(t * s.s + s.p))})`
        ctx.beginPath(); ctx.arc(s.x, s.y, s.s, 0, 6.28); ctx.fill()
      })
      items.forEach((p) => {
        if (kind === 'rain' || kind === 'thunder') {
          ctx.strokeStyle = `rgba(200,220,255,${0.25 + 0.3 * p.s})`
          ctx.lineWidth = p.s
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 3 * p.s, p.y + 16 * p.v); ctx.stroke()
          p.y += 14 * p.v; p.x -= 1.5 * p.v
          if (p.y > h) { p.y = -20; p.x = rnd(0, w + 40) }
        } else if (kind === 'snow') {
          ctx.fillStyle = `rgba(255,255,255,${0.5 + 0.4 * p.s})`
          ctx.beginPath(); ctx.arc(p.x + Math.sin(t + p.p) * 14, p.y, 1.5 + 2.2 * p.s, 0, 6.28); ctx.fill()
          p.y += 0.9 * p.v
          if (p.y > h) { p.y = -10; p.x = rnd(0, w) }
        } else {
          const r = (kind === 'mist' ? 260 : 190) * (0.7 + p.s)
          const g = ctx.createRadialGradient(p.x, p.y * 0.5 + 60, 0, p.x, p.y * 0.5 + 60, r)
          const a = kind === 'mist' ? 0.16 : night ? 0.1 : 0.26
          g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)')
          ctx.fillStyle = g; ctx.fillRect(p.x - r, p.y * 0.5 + 60 - r, r * 2, r * 2)
          p.x += 0.25 * p.v
          if (p.x - r > w) p.x = -r
        }
      })
      if (!still) raf = requestAnimationFrame(draw)
    }

    resize(); draw()
    addEventListener('resize', resize)
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', resize) }
  }, [kind, night])

  return <canvas ref={ref} className="scene" aria-hidden="true" />
}
