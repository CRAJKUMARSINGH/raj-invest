# Reviewing a mutation baseline refresh

The weekly PR is small and easy to rubber-stamp. It should not be.

## What the baseline means

A per-file mutant kill rate, recorded on a date. `mutation-budget.mjs` fails a
PR that drops any file more than **1.0 point** below its recorded value. The
baseline is therefore a ratchet: it can only move down deliberately, and only
through this PR.

## Read the diff table first

The PR body lists every file that moved more than 0.05 points, regressions
first, with a ⚠ on anything past tolerance. Start at the top. If the first row
is a drop, the rest of the review is about that row.

## Acceptable reasons for a drop

| Reason | Accept? | What the reviewer asks |
|---|---|---|
| Logic moved to another file | yes | Do both files' scores make sense in the new split? |
| Equivalent mutant now reachable | yes | Is it genuinely equivalent, or just awkward to kill? |
| New defensive branch with no natural trigger | yes | Is there a property test that at least reaches it? |
| Assertion deleted in a refactor | **no** | Which behaviour is now unguarded? |
| Threshold lowered to unblock a PR | **no** | Was the baseline edited by hand rather than by this script? |

## Rules

1. **The baseline is never hand-edited.** Only `mutation-baseline-write.mjs`
   produces it, so `recorded` always matches the run that made it.
2. A drop over **3 points** needs a paragraph in the PR description, not a
   sentence. It is a coverage-of-assertions event.
3. An improvement over 5 points gets the same scrutiny — it usually means a
   test was added for a mutant that was previously survivable, and the reviewer
   should confirm the test asserts the right thing.
4. `--force` below the floor is allowed, but the PR must say why the floor is
   temporarily wrong rather than the code.
5. Pruned files are checked against the tree. A prune for a file that still
   exists means the report was truncated.

## What to run locally

```bash
pnpm mutation
node scripts/mutation-baseline-diff.mjs
```

If a regression is surprising, open the HTML report at
`packages/engine/reports/mutation/index.html` and read the surviving mutants
directly. A surviving mutant with a plausible-sounding name is usually a real
gap; one that looks identical to its original is usually equivalent.

## When the PR sits

A refresh PR open longer than two weeks is stale — the tree has moved. Close
it and let the next scheduled run produce a fresh one. Do not resolve conflicts
by hand.
