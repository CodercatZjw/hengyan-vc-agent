import React, { useRef, useEffect } from 'react'
export { axes as labels } from './thesis'
import { axes as labels } from './thesis'
export const weights = [20, 15, 25, 15, 10, 15]
export const scoreOf = (a) => Math.round(a.reduce((s, v, i) => s + weights[i] * v, 0) / 100)
export { decision } from './thesis'
export function Radar({ scores, onClick }) {
  const pos = (i, r) => [205 + Math.sin((Math.PI * i) / 3) * r, 120 - Math.cos((Math.PI * i) / 3) * r]
  const points = (r) => scores.map((v, i) => pos(i, (r ?? v) * 0.89).join(',')).join(' ')
  return (
    <button className="radar" onClick={onClick} aria-label="查看六维评分明细">
      <svg
        viewBox="0 0 410 240"
        role="img"
        aria-label={labels.map((l, i) => l + scores[i] + '分').join('，')}
      >
        <defs>
          <linearGradient id="area" x1=".2" y1="0" x2=".6" y2="1">
            <stop stopColor="#06c4a2" stopOpacity=".35" />
            <stop offset="1" stopColor="#00a795" stopOpacity=".14" />
          </linearGradient>
        </defs>
        {[100, 80, 60, 40, 20].map((r) => (
          <polygon
            key={r}
            points={points(r)}
            stroke="#dbe6e7"
            strokeWidth="1"
            fill={r % 40 ? '#f5fafa' : 'white'}
          />
        ))}
        {labels.map((l, i) => (
          <line
            key={l}
            x1={205}
            y1={120}
            x2={pos(i, 100 * 0.89)[0]}
            y2={pos(i, 100 * 0.89)[1]}
            stroke="#d9e5e6"
            strokeDasharray="3 3"
          />
        ))}
        <polygon
          points={points()}
          stroke="#08a48b"
          strokeWidth="2.25"
          fill="url(#area)"
          strokeLinejoin="round"
        />
        {labels.map((l, i) => {
          let [x, y] = pos(i, scores[i] * 0.89),
            [a, b] = pos(i, 106)
          return (
            <g key={l}>
              <circle cx={x} cy={y} r="4.3" fill="#00a489" stroke="white" strokeWidth="1.6" />
              <text
                x={a}
                y={b + 5}
                fill="#4c5c66"
                textAnchor={i % 3 === 0 ? 'middle' : i < 3 ? 'start' : 'end'}
                fontSize="14"
              >
                {l}
                <tspan fill="#102f35" fontWeight="650" dx="6" fontSize="15">
                  {scores[i]}
                </tspan>
              </text>
            </g>
          )
        })}
      </svg>
    </button>
  )
}
// A projected height field. Its shape is decorative and never encodes project data.
export function Terrain() {
  const ref = useRef()
  useEffect(() => {
    const c = ref.current,
      g = c.getContext('2d'),
      w = 860,
      h = 320
    g.scale(2, 2)
    let seed = 41
    const rnd = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
    const hill = (x, x0, b) => Math.exp(-(((x - x0) / b) ** 2))
    function glow(x, y, r, a, col = '19,213,162') {
      let k = g.createRadialGradient(x, y, 0, x, y, r)
      k.addColorStop(0, 'rgba(' + col + ',' + a + ')')
      k.addColorStop(1, 'rgba(' + col + ',0)')
      g.fillStyle = k
      g.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    glow(715, 196, 250, 0.16)
    glow(482, 275, 205, 0.12)
    for (let i = 0; i < 840; i++) {
      let x = rnd() * w,
        y = rnd() * h
      g.fillStyle = 'rgba(139,255,218,' + (0.1 + rnd() * 0.5) + ')'
      g.beginPath()
      g.arc(x, y, 0.12 + rnd() ** 4 * 0.93, 0, 7)
      g.fill()
    }
    for (let x = 310; x < w; x += 49)
      for (let y = 23; y < h; y += 49) {
        g.fillStyle = 'rgba(162,255,231,.16)'
        g.fillRect(x - 2, y, 4, 0.6)
        g.fillRect(x, y - 2, 0.6, 4)
      }
    const fn = (x, t) => {
      let u = x + 95 * t
      return (
        227 +
        t * 135 -
        (146 - 48 * t) * hill(u, 725 + 70 * t, 106) -
        56 * hill(u, 474 + 119 * t, 90) -
        31 * hill(u, 891, 94) +
        12 * Math.sin(x * 0.024 + t * 7) +
        5 * Math.cos(x * 0.048 - t * 4) +
        6 * Math.sin(x * 0.008 + t * 12) -
        65 * hill(x, 866, 155) * t
      )
    }
    // multiple traced ridges give the landscape a silk-like depth
    for (let j = 0; j <= 110; j++) {
      let t = j / 110
      g.beginPath()
      for (let x = 0; x <= w; x += 2) {
        let y = fn(x, t)
        g.lineTo(x, y)
      }
      g.lineTo(w, 355)
      g.lineTo(0, 355)
      g.closePath()
      g.fillStyle = 'rgba(0,39,42,.043)'
      g.fill()
      g.lineWidth = 0.6
      g.strokeStyle = 'rgba(42,244,187,' + (0.13 + 0.15 * Math.cos(t * 12)) + ')'
      g.stroke()
      for (let i = 0; i <= 245; i++) {
        let x = i * 3.9 + 70 * t - 20,
          y = fn(x, t)
        let v = 0.5 + 0.5 * Math.cos(t * 14 + Math.sin(x / 85) * 1.8)
        g.beginPath()
        g.arc(x, y, 0.42 + v * 0.51, 0, 2 * Math.PI)
        g.fillStyle = 'rgba(99,255,202,' + (0.39 + v * 0.55) + ')'
        g.fill()
      }
    }
    for (let i = 0; i < 135; i++) {
      let x = 100 + i * 6
      g.beginPath()
      for (let j = 0; j < 110; j++) {
        let t = j / 110
        g.lineTo(x + 70 * t, fn(x + 70 * t, t))
      }
      g.strokeStyle = 'rgba(101,255,207,.12)'
      g.lineWidth = 0.6
      g.stroke()
    }
    for (let j = 0; j < 62; j++) {
      let t = j / 62
      g.beginPath()
      for (let x = 0; x <= w; x += 3)
        g.lineTo(
          x,
          315 -
            113 * hill(x, 870 - 165 * t, 143) +
            58 * t +
            20 * Math.sin(x * 0.017 + t * 1.1) -
            44 * hill(x, 402 + 160 * t, 146),
        )
      g.strokeStyle = 'rgba(70,240,192,' + (0.35 - 0.29 * t) + ')'
      g.lineWidth = 0.7
      g.stroke()
    }
    for (let [x, t] of [
      [702, 0.045],
      [528, 0.18],
      [618, 0.57],
      [795, 0.48],
      [433, 0.6],
      [823, 0.1],
    ]) {
      let y = fn(x, t)
      glow(x, y, 17, 0.6)
      glow(x, y, 6, 0.65, '142,255,225')
      g.fillStyle = '#e6fffa'
      g.beginPath()
      g.arc(x, y, 1.8, 0, 7)
      g.fill()
    }
  }, [])
  return <canvas aria-hidden="true" width="1720" height="640" ref={ref} className="terrain" />
}
export function Stars() {
  return (
    <svg viewBox="0 0 32 32" width="25" height="25" fill="currentColor">
      <path d="M13 4Q14 16 26 17Q14 18 13 30Q12 18 0 17Q12 16 13 4Z" />
      <path d="M25 0Q25 7 32 7Q25 7 25 14Q25 7 18 7Q25 7 25 0Z" />
    </svg>
  )
}
