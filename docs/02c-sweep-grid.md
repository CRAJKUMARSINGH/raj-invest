# Sweep overlay and keyboard grid

Second B overlay (`02b`). 5 stops × 5 targets, each cell carrying an
expectancy in R. The point is to show that most of the grid is negative, not to
find a magic pair.

## Shell

Reuses the `02b` overlay contract exactly: inside B, `inert` on A, C at 300px,
no portal, no scrim, `--z-overlay`. Only the body differs.

## Data

`sweepGrid(input)` runs in the worker: 25 cells, streamed in row order,
cancellable. Each cell is `{ stop, target, rewardRisk, winRate, ev, belowBreakeven }`.

Win rate is the **journal's** current estimate, passed in and shown in the
header with its sample size. Under 20 closed trades the grid renders with a
`small-sample` badge and a "treat as noise" line.

Break-even per cell is `1/(1+rewardRisk)`; `belowBreakeven` is derived, never
stored. A cell equal to break-even within 0.005 is marked `marginal`.

## Structure

```html
<div role="grid" aria-rowcount="5" aria-colcount="5"
     aria-describedby="sweep-note" aria-activedescendant="sweep-r2c3">
  <div role="row"><span role="columnheader">stop \ target</span> …</div>
  <div role="row"><span role="rowheader">48.50</span>
    <div role="gridcell" id="sweep-r0c0" tabindex="-1" aria-selected="false">…</div>
```

Roving tabindex: exactly one cell has `tabindex="0"`. Column and row headers
are sticky and read on focus via `aria-describedby`, so a cell announces
"stop 48.50, target 52.00" before its number.

## Keys

| Key | Action |
|---|---|
| Arrows | move one cell, clamped (no wrap) |
| Home / End | first / last cell in row |
| Ctrl+Home / Ctrl+End | first / last cell in grid |
| Enter | apply stop + target to levels, close overlay, focus entry |
| Space | pin preview in the readout; second press unpins |
| Esc | close, no apply, focus the toggle |

Movement is silent to the levels. Announcement is one `aria-live="polite"`
sentence on the readout node: "stop 48.50, target 52.00, expectancy minus 0.12
R, below break-even."

## Cell rendering

Three states by tone, each also carrying a glyph so colour is never alone:
below break-even `▼`, marginal `≈`, clearing `▲`. Text stays `--text`; only
the glyph and a 2px left border take the tone. Numbers in `--font-num`,
tabular, right-aligned.

Header summary: "3 of 25 cells clear break-even at a 41% win rate (n=27)."
When zero clear: "No cell clears break-even. The stop/target pair is not the
problem."

## States

| State | Behaviour |
|---|---|
| computing | skeleton rows, progress "12 of 25", Esc cancels |
| ready | grid, first cell focused |
| small sample | badge + noise line, grid still interactive |
| zero clearing | summary switches to the no-cell line, no extra colour |
| error | inline message, retry button, levels untouched |

## Perf

25 cells in the worker, 6s budget, results stream so rows paint as they land.
No re-render of the header on each cell. Reduced motion: no row stagger.

## Tests

Arrow clamp at all four edges · Home/End/Ctrl variants · one `tabindex=0` at
all times · `aria-activedescendant` tracks focus · Enter applies and closes ·
Space pins without applying · Esc leaves levels untouched · axe clean in
ready, computing, and small-sample · zero-clearing summary copy · 375px fits
with the result bar above.
