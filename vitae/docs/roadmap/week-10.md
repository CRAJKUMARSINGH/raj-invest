# Week 10 — Import, export, audit

## Scope

The escape hatch. If a user can't leave with their data, local-first is a
promise rather than a property.

## Deliverables

- CSV export: `journal-YYYY-MM-DD.csv`, money in minor units **and** a
  formatted column, `schema` version column, RFC 4180 quoting
- CSV import with a validation report before write (bad rows listed, dropped
  only on confirm)
- Skip-reason summary view grouping the log by reason
- Export prompt after the 20th trade
- `schema` mismatch warning on import

## Exit criteria

- Round-trip: export → wipe → import → every field identical
- A deliberately corrupt row appears in the report and blocks nothing else
- An old `schema` value imports with a warning
- Skipped signals appear in the export, not only closed trades

## Tests

- Round-trip equality over 50 generated trades
- Corruption report: 3 good rows, 1 bad → 3 imported, 1 reported
- Quoting: commas, quotes, newlines in `note` survive
- Schema-mismatch warning asserted
