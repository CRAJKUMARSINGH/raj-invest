# Release and versioning

## SemVer, honestly applied

- **patch** — copy, style, bug fix that doesn't change a number
- **minor** — new formula, new screen, new export column
- **major** — a change that makes a previously correct number different

A changed fixture is a major bump unless the old value was provably wrong.

## Pre-1.0

`0.x` while the math is still landing. Breaking changes allowed, still
documented in `CHANGELOG.md`.

## The tag checklist

- [ ] `pnpm check` and `pnpm test:e2e` green on `main`
- [ ] Every §  fixture re-read by eye against `02-math-spec.md`
- [ ] `CHANGELOG.md` moved from Unreleased
- [ ] Bundle under budget (`pnpm size`)
- [ ] Manual a11y pass done, VoiceOver on sizing flow
- [ ] Import/export round-trip verified on a clean profile
- [ ] `docs/02-math-spec.md` version line updated

## Deploy

Static bundle to Pages via `release.yml` on tag. No staging environment —
`main` previews are the staging.

## Rollback

Re-deploy the previous tag. IndexedDB migrations are forward-only, so a
rollback that crosses a schema version must warn: "this build is older than
your data" and offer CSV export before proceeding.

## Deprecation

Formula deprecations keep the old export and add the new one for one minor
version, with a changelog note. Users' historical rows must stay readable.
