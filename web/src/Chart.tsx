import { useState } from 'react'
import type { Frame } from './feed'

export const money = (price: number) => '$' + price.toFixed(2)
export const delta = (p: number, ref: number) => ((p - ref) / ref) * 100
export const signed = (value: number) => (value > 0 ? '+' : '') + value.toFixed(2)
export const color = (n: number) => (n < 0 ? 'negative' : 'positive')
const format = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'America/New_York',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})
export const clock = (time: number) => format.format(time * 1000)

export function Spark({ values }: { values: number[] }) {
  const min = Math.min(...values)
  const span = Math.max(Math.max(...values) - min, 0.01)
  return (
    <svg className="spark" viewBox="0 0 96 30" aria-hidden>
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        points={values
          .map((v, i) => [(i * 96) / (values.length - 1), 27 - ((v - min) * 24) / span].join(','))
          .join(' ')}
      />
    </svg>
  )
}

export function Chart({ frames, index }: { frames: Frame[]; index: number }) {
  const [hover, setHover] = useState<number>()
  const prices = frames.map((f) => f.quotes[index].price)
  const max = Math.max(...prices),
    min = Math.min(...prices)
  const span = Math.max(max - min, 0.01)
  const x = (i: number) => (i * 1000) / (prices.length - 1)
  const y = (p: number) => 16 + ((max - p) / span) * 248
  const points = prices.map((price, i) => x(i) + ',' + y(price)).join(' ')
  const i = hover === undefined ? prices.length - 1 : Math.round(hover * (prices.length - 1))
  const lastY = y(prices.at(-1)!)
  return (
    <div
      className="plot"
      role="img"
      aria-label={'Price range ' + money(min) + ' to ' + money(max)}
      onPointerMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect()
        setHover(Math.max(0, Math.min(1, (event.clientX - box.left) / box.width)))
      }}
      onPointerLeave={() => setHover(undefined)}
    >
      {[0, 1, 2, 3, 4].map((k) => (
        <div key={k} className="gridline" style={{ top: (16 + k * 62) / 2.8 + '%' }}>
          <span>{(max - (span * k) / 4).toFixed(2)}</span>
        </div>
      ))}
      <svg viewBox="0 0 1000 280" preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id="wash" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".26" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".01" />
          </linearGradient>
        </defs>
        <polygon fill="url(#wash)" points={'0,280 ' + points + ' 1000,280'} />
        <polyline
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          fill="none"
          points={points}
        />
      </svg>
      <div className="last" style={{ top: lastY / 2.8 + '%' }}>
        <span>{prices.at(-1)!.toFixed(2)}</span>
      </div>
      {hover !== undefined && (
        <div className="cross" style={{ left: x(i) / 10 + '%' }}>
          <b style={{ top: y(prices[i]) / 2.8 + '%' }} />
          <label className={hover > 0.55 ? 'left' : ''}>
            {clock(frames[i].time)} <strong>{money(prices[i])}</strong>
          </label>
        </div>
      )}
      <div className="timeaxis">
        {[0, 0.25, 0.5, 0.75, 1].map((k) => (
          <span key={k}>{clock(frames[Math.round((frames.length - 1) * k)].time)}</span>
        ))}
      </div>
    </div>
  )
}
