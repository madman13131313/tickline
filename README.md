# Tickline

**[Open the live demo](https://madman13131313.github.io/tickline/)** · [Jump to Replay lab](https://madman13131313.github.io/tickline/#replay)

Tickline is a C# market data simulator that shows how out-of-order messages affect a portfolio. A live dashboard tracks six fictional instruments. A separate replay lets you replace one message and see exactly which price the server keeps.

![Tickline dashboard with a rolling chart, six instruments, recent quotes and a two-instrument basket](docs/images/market.png)

The public demo runs the [C# simulation](server/Simulation.cs), quote book and replay in your browser using .NET WebAssembly. Each tab has its own simulated feed. The full-stack version below streams a shared feed from ASP.NET Core over SignalR.

## Reproduce a late quote

In **Replay lab**, select the fourth message. AXN sequence 12 has already set the price to $101.25. Sequence 11 arrives later at $98.00. Accepting it would incorrectly reduce the value of two AXN and three VLT by $6.50.

![Replay comparison of the stored quote, a late incoming quote, the retained price and basket value](docs/images/replay.png)

Select **Try a quote**, keep the price at $98.00 and run each sequence below. Every trial starts from the same first three messages, with VLT at $20.00.

| AXN sequence | Quote book decision | Retained AXN | Basket |
| --- | --- | ---: | ---: |
| 11 | Ignore older sequence | $101.25 | $262.50 |
| 12 | Ignore repeated sequence, even with a different price | $101.25 | $262.50 |
| 13 | Accept newer sequence | $98.00 | $256.00 |

## Run the full-stack version locally

Install the .NET 8 SDK and Node.js 22.12+ with npm. From the repository root, run

```sh
npm --prefix web ci
npm --prefix web run build
dotnet run --project tests
dotnet run --project server --urls http://127.0.0.1:5184
```

Open [Market](http://127.0.0.1:5184/) or [Replay lab](http://127.0.0.1:5184/#replay). ASP.NET Core serves the compiled frontend. For frontend development, keep the server running and use `npm --prefix web run dev` in another terminal.

## Build the browser demo

Run `npm --prefix web ci` and `npm --prefix web run build:demo`, then serve `demo/bin/site/wwwroot` with a static HTTP server. The [browser entry point](demo/Program.cs) exposes the same C# source files to the React UI. The [Pages workflow](.github/workflows/pages.yml) checks the engine, builds both versions and deploys only the browser assets when manually triggered.

## How the full-stack version works

- **Quote state.** [QuoteBook](server/QuoteBook.cs) keeps one full quote per symbol in a dictionary. It accepts a first quote or a strictly greater sequence within a session. It values the basket using C# `decimal` and returns no value until both prices exist.
- **Live stream.** [MarketFeed](server/MarketFeed.cs) generates a frame every second. One writer updates the book. A separate queue holds up to 901 frames for the chart. A lock protects appends and snapshot copies while SignalR clients connect.
- **Client.** The [React and TypeScript client](web/src/feed.ts) subscribes before requesting history, buffers ticks during the request and drops frames already covered by the snapshot. It requests a fresh snapshot on reconnect. Pause freezes the display while the feed continues.
- **Replay.** [Replay](server/Replay.cs) uses a fresh book for each HTTP request. The [replay UI](web/src/ReplayLab.tsx) displays the server's before and after states. The [deterministic checks](tests/Program.cs) exercise the same C# logic without a browser or a running server.

## Assumptions and limits

A complete price can replace an older price across a sequence gap. Incremental updates would require gap detection and recovery. The book assumes a single writer and a single session. A session reset would require a fresh book or an explicit session identifier. The simulator runs in memory and has no external feed, persistent storage or order execution.
