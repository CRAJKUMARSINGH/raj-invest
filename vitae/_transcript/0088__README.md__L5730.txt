### README.md 
```markdown
# Vitae

One window. A position-sizing and risk workbench where the entire job —
equity, stop, size, guardrail, log — fits in a single viewport with no
navigation, no tabs, and no page loads.

The arithmetic comes from the eight pages of lecture notes that started this
thread. It is implemented in integer minor units, pinned to the notes' own
worked numbers, and mutation-tested. The backtest behind it still finds no
edge, and the app says so on the result panel rather than in a footnote.

> **Vitae does not predict price.** It sizes, caps, and audits.

## Why one window

Sizing is a 20-second decision. Any navigation between the input and the
number is latency the user pays while an order sits unfilled. Vitae holds
every input, the result, the portfolio guardrail, and the journal rail in one
grid. See `docs/02-single-window-spec.md` — the layout is a contract, not a
preference.

## The engineering posture

The surface is small; the gates are not. `pnpm verify` runs 14 checks. The
engine package has no dependencies, no DOM, and a 92% mutation score floor.
Layering is enforced by lint, not by convention. Math cannot merge behind a red
gate, and no UI may import a formula directly.

| Gate | Enforced by |
|---|---|
| Engine purity | `eslint-plugin-boundaries`, zero-dep rule |
| Math correctness | notes fixtures + property tests + Stryker 92% |
| No drift | golden replay snapshot, fixture checksum |
| A11y | axe in every spec, keyboard-only E2E |
| Budgets | Lighthouse CI + size-limit, hard fail |
| Supply chain | SBOM, provenance, dependency review, CodeQL |

## Stack

React 19 · TypeScript strict · Vite · zustand · Radix Primitives · Tailwind v4
· Dexie · Web Worker · Vitest · fast-check · Playwright · Stryker · Turborepo

## Run

```bash
pnpm install
pnpm dev          # http://localhost:5173
pnpm verify       # everything CI runs
```

## Status

Pre-1.0, math-first sequencing. See `docs/roadmap/README.md`.

MIT. Educational arithmetic. Not investment advice.
```
