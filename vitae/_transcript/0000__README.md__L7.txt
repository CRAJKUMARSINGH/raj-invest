### README.md 
```markdown
# Riskwright

A browser-native position sizing and risk workbench. Every formula from the
"Harvard lecture notes" that started this — implemented in TypeScript, tested
against the notes' own worked numbers to the decimal, and honest about what it
is not.

> **Riskwright does not predict price.** It sizes, caps, and audits. The notes
> were a risk-management textbook, and the tweet that sold them promised
> "$300 every single day" — which no backtest behind those notes has ever
> produced. Riskwright is built to make that distinction visible.

## What it does

- **Sizing** — risk budget, unit count with costs included, always rounded down
- **Stops** — Wilder ATR, buffer multiples, stop-distance tables
- **Drawdown** — required recovery, losing-streak decay curves
- **Expectancy** — break-even win rate, profit factor, best-trade sensitivity
- **Portfolio** — open risk, correlated variance, guardrail breach warnings
- **Execution** — order-book walk, average fill, spread in bp
- **Exits** — all-at-once vs staged, in R, including failed-rally paths
- **Journal** — invalidation required before entry, realized R, audit trail

## Non-goals

- No signals, no screeners, no alerts, no "AI picks"
- No accounts, no cloud sync, no telemetry in v1
- No broker integration, no live order routing

## Stack

React 19 · TypeScript (strict) · Vite · Zustand · Radix Primitives ·
Tailwind v4 · Dexie (IndexedDB) · Web Workers · Vitest · Playwright · fast-check

## Run it

```bash
pnpm install
pnpm dev
pnpm test
pnpm test:e2e
pnpm build
```

## Status

Pre-1.0. See [`docs/roadmap/`](docs/roadmap/README.md). Math modules land
before any UI touches them — see [`docs/05-testing-strategy.md`](docs/05-testing-strategy.md)
for the gate order.

## License

MIT. Educational risk arithmetic. Not investment advice.
```
