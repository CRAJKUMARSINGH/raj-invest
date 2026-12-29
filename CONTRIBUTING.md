# Contributing

## The two rules

1. **Math changes need a failing test first.** Fixtures in
   `packages/engine/fixtures/notes.json` are the contract. Change a formula,
   change the fixture in the same commit, and say why in the PR body.
2. **The window is a contract.** Adding a region, panel, or modal needs an ADR
   amendment. `docs/02-single-window-spec.md` is reviewed like code.

## Setup

Node 22 (`.nvmrc`), pnpm 9. `pnpm install && pnpm dev`.

## Before you push

```bash
pnpm verify        # 14 gates, same as CI
```

Partial runs: `pnpm test:engine`, `pnpm lint:boundaries`, `pnpm test:e2e -g "<screen>"`.

## Branches and commits

`feat/` `fix/` `math/` `docs/` `chore/`. Conventional Commits; `math:` scope for
`packages/engine/**`. Squash-merge to `main` through the merge queue only.

## Definition of done

- [ ] Tests added or updated; nothing skipped without an issue link
- [ ] `pnpm verify` green
- [ ] Fixture checksum regenerated if fixtures changed
- [ ] Mutation score on touched engine files ≥ 92%
- [ ] axe clean; keyboard path exercised on touched regions
- [ ] Budget not regressed; screenshots attached for any visual change
- [ ] ADR amended if the window changed

## Reporting a math bug

Inputs, what you got, what you expected, the arithmetic. Numbers beat prose.
Use the `math-bug` template.
