/// <reference types="vite/client" />
import type { Frame, History, Step } from './feed'

export const browserDemo = import.meta.env.MODE === 'demo'

type Exports = {
  Snapshot(): string
  Tick(): string
  Steps(): string
  Trial(sequence: number, cents: number): string
}

// Share one .NET runtime across the market and replay views.
async function boot(): Promise<Exports> {
  const url = new URL('./_framework/dotnet.js', document.baseURI).href
  const { dotnet } = await import(/* @vite-ignore */ url)
  const runtime = await dotnet.create()
  const assembly = await runtime.getAssemblyExports(runtime.getConfig().mainAssemblyName)
  return assembly.Demo
}

let runtime: Promise<Exports> | undefined
function engine() {
  return (runtime ??= boot())
}

export async function startDemo() {
  const demo = await engine()
  return {
    history: JSON.parse(demo.Snapshot()) as History,
    tick: (): Frame => JSON.parse(demo.Tick()),
  }
}

export async function demoSteps(): Promise<Step[]> {
  return JSON.parse((await engine()).Steps())
}

export async function demoTrial(sequence: number, price: number): Promise<Step> {
  return JSON.parse((await engine()).Trial(sequence, Math.round(price * 100)))
}
