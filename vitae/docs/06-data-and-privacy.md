# Data and privacy

## Local-first

Journal, settings, and snapshots live in IndexedDB on the device. There is no
account. Clearing site data deletes everything, so export is one click and
prompted after 20 trades.

## What leaves the device

| Payload | Destination | Contains |
|---|---|---|
| Candle request (symbol, range) | edge proxy → vendor | symbol, dates |
| Nothing else | — | — |

The proxy never sees the journal. No analytics in v1.

## Edge proxy

One route, `GET /candles?symbol=&from=&to=&interval=`. Allow-listed symbol
charset, 60 req/min per IP, 5-minute CDN cache, 10s upstream timeout. Returns
`{ candles, source, fetchedAt }` and sets `stale-while-revalidate` so a flaky
vendor degrades to stale candles rather than an error.

## Export

`journal-YYYY-MM-DD.csv`, one row per trade, all money in minor units plus a
formatted column. A `schema` column carries the DB version so an old file
imports into a future build with a warning rather than silently mismapping.

Import validates before writing: unknown columns dropped, bad rows collected
into a skip report the user reads before confirming.

## Backups

Optional JSON blob, no encryption key management in v1 (the file is the user's
problem and we say so). Download, not upload.

## Failure posture

If the proxy is down: sizing, journal, and export all still work. Only chart
and backtest show a `DataUnavailable` panel with a retry. Never block the
calculator on the network.
