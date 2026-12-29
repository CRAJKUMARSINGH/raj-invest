# ADR 0003 — Money as branded integers

**Status:** accepted · **Date:** 2026-W01

## Context

The first prototype used floats. A widen-stop table rendered
`125 / 80 / 49.99999999999999` and the last row sized to 49 units instead of
50 — a real order-size error at the moment of entry.

## Decision

`type Minor = number & { __brand: 'Minor' }`. Integer minor units everywhere,
`unitScale` for fractional instruments, `floor` explicit and tested at each
site, parse and format only at the render edge.

## Consequences

**Good.** Exact addition and multiplication within `MAX_SAFE_INTEGER`; fixtures
compare with `toBe`; no epsilon in money tests.

**Bad.** Division still yields fractions; `unitScale` threads through every
signature; `minor()` throws on non-integers, so imports must convert first.

**Guard.** `minor()` throws, `unitScale` is required (not defaulted) in
`SizingInput`, and `units % unitScale === 0` is property-tested.

## Rejected

- `decimal.js` — correct but 12 kB and slow in the per-keystroke path
- `bigint` — exact but JSON-hostile and awkward with `Math.floor`
