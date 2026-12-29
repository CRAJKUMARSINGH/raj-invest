# Accessibility

WCAG 2.2 AA, gated by axe in CI, keyboard-only specs required.

## Landmarks

Each region is a `<section>` with `aria-label`; the grid is a `<main>`; the
status bar is `<footer role="contentinfo">`. Region labels are visible, not
screen-reader-only.

## Inputs

`<label for>` on every field plus `aria-describedby` to unit and provenance.
`inputmode="decimal"`, `autocomplete="off"`, `spellcheck="false"`. Lenient
parse accepting `1,23,456.78`, `123456.78`, `123456`; invalid input sets
`aria-invalid` with a specific message.

## Results

Result region is `aria-live="polite"` `role="status"`, announcing exactly one
sentence: units, loss at stop, skip reason if present. The table is not
announced on every keystroke.

## Focus

Visible ring 2px `--accent`, 2px offset, never removed. `Alt+1..5` region
jumps. Focus returns to the invoking control when the palette closes. Commit
failure focuses the failing field.

## Colour and motion

Every green/red carries a sign or word. Breach state carries text. Chart series
differ by dash, not only hue. Reduced motion honoured. Survives 200% zoom and
320px width without horizontal scroll.

## Charts

`role="img"` with a summary, plus the mandatory data-table fallback — the table
is not optional and is keyboard-scrollable.

## Verification

axe in every spec · keyboard-only pass per region · VoiceOver run on the
sizing→commit path before each tag · a11y findings are release blockers.
