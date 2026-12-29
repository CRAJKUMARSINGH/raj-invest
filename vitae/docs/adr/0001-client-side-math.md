# ADR 0001 — All math runs client-side

**Status:** accepted · **Date:** 2026-W01

## Context

Sizing and risk arithmetic are deterministic integer maths over a handful of
inputs. A server would add latency, an account requirement, and a place for
the journal to leak.

## Decision

Every formula ships as a pure TypeScript module in `src/engine/`, executed in
the browser (in a worker for batch work). No server computes a number.

## Consequences

**Good.** Instant results; works offline; no privacy surface; the math is
inspectable in devtools by anyone who doubts it; tests run in milliseconds.

**Bad.** The full engine is downloadable and copyable — acceptable under MIT.
No server-side rate limiting on backtests — acceptable, they're local CPU.

**Mitigation.** Floating-point is contained by integer minor units; the
worker keeps long sweeps off the main thread.

## Alternatives rejected

- **Server API** — latency and accounts for arithmetic that fits in 40 lines
- **WASM port of the Python** — build complexity for no numerical gain
