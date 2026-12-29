# ADR 0002 — Money as branded integers, never floats

**Status:** accepted · **Date:** 2026-W01

## Context

The first prototype used floats. A widen-stop table printed
`125 / 80 / 49.99999999999999` and the last row sized to 49 units instead of
50. That is a real order-size error.

## Decision

`type Minor = number & { __brand: 'Minor' }`. All money is an integer in the
smallest unit. `unitScale` handles fractional instruments. Parsing and
formatting happen only at the edges.

## Consequences

**Good.** Addition and multiplication are exact within `Number.MAX_SAFE_INTEGER`;
fixtures compare with `toBe`; no epsilon comparisons in money tests.

**Bad.** Division still yields fractions — `floor` is explicit and tested at
each site. `unitScale` must be threaded through every function.

**Guard.** `minor()` throws on a non-integer, so a float cannot enter silently.

## Alternatives rejected

- **`decimal.js`** — correct but 12 kB and slow in tight loops; unnecessary at
  this magnitude
- **`bigint`** — exact but JSON-hostile and awkward with `Math.floor`
