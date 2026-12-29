# Design system

## Posture

Instrument, not dashboard. Dense, quiet, monospace where numbers live, no
cards-inside-cards, no gradients, no shadows beyond one elevation.

## Tokens

```css
:root {
  --bg: oklch(0.16 0.01 260);
  --surface: oklch(0.21 0.012 260);
  --line: oklch(0.31 0.012 260);
  --text: oklch(0.95 0.005 260);
  --muted: oklch(0.66 0.012 260);
  --accent: oklch(0.72 0.13 200);   /* cyan: primary action, never profit */
  --long: oklch(0.74 0.14 150);
  --short: oklch(0.68 0.17 25);
  --warn: oklch(0.80 0.15 80);
  --danger: oklch(0.64 0.19 27);
  --radius: 6px;
  --font-num: ui-monospace, "SF Mono", "JetBrains Mono", monospace;
}
```

Green means long, red means short — **not** good and bad. A red number is a
short price, not a loss.

## Type

- UI: system sans, 14px base, 1.45 line height
- Every number: `--font-num`, `tabular-nums`, right-aligned in tables
- Labels: 11px, uppercase, `letter-spacing: 0.06em`, `--muted`
- Never center a column of numbers

## Density

Table row 32px, input 36px, section gap 24px. The calculator fits 1440×800
without scrolling. Below 768px it stacks and the sticky result bar takes over.

## Components

`NumberField` (parses locale input, shows the minor-unit value on focus),
`SkipBanner` (renders a skip reason as text, not a toast), `ProvenanceLink`
(one line, links the formula doc section), `RiskMeter` (open risk against the
guardrail, labelled with both numbers).

## Motion

120ms on hover, 180ms on panel open, nothing else. `prefers-reduced-motion`
kills both. No number animates — a count-up on a unit size implies precision
the input doesn't have.

## Rules

1. Assumptions are visible and editable — slippage, cost bps, correlation
2. A zero result is explained, never rendered as `0` alone
3. Guardrail breach is a persistent bar, not a toast
4. No icon without a text label at ≥768px
