# Runbook

Static site. The failure modes are deploy, CDN, and proxy.

## Alert: error rate > 0.5% of sessions / 15 min

1. Check the release train: did a deploy land in the last hour? If yes, roll
   back now, investigate after.
2. Check the CSP report stream for a new blocked origin.
3. Check `error.boundary` by region — one region means a component bug, all
   regions mean a load or bundle failure.
4. If the bundle 404s, purge the CDN and re-promote the previous artifact.

## Alert: proxy 5xx

Sizing is unaffected. Chart and backtest show `DataUnavailable`. If upstream is
down > 30 minutes, post a banner copy update via hotfix; do not disable the
retry.

## Alert: budget miss > 20%

Non-paging. Open an issue with the Lighthouse delta, tag `chore/perf`, block the
next feature train.

## User report: wrong number

1. Ask for the reproduction from `window.__vitae` (dev stream) or the inputs.
2. Run the inputs against `pnpm test:engine --repro`.
3. If it reproduces, it is a math bug: freeze the fixture, add the failing test,
   fix, ship a patch within the SLA in `SECURITY.md`.
4. If it does not reproduce, check the locale and `unitScale` before blaming the
   formula — those are the two historical sources of "wrong number" reports.

## Data loss report

1. Never ask the user to clear site data.
2. Walk them through the CSV export first; it works offline and does not need
   the current build to be healthy.
3. Reproduce the migration in a fixture at the reported `schema` version.

## Escalation

`@vitae/core` on-call, 30-minute ack. Critical security follows `SECURITY.md`.
