# ADR 0005 — Mutation score is a budget, not a metric

**Status:** accepted · **Date:** 2026-W03

## Context

Coverage stayed above 97% while three real defects shipped, because coverage
counts executed lines and the lines were executed. Mutation testing found them
in its first run. A threshold alone still permits a slow slide — 92% today,
92% with a quarter of the assertions deleted tomorrow.

## Decision

Two gates. A floor of 92% overall, and a per-file regression check against a
committed baseline with a one-point tolerance. The baseline refreshes weekly by
pull request, so an improvement must be recorded deliberately and a decline
must be justified in review.

## Consequences

**Good.** A PR that deletes an assertion now fails even when the file stays
above the floor. Surviving mutants are reviewable output, not a number to game.

**Bad.** A legitimate refactor can lower a file's score and needs a baseline
bump in the same PR. Mutation runs cost ~4 minutes of CI.

**Mitigation.** `ignoreStatic` and incremental mode keep the run to touched
files; a baseline bump is a one-line diff reviewed by `@vitae/core`.

## Rejected

- Floor only (permits the slide above)
- 100% (unreachable with timeouts and equivalent mutants; causes suppression
  comments that hide real gaps)
- Advisory reporting only (nobody reads advisory reports)
