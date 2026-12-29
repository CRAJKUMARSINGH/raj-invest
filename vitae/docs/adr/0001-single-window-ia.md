# ADR 0001 — One window, no router

**Status:** accepted · **Date:** 2026-W02 · **Supersedes:** Riskwright's
five-screen IA

## Context

Riskwright split sizing, journal, chart, backtest, and sweep across routes. In
use, four of five screens are irrelevant at the moment of entry, and the one
that matters sits behind a navigation. Sizing is a 20-second decision made with
an order pending.

## Decision

One mount, one grid, five fixed regions. No router, no tabs, no modals but one.
Chart and backtest become regions, not destinations, and lazy-load into place.
View state lives in the store, not a URL.

## Consequences

**Good.** Zero navigation latency; the result is always on screen; one keyboard
map; the shell fits one viewport so nothing is scrolled away.

**Bad.** Backtest and sweep are cramped at 380px and lose their old full-width
heatmaps; deep links are gone; every new capability competes for grid space.

**Mitigation.** The sweep heatmap opens as an expanding overlay inside region B
(not a modal) and the grid contracts A and C. Deep links return post-1.0 as
`?s=<scenario>` hydrated on load — additive, no router.

## Rejected

- Tabs (still a navigation, still hides the result)
- Side-by-side split of calculator and journal (halves the result width)
- Command palette as primary navigation (keyboard-only users are a minority of
  the target user)
