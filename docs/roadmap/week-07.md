# Week 7 — Charts and levels

## Scope

Candles, swing levels, ATR stop overlay, 2.75R target line. Canvas, not SVG —
bars get numerous.

## Deliverables

- `data/candles.ts` — proxy fetch, stale-while-revalidate, abort on unmount
- `ui/chart/Candles.tsx` — canvas renderer, crosshair, keyboard pan/zoom
- `engine/levels.ts` — centred-window swing highs/lows
- `DataUnavailable` panel with retry
- Data-table fallback for screen readers

## Exit criteria

- Chart renders 900 bars in under 120ms on a mid-range laptop
- Levels and stop overlay match `engine/levels.ts` output exactly
- Proxy failure shows the panel, and the calculator still sizes
- Chart is reachable and pannable by keyboard alone

## Tests

- E2E with intercepted candles: overlay line count matches fixture
- E2E with route aborted: panel shows, calculator still returns units
- Snapshot the canvas at a fixed size with a fixed seed
- axe clean on the fallback table
