# Observability

No analytics in v1. Telemetry is opt-in, off by default, and covers crashes
only.

## What is collected (opt-in)

| Event | Fields |
|---|---|
| `app.loaded` | build sha, engine version, browser family, viewport bucket |
| `error.boundary` | boundary id, message, stack hash, sha |
| `error.worker` | message type, error name, sha |
| `perf.budget_miss` | budget id, measured, limit |

Never collected: equity, symbols, trade values, journal contents, locale
region, IP beyond CDN logs.

## Sink

One endpoint, POST batch of ≤ 20 events on idle or unload, `sendBeacon`,
`keepalive`. No cookies, no fingerprint. Sampling 100% for errors, 5% for
`app.loaded`.

## Error boundaries

One per region plus a root boundary. A region boundary renders an inline
fallback and keeps the other four regions alive — a broken chart must not cost
the user their sizing. The root boundary offers export before reload.

## Logs

`engine` is pure, so it logs nothing. `store` emits a dev-only event stream to
`window.__vitae` for reproduction in bug reports; stripped in prod.

## Alerting

Error rate > 0.5% of sessions over 15 minutes pages the on-call (see runbook).
Budget miss > 20% over a release opens an issue automatically.
