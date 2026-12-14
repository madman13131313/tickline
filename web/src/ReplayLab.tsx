import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, ArrowLeft, RotateCcw, Check, X, Play } from 'lucide-react'
import type { Step } from './feed'
import { browserDemo, demoSteps, demoTrial } from './demo'
import { money } from './Chart'

function readResponse(response: Response) {
  if (!response.ok) throw new Error('Replay request failed')
  return response.json()
}

function explain({ incoming, before, accepted }: Step) {
  if (!before) return 'First quote for ' + incoming.symbol + '. Each symbol has its own sequence.'
  if (!accepted) {
    return incoming.sequence === before.sequence
      ? 'Duplicate sequence. An equal number cannot replace the current price.'
      : 'Late quote. The stored sequence is newer, so the price and basket stay unchanged.'
  }
  return incoming.sequence > before.sequence + 1
    ? 'A sequence was skipped. This message still supplies a complete price.'
    : 'The sequence advanced. The price can rise, fall or stay the same.'
}

function Decision({ step }: { step: Step }) {
  const { incoming, before, after, accepted, basket } = step
  return (
    <>
      <div className="flow">
        <div>
          <small>Stored · {incoming.symbol}</small>
          <strong>{before ? money(before.price) : '—'}</strong>
          {before ? '#' + before.sequence : 'Empty'}
        </div>
        <ArrowRight />
        <div>
          <small>Incoming</small>
          <strong>{money(incoming.price)}</strong>#{incoming.sequence}
        </div>
        <ArrowRight />
        <div>
          <small>Kept · {after.symbol}</small>
          <strong>{money(after.price)}</strong>#{after.sequence}
        </div>
        <div>
          <small>Basket</small>
          <strong>{basket === null ? '—' : money(basket)}</strong>
          {basket === null ? 'Waiting for VLT' : '2 AXN + 3 VLT'}
        </div>
      </div>
      <div aria-live="polite" className="explain">
        <b className={accepted ? 'positive' : 'negative'}>
          {accepted ? (
            <>
              <Check />
              Accepted
            </>
          ) : (
            <>
              <X />
              Ignored
            </>
          )}
        </b>
        {explain(step)}
      </div>
    </>
  )
}

function Trial({ start }: { start: Step }) {
  const [result, setResult] = useState<Step>()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(false)

  async function run(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const sequence = Number(form.get('sequence'))
    const price = Number(form.get('price'))
    setPending(true)
    setError(false)
    try {
      if (browserDemo) {
        setResult(await demoTrial(sequence, price))
      } else {
        const query = new URLSearchParams({ sequence: String(sequence), price: String(price) })
        setResult(await readResponse(await fetch('/api/replay/try?' + query)))
      }
    } catch {
      setError(true)
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <h2>Replace the fourth quote</h2>
      <p>
        Each trial starts at step 3. AXN is at #{start.after.sequence} ({money(start.after.price)})
        and the basket is worth {money(start.basket!)}. Change one input and compare the result.
      </p>
      <form
        onSubmit={run}
        onChange={() => {
          setResult(undefined)
          setError(false)
        }}
      >
        <fieldset disabled={pending} className="trial">
          <label>
            AXN sequence
            <input
              name="sequence"
              type="number"
              defaultValue="13"
              required
              min="1"
              max="2147483647"
              step="1"
            />
          </label>
          <label>
            Price (USD)
            <input
              name="price"
              type="number"
              defaultValue="98.00"
              required
              min="0.01"
              max="999999.99"
              step="0.01"
            />
          </label>
          <button className="action primary">
            <Play />
            {pending ? 'Running…' : 'Run trial'}
          </button>
        </fieldset>
      </form>
      {error && <p role="alert">Trial failed. Check the inputs and try again.</p>}
      {result && <Decision step={result} />}
    </>
  )
}

export function Lab() {
  const [steps, setSteps] = useState<Step[]>()
  const [failed, fail] = useState(false)
  const [i, go] = useState(0)
  const [trial, setTrial] = useState(false)
  useEffect(() => {
    const steps = browserDemo ? demoSteps() : fetch('/api/replay').then(readResponse)
    steps.then(setSteps).catch(() => fail(true))
  }, [])
  if (!steps)
    return <main>{failed ? 'Replay unavailable. Refresh to retry.' : 'Loading replay…'}</main>
  return (
    <main className="lab">
      <div className="heading">
        <h1>Replay lab</h1>
        <div className="range">
          <button aria-pressed={!trial} onClick={() => setTrial(false)}>
            Replay
          </button>
          <button aria-pressed={trial} onClick={() => setTrial(true)}>
            Try a quote
          </button>
        </div>
      </div>
      <section>
        <small>AXN + VLT &nbsp; / &nbsp; Full quotes</small>
        {trial ? (
          <Trial start={steps[2]} />
        ) : (
          <>
            <h2>Which price should we keep?</h2>
            <p>
              Step through a fixed stream. The basket holds 2 AXN and 3 VLT. This replay is
              independent of the live simulation.
            </p>
            <div className="steps">
              {steps.map(({ incoming: q }, k) => (
                <button key={k} aria-pressed={k === i} onClick={() => go(k)}>
                  {q.symbol} #{q.sequence}
                  <b>{money(q.price)}</b>
                </button>
              ))}
            </div>
            <Decision step={steps[i]} />
            <div className="split">
              <div className="row">
                <span>
                  Step {i + 1} of {steps.length}
                </span>
                <button className="restart" aria-label="Restart" onClick={() => go(0)}>
                  <RotateCcw />
                  <span>Restart</span>
                </button>
              </div>
              <div className="row">
                <button className="action" disabled={!i} onClick={() => go(i - 1)}>
                  <ArrowLeft />
                  Back
                </button>
                <button
                  className="action primary"
                  disabled={i === steps.length - 1}
                  onClick={() => go(i + 1)}
                >
                  Next quote
                  <ArrowRight />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </main>
  )
}
