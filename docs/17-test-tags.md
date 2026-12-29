# Test tags and shards

## Tag inventory

| Tag | Meaning | Where it runs | Budget |
|---|---|---|---|
| `@slow` | needs real wall clock, > 3s | nightly, chromium only | < 60s total |
| `@visual` | screenshot comparison | `visual` project, every PR | < 90s total |
| `@quarantine` | known flake, issue linked in the test | excluded everywhere | — |
| *(untagged)* | everything else | PR shards, all browsers | < 4 min per shard |

Every spec carries at most one of `@slow` / `@visual`. A spec that is both is a
spec that should be split.

## Sharding

Two shards, `--shard=N/2`, on every PR. Sharding is by file, so a spec file is
never split mid-run. `fail-fast: false` and `if: always()` on artifact upload,
because a failed shard must still contribute to the merged report.

## Rules

1. **A tag is a promise about cost.** Adding `@slow` moves a test out of PR
   feedback; say why in the PR body.
2. **`@quarantine` requires an issue link** in the spec header and a date. A
   quarantined test with no date is a deleted test with extra steps.
3. **Quarantine expires in 5 working days.** After that it is either fixed or
   deleted, no third state.
4. **Never tag to get green.** A flaky assertion tagged `@slow` is still flaky.
5. **Shard count is not raised** to hide runtime. If a shard exceeds 4 minutes,
   the work is too slow, not the shards too few.

## Quarantine header format

```ts
/**
 * @quarantine 2026-01-12 · #412
 * Fails on WebKit only when the worker is terminated mid-frame.
 */
```

## Retries

One retry in CI, zero locally. A test that only passes on retry is reported in
the PR as flaky by the merged report; three appearances in a week means
quarantine.

## What the merged report gives the reviewer

Per-shard results, the flaky list, traces and video for failures, and the
visual diff. The `e2e-report` job runs even when both shards fail, so the
report is never missing.
