### docs/roadmap/README.md 
```markdown
# Roadmap

Eleven weeks to v1.0, two after. Math never compresses; UI absorbs slip.

| Week | Focus | Gate |
|---|---|---|
| 01 | Workspaces, gates, tokens, empty shell | 14 gates green on a placeholder |
| 02 | money + sizing | §1 fixtures, properties, 92% mutation |
| 03 | ATR, drawdown, expectancy | §2–4 fixtures |
| 04 | Portfolio, execution, exits | §5–7 fixtures |
| 05 | Journal model + Dexie | §8 fixtures, migration test |
| 06 | Regions A–D wired | E2E happy/skip/breach/keyboard |
| 07 | Region E rail + commit + delete confirm | round-trip, focus restore |
| 08 | Chart region, levels, data-unavailable | overlay fixture, offline spec |
| 09 | Backtest worker, three defect tests | golden replay |
| 10 | Import/export, a11y, budgets, rollback drill | axe clean, budgets, drill |
| 11 | Hardening, docs, v1.0 | tag checklist |
| 12 | Post-1.0: scenario compare | — |
| 13 | Post-1.0: locale matrix | — |

## Sequencing rule

A week that ends with untested arithmetic does not close. A week that adds a
region without amending `02-single-window-spec.md` reopens.

## Week 09's three defect tests

The single most valuable artifact in the repo. Each encodes a bug that once
made a losing strategy look profitable:

1. entry is never the signal close — assert the next bar's open
2. shorts are never silently skipped — assert a known short has a non-null
   `realizedR`
3. no Plan A trade exceeds 2.75R — the tell for an inverted target check
```
