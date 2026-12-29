# Design system

Instrument, not dashboard. Dense, quiet, monospace where numbers live. One
elevation, no gradients, no shadows beyond it.

```css
:root {
  --bg: oklch(0.16 0.01 260);   --surface: oklch(0.21 0.012 260);
  --line: oklch(0.31 0.012 260); --text: oklch(0.95 0.005 260);
  --muted: oklch(0.66 0.012 260);
  --accent: oklch(0.72 0.13 200);   /* primary action, never profit */
  --long: oklch(0.74 0.14 150);     --short: oklch(0.68 0.17 25);
  --warn: oklch(0.80 0.15 80);      --danger: oklch(0.64 0.19 27);
  --radius: 6px; --font-num: ui-monospace, "SF Mono", "JetBrains Mono", monospace;
}
```

Green means long, red means short — not good and bad.

Type: 14px UI base, 1.45 line height; every number in `--font-num` with
`tabular-nums`, right-aligned; labels 11px uppercase, `0.06em` tracking,
`--muted`. Never centre a numeric column.

Density: row 32px, input 36px, region gap 24px. The window fits 1440×800 with
the rail collapsed.

Primitives: `NumberField` (lenient parse, minor-unit value on focus, unit
suffix), `SkipBanner` (a sentence, not a toast), `ProvenanceLink` (one line to
a spec §), `RiskMeter` (both numbers, always), `Region` (labelled landmark).

Motion: 120ms hover, 180ms panel; nothing on numbers; reduced-motion kills all.

Rules: assumptions visible and editable · a zero is explained · breach is a
persistent bar · no icon without a label at ≥768px.
