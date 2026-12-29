# B overlays: chart and sweep

Amendment to `02-single-window-spec.md`. Region B can host **one** expanding
overlay at a time. Not a modal: it lives in B's DOM subtree, B never unmounts,
and the result stays visible.

## Grid contract

| Overlay state | A | B | C | Main scroll |
|---|---|---|---|---|
| none | 320px | 1fr | 380px | none |
| chart | 0 (inert) | 1fr | 300px | none |
| sweep | 0 (inert) | 1fr | 300px | none |
| < 768px, any | 0 | 1fr | 96px sticky bar | none |

C contracts but never below 300px, so rule 5 (result always visible) holds in
every overlay state. A collapses to 0 with `inert` and `aria-hidden`; it is not
focusable while hidden.

Shell root carries `data-b-overlay="none|chart|sweep"`. Overlays are
`position: absolute; inset: 0` inside B, which is `relative isolate`. No
portals, no `position: fixed`, z-index `--z-overlay: 20`; C sits at
`--z-result: 30` on mobile only.

## State machine

```
none --toggle--> chart --toggle--> none
none --heatmap--> sweep --heatmap--> none
chart --heatmap--> sweep     sweep --chart--> chart
Esc: any overlay --> none, focus to its toggle
```

Opening a second overlay closes the first. Both toggles carry
`aria-expanded` and `aria-controls`; the collapsed one stays in B's header so
the switch is always one keystroke.

## Focus

1. Opening moves focus to the overlay's close button.
2. `inert` on A means `Tab` naturally runs overlay → C → header, never into
   hidden regions. No trap is implemented; `inert` does the work.
3. `Alt+3` from inside an overlay focuses C without closing the overlay — a
   user can check the number mid-chart.
4. `Esc` closes and restores focus to the toggle.
5. Closing restores A's focusability in the same frame; no focus can land on an
   inert node.

## Content

Header: symbol, timeframe segmented control, close button, and a read-only
echo of entry/stop/target as dashed lines with a "edit levels" link that
focuses B's inputs (collapsing the overlay).

Chart: candles, ATR band, the three level lines, crosshair readout in the
header's right slot. `role="img"` with a summary; the mandatory data table sits
below and is keyboard-scrollable.

Sweep: 25-cell heatmap (5 stops × 5 targets), keyboard-navigable by arrows,
current cell announced with its expectancy, `aria-describedby` pointing at the
"no edge" note. Same overlay shell, same focus rules.

## Perf

Canvas resizes on `transitionend` only, never mid-animation. Overlay mount is
prefetched on B header hover/focus. Repaint budget 120ms. Reduced motion
removes the width transition, so `transitionend` is raced against a 200ms
timeout.

## Forbidden

Portal · backdrop scrim · `role="dialog"` · covering the header or status bar ·
hiding C · auto-closing on outside click · restoring scroll position (there is
no page scroll) · a third overlay.

## Tests

`chart-overlay.spec.ts` asserts: toggle opens and sets `aria-expanded`; A is
inert and skipped by Tab; Esc restores focus to the toggle; C stays ≥ 300px at
every breakpoint; `Alt+3` reaches the result; the overlay fits at 375×667 with
C's bar above it; axe clean open and closed; reduced-motion path closes
without a transition event.
