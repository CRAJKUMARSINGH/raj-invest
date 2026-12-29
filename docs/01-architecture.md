# Architecture

## Packages and the dependency law

```
apps/web  →  ui  →  store  →  engine
                 ↘  db
                 ↘  telemetry
```

Arrows are the only legal imports. Enforced by `eslint-plugin-boundaries` with
`import/no-restricted-paths`; a violation is a lint error, not a review note.

| Package | May import | Must not import |
|---|---|---|
| `engine` | nothing but its own files | react, dom, dexie, zustand, any npm dep |
| `store` | `engine` | `ui`, `db` |
| `db` | `engine` types | `ui`, `store` |
| `ui` | `store`, `engine` (types + pure calls), `db` | `apps/web` |
| `apps/web` | everything | — |

`engine` has `"dependencies": {}`. It is the product; the rest is delivery.

## Why a monorepo for a one-screen app

A single package would let a formula import React and quietly become
untestable. Workspaces give the boundary a physical address and let the engine
run under Stryker in isolation, in a worker, and in Node with no DOM shim.

## No router

`apps/web` mounts one component. View state (which region has focus, whether
the rail is expanded) lives in the store, not in a URL. Deep links are a v2
decision and would cost a hydration path; see ADR 0002.

## The worker boundary

Batch work — a backtest replay, a grid sweep — runs in `engine/worker.ts`.
Requests and responses are plain serialisable objects validated at the
boundary by a hand-written guard (no zod in the engine: it has no deps). The
main thread posts progress and can cancel. No engine module calls
`postMessage`.

## Money

Integer minor units with a brand. `unitScale` on the instrument handles
fractional assets. Formatting and parsing only at the render edge. ADR 0003
carries the float bug that forced this.

## Persistence

Dexie, `version(1)`: `trades`, `snapshots`, `settings`. Additive migrations
only; a destructive migration must ship a CSV escape hatch in the same PR.
Every record carries `schema`.

## Data

Candles come from one edge proxy route, CDN-cached, allow-listed symbol
charset, 10s upstream timeout, stale-while-revalidate. Proxy down means chart
and backtest go dark and sizing keeps working. The proxy never sees the
journal.

## Build

Turborepo with remote cache off (nothing to leak). Vite, `manualChunks` for
chart and backtest. Two build outputs: `modern` (ES2022) and `legacy`
(ES2020), no polyfill bundle.

## Explicitly absent

SSR, hydration, global CSS-in-JS, a component library that isn't headless,
runtime config fetches, service worker in v1.
