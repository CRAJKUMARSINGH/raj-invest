# Performance budgets

Hard fails in CI, not advisory.

| Budget | Limit | Gate |
|---|---|---|
| Initial route JS, gzip | 120 kB | `size-limit` |
| Any lazy chunk | 180 kB | `size-limit` |
| LCP, mid-tier mobile | 1.5 s | Lighthouse CI |
| TBT | 150 ms | Lighthouse CI |
| CLS | 0.02 | Lighthouse CI |
| Sizing recompute | 16 ms p95 | Vitest bench |
| 900-bar chart paint | 120 ms | Playwright trace |
| Full sweep, 25 cells | 6 s in worker | bench, informational |

## Rules

- Chart, backtest, and import are lazy; none in the initial graph
- No font file for numbers — system monospace only
- Worker kept warm after first batch action, torn down after 60s idle
- Memoise sizing on input identity; recompute is per keystroke and must stay
  under one frame
- A budget bump needs the reason in the PR body and a `chore/perf` label

## Instrumentation

`perf:report` prints bundle composition and the three bench numbers locally.
CI posts the delta table on every PR touching `ui` or `apps/web`.
