# Week 14 — Post-1.0: localisation

## Scope

Currency and number formatting for non-USD users, without touching the
arithmetic.

## Deliverables

- `Intl.NumberFormat` at the render edge only, locale from settings
- Per-instrument currency, minor-unit exponents derived from currency (2 for
  most, 0 for JPY, 8 for crypto)
- Lenient parser per locale (accepts both `,` and `.` as separator)
- `en-IN` lakh/crore grouping validated

## Exit criteria

- Switching locale changes formatting and not a single computed value
- JPY at exponent 0 sizes correctly with no fractional units
- Parser accepts `1,23,456.78` and `123,456.78` in their locales
- No engine module imports an `Intl` API

## Tests

- Formatting snapshots per locale
- JPY sizing fixture
- Parser matrix across four locales
- Assert `src/engine/**` has zero `Intl` imports (lint rule)
