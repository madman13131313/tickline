import { HubConnectionBuilder, HubConnectionState } from '@microsoft/signalr'
import { useEffect, useState } from 'react'

import { browserDemo, startDemo } from './demo'

export type Quote = { symbol: string; sequence: number; price: number }
export type Frame = { time: number; quotes: Quote[]; basket: number }
export type History = {
  assets: { symbol: string; name: string; reference: number }[]
  frames: Frame[]
}
export type Step = {
  incoming: Quote
  before: Quote | null
  after: Quote
  accepted: boolean
  basket: number | null
}

export function useMarket() {
  const [data, setData] = useState<History>()
  const [status, setStatus] = useState('Connecting')
  useEffect(() => {
    let disposed = false
    if (browserDemo) {
      let timer: number
      startDemo()
        .then(({ history, tick }) => {
          if (disposed) return
          setData(history)
          setStatus('Live')
          timer = window.setInterval(() => {
            const frame = tick()
            setData((old) => old && append(old, frame))
          }, 1000)
        })
        .catch(() => setStatus('Unavailable'))
      return () => {
        disposed = true
        clearInterval(timer)
      }
    }
    const hub = new HubConnectionBuilder().withUrl('/market').build()
    let retry: number
    let stale: number
    let pending: Frame[] | null = []
    function markLive() {
      setStatus('Live')
      clearTimeout(stale)
      stale = window.setTimeout(() => setStatus('Stale'), 4500)
    }
    function append(history: History, tick: Frame) {
      if (history.frames.at(-1)!.time >= tick.time) return history
      return { ...history, frames: [...history.frames.slice(-900), tick] }
    }
    hub.on('Tick', (tick: Frame) => {
      if (disposed) return
      // Buffer any tick that arrives while the initial snapshot is on the wire.
      if (pending) pending.push(tick)
      else {
        setData((old) => old && append(old, tick))
        markLive()
      }
    })
    function restart() {
      if (disposed) return
      clearTimeout(stale)
      clearTimeout(retry)
      setStatus('Reconnecting')
      retry = window.setTimeout(connect, 2000)
    }
    async function connect() {
      if (disposed) return
      pending = []
      try {
        await hub.start()
        const history = await hub.invoke<History>('GetHistory')
        if (disposed || hub.state !== HubConnectionState.Connected) return
        setData(pending.reduce(append, history))
        pending = null
        markLive()
      } catch {
        await hub.stop()
        restart()
      }
    }
    hub.onclose(restart)
    void connect()
    return () => {
      disposed = true
      clearTimeout(retry)
      clearTimeout(stale)
      void hub.stop()
    }
  }, [])
  return { data, status }
}
