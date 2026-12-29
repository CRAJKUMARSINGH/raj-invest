### docs/roadmap/README.md 
```markdown
# Roadmap

Fourteen weeks: twelve to v1.0, two after. Each week is a file with a scope,
deliverables, exit criteria, and the tests that gate it.

**Sequencing rule:** math before UI, always. A week that ends with untested
arithmetic does not close.

**Buffer rule:** if a week slips, the *next* week's UI work absorbs the slip.
Math weeks never compress.

| Week | Focus | Gate |
|---|---|---|
| [01](week-01.md) | Repo, tooling, tokens, shell | CI green on empty app |
| [02](week-02.md) | Money + sizing | §1 fixtures, property tests |
| [03](week-03.md) | ATR, drawdown, expectancy | §2–4 fixtures |
| [04](week-04.md) | Portfolio, execution, exits | §5–7 fixtures, fuzz |
| [05](week-05.md) | Journal model + Dexie | §8 fixtures, migration test |
| [06](week-06.md) | Calculator screen | E2E happy + skip paths |
| [07](week-07.md) | Charts and levels | Data-unavailable path |
| [08](week-08.md) | Backtest worker, honest fills | Golden replay |
| [09](week-09.md) | Sweep + walk-forward UI | Split-integrity test |
| [10](week-10.md) | Import / export / audit | Round-trip test |
| [11](week-11.md) | A11y, mobile, perf | axe clean, 200% zoom |
| [12](week-12.md) | Hardening, docs, v1.0 | Tag checklist |
| [13](week-13.md) | Post-1.0: scenarios | — |
| [14](week-14.md) | Post-1.0: localisation | — |
```
