# Release and versioning

## SemVer, honestly

patch = copy/style/fix that changes no number · minor = new formula, field, or
export column · **major = a previously correct number becomes different**.

A changed fixture is major unless the old value was provably wrong.

## Train

Tuesdays, one train, `main` only, via Changesets. Anything merged mid-week
rides the next train or a hotfix tag.

## Pipeline

1. PR green on all 14 gates, two approvals, one from `CODEOWNERS`
2. Merge queue, linear history, signed commits
3. Changeset bumped, `CHANGELOG.md` generated
4. Artifact built once; the same artifact is promoted — never rebuilt
5. Preview deploy → 5 internal users for 30 minutes
6. Promote, verify headers and CSP, watch error rate 30 minutes
7. Tag, GitHub release with SBOM and provenance

## Feature flags

Build-time env only, no runtime fetch. A flag older than two trains is deleted
or made permanent in the same PR that touches it.

## Rollback

Promote the previous artifact. Migrations are forward-only, so crossing a
schema version shows "this build is older than your data" and offers CSV export
before continuing. Rollback drill is part of week 11.

## Deprecation

Keep the old export column for one minor version alongside the new one, with a
changelog note. Historical rows must stay readable forever.

## Tag checklist

`pnpm verify` green · fixtures re-read by eye · mutation ≥ 92% · budgets within
10% · VoiceOver pass · import/export round-trip on a clean profile · headers
verified on preview · `CHANGELOG.md` moved out of Unreleased · threat model
re-read against the diff.
