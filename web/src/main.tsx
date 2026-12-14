import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Activity,
  Pause,
  Play,
  Radio,
  Layers,
  List,
  ChartNoAxesCombined,
  StepForward,
} from 'lucide-react'
import { useMarket, type History } from './feed'
import { Chart, Spark, money, clock, delta, color, signed } from './Chart'
import { Lab } from './ReplayLab'
import { browserDemo } from './demo'
import './style.css'

function Desk({ data, status }: { data: History; status: string }) {
  const [selected, select] = useState(0)
  const [minutes, range] = useState(5)
  const [frozen, freeze] = useState<History>()
  const { frames, assets } = frozen ?? data
  const current = frames.at(-1)!
  const visible = frames.filter((f) => f.time >= current.time - minutes * 60)
  const prices = visible.map((f) => f.quotes[selected].price)
  const asset = assets[selected]
  const price = prices.at(-1)!
  const change = price - asset.reference
  const basketRef = assets[0].reference * 2 + assets[1].reference * 3
  return (
    <main>
      <div className="heading">
        <h1>Market overview</h1>
        <div className="row">
          <span className="time">{clock(current.time)} ET</span>
          <button className="action" onClick={() => freeze(frozen ? undefined : data)}>
            {frozen ? (
              <>
                <Play />
                Resume
              </>
            ) : (
              <>
                <Pause />
                Pause
              </>
            )}
          </button>
        </div>
      </div>
      <div className="layout">
        <section className="chart">
          <div className="split">
            <div className="row">
              <h2>{asset.symbol}</h2>
              <span className="name">{asset.name}</span>
            </div>
            <div className="range">
              {[1, 5, 15].map((m) => (
                <button key={m} aria-pressed={minutes === m} onClick={() => range(m)}>
                  {m}m
                </button>
              ))}
            </div>
          </div>
          <div className="price">
            <strong>{money(price)}</strong>
            <span className={color(change)}>
              {signed(change)} &nbsp; ({signed(delta(price, asset.reference))}%)
            </span>
          </div>
          <div className={color(change)}>
            <Chart frames={visible} index={selected} />
          </div>
          <div className="stats">
            {[
              ['Reference', money(asset.reference)],
              ['High', money(Math.max(...prices))],
              ['Low', money(Math.min(...prices))],
              ['Sequence', '#' + current.quotes[selected].sequence],
            ].map(([k, v]) => (
              <div key={k}>
                <small>{k}</small>
                <b>{v}</b>
              </div>
            ))}
          </div>
        </section>
        <section className="watch">
          <h3>
            <List />
            Watchlist
          </h3>
          <div className="stock labels">
            <small>Symbol</small>
            <small>1 min</small>
            <small>Last</small>
            <small>Change</small>
          </div>
          {assets.map(({ symbol, name, reference }, i) => {
            const value = current.quotes[i].price
            const pct = delta(value, reference)
            return (
              <button
                key={symbol}
                className="stock"
                aria-pressed={selected === i}
                onClick={() => select(i)}
              >
                <div>
                  <b>{symbol}</b>
                  <span>{name}</span>
                </div>
                <span className={color(pct)}>
                  <Spark values={frames.slice(-61).map((f) => f.quotes[i].price)} />
                </span>
                <span>{value.toFixed(2)}</span>
                <span className={color(pct)}>{signed(pct)}%</span>
              </button>
            )
          })}
        </section>
        <section className="tape">
          <h3>
            <Radio />
            Quote tape <span className="tag">{asset.symbol}</span>
          </h3>
          <div className="record labels">
            <small>Time · ET</small>
            <small>Sequence</small>
            <small>Price</small>
            <small>Tick change</small>
          </div>
          {frames
            .slice(-5)
            .reverse()
            .map((f, k) => {
              const quote = f.quotes[selected]
              const diff = quote.price - frames[frames.length - 2 - k].quotes[selected].price
              return (
                <div key={f.time} className="record">
                  <span>{clock(f.time)}</span>
                  <span>#{quote.sequence}</span>
                  <span>{money(quote.price)}</span>
                  <span className={color(diff)}>{signed(diff)}</span>
                </div>
              )
            })}
        </section>
        <section className="basket">
          <h3>
            <Layers />
            Basket value
          </h3>
          <div className="price">
            <strong>{money(current.basket)}</strong>
            <span className={color(current.basket - basketRef)}>
              {signed(delta(current.basket, basketRef))}%
            </span>
          </div>
          <div className="bar">
            <div style={{ width: (200 * current.quotes[0].price) / current.basket + '%' }} />
          </div>
          {[2, 3].map((qty, i) => (
            <div className="holding" key={i}>
              <b>{assets[i].symbol}</b>
              <span>
                {qty} × {money(current.quotes[i].price)}
              </span>
              <span>{money(qty * current.quotes[i].price)}</span>
            </div>
          ))}
        </section>
      </div>
      <footer>
        {browserDemo ? (
          <div>
            Simulated prices in USD · C# WebAssembly ·{' '}
            <a
              className="positive"
              href="https://github.com/madman13131313/tickline"
              target="_blank"
              rel="noreferrer"
            >
              View source ↗
            </a>
          </div>
        ) : (
          'Fictional instruments · Prices in USD · Changes from simulation reference'
        )}
        <span>{frozen ? 'Display paused' : status + ' · 1 sec interval'}</span>
      </footer>
    </main>
  )
}

function App() {
  const { data, status } = useMarket()
  const [lab, open] = useState(location.hash === '#replay')
  useEffect(() => {
    const sync = () => open(location.hash === '#replay')
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  return (
    <>
      <header>
        <div className="nav">
          <a className="brand" href="#market">
            <ChartNoAxesCombined />
            Tickline
          </a>
          <nav>
            <a className={!lab ? 'active' : ''} href="#market">
              <Activity />
              Market
            </a>
            <a className={lab ? 'active' : ''} href="#replay">
              <StepForward />
              Replay lab
            </a>
          </nav>
          <div className="state">
            <i className={status === 'Live' ? 'online' : ''} />
            {status === 'Live' ? 'Simulated feed' : status}
          </div>
        </div>
      </header>
      {lab ? (
        <Lab />
      ) : data ? (
        <Desk data={data} status={status} />
      ) : (
        <main role="status">
          {status === 'Unavailable' ? (
            <>
              Could not start the simulation.{' '}
              <button className="positive" onClick={() => location.reload()}>
                Retry
              </button>
            </>
          ) : browserDemo ? (
            'Loading the C# market simulation…'
          ) : (
            status + ' to the simulation…'
          )}
        </main>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
