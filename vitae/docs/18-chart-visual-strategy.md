# Chart visual strategy

A canvas does not screenshot stably. Anti-aliasing, subpixel text and
`devicePixelRatio` drift all land inside the pixels. So the chart gets **two**
mechanisms, and neither is a tolerant full-frame diff.

## Mechanism 1 — structural shots with the canvas masked

The overlay's chrome is DOM: header, timeframe control, level echo, crosshair
readout, close button, data table. All of it screenshots stably, and all of it
is where layout regressions actually happen. The canvas is masked to a flat
fill.

This catches: header overflow, echo wrapping, control collision at 375px,
readout truncation, close-button loss of focus ring.

It cannot catch: a wrong series, an inverted axis, a missing ATR band.

## Mechanism 2 — quantised pixel signature

For the series itself, the canvas is downsampled to 32×18, each channel
quantised to 4 levels, and the resulting 576 triples hashed into a comparable
array. Coarse enough that AA noise vanishes, tight enough that a different
series changes most cells.

The signature is committed as JSON and compared with a **mean absolute
difference** budget of 6/255, not equality. Above budget is a failure with a
rendered diff image so the reviewer sees where.

This catches: wrong symbol, inverted price axis, missing band, wrong candle
count, series rendered at the wrong scale.

## Mechanism 3 — the data table

`CandleChart` always renders a hidden table of the same series. Functional
specs assert against it, so a series regression is caught even if both visual
mechanisms are disabled. The table is the source of truth; the pixels are a
second opinion.

## Why not a full-frame tolerance

A 2% full-frame tolerance passes a chart where every candle is one pixel taller.
A 0.1% tolerance fails on AA alone. The split gives each mechanism the
sensitivity it can actually hold.

## Masking implementation

```ts
mask: [page.getByTestId('candle-canvas')]
```

The canvas carries `data-testid="candle-canvas"` and a `bg-[--surface]` fill so
the mask is a neutral block, not a black hole that draws the eye.

## Signature implementation

`chartSignature(page)` runs in page context: draws the live canvas into a
32×18 offscreen canvas with `imageSmoothingEnabled = false`, reads `getImageData`,
quantises each channel with `Math.round(v / 64) * 64`, and returns the flat
array. No screenshot, no AA, no `devicePixelRatio` dependency.

## Baselines are per-project

Chromium only. WebKit renders the same series with different AA and would need
its own signature file for no additional coverage.
