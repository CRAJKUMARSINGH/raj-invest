# Week 5 — Journal model and persistence

## Scope

Page 8, made structural. Invalidation becomes a type-level requirement, and
the store refuses trades without one.

## Deliverables

- `db/schema.ts` — Dexie `version(1)`, `trades` / `snapshots` / `settings`
- `engine/journal.ts` — `realizedR`, `audit`, `evWithoutBestTrade`
- `store/journal.ts` — add / close / edit / delete, invalidation enforced
- `db/migrations.test.ts` — open at v1, write, reopen, read back

## Exit criteria

- Adding a trade with empty invalidation rejects with a readable message
- `audit` on the §8 fixture returns winRate 0.5, netR 1.5, PF 1.60, maxDD 1.5R
- `realizedR` is derived; no stored `realizedR` column exists
- Reopening the DB preserves every record byte-identically

## Tests

- §8 fixture
- Rejection path for empty invalidation, asserted by message
- Migration test: v1 write → close → reopen → read
- Property: `audit` is order-independent for netR and maxDD
- `dollarRisk` frozen — editing entry after close doesn't move `realizedR`
